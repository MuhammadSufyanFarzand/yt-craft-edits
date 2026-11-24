export type FrameAspect = '16:9' | '9:16' | '1:1';

export type FrameTransitionIn =
  | 'slide-left'
  | 'slide-right'
  | 'slide-top'
  | 'slide-bottom'
  | 'fade-reveal'
  | 'wipe-reveal'
  | 'zoom-in'
  | 'none';

export type FrameTransitionOut =
  | 'reverse'
  | 'fade-out'
  | 'slide-left'
  | 'slide-right'
  | 'slide-top'
  | 'slide-bottom'
  | 'none';

export type FrameMediaFit = 'cover' | 'contain' | 'stretch';

export type FrameZoomMotion = 'static' | 'zoom-in' | 'zoom-out' | 'custom';

export type FrameStylePreset = 'clean' | 'cinema' | 'neon' | 'device' | 'minimal';

export type FrameBgMode = 'transparent' | 'solid' | 'chroma' | 'gradient';

export interface FrameGradientPreset {
  id: string;
  label: string;
  from: string;
  to: string;
}

export const FRAME_GRADIENTS: FrameGradientPreset[] = [
  { id: 'slate-dark', label: 'Midnight Slate', from: '#0F172A', to: '#1E293B' },
  { id: 'studio-light', label: 'Soft Studio', from: '#F8FAFC', to: '#E2E8F0' },
  { id: 'ocean-blue', label: 'Deep Ocean', from: '#0C4A6E', to: '#1D4ED8' },
  { id: 'sunset-warm', label: 'Warm Sunset', from: '#7C2D12', to: '#DB2777' },
  { id: 'emerald-pro', label: 'Emerald Dark', from: '#064E3B', to: '#0F766E' },
];

export const FRAME_BG_SWATCHES = [
  '#0F172A',
  '#FFFFFF',
  '#1E293B',
  '#2563EB',
  '#059669',
  '#DC2626',
  '#F59E0B',
  '#7C3AED',
];

export interface OverlayFrameItem {
  id: string;
  label: string;
  /** Center X normalized 0..1 */
  x: number;
  /** Center Y normalized 0..1 */
  y: number;
  /** Frame width normalized 0.1..1.0 of canvas width */
  width: number;
  /** Frame height normalized 0.1..1.0 of canvas height */
  height: number;
  /** Corner radius in 1080p px */
  cornerRadius: number;
  /** Border thickness in 1080p px */
  borderWidth: number;
  borderColor: string;
  shadowIntensity: number; // 0..1
  stylePreset: FrameStylePreset;
  opacity: number; // 0.1..1
  rotation: number; // -45..45 deg
  // Transitions
  transitionIn: FrameTransitionIn;
  transitionOut: FrameTransitionOut;
  /** Entry transition duration in seconds (allows silky slow reveals) */
  animInDuration: number;
  /** Exit transition duration in seconds */
  animOutDuration: number;
  /** Start time on timeline (s) */
  startTime: number;
  /** End time on timeline (s) — length = endTime - startTime */
  endTime: number;
  // Media inside the frame
  mediaType: 'sample' | 'image' | 'video';
  sampleId: string;
  mediaUrl?: string;
  mediaName?: string;
  mediaFit: FrameMediaFit;
  /** Base manual zoom multiplier (0.5 .. 3.0) */
  zoomLevel: number;
  /** Animated zoom behavior over the frame's duration */
  zoomMotion: FrameZoomMotion;
  /** Used when zoomMotion === 'custom' (0.5 .. 3.0) */
  zoomStart: number;
  zoomEnd: number;
  /** Focal pan offset -1..1 */
  panX: number;
  panY: number;
  /** Flip media horizontally or vertically inside frame */
  flipX?: boolean;
  flipY?: boolean;
  /** Video-specific controls */
  videoOffset: number;
  videoSpeed: number;
  videoLoop: boolean;
  /** Optional caption strip */
  caption: string;
  showCaption: boolean;
  visible: boolean;
}

export type FrameTextAnim = 'fade' | 'pop' | 'slide-up' | 'slide-left' | 'typewriter' | 'none';

export interface FrameTextLayer {
  id: string;
  text: string;
  /** Normalized 0..1 */
  x: number;
  y: number;
  fontId: string;
  /** Font size in 1080p px */
  fontSize: number;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  bgEnabled: boolean;
  bgColor: string;
  bgOpacity: number; // 0.1..1
  shadow: boolean;
  align: 'left' | 'center' | 'right';
  rotation: number; // -45..45
  anim: FrameTextAnim;
  startTime: number;
  endTime: number;
  animDuration: number;
  visible: boolean;
}

