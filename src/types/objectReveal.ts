export type ObjectRevealAspect = '16:9' | '9:16';

export type ObjectRevealId =
  | 'laptop'
  | 'desktop'
  | 'book'
  | 'phone'
  | 'tablet'
  | 'foldable'
  | 'tv'
  | 'envelope'
  | 'newspaper'
  | 'newspaper-tabloid'
  | 'newspaper-vintage'
  | 'newspaper-spread'
  | 'newspaper-financial'
  | 'newspaper-modern'
  | 'clapper'
  | 'billboard'
  | 'polaroid';

export type ObjectRevealCategory = 'all' | 'newspapers' | 'tech' | 'print' | 'cinema';

export type ObjectRevealFinish =
  | 'space-gray'
  | 'silver'
  | 'midnight'
  | 'warm-gold'
  | 'crimson-leather'
  | 'emerald-cloth'
  | 'classic-kraft';

export type ObjectRevealEasing = 'smooth' | 'spring' | 'dramatic' | 'snappy';

export type ObjectRevealCamera = 'static' | 'push-in' | 'orbit-3d' | 'zoom-into-screen';

export type ObjectRevealBgMode =
  | 'transparent'
  | 'dark'
  | 'light'
  | 'gradient'
  | 'chroma'
  | 'solid'
  | 'image';

export type ObjectPaperBgMode = 'preset' | 'color' | 'transparent';

export type ObjectMediaFit = 'cover' | 'contain';

export interface ObjectRevealMeta {
  id: ObjectRevealId;
  category: Exclude<ObjectRevealCategory, 'all'>;
  nameEn: string;
  nameUr: string;
  actionEn: string;
  actionUr: string;
  screenAspect: number;
  supportsSecondaryMedia?: boolean;
  isNewspaper?: boolean;
  /** Approximate base width/height ratio relative to unit, used for Auto-Fill Full Screen & canvas hitbox */
  baseRatioW: number;
  baseRatioH: number;
  defaultFinish: ObjectRevealFinish;
  defaultTitle: string;
  defaultSubtitle: string;
}

