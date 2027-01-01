import {
  PAGE_ROOT_ID,
  acceptsAtRoot,
  canContain,
  findNode,
  findParent,
  getDefaultCanvasSize,
  getNodeTypeLabel,
  getPath,
  siblingIndex,
} from '@whiteboard/document';
import {
  canvasDims,
  clamp,
  clampNumber,
  collectSubtreeIds,
  isStackedCanvas,
  round1,
} from './geometry';
import { normalizeSnapSettings, snapMove } from './snapping';

function nodeElement(id) {
  return document.querySelector(`[data-node-id="${id}"]`);
}

function rectOf(id) {
  const el = nodeElement(id);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left,
    y: rect.top,
    w: rect.width,
    h: rect.height,
    right: rect.right,
    bottom: rect.bottom,
  };
}

/** The nearest rendered editor node at a viewport point, skipping the dragged subtree. */
export function hitNodeIdAt(point, excluded = new Set()) {
  const elements = document.elementsFromPoint(point.x, point.y);
  for (const element of elements) {
    const nodeEl = element.closest?.('[data-node-id]');
    if (!nodeEl) continue;
    const id = nodeEl.getAttribute('data-node-id');
    if (!id || excluded.has(id)) continue;
    return id;
  }
  return null;
}

function isValidParent(doc, parent, movingType) {
  if (parent.id === PAGE_ROOT_ID) return true;
  if (!parent.children) return false;
  if (!canContain(parent.type, movingType)) return false;
  if (movingType === 'canvas') {
    if (parent.type === 'canvas') return false;
    const ancestry = getPath(doc.root, parent.id);
    if (ancestry.some((entry) => entry.type === 'canvas')) return false;
  }
  return true;
}

function isBefore(point, rect, axis) {
  if (axis === 'x') return point.x < rect.x + rect.w / 2;
  if (axis === 'grid') {
    if (point.y < rect.y) return true;
    if (point.y > rect.y + rect.h) return false;
    return point.x < rect.x + rect.w / 2;
  }
  return point.y < rect.y + rect.h / 2;
}

function flowContentBox(candidate) {
  if (candidate.id === PAGE_ROOT_ID) {
    return { x: 24, y: 0, w: Math.max(0, window.innerWidth - 48), h: window.innerHeight, right: window.innerWidth - 24, bottom: window.innerHeight };
  }
  let el = nodeElement(candidate.id);
  if (!el) return null;
  if (candidate.type === 'section') {
    el = el.querySelector(`.sb-inner-${candidate.id}`) ?? el;
  }
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const padLeft = parseFloat(style.paddingLeft) || 0;
  const padRight = parseFloat(style.paddingRight) || 0;
  const padTop = parseFloat(style.paddingTop) || 0;
  const padBottom = parseFloat(style.paddingBottom) || 0;
  return {
    x: rect.left + padLeft,
    y: rect.top + padTop,
    w: Math.max(0, rect.width - padLeft - padRight),
    h: Math.max(0, rect.height - padTop - padBottom),
    right: rect.right - padRight,
    bottom: rect.bottom - padBottom,
  };
}

function horizontalLine(x1, x2, y, label) {
  const safeX1 = clamp(Math.min(x1, x2), 0, window.innerWidth);
  const safeX2 = clamp(Math.max(x1, x2), 0, window.innerWidth);
  const safeY = clamp(y, 2, Math.max(2, window.innerHeight - 2));
  return {
    kind: 'line',
    orientation: 'horizontal',
    x1: safeX1,
    x2: safeX2,
    y1: safeY,
    y2: safeY,
    label,
  };
}

function verticalLine(x, y1, y2, label) {
  const safeX = clamp(x, 2, Math.max(2, window.innerWidth - 2));
  const safeY1 = clamp(Math.min(y1, y2), 0, window.innerHeight);
  const safeY2 = clamp(Math.max(y1, y2), 0, window.innerHeight);
  return {
    kind: 'line',
    orientation: 'vertical',
    x1: safeX,
    x2: safeX,
    y1: safeY1,
    y2: safeY2,
    label,
  };
}

