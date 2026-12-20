import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  PLACEHOLDER_IMAGE,
  createDocument,
  createNode,
  createStarterDocument,
  type WhiteboardNode,
  type SiteDocument,
} from '@whiteboard/document';
import { SiteRenderer, renderSiteToHtml } from '../src/index';

function normalizeHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<([a-zA-Z0-9]+)([^>]*)>/g, (_match, tag: string, rawAttrs: string) => {
      let attrs = rawAttrs.trim();
      if (attrs.endsWith('/')) attrs = attrs.slice(0, -1).trim();
      const list = Array.from(attrs.matchAll(/([a-zA-Z0-9:_-]+)="([^"]*)"/g))
        .map((attr) => `${attr[1]}="${attr[2]}"`)
        .sort();
      return `<${tag}${list.length ? ` ${list.join(' ')}` : ''}>`;
    })
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim();
}

function reactHtml(doc: SiteDocument, mode: 'edit' | 'preview' | 'publish'): string {
  return renderToStaticMarkup(createElement(SiteRenderer, { doc, mode }));
}

function blankWith(node: WhiteboardNode): SiteDocument {
  const doc = createDocument('Unsafe test', { id: 'site_unsafe' });
  doc.root.children = [node];
  return doc;
}

function node(type: WhiteboardNode['type'], id: string, overrides: Partial<WhiteboardNode> = {}): WhiteboardNode {
  return { ...createNode(type as any, { id }), ...overrides };
}

describe('renderSiteToHtml structure', () => {
  const doc = createStarterDocument();
  const html = renderSiteToHtml(doc, 'publish');

  it('renders semantic page landmarks and node metadata', () => {
    expect(html.startsWith('<main class="site-root" data-mode="publish">')).toBe(true);
    expect(html.endsWith('</main>')).toBe(true);
    expect(html).toContain('<section class="sb-sec_hero" data-node-id="sec_hero" data-node-type="section"');
    expect(html).toContain('<div class="sb-inner-sec_hero">');
    expect(html).toContain('<h1>A calm place for your ideas.</h1>');
    expect(html).toContain('<h2>Layouts that stay simple</h2>');
    expect(html).toContain('<div class="sb-cvs_showcase" data-node-id="cvs_showcase" data-node-type="canvas">');
    expect(html).toContain('<a class="sb-link" href="#">Start exploring</a>');
    expect(html).toContain('<img class="sb-img"');
    expect(html).not.toContain('sb-empty-hint');
    expect(html).not.toContain('sb-empty-page');
    expect(html).not.toContain('data-node-id="root"');
  });

  it('adds empty-state hints only in edit mode', () => {
    const blank = createDocument('Blank', { id: 'site_blank' });
    const editHtml = renderSiteToHtml(blank, 'edit');
    expect(editHtml).toContain('sb-empty-page');
    expect(renderSiteToHtml(blank, 'publish')).not.toContain('sb-empty-page');

    const withEmptyStack = createDocument('Empty stack', { id: 'site_empty' });
    withEmptyStack.root.children = [node('section', 'sec_empty', { children: [node('stack', 'stk_empty', { children: [] })] })];
    expect(renderSiteToHtml(withEmptyStack, 'edit')).toContain('Drop components here');
    expect(renderSiteToHtml(withEmptyStack, 'publish')).not.toContain('Drop components here');
  });

  it('emits motion data attributes according to the render mode', () => {
    const motionDoc = createDocument('Motion', { id: 'site_motion' });
    motionDoc.root.children = [
      node('section', 'sec_motion', {
        children: [
          node('heading', 'hdg_motion', {
            motion: {
              entrance: { preset: 'rise', trigger: 'scroll', duration: 600, delay: 0, easing: 'ease-out' },
              hover: 'lift',
            },
          }),
        ],
      }),
    ];
    const publish = renderSiteToHtml(motionDoc, 'publish');
    expect(publish).toContain('data-motion-trigger="scroll"');
    expect(publish).toContain('data-hover="lift"');
    const edit = renderSiteToHtml(motionDoc, 'edit');
    expect(edit).not.toContain('data-motion-trigger');
    expect(edit).toContain('data-hover="lift"');
  });
});

