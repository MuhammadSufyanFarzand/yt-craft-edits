import rawCatalog from '../data/motionIconsCatalog.json';

export type IconSvgNode = [string, Record<string, string | number>];

export type MotionIconCategory =
  | 'signature'
  | 'social-media'
  | 'warnings'
  | 'question-twist'
  | 'budget-money'
  | 'zoom-search'
  | 'ultra-tech'
  | 'arrows-flow'
  | 'people-reactions'
  | 'business-time'
  | 'science-world';

export type Icon3DAnimation =
  | 'pop-hover'
  | 'spin-3d'
  | 'warning-shake'
  | 'magnify-scan'
  | 'plot-twist'
  | 'bounce-drop'
  | 'pendulum-3d'
  | 'heartbeat-pulse'
  | 'coin-flip-x'
  | 'orbit-wobble'
  | 'slam-impact'
  | 'glitch-jolt'
  | 'ultra-levitate'
  | 'swing-in';

export type Icon3DMaterial =
  | 'glossy'
  | 'gold'
  | 'chrome'
  | 'neon'
  | 'clay'
  | 'hazard'
  | 'glass'
  | 'ultra-gradient';

export type Icon3DPlateShape =
  | 'none'
  | 'rounded-tile'
  | 'circle-coin'
  | 'warning-triangle'
  | 'hexagon'
  | 'octagon-shield'
  | 'diamond';

export type IconAspect = '16:9' | '9:16';

export type IconBgMode =
  | 'transparent'
  | 'dark'
  | 'light'
  | 'chroma'
  | 'gradient'
  | 'solid'
  | 'image';

export type IconExitAnim = 'none' | 'fade' | 'zoom-out' | 'spin-out';

export type IconRenderMode = '3d' | '2d';

export type IconRevealStyle =
  | 'default'
  | 'slide-up'
  | 'slide-left'
  | 'zoom-burst'
  | 'elastic-pop'
  | 'flip-reveal'
  | 'drop-bounce'
  | 'curtain-wipe';

export type MotionIconTemplateId =
  | 'flat-2d'
  | 'studio-3d'
  | 'variety-reveal'
  | 'wave-cascade'
  | 'spotlight-showcase'
  | 'cyber-orbit';

export interface MotionIconTemplatePreset {
  id: MotionIconTemplateId;
  nameEn: string;
  nameUr: string;
  descEn: string;
  descUr: string;
  badge: string;
  accentFrom: string;
  accentTo: string;
}

export const MOTION_ICON_TEMPLATES: MotionIconTemplatePreset[] = [
  {
    id: 'flat-2d',
    nameEn: '2D Flat Clean',
    nameUr: '2D فلیٹ (سب 2D)',
    descEn: 'All icons in crisp modern 2D flat style',
    descUr: 'سب آئیکنز صاف 2D فلیٹ اسٹائل میں',
    badge: '2D',
    accentFrom: '#0EA5E9',
    accentTo: '#2563EB',
  },
  {
    id: 'studio-3d',
    nameEn: '3D Studio Depth',
    nameUr: '3D اسٹوڈیو (سب 3D)',
    descEn: 'All icons in rich 3D extruded glossy depth',
    descUr: 'سب آئیکنز گہرے 3D اسٹوڈیو اسٹائل میں',
    badge: '3D',
    accentFrom: '#6366F1',
    accentTo: '#9333EA',
  },
  {
    id: 'variety-reveal',
    nameEn: 'Different Reveal Styles',
    nameUr: 'مختلف شو اسٹائلز',
    descEn: 'Same icons, each appearing in a unique showcase style',
    descUr: 'وہی آئیکنز مگر ہر ایک کا شو ہونے کا انداز الگ',
    badge: 'MIX',
    accentFrom: '#F59E0B',
    accentTo: '#EC4899',
  },
  {
    id: 'wave-cascade',
    nameEn: '2D Wave Slide',
    nameUr: '2D ویو سلائیڈ',
    descEn: 'Clean 2D icons sliding up in a rhythmic wave',
    descUr: '2D آئیکنز نیچے سے اوپر ویو انداز میں آئیں',
    badge: '2D+',
    accentFrom: '#10B981',
    accentTo: '#06B6D4',
  },
  {
    id: 'spotlight-showcase',
    nameEn: '3D Spotlight Burst',
    nameUr: '3D اسپاٹ لائٹ',
    descEn: 'Bold 3D zoom-burst reveal with sunburst rays',
    descUr: 'زوم برسٹ اور کرنوں کے ساتھ 3D شوکیس',
    badge: 'PRO',
    accentFrom: '#EF4444',
    accentTo: '#F97316',
  },
  {
    id: 'cyber-orbit',
    nameEn: '3D Orbit Showcase',
    nameUr: '3D آربٹ شوکیس',
    descEn: '3D floating icons with orbiting rings & wipe reveal',
    descUr: '3D آربٹ رنگز اور فلوٹنگ وائپ ریویل',
    badge: 'FX',
    accentFrom: '#8B5CF6',
    accentTo: '#06B6D4',
  },
];

export interface MotionIconSpec {
  id: string;
  name: string;
  nameUr?: string;
  category: MotionIconCategory;
  nodes: IconSvgNode[];
  keywords: string;
  recommendedAnim?: Icon3DAnimation;
  recommendedMaterial?: Icon3DMaterial;
  recommendedPlate?: Icon3DPlateShape;
  recommendedColor?: string;
  recommendedColor2?: string;
  recommendedIconColor?: string;
  brandGradientStops?: string[];
  brandChromaticAccent?: [string, string];
  recommendedLabel?: string;
}

/** Individual 3D icon clip placed on the multi-track Motion Icons timeline */
export interface MotionIconTimelineClip {
  id: string;
  trackIndex: number; // 0 = T1, 1 = T2, 2 = T3 ... (stacked top-to-bottom)
  startTime: number; // seconds
  duration: number; // seconds
  x: number; // normalized 0.08..0.92
  y: number; // normalized 0.10..0.90
  iconId: string;
  animation: Icon3DAnimation;
  material: Icon3DMaterial;
  plateShape: Icon3DPlateShape;
  primaryColor: string;
  secondaryColor: string;
  iconColor: string;
  depth3D: number;
  tiltX: number;
  tiltY: number;
  scale: number;
  strokeWidth: number;
  speed: number;
  exitAnim: IconExitAnim;
  showShadow: boolean;
  showRings: boolean;
  showParticles: boolean;
  showSheen: boolean;
  showGlow: boolean;
  fxLightning: boolean;
  fxOrbitRings: boolean;
  fxRays: boolean;
  fxFireEmbers: boolean;
  fxRadar: boolean;
  fxConfetti: boolean;
  fxHud: boolean;
  fxIntensity: number;
  showLabel: boolean;
  labelText: string;
  labelColor: string;
  renderMode?: IconRenderMode;
  revealStyle?: IconRevealStyle;
  visible?: boolean;
}

export interface MotionIconConfig {
  aspect: IconAspect;
  iconId: string;
  animation: Icon3DAnimation;
  material: Icon3DMaterial;
  plateShape: Icon3DPlateShape;
  primaryColor: string;
  secondaryColor: string;
  iconColor: string;
  depth3D: number; // 4..36
  tiltX: number; // -35..35 deg
  tiltY: number; // -35..35 deg
  scale: number; // 0.45..1.55
  strokeWidth: number; // 1.4..3.6
  speed: number; // 0.4..2.4
  duration: number; // total timeline duration in seconds (2..60s)
  exitAnim: IconExitAnim;
  // 3D Visual FX (all individually toggleable, or 1-click None for solo icon)
  showShadow: boolean;
  showRings: boolean;
  showParticles: boolean;
  showSheen: boolean;
  showGlow: boolean;
  fxLightning: boolean;
  fxOrbitRings: boolean;
  fxRays: boolean;
  fxFireEmbers: boolean;
  fxRadar: boolean;
  fxConfetti: boolean;
  fxHud: boolean;
  fxIntensity: number; // 0.3..1.5
  // Optional caption label underneath 3D icon
  showLabel: boolean;
  labelText: string;
  labelColor: string;
  // Background
  bgMode: IconBgMode;
  bgColor: string;
  bgGradientId: string;
  renderMode?: IconRenderMode;
  revealStyle?: IconRevealStyle;
  activeTemplate?: MotionIconTemplateId;
  // Optional multi-track multi-icon timeline clips (when present, renders full multi-icon scene)
  timelineClips?: MotionIconTimelineClip[];
}

export const ICON_CATEGORIES: {
  id: MotionIconCategory;
  nameEn: string;
  nameUr: string;
}[] = [
  { id: 'social-media', nameEn: 'Social Media', nameUr: 'سوشل میڈیا' },
  { id: 'signature', nameEn: 'Signature & Ultra', nameUr: 'خاص و الٹرا' },
  { id: 'warnings', nameEn: 'Warnings & Alerts', nameUr: 'وارننگ و الرٹس' },
  { id: 'question-twist', nameEn: 'Question & Twist', nameUr: 'سوال و ٹویسٹ' },
  { id: 'budget-money', nameEn: 'Budget & Money', nameUr: 'بجٹ و پیسہ' },
  { id: 'zoom-search', nameEn: 'Zoom & Search', nameUr: 'زوم و سرچ' },
  { id: 'ultra-tech', nameEn: 'Tech & Media', nameUr: 'ٹیک و میڈیا' },
  { id: 'arrows-flow', nameEn: 'Arrows & Motion', nameUr: 'ایروز و سمت' },
  { id: 'people-reactions', nameEn: 'People & Reactions', nameUr: 'لوگ و ری ایکشن' },
  { id: 'business-time', nameEn: 'Business & Time', nameUr: 'بزنس و وقت' },
  { id: 'science-world', nameEn: 'World & Objects', nameUr: 'دنیا و سائنس' },
];

export const ICON_3D_ANIMATIONS: {
  id: Icon3DAnimation;
  nameEn: string;
  nameUr: string;
}[] = [
  { id: 'pop-hover', nameEn: '3D Pop & Hover', nameUr: '3D پاپ و ہوور' },
  { id: 'spin-3d', nameEn: '3D Turntable Spin', nameUr: '3D گول گھماؤ' },
  { id: 'warning-shake', nameEn: '3D Warning Shake', nameUr: '3D وارننگ شیک' },
  { id: 'magnify-scan', nameEn: '3D Magnify Zoom', nameUr: '3D میگنیفائی زوم' },
  { id: 'plot-twist', nameEn: '3D Plot Twist', nameUr: '3D پلاٹ ٹویسٹ' },
  { id: 'bounce-drop', nameEn: '3D Bounce Drop', nameUr: '3D باؤنس ڈراپ' },
  { id: 'pendulum-3d', nameEn: '3D Tilt Showcase', nameUr: '3D ٹلٹ شوکیس' },
  { id: 'heartbeat-pulse', nameEn: '3D Pulse Wave', nameUr: '3D پلس ویو' },
  { id: 'coin-flip-x', nameEn: '3D Flip Spin', nameUr: '3D فلپ اسپن' },
  { id: 'orbit-wobble', nameEn: '3D Gyro Wobble', nameUr: '3D وابل موشن' },
  { id: 'slam-impact', nameEn: '3D Slam Impact', nameUr: '3D سلیم امپیکٹ' },
  { id: 'glitch-jolt', nameEn: '3D Glitch Jolt', nameUr: '3D گلچ جھٹکا' },
  { id: 'ultra-levitate', nameEn: '3D Ultra Levitate', nameUr: '3D الٹرا فلوٹ' },
  { id: 'swing-in', nameEn: '3D Door Swing', nameUr: '3D سوئنگ ان' },
];

