import {
  COLOR_TOKENS,
  FONT_KEYS,
  type ColorToken,
  type ColorValue,
  type FontKey,
  type Theme,
} from './types';

export const COLOR_TOKEN_META: Record<ColorToken, { label: string; description: string }> = {
  background: { label: 'Page background', description: 'Base canvas behind sections and pages' },
  surface: { label: 'Surface', description: 'Cards, callouts, and raised areas' },
  text: { label: 'Text', description: 'Primary headings and body copy' },
  mutedText: { label: 'Muted text', description: 'Secondary copy and captions' },
  primary: { label: 'Primary', description: 'Main actions and emphasis' },
  primaryContrast: { label: 'On primary', description: 'Text placed on primary color' },
  accent: { label: 'Accent', description: 'Supporting highlights and secondary actions' },
  accentContrast: { label: 'On accent', description: 'Text placed on accent color' },
  border: { label: 'Border', description: 'Hairlines and card outlines' },
};

export interface PalettePreset {
  id: string;
  name: string;
  description: string;
  colors: Record<ColorToken, string>;
}

const palette = (
  id: string,
  name: string,
  description: string,
  colors: [string, string, string, string, string, string, string, string, string],
): PalettePreset => ({
  id,
  name,
  description,
  colors: Object.fromEntries(COLOR_TOKENS.map((token, index) => [token, colors[index]])) as Record<
    ColorToken,
    string
  >,
});

export const PALETTES: PalettePreset[] = [
  palette('mono', 'Mono', 'A quiet, neutral starting point', [
    '#ffffff',
    '#f4f4f2',
    '#171717',
    '#666666',
    '#171717',
    '#ffffff',
    '#525252',
    '#ffffff',
    '#e4e4e2',
  ]),
  palette('slate', 'Slate', 'Cool and precise', [
    '#ffffff',
    '#f1f5f9',
    '#0f172a',
    '#526075',
    '#1d4ed8',
    '#ffffff',
    '#0f766e',
    '#ffffff',
    '#dbe3ed',
  ]),
  palette('forest', 'Forest', 'Grounded and organic', [
    '#fbfcf8',
    '#eef3e8',
    '#172116',
    '#566153',
    '#23613a',
    '#ffffff',
    '#a55a17',
    '#ffffff',
    '#dce5d4',
  ]),
  palette('clay', 'Clay', 'Warm and editorial', [
    '#fdfaf6',
    '#f5ede5',
    '#2b1e18',
    '#705a50',
    '#a14424',
    '#ffffff',
    '#2f5d62',
    '#ffffff',
    '#ead9cc',
  ]),
  palette('ocean', 'Ocean', 'Fresh and dependable', [
    '#f8fbfc',
    '#e9f2f5',
    '#102328',
    '#506870',
    '#0e6b84',
    '#ffffff',
    '#c05621',
    '#ffffff',
    '#d5e3e7',
  ]),
  palette('plum', 'Plum', 'Expressive but composed', [
    '#fcfafd',
    '#f3edf8',
    '#21162a',
    '#66556f',
    '#6633a6',
    '#ffffff',
    '#b0446a',
    '#ffffff',
    '#e5daec',
  ]),
];

export const FONT_STACKS: Record<FontKey, { label: string; stack: string }> = {
  sans: {
    label: 'Neutral sans',
    stack:
      'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  serif: {
    label: 'Editorial serif',
    stack: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  },
  mono: {
    label: 'Monospace',
    stack:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  },
};

export const FONT_PAIRINGS: Array<{ id: string; label: string; heading: FontKey; body: FontKey }> = [
  { id: 'neutral', label: 'Neutral', heading: 'sans', body: 'sans' },
  { id: 'editorial', label: 'Editorial', heading: 'serif', body: 'sans' },
  { id: 'classic', label: 'Classic serif', heading: 'serif', body: 'serif' },
  { id: 'technical', label: 'Technical', heading: 'mono', body: 'sans' },
];

export const DEFAULT_THEME: Theme = {
  name: 'Mono',
  colors: { ...PALETTES[0]!.colors },
  fonts: { heading: 'sans', body: 'sans' },
};

export function cloneTheme(theme: Theme): Theme {
  return { name: theme.name, colors: { ...theme.colors }, fonts: { ...theme.fonts } };
}

export function createThemeFromPalette(
  paletteId: string,
  fonts: Theme['fonts'] = { heading: 'sans', body: 'sans' },
): Theme {
  const found = PALETTES.find((item) => item.id === paletteId) ?? PALETTES[0]!;
  return { name: found.name, colors: { ...found.colors }, fonts: { ...fonts } };
}

export function isColorToken(value: unknown): value is ColorToken {
  return typeof value === 'string' && (COLOR_TOKENS as readonly string[]).includes(value);
}

export function isFontKey(value: unknown): value is FontKey {
  return typeof value === 'string' && (FONT_KEYS as readonly string[]).includes(value);
}

export function colorValueToHex(value: ColorValue | undefined, theme: Theme): string | undefined {
  if (!value) return undefined;
  if ('token' in value) return theme.colors[value.token];
  return normalizeHexColor(value.value);
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export function normalizeHexColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return HEX_COLOR.test(trimmed) ? trimmed : undefined;
}

/** Relative luminance (WCAG) for a hex color, or null when the value is not a supported hex color. */
export function hexLuminance(hex: string): number | null {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return null;
  const raw = normalized.slice(1);
  const full =
    raw.length === 3 || raw.length === 4
      ? raw
          .slice(0, 3)
          .split('')
          .map((char) => char + char)
          .join('')
      : raw.slice(0, 6);
  const channels = [0, 2, 4].map((offset) => parseInt(full.slice(offset, offset + 2), 16) / 255);
  const [r, g, b] = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: string, background: string): number | null {
  const fg = hexLuminance(foreground);
  const bg = hexLuminance(background);
  if (fg === null || bg === null) return null;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
