import { canvasDims, clamp, round1 } from './geometry';

export const DEFAULT_SNAP_SETTINGS = {
  enabled: true,
  canvas: true,
  elements: true,
  grid: false,
  gridSize: 8,
};

export const GRID_SIZES = [4, 8, 16];

export function normalizeSnapSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    enabled: source.enabled !== false,
    canvas: source.canvas !== false,
    elements: source.elements !== false,
    grid: source.grid === true,
    gridSize: GRID_SIZES.includes(Number(source.gridSize)) ? Number(source.gridSize) : 8,
  };
}

function designRectToGuides(x, y, w, h, vertical, horizontal) {
  vertical.push(x, x + w / 2, x + w);
  horizontal.push(y, y + h / 2, y + h);
}

/** Collect canvas and sibling alignment lines in canvas design units. */
function collectSnapContext(canvasNode, excludeIds, settings) {
  const canvasEl = document.querySelector(`[data-node-id="${canvasNode.id}"]`);
  if (!canvasEl) return null;
  const rect = canvasEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const dims = canvasDims(canvasNode);
  const scaleX = dims.width / rect.width;
  const scaleY = dims.height / rect.height;
  const vertical = [];
  const horizontal = [];

  if (settings.canvas) {
    vertical.push(0, dims.width / 2, dims.width);
    horizontal.push(0, dims.height / 2, dims.height);
  }

  if (settings.elements) {
    for (const child of canvasNode.children ?? []) {
      if (excludeIds.has(child.id)) continue;
      const childEl = document.querySelector(`[data-node-id="${child.id}"]`);
      if (!childEl) continue;
      const childRect = childEl.getBoundingClientRect();
      if (childRect.width <= 0 || childRect.height <= 0) continue;
      const x = (childRect.left - rect.left) * scaleX;
      const y = (childRect.top - rect.top) * scaleY;
      const w = childRect.width * scaleX;
      const h = childRect.height * scaleY;
      designRectToGuides(x, y, w, h, vertical, horizontal);
    }
  }

  return { rect, dims, scaleX, scaleY, vertical, horizontal };
}

function bestSnap(anchors, lines, threshold) {
  let best = null;
  for (const anchor of anchors) {
    for (const line of lines) {
      const delta = line - anchor;
      if (Math.abs(delta) > threshold) continue;
      if (!best || Math.abs(delta) < Math.abs(best.delta) - 0.0001) {
        best = { delta, line };
      }
    }
  }
  return best;
}

function gridDelta(value, gridSize) {
  return Math.round(value / gridSize) * gridSize - value;
}

function verticalGuide(context, line) {
  return {
    orientation: 'v',
    position: context.rect.left + line / context.scaleX,
    start: context.rect.top,
    end: context.rect.bottom,
  };
}

function horizontalGuide(context, line) {
  return {
    orientation: 'h',
    position: context.rect.top + line / context.scaleY,
    start: context.rect.left,
    end: context.rect.right,
  };
}

function activeContext(canvasNode, excludeIds, settings, shiftKey) {
  if (!settings || !settings.enabled || shiftKey) return null;
  const context = collectSnapContext(canvasNode, excludeIds, settings);
  if (!context) return null;
  context.useCanvas = Boolean(settings.canvas);
  context.useElements = Boolean(settings.elements);
  context.vertical = context.useCanvas || context.useElements ? context.vertical : [];
  context.horizontal = context.useCanvas || context.useElements ? context.horizontal : [];
  return context;
}

/**
 * Snap a full-element move (drag or ghost placement). Alignment guides win over the optional
 * grid fallback. Returns guide lines in iframe viewport pixels for the overlay.
 */
export function snapMove({
  canvasNode,
  excludeIds = new Set(),
  settings,
  x,
  y,
  w,
  h,
  shiftKey = false,
  thresholdX = 8,
  thresholdY = 8,
}) {
  const context = activeContext(canvasNode, excludeIds, settings, shiftKey);
  if (!context) return { x, y, guides: [] };

  const dims = context.dims;
  const maxX = Math.max(0, dims.width - w);
  const maxY = Math.max(0, dims.height - h);
  const guides = [];

  let nextX = clamp(x, 0, maxX);
  let nextY = clamp(y, 0, maxY);

  const snapX = bestSnap([x, x + w / 2, x + w], context.vertical, thresholdX);
  if (snapX) {
    const candidate = clamp(x + snapX.delta, 0, maxX);
    if (Math.abs(candidate - (x + snapX.delta)) < 0.01) {
      nextX = candidate;
      guides.push(verticalGuide(context, snapX.line));
    }
  } else if (settings.grid) {
    nextX = clamp(x + gridDelta(x, settings.gridSize), 0, maxX);
  }

  const snapY = bestSnap([y, y + h / 2, y + h], context.horizontal, thresholdY);
  if (snapY) {
    const candidate = clamp(y + snapY.delta, 0, maxY);
    if (Math.abs(candidate - (y + snapY.delta)) < 0.01) {
      nextY = candidate;
      guides.push(horizontalGuide(context, snapY.line));
    }
  } else if (settings.grid) {
    nextY = clamp(y + gridDelta(y, settings.gridSize), 0, maxY);
  }

  return { x: round1(nextX), y: round1(nextY), guides };
}

