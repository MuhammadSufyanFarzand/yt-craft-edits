import { BgColorPreset } from '../lib/bgRemover';

export type SliceAspect = '16:9' | '9:16';

export type SliceCutMode = 'auto' | 'manual';

export type ManualCutTool = 'line' | 'freehand';

export type AutoCutShape = 'straight' | 'slant' | 'alternate' | 'wave' | 'zigzag';

export type ObjectSelectTool = 'click' | 'lasso' | 'box';

export type ObjectSelectionSpec =
  | { type: 'click'; nx: number; ny: number }
  | { type: 'lasso'; points: CutPoint[] }
  | { type: 'box'; x0: number; y0: number; x1: number; y1: number };

export interface CutPoint {
  /** Normalized 0..1 across object width (left=0, right=1) */
  x: number;
  /** Normalized 0.02..0.98 along object height (top=0, bottom=1) */
  y: number;
}

export interface CustomCutLine {
  id: string;
  /** Ordered left-to-right points spanning x=0 to x=1 across the object */
  points: CutPoint[];
}

export type SliceAnimStyle =
  | 'telescope-rise' // All slices start collapsed at base and shoot up sequentially
  | 'compress-expand' // Upper pieces pushed straight down onto lower piece, then expand upward
  | 'drop-stack' // Pieces slam down from above onto the ground floor-by-floor
  | 'side-weave'; // Slices glide in alternately from left/right while rising into place

export type SliceOrder = 'bottom-up' | 'top-down' | 'center-out';

export type SliceEasing = 'overshoot' | 'hydraulic' | 'snappy' | 'elastic';

export type SliceBgMode = 'transparent' | 'gradient' | 'solid' | 'chroma' | 'image';

export interface SliceGradientPreset {
  id: string;
  label: string;
  from: string;
  to: string;
}

export const SLICE_GRADIENTS: SliceGradientPreset[] = [
  { id: 'dubai-sky', label: 'Golden Sky', from: '#0EA5E9', to: '#FDE68A' },
  { id: 'blueprint', label: 'Blueprint Navy', from: '#0F172A', to: '#1E3A8A' },
  { id: 'studio-clean', label: 'Studio Light', from: '#F8FAFC', to: '#CBD5E1' },
  { id: 'dusk-cinema', label: 'Dusk Cinema', from: '#1E1B4B', to: '#7C2D12' },
  { id: 'dark-slate', label: 'Dark Slate', from: '#020617', to: '#1E293B' },
];

export const DUST_COLOR_SWATCHES = [
  { id: 'sand', label: 'Desert Sand', hex: '#D6B88D' },
  { id: 'concrete', label: 'Concrete Dust', hex: '#CBD5E1' },
  { id: 'soil', label: 'Earth / Mud', hex: '#A67B5B' },
  { id: 'warm-smoke', label: 'Warm Ash', hex: '#E2D5C8' },
];

export interface SliceEffectsConfig {
  /** Soft earthy dust/dirt puffs erupting as pieces rise & lock */
  dustEnabled: boolean;
  dustIntensity: number; // 0.1 .. 1.5
  dustColor: string;
  /** Bright metallic sparks at cut joints */
  sparksEnabled: boolean;
  sparksIntensity: number; // 0.1 .. 1.5
  /** Hydraulic steam / smoke clouds */
  smokeEnabled: boolean;
  smokeIntensity: number; // 0.1 .. 1.5
  /** Expanding base/seam impact rings */
  shockwaveEnabled: boolean;
  /** Optional glowing energy line along each cut seam (OFF by default so seams stay invisible) */
  seamGlowEnabled: boolean;
  seamGlowColor: string;
  /** Subtle camera impact thud synced to floor rises */
  cameraShakeEnabled: boolean;
  cameraShakeIntensity: number; // 0.1 .. 1.0
}

