import React from 'react';
import {
  PLACEHOLDER_IMAGE,
  getNodeTypeLabel,
  sanitizeHref,
  sanitizeImageSrc,
  type WhiteboardNode,
  type SiteDocument,
} from '@whiteboard/document';

export type RenderMode = 'edit' | 'preview' | 'publish';

export interface SiteRendererProps {
  doc: SiteDocument;
  mode?: RenderMode;
}

function motionAttrs(node: WhiteboardNode, mode: RenderMode): Record<string, string> {
  const attrs: Record<string, string> = {};
  const motion = node.motion;
  if (!motion) return attrs;
  if (motion.entrance && mode !== 'edit') {
    attrs['data-motion-trigger'] = motion.entrance.trigger === 'scroll' ? 'scroll' : 'load';
  }
  if (motion.hover && motion.hover !== 'none') attrs['data-hover'] = motion.hover;
  return attrs;
}

function renderEmptyHint(type: WhiteboardNode['type'], mode: RenderMode) {
  if (mode !== 'edit') return null;
  if (!['canvas', 'stack', 'row', 'grid'].includes(type)) return null;
  return (
    <div className={`sb-empty-hint${type === 'canvas' ? ' is-canvas' : ''}`} aria-hidden="true">
      Drop components here
    </div>
  );
}

function renderChildren(node: WhiteboardNode, mode: RenderMode): React.ReactNode {
  const children = node.children ?? [];
  if (children.length > 0) return children.map((child) => <NodeView key={child.id} node={child} mode={mode} />);
  return renderEmptyHint(node.type, mode);
}

function baseAttrs(node: WhiteboardNode, mode: RenderMode): Record<string, string> {
  return {
    className: `sb-${node.id}`,
    'data-node-id': node.id,
    'data-node-type': node.type,
    ...motionAttrs(node, mode),
  };
}

function NodeView({ node, mode }: { node: WhiteboardNode; mode: RenderMode }): React.ReactElement | null {
  if (node.type === 'page') return null;
  const attrs = baseAttrs(node, mode);

  switch (node.type) {
    case 'section':
      return (
        <section {...attrs}>
          <div className={`sb-inner-${node.id}`}>{renderChildren(node, mode)}</div>
        </section>
      );
    case 'canvas':
    case 'stack':
    case 'row':
    case 'grid':
      return <div {...attrs}>{renderChildren(node, mode)}</div>;
    case 'heading': {
      const level = Math.min(4, Math.max(1, Math.round(Number(node.props.level) || 2)));
      const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4';
      return (
        <div {...attrs}>
          <Tag>{String(node.props.text ?? '')}</Tag>
        </div>
      );
    }
    case 'text':
      return (
        <div {...attrs}>
          <p>{String(node.props.text ?? '')}</p>
        </div>
      );
    case 'button': {
      const label = String(node.props.label ?? '').trim() || 'Button';
      return (
        <div {...attrs}>
          <a className="sb-link" href={sanitizeHref(node.props.href)}>
            {label}
          </a>
        </div>
      );
    }
    case 'image': {
      const raw = sanitizeImageSrc(node.props.src);
      const src = raw || PLACEHOLDER_IMAGE;
      const alt = String(node.props.alt ?? '');
      return (
        <div {...attrs}>
          <img className="sb-img" src={src} alt={alt} loading="lazy" decoding="async" draggable={false} />
        </div>
      );
    }
    default:
      return null;
  }
}

export function SiteRenderer({ doc, mode = 'publish' }: SiteRendererProps): React.ReactElement {
  return (
    <main className="site-root" data-mode={mode}>
      {(doc.root.children ?? []).map((child) => (
        <NodeView key={child.id} node={child} mode={mode} />
      ))}
      {mode === 'edit' && (doc.root.children ?? []).length === 0 ? (
        <div className="sb-empty-page" aria-hidden="true">
          <strong>Start with a section or a free canvas</strong>
          <span>Drag a layout block from the Add panel, or click one to place it here.</span>
        </div>
      ) : null}
    </main>
  );
}

export { renderSiteToHtml } from './static-html';

/** Exposed for editor overlays and accessibility labels. */
export function describeNodeForOverlay(node: WhiteboardNode): string {
  return getNodeTypeLabel(node.type);
}

export type { WhiteboardNode, SiteDocument };
