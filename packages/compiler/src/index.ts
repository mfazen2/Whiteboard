import {
  COLOR_TOKENS,
  DEFAULT_THEME,
  FONT_STACKS,
  cssColor,
  getDefaultCanvasSize,
  normalizeHexColor,
  type WhiteboardNode,
  type CanvasStackAt,
  type MotionEasing,
  type MotionPreset,
  type NodeStyle,
  type SiteDocument,
  type Theme,
} from '@whiteboard/document';

const SHADOWS: Record<string, string> = {
  sm: '0 1px 2px rgba(0, 0, 0, 0.06), 0 2px 8px rgba(0, 0, 0, 0.05)',
  md: '0 12px 28px rgba(0, 0, 0, 0.10), 0 2px 6px rgba(0, 0, 0, 0.06)',
  lg: '0 24px 60px rgba(0, 0, 0, 0.14), 0 4px 12px rgba(0, 0, 0, 0.06)',
};

const EASING: Record<MotionEasing, string> = {
  'ease-out': 'cubic-bezier(0.22, 1, 0.36, 1)',
  'ease-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
  linear: 'linear',
};

const MOTION_KEYFRAMES: Record<MotionPreset, string> = {
  fade: 'sb-kf-fade',
  rise: 'sb-kf-rise',
  'slide-left': 'sb-kf-slide-left',
  'slide-right': 'sb-kf-slide-right',
  zoom: 'sb-kf-zoom',
};

const KEYFRAME_CSS: Record<MotionPreset, string> = {
  fade: '@keyframes sb-kf-fade{from{opacity:0}to{opacity:1}}',
  rise: '@keyframes sb-kf-rise{from{opacity:0;translate:0 var(--m-distance)}to{opacity:1;translate:0 0}}',
  'slide-left':
    '@keyframes sb-kf-slide-left{from{opacity:0;translate:calc(var(--m-distance) * -1) 0}to{opacity:1;translate:0 0}}',
  'slide-right':
    '@keyframes sb-kf-slide-right{from{opacity:0;translate:var(--m-distance) 0}to{opacity:1;translate:0 0}}',
  zoom: '@keyframes sb-kf-zoom{from{opacity:0;scale:var(--m-scale)}to{opacity:1;scale:1}}',
};

const ASPECT_RATIOS: Record<string, string> = {
  '16/9': '16 / 9',
  '4/3': '4 / 3',
  '1/1': '1 / 1',
  '3/4': '3 / 4',
};

const ALIGN_VALUES = new Set(['flex-start', 'center', 'flex-end', 'stretch']);
const JUSTIFY_VALUES = new Set(['flex-start', 'center', 'flex-end', 'space-between']);
const TEXT_ALIGN_VALUES = new Set(['left', 'center', 'right']);
const STACK_AT_VALUES = new Set(['tablet', 'mobile', 'never']);