function boxIndicator(rect, label, kind = 'box') {
  return {
    kind,
    x: clamp(rect.x, 0, window.innerWidth),
    y: clamp(rect.y, 0, window.innerHeight),
    w: Math.max(8, Math.min(rect.w, window.innerWidth - clamp(rect.x, 0, window.innerWidth))),
    h: Math.max(8, Math.min(rect.h, window.innerHeight - clamp(rect.y, 0, window.innerHeight))),
    label,
  };
}

/**
 * Resolve a pointer position to an insertion target and a visual blueprint indicator.
 * The target index is always expressed among the target parent's children after the
 * dragged node has been removed.
 */
export function resolveDrop(doc, point, options = {}) {
  const { sourceId = null, insertType = null, grab = null, shiftKey = false, snapSettings = null } = options;
  const snapping = normalizeSnapSettings(snapSettings);
  const source = sourceId ? findNode(doc.root, sourceId) : null;
  const movingType = insertType ?? source?.type;
  if (!movingType) return null;

  const excluded = source ? new Set(collectSubtreeIds(source)) : new Set();
  const hitId = hitNodeIdAt(point, excluded);
  const hitNode = hitId ? findNode(doc.root, hitId) : null;
  const path = hitNode ? getPath(doc.root, hitNode.id) : [doc.root];

  let candidate = doc.root;
  if (movingType !== 'section') {
    for (let index = path.length - 1; index >= 0; index -= 1) {
      const entry = path[index];
      if (entry.id === PAGE_ROOT_ID) {
        candidate = doc.root;
        break;
      }
      if (isValidParent(doc, entry, movingType)) {
        candidate = entry;
        break;
      }
    }
  }

  const wrapAtRoot = candidate.id === PAGE_ROOT_ID && !acceptsAtRoot(movingType);
  const label = `${getNodeTypeLabel(movingType)}${wrapAtRoot ? ' · new section' : ''}`;

  const remaining = (candidate.children ?? [])
    .filter((child) => !excluded.has(child.id))
    .map((child) => ({ id: child.id, node: child, rect: rectOf(child.id) }))
    .filter((item) => item.rect !== null);

  // Free-position canvas target: compute a placement in the canvas design coordinate space.
  if (candidate.type === 'canvas' && !isStackedCanvas(candidate, window.innerWidth)) {
    const canvasRect = rectOf(candidate.id);
    if (!canvasRect) return null;
    const dims = canvasDims(candidate);
    const scaleX = dims.width / canvasRect.w;
    const scaleY = dims.height / canvasRect.h;
    const defaultSize = getDefaultCanvasSize(movingType);
    const sourcePlacement = source?.placement;

    let widthDesign;
    let heightEstimate;
    let offsetX;
    let offsetY;

    if (source) {
      widthDesign = clampNumber(
        sourcePlacement?.w,
        24,
        dims.width,
        Math.min(defaultSize.w || 240, dims.width),
      );
      const renderedHeight = (rectOf(source.id)?.h ?? 80) * scaleY;
      heightEstimate = clampNumber(sourcePlacement?.h, 16, dims.height, renderedHeight || 80);
      offsetX = grab?.x ?? widthDesign / 2;
      offsetY = grab?.y ?? heightEstimate / 2;
    } else {
      widthDesign = clampNumber(defaultSize.w || 240, 40, dims.width, Math.min(240, dims.width));
      heightEstimate = clampNumber(defaultSize.h || 80, 24, dims.height, Math.min(80, dims.height));
      offsetX = widthDesign / 2;
      offsetY = Math.min(heightEstimate / 2, 80);
    }

    widthDesign = clampNumber(widthDesign, Math.min(40, dims.width), dims.width, dims.width);
    heightEstimate = clampNumber(heightEstimate, 16, dims.height, Math.min(80, dims.height));

    const pointerDesignX = (point.x - canvasRect.x) * scaleX;
    const pointerDesignY = (point.y - canvasRect.y) * scaleY;

    const maxX = Math.max(0, dims.width - widthDesign);
    const maxY = Math.max(0, dims.height - heightEstimate);
    const rawX = clamp(pointerDesignX - offsetX, 0, maxX);
    const rawY = clamp(pointerDesignY - offsetY, 0, maxY);
    const snapped = snapMove({
      canvasNode: candidate,
      excludeIds: excluded,
      settings: snapping,
      x: rawX,
      y: rawY,
      w: widthDesign,
      h: heightEstimate,
      shiftKey,
      thresholdX: 8 * scaleX,
      thresholdY: 8 * scaleY,
    });

    const x = round1(clamp(snapped.x, 0, maxX));
    const y = round1(clamp(snapped.y, 0, maxY));
    widthDesign = round1(widthDesign);

    const placement = { x, y, w: widthDesign };
    if (source && sourcePlacement?.h !== undefined) {
      placement.h = round1(clampNumber(sourcePlacement.h, 16, dims.height, heightEstimate));
    }

    // Repositioning inside the same canvas keeps the element's layer position. Moving it
    // elsewhere in the reading order is an explicit Layers action (or a drop from another parent).
    let targetIndex = remaining.length;
    if (source) {
      const sourceParent = findParent(doc.root, source.id);
      if (sourceParent?.id === candidate.id) {
        targetIndex = Math.min(siblingIndex(candidate, source.id), remaining.length);
      }
    }

    const visibleHeight = Math.min(heightEstimate, dims.height - y);
    return {
      target: { parentId: candidate.id, index: targetIndex, placement },
      indicator: {
        kind: 'ghost',
        x: canvasRect.x + x * scaleX,
        y: canvasRect.y + y * scaleY,
        w: widthDesign * scaleX,
        h: Math.max(8, visibleHeight * scaleY),
        label,
      },
      guides: snapped.guides,
    };
  }

  // Flow-style insertion: root, section, stack, row, grid, or a stacked canvas.
  const axis = candidate.type === 'row' ? 'x' : candidate.type === 'grid' ? 'grid' : 'y';
  let index = remaining.length;
  for (let cursor = 0; cursor < remaining.length; cursor += 1) {
    if (isBefore(point, remaining[cursor].rect, axis)) {
      index = cursor;
      break;
    }
  }

  const target = { parentId: candidate.id, index };
  if (candidate.type === 'canvas') target.stackedCanvas = true;

  const content = flowContentBox(candidate);
  if (!content) {
    return {
      target,
      indicator: { kind: 'ghost', x: 24, y: 24, w: Math.max(40, window.innerWidth - 48), h: 48, label },
    };
  }

  if (remaining.length === 0) {
    if (candidate.id === PAGE_ROOT_ID) {
      return { target, indicator: horizontalLine(24, window.innerWidth - 24, 32, label) };
    }
    return { target, indicator: boxIndicator(content, label) };
  }

  if (axis === 'x') {
    const reference = (index < remaining.length ? remaining[index] : remaining[remaining.length - 1]).rect;
    const x = index < remaining.length ? reference.x - 4 : reference.right + 4;
    return { target, indicator: verticalLine(x, content.y, content.bottom, label) };
  }

  if (axis === 'grid') {
    const reference = (index < remaining.length ? remaining[index] : remaining[remaining.length - 1]).rect;
    const y = index < remaining.length ? reference.y - 4 : reference.bottom + 4;
    return { target, indicator: horizontalLine(reference.x, reference.right, y, label) };
  }

  const reference = (index < remaining.length ? remaining[index] : remaining[remaining.length - 1]).rect;
  const y = index < remaining.length ? reference.y - 4 : reference.bottom + 4;
  return { target, indicator: horizontalLine(content.x, content.right, y, label) };
}
