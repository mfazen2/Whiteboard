import { acceptsAtRoot, canContain, getDefaultCanvasSize } from './registry';
import { createNode, findNode, findParent, getAncestors, getPath, isDescendant } from './nodes';
import {
  PAGE_ROOT_ID,
  type WhiteboardNode,
  type Motion,
  type NodeStyle,
  type Placement,
  type SiteDocument,
  type Theme,
} from './types';

export type Command =
  | {
      type: 'insert';
      parentId: string;
      index: number;
      node: WhiteboardNode;
      /** When inserting a non-root node on the page root, create this section as its wrapper. */
      wrapSectionId?: string;
    }
  | {
      type: 'move';
      nodeId: string;
      parentId: string;
      /** Index among the target parent's children after the moved node has been removed. */
      index: number;
      /** placement: object replaces, null clears, undefined keeps the node's existing placement. */
      placement?: Placement | null;
      wrapSectionId?: string;
    }
  | { type: 'remove'; nodeId: string }
  | { type: 'setProps'; nodeId: string; props: Record<string, any> }
  | { type: 'setStyle'; nodeId: string; style: NodeStyle }
  | { type: 'setMotion'; nodeId: string; motion: Motion | null }
  | { type: 'setPlacement'; nodeId: string; placement: Placement | null }
  | { type: 'setTheme'; theme: Theme }
  | { type: 'rename'; name: string };

function clampIndex(index: number, length: number): number {
  if (!Number.isFinite(index)) return length;
  return Math.max(0, Math.min(length, Math.trunc(index)));
}

function withPlacement(node: WhiteboardNode, placement: Placement | undefined): WhiteboardNode {
  const next: WhiteboardNode = { ...node };
  if (placement) next.placement = { ...placement };
  else delete next.placement;
  return next;
}

function updateNodeInTree(
  node: WhiteboardNode,
  id: string,
  updater: (target: WhiteboardNode) => WhiteboardNode,
): WhiteboardNode {
  if (node.id === id) return updater(node);
  if (!node.children) return node;
  let changed = false;
  const children = node.children.map((child) => {
    const next = updateNodeInTree(child, id, updater);
    if (next !== child) changed = true;
    return next;
  });
  return changed ? { ...node, children } : node;
}

function extractNode(node: WhiteboardNode, id: string): { node: WhiteboardNode; removed: WhiteboardNode | null } {
  if (!node.children) return { node, removed: null };
  let removed: WhiteboardNode | null = null;
  const children: WhiteboardNode[] = [];
  for (const child of node.children) {
    if (removed) {
      children.push(child);
      continue;
    }
    if (child.id === id) {
      removed = child;
      continue;
    }
    const result = extractNode(child, id);
    if (result.removed) {
      removed = result.removed;
      children.push(result.node);
    } else {
      children.push(child);
    }
  }
  if (!removed) return { node, removed: null };
  return { node: { ...node, children }, removed };
}

function insertIntoTree(
  root: WhiteboardNode,
  parentId: string,
  index: number,
  child: WhiteboardNode,
): { root: WhiteboardNode; inserted: boolean } {
  const parent = findNode(root, parentId);
  if (!parent || !parent.children) return { root, inserted: false };
  let inserted = false;
  const nextRoot = updateNodeInTree(root, parentId, (target) => {
    if (!target.children) return target;
    const children = [...target.children];
    children.splice(clampIndex(index, children.length), 0, child);
    inserted = true;
    return { ...target, children };
  });
  return inserted ? { root: nextRoot, inserted: true } : { root, inserted: false };
}

function defaultPlacementInCanvas(canvas: WhiteboardNode, node: WhiteboardNode): Placement {
  const size = getDefaultCanvasSize(node.type);
  const designWidth = Number(canvas.props.designWidth) || 1120;
  const designHeight = Number(canvas.props.designHeight) || 560;
  const width = Math.min(size.w || 240, Math.max(120, designWidth - 96));
  return {
    x: Math.min(48, Math.max(0, designWidth - width)),
    y: Math.min(48, Math.max(0, designHeight - (size.h || 80))),
    w: width,
  };
}

function applyInsert(doc: SiteDocument, cmd: Extract<Command, { type: 'insert' }>): SiteDocument {
  const parent = findNode(doc.root, cmd.parentId);
  if (!parent || !parent.children) return doc;
  if (findNode(doc.root, cmd.node.id)) return doc;

  const shouldWrap =
    cmd.parentId === PAGE_ROOT_ID && !acceptsAtRoot(cmd.node.type) && Boolean(cmd.wrapSectionId);
  let toInsert = cmd.node;

  if (shouldWrap) {
    const wrapperId = cmd.wrapSectionId!;
    if (findNode(doc.root, wrapperId)) return doc;
    const wrapper = createNode('section', { id: wrapperId });
    wrapper.children = [withPlacement(cmd.node, undefined)];
    toInsert = wrapper;
  } else {
    if (!canContain(parent.type, cmd.node.type)) return doc;
    if (cmd.node.type === 'canvas') {
      const ancestry = getPath(doc.root, parent.id);
      if (ancestry.some((entry) => entry.type === 'canvas')) return doc;
    }
    const child = withPlacement(cmd.node, parent.type === 'canvas' ? cmd.node.placement : undefined);
    toInsert = child;
  }

  const result = insertIntoTree(doc.root, cmd.parentId, cmd.index, toInsert);
  return result.inserted ? { ...doc, root: result.root } : doc;
}

