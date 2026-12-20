import { createDocument, createNode } from './nodes';
import type { WhiteboardNode, ElementType, Motion, NodeStyle, Placement, SiteDocument } from './types';

interface NodeOptions {
  props?: Record<string, any>;
  style?: NodeStyle;
  children?: WhiteboardNode[];
  placement?: Placement;
  motion?: Motion;
}

function make(type: ElementType, id: string, options: NodeOptions = {}): WhiteboardNode {
  const node = createNode(type, { id });
  if (options.props) Object.assign(node.props, options.props);
  if (options.style) Object.assign(node.style, options.style);
  if (options.children) node.children = options.children;
  if (options.placement) node.placement = options.placement;
  if (options.motion) node.motion = options.motion;
  return node;
}

function cardStyle() {
  return {
    background: { token: 'surface' as const },
    paddingX: 22,
    paddingY: 22,
    gap: 8,
    radius: 18,
    alignItems: 'flex-start' as const,
  };
}

/**
 * The starter is deliberately neutral: structural ideas only, no opinionated visual identity.
 * It exists to demonstrate flow layout, a free canvas, and scroll motion in the Phase 0 spike.
 */
export function createStarterDocument(): SiteDocument {
  const doc = createDocument('Neutral starter', { id: 'site_starter' });

  const hero = make('section', 'sec_hero', {
    style: { paddingY: 88, gap: 20, background: { token: 'background' } },
    children: [
      make('stack', 'stk_hero', {
        style: { gap: 18, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 720 },
        children: [
          make('heading', 'hdg_hero', {
            props: { level: 1, text: 'A calm place for your ideas.' },
            style: { fontSize: 56, lineHeight: 1.05, fontWeight: 700 },
            motion: {
              entrance: { preset: 'rise', trigger: 'load', duration: 650, delay: 0, easing: 'ease-out', distance: 20 },
            },
          }),
          make('text', 'txt_hero', {
            props: {
              text: 'Shape pages the way you see them. Arrange content in clean flow layouts or place it freely on a canvas, then let every screen size fall neatly into place.',
            },
            style: { fontSize: 18, lineHeight: 1.6 },
            motion: {
              entrance: { preset: 'rise', trigger: 'load', duration: 650, delay: 90, easing: 'ease-out', distance: 20 },
            },
          }),
          make('button', 'btn_hero', {
            props: { label: 'Start exploring', href: '#' },
            motion: { entrance: { preset: 'fade', trigger: 'load', duration: 500, delay: 180, easing: 'ease-out' } },
          }),
        ],
      }),
    ],
  });

  const canvas = make('canvas', 'cvs_showcase', {
    children: [
      make('stack', 'stk_card_clarity', {
        placement: { x: 64, y: 72, w: 420 },
        style: {
          background: { token: 'background' },
          paddingX: 28,
          paddingY: 28,
          gap: 12,
          radius: 20,
          borderWidth: 1,
          borderColor: { token: 'border' },
          shadow: 'sm',
          alignItems: 'flex-start',
        },
        motion: {
          entrance: { preset: 'rise', trigger: 'scroll', duration: 600, delay: 0, easing: 'ease-out', distance: 24 },
        },
        children: [
          make('heading', 'hdg_clarity', {
            props: { level: 3, text: 'Built for clarity' },
            style: { fontSize: 30, lineHeight: 1.15 },
          }),
          make('text', 'txt_clarity', {
            props: {
              text: 'Drag components, arrange them freely, and keep your layout readable on every screen.',
            },
            style: { fontSize: 16, lineHeight: 1.6 },
          }),
        ],
      }),
      make('stack', 'stk_card_palette', {
        placement: { x: 508, y: 196, w: 280 },
        style: {
          background: { token: 'primary' },
          paddingX: 24,
          paddingY: 24,
          gap: 10,
          radius: 20,
          shadow: 'md',
          alignItems: 'flex-start',
        },
        motion: {
          entrance: { preset: 'zoom', trigger: 'scroll', duration: 550, delay: 120, easing: 'ease-out' },
        },
        children: [
          make('heading', 'hdg_palette', {
            props: { level: 3, text: 'One palette, every element' },
            style: { fontSize: 25, lineHeight: 1.15, color: { token: 'primaryContrast' } },
          }),
          make('text', 'txt_palette', {
            props: {
              text: 'Change the theme once. Colors that follow it update everywhere.',
            },
            style: { fontSize: 14, lineHeight: 1.55, color: { token: 'primaryContrast' } },
          }),
        ],
      }),
      make('image', 'img_art', {
        placement: { x: 832, y: 64, w: 232 },
        props: { aspect: '3/4', alt: 'Abstract neutral artwork' },
        style: { radius: 20, imageWidth: 232 },
        motion: {
          entrance: { preset: 'fade', trigger: 'scroll', duration: 600, delay: 180, easing: 'ease-out' },
        },
      }),
      make('button', 'btn_canvas', {
        placement: { x: 64, y: 340, w: 232 },
        props: { label: 'Explore the canvas', href: '#' },
        style: {
          background: { token: 'accent' },
          color: { token: 'accentContrast' },
          paddingX: 20,
          paddingY: 12,
          radius: 999,
          fontSize: 15,
          fontWeight: 600,
        },
        motion: {
          entrance: { preset: 'rise', trigger: 'scroll', duration: 500, delay: 240, easing: 'ease-out', distance: 16 },
        },
      }),
    ],
  });

  const showcase = make('section', 'sec_showcase', {
    style: { paddingY: 24, gap: 24, background: { token: 'background' } },
    children: [canvas],
  });

  const featureCards = [
    {
      id: 'flow',
      title: 'Flow first',
      body: 'Stacks, rows, and grids keep everyday pages easy to edit and naturally responsive.',
    },
    {
      id: 'canvas',
      title: 'Freedom when you need it',
      body: 'Drop a free canvas into any section, place its pieces, and let it stack on mobile.',
    },
    {
      id: 'theme',
      title: 'A theme you control',
      body: 'Switch palettes or change one element. Linked colors follow; custom colors stay put.',
    },
  ].map((item, index) =>
    make('stack', `stk_feature_${item.id}`, {
      style: cardStyle(),
      motion: {
        entrance: {
          preset: 'rise',
          trigger: 'scroll',
          duration: 500,
          delay: index * 80,
          easing: 'ease-out',
          distance: 18,
        },
      },
      children: [
        make('heading', `hdg_feature_${item.id}`, {
          props: { level: 3, text: item.title },
          style: { fontSize: 20, lineHeight: 1.2 },
        }),
        make('text', `txt_feature_${item.id}`, {
          props: { text: item.body },
          style: { fontSize: 15, lineHeight: 1.6 },
        }),
      ],
    }),
  );

  const features = make('section', 'sec_features', {
    style: { paddingY: 56, gap: 24, background: { token: 'background' } },
    children: [
      make('heading', 'hdg_features', {
        props: { level: 2, text: 'Layouts that stay simple' },
        style: { fontSize: 34, lineHeight: 1.15 },
        motion: {
          entrance: { preset: 'rise', trigger: 'scroll', duration: 500, delay: 0, easing: 'ease-out', distance: 18 },
        },
      }),
      make('grid', 'grd_features', {
        style: { columns: 3, gap: 16, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        children: featureCards,
      }),
    ],
  });

  doc.root.children = [hero, showcase, features];
  return doc;
}
