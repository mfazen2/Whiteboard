import type { ElementType, NodeStyle, NodeType } from './types';

const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecebe8"/><stop offset="1" stop-color="#b8b3ab"/></linearGradient></defs><rect width="800" height="1000" fill="url(#g)"/><circle cx="545" cy="320" r="188" fill="#faf9f7" opacity=".7"/><path d="M0 760 C170 610 330 760 500 660 S710 600 800 690 V1000 H0Z" fill="#8d867c" opacity=".6"/><path d="M0 850 C190 750 380 860 560 790 S740 760 800 810 V1000 H0Z" fill="#4f4a43" opacity=".42"/></svg>`;
export const PLACEHOLDER_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PLACEHOLDER_SVG)}`;

export type ComponentCategory = 'layout' | 'content';

export interface ComponentDef {
  type: ElementType;
  label: string;
  description: string;
  category: ComponentCategory;
  isContainer: boolean;
  canBeRoot: boolean;
  defaultProps: Record<string, any>;
  defaultStyle: NodeStyle;
  /** Nominal size used when a new node is dropped onto a free canvas. */
  defaultCanvasSize: { w: number; h: number };
}

export const COMPONENT_DEFS: Record<ElementType, ComponentDef> = {
  section: {
    type: 'section',
    label: 'Section',
    description: 'A centered content band with comfortable spacing.',
    category: 'layout',
    isContainer: true,
    canBeRoot: true,
    defaultProps: {},
    defaultStyle: {
      background: { token: 'background' },
      paddingX: 24,
      paddingY: 64,
      gap: 20,
      maxWidth: 1120,
      alignItems: 'flex-start',
    },
    defaultCanvasSize: { w: 0, h: 0 },
  },
  canvas: {
    type: 'canvas',
    label: 'Free canvas',
    description: 'Place elements freely; it stacks cleanly on smaller screens.',
    category: 'layout',
    isContainer: true,
    canBeRoot: true,
    defaultProps: { designWidth: 1120, designHeight: 560, stackAt: 'mobile' },
    defaultStyle: {
      background: { token: 'surface' },
      paddingX: 24,
      paddingY: 32,
      gap: 20,
      radius: 20,
      alignItems: 'flex-start',
    },
    defaultCanvasSize: { w: 0, h: 0 },
  },
  stack: {
    type: 'stack',
    label: 'Stack',
    description: 'Groups content vertically. Use it as a card or column.',
    category: 'layout',
    isContainer: true,
    canBeRoot: false,
    defaultProps: {},
    defaultStyle: {
      paddingX: 0,
      paddingY: 0,
      gap: 12,
      alignItems: 'flex-start',
    },
    defaultCanvasSize: { w: 340, h: 200 },
  },
  row: {
    type: 'row',
    label: 'Row',
    description: 'Places items side by side and wraps them when space runs out.',
    category: 'layout',
    isContainer: true,
    canBeRoot: false,
    defaultProps: { wrap: true },
    defaultStyle: {
      paddingX: 0,
      paddingY: 0,
      gap: 16,
      alignItems: 'center',
      justifyContent: 'flex-start',
    },
    defaultCanvasSize: { w: 520, h: 140 },
  },
  grid: {
    type: 'grid',
    label: 'Grid',
    description: 'Arranges equal-width columns in a tidy grid.',
    category: 'layout',
    isContainer: true,
    canBeRoot: false,
    defaultProps: {},
    defaultStyle: {
      paddingX: 0,
      paddingY: 0,
      gap: 20,
      columns: 2,
      alignItems: 'stretch',
    },
    defaultCanvasSize: { w: 520, h: 220 },
  },
  heading: {
    type: 'heading',
    label: 'Heading',
    description: 'A short title that introduces a section.',
    category: 'content',
    isContainer: false,
    canBeRoot: false,
    defaultProps: { text: 'A clear headline', level: 2 },
    defaultStyle: {
      color: { token: 'text' },
      fontSize: 44,
      fontWeight: 700,
      lineHeight: 1.12,
      textAlign: 'left',
    },
    defaultCanvasSize: { w: 420, h: 70 },
  },
  text: {
    type: 'text',
    label: 'Text',
    description: 'A paragraph for the details that matter.',
    category: 'content',
    isContainer: false,
    canBeRoot: false,
    defaultProps: {
      text: 'Share the essentials in a calm, readable paragraph. Keep it short and useful.',
    },
    defaultStyle: {
      color: { token: 'mutedText' },
      fontSize: 17,
      fontWeight: 400,
      lineHeight: 1.6,
      textAlign: 'left',
    },
    defaultCanvasSize: { w: 360, h: 80 },
  },
  button: {
    type: 'button',
    label: 'Button',
    description: 'A clear call to action that links somewhere.',
    category: 'content',
    isContainer: false,
    canBeRoot: false,
    defaultProps: { label: 'Get started', href: '#' },
    defaultStyle: {
      background: { token: 'primary' },
      color: { token: 'primaryContrast' },
      fontSize: 15,
      fontWeight: 600,
      lineHeight: 1.2,
      paddingX: 20,
      paddingY: 12,
      radius: 10,
      textAlign: 'center',
    },
    defaultCanvasSize: { w: 170, h: 46 },
  },
  image: {
    type: 'image',
    label: 'Image',
    description: 'A visual with a chosen aspect ratio and alt text.',
    category: 'content',
    isContainer: false,
    canBeRoot: false,
    defaultProps: { src: PLACEHOLDER_IMAGE, alt: 'Abstract neutral artwork', aspect: '4/3' },
    defaultStyle: {
      radius: 16,
      imageWidth: 520,
    },
    defaultCanvasSize: { w: 280, h: 210 },
  },
};

export const PALETTE_GROUPS: Array<{ id: string; label: string; types: ElementType[] }> = [
  { id: 'layout', label: 'Layout', types: ['section', 'canvas', 'stack', 'row', 'grid'] },
  { id: 'content', label: 'Content', types: ['heading', 'text', 'button', 'image'] },
];

export function acceptsAtRoot(type: NodeType): boolean {
  return type === 'section' || type === 'canvas';
}

/**
 * Structural containment rules. Ancestor-sensitive checks (for example, no canvas inside a
 * canvas) are applied by the target resolver and layer operations on top of these rules.
 */
export function canContain(parentType: NodeType, childType: NodeType): boolean {
  if (childType === 'page') return false;
  switch (parentType) {
    case 'page':
      return childType === 'section' || childType === 'canvas';
    case 'section':
      return childType !== 'section';
    case 'stack':
      return childType !== 'section';
    case 'row':
      return ['stack', 'row', 'heading', 'text', 'button', 'image'].includes(childType);
    case 'grid':
      return ['stack', 'heading', 'text', 'button', 'image'].includes(childType);
    case 'canvas':
      return !['section', 'canvas'].includes(childType);
    default:
      return false;
  }
}

export function getDefaultCanvasSize(type: NodeType): { w: number; h: number } {
  if (type === 'page') return { w: 0, h: 0 };
  return COMPONENT_DEFS[type].defaultCanvasSize;
}

export function isContainerType(type: NodeType): boolean {
  return type === 'page' || type === 'section' || type === 'canvas' || type === 'stack' || type === 'row' || type === 'grid';
}
