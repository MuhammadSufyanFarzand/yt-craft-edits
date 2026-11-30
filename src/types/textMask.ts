export type TextMaskAspect = '16:9' | '9:16' | '1:1';

export type TextMaskMode = 'text-out' | 'text-in' | 'out-then-in' | 'in-then-out';

export type TextMaskBgMode = 'solid' | 'gradient' | 'transparent';

export type TextMaskFontFamily =
  | 'anton'
  | 'archivo-black'
  | 'bebas-neue'
  | 'impact'
  | 'montserrat'
  | 'bungee'
  | 'oswald'
  | 'syne'
  | 'jakarta'
  | 'cinzel'
  | 'playfair'
  | 'abril'
  | 'orbitron'
  | 'black-ops'
  | 'righteous'
  | 'rubik-mono'
  | 'pacifico'
  | 'urdu-arabic';

export type TextMaskEasing = 'cinematic-exp' | 'smooth-cubic' | 'snappy-expo' | 'elastic-pop';

export type TextMaskDemoSceneId =
  | 'mountain-gold'
  | 'cyber-city'
  | 'ocean-sunset'
  | 'space-nebula'
  | 'forest-dawn'
  | 'liquid-gold';

export interface TextMaskConfig {
  text: string;
  subtitle: string;
  showSubtitle: boolean;
  subtitleFontFamily: TextMaskFontFamily;
  subtitleColor: string;
  subtitleSizePct: number; // 1.6..7.0 (% of min canvas dimension)
  subtitleLetterSpacing: number; // 0..24 px
  subtitlePosition: 'below' | 'above';
  subtitleOffsetY: number; // -120..120 px
  subtitleUppercase: boolean;
  mode: TextMaskMode;
  aspect: TextMaskAspect;
  fontFamily: TextMaskFontFamily;
  fontSizePct: number; // 18..58 (% of canvas width / height baseline)
  letterSpacing: number; // -20..40 px
  lineHeight: number; // 0.85..1.35
  boldness: number; // 700..900
  /** Zoom focal anchor (0..1 normalized across canvas). Auto-snap targets thick letter ink. */
  autoFocusInk: boolean;
  focusX: number; // 0.1..0.9
  focusY: number; // 0.2..0.8
  maxZoomScale: number; // 14..60
  easing: TextMaskEasing;
  /** Timing breakdown in seconds */
  duration: number; // 2.5..16s
  holdStartRatio: number; // 0.05..0.35
  holdEndRatio: number; // 0.05..0.35
  /** Backdrop / Mask styling */
  bgMode: TextMaskBgMode;
  bgColor: string;
  bgColor2: string;
  /** Text outline & cinema polish */
  showOutline: boolean;
  outlineColor: string;
  outlineWidth: number; // 1..14
  showShadow: boolean;
  imageZoomAmount: number; // 0..0.45 Ken Burns / parallax push
  imageBrightness: number; // 0.6..1.4
  imageContrast: number; // 0.7..1.5
  cinemaVignette: number; // 0..0.85
  speedFlash: boolean; // subtle bright flash pulse during pass-through
  /** Fallback built-in demo scene when user hasn't uploaded a custom photo/video */
  demoScene: TextMaskDemoSceneId;
}

export interface TextMaskPreset {
  id: string;
  nameEn: string;
  nameUr: string;
  patch: Partial<TextMaskConfig>;
}

export interface TextMaskFontOption {
  id: TextMaskFontFamily;
  label: string;
  tag: string;
  cssFamily: string;
  loadFamily: string;
  weight: number;
}