function fmt(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function clampNum(value: unknown, min: number, max: number, fallback?: number): number | undefined {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  if (numeric === undefined) return undefined;
  return Math.min(max, Math.max(min, numeric));
}

/** Lengths compiled as `calc(value * var(--u))`: design px inside a canvas, px everywhere else. */
function u(value: number): string {
  return value === 0 ? '0px' : `calc(${fmt(value)} * var(--u))`;
}

function length(value: unknown, min = 0, max = 4000, fallback?: number): string | undefined {
  const numeric = clampNum(value, min, max, fallback);
  return numeric === undefined ? undefined : u(numeric);
}

function rule(selector: string, declarations: Array<string | undefined | null | false>): string {
  const body = declarations.filter((item): item is string => Boolean(item)).join(';');
  return `${selector}{${body}}`;
}

function backgroundDecl(style: NodeStyle): string | undefined {
  const color = cssColor(style.background);
  return color ? `background:${color}` : undefined;
}

function colorDecl(style: NodeStyle): string | undefined {
  const color = cssColor(style.color);
  return color ? `color:${color}` : undefined;
}

function borderDecls(style: NodeStyle, outerPx = false): string[] {
  const width = clampNum(style.borderWidth, 0, 40);
  if (!width) return [];
  const color = cssColor(style.borderColor) ?? 'var(--color-border)';
  return [`border:${outerPx ? `${fmt(width)}px` : u(width)} solid ${color}`];
}

function radiusDecl(style: NodeStyle, outerPx = false): string | undefined {
  const radius = clampNum(style.radius, 0, 4000);
  if (radius === undefined) return undefined;
  if (radius === 0) return 'border-radius:0';
  return `border-radius:${outerPx ? `${fmt(radius)}px` : u(radius)}`;
}

function shadowDecl(style: NodeStyle): string | undefined {
  if (!style.shadow || style.shadow === 'none') return undefined;
  const shadow = SHADOWS[style.shadow];
  return shadow ? `box-shadow:${shadow}` : undefined;
}

function spacingDecls(style: NodeStyle): string[] {
  const px = clampNum(style.paddingX, 0, 2000);
  const py = clampNum(style.paddingY, 0, 2000);
  const decls: string[] = [];
  if (px !== undefined || py !== undefined) {
    decls.push(`padding:${u(py ?? 0)} ${u(px ?? 0)}`);
  }
  const gap = clampNum(style.gap, 0, 2000);
  if (gap !== undefined) decls.push(`gap:${u(gap)}`);
  return decls;
}

function typographyDecls(style: NodeStyle, font: 'heading' | 'body'): string[] {
  const decls: string[] = [];
  decls.push(`font-family:var(--font-${font})`);
  const fontSize = clampNum(style.fontSize, 4, 400);
  if (fontSize !== undefined) decls.push(`font-size:${u(fontSize)}`);
  const fontWeight = clampNum(style.fontWeight, 100, 900);
  if (fontWeight !== undefined) decls.push(`font-weight:${fmt(Math.round(fontWeight))}`);
  const lineHeight = clampNum(style.lineHeight, 0.8, 3);
  if (lineHeight !== undefined) decls.push(`line-height:${fmt(lineHeight)}`);
  if (style.textAlign && TEXT_ALIGN_VALUES.has(style.textAlign)) decls.push(`text-align:${style.textAlign}`);
  return decls;
}

function alignDecl(style: NodeStyle): string | undefined {
  const value = style.alignItems;
  return value && ALIGN_VALUES.has(value) ? `align-items:${value}` : undefined;
}

function justifyDecl(style: NodeStyle): string | undefined {
  const value = style.justifyContent;
  return value && JUSTIFY_VALUES.has(value) ? `justify-content:${value}` : undefined;
}

function canvasDims(node: WhiteboardNode): { width: number; height: number; stackAt: CanvasStackAt } {
  const width = clampNum(node.props.designWidth, 240, 4000, 1120)!;
  const height = clampNum(node.props.designHeight, 120, 10000, 560)!;
  const rawStackAt = node.props.stackAt;
  const stackAt: CanvasStackAt = STACK_AT_VALUES.has(rawStackAt) ? rawStackAt : 'mobile';
  return { width, height, stackAt };
}

function resolvePlacement(node: WhiteboardNode, canvas: WhiteboardNode): { x: number; y: number; w: number; h?: number } {
  const { width, height } = canvasDims(canvas);
  const raw = node.placement;
  const defaults = getDefaultCanvasSize(node.type);
  const x = clampNum(raw?.x, 0, width, Math.min(48, width / 2))!;
  const y = clampNum(raw?.y, 0, height, Math.min(48, height / 2))!;
  const w = clampNum(raw?.w, 24, width, Math.min(defaults.w || 240, width))!;
  const h = clampNum(raw?.h, 16, height);
  return h === undefined ? { x, y, w } : { x, y, w, h };
}

function isContainerType(type: WhiteboardNode['type']): boolean {
  return ['section', 'canvas', 'stack', 'row', 'grid'].includes(type);
}

function nodeDecls(node: WhiteboardNode, parent: WhiteboardNode | null): Array<string | undefined> {
  const style = node.style ?? {};
  const decls: Array<string | undefined> = [];

  if (node.type === 'section') return decls;
  if (node.type === 'canvas') return decls;

  if (node.type === 'stack' || node.type === 'row' || node.type === 'grid') {
    const isGrid = node.type === 'grid';
    const isRow = node.type === 'row';
    decls.push(isGrid ? 'display:grid' : 'display:flex');
    if (!isGrid) decls.push(`flex-direction:${isRow ? 'row' : 'column'}`);
    if (isRow) decls.push(`flex-wrap:${node.props.wrap === false ? 'nowrap' : 'wrap'}`);
    if (isGrid) {
      const columns = Math.round(clampNum(style.columns, 1, 6, 2)!);
      decls.push(`grid-template-columns:repeat(${columns},minmax(0,1fr))`);
    }
    decls.push(
      isGrid
        ? `align-items:${style.alignItems && ALIGN_VALUES.has(style.alignItems) ? style.alignItems : 'stretch'}`
        : (alignDecl(style) ?? (isRow ? 'align-items:center' : 'align-items:flex-start')),
    );
    if (!isGrid) decls.push(justifyDecl(style) ?? 'justify-content:flex-start');
    const maxWidth = length(style.maxWidth, 80, 4000);
    if (maxWidth !== undefined) decls.push(`max-width:${maxWidth}`);
    if (parent) {
      if (parent.type === 'section' || parent.type === 'stack' || parent.type === 'page') {
        decls.push('width:100%');
      } else if (parent.type === 'row' && (node.type === 'stack' || node.type === 'row')) {
        const minWidth = parent.props.wrap === false ? '0' : `min(100%, calc(220 * var(--u)))`;
        decls.push('flex:1 1 0', `min-width:${minWidth}`);
      } else if (parent.type === 'grid' && node.type === 'stack') {
        decls.push('width:100%', 'min-width:0', 'justify-self:start');
      }
    }
  }

  // Leaf children of rows and grids stay intrinsic so buttons and text do not stretch.
  if (parent && (parent.type === 'row' || parent.type === 'grid')) {
    decls.push('min-width:0');
    if (parent.type === 'grid') decls.push('justify-self:start');
  }

  if (node.type === 'heading' || node.type === 'text' || node.type === 'button') {
    decls.push(...typographyDecls(style, node.type === 'heading' ? 'heading' : 'body'));
  }

  if (node.type === 'button') {
    decls.push('display:inline-flex', 'align-items:stretch', 'justify-content:center');
  }

  if (node.type === 'image') {
    const aspect = ASPECT_RATIOS[String(node.props.aspect)] ?? '4 / 3';
    decls.push('display:block', `aspect-ratio:${aspect}`, 'overflow:hidden');
    decls.push(`width:${length(style.imageWidth, 48, 4000, 520)}`, 'max-width:100%');
  }

  decls.push(backgroundDecl(style), colorDecl(style));
  if (node.type !== 'image') decls.push(...spacingDecls(style));
  decls.push(radiusDecl(style), ...borderDecls(style), shadowDecl(style));
  return decls;
}

function collectMotion(nodes: WhiteboardNode[], content: Set<MotionPreset>): void {
  for (const node of nodes) {
    if (node.motion?.entrance?.preset && MOTION_KEYFRAMES[node.motion.entrance.preset]) {
      content.add(node.motion.entrance.preset);
    }
    if (node.children) collectMotion(node.children, content);
  }
}

function motionCss(doc: SiteDocument): string {
  const baseRules: string[] = [];
  const animatedRules: string[] = [];
  const hoverRules: string[] = [];

  const visit = (node: WhiteboardNode) => {
    const motion = node.motion;
    if (motion) {
      const selector = `.site-root .sb-${node.id}`;
      const entrance = motion.entrance;
      if (entrance && MOTION_KEYFRAMES[entrance.preset]) {
        const duration = clampNum(entrance.duration, 50, 10000, 600)!;
        const delay = clampNum(entrance.delay, 0, 10000, 0)!;
        const distance = clampNum(entrance.distance, 0, 600, 24)!;
        const easing = EASING[entrance.easing] ?? EASING['ease-out'];
        const name = MOTION_KEYFRAMES[entrance.preset];
        baseRules.push(
          rule(selector, [
            `--m-duration:${fmt(duration)}ms`,
            `--m-delay:${fmt(delay)}ms`,
            `--m-ease:${easing}`,
            `--m-distance:${u(distance)}`,
            '--m-scale:0.94',
          ]),
        );
        const trigger = entrance.trigger === 'scroll' ? 'scroll' : 'load';
        if (trigger === 'load') {
          animatedRules.push(
            rule(`.motion-ready ${selector}[data-motion-trigger="load"]`, [
              `animation:${name} var(--m-duration) var(--m-ease) var(--m-delay) backwards`,
            ]),
          );
        } else {
          animatedRules.push(
            rule(`.motion-ready ${selector}[data-motion-trigger="scroll"]:not(.sb-visible)`, ['opacity:0']),
            rule(`.motion-ready ${selector}[data-motion-trigger="scroll"].sb-visible`, [
              `animation:${name} var(--m-duration) var(--m-ease) var(--m-delay) backwards`,
            ]),
          );
        }
      }
      if (motion.hover === 'lift' || motion.hover === 'zoom') {
        baseRules.push(
          rule(selector, [
            'transition:translate 200ms cubic-bezier(0.22, 1, 0.36, 1), scale 200ms cubic-bezier(0.22, 1, 0.36, 1)',
          ]),
        );
      }
      if (motion.hover === 'lift') {
        hoverRules.push(rule(`${selector}:hover`, ['translate:0 -4px']));
      } else if (motion.hover === 'zoom') {
        hoverRules.push(rule(`${selector}:hover`, ['scale:1.03']));
      }
    }
    for (const child of node.children ?? []) visit(child);
  };
  visit(doc.root);

  // Only emit keyframes for presets that are actually used.
  const used = new Set<MotionPreset>();
  collectMotion([doc.root], used);
  const usedKeyframes = (Object.keys(KEYFRAME_CSS) as MotionPreset[])
    .filter((preset) => used.has(preset))
    .map((preset) => KEYFRAME_CSS[preset])
    .join('\n');

  if (baseRules.length === 0 && animatedRules.length === 0 && hoverRules.length === 0) {
    return usedKeyframes ? `\n${usedKeyframes}\n` : '';
  }

  const body = [...baseRules, ...animatedRules, ...hoverRules].join('\n');
  return `${usedKeyframes ? `\n${usedKeyframes}\n` : '\n'}@media (prefers-reduced-motion: no-preference){\n${body}\n}\n`;
}

function baseCss(): string {
  return `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;overflow-x:clip}
body{margin:0;overflow-x:clip}
.site-root{--u:1px;max-width:100%;overflow-x:clip;background:var(--color-background);color:var(--color-text);font-family:var(--font-body);font-size:16px;line-height:1.5;min-height:100vh;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.site-root [data-node-id]{max-width:100%;min-width:0}
.site-root h1,.site-root h2,.site-root h3,.site-root h4,.site-root p{margin:0;font:inherit;color:inherit;overflow-wrap:anywhere}
.site-root p{white-space:pre-wrap}
.site-root img{display:block;max-width:100%}
.site-root a{color:inherit}
.site-root .sb-link{display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:inherit;text-decoration:none;font:inherit;line-height:inherit;overflow-wrap:anywhere;text-align:center;cursor:pointer}
.site-root .sb-link:focus-visible{outline:2px solid var(--color-primary);outline-offset:3px}
.site-root .sb-img{display:block;width:100%;height:100%;object-fit:cover}
.site-root .sb-empty-hint{pointer-events:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:64px;padding:12px;border:1px dashed color-mix(in srgb, var(--color-mutedText) 45%, transparent);border-radius:10px;color:var(--color-mutedText);font:500 12px/1.4 var(--font-body);opacity:.72}
.site-root .sb-empty-hint.is-canvas{position:absolute;inset:0;border:0;background:transparent}
.site-root .sb-empty-page{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:70vh;margin:24px;padding:48px 24px;border:1px dashed color-mix(in srgb, var(--color-mutedText) 45%, transparent);border-radius:16px;color:var(--color-mutedText);text-align:center}
.site-root .sb-empty-page strong{font:600 15px/1.3 var(--font-body);color:var(--color-text)}
.site-root .sb-empty-page span{font:400 13px/1.5 var(--font-body)}
`.trim();
}

function themeDecls(theme: Theme | undefined): string {
  const source = theme ?? DEFAULT_THEME;
  const decls: string[] = [];
  for (const token of COLOR_TOKENS) {
    const safe = normalizeHexColor(source.colors?.[token]) ?? DEFAULT_THEME.colors[token];
    decls.push(`--color-${token}:${safe}`);
  }
  const heading = FONT_STACKS[source.fonts?.heading]?.stack ?? FONT_STACKS.sans.stack;
  const body = FONT_STACKS[source.fonts?.body]?.stack ?? FONT_STACKS.sans.stack;
  decls.push(`--font-heading:${heading}`, `--font-body:${body}`);
  return rule('.site-root', decls);
}

export function compileDocumentCss(doc: SiteDocument): string {
  const nodeRules: string[] = [];
  const extraRules: string[] = [];
  const stackedBlocks: string[] = [];
  const mobileGridRules: string[] = [];

  const visit = (node: WhiteboardNode, parent: WhiteboardNode | null) => {
    if (node.type !== 'page') {
      const selector = `.site-root .sb-${node.id}`;
      const style = node.style ?? {};

      if (node.type === 'section') {
        const outer = [
          'display:block',
          backgroundDecl(style),
          colorDecl(style),
          radiusDecl(style),
          ...borderDecls(style),
          shadowDecl(style),
        ];
        nodeRules.push(rule(selector, outer));
        const maxWidth = length(style.maxWidth, 80, 4000, 1120);
        const inner = [
          'width:100%',
          `max-width:${maxWidth}`,
          'margin:0 auto',
          ...spacingDecls(style),
          'display:flex',
          'flex-direction:column',
          alignDecl(style) ?? 'align-items:flex-start',
          justifyDecl(style) ?? 'justify-content:flex-start',
        ];
        nodeRules.push(rule(`.site-root .sb-inner-${node.id}`, inner));
      } else if (node.type === 'canvas') {
        const dims = canvasDims(node);
        const unit = `calc(100cqw / ${fmt(dims.width)})`;
        nodeRules.push(
          rule(selector, [
            'position:relative',
            'display:block',
            // Inline-size containment gives an auto-width flex item zero intrinsic width,
            // so canvas containers always take the available width.
            'width:100%',
            'container-type:inline-size',
            `aspect-ratio:${fmt(dims.width)} / ${fmt(dims.height)}`,
            `--u:${unit}`,
            'overflow:hidden',
            backgroundDecl(style),
            colorDecl(style),
            radiusDecl(style, true),
            ...borderDecls(style, true),
            shadowDecl(style),
          ]),
        );

        const stacked: string[] = [];
        stacked.push(
          rule(selector, [
            '--u:1px',
            'aspect-ratio:auto',
            'height:auto',
            'display:flex',
            'flex-direction:column',
            'align-items:stretch',
            'overflow:visible',
            'overflow-x:clip',
            ...spacingDecls(style),
          ]),
        );

        for (const child of node.children ?? []) {
          const placement = resolvePlacement(child, node);
          const childSel = `.site-root .sb-${node.id} > .sb-${child.id}`;
          extraRules.push(
            rule(childSel, [
              'position:absolute',
              `left:${u(placement.x)}`,
              `top:${u(placement.y)}`,
              `width:${u(placement.w)}`,
              placement.h !== undefined ? `height:${u(placement.h)}` : undefined,
            ]),
          );
          stacked.push(
            rule(childSel, [
              'position:static',
              'left:auto',
              'top:auto',
              'width:auto',
              'height:auto',
              'z-index:auto',
            ]),
          );
          if (child.type === 'button') {
            stacked.push(rule(childSel, ['align-self:flex-start']));
          }
        }

        const breakpoint =
          dims.stackAt === 'tablet'
            ? '@media (max-width: 1023.98px)'
            : dims.stackAt === 'mobile'
              ? '@media (max-width: 767.98px)'
              : null;
        if (breakpoint) {
          stackedBlocks.push(`${breakpoint}{\n${stacked.join('\n')}\n}`);
        }
      } else {
        nodeRules.push(rule(selector, nodeDecls(node, parent)));
        // Multi-column grids collapse to a single readable column at mobile widths. This is the
        // default mobile behavior until per-breakpoint grid column overrides are authored.
        if (node.type === 'grid') {
          const columns = Math.round(clampNum(node.style?.columns, 1, 6, 2)!);
          if (columns > 1) mobileGridRules.push(rule(selector, ['grid-template-columns:minmax(0,1fr)']));
        }
      }
    }

    for (const child of node.children ?? []) visit(child, node);
  };

  visit(doc.root, null);

  return [
    baseCss(),
    themeDecls(doc.theme),
    ...nodeRules,
    ...extraRules,
    ...(mobileGridRules.length > 0
      ? [`@media (max-width: 767.98px){\n${mobileGridRules.join('\n')}\n}`]
      : []),
    ...stackedBlocks,
    motionCss(doc),
  ].join('\n');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const MOTION_BOOTSTRAP = `<script>
(function(){
  var root=document.documentElement;
  root.classList.add('motion-ready');
  var nodes=document.querySelectorAll('[data-motion-trigger="scroll"]');
  function revealAll(){ nodes.forEach(function(node){ node.classList.add('sb-visible'); }); }
  if(!nodes.length) return;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||!('IntersectionObserver' in window)){ revealAll(); return; }
  try{
    var observer=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){ entry.target.classList.add('sb-visible'); observer.unobserve(entry.target); }
      });
    },{threshold:0.12,rootMargin:'0px 0px -8% 0px'});
    nodes.forEach(function(node){ observer.observe(node); });
  }catch(error){ revealAll(); }
})();
</script>`;

/** Build a self-contained HTML document using rendered site markup from the shared renderer. */
export function compileStandaloneHtml(doc: SiteDocument, siteRootHtml: string): string {
  const css = compileDocumentCss(doc);
  const title = escapeHtml((doc.name || 'Untitled site').trim().slice(0, 120));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="generator" content="whiteboard">
<script>document.documentElement.classList.add('motion-ready');</script>
<style>
${css}
</style>
</head>
<body>
${siteRootHtml}
${MOTION_BOOTSTRAP}
</body>
</html>
`;
}