describe('static HTML sanitization and escaping', () => {
  it('escapes text, labels, attributes, and titles, and neutralizes unsafe URLs', () => {
    const heading = node('heading', 'hdg_bad', {
      props: { level: 2, text: '<script>alert("x")</script> & friends' },
    });
    const button = node('button', 'btn_bad', {
      props: { label: '<b>Click</b> & go', href: 'javascript:alert(1)' },
    });
    const image = node('image', 'img_bad', {
      props: { src: 'javascript:alert(1)', alt: '" onerror="alert(1)', aspect: '1/1' },
    });
    const text = node('text', 'txt_bad', { props: { text: 'Line one\nLine two & <three>' } });
    const doc = blankWith(node('section', 'sec_bad', { children: [heading, button, image, text] }));
    const html = renderSiteToHtml(doc, 'publish');

    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; friends');
    expect(html).toContain('&lt;b&gt;Click&lt;/b&gt; &amp; go');
    expect(html).toContain('<a class="sb-link" href="#">');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('<b>Click</b>');
    expect(html).toContain('src="' + PLACEHOLDER_IMAGE.replace(/&/g, '&amp;') + '"');
    expect(html).not.toContain(' onerror="alert(1)"');
    expect(html).toContain('alt="&quot; onerror=&quot;alert(1)"');
    expect(html).toContain('<p>Line one\nLine two &amp; &lt;three&gt;</p>');
  });

  it('keeps safe image URLs and heading levels within their allowed range', () => {
    const image = node('image', 'img_ok', {
      props: { src: 'https://cdn.example/photo.png?x=1&y=2', alt: 'A "quoted" photo', aspect: '1/1' },
    });
    const heading = node('heading', 'hdg_level', { props: { level: 99, text: 'High level' } });
    const low = node('heading', 'hdg_low', { props: { level: -3, text: 'Low level' } });
    const doc = blankWith(node('section', 'sec_ok', { children: [image, heading, low] }));
    const html = renderSiteToHtml(doc, 'publish');
    expect(html).toContain('src="https://cdn.example/photo.png?x=1&amp;y=2"');
    expect(html).toContain('alt="A &quot;quoted&quot; photo"');
    expect(html).toContain('<h4>High level</h4>');
    expect(html).toContain('<h1>Low level</h1>');
  });
});

describe('React renderer and static serializer parity', () => {
  const cases: Array<[string, SiteDocument]> = [
    ['neutral starter', createStarterDocument()],
    ['blank document', createDocument('Blank', { id: 'site_blank' })],
    [
      'empty containers and sanitized content',
      blankWith(
        node('section', 'sec_parity', {
          children: [
            node('heading', 'hdg_parity', {
              props: { text: 'Normal title', level: 2 },
              motion: {
                entrance: { preset: 'fade', trigger: 'load', duration: 500, delay: 0, easing: 'ease-out' },
                hover: 'zoom',
              },
            }),
            node('stack', 'stk_parity', { children: [] }),
            node('canvas', 'cvs_parity', { children: [] }),
            node('button', 'btn_parity', { props: { label: 'Go', href: '/about' } }),
            node('image', 'img_parity', { props: { src: '/photo.webp', alt: 'Photo', aspect: '16/9' } }),
          ],
        }),
      ),
    ],
  ];

  for (const [label, doc] of cases) {
    for (const mode of ['publish', 'preview', 'edit'] as const) {
      it(`matches for ${label} in ${mode} mode`, () => {
        const react = normalizeHtml(reactHtml(doc, mode));
        const serialized = normalizeHtml(renderSiteToHtml(doc, mode));
        expect(serialized).toBe(react);
      });
    }
  }
});
