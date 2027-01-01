import { describe, expect, it } from 'vitest';
import { compileDocumentCss, compileStandaloneHtml } from '../src/index';
import {
  DEFAULT_THEME,
  createDocument,
  createNode,
  createStarterDocument,
  type WhiteboardNode,
  type SiteDocument,
  type Theme,
} from '@whiteboard/document';

function node(type: WhiteboardNode['type'], id: string, overrides: Partial<WhiteboardNode> = {}): WhiteboardNode {
  return { ...createNode(type as any, { id }), ...overrides };
}

function canvasDoc(stackAt: 'tablet' | 'mobile' | 'never'): SiteDocument {
  const doc = createDocument('Canvas test', { id: 'site_canvas' });
  const heading = node('heading', 'hdg_free', { placement: { x: 10, y: 20, w: 300, h: 120 } });
  const canvas = node('canvas', 'cvs_free', {
    props: { designWidth: 1120, designHeight: 560, stackAt },
    children: [heading],
  });
  doc.root.children = [canvas];
  return doc;
}

describe('compileDocumentCss for the neutral starter', () => {
  const css = compileDocumentCss(createStarterDocument());

  it('emits scoped theme variables and base resets', () => {
    expect(css).toContain('*,*::before,*::after{box-sizing:border-box}');
    expect(css).toContain(`.site-root{--color-background:${DEFAULT_THEME.colors.background}`);
    expect(css).toContain(`--color-primary:${DEFAULT_THEME.colors.primary}`);
    expect(css).toContain('--font-heading:ui-sans-serif');
    expect(css).toContain('min-height:100vh');
  });

  it('scales canvas children in design units and stacks them at the configured breakpoint', () => {
    expect(css).toContain('.site-root .sb-cvs_showcase{position:relative;display:block;width:100%;container-type:inline-size');
    expect(css).toContain('aspect-ratio:1120 / 560');
    expect(css).toContain('--u:calc(100cqw / 1120)');
    expect(css).toContain(
      '.site-root .sb-cvs_showcase > .sb-stk_card_palette{position:absolute;left:calc(508 * var(--u));top:calc(196 * var(--u));width:calc(280 * var(--u))}',
    );
    expect(css).toContain(
      '.site-root .sb-cvs_showcase > .sb-btn_canvas{position:absolute;left:calc(64 * var(--u));top:calc(340 * var(--u));width:calc(232 * var(--u))}',
    );
    expect(css).toContain('@media (max-width: 767.98px){');
    expect(css).toContain(
      '.site-root .sb-cvs_showcase > .sb-img_art{position:static;left:auto;top:auto;width:auto;height:auto;z-index:auto}',
    );
    expect(css).toContain('.site-root .sb-cvs_showcase > .sb-btn_canvas{align-self:flex-start}');
    expect(css).not.toContain('max-width: 1023.98px');
  });

  it('emits only the motion keyframes and rules that are actually used', () => {
    expect(css).toContain('@keyframes sb-kf-rise');
    expect(css).toContain('@keyframes sb-kf-zoom');
    expect(css).toContain('@keyframes sb-kf-fade');
    expect(css).not.toContain('@keyframes sb-kf-slide-left');
    expect(css).not.toContain('@keyframes sb-kf-slide-right');
    expect(css).toContain(
      '.motion-ready .site-root .sb-hdg_hero[data-motion-trigger="load"]{animation:sb-kf-rise var(--m-duration) var(--m-ease) var(--m-delay) backwards}',
    );
    expect(css).toContain(
      '.motion-ready .site-root .sb-stk_card_clarity[data-motion-trigger="scroll"]:not(.sb-visible){opacity:0}',
    );
    expect(css).toContain(
      '.motion-ready .site-root .sb-stk_card_clarity[data-motion-trigger="scroll"].sb-visible{animation:sb-kf-rise',
    );
    expect(css).toContain('@media (prefers-reduced-motion: no-preference){');
  });

  it('keeps container width rules coherent for nested flow layouts', () => {
    expect(css).toContain('.site-root .sb-stk_hero{');
    expect(css).toContain('.site-root .sb-stk_feature_flow{');
    expect(css).toContain('grid-template-columns:repeat(3,minmax(0,1fr))');
    expect(css).toContain('.site-root .sb-grd_features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))');
  });

  it('makes container children of rows flexible and wraps them with a minimum width', () => {
    const doc = createDocument('Row layout', { id: 'site_row' });
    const first = node('stack', 'stk_row_a', { children: [] });
    const second = node('stack', 'stk_row_b', { children: [] });
    const row = node('row', 'row_main', { props: { wrap: true }, children: [first, second] });
    doc.root.children = [node('section', 'sec_row', { children: [row] })];
    const rowCss = compileDocumentCss(doc);
    expect(rowCss).toContain(
      '.site-root .sb-stk_row_a{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;flex:1 1 0;min-width:min(100%, calc(220 * var(--u)))',
    );
    expect(rowCss).toContain('.site-root .sb-row_main{display:flex;flex-direction:row;flex-wrap:wrap;');
  });

  it('keeps grid children intrinsic and collapses multi-column grids on mobile', () => {
    const doc = createDocument('Grid layout', { id: 'site_grid' });
    const grid = node('grid', 'grd_cards', {
      style: { columns: 3 },
      children: [
        node('heading', 'hdg_card', { props: { text: 'Card heading', level: 2 } }),
        node('button', 'btn_card', { props: { label: 'Go', href: '#' } }),
        node('stack', 'stk_card', { children: [] }),
      ],
    });
    const single = node('grid', 'grd_single', { style: { columns: 1 }, children: [] });
    doc.root.children = [node('section', 'sec_grid', { children: [grid, single] })];

    const css = compileDocumentCss(doc);
    const headingStart = css.indexOf('.site-root .sb-hdg_card{');
    const headingRule = css.slice(headingStart, css.indexOf('}', headingStart));
    expect(headingRule).toContain('min-width:0;justify-self:start');
    const buttonStart = css.indexOf('.site-root .sb-btn_card{');
    const buttonRule = css.slice(buttonStart, css.indexOf('}', buttonStart));
    expect(buttonRule).toContain('min-width:0;justify-self:start');
    expect(css).toContain('@media (max-width: 767.98px){\n.site-root .sb-grd_cards{grid-template-columns:minmax(0,1fr)}\n}');
    expect(css).not.toContain('.site-root .sb-grd_single{grid-template-columns:minmax(0,1fr)}');
  });
});