export const OBJECT_REVEAL_CATALOG: ObjectRevealMeta[] = [
  {
    id: 'laptop',
    category: 'tech',
    nameEn: 'Laptop Lid Opening',
    nameUr: 'لیپ ٹاپ اوپننگ',
    actionEn: 'Lid hinges open · Video plays on screen',
    actionUr: 'اسکرین کھلتی ہے · اندر ویڈیو چلتی ہے',
    screenAspect: 16 / 10,
    baseRatioW: 1.06,
    baseRatioH: 0.88,
    defaultFinish: 'space-gray',
    defaultTitle: 'STUDIO PRO',
    defaultSubtitle: 'Live Display Reveal',
  },
  {
    id: 'desktop',
    category: 'tech',
    nameEn: 'Desktop Monitor Boot',
    nameUr: 'کمپیوٹر مانیٹر آن',
    actionEn: 'Powers on with studio glow sweep',
    actionUr: 'اسٹینڈ مانیٹر پاور آن ہو کر چلتا ہے',
    screenAspect: 16 / 9,
    baseRatioW: 1.02,
    baseRatioH: 0.84,
    defaultFinish: 'silver',
    defaultTitle: 'WORKSTATION',
    defaultSubtitle: 'System Ready',
  },
  {
    id: 'book',
    category: 'print',
    nameEn: 'Hardcover Book Opening',
    nameUr: 'کتاب کھلنے کا فریم',
    actionEn: '3D cover swings open to live page spread',
    actionUr: 'کتاب کا کور کھلتا ہے · صفحے پر ویڈیو/تصویر',
    screenAspect: 0.78,
    supportsSecondaryMedia: true,
    baseRatioW: 0.94,
    baseRatioH: 0.66,
    defaultFinish: 'crimson-leather',
    defaultTitle: 'CHAPTER ONE',
    defaultSubtitle: 'THE UNTOLD STORY',
  },
  {
    id: 'phone',
    category: 'tech',
    nameEn: 'Smartphone Turn-On',
    nameUr: 'موبائل اسکرین آن',
    actionEn: '3D tilt reveal & OLED screen boot',
    actionUr: 'موبائل گھوم کر آن ہوتا ہے اور ویڈیو چلتی ہے',
    screenAspect: 9 / 19,
    baseRatioW: 0.44,
    baseRatioH: 0.86,
    defaultFinish: 'midnight',
    defaultTitle: 'MOBILE CLIP',
    defaultSubtitle: 'Live Feed',
  },
  // ==================== 6 DISTINCT ANIMATED NEWSPAPERS ====================
  {
    id: 'newspaper',
    category: 'newspapers',
    nameEn: 'Classic Daily Broadsheet',
    nameUr: 'کلاسک اخبار (فرنٹ پیج)',
    actionEn: 'Broadsheet unfolds with 3-column front page',
    actionUr: 'کلاسک اخبار کھلتا ہے · فرنٹ پیج میں ویڈیو/امیج',
    screenAspect: 16 / 10,
    isNewspaper: true,
    baseRatioW: 0.92,
    baseRatioH: 0.76,
    defaultFinish: 'classic-kraft',
    defaultTitle: 'THE DAILY CHRONICLE',
    defaultSubtitle: 'SPECIAL EDITION · BREAKING REPORT',
  },
  {
    id: 'newspaper-tabloid',
    category: 'newspapers',
    nameEn: 'Breaking News Tabloid',
    nameUr: 'بریکنگ نیوز ٹیبلائیڈ',
    actionEn: 'Spin-slam EXTRA! headline & red banner press',
    actionUr: 'گھوم کر کھلنے والا بریکنگ نیوز اخبار',
    screenAspect: 16 / 10,
    isNewspaper: true,
    baseRatioW: 0.86,
    baseRatioH: 0.84,
    defaultFinish: 'crimson-leather',
    defaultTitle: 'BREAKING NEWS',
    defaultSubtitle: 'EXCLUSIVE INVESTIGATION · WORLD REPORT',
  },
  {
    id: 'newspaper-vintage',
    category: 'newspapers',
    nameEn: '1920s Vintage Gazette',
    nameUr: 'قدیم 1920 ونٹیج اخبار',
    actionEn: 'Aged sepia archival paper unfolds smoothly',
    actionUr: 'پرانا تاریخی سیپیا اخبار کھلتا ہے',
    screenAspect: 16 / 10,
    isNewspaper: true,
    baseRatioW: 0.9,
    baseRatioH: 0.8,
    defaultFinish: 'warm-gold',
    defaultTitle: 'THE ARCHIVE GAZETTE',
    defaultSubtitle: 'VOL. XLII · HISTORICAL EDITION · 1924',
  },
  {
    id: 'newspaper-spread',
    category: 'newspapers',
    nameEn: 'Double-Page News Spread',
    nameUr: 'ڈبل صفحہ کھلنے والا اخبار',
    actionEn: '3D fold opens wide into 2 full newspaper pages',
    actionUr: 'دونوں صفحات 3D فولڈ سے کھلتے ہیں',
    screenAspect: 0.95,
    supportsSecondaryMedia: true,
    isNewspaper: true,
    baseRatioW: 1.08,
    baseRatioH: 0.72,
    defaultFinish: 'classic-kraft',
    defaultTitle: 'THE WORLD OBSERVER',
    defaultSubtitle: 'SUNDAY SPECIAL SPREAD · FEATURE STORY',
  },
  {
    id: 'newspaper-financial',
    category: 'newspapers',
    nameEn: 'Financial Business Times',
    nameUr: 'فنانشل بزنس اخبار',
    actionEn: 'Salmon business press with market ticker strip',
    actionUr: 'بزنس اور مارکیٹ ٹکر والا فنانشل اخبار',
    screenAspect: 16 / 9,
    isNewspaper: true,
    baseRatioW: 0.94,
    baseRatioH: 0.76,
    defaultFinish: 'classic-kraft',
    defaultTitle: 'FINANCIAL TIMES REVIEW',
    defaultSubtitle: 'GLOBAL MARKETS · ECONOMY & TECH',
  },
  {
    id: 'newspaper-modern',
    category: 'newspapers',
    nameEn: 'Modern Editorial Press',
    nameUr: 'ماڈرن ایڈیٹوریل میگزین اخبار',
    actionEn: 'Crisp white modern paper with giant video box',
    actionUr: 'صاف سفید ماڈرن اخبار بڑی ویڈیو اسکرین کے ساتھ',
    screenAspect: 16 / 9,
    isNewspaper: true,
    baseRatioW: 0.94,
    baseRatioH: 0.78,
    defaultFinish: 'silver',
    defaultTitle: 'THE MODERN DISPATCH',
    defaultSubtitle: 'FEATURE DOCUMENTARY · FULL COVERAGE',
  },
  // ==================== MORE TECH, PRINT & CINEMA OBJECTS ====================
  {
    id: 'tablet',
    category: 'tech',
    nameEn: 'Tablet Folio Open',
    nameUr: 'ٹیبلٹ کور اوپننگ',
    actionEn: 'Magnetic cover folds open to display',
    actionUr: 'ٹیبلٹ کا کور کھل کر اسکرین دکھاتا ہے',
    screenAspect: 4 / 3,
    baseRatioW: 0.88,
    baseRatioH: 0.64,
    defaultFinish: 'space-gray',
    defaultTitle: 'PRO TABLET',
    defaultSubtitle: 'Presentation View',
  },
  {
    id: 'foldable',
    category: 'tech',
    nameEn: 'Foldable Phone Unfold',
    nameUr: 'فولڈایبل فون ان فولڈ',
    actionEn: 'Dual-screen hinge opens wide flat',
    actionUr: 'فولڈ فون کھل کر بڑی اسکرین بن جاتا ہے',
    screenAspect: 1.08,
    baseRatioW: 0.8,
    baseRatioH: 0.76,
    defaultFinish: 'midnight',
    defaultTitle: 'FOLD ULTRA',
    defaultSubtitle: 'Expanded Display',
  },
  {
    id: 'tv',
    category: 'cinema',
    nameEn: 'Retro / Studio TV On',
    nameUr: 'ٹی وی اسکرین پاور آن',
    actionEn: 'Tube flash turns on into live footage',
    actionUr: 'ٹی وی فلیش کے ساتھ آن ہو کر ویڈیو چلاتا ہے',
    screenAspect: 16 / 10,
    baseRatioW: 0.96,
    baseRatioH: 0.7,
    defaultFinish: 'warm-gold',
    defaultTitle: 'CHANNEL 01',
    defaultSubtitle: 'LIVE BROADCAST',
  },
  {
    id: 'envelope',
    category: 'print',
    nameEn: 'Envelope Photo Reveal',
    nameUr: 'لفافے سے تصویر نکلنا',
    actionEn: 'Flap unseals & media card slides out',
    actionUr: 'لفافہ کھلتا ہے اور تصویر/ویڈیو باہر آتی ہے',
    screenAspect: 16 / 10,
    baseRatioW: 0.86,
    baseRatioH: 0.78,
    defaultFinish: 'classic-kraft',
    defaultTitle: 'CONFIDENTIAL',
    defaultSubtitle: 'Archive Footage',
  },
  {
    id: 'clapper',
    category: 'cinema',
    nameEn: 'Director Monitor Slate',
    nameUr: 'ڈائریکٹر مانیٹر فریم',
    actionEn: 'Clapper snaps & reveals REC video feed',
    actionUr: 'کلیپر اسنیپ ہو کر ریکارڈنگ مانیٹر دکھاتا ہے',
    screenAspect: 16 / 9,
    baseRatioW: 0.98,
    baseRatioH: 0.68,
    defaultFinish: 'midnight',
    defaultTitle: 'SCENE 04 · TAKE 01',
    defaultSubtitle: 'REC 4K 30FPS',
  },
  {
    id: 'billboard',
    category: 'cinema',
    nameEn: 'City LED Billboard On',
    nameUr: 'سٹی ایل ای ڈی بل بورڈ',
    actionEn: 'LED wall lights up with bright display',
    actionUr: 'بڑا ایل ای ڈی بل بورڈ روشن ہو کر چلتا ہے',
    screenAspect: 16 / 9,
    baseRatioW: 1.0,
    baseRatioH: 0.82,
    defaultFinish: 'space-gray',
    defaultTitle: 'DOWNTOWN LED',
    defaultSubtitle: 'FEATURED SCREEN',
  },
  {
    id: 'polaroid',
    category: 'print',
    nameEn: 'Polaroid Print Eject',
    nameUr: 'پولارائیڈ پرنٹ ریویل',
    actionEn: 'Photo slides out & develops live',
    actionUr: 'کیمرے سے تصویر نکل کر آہستہ واضح ہوتی ہے',
    screenAspect: 1,
    baseRatioW: 0.62,
    baseRatioH: 0.76,
    defaultFinish: 'silver',
    defaultTitle: 'MEMORIES · 2026',
    defaultSubtitle: 'Captured Moment',
  },
];