export const ICON_3D_MATERIALS: {
  id: Icon3DMaterial;
  nameEn: string;
  nameUr: string;
  swatch: string;
}[] = [
  { id: 'glossy', nameEn: '3D Glossy', nameUr: '3D گلوسی', swatch: 'linear-gradient(135deg,#3B82F6,#1D4ED8)' },
  { id: 'gold', nameEn: '3D Gold', nameUr: '3D گولڈ', swatch: 'linear-gradient(135deg,#FDE047,#B45309)' },
  { id: 'chrome', nameEn: '3D Chrome', nameUr: '3D کروم', swatch: 'linear-gradient(135deg,#F8FAFC,#64748B)' },
  { id: 'neon', nameEn: '3D Neon', nameUr: '3D نیون', swatch: 'linear-gradient(135deg,#22D3EE,#A855F7)' },
  { id: 'clay', nameEn: '3D Soft Clay', nameUr: '3D کلے', swatch: 'linear-gradient(135deg,#FB7185,#E11D48)' },
  { id: 'hazard', nameEn: '3D Hazard', nameUr: '3D وارننگ', swatch: 'linear-gradient(135deg,#FACC15,#DC2626)' },
  { id: 'glass', nameEn: '3D Glass', nameUr: '3D گلاس', swatch: 'linear-gradient(135deg,#E0F2FE,#38BDF8)' },
  { id: 'ultra-gradient', nameEn: '3D Ultra', nameUr: '3D الٹرا', swatch: 'linear-gradient(135deg,#F97316,#EC4899)' },
];

export const ICON_3D_PLATES: {
  id: Icon3DPlateShape;
  nameEn: string;
  nameUr: string;
}[] = [
  { id: 'none', nameEn: 'Pure 3D Icon', nameUr: 'صرف 3D آئیکن' },
  { id: 'rounded-tile', nameEn: '3D App Tile', nameUr: '3D ٹائل باکس' },
  { id: 'circle-coin', nameEn: '3D Coin Badge', nameUr: '3D گول سکہ' },
  { id: 'warning-triangle', nameEn: '3D Triangle Sign', nameUr: '3D وارننگ مثلث' },
  { id: 'hexagon', nameEn: '3D Hexagon', nameUr: '3D ہیکساگون' },
  { id: 'octagon-shield', nameEn: '3D Stop Octagon', nameUr: '3D اسٹاپ آکٹاگون' },
  { id: 'diamond', nameEn: '3D Diamond', nameUr: '3D ڈائمنڈ' },
];

export const ICON_BG_GRADIENTS: { id: string; label: string; from: string; to: string }[] = [
  { id: 'midnight-studio', label: 'Midnight Studio', from: '#0F172A', to: '#020617' },
  { id: 'crimson-alert', label: 'Crimson Alert', from: '#450A0A', to: '#09090B' },
  { id: 'royal-cobalt', label: 'Royal Cobalt', from: '#1E3A8A', to: '#0B1120' },
  { id: 'emerald-vault', label: 'Budget Emerald', from: '#064E3B', to: '#022C22' },
  { id: 'ultra-sunset', label: 'Ultra Sunset', from: '#7C2D12', to: '#1E1B4B' },
  { id: 'clean-paper', label: 'Clean Studio', from: '#FFFFFF', to: '#E2E8F0' },
];

export type IconFxPatch = Pick<
  MotionIconConfig,
  | 'showShadow'
  | 'showRings'
  | 'showParticles'
  | 'showGlow'
  | 'fxLightning'
  | 'fxOrbitRings'
  | 'fxRays'
  | 'fxFireEmbers'
  | 'fxRadar'
  | 'fxConfetti'
  | 'fxHud'
>;

export const NO_FX_PATCH: IconFxPatch = {
  showShadow: false,
  showRings: false,
  showParticles: false,
  showGlow: false,
  fxLightning: false,
  fxOrbitRings: false,
  fxRays: false,
  fxFireEmbers: false,
  fxRadar: false,
  fxConfetti: false,
  fxHud: false,
};

export const ICON_FX_PRESETS: {
  id: string;
  nameEn: string;
  nameUr: string;
  patch: IconFxPatch;
}[] = [
  {
    id: 'none',
    nameEn: 'None (Icon Only)',
    nameUr: 'کوئی ایفیکٹ نہیں (صرف آئیکن)',
    patch: NO_FX_PATCH,
  },
  {
    id: 'studio-clean',
    nameEn: 'Glow + Rings',
    nameUr: 'گلو + شاک ویو',
    patch: { ...NO_FX_PATCH, showShadow: true, showRings: true, showParticles: true, showGlow: true },
  },
  {
    id: 'ultra-lightning',
    nameEn: 'Electric Lightning',
    nameUr: 'بجلی کے شعلے',
    patch: { ...NO_FX_PATCH, showShadow: true, showGlow: true, fxLightning: true, showParticles: true },
  },
  {
    id: 'orbit-rings',
    nameEn: '3D Orbit Rings',
    nameUr: '3D آربٹ رنگز',
    patch: { ...NO_FX_PATCH, showShadow: true, showGlow: true, fxOrbitRings: true, showParticles: true },
  },
  {
    id: 'action-rays',
    nameEn: 'Sunburst Rays',
    nameUr: 'ایکشن کرنیں (Rays)',
    patch: { ...NO_FX_PATCH, showShadow: true, showGlow: true, fxRays: true, showRings: true },
  },
  {
    id: 'fire-embers',
    nameEn: 'Fire & Embers',
    nameUr: 'آگ اور چنگاریاں',
    patch: { ...NO_FX_PATCH, showShadow: true, showGlow: true, fxFireEmbers: true },
  },
  {
    id: 'warning-radar',
    nameEn: 'Alert Radar',
    nameUr: 'وارننگ ریڈار',
    patch: { ...NO_FX_PATCH, showShadow: true, showGlow: true, fxRadar: true, showRings: true },
  },
  {
    id: 'cyber-hud',
    nameEn: 'Cyber Tech HUD',
    nameUr: 'سائبر ٹیک HUD',
    patch: { ...NO_FX_PATCH, showShadow: true, showGlow: true, fxHud: true, fxOrbitRings: true },
  },
  {
    id: 'confetti-party',
    nameEn: 'Confetti Burst',
    nameUr: 'کنفیٹی برسٹ',
    patch: { ...NO_FX_PATCH, showShadow: true, fxConfetti: true, showParticles: true, showGlow: true },
  },
];

export function hasAnySurroundingFx(cfg: MotionIconConfig): boolean {
  return Boolean(
    cfg.showShadow ||
      cfg.showRings ||
      cfg.showParticles ||
      cfg.showGlow ||
      cfg.fxLightning ||
      cfg.fxOrbitRings ||
      cfg.fxRays ||
      cfg.fxFireEmbers ||
      cfg.fxRadar ||
      cfg.fxConfetti ||
      cfg.fxHud
  );
}

/**
 * 36 Bespoke Signature 3D Creator Hero Icons (Question Marks, Every Warning Type,
 * Plot Twists, Budgets/Money, Magnifying Zoom, Ultra Icons) placed at the top of the library.
 */