describe('canvas stack behavior', () => {
  it('omits any stacking media query when stackAt is never', () => {
    const css = compileDocumentCss(canvasDoc('never'));
    expect(css).toContain('--u:calc(100cqw / 1120)');
    expect(css).toContain(
      '.site-root .sb-cvs_free > .sb-hdg_free{position:absolute;left:calc(10 * var(--u));top:calc(20 * var(--u));width:calc(300 * var(--u));height:calc(120 * var(--u))}',
    );
    expect(css).not.toContain('@media (max-width:');
    expect(css).not.toContain('@media (min-width:');
  });

  it('uses the tablet breakpoint when configured', () => {
    const css = compileDocumentCss(canvasDoc('tablet'));
    expect(css).toContain('@media (max-width: 1023.98px){');
    expect(css).toContain('.site-root .sb-cvs_free{--u:1px;aspect-ratio:auto;height:auto;display:flex;flex-direction:column');
    expect(css).not.toContain('@media (max-width: 767.98px)');
  });

  it('falls back to a mobile stack and safe defaults for invalid canvas metadata', () => {
    const doc = canvasDoc('mobile');
    const canvas = doc.root.children![0]!;
    canvas.props = { designWidth: 'huge', designHeight: 'bad', stackAt: 'sometimes' };
    const css = compileDocumentCss(doc);
    expect(css).toContain('aspect-ratio:1120 / 560');
    expect(css).toContain('@media (max-width: 767.98px)');
  });
});