export function createFrameTextLayer(
  id: string,
  duration: number,
  text = 'YOUR TITLE HERE'
): FrameTextLayer {
  return {
    id,
    text,
    x: 0.5,
    y: 0.16,
    fontId: 'montserrat',
    fontSize: 64,
    color: '#FFFFFF',
    strokeColor: '#0F172A',
    strokeWidth: 4,
    bgEnabled: true,
    bgColor: '#0F172A',
    bgOpacity: 0.72,
    shadow: true,
    align: 'center',
    rotation: 0,
    anim: 'slide-up',
    startTime: 0.4,
    endTime: Number(Math.max(1.5, duration - 0.3).toFixed(2)),
    animDuration: 0.6,
    visible: true,
  };
}

export interface FramesProjectConfig {
  duration: number;
  aspect: FrameAspect;
  bgMode: FrameBgMode;
  bgColor: string;
  bgGradientId: string;
  fps: number;
}

export const DEFAULT_FRAMES_CONFIG: FramesProjectConfig = {
  duration: 8,
  aspect: '16:9',
  bgMode: 'transparent',
  bgColor: '#0F172A',
  bgGradientId: 'slate-dark',
  fps: 30,
};

export function createOverlayFrame(
  id: string,
  overrides: Partial<OverlayFrameItem> = {}
): OverlayFrameItem {
  return {
    id,
    label: 'Frame 1',
    x: 0.5,
    y: 0.5,
    width: 0.44,
    height: 0.52,
    cornerRadius: 24,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowIntensity: 0.45,
    stylePreset: 'clean',
    opacity: 1,
    rotation: 0,
    transitionIn: 'slide-right',
    transitionOut: 'reverse',
    animInDuration: 0.9,
    animOutDuration: 0.6,
    startTime: 0.3,
    endTime: 7.4,
    mediaType: 'sample',
    sampleId: 'alpine-vlog',
    mediaFit: 'cover',
    zoomLevel: 1.0,
    zoomMotion: 'zoom-in',
    zoomStart: 1.0,
    zoomEnd: 1.25,
    panX: 0,
    panY: 0,
    videoOffset: 0,
    videoSpeed: 1,
    videoLoop: true,
    caption: '',
    showCaption: false,
    visible: true,
    ...overrides,
  };
}

export interface FrameTemplateDef {
  id: string;
  nameEn: string;
  nameUr: string;
  descEn: string;
  descUr: string;
  frameCount: number;
  recommendedDuration: number;
  build: () => OverlayFrameItem[];
}