const SIGNATURE_HERO_ICONS: MotionIconSpec[] = [
  {
    id: 'sig-question-bold',
    name: '3D Question Mark',
    nameUr: '3D سوالیہ نشان',
    category: 'signature',
    keywords: 'question mark why mystery help ask کویسچن مارک سوال',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#2563EB',
    recommendedColor2: '#7C3AED',
    recommendedLabel: 'WHY?',
    nodes: [
      ['path', { d: 'M8.5 8.5a3.8 3.8 0 0 1 7.2 1.6c0 2.5-3.7 3.1-3.7 5.4' }],
      ['circle', { cx: 12, cy: 19.2, r: 1.1 }],
    ],
  },
  {
    id: 'sig-question-triple',
    name: 'Triple Question ???',
    nameUr: 'ٹرپل کویسچن ؟؟؟',
    category: 'signature',
    keywords: 'triple question mark confused mystery shock کویسچن سوال',
    recommendedAnim: 'orbit-wobble',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'none',
    recommendedColor: '#F59E0B',
    recommendedColor2: '#EF4444',
    recommendedLabel: 'WAIT WHAT???',
    nodes: [
      ['path', { d: 'M3.5 9.5a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.3' }],
      ['circle', { cx: 5.7, cy: 16.6, r: 0.7 }],
      ['path', { d: 'M9.5 7.5a2.8 2.8 0 0 1 5.3 1.1c0 1.9-2.6 2.3-2.6 4.1' }],
      ['circle', { cx: 12.2, cy: 16.4, r: 0.9 }],
      ['path', { d: 'M16.2 9.5a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.3' }],
      ['circle', { cx: 18.4, cy: 16.6, r: 0.7 }],
    ],
  },
  {
    id: 'sig-question-mystery-box',
    name: 'Mystery Question Box',
    nameUr: 'مسٹری کویسچن باکس',
    category: 'signature',
    keywords: 'mystery box question surprise secret unknown سوال باکس',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'gold',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#F59E0B',
    recommendedColor2: '#D97706',
    recommendedLabel: 'SECRET REVEAL',
    nodes: [
      ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 3 }],
      ['path', { d: 'M9.5 9.2a2.6 2.6 0 0 1 5 1c0 1.7-2.5 2.1-2.5 3.6' }],
      ['circle', { cx: 12, cy: 17.2, r: 0.8 }],
    ],
  },
  {
    id: 'sig-warning-triangle',
    name: 'Classic Warning Alert',
    nameUr: 'کلاسک وارننگ الرٹ',
    category: 'signature',
    keywords: 'warning danger alert caution exclamation hazard وارننگ خطرہ',
    recommendedAnim: 'warning-shake',
    recommendedMaterial: 'hazard',
    recommendedPlate: 'warning-triangle',
    recommendedColor: '#FACC15',
    recommendedColor2: '#DC2626',
    recommendedLabel: 'WARNING!',
    nodes: [
      ['path', { d: 'M12 7v6.5' }],
      ['circle', { cx: 12, cy: 17.5, r: 1.1 }],
    ],
  },
  {
    id: 'sig-warning-stop',
    name: 'Red Danger Stop Alert',
    nameUr: 'ریڈ ڈینجر اسٹاپ وارننگ',
    category: 'signature',
    keywords: 'stop danger red alert warning ban critical وارننگ خطرہ',
    recommendedAnim: 'slam-impact',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'octagon-shield',
    recommendedColor: '#DC2626',
    recommendedColor2: '#991B1B',
    recommendedLabel: 'DANGER STOP',
    nodes: [
      ['path', { d: 'M12 7v6' }],
      ['circle', { cx: 12, cy: 16.8, r: 1 }],
      ['path', { d: 'M7.5 3h9L21 7.5v9L16.5 21h-9L3 16.5v-9Z' }],
    ],
  },
  {
    id: 'sig-warning-nuclear',
    name: 'Nuclear Radiation Warning',
    nameUr: 'نیوکلیئر ریڈی ایشن وارننگ',
    category: 'signature',
    keywords: 'nuclear radiation warning toxic hazard radioactive وارننگ',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'hazard',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#FACC15',
    recommendedColor2: '#EA580C',
    recommendedLabel: 'HAZARD ZONE',
    nodes: [
      ['circle', { cx: 12, cy: 12, r: 2 }],
      ['path', { d: 'M12 10V4a8 8 0 0 1 6.9 4l-5.2 3' }],
      ['path', { d: 'M12 10V4a8 8 0 0 0-6.9 4l5.2 3' }],
      ['path', { d: 'M13.7 13l5.2 3a8 8 0 0 1-13.8 0l5.2-3' }],
    ],
  },
  {
    id: 'sig-warning-voltage',
    name: 'High Voltage Shock Warning',
    nameUr: 'ہائی وولٹیج شاک وارننگ',
    category: 'signature',
    keywords: 'high voltage electric shock zap lightning danger warning وارننگ بجلی',
    recommendedAnim: 'glitch-jolt',
    recommendedMaterial: 'hazard',
    recommendedPlate: 'warning-triangle',
    recommendedColor: '#F59E0B',
    recommendedColor2: '#EF4444',
    recommendedLabel: 'HIGH VOLTAGE',
    nodes: [
      ['polygon', { points: '13 3 6 13.5 11.8 13.5 11 21 18 10.5 12.2 10.5 13 3' }],
    ],
  },
  {
    id: 'sig-warning-siren',
    name: 'Emergency Red Siren',
    nameUr: 'ایمرجنسی سائرن وارننگ',
    category: 'signature',
    keywords: 'siren police alarm emergency alert flashing warning وارننگ سائرن',
    recommendedAnim: 'warning-shake',
    recommendedMaterial: 'neon',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#EF4444',
    recommendedColor2: '#F97316',
    recommendedLabel: 'RED ALERT',
    nodes: [
      ['path', { d: 'M7 18v-6a5 5 0 1 1 10 0v6' }],
      ['path', { d: 'M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2Z' }],
      ['path', { d: 'M21 12h1' }],
      ['path', { d: 'M18.5 4.5 18 5' }],
      ['path', { d: 'M2 12h1' }],
      ['path', { d: 'M12 2v1' }],
      ['path', { d: 'm4.9 4.9.7.7' }],
    ],
  },
  {
    id: 'sig-warning-skull',
    name: 'Toxic Danger Skull',
    nameUr: 'خطرناک سکل وارننگ',
    category: 'signature',
    keywords: 'skull poison death toxic danger warning dead وارننگ',
    recommendedAnim: 'warning-shake',
    recommendedMaterial: 'clay',
    recommendedPlate: 'octagon-shield',
    recommendedColor: '#EF4444',
    recommendedColor2: '#111827',
    recommendedLabel: 'FATAL ERROR',
    nodes: [
      ['path', { d: 'M12 3a8 8 0 0 0-8 8c0 2.5 1.2 4.7 3 6v3a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3c1.8-1.3 3-3.5 3-6a8 8 0 0 0-8-8Z' }],
      ['circle', { cx: 9, cy: 12, r: 1.5 }],
      ['circle', { cx: 15, cy: 12, r: 1.5 }],
      ['path', { d: 'M10 18v3' }],
      ['path', { d: 'M14 18v3' }],
    ],
  },
  {
    id: 'sig-warning-shield',
    name: 'Security Breach Warning',
    nameUr: 'سکیورٹی وارننگ شیلڈ',
    category: 'signature',
    keywords: 'shield security alert breach warning cyber hack وارننگ',
    recommendedAnim: 'heartbeat-pulse',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'hexagon',
    recommendedColor: '#DC2626',
    recommendedColor2: '#F59E0B',
    recommendedLabel: 'BREACH ALERT',
    nodes: [
      ['path', { d: 'M12 2 4 5v6c0 5 3.4 9.5 8 11 4.6-1.5 8-6 8-11V5l-8-3Z' }],
      ['path', { d: 'M12 8v4.5' }],
      ['circle', { cx: 12, cy: 16, r: 0.9 }],
    ],
  },
  {
    id: 'sig-warning-bomb',
    name: 'Ticking Bomb Warning',
    nameUr: 'بم کاؤنٹ ڈاؤن وارننگ',
    category: 'signature',
    keywords: 'bomb explode danger warning countdown timer boom وارننگ بم',
    recommendedAnim: 'heartbeat-pulse',
    recommendedMaterial: 'clay',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#EF4444',
    recommendedColor2: '#F97316',
    recommendedLabel: 'TIME BOMB',
    nodes: [
      ['circle', { cx: 10.5, cy: 14, r: 6.5 }],
      ['path', { d: 'M14.8 9.2 17 7' }],
      ['path', { d: 'M17 7c1-1 2.5-1 3.5 0' }],
      ['path', { d: 'M19 3v2' }],
      ['path', { d: 'M21 5h-2' }],
    ],
  },
  {
    id: 'sig-twist-plot',
    name: 'Plot Twist Arrows',
    nameUr: 'پلاٹ ٹویسٹ ایروز',
    category: 'signature',
    keywords: 'twist plot twist turn reverse surprise flip swap ٹویسٹ موڑ',
    recommendedAnim: 'plot-twist',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#9333EA',
    recommendedColor2: '#EC4899',
    recommendedLabel: 'PLOT TWIST!',
    nodes: [
      ['path', { d: 'M3 17h4l10-10h4' }],
      ['path', { d: 'm18 4 3 3-3 3' }],
      ['path', { d: 'M3 7h4l3 3' }],
      ['path', { d: 'm14 14 3 3h4' }],
      ['path', { d: 'm18 14 3 3-3 3' }],
    ],
  },
  {
    id: 'sig-twist-spiral',
    name: '3D Spiral Twist Vortex',
    nameUr: '3D اسپائرل ٹویسٹ',
    category: 'signature',
    keywords: 'twist spiral vortex hypnosis mind blown turn tornado ٹویسٹ',
    recommendedAnim: 'plot-twist',
    recommendedMaterial: 'neon',
    recommendedPlate: 'none',
    recommendedColor: '#A855F7',
    recommendedColor2: '#06B6D4',
    recommendedLabel: 'BIG TWIST',
    nodes: [
      ['path', { d: 'M12 12c0-1.5 1.5-2.5 3-2 2 .7 2.5 3.3 1.2 5-1.8 2.3-5.4 2.5-7.6.5-2.8-2.6-2.7-7.2.2-9.8 3.5-3.1 9.1-2.8 11.9 1' }],
    ],
  },
  {
    id: 'sig-twist-uturn',
    name: 'Sudden U-Turn Twist',
    nameUr: 'اچانک یو ٹرن ٹویسٹ',
    category: 'signature',
    keywords: 'u-turn reverse twist unexpected change flip direction ٹویسٹ',
    recommendedAnim: 'coin-flip-x',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#EC4899',
    recommendedColor2: '#6366F1',
    recommendedLabel: '180° TWIST',
    nodes: [
      ['path', { d: 'M17 20V9a5 5 0 0 0-10 0v7' }],
      ['path', { d: 'm3 12 4 4 4-4' }],
    ],
  },
  {
    id: 'sig-twist-fork',
    name: 'Split Path Twist',
    nameUr: 'دو راستے ٹویسٹ',
    category: 'signature',
    keywords: 'split fork twist choice branch decision path ٹویسٹ',
    recommendedAnim: 'pendulum-3d',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'hexagon',
    recommendedColor: '#6366F1',
    recommendedColor2: '#06B6D4',
    recommendedLabel: 'THE TWIST',
    nodes: [
      ['path', { d: 'M12 21v-8' }],
      ['path', { d: 'M12 13 5 6' }],
      ['path', { d: 'M12 13 19 6' }],
      ['path', { d: 'M5 10V6h4' }],
      ['path', { d: 'M19 10V6h-4' }],
    ],
  },
  {
    id: 'sig-budget-money-bag',
    name: '3D Budget Money Bag',
    nameUr: '3D بجٹ منی بیگ',
    category: 'signature',
    keywords: 'budget money bag cash wealth dollar finance profit بجٹ پیسہ',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'gold',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#10B981',
    recommendedColor2: '#F59E0B',
    recommendedLabel: 'BUDGET',
    nodes: [
      ['path', { d: 'M9 4h6l-1.5 3.5h-3L9 4Z' }],
      ['path', { d: 'M10.5 7.5C6.5 9 4.5 12.5 5 16.5c.4 2.8 2.8 4.5 7 4.5s6.6-1.7 7-4.5c.5-4-1.5-7.5-5.5-9' }],
      ['path', { d: 'M12 11v7' }],
      ['path', { d: 'M14 12.5c0-.9-.9-1.5-2-1.5s-2 .6-2 1.5.9 1.3 2 1.7 2 .8 2 1.8-.9 1.5-2 1.5-2-.6-2-1.5' }],
    ],
  },
  {
    id: 'sig-budget-dollar-coin',
    name: '3D Spinning Dollar Coin',
    nameUr: '3D گولڈ ڈالر سکہ',
    category: 'signature',
    keywords: 'dollar coin budget money finance gold price cost بجٹ ڈالر',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'gold',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#F59E0B',
    recommendedColor2: '#D97706',
    recommendedLabel: '$1,000,000',
    nodes: [
      ['circle', { cx: 12, cy: 12, r: 9 }],
      ['path', { d: 'M12 6.5v11' }],
      ['path', { d: 'M15 9.2c0-1.2-1.3-2-3-2s-3 .8-3 2c0 1.3 1.2 1.8 3 2.3s3 1 3 2.4c0 1.3-1.3 2.1-3 2.1s-3-.8-3-2' }],
    ],
  },
  {
    id: 'sig-budget-pie',
    name: 'Budget Pie Breakdown',
    nameUr: 'بجٹ پائی چارٹ',
    category: 'signature',
    keywords: 'budget pie chart allocation cost finance expense split بجٹ',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#10B981',
    recommendedColor2: '#059669',
    recommendedLabel: 'TOTAL BUDGET',
    nodes: [
      ['path', { d: 'M21 12A9 9 0 1 1 12 3v9Z' }],
      ['path', { d: 'M15 3.5A8.5 8.5 0 0 1 20.5 9H15Z' }],
    ],
  },
  {
    id: 'sig-budget-cash-stack',
    name: 'Cash Banknote Stack',
    nameUr: 'کیش نوٹ بنڈل',
    category: 'signature',
    keywords: 'cash stack bills budget banknotes salary funding بجٹ کیش',
    recommendedAnim: 'slam-impact',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#16A34A',
    recommendedColor2: '#15803D',
    recommendedLabel: 'CASH FLOW',
    nodes: [
      ['rect', { x: 2.5, y: 6, width: 19, height: 11, rx: 2 }],
      ['circle', { cx: 12, cy: 11.5, r: 2.5 }],
      ['path', { d: 'M6 20h12' }],
      ['path', { d: 'M6 9.5v4' }],
      ['path', { d: 'M18 9.5v4' }],
    ],
  },
  {
    id: 'sig-budget-profit-up',
    name: 'Budget Growth Surge',
    nameUr: 'بجٹ گروتھ گراف',
    category: 'signature',
    keywords: 'budget growth chart profit stock boom up revenue بجٹ منافع',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'neon',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#10B981',
    recommendedColor2: '#06B6D4',
    recommendedLabel: '+240% ROI',
    nodes: [
      ['path', { d: 'M3 19h18' }],
      ['path', { d: 'M4 15l5-5 4 3 7-8' }],
      ['path', { d: 'M15 5h5v5' }],
    ],
  },
  {
    id: 'sig-zoom-magnifying',
    name: '3D Magnifying Zoom',
    nameUr: '3D میگنیفائنگ زوم',
    category: 'signature',
    keywords: 'magnifying glass zoom search inspect detail clue lens میگنیفائنگ زوم',
    recommendedAnim: 'magnify-scan',
    recommendedMaterial: 'glass',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#0EA5E9',
    recommendedColor2: '#2563EB',
    recommendedLabel: 'CLOSER LOOK',
    nodes: [
      ['circle', { cx: 10.5, cy: 10.5, r: 7 }],
      ['path', { d: 'M15.8 15.8 21 21' }],
      ['path', { d: 'M10.5 7.5v6' }],
      ['path', { d: 'M7.5 10.5h6' }],
    ],
  },
  {
    id: 'sig-zoom-lens-scan',
    name: 'Detective Lens Zoom',
    nameUr: 'ڈیٹیکٹو زوم لینس',
    category: 'signature',
    keywords: 'zoom magnify detective scan clue focus investigate میگنیفائنگ زوم',
    recommendedAnim: 'magnify-scan',
    recommendedMaterial: 'chrome',
    recommendedPlate: 'none',
    recommendedColor: '#38BDF8',
    recommendedColor2: '#1D4ED8',
    recommendedLabel: 'INVESTIGATING',
    nodes: [
      ['circle', { cx: 11, cy: 11, r: 7.5 }],
      ['path', { d: 'm16.5 16.5 4.5 4.5' }],
      ['path', { d: 'M8 9.5a3.5 3.5 0 0 1 4.5-2' }],
    ],
  },
  {
    id: 'sig-zoom-crosshair',
    name: 'Target Scope Lock',
    nameUr: 'ٹارگٹ اسکوپ لاک',
    category: 'signature',
    keywords: 'target scope crosshair sniper zoom lock aim focus زوم ٹارگٹ',
    recommendedAnim: 'magnify-scan',
    recommendedMaterial: 'neon',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#EF4444',
    recommendedColor2: '#F97316',
    recommendedLabel: 'TARGET LOCKED',
    nodes: [
      ['circle', { cx: 12, cy: 12, r: 8 }],
      ['circle', { cx: 12, cy: 12, r: 3 }],
      ['path', { d: 'M12 2v4' }],
      ['path', { d: 'M12 18v4' }],
      ['path', { d: 'M2 12h4' }],
      ['path', { d: 'M18 12h4' }],
    ],
  },
  {
    id: 'sig-zoom-eye-focus',
    name: 'Spotlight Eye Focus',
    nameUr: 'اسپاٹ لائٹ آنکھ زوم',
    category: 'signature',
    keywords: 'eye watch zoom focus reveal hidden detail see زوم آنکھ',
    recommendedAnim: 'heartbeat-pulse',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'hexagon',
    recommendedColor: '#2563EB',
    recommendedColor2: '#06B6D4',
    recommendedLabel: 'LOOK CLOSELY',
    nodes: [
      ['path', { d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z' }],
      ['circle', { cx: 12, cy: 12, r: 3 }],
    ],
  },
  {
    id: 'sig-ultra-bolt',
    name: 'Ultra Power Bolt',
    nameUr: 'الٹرا پاور بولٹ',
    category: 'signature',
    keywords: 'ultra bolt lightning power energy fast super speed الٹرا',
    recommendedAnim: 'ultra-levitate',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'hexagon',
    recommendedColor: '#F59E0B',
    recommendedColor2: '#EC4899',
    recommendedLabel: 'ULTRA MODE',
    nodes: [
      ['polygon', { points: '13 2 4 14 11.5 14 10.5 22 20 10 12.5 10 13 2' }],
    ],
  },
  {
    id: 'sig-ultra-crown',
    name: 'Ultra King Crown',
    nameUr: 'الٹرا کنگ کراؤن',
    category: 'signature',
    keywords: 'ultra crown king best #1 top winner vip royal الٹرا تاج',
    recommendedAnim: 'ultra-levitate',
    recommendedMaterial: 'gold',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#F59E0B',
    recommendedColor2: '#EAB308',
    recommendedLabel: '#1 CHAMPION',
    nodes: [
      ['path', { d: 'M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Z' }],
      ['path', { d: 'M4 21h16' }],
    ],
  },
  {
    id: 'sig-ultra-diamond',
    name: 'Ultra Gem Diamond',
    nameUr: 'الٹرا ڈائمنڈ',
    category: 'signature',
    keywords: 'ultra diamond gem luxury premium rare crystal الٹرا ہیرا',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'glass',
    recommendedPlate: 'none',
    recommendedColor: '#06B6D4',
    recommendedColor2: '#6366F1',
    recommendedLabel: 'ULTRA RARE',
    nodes: [
      ['polygon', { points: '6 4 18 4 22 9.5 12 21 2 9.5 6 4' }],
      ['path', { d: 'M2 9.5h20' }],
      ['path', { d: 'M12 21 8.5 9.5 12 4l3.5 5.5L12 21Z' }],
    ],
  },
  {
    id: 'sig-ultra-flame',
    name: 'Ultra Viral Flame',
    nameUr: 'الٹرا وائرل شعلہ',
    category: 'signature',
    keywords: 'ultra fire flame hot trending viral burn heat الٹرا آگ',
    recommendedAnim: 'heartbeat-pulse',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#F97316',
    recommendedColor2: '#DC2626',
    recommendedLabel: 'TRENDING HOT',
    nodes: [
      ['path', { d: 'M12 2c1 4.5 6 6.2 6 11.5a6 6 0 1 1-12 0c0-3 1.7-5.5 3.5-7.3-.2 2 .8 3.3 2 3.3C10.5 7 11 4.5 12 2Z' }],
    ],
  },
  {
    id: 'sig-ultra-rocket',
    name: 'Ultra Launch Rocket',
    nameUr: 'الٹرا راکٹ لانچ',
    category: 'signature',
    keywords: 'ultra rocket launch viral fast growth boost moon الٹرا راکٹ',
    recommendedAnim: 'ultra-levitate',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#2563EB',
    recommendedColor2: '#EC4899',
    recommendedLabel: 'SKYROCKET',
    nodes: [
      ['path', { d: 'M12 2c4.5 2.5 6 7 6 12l-3 2H9l-3-2c0-5 1.5-9.5 6-12Z' }],
      ['circle', { cx: 12, cy: 9.5, r: 2 }],
      ['path', { d: 'M6 14 3 17v3l3-1' }],
      ['path', { d: 'M18 14l3 3v3l-3-1' }],
      ['path', { d: 'M10 19l2 3 2-3' }],
    ],
  },
  {
    id: 'sig-ultra-starburst',
    name: 'Ultra Starburst Spark',
    nameUr: 'الٹرا اسٹار برسٹ',
    category: 'signature',
    keywords: 'ultra star spark burst epic magic power hero الٹرا اسٹار',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'gold',
    recommendedPlate: 'none',
    recommendedColor: '#FACC15',
    recommendedColor2: '#F97316',
    recommendedLabel: 'ULTRA STAR',
    nodes: [
      ['polygon', { points: '12 2 14.9 8.6 22 9.3 16.6 14 18.2 21 12 17.3 5.8 21 7.4 14 2 9.3 9.1 8.6 12 2' }],
    ],
  },
  {
    id: 'sig-ultra-trophy',
    name: 'Ultra Winner Trophy',
    nameUr: 'الٹرا ونر ٹرافی',
    category: 'signature',
    keywords: 'ultra trophy win award champion cup victory الٹرا ٹرافی',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'gold',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#EAB308',
    recommendedColor2: '#B45309',
    recommendedLabel: 'WINNER!',
    nodes: [
      ['path', { d: 'M6 4h12v5a6 6 0 0 1-12 0V4Z' }],
      ['path', { d: 'M6 6H3v2a3 3 0 0 0 3 3' }],
      ['path', { d: 'M18 6h3v2a3 3 0 0 1-3 3' }],
      ['path', { d: 'M12 15v5' }],
      ['path', { d: 'M8 20h8' }],
    ],
  },
  {
    id: 'sig-ultra-megaphone',
    name: 'Breaking News Megaphone',
    nameUr: 'بریکنگ نیوز میگا فون',
    category: 'signature',
    keywords: 'breaking news announcement megaphone shout alert ultra الٹرا خبر',
    recommendedAnim: 'warning-shake',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#EF4444',
    recommendedColor2: '#F59E0B',
    recommendedLabel: 'BREAKING!',
    nodes: [
      ['path', { d: 'm3 11 16-6v14L3 13v-2Z' }],
      ['path', { d: 'M7 14v5a1.5 1.5 0 0 0 3 0v-4' }],
      ['path', { d: 'M21 9v6' }],
    ],
  },
  {
    id: 'sig-ultra-check',
    name: '3D Verified Checkmark',
    nameUr: '3D ویریفائیڈ چیک',
    category: 'signature',
    keywords: 'check verified yes correct approved green tick true صحیح',
    recommendedAnim: 'slam-impact',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#16A34A',
    recommendedColor2: '#10B981',
    recommendedLabel: 'VERIFIED',
    nodes: [
      ['path', { d: 'M5 12.5 9.8 17.3 19 7.2' }],
    ],
  },
  {
    id: 'sig-ultra-cross',
    name: '3D Myth Busted Red X',
    nameUr: '3D ریڈ کراس (غلط)',
    category: 'signature',
    keywords: 'cross x wrong myth busted fake no fail error red غلط',
    recommendedAnim: 'slam-impact',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#DC2626',
    recommendedColor2: '#991B1B',
    recommendedLabel: 'BUSTED!',
    nodes: [
      ['path', { d: 'M6 6 18 18' }],
      ['path', { d: 'M18 6 6 18' }],
    ],
  },
  {
    id: 'sig-ultra-bell',
    name: '3D Subscribe Bell Ring',
    nameUr: '3D سبسکرائب بیل',
    category: 'signature',
    keywords: 'bell subscribe notification youtube ring alert ultra بیل',
    recommendedAnim: 'warning-shake',
    recommendedMaterial: 'gold',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#EF4444',
    recommendedColor2: '#F59E0B',
    recommendedLabel: 'SUBSCRIBE',
    nodes: [
      ['path', { d: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9' }],
      ['path', { d: 'M10.3 21a2 2 0 0 0 3.4 0' }],
    ],
  },
  {
    id: 'sig-ultra-secret-lock',
    name: 'Top Secret Vault Lock',
    nameUr: 'خفیہ لاک آئیکن',
    category: 'signature',
    keywords: 'secret lock vault private classified top secret hidden خفیہ تالا',
    recommendedAnim: 'pendulum-3d',
    recommendedMaterial: 'chrome',
    recommendedPlate: 'hexagon',
    recommendedColor: '#6366F1',
    recommendedColor2: '#3B82F6',
    recommendedLabel: 'TOP SECRET',
    nodes: [
      ['rect', { x: 4, y: 11, width: 16, height: 10, rx: 2.5 }],
      ['path', { d: 'M8 11V7a4 4 0 1 1 8 0v4' }],
      ['circle', { cx: 12, cy: 16, r: 1.2 }],
    ],
  },
];

/**
 * 32 Dedicated 3D Social Media Platform Icons (YouTube, Instagram, TikTok, Facebook, X/Twitter,
 * WhatsApp, Snapchat, LinkedIn, Telegram, Discord, Pinterest, Reddit, Threads, Messenger, Twitch,
 * Spotify, GitHub, Dribbble, Behance, Vimeo, Patreon, WeChat, Signal, Skype, Medium, Tumblr, Quora, etc.)
 */
const SOCIAL_MEDIA_ICONS: MotionIconSpec[] = [
  {
    id: 'social-youtube',
    name: 'YouTube',
    nameUr: 'یوٹیوب',
    category: 'social-media',
    keywords: 'youtube video channel subscribe play social media یوٹیوب سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#FF0000',
    recommendedColor2: '#CC0000',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'YOUTUBE',
    nodes: [
      ['rect', { x: 2.2, y: 5, width: 19.6, height: 14, rx: 4 }],
      ['polygon', { points: '10,8.7 16,12 10,15.3' }],
    ],
  },
  {
    id: 'social-youtube-shorts',
    name: 'YouTube Shorts',
    nameUr: 'یوٹیوب شارٹس',
    category: 'social-media',
    keywords: 'youtube shorts vertical reels video social media یوٹیوب شارٹس سوشل میڈیا',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#FF0000',
    recommendedColor2: '#CC0000',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'SHORTS',
    nodes: [
      ['path', { d: 'M15.8 3.6c1.5-.8 3.2.3 3.2 2v3c0 .9-.5 1.7-1.3 2.1l-1.3.7 1.3.7c.8.4 1.3 1.2 1.3 2.1v3.2c0 1.7-1.7 2.8-3.2 2L7.7 15c-1.5-.8-1.5-2.9 0-3.7l1.2-.6-1.2-.7c-1.5-.8-1.5-2.9 0-3.7Z' }],
      ['polygon', { points: '10.3,9.3 14.8,12 10.3,14.7' }],
    ],
  },
  {
    id: 'social-instagram',
    name: 'Instagram',
    nameUr: 'انسٹاگرام',
    category: 'social-media',
    keywords: 'instagram ig insta reels photo story social media انسٹاگرام سوشل میڈیا',
    recommendedAnim: 'pendulum-3d',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#F58529',
    recommendedColor2: '#8134AF',
    recommendedIconColor: '#FFFFFF',
    brandGradientStops: ['#FEDA75', '#FA7E1E', '#D62976', '#962FBF', '#4F5BD5'],
    recommendedLabel: 'INSTAGRAM',
    nodes: [
      ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 5 }],
      ['circle', { cx: 12, cy: 12, r: 4.1 }],
      ['circle', { cx: 17.4, cy: 6.6, r: 0.9 }],
    ],
  },
  {
    id: 'social-tiktok',
    name: 'TikTok',
    nameUr: 'ٹک ٹاک',
    category: 'social-media',
    keywords: 'tiktok tik tok music viral short video social media ٹک ٹاک سوشل میڈیا',
    recommendedAnim: 'glitch-jolt',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#010101',
    recommendedColor2: '#161823',
    recommendedIconColor: '#FFFFFF',
    brandChromaticAccent: ['#25F4EE', '#FE2C55'],
    recommendedLabel: 'TIKTOK',
    nodes: [
      ['path', { d: 'M14.2 3.2v12a4.2 4.2 0 1 1-3.2-4.1' }],
      ['path', { d: 'M14.2 3.2a5.4 5.4 0 0 0 5.3 5.2' }],
    ],
  },
  {
    id: 'social-facebook',
    name: 'Facebook',
    nameUr: 'فیس بک',
    category: 'social-media',
    keywords: 'facebook fb meta social media page فیس بک سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#1877F2',
    recommendedColor2: '#0C5DC7',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'FACEBOOK',
    nodes: [
      ['path', { d: 'M16.5 4h-2.8A3.7 3.7 0 0 0 10 7.7V21' }],
      ['path', { d: 'M7 12h8.5' }],
    ],
  },
  {
    id: 'social-x-twitter',
    name: 'X (Twitter)',
    nameUr: 'ایکس (ٹویٹر)',
    category: 'social-media',
    keywords: 'x twitter tweet post social media ایکس ٹویٹر سوشل میڈیا',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#000000',
    recommendedColor2: '#171717',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'X / TWITTER',
    nodes: [
      ['path', { d: 'M4.2 4h4.1l11.5 16h-4.1Z' }],
      ['path', { d: 'M19.8 4L4.2 20' }],
    ],
  },
  {
    id: 'social-twitter-bird',
    name: 'Twitter Classic',
    nameUr: 'ٹویٹر برڈ',
    category: 'social-media',
    keywords: 'twitter bird tweet blue social media ٹویٹر سوشل میڈیا',
    recommendedAnim: 'ultra-levitate',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#1DA1F2',
    recommendedColor2: '#0C85D0',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'TWITTER',
    nodes: [
      ['path', { d: 'M21 6.2a7.4 7.4 0 0 1-2.1.6 3.7 3.7 0 0 0 1.6-2 7.4 7.4 0 0 1-2.3.9 3.7 3.7 0 0 0-6.3 3.4A10.5 10.5 0 0 1 4.2 5.2a3.7 3.7 0 0 0 1.1 4.9 3.6 3.6 0 0 1-1.7-.5v.1a3.7 3.7 0 0 0 3 3.6 3.7 3.7 0 0 1-1.7.1 3.7 3.7 0 0 0 3.4 2.6A7.4 7.4 0 0 1 3 17.5a10.5 10.5 0 0 0 5.7 1.7c6.8 0 10.5-5.7 10.5-10.6v-.5A7.5 7.5 0 0 0 21 6.2Z' }],
    ],
  },
  {
    id: 'social-whatsapp',
    name: 'WhatsApp',
    nameUr: 'واٹس ایپ',
    category: 'social-media',
    keywords: 'whatsapp chat message call green social media واٹس ایپ سوشل میڈیا',
    recommendedAnim: 'heartbeat-pulse',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#25D366',
    recommendedColor2: '#128C7E',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'WHATSAPP',
    nodes: [
      ['path', { d: 'M3.8 20.2l1.4-4.6A8.5 8.5 0 1 1 8.4 18.8Z' }],
      ['path', { d: 'M9.3 8.8c.2-.4.5-.5.8-.5h.5c.2 0 .5.1.6.5l.7 1.6c.1.3 0 .6-.2.8l-.6.6c.5.9 1.3 1.7 2.2 2.2l.6-.6c.2-.2.5-.3.8-.2l1.6.7c.4.1.5.4.5.6v.5c0 .3-.1.6-.5.8-.6.4-1.6.4-2.7-.1a8.6 8.6 0 0 1-4.3-4.3c-.5-1.1-.5-2.1-.1-2.7Z' }],
    ],
  },
  {
    id: 'social-snapchat',
    name: 'Snapchat',
    nameUr: 'سنیپ چیٹ',
    category: 'social-media',
    keywords: 'snapchat snap ghost yellow story social media سنیپ چیٹ سوشل میڈیا',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#FFFC00',
    recommendedColor2: '#F2E500',
    recommendedIconColor: '#111827',
    recommendedLabel: 'SNAPCHAT',
    nodes: [
      ['path', { d: 'M12 3.6c-2.9 0-4.7 1.9-4.7 4.7v1.7c-.5.1-1.2.1-1.6.4-.4.3-.3.9.2 1.1.7.3 1.3.4 1.3.9 0 .9-1.2 2.5-3.1 3.1-.4.1-.5.6-.1.9.9.6 2 .7 2.8 1 .3.1.4.7.7 1 .4.4 1.2.2 2.1.2 1 0 1.6.9 2.4.9s1.4-.9 2.4-.9c.9 0 1.7.2 2.1-.2.3-.3.4-.9.7-1 .8-.3 1.9-.4 2.8-1 .4-.3.3-.8-.1-.9-1.9-.6-3.1-2.2-3.1-3.1 0-.5.6-.6 1.3-.9.5-.2.6-.8.2-1.1-.4-.3-1.1-.3-1.6-.4V8.3c0-2.8-1.8-4.7-4.7-4.7Z' }],
    ],
  },
  {
    id: 'social-linkedin',
    name: 'LinkedIn',
    nameUr: 'لنکڈ ان',
    category: 'social-media',
    keywords: 'linkedin job career professional network social media لنکڈ ان سوشل میڈیا',
    recommendedAnim: 'pendulum-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#0A66C2',
    recommendedColor2: '#004182',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'LINKEDIN',
    nodes: [
      ['path', { d: 'M6 10v9' }],
      ['circle', { cx: 6, cy: 6.2, r: 1.1 }],
      ['path', { d: 'M11 19v-9' }],
      ['path', { d: 'M11 13.8a3.6 3.6 0 0 1 7.2 0V19' }],
    ],
  },
  {
    id: 'social-telegram',
    name: 'Telegram',
    nameUr: 'ٹیلی گرام',
    category: 'social-media',
    keywords: 'telegram channel chat plane message social media ٹیلی گرام سوشل میڈیا',
    recommendedAnim: 'ultra-levitate',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#2AABEE',
    recommendedColor2: '#229ED9',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'TELEGRAM',
    nodes: [
      ['path', { d: 'M21 4.2L2.9 11.3c-.8.3-.8 1.4 0 1.7l4.6 1.5 1.8 5.1c.2.7 1.1.9 1.6.4l2.5-2.4 4.5 3.2c.6.4 1.5.1 1.7-.7L21.9 5.5c.2-.9-.1-1.6-.9-1.3Z' }],
      ['path', { d: 'M7.5 14.5L18.4 7.2' }],
    ],
  },
  {
    id: 'social-discord',
    name: 'Discord',
    nameUr: 'ڈسکارڈ',
    category: 'social-media',
    keywords: 'discord gaming server community chat social media ڈسکارڈ سوشل میڈیا',
    recommendedAnim: 'orbit-wobble',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#5865F2',
    recommendedColor2: '#4752C4',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'DISCORD',
    nodes: [
      ['path', { d: 'M18.9 5.8A15.4 15.4 0 0 0 15.2 4.6l-.5 1a14 14 0 0 0-5.4 0l-.5-1a15.4 15.4 0 0 0-3.7 1.2C2.8 9.3 2.2 12.7 2.5 16a15.5 15.5 0 0 0 4.6 2.3l1-1.6a9.8 9.8 0 0 1-1.6-.8l.4-.3a11 11 0 0 0 10.2 0l.4.3a9.8 9.8 0 0 1-1.6.8l1 1.6a15.5 15.5 0 0 0 4.6-2.3c.4-3.8-.6-7.2-2.6-10.2Z' }],
      ['circle', { cx: 9, cy: 12.4, r: 1.2 }],
      ['circle', { cx: 15, cy: 12.4, r: 1.2 }],
    ],
  },
  {
    id: 'social-pinterest',
    name: 'Pinterest',
    nameUr: 'پنٹرسٹ',
    category: 'social-media',
    keywords: 'pinterest pin board ideas design social media پنٹرسٹ سوشل میڈیا',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#E60023',
    recommendedColor2: '#BD081C',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'PINTEREST',
    nodes: [
      ['circle', { cx: 12, cy: 12, r: 9 }],
      ['path', { d: 'M9.6 20.5l1.8-7.5' }],
      ['path', { d: 'M9.2 13.6a3.8 3.8 0 1 1 5.9 1.4c-.9.7-2.2.8-3.1.2' }],
    ],
  },
  {
    id: 'social-reddit',
    name: 'Reddit',
    nameUr: 'ریڈٹ',
    category: 'social-media',
    keywords: 'reddit forum subreddit upvote community social media ریڈٹ سوشل میڈیا',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#FF4500',
    recommendedColor2: '#D93A00',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'REDDIT',
    nodes: [
      ['ellipse', { cx: 12, cy: 14.2, rx: 7.4, ry: 5.3 }],
      ['circle', { cx: 5.4, cy: 11.8, r: 1.4 }],
      ['circle', { cx: 18.6, cy: 11.8, r: 1.4 }],
      ['path', { d: 'M12 8.9l1.3-4.1 3.5.8' }],
      ['circle', { cx: 18.2, cy: 5.8, r: 1.1 }],
      ['circle', { cx: 9.4, cy: 13.6, r: 0.9 }],
      ['circle', { cx: 14.6, cy: 13.6, r: 0.9 }],
      ['path', { d: 'M9.5 16.7a3.8 3.8 0 0 0 5 0' }],
    ],
  },
  {
    id: 'social-threads',
    name: 'Threads',
    nameUr: 'تھریڈز',
    category: 'social-media',
    keywords: 'threads meta instagram text post social media تھریڈز سوشل میڈیا',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#000000',
    recommendedColor2: '#18181B',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'THREADS',
    nodes: [
      ['path', { d: 'M16.4 11.4c0-3.2-1.8-5.1-4.5-5.1-2.1 0-3.7 1.1-4.3 2.7' }],
      ['path', { d: 'M16.4 11.4c0 2.6-1.3 4.3-3.4 4.3-1.7 0-2.9-1-2.9-2.4 0-1.5 1.3-2.5 3.3-2.5 1.2 0 2.3.3 3 .8' }],
      ['path', { d: 'M19.2 14.5A8 8 0 1 1 18.8 7.8' }],
    ],
  },
  {
    id: 'social-messenger',
    name: 'Messenger',
    nameUr: 'میسنجر',
    category: 'social-media',
    keywords: 'messenger facebook meta chat dm social media میسنجر سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#0099FF',
    recommendedColor2: '#FF5280',
    recommendedIconColor: '#FFFFFF',
    brandGradientStops: ['#00B2FF', '#006AFF', '#A033FF', '#FF5280'],
    recommendedLabel: 'MESSENGER',
    nodes: [
      ['path', { d: 'M12 3c-5 0-9 3.7-9 8.3 0 2.6 1.3 5 3.4 6.5V21l3.1-1.7c.8.2 1.6.3 2.5.3 5 0 9-3.7 9-8.3S17 3 12 3Z' }],
      ['polyline', { points: '8.2,13.6 11.2,10.2 13.2,12.2 15.8,9.4' }],
    ],
  },
  {
    id: 'social-twitch',
    name: 'Twitch',
    nameUr: 'ٹویچ',
    category: 'social-media',
    keywords: 'twitch live stream gaming purple social media ٹویچ سوشل میڈیا',
    recommendedAnim: 'glitch-jolt',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#9146FF',
    recommendedColor2: '#772CE8',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'TWITCH LIVE',
    nodes: [
      ['path', { d: 'M4.5 3h16v11l-4 4H13l-3 3v-3H4.5Z' }],
      ['line', { x1: 11, y1: 7.5, x2: 11, y2: 12 }],
      ['line', { x1: 15.5, y1: 7.5, x2: 15.5, y2: 12 }],
    ],
  },
  {
    id: 'social-spotify',
    name: 'Spotify',
    nameUr: 'اسپاٹی فائی',
    category: 'social-media',
    keywords: 'spotify music audio podcast stream social media اسپاٹی فائی سوشل میڈیا',
    recommendedAnim: 'heartbeat-pulse',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#1DB954',
    recommendedColor2: '#169C46',
    recommendedIconColor: '#121212',
    recommendedLabel: 'SPOTIFY',
    nodes: [
      ['path', { d: 'M6.2 9.1a12.2 12.2 0 0 1 11.6 1' }],
      ['path', { d: 'M7.4 12.6a9.6 9.6 0 0 1 9.2.8' }],
      ['path', { d: 'M8.7 16a7 7 0 0 1 6.7.6' }],
    ],
  },
  {
    id: 'social-github',
    name: 'GitHub',
    nameUr: 'گٹ ہب',
    category: 'social-media',
    keywords: 'github code developer git repo social media گٹ ہب سوشل میڈیا',
    recommendedAnim: 'pendulum-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#181717',
    recommendedColor2: '#2B3137',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'GITHUB',
    nodes: [
      ['path', { d: 'M9 19c-4 1.3-4-2-6-2.5' }],
      ['path', { d: 'M15 21v-3.5a3 3 0 0 0-.9-2.4c3-.3 6.1-1.5 6.1-6.6a5.1 5.1 0 0 0-1.4-3.5 4.8 4.8 0 0 0-.1-3.5s-1.1-.4-3.6 1.3a12.4 12.4 0 0 0-6.2 0C6.4 1.1 5.3 1.5 5.3 1.5a4.8 4.8 0 0 0-.1 3.5 5.1 5.1 0 0 0-1.4 3.5c0 5.1 3.1 6.3 6.1 6.6a3 3 0 0 0-.9 2.4V21' }],
    ],
  },
  {
    id: 'social-dribbble',
    name: 'Dribbble',
    nameUr: 'ڈربل',
    category: 'social-media',
    keywords: 'dribbble design portfolio ui ux social media ڈربل سوشل میڈیا',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#EA4C89',
    recommendedColor2: '#C32361',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'DRIBBBLE',
    nodes: [
      ['circle', { cx: 12, cy: 12, r: 9 }],
      ['path', { d: 'M8.5 3.8c3.6 4.7 5.5 9.5 6.5 16.4' }],
      ['path', { d: 'M3.4 10.6c5.8-.1 10.6-1.4 14.8-4.5' }],
      ['path', { d: 'M5.5 18.2c3.5-4.3 8.1-6.3 15.3-5.8' }],
    ],
  },
  {
    id: 'social-behance',
    name: 'Behance',
    nameUr: 'بی ہینس',
    category: 'social-media',
    keywords: 'behance adobe design creative portfolio social media بی ہینس سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#1769FF',
    recommendedColor2: '#0052E0',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'BEHANCE',
    nodes: [
      ['path', { d: 'M3.5 7h4.2a2.2 2.2 0 0 1 0 4.4H3.5V7Z' }],
      ['path', { d: 'M3.5 11.4h4.7a2.5 2.5 0 0 1 0 5H3.5v-5Z' }],
      ['path', { d: 'M14 14h6.5a3.2 3.2 0 1 0-1 2.4' }],
      ['line', { x1: 15, y1: 7.8, x2: 19.5, y2: 7.8 }],
    ],
  },
  {
    id: 'social-vimeo',
    name: 'Vimeo',
    nameUr: 'ویمیو',
    category: 'social-media',
    keywords: 'vimeo video film creator social media ویمیو سوشل میڈیا',
    recommendedAnim: 'ultra-levitate',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#1AB7EA',
    recommendedColor2: '#0097CE',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'VIMEO',
    nodes: [
      ['path', { d: 'M3.5 9.2c1.2-1.2 2.4-2.4 3.6-2.3 1.5.1 1.7 2.4 2.4 5.3.5 2.1.9 3.2 1.6 3.2.7 0 2.2-1.8 3.1-3.4.8-1.5.6-2.4-.5-2.4-.5 0-1 .1-1.3.3.9-2.8 2.6-4.2 4.9-4.1 1.8.1 2.6 1.3 2.4 3.4-.3 3.2-4.8 9.2-8.7 11.1-1.4.7-2.6.4-3.3-1.2-.9-2-1.9-6.6-2.6-8.4-.4-.9-.9-1.1-1.6-1.5Z' }],
    ],
  },
  {
    id: 'social-patreon',
    name: 'Patreon',
    nameUr: 'پیٹریون',
    category: 'social-media',
    keywords: 'patreon creator membership support donate social media پیٹریون سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#FF424D',
    recommendedColor2: '#E02835',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'PATREON',
    nodes: [
      ['rect', { x: 4.5, y: 4.5, width: 3.2, height: 15, rx: 1 }],
      ['circle', { cx: 15, cy: 10, r: 5.2 }],
    ],
  },
  {
    id: 'social-wechat',
    name: 'WeChat',
    nameUr: 'وی چیٹ',
    category: 'social-media',
    keywords: 'wechat weixin chat messaging social media وی چیٹ سوشل میڈیا',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#07C160',
    recommendedColor2: '#05A652',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'WECHAT',
    nodes: [
      ['path', { d: 'M9.5 4.5c-3.9 0-7 2.6-7 5.8 0 1.8 1 3.4 2.5 4.5L4.3 17l2.5-1.2c.8.2 1.8.3 2.7.3' }],
      ['path', { d: 'M15 9.2c-3.3 0-6 2.2-6 5s2.7 5 6 5c.8 0 1.6-.1 2.3-.4l2.2 1.1-.6-2c1.3-.9 2.1-2.2 2.1-3.7 0-2.8-2.7-5-6-5Z' }],
      ['circle', { cx: 13.2, cy: 13.5, r: 0.7 }],
      ['circle', { cx: 16.8, cy: 13.5, r: 0.7 }],
    ],
  },
  {
    id: 'social-signal',
    name: 'Signal',
    nameUr: 'سگنل',
    category: 'social-media',
    keywords: 'signal private encrypted chat messenger social media سگنل سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#3A76F0',
    recommendedColor2: '#2C6BED',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'SIGNAL',
    nodes: [
      ['path', { d: 'M12 4.6a7.4 7.4 0 1 1-6.4 11.1L3.6 20l4.3-1.8A7.4 7.4 0 0 1 12 4.6Z' }],
      ['path', { d: 'M12 2.2v.6' }],
      ['path', { d: 'M19.5 5.5l-.5.4' }],
      ['path', { d: 'M21.8 12h-.6' }],
      ['path', { d: 'M19.5 18.5l-.5-.4' }],
      ['path', { d: 'M4.5 5.5l.5.4' }],
    ],
  },
  {
    id: 'social-skype',
    name: 'Skype',
    nameUr: 'سکائپ',
    category: 'social-media',
    keywords: 'skype video call voice chat social media سکائپ سوشل میڈیا',
    recommendedAnim: 'orbit-wobble',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#00AFF0',
    recommendedColor2: '#0078D7',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'SKYPE',
    nodes: [
      ['path', { d: 'M19.3 14.5a7.2 7.2 0 0 0-9.8-9.8 4.4 4.4 0 0 0-4.8 4.8 7.2 7.2 0 0 0 9.8 9.8 4.4 4.4 0 0 0 4.8-4.8Z' }],
      ['path', { d: 'M14.8 9.6c0-1.1-1.2-1.8-2.8-1.8s-2.8.8-2.8 1.9c0 2.5 5.8 1.5 5.8 4.5 0 1.2-1.3 2-3 2s-3-.8-3-2' }],
    ],
  },
  {
    id: 'social-medium',
    name: 'Medium',
    nameUr: 'میڈیم',
    category: 'social-media',
    keywords: 'medium blog article writing publish social media میڈیم سوشل میڈیا',
    recommendedAnim: 'pendulum-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#000000',
    recommendedColor2: '#1F2937',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'MEDIUM',
    nodes: [
      ['circle', { cx: 6.8, cy: 12, r: 4 }],
      ['ellipse', { cx: 14.6, cy: 12, rx: 2.2, ry: 3.8 }],
      ['ellipse', { cx: 19.6, cy: 12, rx: 1.1, ry: 3.4 }],
    ],
  },
  {
    id: 'social-tumblr',
    name: 'Tumblr',
    nameUr: 'ٹمبلر',
    category: 'social-media',
    keywords: 'tumblr blog microblog posts social media ٹمبلر سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#35465C',
    recommendedColor2: '#001935',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'TUMBLR',
    nodes: [
      ['path', { d: 'M15.2 19.8c-.8.4-1.7.7-2.7.7-2.6 0-4-1.4-4-3.9V10H6.5V7.5c2-.7 3.1-2.3 3.4-4H12v4h3.5V10H12v5.7c0 1.1.6 1.6 1.7 1.6.6 0 1.1-.1 1.5-.3Z' }],
    ],
  },
  {
    id: 'social-quora',
    name: 'Quora',
    nameUr: 'کورا',
    category: 'social-media',
    keywords: 'quora question answer community social media کورا سوشل میڈیا',
    recommendedAnim: 'pop-hover',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#B92B27',
    recommendedColor2: '#961F1C',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'QUORA',
    nodes: [
      ['circle', { cx: 11.4, cy: 11, r: 6.8 }],
      ['path', { d: 'M13 13.5c1.6.4 2.7 1.8 3.6 4.2.5 1.3 1.4 2 2.6 1.5' }],
    ],
  },
  {
    id: 'social-podcast',
    name: 'Apple Podcasts',
    nameUr: 'پوڈکاسٹ',
    category: 'social-media',
    keywords: 'podcast audio radio broadcast show social media پوڈکاسٹ سوشل میڈیا',
    recommendedAnim: 'heartbeat-pulse',
    recommendedMaterial: 'ultra-gradient',
    recommendedPlate: 'rounded-tile',
    recommendedColor: '#D56DFB',
    recommendedColor2: '#872EC4',
    recommendedIconColor: '#FFFFFF',
    brandGradientStops: ['#D56DFB', '#A33CE8', '#7B24B5'],
    recommendedLabel: 'PODCAST',
    nodes: [
      ['circle', { cx: 12, cy: 11.2, r: 1.9 }],
      ['path', { d: 'M8.5 14.5a5 5 0 1 1 7 0' }],
      ['path', { d: 'M5.5 17a8.5 8.5 0 1 1 13 0' }],
      ['path', { d: 'M10.6 14.5h2.8l-.5 6h-1.8Z' }],
    ],
  },
  {
    id: 'social-like-thumbsup',
    name: 'Like / Thumbs Up',
    nameUr: 'لائیک بٹن',
    category: 'social-media',
    keywords: 'like thumbs up youtube facebook engage social media لائیک سوشل میڈیا',
    recommendedAnim: 'bounce-drop',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#1877F2',
    recommendedColor2: '#0C5DC7',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'LIKE!',
    nodes: [
      ['path', { d: 'M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z' }],
      ['path', { d: 'M7 11l3.6-7a2 2 0 0 1 3.4 1.4V9h4.6a2 2 0 0 1 2 2.4l-1.2 6.4A2.5 2.5 0 0 1 17 20H7' }],
    ],
  },
  {
    id: 'social-verified-check',
    name: 'Verified Blue Tick',
    nameUr: 'ویریفائیڈ بلیو ٹک',
    category: 'social-media',
    keywords: 'verified blue tick badge official instagram x youtube social media ویریفائیڈ سوشل میڈیا',
    recommendedAnim: 'spin-3d',
    recommendedMaterial: 'glossy',
    recommendedPlate: 'circle-coin',
    recommendedColor: '#1D9BF0',
    recommendedColor2: '#0095F6',
    recommendedIconColor: '#FFFFFF',
    recommendedLabel: 'VERIFIED',
    nodes: [
      ['path', { d: 'M12 2.8l2.2 1.8 2.8-.2 1.1 2.6 2.5 1.3-.3 2.8 1.7 2.2-1.7 2.2.3 2.8-2.5 1.3-1.1 2.6-2.8-.2L12 21.2l-2.2-1.8-2.8.2-1.1-2.6-2.5-1.3.3-2.8L2 13.3l1.7-2.2-.3-2.8 2.5-1.3L7 4.4l2.8.2Z' }],
      ['polyline', { points: '8.8,12.2 11,14.4 15.6,9.8' }],
    ],
  },
];

interface RawCatalogEntry {
  id: string;
  t: string;
  c: MotionIconCategory;
  n: IconSvgNode[];
}

const CATEGORY_DEFAULTS: Record<
  MotionIconCategory,
  {
    anim: Icon3DAnimation;
    mat: Icon3DMaterial;
    plate: Icon3DPlateShape;
    color: string;
    color2: string;
  }
> = {
  'social-media': { anim: 'pop-hover', mat: 'glossy', plate: 'rounded-tile', color: '#2563EB', color2: '#1D4ED8' },
  signature: { anim: 'pop-hover', mat: 'glossy', plate: 'rounded-tile', color: '#2563EB', color2: '#7C3AED' },
  warnings: { anim: 'warning-shake', mat: 'hazard', plate: 'warning-triangle', color: '#FACC15', color2: '#DC2626' },
  'question-twist': { anim: 'plot-twist', mat: 'ultra-gradient', plate: 'circle-coin', color: '#8B5CF6', color2: '#EC4899' },
  'budget-money': { anim: 'spin-3d', mat: 'gold', plate: 'circle-coin', color: '#10B981', color2: '#F59E0B' },
  'zoom-search': { anim: 'magnify-scan', mat: 'glass', plate: 'circle-coin', color: '#0EA5E9', color2: '#2563EB' },
  'ultra-tech': { anim: 'ultra-levitate', mat: 'neon', plate: 'hexagon', color: '#6366F1', color2: '#06B6D4' },
  'arrows-flow': { anim: 'pendulum-3d', mat: 'glossy', plate: 'rounded-tile', color: '#2563EB', color2: '#0EA5E9' },
  'people-reactions': { anim: 'bounce-drop', mat: 'clay', plate: 'circle-coin', color: '#F43F5E', color2: '#F97316' },
  'business-time': { anim: 'pop-hover', mat: 'chrome', plate: 'rounded-tile', color: '#334155', color2: '#2563EB' },
  'science-world': { anim: 'orbit-wobble', mat: 'glossy', plate: 'hexagon', color: '#0D9488', color2: '#3B82F6' },
};

const CATALOG_ICONS: MotionIconSpec[] = (rawCatalog as RawCatalogEntry[]).map((entry) => {
  const def = CATEGORY_DEFAULTS[entry.c] ?? CATEGORY_DEFAULTS['science-world'];
  return {
    id: entry.id,
    name: entry.t,
    category: entry.c,
    nodes: entry.n,
    keywords: `${entry.id.replace(/-/g, ' ')} ${entry.t.toLowerCase()} ${entry.c.replace(/-/g, ' ')}`,
    recommendedAnim: def.anim,
    recommendedMaterial: def.mat,
    recommendedPlate: def.plate,
    recommendedColor: def.color,
    recommendedColor2: def.color2,
  };
});

/** Complete 1,705-icon library: 32 Social Media + 36 Signature 3D Hero Icons + 1,637 Vector Icons */
export const ALL_MOTION_ICONS: MotionIconSpec[] = [
  ...SOCIAL_MEDIA_ICONS,
  ...SIGNATURE_HERO_ICONS,
  ...CATALOG_ICONS,
];

const ICON_MAP = new Map<string, MotionIconSpec>();
for (const ic of ALL_MOTION_ICONS) {
  ICON_MAP.set(ic.id, ic);
}

export function getMotionIconById(id: string): MotionIconSpec {
  return ICON_MAP.get(id) ?? ALL_MOTION_ICONS[0];
}

export function isBrightHexColor(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return false;
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.62;
}

export function getIconBrandCssBackground(
  ic: MotionIconSpec,
  overridePrimary?: string,
  overrideSecondary?: string
): string {
  const p = overridePrimary ?? ic.recommendedColor ?? '#2563EB';
  const p2 = overrideSecondary ?? ic.recommendedColor2 ?? p;
  if (
    ic.brandGradientStops &&
    ic.brandGradientStops.length >= 2 &&
    (!overridePrimary || overridePrimary.toLowerCase() === (ic.recommendedColor ?? '').toLowerCase())
  ) {
    return `linear-gradient(45deg, ${ic.brandGradientStops.join(', ')})`;
  }
  return `linear-gradient(135deg, ${p}, ${p2})`;
}

const VARIETY_SHOWCASE_CYCLE: {
  renderMode: IconRenderMode;
  revealStyle: IconRevealStyle;
  animation: Icon3DAnimation;
  depth3D: number;
  tiltX: number;
  tiltY: number;
}[] = [
  { renderMode: '3d', revealStyle: 'slide-up', animation: 'pop-hover', depth3D: 22, tiltX: 10, tiltY: -14 },
  { renderMode: '3d', revealStyle: 'drop-bounce', animation: 'bounce-drop', depth3D: 24, tiltX: 14, tiltY: 16 },
  { renderMode: '3d', revealStyle: 'zoom-burst', animation: 'slam-impact', depth3D: 26, tiltX: -8, tiltY: -18 },
  { renderMode: '3d', revealStyle: 'flip-reveal', animation: 'pendulum-3d', depth3D: 22, tiltX: 12, tiltY: 14 },
  { renderMode: '3d', revealStyle: 'slide-left', animation: 'swing-in', depth3D: 24, tiltX: 8, tiltY: -16 },
  { renderMode: '3d', revealStyle: 'curtain-wipe', animation: 'ultra-levitate', depth3D: 22, tiltX: 10, tiltY: 12 },
];

/**
 * Applies a chosen global template to an icon clip while preserving its icon,
 * original brand colors, position, track, and visibility.
 */
export function applyTemplateToClip(
  clip: MotionIconTimelineClip,
  templateId: MotionIconTemplateId,
  clipIndex: number
): MotionIconTimelineClip {
  const ic = getMotionIconById(clip.iconId);
  const basePlate = ic.recommendedPlate ?? clip.plateShape ?? 'rounded-tile';
  const baseMat = ic.recommendedMaterial ?? clip.material ?? 'glossy';

  if (templateId === 'flat-2d') {
    return {
      ...clip,
      renderMode: '2d',
      revealStyle: 'elastic-pop',
      animation: 'pop-hover',
      material: baseMat,
      plateShape: basePlate,
      depth3D: 0,
      tiltX: 0,
      tiltY: 0,
      showShadow: true,
      showRings: false,
      showParticles: false,
      showSheen: false,
      showGlow: false,
      fxLightning: false,
      fxOrbitRings: false,
      fxRays: false,
      fxFireEmbers: false,
      fxRadar: false,
      fxConfetti: false,
      fxHud: false,
    };
  }

  if (templateId === 'wave-cascade') {
    return {
      ...clip,
      renderMode: '2d',
      revealStyle: 'slide-up',
      animation: 'ultra-levitate',
      material: baseMat,
      plateShape: basePlate,
      depth3D: 0,
      tiltX: 0,
      tiltY: 0,
      showShadow: true,
      showRings: true,
      showParticles: false,
      showSheen: false,
      showGlow: false,
      fxLightning: false,
      fxOrbitRings: false,
      fxRays: false,
      fxFireEmbers: false,
      fxRadar: false,
      fxConfetti: false,
      fxHud: false,
    };
  }

  if (templateId === 'variety-reveal') {
    const style = VARIETY_SHOWCASE_CYCLE[clipIndex % VARIETY_SHOWCASE_CYCLE.length];
    return {
      ...clip,
      renderMode: style.renderMode,
      revealStyle: style.revealStyle,
      animation: style.animation,
      material: baseMat,
      plateShape: basePlate,
      depth3D: style.depth3D,
      tiltX: style.tiltX,
      tiltY: style.tiltY,
      showShadow: true,
      showRings: clipIndex % 2 === 0,
      showParticles: clipIndex % 2 === 1,
      showSheen: true,
      showGlow: true,
      fxLightning: false,
      fxOrbitRings: clipIndex % 3 === 2,
      fxRays: clipIndex % 3 === 1,
      fxFireEmbers: false,
      fxRadar: false,
      fxConfetti: false,
      fxHud: false,
    };
  }

  if (templateId === 'spotlight-showcase') {
    return {
      ...clip,
      renderMode: '3d',
      revealStyle: 'zoom-burst',
      animation: clipIndex % 2 === 0 ? 'slam-impact' : 'pop-hover',
      material: baseMat,
      plateShape: basePlate,
      depth3D: 28,
      tiltX: 14,
      tiltY: clipIndex % 2 === 0 ? -18 : 18,
      showShadow: true,
      showRings: true,
      showParticles: true,
      showSheen: true,
      showGlow: true,
      fxLightning: false,
      fxOrbitRings: false,
      fxRays: true,
      fxFireEmbers: false,
      fxRadar: false,
      fxConfetti: false,
      fxHud: false,
    };
  }

  if (templateId === 'cyber-orbit') {
    const anims: Icon3DAnimation[] = ['ultra-levitate', 'pendulum-3d', 'orbit-wobble'];
    return {
      ...clip,
      renderMode: '3d',
      revealStyle: 'curtain-wipe',
      animation: anims[clipIndex % anims.length],
      material: baseMat,
      plateShape: basePlate,
      depth3D: 22,
      tiltX: 10,
      tiltY: clipIndex % 2 === 0 ? -14 : 14,
      showShadow: true,
      showRings: false,
      showParticles: true,
      showSheen: true,
      showGlow: true,
      fxLightning: false,
      fxOrbitRings: true,
      fxRays: false,
      fxFireEmbers: false,
      fxRadar: false,
      fxConfetti: false,
      fxHud: false,
    };
  }

  // 'studio-3d' default
  return {
    ...clip,
    renderMode: '3d',
    revealStyle: 'default',
    animation: ic.recommendedAnim ?? 'pop-hover',
    material: baseMat,
    plateShape: basePlate,
    depth3D: 24,
    tiltX: 12,
    tiltY: -16,
    showShadow: true,
    showRings: true,
    showParticles: true,
    showSheen: true,
    showGlow: true,
    fxLightning: false,
    fxOrbitRings: false,
    fxRays: false,
    fxFireEmbers: false,
    fxRadar: false,
    fxConfetti: false,
    fxHud: false,
  };
}

export function createTimelineClipFromSpec(
  ic: MotionIconSpec,
  opts: {
    id?: string;
    trackIndex?: number;
    startTime?: number;
    duration?: number;
    x?: number;
    y?: number;
    scale?: number;
    template?: Partial<MotionIconConfig>;
    activeTemplate?: MotionIconTemplateId;
    clipIndex?: number;
  } = {}
): MotionIconTimelineClip {
  const base = opts.template;
  const rawClip: MotionIconTimelineClip = {
    id: opts.id ?? `ic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    trackIndex: opts.trackIndex ?? 0,
    startTime: Number(Math.max(0, opts.startTime ?? 0).toFixed(2)),
    duration: Number(Math.max(0.5, opts.duration ?? 4).toFixed(2)),
    x: Number(Math.max(0.08, Math.min(0.92, opts.x ?? 0.5)).toFixed(3)),
    y: Number(Math.max(0.1, Math.min(0.9, opts.y ?? 0.5)).toFixed(3)),
    iconId: ic.id,
    animation: ic.recommendedAnim ?? base?.animation ?? 'pop-hover',
    material: ic.recommendedMaterial ?? base?.material ?? 'glossy',
    plateShape: ic.recommendedPlate ?? base?.plateShape ?? 'rounded-tile',
    primaryColor: ic.recommendedColor ?? base?.primaryColor ?? '#2563EB',
    secondaryColor: ic.recommendedColor2 ?? base?.secondaryColor ?? '#1D4ED8',
    iconColor: ic.recommendedIconColor ?? base?.iconColor ?? '#FFFFFF',
    depth3D: base?.depth3D ?? 22,
    tiltX: base?.tiltX ?? 12,
    tiltY: base?.tiltY ?? -16,
    scale: opts.scale ?? base?.scale ?? 1.0,
    strokeWidth: base?.strokeWidth ?? 2.3,
    speed: base?.speed ?? 1.0,
    exitAnim: base?.exitAnim ?? 'fade',
    showShadow: base?.showShadow ?? true,
    showRings: base?.showRings ?? true,
    showParticles: base?.showParticles ?? true,
    showSheen: base?.showSheen ?? true,
    showGlow: base?.showGlow ?? true,
    fxLightning: base?.fxLightning ?? false,
    fxOrbitRings: base?.fxOrbitRings ?? false,
    fxRays: base?.fxRays ?? false,
    fxFireEmbers: base?.fxFireEmbers ?? false,
    fxRadar: base?.fxRadar ?? false,
    fxConfetti: base?.fxConfetti ?? false,
    fxHud: base?.fxHud ?? false,
    fxIntensity: base?.fxIntensity ?? 1.0,
    showLabel: base?.showLabel ?? false,
    labelText: ic.recommendedLabel ?? ic.name.toUpperCase(),
    labelColor: base?.labelColor ?? '#FFFFFF',
    renderMode: base?.renderMode ?? '3d',
    revealStyle: base?.revealStyle ?? 'default',
    visible: true,
  };
  if (opts.activeTemplate) {
    return applyTemplateToClip(rawClip, opts.activeTemplate, opts.clipIndex ?? 0);
  }
  return rawClip;
}

export function createDefaultMotionIconConfig(aspect: IconAspect = '16:9'): MotionIconConfig {
  const first = getMotionIconById('social-youtube');
  return {
    aspect,
    iconId: first.id,
    animation: first.recommendedAnim ?? 'pop-hover',
    material: first.recommendedMaterial ?? 'glossy',
    plateShape: first.recommendedPlate ?? 'rounded-tile',
    primaryColor: first.recommendedColor ?? '#FF0000',
    secondaryColor: first.recommendedColor2 ?? '#CC0000',
    iconColor: first.recommendedIconColor ?? '#FFFFFF',
    depth3D: 22,
    tiltX: 12,
    tiltY: -16,
    scale: 1.0,
    strokeWidth: 2.3,
    speed: 1.0,
    duration: 4.0,
    exitAnim: 'fade',
    showShadow: true,
    showRings: true,
    showParticles: true,
    showSheen: true,
    showGlow: true,
    fxLightning: false,
    fxOrbitRings: false,
    fxRays: false,
    fxFireEmbers: false,
    fxRadar: false,
    fxConfetti: false,
    fxHud: false,
    fxIntensity: 1.0,
    showLabel: false,
    labelText: first.recommendedLabel ?? 'YOUTUBE',
    labelColor: '#FFFFFF',
    renderMode: '3d',
    revealStyle: 'default',
    activeTemplate: 'studio-3d',
    bgMode: 'transparent',
    bgColor: '#0F172A',
    bgGradientId: 'midnight-studio',
  };
}

export function createStudioMotionIconConfig(aspect: IconAspect = '16:9'): MotionIconConfig {
  const base = createDefaultMotionIconConfig(aspect);
  const first = getMotionIconById(base.iconId);
  const firstClip = createTimelineClipFromSpec(first, {
    id: 'clip-initial-1',
    trackIndex: 0,
    startTime: 0,
    duration: base.duration,
    x: 0.5,
    y: 0.5,
    scale: 1.0,
    template: base,
  });
  return {
    ...base,
    timelineClips: [firstClip],
  };
}