export const TEXT_MASK_FONT_OPTIONS: TextMaskFontOption[] = [
  { id: 'anton', label: 'Anton Cinema', tag: 'Bold', cssFamily: '"Anton", Impact, sans-serif', loadFamily: 'Anton', weight: 400 },
  { id: 'archivo-black', label: 'Archivo Heavy', tag: 'Ultra', cssFamily: '"Archivo Black", "Arial Black", sans-serif', loadFamily: 'Archivo Black', weight: 400 },
  { id: 'bebas-neue', label: 'Bebas Poster', tag: 'Tall', cssFamily: '"Bebas Neue", Impact, sans-serif', loadFamily: 'Bebas Neue', weight: 400 },
  { id: 'montserrat', label: 'Montserrat Black', tag: 'Modern', cssFamily: '"Montserrat", sans-serif', loadFamily: 'Montserrat', weight: 900 },
  { id: 'bungee', label: 'Bungee Block', tag: 'Chunky', cssFamily: '"Bungee", Impact, sans-serif', loadFamily: 'Bungee', weight: 400 },
  { id: 'oswald', label: 'Oswald Bold', tag: 'Condensed', cssFamily: '"Oswald", sans-serif', loadFamily: 'Oswald', weight: 700 },
  { id: 'syne', label: 'Syne Wide', tag: 'Display', cssFamily: '"Syne", sans-serif', loadFamily: 'Syne', weight: 800 },
  { id: 'jakarta', label: 'Jakarta ExtraBold', tag: 'Clean', cssFamily: '"Plus Jakarta Sans", sans-serif', loadFamily: 'Plus Jakarta Sans', weight: 800 },
  { id: 'impact', label: 'Impact Classic', tag: 'Classic', cssFamily: 'Impact, "Arial Black", sans-serif', loadFamily: 'Anton', weight: 900 },
  { id: 'cinzel', label: 'Cinzel Epic', tag: 'Movie', cssFamily: '"Cinzel", Georgia, serif', loadFamily: 'Cinzel', weight: 900 },
  { id: 'playfair', label: 'Playfair Editorial', tag: 'Serif', cssFamily: '"Playfair Display", Georgia, serif', loadFamily: 'Playfair Display', weight: 900 },
  { id: 'abril', label: 'Abril Fatface', tag: 'Luxury', cssFamily: '"Abril Fatface", Georgia, serif', loadFamily: 'Abril Fatface', weight: 400 },
  { id: 'orbitron', label: 'Orbitron Sci-Fi', tag: 'Tech', cssFamily: '"Orbitron", sans-serif', loadFamily: 'Orbitron', weight: 900 },
  { id: 'black-ops', label: 'Black Ops Stencil', tag: 'Action', cssFamily: '"Black Ops One", Impact, sans-serif', loadFamily: 'Black Ops One', weight: 400 },
  { id: 'righteous', label: 'Righteous Retro', tag: 'Retro', cssFamily: '"Righteous", sans-serif', loadFamily: 'Righteous', weight: 400 },
  { id: 'rubik-mono', label: 'Rubik Mono One', tag: 'Wide', cssFamily: '"Rubik Mono One", monospace', loadFamily: 'Rubik Mono One', weight: 400 },
  { id: 'pacifico', label: 'Pacifico Script', tag: 'Brush', cssFamily: '"Pacifico", cursive', loadFamily: 'Pacifico', weight: 400 },
  { id: 'urdu-arabic', label: 'Noto Urdu / Arabic', tag: 'اردو', cssFamily: '"Noto Sans Arabic", "Noto Nastaliq Urdu", sans-serif', loadFamily: 'Noto Sans Arabic', weight: 900 },
];

export const TEXT_MASK_DEMO_SCENES: Array<{
  id: TextMaskDemoSceneId;
  labelEn: string;
  labelUr: string;
  swatch: string;
}> = [
  { id: 'mountain-gold', labelEn: 'Golden Alps', labelUr: 'سنہری پہاڑ', swatch: 'linear-gradient(135deg,#0f172a,#c2410c,#fde047)' },
  { id: 'cyber-city', labelEn: 'Night Skyline', labelUr: 'نائٹ سٹی', swatch: 'linear-gradient(135deg,#020617,#1d4ed8,#38bdf8)' },
  { id: 'ocean-sunset', labelEn: 'Ocean Sunset', labelUr: 'سمندر غروب', swatch: 'linear-gradient(135deg,#1e1b4b,#ea580c,#fbbf24)' },
  { id: 'space-nebula', labelEn: 'Cosmic Nebula', labelUr: 'خلائی کہکشاں', swatch: 'linear-gradient(135deg,#090d16,#6d28d9,#ec4899)' },
  { id: 'forest-dawn', labelEn: 'Misty Forest', labelUr: 'دھندلا جنگل', swatch: 'linear-gradient(135deg,#052e16,#047857,#a7f3d0)' },
  { id: 'liquid-gold', labelEn: 'Liquid Gold', labelUr: 'سنہری لہریں', swatch: 'linear-gradient(135deg,#1c1917,#b45309,#fef08a)' },
];

