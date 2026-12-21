import { PLACEHOLDER_IMAGE } from '../registry';
import { createNode, createRootNode } from '../nodes';
import type { ElementType, Motion, NodeStyle, Placement, WhiteboardNode } from '../types';
import type { SitePage } from '../project';

export type StylePatch = { [Key in keyof NodeStyle]?: NodeStyle[Key] | undefined };

export interface ExtraOptions {
  motion?: Motion;
  placement?: Placement;
}

interface NodeOptions extends ExtraOptions {
  props?: Record<string, any>;
  style?: StylePatch;
  children?: WhiteboardNode[];
}

/** Create a template node with explicit style keys overriding the component defaults. */
export function tNode(type: ElementType, id: string, options: NodeOptions = {}): WhiteboardNode {
  const node = createNode(type, { id });
  if (options.props) Object.assign(node.props, options.props);
  if (options.style) {
    for (const key of Object.keys(options.style) as Array<keyof NodeStyle>) {
      const value = options.style[key];
      if (value === undefined) delete node.style[key];
      else (node.style as Record<string, unknown>)[key] = value;
    }
  }
  if (options.children) node.children = options.children;
  if (options.placement) node.placement = { ...options.placement };
  if (options.motion) node.motion = structuredClone(options.motion);
  return node;
}

export function section(
  id: string,
  children: WhiteboardNode[],
  style: StylePatch = {},
  extra: ExtraOptions = {},
): WhiteboardNode {
  return tNode('section', id, { children, style, ...extra });
}

export function stack(
  id: string,
  children: WhiteboardNode[],
  style: StylePatch = {},
  extra: ExtraOptions = {},
): WhiteboardNode {
  return tNode('stack', id, { children, style, ...extra });
}

export function row(
  id: string,
  children: WhiteboardNode[],
  style: StylePatch = {},
  extra: ExtraOptions = {},
): WhiteboardNode {
  return tNode('row', id, { children, style, ...extra });
}

export function grid(
  id: string,
  children: WhiteboardNode[],
  style: StylePatch = {},
  extra: ExtraOptions = {},
): WhiteboardNode {
  return tNode('grid', id, { children, style, ...extra });
}

export function heading(
  id: string,
  text: string,
  style: StylePatch = {},
  level: 1 | 2 | 3 | 4 = 2,
  extra: ExtraOptions = {},
): WhiteboardNode {
  return tNode('heading', id, { props: { text, level }, style, ...extra });
}

export function paragraph(
  id: string,
  text: string,
  style: StylePatch = {},
  extra: ExtraOptions = {},
): WhiteboardNode {
  return tNode('text', id, { props: { text }, style, ...extra });
}

export function buttonNode(
  id: string,
  label: string,
  href: string,
  style: StylePatch = {},
  extra: ExtraOptions = {},
): WhiteboardNode {
  return tNode('button', id, { props: { label, href }, style, ...extra });
}

export function image(
  id: string,
  alt: string,
  options: { aspect?: '16/9' | '4/3' | '1/1' | '3/4'; style?: StylePatch; extra?: ExtraOptions } = {},
): WhiteboardNode {
  return tNode('image', id, {
    props: { src: PLACEHOLDER_IMAGE, alt, aspect: options.aspect ?? '4/3' },
    style: options.style,
    ...(options.extra ?? {}),
  });
}

export function templatePage(
  id: string,
  name: string,
  path: string,
  children: WhiteboardNode[],
): SitePage {
  return {
    id,
    name,
    path,
    root: { ...createRootNode(), children },
  };
}

// ---------------------------------------------------------------------------
// Shared button styles (all colors follow the neutral theme tokens)
// ---------------------------------------------------------------------------

export function primaryButton(id: string, label: string, href: string, extra: ExtraOptions = {}): WhiteboardNode {
  return buttonNode(
    id,
    label,
    href,
    { paddingX: 18, paddingY: 12, radius: 10, fontSize: 15, fontWeight: 600, lineHeight: 1.2 },
    extra,
  );
}

export function outlineButton(id: string, label: string, href: string, extra: ExtraOptions = {}): WhiteboardNode {
  return buttonNode(
    id,
    label,
    href,
    {
      background: undefined,
      color: { token: 'primary' },
      borderWidth: 1,
      borderColor: { token: 'primary' },
      paddingX: 18,
      paddingY: 11,
      radius: 10,
      fontSize: 15,
      fontWeight: 600,
      lineHeight: 1.2,
    },
    extra,
  );
}