export interface FinishPalette {
  id: ObjectRevealFinish;
  labelEn: string;
  labelUr: string;
  bodyMain: string;
  bodyLight: string;
  bodyDark: string;
  bezel: string;
  accent: string;
}

export const OBJECT_FINISH_PALETTES: Record<ObjectRevealFinish, FinishPalette> = {
  'space-gray': {
    id: 'space-gray',
    labelEn: 'Space Gray',
    labelUr: 'اسپیس گرے',
    bodyMain: '#475569',
    bodyLight: '#94A3B8',
    bodyDark: '#1E293B',
    bezel: '#0F172A',
    accent: '#38BDF8',
  },
  silver: {
    id: 'silver',
    labelEn: 'Brushed Silver',
    labelUr: 'سلور میٹل',
    bodyMain: '#CBD5E1',
    bodyLight: '#F1F5F9',
    bodyDark: '#64748B',
    bezel: '#0F172A',
    accent: '#2563EB',
  },
  midnight: {
    id: 'midnight',
    labelEn: 'Midnight Titanium',
    labelUr: 'مڈنائٹ بلیک',
    bodyMain: '#1E293B',
    bodyLight: '#475569',
    bodyDark: '#090E1A',
    bezel: '#020617',
    accent: '#3B82F6',
  },
  'warm-gold': {
    id: 'warm-gold',
    labelEn: 'Champagne Gold',
    labelUr: 'گولڈن فنش',
    bodyMain: '#B48A5A',
    bodyLight: '#E6CFA8',
    bodyDark: '#6E4F2C',
    bezel: '#1C1917',
    accent: '#F59E0B',
  },
  'crimson-leather': {
    id: 'crimson-leather',
    labelEn: 'Crimson Leather',
    labelUr: 'لال لیدر',
    bodyMain: '#7F1D1D',
    bodyLight: '#B91C1C',
    bodyDark: '#450A0A',
    bezel: '#292524',
    accent: '#FBBF24',
  },
  'emerald-cloth': {
    id: 'emerald-cloth',
    labelEn: 'Emerald Cloth',
    labelUr: 'سبز کلاسک',
    bodyMain: '#065F46',
    bodyLight: '#10B981',
    bodyDark: '#022C22',
    bezel: '#0F172A',
    accent: '#FDE68A',
  },
  'classic-kraft': {
    id: 'classic-kraft',
    labelEn: 'Warm Paper',
    labelUr: 'کرافٹ پیپر',
    bodyMain: '#D6B88D',
    bodyLight: '#F5E9D3',
    bodyDark: '#9A7B52',
    bezel: '#292524',
    accent: '#B45309',
  },
};

