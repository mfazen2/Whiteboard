import { normalizeHexColor, isColorToken } from './theme';
import type { ColorValue } from './types';

/**
 * Allow only clearly safe link protocols. Relative paths must be root-relative or hash links.
 * This is shared by the renderer and the CSS compiler as a defense-in-depth measure.
 */
export function sanitizeHref(input: unknown): string {
  if (typeof input !== 'string') return '#';
  const value = input.trim();
  if (value === '') return '#';
  if (value.startsWith('#')) return value;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:' || url.protocol === 'tel:') {
      return url.href;
    }
  } catch {
    // Fall through to the safe default.
  }
  return '#';
}

// Only base64 raster images are accepted as data URLs. SVG data URLs are rejected outright;
// the built-in SVG placeholder is applied by the renderer as a fallback, never trusted from input.
const DATA_RASTER_IMAGE = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/]+={0,2}$/i;

/** Images may be http(s), root-relative, or base64 raster data images. */
export function sanitizeImageSrc(input: unknown): string {
  if (typeof input !== 'string') return '';
  const value = input.trim();
  if (value === '') return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (DATA_RASTER_IMAGE.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    // Ignore malformed URLs.
  }
  return '';
}

/** Resolve a style color to a safe CSS value (theme variable or literal hex). */
export function cssColor(value: ColorValue | undefined): string | undefined {
  if (!value || typeof value !== 'object') return undefined;
  if ('token' in value) {
    return isColorToken(value.token) ? `var(--color-${value.token})` : undefined;
  }
  if ('value' in value) {
    const hex = normalizeHexColor(value.value);
    return hex ?? undefined;
  }
  return undefined;
}
