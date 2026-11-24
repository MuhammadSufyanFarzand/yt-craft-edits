export type FlowFrameShape = 'circle' | 'rounded' | 'polaroid' | 'hexagon';

export type FlowArrowStyle = 'curved' | 'dashed' | 'dotted' | 'sketch' | 'straight';

export type FlowVisualStyle = 'editorial' | 'cinema' | 'sketch' | 'neon';

export type FlowBgMode = 'transparent' | 'chroma-green' | 'solid' | 'gradient' | 'image';

export type FlowTextAnim = 'typewriter' | 'slide-up' | 'pop' | 'fade';

export type FlowAspect = '16:9' | '9:16' | '1:1';

export type FlowToolMode = 'select' | 'add-frame' | 'connect-arrow' | 'add-text';

export type FlowLayoutKind = 'cycle' | 'linear' | 'zigzag' | 'hub' | 'snake' | 'custom';

export interface FlowFrameNode {
  id: string;
  label: string;
  /** Normalized 0..1 position inside canvas */
  x: number;
  y: number;
  /** Normalized size relative to min(canvasW, canvasH), e.g. 0.12..0.34 */
  size: number;
  shape: FlowFrameShape;
  accentColor: string;
  /** Outer frame border stroke thickness at 1080p reference (0..8, default 3) */
  borderWidth?: number;
  /** Optional user-uploaded image URL (data URL or object URL) */
  imageUrl: string | null;
  /** Built-in default icon key if no image uploaded yet */
  placeholderIcon: 'seed' | 'sprout' | 'sun' | 'harvest' | 'idea' | 'build' | 'launch' | 'grow' | 'hub';
  /** Optional caption shown neatly under/inside frame */
  caption: string;
  startTime: number;
  animDuration: number;
  endTime: number;
  visible: boolean;
}

export interface FlowArrowLink {
  id: string;
  label: string;
  fromId: string;
  toId: string;
  style: FlowArrowStyle;
  color: string;
  /** Curve bend (-0.45 .. 0.45); positive curves right of direction vector */
  curvature: number;
  thickness: number;
  startTime: number;
  animDuration: number;
  endTime: number;
  visible: boolean;
}

export interface FlowTextLayer {
  id: string;
  text: string;
  /** Normalized 0..1 position inside canvas */
  x: number;
  y: number;
  fontSize: number;
  color: string;
  bgColor: string;
  useBgBox: boolean;
  anim: FlowTextAnim;
  startTime: number;
  animDuration: number;
  endTime: number;
  visible: boolean;
}

export interface FlowBgConfig {
  mode: FlowBgMode;
  solidColor: string;
  gradientId: 'paper' | 'slate' | 'mist' | 'sunset';
  imageUrl: string | null;
}

export interface FlowProjectConfig {
  duration: number;
  fps: number;
  aspect: FlowAspect;
  visualStyle: FlowVisualStyle;
  defaultArrowStyle: FlowArrowStyle;
  defaultShape: FlowFrameShape;
  bg: FlowBgConfig;
}

export type FlowSelection =
  | { kind: 'frame'; id: string }
  | { kind: 'arrow'; id: string }
  | { kind: 'text'; id: string }
  | null;

export const DEFAULT_FLOW_CONFIG: FlowProjectConfig = {
  duration: 10,
  fps: 30,
  aspect: '16:9',
  visualStyle: 'editorial',
  defaultArrowStyle: 'curved',
  defaultShape: 'circle',
  bg: {
    mode: 'solid',
    solidColor: '#F8F7F2',
    gradientId: 'paper',
    imageUrl: null,
  },
};

export const FLOW_GRADIENTS: Record<FlowBgConfig['gradientId'], [string, string]> = {
  paper: ['#FAF8F2', '#ECE7D9'],
  slate: ['#0F172A', '#1E293B'],
  mist: ['#EFF6FF', '#DBEAFE'],
  sunset: ['#FFF7ED', '#FFEDD5'],
};
