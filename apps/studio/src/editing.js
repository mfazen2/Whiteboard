import {
  PAGE_ROOT_ID,
  acceptsAtRoot,
  canInsertAt,
  canMoveUnder,
  createId,
  createNode,
  findNode,
  findParent,
  getDefaultCanvasSize,
  siblingIndex,
} from '@whiteboard/document';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function numberOr(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function canvasDims(canvasNode) {
  return {
    width: clamp(numberOr(canvasNode?.props?.designWidth, 1120), 240, 4000),
    height: clamp(numberOr(canvasNode?.props?.designHeight, 560), 120, 10000),
  };
}

export function defaultPlacementForCanvas(canvasNode, nodeType, offsetIndex = 0) {
  const { width, height } = canvasDims(canvasNode);
  const defaultSize = getDefaultCanvasSize(nodeType);
  const w = clamp(defaultSize.w || 240, Math.min(80, width), width);
  const offset = (Math.max(0, offsetIndex) % 6) * 24;
  return {
    x: clamp(48 + offset, 0, Math.max(0, width - w)),
    y: clamp(48 + offset, 0, Math.max(0, height - (defaultSize.h || 80))),
    w,
  };
}

/**
 * Choose where a click-to-add insertion should go, based on the current selection.
 * Non-root blocks that would land on the page root are wrapped in a new section by the command.
 */
export function chooseClickInsertTarget(doc, selectedId, nodeType) {
  const root = doc.root;
  const rootCount = (root.children ?? []).length;

  if (nodeType === 'section') {
    return { parentId: PAGE_ROOT_ID, index: rootCount };
  }
  if (!selectedId) {
    return { parentId: PAGE_ROOT_ID, index: rootCount };
  }

  const selected = findNode(root, selectedId);
  if (!selected || selected.id === PAGE_ROOT_ID) {
    return { parentId: PAGE_ROOT_ID, index: rootCount };
  }

  let cursor = selected;
  while (cursor && cursor.id !== PAGE_ROOT_ID) {
    if (canInsertAt(doc, cursor.id, nodeType)) {
      return { parentId: cursor.id, index: (cursor.children ?? []).length };
    }
    cursor = findParent(root, cursor.id);
  }
  return { parentId: PAGE_ROOT_ID, index: rootCount };
}

/**
 * Build an insert command from a target returned by the canvas or a click insertion helper.
 * Canvas targets always receive a placement so free-positioned elements have stable coordinates.
 */
export function buildInsertCommand(doc, nodeType, target) {
  const parent = findNode(doc.root, target.parentId);
  if (!parent) return null;

  const node = createNode(nodeType);
  let placement = target.placement;
  if (parent.type === 'canvas' && !placement) {
    placement = defaultPlacementForCanvas(parent, nodeType, (parent.children ?? []).length);
  }
  if (placement) node.placement = { ...placement };

  const command = {
    type: 'insert',
    parentId: target.parentId,
    index: target.index,
    node,
  };
  if (target.parentId === PAGE_ROOT_ID && !acceptsAtRoot(nodeType)) {
    command.wrapSectionId = createId('sec');
  }
  return { command, node };
}

/** Build a move command for a target returned by the canvas, defaulting placement outside canvases. */
export function buildMoveCommand(doc, nodeId, target) {
  const node = findNode(doc.root, nodeId);
  if (!node) return null;

  const command = {
    type: 'move',
    nodeId,
    parentId: target.parentId,
    index: target.index,
  };
  if (target.placement) command.placement = target.placement;
  if (target.parentId === PAGE_ROOT_ID && !acceptsAtRoot(node.type)) {
    command.wrapSectionId = createId('sec');
  }
  return command;
}

export function getSiblingMoveIndex(parent, index, delta) {
  return clamp(index + delta, 0, Math.max(0, (parent.children ?? []).length - 1));
}

export { siblingIndex, canMoveUnder, findParent, findNode };
