export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function clampNumber(value, min, max, fallback) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  if (numeric === undefined) return undefined;
  return clamp(numeric, min, max);
}

export function snap(value, step) {
  return Math.round(value / step) * step;
}

export function round1(value) {
  return Math.round(value * 10) / 10;
}

export function collectSubtreeIds(node) {
  const ids = [node.id];
  for (const child of node.children ?? []) ids.push(...collectSubtreeIds(child));
  return ids;
}

export function collectSubtree(node) {
  return collectSubtreeIds(node);
}

export function canvasDims(node) {
  const width = clampNumber(node?.props?.designWidth, 240, 4000, 1120);
  const height = clampNumber(node?.props?.designHeight, 120, 10000, 560);
  const stackAt = ['tablet', 'mobile', 'never'].includes(node?.props?.stackAt) ? node.props.stackAt : 'mobile';
  return { width, height, stackAt };
}

export function isStackedCanvas(node, viewportWidth) {
  if (!node || node.type !== 'canvas') return false;
  const { stackAt } = canvasDims(node);
  if (stackAt === 'tablet') return viewportWidth <= 1023.98;
  if (stackAt === 'mobile') return viewportWidth <= 767.98;
  return false;
}

export function defaultPlacementFor(canvasNode, nodeType, defaultSize, offsetIndex = 0) {
  const { width, height } = canvasDims(canvasNode);
  const w = Math.min(defaultSize?.w || 240, Math.max(120, width - 96));
  const offset = ((offsetIndex || 0) % 6) * 24;
  return {
    x: clamp(48 + offset, 0, Math.max(0, width - w)),
    y: clamp(48 + offset, 0, Math.max(0, height - (defaultSize?.h || 80))),
    w,
  };
}