export interface SliceRiseConfig {
  aspect: SliceAspect;
  duration: number;
  startDelay: number;
  riseDuration: number;
  reverseExit: boolean;
  exitDuration: number;
  // Cutting
  cutMode: SliceCutMode;
  sliceCount: number; // 2 .. 40
  autoCutShape: AutoCutShape;
  /** Angle / tilt in degrees (-35 .. +35) for angled/wave/zigzag auto slices */
  autoCutAngle: number;
  /** Active drawing tool in custom/manual cut mode */
  manualCutTool: ManualCutTool;
  /** Custom angled, slanted, or freehand cut paths across object width */
  manualCuts: CustomCutLine[];
  /** Editor-only cut guide overlay (OFF by default so no cut lines ever appear on the object) */
  showCutGuides: boolean;
  // Motion
  animStyle: SliceAnimStyle;
  order: SliceOrder;
  easing: SliceEasing;
  /** Overlap factor between consecutive slices (0.1 = strict sequential, 0.85 = fast overlapping wave) */
  staggerOverlap: number;
  /** How far compressed/pushed down slices start (0.2 .. 1.2) */
  collapseDepth: number;
  /** Whether to hide slices below the ground line until they emerge */
  clipAtGround: boolean;
  // Object placement
  /** When true (imported full photos with BG kept), auto-fits edge-to-edge into YouTube 16:9 or Shorts 9:16 */
  fullFrameFit: boolean;
  objectScale: number; // 0.35 .. 1.15
  objectX: number; // 0.1 .. 0.9
  groundY: number; // 0.55 .. 0.96
  showGroundShadow: boolean;
  // Whole-image background removal (Step 1)
  autoRemoveObjectBg: boolean;
  bgRemovePreset: BgColorPreset;
  bgRemoveCustomHex: string;
  bgRemoveTolerance: number;
  // Specific object / building selection from multi-object scene (Step 1 & 2)
  selectTool: ObjectSelectTool;
  objectSelection: ObjectSelectionSpec | null;
  /** Keep unselected buildings standing statically in scene while selected building slices & rises */
  keepRestOfScene: boolean;
  /** Optional Step 2 move/resize offsets for the selected object (normalized to canvas width/height) */
  selectedOffsetX: number;
  selectedOffsetY: number;
  selectedScale: number;
  // Scene background
  bgMode: SliceBgMode;
  bgColor: string;
  bgGradientId: string;
  // Multi-effects
  effects: SliceEffectsConfig;
}

export function makeLinearCut(id: string, yLeft: number, yRight: number): CustomCutLine {
  return {
    id,
    points: [
      { x: 0, y: Math.max(0.03, Math.min(0.97, yLeft)) },
      { x: 1, y: Math.max(0.03, Math.min(0.97, yRight)) },
    ],
  };
}

export const DEFAULT_SLICE_CONFIG: SliceRiseConfig = {
  aspect: '16:9',
  duration: 6,
  startDelay: 0.4,
  riseDuration: 2.6,
  reverseExit: false,
  exitDuration: 1.2,
  cutMode: 'auto',
  sliceCount: 25,
  autoCutShape: 'straight',
  autoCutAngle: 0,
  manualCutTool: 'line',
  manualCuts: [
    makeLinearCut('cut-init-1', 0.28, 0.38),
    makeLinearCut('cut-init-2', 0.66, 0.56),
  ],
  showCutGuides: false,
  animStyle: 'telescope-rise',
  order: 'bottom-up',
  easing: 'overshoot',
  staggerOverlap: 0.78,
  collapseDepth: 0.95,
  clipAtGround: true,
  fullFrameFit: false,
  objectScale: 0.82,
  objectX: 0.5,
  groundY: 0.9,
  showGroundShadow: true,
  autoRemoveObjectBg: true,
  bgRemovePreset: 'auto',
  bgRemoveCustomHex: '#E0F2FE',
  bgRemoveTolerance: 34,
  selectTool: 'click',
  objectSelection: { type: 'click', nx: 0.39, ny: 0.52 },
  keepRestOfScene: true,
  selectedOffsetX: 0,
  selectedOffsetY: 0,
  selectedScale: 1,
  bgMode: 'gradient',
  bgColor: '#0F172A',
  bgGradientId: 'dubai-sky',
  effects: {
    dustEnabled: true,
    dustIntensity: 0.85,
    dustColor: '#D6B88D',
    sparksEnabled: false,
    sparksIntensity: 0.7,
    smokeEnabled: true,
    smokeIntensity: 0.45,
    shockwaveEnabled: true,
    seamGlowEnabled: false,
    seamGlowColor: '#38BDF8',
    cameraShakeEnabled: true,
    cameraShakeIntensity: 0.35,
  },
};

