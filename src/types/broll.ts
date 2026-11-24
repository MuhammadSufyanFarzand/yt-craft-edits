export type BRollToolType = 'region' | 'blotch' | 'brush' | 'text' | 'select';

export type BRollTextAnim = 'typewriter' | 'slide-up' | 'pop' | 'fade';

export type BRollBlendMode = 'multiply' | 'source-over';

export type BRollAspect = 'image' | '16:9' | '9:16' | '1:1';

export interface NormPoint {
  /** Normalized 0..1 relative to image dimensions */
  x: number;
  y: number;
}

export type BlotchVariant = 'watercolor' | 'splatter' | 'dab' | 'bleed';

export type BlotchStyleMode = 'random' | BlotchVariant;

export const ALL_BLOTCH_VARIANTS: BlotchVariant[] = [
  'watercolor',
  'splatter',
  'dab',
  'bleed',
];

export interface BRollItem {
  id: string;
  type: 'region' | 'blotch' | 'brush' | 'text';
  label: string;
  /** Normalized points: polygon vertices for region, polyline for brush, single anchor point for blotch/text */
  points: NormPoint[];
  color: string;
  /** 0.12 .. 0.95 translucent overlay opacity */
  opacity: number;
  /** Stroke thickness (px on a 1000px reference canvas) */
  strokeWidth: number;
  /** Show crisp animated outline around region fill */
  showOutline: boolean;
  /** Normalized radius (0.02 .. 0.18) for organic blotch */
  radius: number;
  /** Realistic blotch design style */
  blotchVariant?: BlotchVariant;
  /** Custom text content & style when type === 'text' */
  text?: string;
  fontSize?: number;
  textBgBox?: boolean;
  textAnim?: BRollTextAnim;
  /** Deterministic PRNG seed for organic ink-blotch silhouette & splatters */
  seed: number;
  blendMode: BRollBlendMode;
  /** Timeline start (seconds) */
  startTime: number;
  /** Draw-in / ink-spread transition duration (seconds) */
  animDuration: number;
  /** Timeline end (seconds) */
  endTime: number;
  visible: boolean;
}

export interface BRollProjectConfig {
  duration: number;
  fps: number;
  aspect: BRollAspect;
  kenBurns: boolean;
  autoStagger: boolean;
  staggerStep: number;
}

export const DEFAULT_BROLL_CONFIG: BRollProjectConfig = {
  duration: 8,
  fps: 30,
  aspect: 'image',
  kenBurns: true,
  autoStagger: true,
  staggerStep: 0.65,
};

export const HIGHLIGHT_SWATCHES = [
  { name: 'Crimson', hex: '#EF4444' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Cobalt', hex: '#2563EB' },
  { name: 'Emerald', hex: '#16A34A' },
  { name: 'Violet', hex: '#9333EA' },
  { name: 'Rose', hex: '#EC4899' },
];