function applyMove(doc: SiteDocument, cmd: Extract<Command, { type: 'move' }>): SiteDocument {
  if (cmd.nodeId === PAGE_ROOT_ID || cmd.nodeId === cmd.parentId) return doc;
  const node = findNode(doc.root, cmd.nodeId);
  if (!node) return doc;
  if (isDescendant(doc.root, cmd.nodeId, cmd.parentId)) return doc;

  if (node.type === 'section' && cmd.parentId !== PAGE_ROOT_ID) return doc;

  const targetParent = findNode(doc.root, cmd.parentId);
  if (!targetParent || !targetParent.children) return doc;

  const shouldWrap =
    cmd.parentId === PAGE_ROOT_ID && !acceptsAtRoot(node.type) && Boolean(cmd.wrapSectionId);

  if (!shouldWrap) {
    if (!canContain(targetParent.type, node.type)) return doc;
    if (node.type === 'canvas') {
      const ancestry = getPath(doc.root, targetParent.id);
      if (ancestry.some((entry) => entry.type === 'canvas')) return doc;
    }
  } else if (findNode(doc.root, cmd.wrapSectionId!)) {
    return doc;
  }

  const detached = extractNode(doc.root, cmd.nodeId);
  if (!detached.removed) return doc;

  let moved = detached.removed;
  if (shouldWrap) {
    moved = withPlacement(moved, undefined);
    const wrapper = createNode('section', { id: cmd.wrapSectionId! });
    wrapper.children = [moved];
    const result = insertIntoTree(detached.node, PAGE_ROOT_ID, cmd.index, wrapper);
    return result.inserted ? { ...doc, root: result.root } : doc;
  }

  if (targetParent.type === 'canvas') {
    if (cmd.placement === null) {
      moved = withPlacement(moved, undefined);
    } else if (cmd.placement) {
      moved = withPlacement(moved, cmd.placement);
    } else {
      const placement = moved.placement ?? defaultPlacementInCanvas(targetParent, moved);
      moved = withPlacement(moved, placement);
    }
  } else {
    moved = withPlacement(moved, undefined);
  }

  const result = insertIntoTree(detached.node, cmd.parentId, cmd.index, moved);
  return result.inserted ? { ...doc, root: result.root } : doc;
}

export function applyCommand(doc: SiteDocument, cmd: Command): SiteDocument {
  switch (cmd.type) {
    case 'insert':
      return applyInsert(doc, cmd);
    case 'move':
      return applyMove(doc, cmd);
    case 'remove': {
      if (cmd.nodeId === PAGE_ROOT_ID || !findNode(doc.root, cmd.nodeId)) return doc;
      const detached = extractNode(doc.root, cmd.nodeId);
      return detached.removed ? { ...doc, root: detached.node } : doc;
    }
    case 'setProps': {
      if (!findNode(doc.root, cmd.nodeId) || !cmd.props || typeof cmd.props !== 'object') return doc;
      const root = updateNodeInTree(doc.root, cmd.nodeId, (target) => ({
        ...target,
        props: { ...target.props, ...cmd.props },
      }));
      return { ...doc, root };
    }
    case 'setStyle': {
      if (!findNode(doc.root, cmd.nodeId) || !cmd.style) return doc;
      const root = updateNodeInTree(doc.root, cmd.nodeId, (target) => ({
        ...target,
        style: { ...cmd.style },
      }));
      return { ...doc, root };
    }
    case 'setMotion': {
      if (!findNode(doc.root, cmd.nodeId)) return doc;
      const root = updateNodeInTree(doc.root, cmd.nodeId, (target) => {
        const next: WhiteboardNode = { ...target };
        if (cmd.motion) next.motion = structuredClone(cmd.motion);
        else delete next.motion;
        return next;
      });
      return { ...doc, root };
    }
    case 'setPlacement': {
      if (!findNode(doc.root, cmd.nodeId)) return doc;
      const root = updateNodeInTree(doc.root, cmd.nodeId, (target) =>
        withPlacement(target, cmd.placement ?? undefined),
      );
      return { ...doc, root };
    }
    case 'setTheme': {
      if (!cmd.theme || typeof cmd.theme !== 'object') return doc;
      return {
        ...doc,
        theme: {
          name: String(cmd.theme.name ?? 'Custom'),
          colors: { ...cmd.theme.colors },
          fonts: { ...cmd.theme.fonts },
        },
      };
    }
    case 'rename':
      return { ...doc, name: String(cmd.name ?? '').slice(0, 80) };
    default:
      return doc;
  }
}

/** True when a node can be inserted under parentId, taking root constraints into account. */
export function canInsertAt(doc: SiteDocument, parentId: string, nodeType: WhiteboardNode['type']): boolean {
  const parent = findNode(doc.root, parentId);
  if (!parent) return false;
  if (parentId === PAGE_ROOT_ID) return acceptsAtRoot(nodeType);
  if (!canContain(parent.type, nodeType)) return false;
  if (nodeType === 'canvas') {
    return !getAncestors(doc.root, parentId).some((entry) => entry.type === 'canvas') && parent.type !== 'canvas';
  }
  return true;
}

/** True when a node may be placed under a parent, used by layer operations. */
export function canMoveUnder(doc: SiteDocument, nodeId: string, parentId: string): boolean {
  const node = findNode(doc.root, nodeId);
  if (!node || nodeId === PAGE_ROOT_ID || nodeId === parentId) return false;
  if (isDescendant(doc.root, nodeId, parentId)) return false;
  if (node.type === 'section') return parentId === PAGE_ROOT_ID;
  const parent = findNode(doc.root, parentId);
  if (!parent || !parent.children) return false;
  if (!canContain(parent.type, node.type)) return false;
  if (node.type === 'canvas') {
    const path = getPath(doc.root, parentId);
    return !path.some((entry) => entry.type === 'canvas');
  }
  return true;
}

export function getParentOf(doc: SiteDocument, id: string): WhiteboardNode | null {
  return findParent(doc.root, id);
}