export interface SlicePresetDef {
  id: string;
  nameEn: string;
  nameUr: string;
  patch: Partial<SliceRiseConfig>;
  effectsPatch?: Partial<SliceEffectsConfig>;
}

export const SLICE_PRESETS: SlicePresetDef[] = [
  {
    id: 'burj-25',
    nameEn: 'Burj 25-Floor Rise',
    nameUr: 'برج 25 فلور رائز',
    patch: {
      cutMode: 'auto',
      sliceCount: 25,
      autoCutShape: 'straight',
      autoCutAngle: 0,
      animStyle: 'telescope-rise',
      order: 'bottom-up',
      easing: 'overshoot',
      staggerOverlap: 0.82,
      riseDuration: 2.4,
      clipAtGround: true,
    },
    effectsPatch: {
      dustEnabled: true,
      dustIntensity: 0.9,
      smokeEnabled: true,
      shockwaveEnabled: true,
      sparksEnabled: false,
      seamGlowEnabled: false,
      cameraShakeEnabled: true,
    },
  },
  {
    id: 'angled-slash',
    nameEn: 'Diagonal Cut & Lift',
    nameUr: 'ٹیڑھا کٹ اور لفٹ',
    patch: {
      cutMode: 'manual',
      manualCutTool: 'line',
      manualCuts: [
        makeLinearCut('preset-diag-1', 0.25, 0.39),
        makeLinearCut('preset-diag-2', 0.68, 0.52),
      ],
      animStyle: 'compress-expand',
      order: 'bottom-up',
      easing: 'hydraulic',
      staggerOverlap: 0.45,
      riseDuration: 2.0,
      collapseDepth: 0.72,
      clipAtGround: false,
    },
    effectsPatch: {
      dustEnabled: true,
      dustIntensity: 0.8,
      smokeEnabled: true,
      shockwaveEnabled: false,
      seamGlowEnabled: false,
      cameraShakeEnabled: true,
    },
  },
  {
    id: 'rapid-35',
    nameEn: '35-Slice Rapid Pop',
    nameUr: '35 پیس تیز رائز',
    patch: {
      cutMode: 'auto',
      sliceCount: 35,
      autoCutShape: 'alternate',
      autoCutAngle: 12,
      animStyle: 'telescope-rise',
      order: 'bottom-up',
      easing: 'snappy',
      staggerOverlap: 0.88,
      riseDuration: 1.8,
      clipAtGround: true,
    },
    effectsPatch: {
      dustEnabled: true,
      dustIntensity: 1.0,
      sparksEnabled: true,
      sparksIntensity: 0.8,
      shockwaveEnabled: true,
      seamGlowEnabled: false,
      cameraShakeEnabled: true,
    },
  },
  {
    id: 'block-drop',
    nameEn: '12-Slice Angled Drop',
    nameUr: '12 ترچھے پیس ڈراپ',
    patch: {
      cutMode: 'auto',
      sliceCount: 12,
      autoCutShape: 'slant',
      autoCutAngle: 16,
      animStyle: 'drop-stack',
      order: 'bottom-up',
      easing: 'overshoot',
      staggerOverlap: 0.65,
      riseDuration: 2.6,
      clipAtGround: false,
    },
    effectsPatch: {
      dustEnabled: true,
      dustIntensity: 1.1,
      sparksEnabled: true,
      shockwaveEnabled: true,
      seamGlowEnabled: false,
      cameraShakeEnabled: true,
      cameraShakeIntensity: 0.55,
    },
  },
  {
    id: 'blueprint-weave',
    nameEn: 'Side-Weave Assembly',
    nameUr: 'سائیڈ سلائیڈ اسمبلی',
    patch: {
      cutMode: 'auto',
      sliceCount: 16,
      autoCutShape: 'wave',
      autoCutAngle: 14,
      animStyle: 'side-weave',
      order: 'bottom-up',
      easing: 'elastic',
      staggerOverlap: 0.72,
      riseDuration: 2.8,
      clipAtGround: false,
    },
    effectsPatch: {
      dustEnabled: true,
      dustIntensity: 0.55,
      smokeEnabled: false,
      sparksEnabled: true,
      seamGlowEnabled: false,
      shockwaveEnabled: false,
      cameraShakeEnabled: false,
    },
  },
];
