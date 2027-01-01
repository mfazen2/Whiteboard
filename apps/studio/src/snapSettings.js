export const SNAP_STORAGE_KEY = 'whiteboard:snap:v1';

export const SNAP_GRID_SIZES = [4, 8, 16];

export const DEFAULT_SNAP_SETTINGS = {
  enabled: true,
  canvas: true,
  elements: true,
  grid: false,
  gridSize: 8,
};

export function normalizeSnapSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    enabled: source.enabled !== false,
    canvas: source.canvas !== false,
    elements: source.elements !== false,
    grid: source.grid === true,
    gridSize: SNAP_GRID_SIZES.includes(Number(source.gridSize)) ? Number(source.gridSize) : 8,
  };
}

export function loadSnapSettings() {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_SNAP_SETTINGS };
    const raw = window.localStorage.getItem(SNAP_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SNAP_SETTINGS };
    return normalizeSnapSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SNAP_SETTINGS };
  }
}

export function saveSnapSettings(value) {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(SNAP_STORAGE_KEY, JSON.stringify(normalizeSnapSettings(value)));
  } catch {
    // Local storage can be unavailable in private browsing or when the quota is full.
  }
}