/**
 * Snap the edges being resized. Only edges controlled by the active handles move, so dragging
 * the east handle aligns right edges without disturbing the left edge (and vice versa).
 */
export function snapResize({
  canvasNode,
  excludeIds = new Set(),
  settings,
  placement,
  handle,
  shiftKey = false,
  thresholdX = 8,
  thresholdY = 8,
  minW = 32,
  minH = 20,
}) {
  const context = activeContext(canvasNode, excludeIds, settings, shiftKey);
  const source = {
    x: placement.x,
    y: placement.y,
    w: placement.w,
    h: placement.h,
  };
  const result = {
    x: round1(source.x),
    y: round1(source.y),
    w: round1(source.w),
    h: round1(source.h),
    guides: [],
  };
  if (!context) return result;

  const dims = context.dims;
  const movingEast = handle.includes('e');
  const movingWest = handle.includes('w');
  const movingSouth = handle.includes('s');
  const movingNorth = handle.includes('n');

  if (movingEast) {
    const anchor = source.x + source.w;
    const maxW = Math.max(minW, dims.width - source.x);
    const snap = bestSnap([anchor], context.vertical, thresholdX);
    if (snap) {
      const right = anchor + snap.delta;
      const nextW = right - source.x;
      if (nextW >= minW && nextW <= maxW + 0.01) {
        result.w = round1(nextW);
        result.guides.push(verticalGuide(context, snap.line));
      }
    } else if (settings.grid) {
      const right = source.x + Math.round(anchor / settings.gridSize) * settings.gridSize;
      const nextW = clamp(right - source.x, minW, maxW);
      result.w = round1(nextW);
    }
  } else if (movingWest) {
    const right = source.x + source.w;
    const maxX = right - minW;
    const snap = bestSnap([source.x], context.vertical, thresholdX);
    if (snap) {
      const nextX = source.x + snap.delta;
      if (nextX >= 0 && nextX <= maxX + 0.01) {
        result.x = round1(nextX);
        result.w = round1(right - nextX);
        result.guides.push(verticalGuide(context, snap.line));
      }
    } else if (settings.grid) {
      const nextX = clamp(Math.round(source.x / settings.gridSize) * settings.gridSize, 0, maxX);
      result.x = round1(nextX);
      result.w = round1(right - nextX);
    }
  }

  if (movingSouth) {
    const anchor = source.y + source.h;
    const maxH = Math.max(minH, dims.height - source.y);
    const snap = bestSnap([anchor], context.horizontal, thresholdY);
    if (snap) {
      const bottom = anchor + snap.delta;
      const nextH = bottom - source.y;
      if (nextH >= minH && nextH <= maxH + 0.01) {
        result.h = round1(nextH);
        result.guides.push(horizontalGuide(context, snap.line));
      }
    } else if (settings.grid) {
      const bottom = source.y + Math.round(anchor / settings.gridSize) * settings.gridSize;
      result.h = round1(clamp(bottom - source.y, minH, maxH));
    }
  } else if (movingNorth) {
    const bottom = source.y + source.h;
    const maxY = bottom - minH;
    const snap = bestSnap([source.y], context.horizontal, thresholdY);
    if (snap) {
      const nextY = source.y + snap.delta;
      if (nextY >= 0 && nextY <= maxY + 0.01) {
        result.y = round1(nextY);
        result.h = round1(bottom - nextY);
        result.guides.push(horizontalGuide(context, snap.line));
      }
    } else if (settings.grid) {
      const nextY = clamp(Math.round(source.y / settings.gridSize) * settings.gridSize, 0, maxY);
      result.y = round1(nextY);
      result.h = round1(bottom - nextY);
    }
  }

  return result;
}
