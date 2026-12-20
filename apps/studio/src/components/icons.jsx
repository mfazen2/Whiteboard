import {
  Columns3,
  Frame,
  Heading,
  Image as ImageIcon,
  LayoutGrid,
  MousePointerClick,
  PanelTop,
  Rows3,
  Square,
  Type,
} from 'lucide-react';

const NODE_ICONS = {
  section: PanelTop,
  canvas: Frame,
  stack: Rows3,
  row: Columns3,
  grid: LayoutGrid,
  heading: Heading,
  text: Type,
  button: MousePointerClick,
  image: ImageIcon,
};

export function NodeIcon({ type, size = 15, strokeWidth = 1.8, className }) {
  const Icon = NODE_ICONS[type] ?? Square;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