describe('style safety and determinism', () => {
  function unsafeDoc(): SiteDocument {
    const doc = createDocument('Safe site', { id: 'site_safe' });
    const heading = node('heading', 'hdg_unsafe', {
      props: { text: 'Hello', level: 2 },
      style: {
        background: { value: 'red;}</style><script>alert(1)</script>' },
        color: { value: '#abc' },
        fontSize: '12; color: red' as any,
        paddingX: Number.NaN,
        gap: Infinity,
        borderWidth: 2,
        borderColor: { value: 'url(javascript:alert(1))' },
        shadow: 'huge' as any,
      },
    });
    doc.root.children = [node('section', 'sec_safe', { children: [heading] })];
    doc.theme = {
      name: 'Unsafe theme',
      colors: { ...doc.theme.colors, primary: '#fff;}</style><script>alert(2)</script>', background: 'red' },
      fonts: { heading: 'comic-sans' as any, body: 'sans' },
    };
    return doc;
  }

  it('rejects CSS injection attempts and falls back for invalid theme values', () => {
    const css = compileDocumentCss(unsafeDoc());
    expect(css).not.toContain('alert(');
    expect(css).not.toContain('</style>');
    expect(css).not.toContain('<script');
    expect(css).not.toContain('url(javascript');
    expect(css).toContain(`--color-primary:${DEFAULT_THEME.colors.primary}`);
    expect(css).toContain(`--color-background:${DEFAULT_THEME.colors.background}`);
    expect(css).toContain('--font-heading:ui-sans-serif');

    const start = css.indexOf('.site-root .sb-hdg_unsafe{');
    expect(start).toBeGreaterThan(-1);
    const nodeRule = css.slice(start, css.indexOf('}', start));
    // Valid literal color and border still compile; default border color is used when invalid.
    expect(nodeRule).toContain('color:#abc');
    expect(nodeRule).toContain('border:calc(2 * var(--u)) solid var(--color-border)');
    // Invalid numeric values are omitted rather than printed as NaN/Infinity or injected.
    expect(nodeRule).not.toContain('font-size');
    expect(nodeRule).not.toContain('padding');
    expect(nodeRule).not.toContain('gap');
    expect(nodeRule).not.toContain('background');
    expect(nodeRule).not.toContain('box-shadow');
    expect(nodeRule).not.toContain('NaN');
    expect(nodeRule).not.toContain('Infinity');
  });

  it('is deterministic for the same input', () => {
    const doc = createStarterDocument();
    expect(compileDocumentCss(doc)).toBe(compileDocumentCss(doc));
    expect(compileDocumentCss(doc)).toBe(compileDocumentCss(structuredClone(doc)));
  });

  it('sanitizes finite style values and clamps out-of-range numbers', () => {
    const doc = createDocument('Clamp', { id: 'site_clamp' });
    const heading = node('heading', 'hdg_clamp', {
      style: { fontSize: 99999, lineHeight: -4, textAlign: 'justify' as any, fontWeight: 2000, paddingX: -50 },
    });
    doc.root.children = [node('section', 'sec_clamp', { children: [heading] })];
    const css = compileDocumentCss(doc);
    expect(css).toContain('font-size:calc(400 * var(--u))');
    expect(css).toContain('line-height:0.8');
    expect(css).toContain('font-weight:900');
    expect(css).not.toContain('text-align:justify');
    expect(css).toContain('padding:0px 0px');
  });
});

