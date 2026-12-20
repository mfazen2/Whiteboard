import {
  PLACEHOLDER_IMAGE,
  sanitizeHref,
  sanitizeImageSrc,
  type WhiteboardNode,
  type SiteDocument,
} from '@whiteboard/document';

type StaticMode = 'edit' | 'preview' | 'publish';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function attr(name: string, value: string | undefined): string {
  return value === undefined ? '' : ` ${name}="${escapeHtml(value)}"`;
}

function motionAttributes(node: WhiteboardNode, mode: StaticMode): string {
  let attrs = '';
  const motion = node.motion;
  if (!motion) return attrs;
  if (motion.entrance && mode !== 'edit') {
    attrs += attr('data-motion-trigger', motion.entrance.trigger === 'scroll' ? 'scroll' : 'load');
  }
  if (motion.hover && motion.hover !== 'none') attrs += attr('data-hover', motion.hover);
  return attrs;
}

function openTag(node: WhiteboardNode, mode: StaticMode): string {
  return (
    `<div class="sb-${node.id}" data-node-id="${node.id}" data-node-type="${node.type}"` +
    `${motionAttributes(node, mode)}>`
  );
}

function renderChildren(node: WhiteboardNode, mode: StaticMode): string {
  const children = node.children ?? [];
  if (children.length > 0) return children.map((child) => renderStaticNode(child, mode)).join('');
  if (mode === 'edit' && ['canvas', 'stack', 'row', 'grid'].includes(node.type)) {
    return `<div class="sb-empty-hint${node.type === 'canvas' ? ' is-canvas' : ''}" aria-hidden="true">Drop components here</div>`;
  }
  return '';
}

function renderStaticNode(node: WhiteboardNode, mode: StaticMode): string {
  if (node.type === 'page') return '';
  const open = openTag(node, mode);

  switch (node.type) {
    case 'section':
      return `<section class="sb-${node.id}" data-node-id="${node.id}" data-node-type="section"${motionAttributes(node, mode)}><div class="sb-inner-${node.id}">${renderChildren(node, mode)}</div></section>`;
    case 'canvas':
    case 'stack':
    case 'row':
    case 'grid':
      return `${open}${renderChildren(node, mode)}</div>`;
    case 'heading': {
      const level = Math.min(4, Math.max(1, Math.round(Number(node.props.level) || 2)));
      return `${open}<h${level}>${escapeHtml(String(node.props.text ?? ''))}</h${level}></div>`;
    }
    case 'text':
      return `${open}<p>${escapeHtml(String(node.props.text ?? ''))}</p></div>`;
    case 'button': {
      const label = String(node.props.label ?? '').trim() || 'Button';
      return `${open}<a class="sb-link" href="${escapeHtml(sanitizeHref(node.props.href))}">${escapeHtml(label)}</a></div>`;
    }
    case 'image': {
      const raw = sanitizeImageSrc(node.props.src);
      const src = raw || PLACEHOLDER_IMAGE;
      const alt = String(node.props.alt ?? '');
      return `${open}<img class="sb-img" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" draggable="false"></div>`;
    }
    default:
      return '';
  }
}

/**
 * Pure string serializer used by static exports and the CLI. It intentionally mirrors the
 * React SiteRenderer's markup (classes, data attributes, and sanitizers). Keep the two in sync;
 * parity is covered by tests.
 */
export function renderSiteToHtml(doc: SiteDocument, mode: StaticMode = 'publish'): string {
  const children = (doc.root.children ?? []).map((child) => renderStaticNode(child, mode)).join('');
  const empty =
    mode === 'edit' && (doc.root.children ?? []).length === 0
      ? '<div class="sb-empty-page" aria-hidden="true"><strong>Start with a section or a free canvas</strong><span>Drag a layout block from the Add panel, or click one to place it here.</span></div>'
      : '';
  return `<main class="site-root" data-mode="${mode}">${children}${empty}</main>`;
}
