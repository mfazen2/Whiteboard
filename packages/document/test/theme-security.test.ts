import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  PALETTES,
  PLACEHOLDER_IMAGE,
  colorValueToHex,
  contrastRatio,
  createThemeFromPalette,
  cssColor,
  hexLuminance,
  normalizeHexColor,
  sanitizeHref,
  sanitizeImageSrc,
} from '../src/index';

describe('theme palettes', () => {
  it('offers accessible contrast for core text and action pairs in every palette', () => {
    expect(PALETTES.length).toBe(12);
    expect(PALETTES[0]!.id).toBe('mono');
    expect(new Set(PALETTES.map((palette) => palette.id)).size).toBe(PALETTES.length);
    expect(new Set(PALETTES.map((palette) => palette.name)).size).toBe(PALETTES.length);
    expect(PALETTES.map((palette) => palette.id)).toEqual([
      'mono',
      'slate',
      'forest',
      'clay',
      'ocean',
      'plum',
      'sand',
      'berry',
      'citrus',
      'lavender',
      'graphite',
      'midnight',
    ]);
    for (const palette of PALETTES) {
      expect(palette.description.length).toBeGreaterThan(8);
      for (const [token, value] of Object.entries(palette.colors)) {
        expect(normalizeHexColor(value), `${palette.name}.${token}`).toBeDefined();
      }
      expect(contrastRatio(palette.colors.text, palette.colors.background)!).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(palette.colors.mutedText, palette.colors.background)!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.colors.primaryContrast, palette.colors.primary)!).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.colors.accentContrast, palette.colors.accent)!).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps Mono crisp and high-contrast while remaining neutral', () => {
    const mono = PALETTES.find((palette) => palette.id === 'mono')!;
    expect(mono.colors.background).toBe('#ffffff');
    expect(contrastRatio(mono.colors.text, mono.colors.background)!).toBeGreaterThanOrEqual(19);
    expect(contrastRatio(mono.colors.mutedText, mono.colors.background)!).toBeGreaterThanOrEqual(9);
    expect(contrastRatio(mono.colors.accentContrast, mono.colors.accent)!).toBeGreaterThanOrEqual(12);
    expect(contrastRatio(mono.colors.background, mono.colors.surface)!).toBeGreaterThan(1.15);
    // The neutral palette stays greyscale: no hue channel dominates.
    for (const value of Object.values(mono.colors)) {
      const raw = value.slice(1);
      expect(raw.slice(0, 2)).toBe(raw.slice(2, 4));
      expect(raw.slice(2, 4)).toBe(raw.slice(4, 6));
    }
  });

  it('includes both light and dark example palettes beyond the originals', () => {
    const added = PALETTES.slice(6);
    expect(added.map((palette) => palette.name)).toEqual([
      'Sand',
      'Berry',
      'Citrus',
      'Lavender',
      'Graphite',
      'Midnight',
    ]);
    expect(added.every((palette) => palette.description.length > 0)).toBe(true);
    const midnight = PALETTES.find((palette) => palette.id === 'midnight')!;
    expect(hexLuminance(midnight.colors.background)!).toBeLessThan(0.05);
    expect(hexLuminance(midnight.colors.text)!).toBeGreaterThan(0.8);
  });

  it('creates a fresh theme copy from a palette without sharing token objects', () => {
    const theme = createThemeFromPalette('slate', { heading: 'serif', body: 'sans' });
    theme.colors.primary = '#000000';
    expect(PALETTES.find((palette) => palette.id === 'slate')?.colors.primary).not.toBe('#000000');
    expect(theme.fonts).toEqual({ heading: 'serif', body: 'sans' });
    expect(DEFAULT_THEME.colors.background).toBe('#ffffff');
  });

  it('computes luminance and contrast for supported hex formats', () => {
    expect(hexLuminance('#fff')).toBeCloseTo(1, 5);
    expect(hexLuminance('#000')).toBeCloseTo(0, 5);
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 5);
    expect(hexLuminance('white')).toBeNull();
    expect(contrastRatio('#123', 'not-a-color')).toBeNull();
    expect(normalizeHexColor(' #abc ')).toBe('#abc');
    expect(normalizeHexColor('#abcd')).toBe('#abcd');
    expect(normalizeHexColor('rgb(0,0,0)')).toBeUndefined();
  });

  it('resolves color values and rejects unsafe style values', () => {
    expect(cssColor({ token: 'primary' })).toBe('var(--color-primary)');
    expect(cssColor({ value: '#123456' })).toBe('#123456');
    expect(cssColor({ value: '#123456; background:url(javascript:alert(1))' })).toBeUndefined();
    expect(cssColor({ token: 'nope' as any })).toBeUndefined();
    expect(colorValueToHex({ token: 'text' }, DEFAULT_THEME)).toBe(DEFAULT_THEME.colors.text);
    expect(colorValueToHex({ value: '#abc' }, DEFAULT_THEME)).toBe('#abc');
    expect(colorValueToHex(undefined, DEFAULT_THEME)).toBeUndefined();
  });
});

describe('URL sanitizers', () => {
  it('keeps safe link protocols and fragments', () => {
    expect(sanitizeHref('https://example.com/a?b=1#c')).toBe('https://example.com/a?b=1#c');
    expect(sanitizeHref('http://example.com')).toBe('http://example.com/');
    expect(sanitizeHref('mailto:hello@example.com')).toBe('mailto:hello@example.com');
    expect(sanitizeHref('tel:+15551234567')).toBe('tel:+15551234567');
    expect(sanitizeHref('/about')).toBe('/about');
    expect(sanitizeHref('#pricing')).toBe('#pricing');
  });

  it('rejects script, data, protocol-relative, and malformed links', () => {
    for (const bad of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      ' javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      '//evil.example/phish',
      'file:///etc/passwd',
      'not a url',
      '',
    ]) {
      expect(sanitizeHref(bad)).toBe('#');
    }
    expect(sanitizeHref(null)).toBe('#');
    expect(sanitizeHref(42)).toBe('#');
  });

  it('allows only http(s), root-relative, and image data sources for images', () => {
    expect(sanitizeImageSrc('https://cdn.example/image.png')).toBe('https://cdn.example/image.png');
    expect(sanitizeImageSrc('/assets/photo.webp')).toBe('/assets/photo.webp');
    expect(sanitizeImageSrc('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
    expect(PLACEHOLDER_IMAGE.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'data:image/svg+xml,<svg onload=alert(1)>',
      'data:image/svg+xml;charset=utf-8,%3Csvg%20onload%3Dalert(1)%3E',
      PLACEHOLDER_IMAGE,
      'data:image/png;base64,AAAA");alert(1)//',
      '//evil.example/image.png',
      'vbscript:foo',
      'not a url',
      '',
    ]) {
      expect(sanitizeImageSrc(bad)).toBe('');
    }
  });
});