describe('motion compilation', () => {
  function motionDoc(): SiteDocument {
    const doc = createDocument('Motion', { id: 'site_motion' });
    const heading = node('heading', 'hdg_slide', {
      motion: {
        entrance: {
          preset: 'slide-left',
          trigger: 'load',
          duration: 800,
          delay: 120,
          easing: 'ease-in-out',
          distance: 40,
        },
        hover: 'lift',
      },
    });
    const text = node('text', 'txt_zoom', {
      motion: {
        entrance: { preset: 'zoom', trigger: 'scroll', duration: 1200, delay: 0, easing: 'linear' },
        hover: 'zoom',
      },
    });
    doc.root.children = [node('section', 'sec_motion', { children: [heading, text] })];
    return doc;
  }

  it('wires presets, timing variables, triggers, hovers, and easing', () => {
    const css = compileDocumentCss(motionDoc());
    expect(css).toContain('@keyframes sb-kf-slide-left');
    expect(css).toContain('@keyframes sb-kf-zoom');
    expect(css).not.toContain('@keyframes sb-kf-rise');
    expect(css).not.toContain('@keyframes sb-kf-fade');
    expect(css).toContain(
      '.site-root .sb-hdg_slide{--m-duration:800ms;--m-delay:120ms;--m-ease:cubic-bezier(0.65, 0, 0.35, 1);--m-distance:calc(40 * var(--u));--m-scale:0.94}',
    );
    expect(css).toContain('transition:translate 200ms cubic-bezier(0.22, 1, 0.36, 1), scale 200ms cubic-bezier(0.22, 1, 0.36, 1)');
    expect(css).toContain('.site-root .sb-hdg_slide:hover{translate:0 -4px}');
    expect(css).toContain('.site-root .sb-txt_zoom:hover{scale:1.03}');
    expect(css).toContain(
      '.motion-ready .site-root .sb-txt_zoom[data-motion-trigger="scroll"].sb-visible{animation:sb-kf-zoom var(--m-duration) var(--m-ease) var(--m-delay) backwards}',
    );
    const mediaIndex = css.indexOf('@media (prefers-reduced-motion: no-preference){');
    expect(mediaIndex).toBeGreaterThan(-1);
    expect(css.slice(0, mediaIndex)).not.toContain('.site-root .sb-hdg_slide:hover');
  });

  it('clamps extreme timing values and omits motion CSS when no node is animated', () => {
    const doc = motionDoc();
    doc.root.children![0]!.children![0]!.motion = {
      entrance: { preset: 'fade', trigger: 'load', duration: 999999, delay: -50, easing: 'nope' as any, distance: 9000 },
    };
    const css = compileDocumentCss(doc);
    expect(css).toContain('--m-duration:10000ms;--m-delay:0ms');
    expect(css).toContain('--m-ease:cubic-bezier(0.22, 1, 0.36, 1)');
    expect(css).toContain('--m-distance:calc(600 * var(--u))');

    const quiet = createStarterDocument();
    const stripMotion = (target: WhiteboardNode) => {
      delete target.motion;
      for (const child of target.children ?? []) stripMotion(child);
    };
    stripMotion(quiet.root);
    const quietCss = compileDocumentCss(quiet);
    expect(quietCss).not.toContain('@keyframes sb-kf-');
    expect(quietCss).not.toContain('prefers-reduced-motion');
  });
});

describe('compileStandaloneHtml', () => {
  it('wraps rendered markup with escaped metadata, styles, and the motion bootstrap', () => {
    const doc = createDocument('My </title><script>alert("x")</script> site', { id: 'site_export' });
    doc.root.children = [
      node('section', 'sec_export', {
        children: [
          node('heading', 'hdg_export', {
            motion: {
              entrance: { preset: 'fade', trigger: 'load', duration: 500, delay: 0, easing: 'ease-out' },
            },
          }),
        ],
      }),
    ];
    const html = compileStandaloneHtml(doc, '<main class="site-root"><h1>Hello</h1></main>');
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
    expect(html).toContain('<title>My &lt;/title&gt;&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; site</title>');
    expect(html).not.toContain('<title>My </title>');
    expect(html).toContain('<main class="site-root"><h1>Hello</h1></main>');
    expect(html).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(html).toContain("root.classList.add('motion-ready')");
    expect(html).toContain('IntersectionObserver');
    expect(html).toContain('classList.add(\'sb-visible\')');
    expect(html.trim().endsWith('</html>')).toBe(true);
  });
});