export const FRAME_TEMPLATES: FrameTemplateDef[] = [
  {
    id: 'side-pip-right',
    nameEn: 'Side Slide Showcase',
    nameUr: 'سائیڈ سلائیڈ فریم',
    descEn: 'Sleek video/image frame gliding smoothly in from the right edge with subtle slow zoom.',
    descUr: 'دائیں جانب سے آہستہ سلائیڈ ہو کر آنے والا پروفیشنل امیج یا ویڈیو فریم۔',
    frameCount: 1,
    recommendedDuration: 8,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Right Slide Frame',
        x: 0.72,
        y: 0.5,
        width: 0.44,
        height: 0.64,
        cornerRadius: 26,
        borderWidth: 5,
        borderColor: '#FFFFFF',
        stylePreset: 'clean',
        transitionIn: 'slide-right',
        transitionOut: 'slide-right',
        animInDuration: 1.0,
        animOutDuration: 0.7,
        startTime: 0.3,
        endTime: 7.4,
        sampleId: 'alpine-vlog',
        zoomMotion: 'zoom-in',
        caption: 'SCENE 01',
        showCaption: false,
      }),
    ],
  },
  {
    id: 'split-dual-sides',
    nameEn: 'Dual Side Split',
    nameUr: 'ڈبل سائیڈ اسپلٹ',
    descEn: 'Two balanced frames sliding in from left & right simultaneously for comparisons or B-roll.',
    descUr: 'بائیں اور دائیں دونوں طرف سے آنے والے دو فریمز، موازنہ یا ڈبل سین کے لیے بہترین۔',
    frameCount: 2,
    recommendedDuration: 8,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Left Frame',
        x: 0.27,
        y: 0.5,
        width: 0.42,
        height: 0.68,
        cornerRadius: 22,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-left',
        transitionOut: 'slide-left',
        animInDuration: 0.95,
        animOutDuration: 0.65,
        startTime: 0.25,
        endTime: 7.4,
        sampleId: 'alpine-vlog',
        zoomMotion: 'zoom-in',
      }),
      createOverlayFrame('fr-2', {
        label: 'Right Frame',
        x: 0.73,
        y: 0.5,
        width: 0.42,
        height: 0.68,
        cornerRadius: 22,
        borderWidth: 4,
        borderColor: '#38BDF8',
        transitionIn: 'slide-right',
        transitionOut: 'slide-right',
        animInDuration: 0.95,
        animOutDuration: 0.65,
        startTime: 0.85,
        endTime: 7.4,
        sampleId: 'city-night',
        zoomMotion: 'zoom-out',
      }),
    ],
  },
  {
    id: 'slow-cinema-reveal',
    nameEn: 'Slow Cinema Reveal',
    nameUr: 'سلو سینیما ریویل',
    descEn: 'Wide center frame that slowly fades & unfolds into view with silky Ken Burns zoom.',
    descUr: 'اسکرین کے درمیان آہستہ سے ظاہر ہونے والا بڑا سینیما فریم، نرم زوم کے ساتھ۔',
    frameCount: 1,
    recommendedDuration: 8,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Cinema Reveal',
        x: 0.5,
        y: 0.5,
        width: 0.72,
        height: 0.68,
        cornerRadius: 20,
        borderWidth: 3,
        borderColor: '#E2E8F0',
        stylePreset: 'cinema',
        transitionIn: 'fade-reveal',
        transitionOut: 'fade-out',
        animInDuration: 1.6,
        animOutDuration: 1.0,
        startTime: 0.3,
        endTime: 7.4,
        sampleId: 'ocean-aerial',
        zoomMotion: 'zoom-in',
      }),
    ],
  },
  {
    id: 'top-bottom-editorial',
    nameEn: 'Top & Bottom Reveal',
    nameUr: 'اوپر اور نیچے سلائیڈ',
    descEn: 'Hero frame drops gently from the top while a second B-roll inset glides up from the bottom.',
    descUr: 'بڑا فریم اوپر سے آہستہ نیچے آتا ہے اور دوسرا فریم نیچے سے اوپر سلائیڈ ہوتا ہے۔',
    frameCount: 2,
    recommendedDuration: 9,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Top Main Frame',
        x: 0.44,
        y: 0.43,
        width: 0.6,
        height: 0.56,
        cornerRadius: 24,
        borderWidth: 5,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-top',
        transitionOut: 'slide-top',
        animInDuration: 1.1,
        animOutDuration: 0.7,
        startTime: 0.25,
        endTime: 8.3,
        sampleId: 'studio-desk',
        zoomMotion: 'zoom-in',
      }),
      createOverlayFrame('fr-2', {
        label: 'Bottom Inset',
        x: 0.74,
        y: 0.68,
        width: 0.34,
        height: 0.38,
        cornerRadius: 20,
        borderWidth: 5,
        borderColor: '#FACC15',
        stylePreset: 'cinema',
        transitionIn: 'slide-bottom',
        transitionOut: 'slide-bottom',
        animInDuration: 1.0,
        animOutDuration: 0.65,
        startTime: 1.2,
        endTime: 8.3,
        sampleId: 'city-night',
        zoomMotion: 'zoom-out',
      }),
    ],
  },
  {
    id: 'triple-stagger-cards',
    nameEn: '3-Frame Story Deck',
    nameUr: '3 فریمز اسٹوری ڈیک',
    descEn: 'Three vertical cards gliding up sequentially from the bottom—ideal for multi-clip explainers.',
    descUr: 'نیچے سے ترتیب وار اوپر آنے والے 3 عمودی فریمز، ایکسپلینر اور ریلز کے لیے شاندار۔',
    frameCount: 3,
    recommendedDuration: 10,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Card 1',
        x: 0.2,
        y: 0.5,
        width: 0.26,
        height: 0.68,
        cornerRadius: 24,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-bottom',
        transitionOut: 'fade-out',
        animInDuration: 0.9,
        animOutDuration: 0.6,
        startTime: 0.3,
        endTime: 9.2,
        sampleId: 'alpine-vlog',
        zoomMotion: 'zoom-in',
      }),
      createOverlayFrame('fr-2', {
        label: 'Card 2',
        x: 0.5,
        y: 0.5,
        width: 0.26,
        height: 0.68,
        cornerRadius: 24,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-top',
        transitionOut: 'fade-out',
        animInDuration: 0.9,
        animOutDuration: 0.6,
        startTime: 1.1,
        endTime: 9.2,
        sampleId: 'ocean-aerial',
        zoomMotion: 'zoom-out',
      }),
      createOverlayFrame('fr-3', {
        label: 'Card 3',
        x: 0.8,
        y: 0.5,
        width: 0.26,
        height: 0.68,
        cornerRadius: 24,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-bottom',
        transitionOut: 'fade-out',
        animInDuration: 0.9,
        animOutDuration: 0.6,
        startTime: 1.9,
        endTime: 9.2,
        sampleId: 'city-night',
        zoomMotion: 'zoom-in',
      }),
    ],
  },
  {
    id: 'floating-device-reel',
    nameEn: 'Phone / Vertical Frame',
    nameUr: 'موبائل / عمودی فریم',
    descEn: 'Device-bezel portrait frame rising smoothly from the bottom for Shorts, apps, or screen recordings.',
    descUr: 'موبائل فریم بارڈر کے ساتھ نیچے سے اوپر آتا ہوا ورٹیکل ویڈیو یا اسکرین شاٹ فریم۔',
    frameCount: 1,
    recommendedDuration: 8,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Phone Showcase',
        x: 0.72,
        y: 0.5,
        width: 0.26,
        height: 0.78,
        cornerRadius: 38,
        borderWidth: 8,
        borderColor: '#0F172A',
        stylePreset: 'device',
        transitionIn: 'slide-bottom',
        transitionOut: 'slide-bottom',
        animInDuration: 1.1,
        animOutDuration: 0.7,
        startTime: 0.3,
        endTime: 7.4,
        sampleId: 'neon-abstract',
        zoomMotion: 'zoom-in',
      }),
    ],
  },
  {
    id: 'quad-4-directions',
    nameEn: '4-Direction Quad Grid',
    nameUr: 'چاروں اطراف سے 4 فریمز',
    descEn: 'Four frames converging smoothly from Left, Top, Right, and Bottom into a balanced grid.',
    descUr: 'بائیں، اوپر، دائیں اور نیچے چاروں اطراف سے آ کر جڑنے والے 4 خوبصورت فریمز۔',
    frameCount: 4,
    recommendedDuration: 10,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Top-Left',
        x: 0.28,
        y: 0.28,
        width: 0.4,
        height: 0.38,
        cornerRadius: 18,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-left',
        transitionOut: 'slide-left',
        animInDuration: 0.9,
        startTime: 0.2,
        endTime: 9.2,
        sampleId: 'alpine-vlog',
      }),
      createOverlayFrame('fr-2', {
        label: 'Top-Right',
        x: 0.72,
        y: 0.28,
        width: 0.4,
        height: 0.38,
        cornerRadius: 18,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-top',
        transitionOut: 'slide-top',
        animInDuration: 0.9,
        startTime: 0.7,
        endTime: 9.2,
        sampleId: 'ocean-aerial',
      }),
      createOverlayFrame('fr-3', {
        label: 'Bottom-Left',
        x: 0.28,
        y: 0.72,
        width: 0.4,
        height: 0.38,
        cornerRadius: 18,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-bottom',
        transitionOut: 'slide-bottom',
        animInDuration: 0.9,
        startTime: 1.2,
        endTime: 9.2,
        sampleId: 'studio-desk',
      }),
      createOverlayFrame('fr-4', {
        label: 'Bottom-Right',
        x: 0.72,
        y: 0.72,
        width: 0.4,
        height: 0.38,
        cornerRadius: 18,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        transitionIn: 'slide-right',
        transitionOut: 'slide-right',
        animInDuration: 0.9,
        startTime: 1.7,
        endTime: 9.2,
        sampleId: 'city-night',
      }),
    ],
  },
  {
    id: 'curtain-wipe-wide',
    nameEn: 'Curtain Wipe Frame',
    nameUr: 'آہستہ پردہ وائپ فریم',
    descEn: 'Smooth slow wipe transition uncovering your photo or video across the screen.',
    descUr: 'پردے کی طرح آہستہ آہستہ کھلنے والا وائپ ٹرانزیشن فریم۔',
    frameCount: 1,
    recommendedDuration: 8,
    build: () => [
      createOverlayFrame('fr-1', {
        label: 'Wipe Reveal Frame',
        x: 0.5,
        y: 0.5,
        width: 0.66,
        height: 0.64,
        cornerRadius: 24,
        borderWidth: 4,
        borderColor: '#38BDF8',
        stylePreset: 'neon',
        transitionIn: 'wipe-reveal',
        transitionOut: 'fade-out',
        animInDuration: 1.5,
        animOutDuration: 0.8,
        startTime: 0.3,
        endTime: 7.4,
        sampleId: 'city-night',
        zoomMotion: 'zoom-in',
      }),
    ],
  },
];
