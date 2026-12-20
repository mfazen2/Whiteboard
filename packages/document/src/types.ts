export const SCHEMA_VERSION = 1 as const;

export const PAGE_ROOT_ID = 'root';

export const COLOR_TOKENS = [
  'background',
  'surface',
  'text',
  'mutedText',
  'primary',
  'primaryContrast',
  'accent',
  'accentContrast',
  'border',
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];

/** A style color either follows a theme token or stays a literal hex value. */
export type ColorValue = { token: ColorToken } | { value: string };

export const FONT_KEYS = ['sans', 'serif', 'mono'] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export interface Theme {
  name: string;
  colors: Record<ColorToken, string>;
  fonts: {
    heading: FontKey;
    body: FontKey;
  };
}

export type TextAlign = 'left' | 'center' | 'right';
export type FlexAlign = 'flex-start' | 'center' | 'flex-end' | 'stretch';
export type FlexJustify = 'flex-start' | 'center' | 'flex-end' | 'space-between';
export type ShadowPreset = 'none' | 'sm' | 'md' | 'lg';
export type ButtonHover = 'none' | 'lift' | 'zoom';

/** Numeric style lengths are authored in design pixels and compiled via the canvas scale unit. */
export interface NodeStyle {
  color?: ColorValue;
  background?: ColorValue;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  textAlign?: TextAlign;
  paddingX?: number;
  paddingY?: number;
  gap?: number;
  radius?: number;
  borderWidth?: number;
  borderColor?: ColorValue;
  shadow?: ShadowPreset;
  alignItems?: FlexAlign;
  justifyContent?: FlexJustify;
  columns?: number;
  maxWidth?: number;
  imageWidth?: number;
}

export type CanvasStackAt = 'tablet' | 'mobile' | 'never';

export type NodeType =
  | 'page'
  | 'section'
  | 'canvas'
  | 'stack'
  | 'row'
  | 'grid'
  | 'heading'
  | 'text'
  | 'button'
  | 'image';

export type ElementType = Exclude<NodeType, 'page'>;

export type MotionPreset = 'fade' | 'rise' | 'slide-left' | 'slide-right' | 'zoom';
export type MotionTrigger = 'load' | 'scroll';
export type MotionEasing = 'ease-out' | 'ease-in-out' | 'linear';

export interface EntranceMotion {
  preset: MotionPreset;
  trigger: MotionTrigger;
  duration: number;
  delay: number;
  easing: MotionEasing;
  distance?: number;
}

export interface Motion {
  entrance?: EntranceMotion;
  hover?: ButtonHover;
}

/** Placement for direct children of a canvas, in the canvas's design coordinate space. */
export interface Placement {
  x: number;
  y: number;
  w: number;
  h?: number;
}

export interface WhiteboardNode {
  id: string;
  type: NodeType;
  // Props are component-specific and validated by component controls and the compiler.
  props: Record<string, any>;
  style: NodeStyle;
  children?: WhiteboardNode[];
  placement?: Placement;
  motion?: Motion;
}

export interface SiteDocument {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  name: string;
  theme: Theme;
  root: WhiteboardNode;
}

export interface DropTarget {
  parentId: string;
  index: number;
  /** Present when dropping into a canvas that is currently laid out as free positioning. */
  placement?: Placement;
  /** True when the target canvas is stacked at the active viewport. */
  stackedCanvas?: boolean;
}