export function linkButton(id: string, label: string, href: string, extra: ExtraOptions = {}): WhiteboardNode {
  return buttonNode(
    id,
    label,
    href,
    {
      background: undefined,
      color: { token: 'primary' },
      paddingX: 0,
      paddingY: 0,
      radius: 0,
      fontSize: 14,
      fontWeight: 600,
      lineHeight: 1.25,
      textAlign: 'left',
    },
    extra,
  );
}

export function navButton(id: string, label: string, href: string): WhiteboardNode {
  return buttonNode(
    id,
    label,
    href,
    {
      background: undefined,
      color: { token: 'text' },
      paddingX: 10,
      paddingY: 8,
      radius: 8,
      fontSize: 14,
      fontWeight: 500,
      lineHeight: 1.2,
    },
  );
}

// ---------------------------------------------------------------------------
// Shared page chrome
// ---------------------------------------------------------------------------

export interface TemplateLink {
  label: string;
  href: string;
}

/** A consistent top header: brand + navigation row. The prefix must be unique within the site. */
export function siteHeader(prefix: string, brand: string, links: TemplateLink[]): WhiteboardNode {
  return section(
    prefix,
    [
      row(
        `${prefix}_row`,
        [
          heading(`${prefix}_brand`, brand, { fontSize: 22, lineHeight: 1.2, fontWeight: 700 }, 2),
          row(
            `${prefix}_nav`,
            links.map((link, index) => navButton(`${prefix}_nav_${index}`, link.label, link.href)),
            { gap: 4, alignItems: 'center', justifyContent: 'flex-end', paddingX: 0, paddingY: 0 },
          ),
        ],
        { gap: 16, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
      ),
    ],
    { paddingY: 18, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
  );
}

/** A quiet footer with brand, note, and repeated navigation. */
export function siteFooter(prefix: string, brand: string, note: string, links: TemplateLink[]): WhiteboardNode {
  return section(
    prefix,
    [
      stack(
        `${prefix}_inner`,
        [
          heading(`${prefix}_brand`, brand, { fontSize: 20, lineHeight: 1.2, textAlign: 'center', fontWeight: 700 }, 2),
          paragraph(`${prefix}_note`, note, { fontSize: 14, lineHeight: 1.6, textAlign: 'center' }),
          row(
            `${prefix}_nav`,
            links.map((link, index) => navButton(`${prefix}_nav_${index}`, link.label, link.href)),
            { gap: 4, alignItems: 'center', justifyContent: 'center', paddingX: 0, paddingY: 0 },
          ),
        ],
        { alignItems: 'center', gap: 10, paddingX: 0, paddingY: 0 },
      ),
    ],
    { paddingY: 36, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
  );
}

/** A bordered neutral card stack used for article, product, and feature summaries. */
export function cardStack(
  id: string,
  children: WhiteboardNode[],
  style: StylePatch = {},
  extra: ExtraOptions = {},
): WhiteboardNode {
  return stack(
    id,
    children,
    {
      background: { token: 'surface' },
      paddingX: 24,
      paddingY: 24,
      gap: 12,
      radius: 20,
      borderWidth: 1,
      borderColor: { token: 'border' },
      alignItems: 'flex-start',
      ...style,
    },
    extra,
  );
}

/** Small meta / eyebrow text (for example "ESSAY · 6 MIN READ"). */
export function eyebrow(id: string, text: string): WhiteboardNode {
  return paragraph(
    id,
    text,
    { fontSize: 12, lineHeight: 1.5, fontWeight: 600, color: { token: 'mutedText' } },
  );
}

/** A centered-left intro column used at the top of inner pages. */
export function introColumn(
  id: string,
  title: string,
  body: string | null,
  options: { maxWidth?: number; actions?: WhiteboardNode[] } = {},
): WhiteboardNode {
  const children: WhiteboardNode[] = [heading(`${id}_title`, title, { fontSize: 50, lineHeight: 1.08 }, 1)];
  if (body) {
    children.push(paragraph(`${id}_text`, body, { fontSize: 18, lineHeight: 1.6 }));
  }
  if (options.actions && options.actions.length > 0) {
    children.push(
      row(`${id}_actions`, options.actions, {
        gap: 10,
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingX: 0,
        paddingY: 0,
      }),
    );
  }
  return stack(id, children, {
    gap: 16,
    alignItems: 'flex-start',
    paddingX: 0,
    paddingY: 0,
    maxWidth: options.maxWidth ?? 720,
  });
}

