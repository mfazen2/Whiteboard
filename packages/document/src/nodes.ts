import { COMPONENT_DEFS } from './registry';
import { DEFAULT_THEME, cloneTheme } from './theme';
import {
  PAGE_ROOT_ID,
  SCHEMA_VERSION,
  type WhiteboardNode,
  type ElementType,
  type NodeType,
  type SiteDocument,
} from './types';

const ID_PREFIX: Record<NodeType, string> = {
  page: 'page',
  section: 'sec',
  canvas: 'cvs',
  stack: 'stk',
  row: 'row',
  grid: 'grd',
  heading: 'hdg',
  text: 'txt',
  button: 'btn',
  image: 'img',
};

const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function createId(prefix = 'n'): string {
  const bytes = new Uint8Array(10);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (const byte of bytes) suffix += ID_ALPHABET[byte % ID_ALPHABET.length];
  return `${prefix}_${suffix}`;
}

function cloneDefaults<T>(value: T): T {
  return structuredClone(value);
}

export function createNode(type: ElementType, options: { id?: string } = {}): WhiteboardNode {
  const def = COMPONENT_DEFS[type];
  const node: WhiteboardNode = {
    id: options.id ?? createId(ID_PREFIX[type]),
    type,
    props: cloneDefaults(def.defaultProps),
    style: cloneDefaults(def.defaultStyle),
  };
  if (def.isContainer) node.children = [];
  return node;
}

export function createRootNode(): WhiteboardNode {
  return { id: PAGE_ROOT_ID, type: 'page', props: {}, style: {}, children: [] };
}

export function createDocument(name = 'Untitled site', options: { id?: string } = {}): SiteDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: options.id ?? createId('site'),
    name,
    theme: cloneTheme(DEFAULT_THEME),
    root: createRootNode(),
  };
}

export function findNode(root: WhiteboardNode, id: string): WhiteboardNode | null {
  if (root.id === id) return root;
  for (const child of root.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

export function findParent(root: WhiteboardNode, id: string): WhiteboardNode | null {
  for (const child of root.children ?? []) {
    if (child.id === id) return root;
    const found = findParent(child, id);
    if (found) return found;
  }
  return null;
}

/** Returns the path from the root to the node, or an empty array when the node is missing. */
export function getPath(root: WhiteboardNode, id: string): WhiteboardNode[] {
  if (root.id === id) return [root];
  for (const child of root.children ?? []) {
    const path = getPath(child, id);
    if (path.length > 0) return [root, ...path];
  }
  return [];
}

export function getAncestors(root: WhiteboardNode, id: string): WhiteboardNode[] {
  const path = getPath(root, id);
  return path.slice(0, -1);
}

export function isDescendant(root: WhiteboardNode, ancestorId: string, candidateId: string): boolean {
  const path = getPath(root, candidateId);
  return path.some((node) => node.id === ancestorId) && candidateId !== ancestorId;
}

export function nodeContains(parent: WhiteboardNode, id: string): boolean {
  return findNode(parent, id) !== null;
}

export function nearestCanvasAncestor(root: WhiteboardNode, id: string): WhiteboardNode | null {
  const ancestors = getAncestors(root, id);
  for (let index = ancestors.length - 1; index >= 0; index -= 1) {
    const ancestor = ancestors[index]!;
    if (ancestor.type === 'canvas') return ancestor;
  }
  return null;
}

export function isInsideCanvas(root: WhiteboardNode, id: string): boolean {
  return nearestCanvasAncestor(root, id) !== null;
}

export function siblingIndex(parent: WhiteboardNode, id: string): number {
  return (parent.children ?? []).findIndex((child) => child.id === id);
}

export function cloneSubtreeWithNewIds(node: WhiteboardNode): WhiteboardNode {
  const prefix = ID_PREFIX[node.type];
  const clone: WhiteboardNode = {
    ...node,
    id: createId(prefix),
    props: cloneDefaults(node.props),
    style: cloneDefaults(node.style),
  };
  if (node.placement) clone.placement = { ...node.placement };
  if (node.motion) clone.motion = cloneDefaults(node.motion);
  if (node.children) clone.children = node.children.map(cloneSubtreeWithNewIds);
  return clone;
}

export function countNodes(root: WhiteboardNode): number {
  return 1 + (root.children ?? []).reduce((sum, child) => sum + countNodes(child), 0);
}

function truncate(value: string, max = 28): string {
  const compact = value.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max - 1).trimEnd()}…` : compact;
}

export function getNodeTypeLabel(type: NodeType): string {
  return type === 'page' ? 'Page' : COMPONENT_DEFS[type].label;
}

export function getNodeLabel(node: WhiteboardNode): string {
  const typeLabel = getNodeTypeLabel(node.type);
  switch (node.type) {
    case 'heading':
    case 'text': {
      const text = typeof node.props.text === 'string' ? truncate(node.props.text) : '';
      return text ? `${typeLabel} “${text}”` : typeLabel;
    }
    case 'button': {
      const label = typeof node.props.label === 'string' ? truncate(node.props.label, 22) : '';
      return label ? `${typeLabel} “${label}”` : typeLabel;
    }
    case 'image': {
      const alt = typeof node.props.alt === 'string' ? truncate(node.props.alt, 22) : '';
      return alt ? `${typeLabel} · ${alt}` : typeLabel;
    }
    default:
      return typeLabel;
  }
}

export function createThemeCopy(theme: SiteDocument['theme']): SiteDocument['theme'] {
  return cloneTheme(theme);
}