export interface ObjectRevealMediaSlot {
  kind: 'demo' | 'image' | 'video';
  name: string;
  url: string | null;
  naturalDuration: number;
}

export interface ObjectRevealConfig {
  aspect: ObjectRevealAspect;
  objectId: ObjectRevealId;
  finish: ObjectRevealFinish;
  accentColor: string;
  duration: number; // total timeline duration in seconds (3..30)
  startDelay: number; // hold closed/off state before opening (0..3s)
  openDuration: number; // opening/boot animation duration (0.6..4s)
  closeAtEnd: boolean;
  closeDuration: number; // 0.5..3s
  easing: ObjectRevealEasing;
  cameraMotion: ObjectRevealCamera;
  /** Auto-fills the object edge-to-edge across the entire 16:9 or 9:16 screen */
  fullScreenFill: boolean;
  objectScale: number; // 0.25..2.2
  offsetX: number; // -0.55..0.55
  offsetY: number; // -0.55..0.55
  /** Newspaper sheet background mode (preset paper, custom color, or transparent sheet) */
  paperBgMode: ObjectPaperBgMode;
  paperBgColor: string;
  // Primary media framing inside the screen/page
  mediaFit: ObjectMediaFit;
  mediaZoom: number; // 0.7..2.2
  mediaPanX: number; // -0.5..0.5
  mediaPanY: number; // -0.5..0.5
  videoTrimStart: number; // seconds
  videoSpeed: number; // 0.5..2
  videoLoop: boolean;
  // Visual realism
  screenGlare: number; // 0..1
  screenGlow: number; // 0..1
  dropShadow: number; // 0..1
  showTextLabel: boolean;
  titleText: string;
  subtitleText: string;
  // Scene Background
  bgMode: ObjectRevealBgMode;
  bgColor: string;
  bgGradientA: string;
  bgGradientB: string;
}

export const DEFAULT_OBJECT_REVEAL_CONFIG: ObjectRevealConfig = {
  aspect: '16:9',
  objectId: 'laptop',
  finish: 'space-gray',
  accentColor: '#3B82F6',
  duration: 8,
  startDelay: 0.45,
  openDuration: 1.9,
  closeAtEnd: false,
  closeDuration: 1.3,
  easing: 'smooth',
  cameraMotion: 'push-in',
  fullScreenFill: false,
  objectScale: 0.96,
  offsetX: 0,
  offsetY: 0.02,
  paperBgMode: 'preset',
  paperBgColor: '#F6F1E6',
  mediaFit: 'cover',
  mediaZoom: 1,
  mediaPanX: 0,
  mediaPanY: 0,
  videoTrimStart: 0,
  videoSpeed: 1,
  videoLoop: true,
  screenGlare: 0.45,
  screenGlow: 0.55,
  dropShadow: 0.75,
  showTextLabel: true,
  titleText: 'STUDIO PRO',
  subtitleText: 'Live Display Reveal',
  bgMode: 'dark',
  bgColor: '#0F172A',
  bgGradientA: '#0F172A',
  bgGradientB: '#1E3A8A',
};

export function getObjectRevealMeta(id: ObjectRevealId): ObjectRevealMeta {
  return OBJECT_REVEAL_CATALOG.find((item) => item.id === id) ?? OBJECT_REVEAL_CATALOG[0];
}

export function isNewspaperObject(id: ObjectRevealId): boolean {
  return id === 'newspaper' || id.startsWith('newspaper-');
}