export const TEXT_MASK_PRESETS: TextMaskPreset[] = [
  {
    id: 'year-2023-out',
    nameEn: '2023 Zoom Out',
    nameUr: '2023 ٹیکسٹ آؤٹ',
    patch: {
      text: '2023',
      subtitle: 'The Year Everything Changed',
      showSubtitle: true,
      subtitleFontFamily: 'montserrat',
      subtitleColor: '#E2E8F0',
      subtitleUppercase: true,
      mode: 'text-out',
      fontFamily: 'anton',
      fontSizePct: 44,
      bgMode: 'solid',
      bgColor: '#05070E',
      showOutline: true,
      outlineColor: '#FFFFFF',
      outlineWidth: 3,
      demoScene: 'mountain-gold',
      duration: 4.5,
    },
  },
  {
    id: 'round-trip-2026',
    nameEn: 'Text → Image → Text',
    nameUr: 'ٹیکسٹ ان اور آؤٹ دونوں',
    patch: {
      text: '2026',
      subtitle: 'Rewind The Story',
      showSubtitle: true,
      subtitleFontFamily: 'orbitron',
      subtitleColor: '#38BDF8',
      subtitleUppercase: true,
      mode: 'out-then-in',
      fontFamily: 'archivo-black',
      fontSizePct: 40,
      bgMode: 'solid',
      bgColor: '#020617',
      showOutline: true,
      outlineColor: '#38BDF8',
      outlineWidth: 3,
      demoScene: 'cyber-city',
      duration: 6.5,
    },
  },
  {
    id: 'image-into-text',
    nameEn: 'Image → Text In',
    nameUr: 'امیج سے ٹیکسٹ کے اندر',
    patch: {
      text: 'FINALE',
      subtitle: 'Chapter Complete',
      showSubtitle: true,
      subtitleFontFamily: 'cinzel',
      subtitleColor: '#FDE047',
      subtitleUppercase: true,
      mode: 'text-in',
      fontFamily: 'cinzel',
      fontSizePct: 32,
      bgMode: 'solid',
      bgColor: '#090D16',
      showOutline: true,
      outlineColor: '#FACC15',
      outlineWidth: 3,
      demoScene: 'ocean-sunset',
      duration: 4.5,
    },
  },
  {
    id: 'clean-white',
    nameEn: 'White Editorial (No Subtitle)',
    nameUr: 'سفید کلین (بغیر سب ٹائٹل)',
    patch: {
      text: 'HISTORY',
      subtitle: '',
      showSubtitle: false,
      mode: 'text-out',
      fontFamily: 'bungee',
      fontSizePct: 30,
      bgMode: 'solid',
      bgColor: '#FFFFFF',
      showOutline: false,
      outlineColor: '#0F172A',
      outlineWidth: 2,
      demoScene: 'forest-dawn',
      duration: 4.5,
    },
  },
  {
    id: 'transparent-master',
    nameEn: 'Transparent Overlay',
    nameUr: 'ٹرانسپیرنٹ (ماسٹر ٹول)',
    patch: {
      text: '2025',
      subtitle: '',
      showSubtitle: false,
      mode: 'out-then-in',
      fontFamily: 'montserrat',
      fontSizePct: 42,
      bgMode: 'transparent',
      showOutline: true,
      outlineColor: '#FFFFFF',
      outlineWidth: 4,
      demoScene: 'liquid-gold',
      duration: 5.5,
    },
  },
];

export function createDefaultTextMaskConfig(aspect: TextMaskAspect = '16:9'): TextMaskConfig {
  return {
    text: '2023',
    subtitle: 'The Year Everything Changed',
    showSubtitle: true,
    subtitleFontFamily: 'montserrat',
    subtitleColor: '#E2E8F0',
    subtitleSizePct: 3.2,
    subtitleLetterSpacing: 6,
    subtitlePosition: 'below',
    subtitleOffsetY: 0,
    subtitleUppercase: true,
    mode: 'text-out',
    aspect,
    fontFamily: 'anton',
    fontSizePct: 44,
    letterSpacing: 6,
    lineHeight: 0.96,
    boldness: 900,
    autoFocusInk: true,
    focusX: 0.5,
    focusY: 0.5,
    maxZoomScale: 34,
    easing: 'cinematic-exp',
    duration: 5,
    holdStartRatio: 0.16,
    holdEndRatio: 0.18,
    bgMode: 'solid',
    bgColor: '#05070E',
    bgColor2: '#1E1B4B',
    showOutline: true,
    outlineColor: '#FFFFFF',
    outlineWidth: 3,
    showShadow: true,
    imageZoomAmount: 0.22,
    imageBrightness: 1.04,
    imageContrast: 1.08,
    cinemaVignette: 0.32,
    speedFlash: false,
    demoScene: 'mountain-gold',
  };
}
