import { buildDefaultDecorForLayout } from '../lib/minimalDecorBuilder';

export type MinimalAspect = '9:16' | '16:9' | '1:1';

export type MinimalTemplateCategory =
  | 'branding'
  | 'mindset'
  | 'creator'
  | 'luxury'
  | 'agency';

export type MinimalTemplateTone = 'light' | 'dark' | 'accent';

export type MinimalDurationBucket = '30-45s' | '55-60s';

export type MinimalSceneTransition =
  | 'whip-left'
  | 'whip-up'
  | 'zoom-punch'
  | 'crossfade'
  | 'flash-black'
  | 'slide-right'
  | 'hard-cut';

export type MinimalTemplateId =
  // Branding & Editorial (Ref Video 1)
  | 'orbital-product'
  | 'overhead-caption'
  | 'graph-specimen'
  | 'noir-crimson-punch'
  | 'bounding-box-finale'
  // Mindset & Motion FX (Ref Video 2)
  | 'magnifying-lens'
  | 'radar-mindset'
  | 'spotlight-fall'
  | 'mosaic-3x3-grid'
  | 'polarity-flip'
  // Creator & Bio Stats (Ref Video 3)
  | 'color-card-portrait'
  | 'profile-metrics'
  | 'monumental-stat'
  | 'networth-counter'
  | 'orbiting-discography'
  | 'frost-icon-title'
  // Luxury & Editorial Collage (Ref Video 4)
  | 'diagonal-luxury'
  | 'botanical-sculpture'
  | 'ripped-paper-reveal'
  | 'brutal-truth-topdown'
  | 'surveillance-triad'
  | 'dual-opposing-cameras'
  | 'barcode-floral-macro'
  // Agency & Story Hooks (Ref Video 5 + Milestone)
  | 'client-brief-dialogue'
  | 'black-magnifier-concept'
  | 'eyeball-pointer'
  | 'dotted-halo-idea'
  | 'compass-cursor-box'
  | 'viewfinder-silhouette'
  | 'milestone-timeline-bar'
  // 9 Reference Videos Exact-Match Scene Layouts (27 new layouts)
  | 'editorial-phone-collage'
  | 'kinetic-color-pop'
  | 'dark-asset-grid'
  | 'cream-grid-spotlight'
  | 'dark-masks-indifference'
  | 'clock-ring-countdown'
  | 'brain-word-split'
  | 'system-callout-panel'
  | 'forex-film-light'
  | 'forex-film-noir'
  | 'candlestick-editorial'
  | 'kinetic-glow-word'
  | 'kinetic-floating-props'
  | 'kinetic-underline-card'
  | 'cobalt-editorial-poster'
  | 'cobalt-dandelion-poster'
  | 'cobalt-hourglass-poster'
  | 'fintech-orbital-ring'
  | 'fintech-no-cards'
  | 'fintech-bento-card'
  | 'fintech-four-phones'
  | 'fintech-coral-wipe'
  | 'bento-os-dashboard'
  | 'peach-cafe-ribbon'
  | 'peach-counter-calendar'
  | 'peach-winding-road'
  | 'peach-gold-frame';

export type MinimalGridStyle =
  | 'none'
  | 'square-grid'
  | 'plus-dot-grid'
  | 'dashed-grid'
  | 'sun-rays'
  | 'window-shadow';

export type MinimalFontKey =
  | 'jakarta'
  | 'playfair'
  | 'cormorant'
  | 'script'
  | 'montserrat'
  | 'mono'
  | 'oswald'
  | 'urdu';

export type MinimalTextAnim =
  | 'blur-pop'
  | 'slide-up'
  | 'typewriter'
  | 'fade'
  | 'scale-snap'
  | 'count-up';

export type MinimalVisualAnim =
  | 'scale-pop'
  | 'float'
  | 'slide-in'
  | 'spin-slow'
  | 'reveal-mask'
  | 'pendulum';

export type MinimalBuiltInPropId =
  | 'coffee-cup'
  | 'latte-overhead'
  | 'coffee-bean'
  | 'brain-mono'
  | 'brain-color'
  | 'falling-figure'
  | 'creator-portrait'
  | 'monochrome-portrait'
  | 'gold-trophy'
  | 'dollar-bill'
  | 'luxury-watch'
  | 'classical-bust'
  | 'bank-facade'
  | 'overhead-person'
  | 'eye-closeup'
  | 'vintage-camera'
  | 'white-daisy'
  | 'eyeball-rod'
  | 'lightbulb'
  | 'brass-compass'
  | 'suit-silhouette'
  | 'dark-hand-icon'
  | 'album-art-1'
  | 'album-art-2'
  | 'album-art-3'
  | 'album-art-4'
  | 'album-art-5'
  | 'album-art-6'
  | 'reel-tile-1'
  | 'reel-tile-2'
  | 'reel-tile-3'
  | 'reel-tile-4'
  // 24 New Reference Pack Studio Props
  | 'padlock-silver'
  | 'boxing-gloves'
  | 'theater-mask'
  | 'wall-clock'
  | 'shopping-basket'
  | 'chain-link'
  | 'cash-rolls'
  | 'casino-dice'
  | 'hourglass-hand'
  | 'rubiks-cube'
  | 'upward-badge'
  | 'coin-hands'
  | 'chart-laptop'
  | 'candlestick-pair'
  | 'dollar-trader'
  | 'soup-bowl'
  | 'flame-icon'
  | 'blue-butterfly'
  | 'dandelion-puff'
  | 'glass-hourglass'
  | 'mini-cafe'
  | 'city-skyline'
  | 'village-hill'
  | 'gold-frame-photo';

export type MinimalMaskShape = 'none' | 'rounded' | 'circle' | 'square';

export interface MinimalTextElement {
  id: string;
  label: string;
  text: string;
  font: MinimalFontKey;
  italic: boolean;
  bold: boolean;
  uppercase: boolean;
  fontSize: number;
  color: string;
  x: number;
  y: number;
  align: 'left' | 'center' | 'right';
  maxWidth: number;
  opacity: number;
  glowColor?: string;
  glowBlur?: number;
  shadowBlur?: number;
  appearAt: number;
  animDuration: number;
  animation: MinimalTextAnim;
  visible: boolean;
  role?: 'default' | 'lens-target' | 'polarity-a' | 'polarity-b' | 'box-content' | 'counter' | 'frost';
}

export interface MinimalVisualElement {
  id: string;
  label: string;
  builtInProp: MinimalBuiltInPropId;
  customImageUrl?: string;
  customImageName?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  grayscale: boolean;
  shadowStrength: number;
  maskShape: MinimalMaskShape;
  cornerRadius: number;
  appearAt: number;
  animDuration: number;
  animation: MinimalVisualAnim;
  visible: boolean;
  role?: 'hero' | 'secondary' | 'orbit' | 'tile' | 'tear-inside' | 'floating' | 'extra';
  slotIndex?: number;
}

export type MinimalDecorShapeType =
  | 'dot'
  | 'ring'
  | 'dashed-ring'
  | 'line'
  | 'arc'
  | 'plus-cross'
  | 'diamond-star'
  | 'pill-card'
  | 'barcode'
  | 'petal-cluster'
  | 'daisy-flower'
  | 'map-pin'
  | 'bracket-corner'
  | 'ribbon-wave'
  | 'spotlight-cone'
  | 'badge-circle'
  | 'phone-mockup'
  | 'glow-orb'
  | 'watermark-symbol'
  | 'bento-widget';

export type MinimalDecorAnim = 'none' | 'pop' | 'pulse' | 'float' | 'spin' | 'orbit';

export interface MinimalDecorElement {
  id: string;
  label: string;
  shape: MinimalDecorShapeType;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  color: string;
  color2?: string;
  strokeWidth: number;
  opacity: number;
  blur: number;
  dashed: boolean;
  cornerRadius: number;
  labelText?: string;
  subText?: string;
  layer: 'back' | 'front';
  animation: MinimalDecorAnim;
  orbitRadius?: number;
  orbitSpeed?: number;
  orbitAngle?: number;
  appearAt: number;
  visible: boolean;
  customImageUrl?: string;
  customImageName?: string;
  widgetKind?: 'calendar' | 'battery' | 'clock' | 'ev' | 'flight' | 'call' | 'gps' | 'desktop-cal';
}

export const MINIMAL_DECOR_SHAPE_OPTIONS: Array<{
  id: MinimalDecorShapeType;
  label: string;
  labelUr: string;
}> = [
  { id: 'dot', label: 'Single Dot', labelUr: 'سنگل ڈاٹ' },
  { id: 'ring', label: 'Circle Ring', labelUr: 'گول رنگ' },
  { id: 'dashed-ring', label: 'Dashed / Dotted Ring', labelUr: 'ڈیشڈ رنگ' },
  { id: 'line', label: 'Line / Underline', labelUr: 'لائن / انڈرلائن' },
  { id: 'arc', label: 'Curved Arc', labelUr: 'مڑی ہوئی آرک' },
  { id: 'plus-cross', label: 'Plus Cross (+)', labelUr: 'پلس کراس (+)' },
  { id: 'diamond-star', label: '4-Point Star (✦)', labelUr: 'ڈائمنڈ اسٹار (✦)' },
  { id: 'pill-card', label: 'Card / Pill / Bar', labelUr: 'کارڈ / پِل / بار' },
  { id: 'badge-circle', label: 'Circular Icon Badge', labelUr: 'گول آئیکن بیج' },
  { id: 'barcode', label: 'Barcode Strip', labelUr: 'بارکوڈ اسٹرپ' },
  { id: 'map-pin', label: 'Location Map Pin', labelUr: 'لوکیشن میپ پن' },
  { id: 'bracket-corner', label: 'Corner Bracket', labelUr: 'کارنر بریکٹ' },
  { id: 'petal-cluster', label: 'Blurred Petal / Leaf', labelUr: 'بلرڈ پتی / شیڈو' },
  { id: 'daisy-flower', label: 'Spinning Daisy / Star', labelUr: 'گھومتا پھول' },
  { id: 'ribbon-wave', label: 'Sweeping S-Ribbon', labelUr: 'ایس ربن لہر' },
  { id: 'glow-orb', label: 'Ambient Glow Orb', labelUr: 'گلو سرکل' },
  { id: 'spotlight-cone', label: 'Spotlight Beam', labelUr: 'اسپاٹ لائٹ بیم' },
  { id: 'phone-mockup', label: 'Smartphone Frame', labelUr: 'موبائل فریم' },
  { id: 'watermark-symbol', label: 'Watermark Symbol', labelUr: 'واٹر مارک سمبل' },
  { id: 'bento-widget', label: 'Smart Bento Widget', labelUr: 'بینٹو وجیٹ کارڈ' },
];

/** Single editable scene layout configuration (one beat inside a full 30s–60s video template) */
export interface MinimalTemplateSceneConfig {
  templateId: MinimalTemplateId;
  aspect: MinimalAspect;
  duration: number;
  bgColor: string;
  bgColor2: string;
  transparentBg: boolean;
  accentColor: string;
  gridStyle: MinimalGridStyle;
  gridOpacity: number;
  gridColor?: string;
  gridScale?: number;
  showDecor: boolean;
  speed: number;
  texts: MinimalTextElement[];
  visuals: MinimalVisualElement[];
  decors?: MinimalDecorElement[];
}

/** A single timed scene inside a multi-scene Full Video Template (30–45s or 55–60s) */
export interface MinimalVideoScene {
  id: string;
  label: string;
  duration: number; // seconds (e.g. 3.5..6.5)
  transitionIn: MinimalSceneTransition;
  transitionDuration: number; // seconds (0.25..0.85)
  sceneConfig: MinimalTemplateSceneConfig;
}

/** Complete multi-scene Full Video Template Project (30–45s or 55–60s) */
export interface MinimalFullTemplateProject {
  fullTemplateId: string;
  name: string;
  nameUr: string;
  aspect: MinimalAspect;
  transparentBg: boolean;
  speed: number;
  scenes: MinimalVideoScene[];
}

export interface MinimalTemplateDefinition {
  id: MinimalTemplateId;
  name: string;
  nameUr: string;
  category: MinimalTemplateCategory;
  tone: MinimalTemplateTone;
  tags: string[];
  description: string;
  descriptionUr: string;
  previewAccent: string;
  previewBg: string;
  buildDefaultConfig: () => MinimalTemplateSceneConfig;
}

export interface MinimalFullTemplateDefinition {
  id: string;
  name: string;
  nameUr: string;
  category: MinimalTemplateCategory;
  tone: MinimalTemplateTone;
  durationBucket: MinimalDurationBucket;
  durationSec: number;
  sceneCount: number;
  tags: string[];
  description: string;
  descriptionUr: string;
  isReferencePack?: boolean;
  buildProject: () => MinimalFullTemplateProject;
}

export const MINIMAL_FONT_MAP: Record<MinimalFontKey, { label: string; css: string }> = {
  jakarta: { label: 'Plus Jakarta Sans', css: '"Plus Jakarta Sans", sans-serif' },
  playfair: { label: 'Playfair Editorial', css: '"Playfair Display", Georgia, serif' },
  cormorant: { label: 'Cormorant Luxury', css: '"Cormorant Garamond", Georgia, serif' },
  script: { label: 'Great Vibes Script', css: '"Great Vibes", "Pacifico", cursive' },
  montserrat: { label: 'Montserrat Bold', css: '"Montserrat", sans-serif' },
  mono: { label: 'JetBrains Mono', css: '"JetBrains Mono", monospace' },
  oswald: { label: 'Oswald Condensed', css: '"Oswald", sans-serif' },
  urdu: { label: 'Noto Urdu / Arabic', css: '"Noto Sans Arabic", "Noto Nastaliq Urdu", sans-serif' },
};

export const MINIMAL_TRANSITION_OPTIONS: Array<{
  id: MinimalSceneTransition;
  labelEn: string;
  labelUr: string;
}> = [
  { id: 'whip-left', labelEn: 'Whip Pan Left', labelUr: 'وہپ پین بائیں' },
  { id: 'whip-up', labelEn: 'Whip Pan Up', labelUr: 'وہپ پین اوپر' },
  { id: 'zoom-punch', labelEn: 'Zoom Punch', labelUr: 'زوم پنچ' },
  { id: 'crossfade', labelEn: 'Smooth Crossfade', labelUr: 'کراس فیڈ' },
  { id: 'flash-black', labelEn: 'Dip to Black', labelUr: 'بلیک کٹ' },
  { id: 'slide-right', labelEn: 'Slide Right', labelUr: 'سلائیڈ دائیں' },
  { id: 'hard-cut', labelEn: 'Snappy Hard Cut', labelUr: 'ہارڈ کٹ' },
];

export const MINIMAL_PROP_OPTIONS: Array<{
  id: MinimalBuiltInPropId;
  label: string;
  group: string;
}> = [
  { id: 'coffee-cup', label: 'Coffee Cup', group: 'Objects' },
  { id: 'latte-overhead', label: 'Latte Overhead', group: 'Objects' },
  { id: 'coffee-bean', label: 'Macro Coffee Bean', group: 'Objects' },
  { id: 'brain-mono', label: 'Monochrome Brain', group: 'Mind' },
  { id: 'brain-color', label: 'Detailed Brain', group: 'Mind' },
  { id: 'lightbulb', label: 'Minimal Lightbulb', group: 'Mind' },
  { id: 'brass-compass', label: 'Vintage Compass', group: 'Objects' },
  { id: 'luxury-watch', label: 'Luxury Watch', group: 'Luxury' },
  { id: 'classical-bust', label: 'Split Sculpture', group: 'Luxury' },
  { id: 'gold-trophy', label: 'Gold Award Trophy', group: 'Creator' },
  { id: 'dollar-bill', label: '$100 Currency Bill', group: 'Creator' },
  { id: 'bank-facade', label: 'Classic Bank Facade', group: 'Luxury' },
  { id: 'vintage-camera', label: 'Vintage Film Camera', group: 'Objects' },
  { id: 'white-daisy', label: 'Macro White Daisy', group: 'Editorial' },
  { id: 'eyeball-rod', label: 'Eyeball Pointer', group: 'Editorial' },
  { id: 'eye-closeup', label: 'Surveillance Eye', group: 'Editorial' },
  { id: 'falling-figure', label: 'Falling Silhouette', group: 'People' },
  { id: 'creator-portrait', label: 'Creator Portrait', group: 'People' },
  { id: 'monochrome-portrait', label: 'B&W Studio Portrait', group: 'People' },
  { id: 'overhead-person', label: 'Top-Down Figure', group: 'People' },
  { id: 'suit-silhouette', label: 'Back-View Silhouette', group: 'People' },
  { id: 'dark-hand-icon', label: 'Dark Square Emblem', group: 'Creator' },
  { id: 'album-art-1', label: 'Cover Art Minimal', group: 'Cards' },
  { id: 'album-art-2', label: 'Cover Art Studio', group: 'Cards' },
  { id: 'album-art-3', label: 'Cover Art Neon', group: 'Cards' },
  { id: 'album-art-4', label: 'Cover Art Editorial', group: 'Cards' },
  { id: 'album-art-5', label: 'Cover Art Mono', group: 'Cards' },
  { id: 'album-art-6', label: 'Cover Art Abstract', group: 'Cards' },
  // 24 New Reference Pack Props
  { id: 'padlock-silver', label: 'Brushed Silver Padlock', group: 'Branding' },
  { id: 'boxing-gloves', label: 'Hanging Boxing Gloves', group: 'Branding' },
  { id: 'theater-mask', label: 'Smiling Theater Mask', group: 'Branding' },
  { id: 'wall-clock', label: 'Spinning Wall Clock', group: 'Branding' },
  { id: 'shopping-basket', label: '3D Shopping Basket', group: 'Branding' },
  { id: 'chain-link', label: 'Chrome Chain Links', group: 'Branding' },
  { id: 'cash-rolls', label: 'Rolled Cash Stack', group: 'Finance' },
  { id: 'casino-dice', label: 'Black Casino Dice', group: 'Finance' },
  { id: 'hourglass-hand', label: 'Hourglass on Dark Hand', group: 'Finance' },
  { id: 'rubiks-cube', label: 'Mono 3D Cube', group: 'Finance' },
  { id: 'upward-badge', label: 'Red Rising Arrow Badge', group: 'Finance' },
  { id: 'coin-hands', label: 'Hands Passing Coins', group: 'Finance' },
  { id: 'chart-laptop', label: 'Trading Chart Laptop', group: 'Finance' },
  { id: 'candlestick-pair', label: 'Bull/Bear Candlesticks', group: 'Finance' },
  { id: 'dollar-trader', label: 'Dollar-Head Trader', group: 'Finance' },
  { id: 'soup-bowl', label: 'Steaming Soup Bowl', group: 'Kinetic' },
  { id: 'flame-icon', label: 'Glowing Flame Icon', group: 'Kinetic' },
  { id: 'blue-butterfly', label: 'Cobalt Morpho Butterfly', group: 'Editorial' },
  { id: 'dandelion-puff', label: 'White Dandelion Puff', group: 'Editorial' },
  { id: 'glass-hourglass', label: 'Copper Glass Hourglass', group: 'Editorial' },
  { id: 'mini-cafe', label: 'Isometric Corner Cafe', group: 'Case Study' },
  { id: 'city-skyline', label: '3D City Skyline', group: 'Case Study' },
  { id: 'village-hill', label: 'Sunlit Village Hill', group: 'Case Study' },
  { id: 'gold-frame-photo', label: 'Ornate Gold Frame', group: 'Case Study' },
];

export const MINIMAL_CATEGORIES: Array<{
  id: 'all' | MinimalTemplateCategory;
  labelEn: string;
  labelUr: string;
}> = [
  { id: 'all', labelEn: 'All (29)', labelUr: 'تمام (29)' },
  { id: 'branding', labelEn: 'Branding', labelUr: 'برانڈنگ' },
  { id: 'mindset', labelEn: 'Mindset', labelUr: 'مائنڈ سیٹ' },
  { id: 'creator', labelEn: 'Creator Bio', labelUr: 'کریئیٹر بائیو' },
  { id: 'luxury', labelEn: 'Luxury', labelUr: 'لگژری' },
  { id: 'agency', labelEn: 'Agency', labelUr: 'ایجنسی' },
];

function tEl(
  id: string,
  label: string,
  text: string,
  overrides: Partial<MinimalTextElement> = {}
): MinimalTextElement {
  return {
    id,
    label,
    text,
    font: 'jakarta',
    italic: false,
    bold: true,
    uppercase: false,
    fontSize: 0.072,
    color: '#111827',
    x: 0.5,
    y: 0.5,
    align: 'center',
    maxWidth: 0.86,
    opacity: 1,
    appearAt: 0.15,
    animDuration: 0.55,
    animation: 'blur-pop',
    visible: true,
    role: 'default',
    ...overrides,
  };
}

function vEl(
  id: string,
  label: string,
  builtInProp: MinimalBuiltInPropId,
  overrides: Partial<MinimalVisualElement> = {}
): MinimalVisualElement {
  return {
    id,
    label,
    builtInProp,
    x: 0.5,
    y: 0.5,
    scale: 0.48,
    rotation: 0,
    opacity: 1,
    grayscale: false,
    shadowStrength: 0.45,
    maskShape: 'none',
    cornerRadius: 16,
    appearAt: 0.1,
    animDuration: 0.65,
    animation: 'scale-pop',
    visible: true,
    role: 'hero',
    ...overrides,
  };
}

/**
 * 30 Modular Minimal Scene Layouts (the visual building blocks composed into 30–45s & 55–60s Full Video Templates)
 */
export const MINIMAL_TEMPLATES: MinimalTemplateDefinition[] = [
  {
    id: 'orbital-product',
    name: 'Orbital Ring Product Spotlight',
    nameUr: 'آربٹل رنگ پروڈکٹ اسپاٹ لائٹ',
    category: 'branding',
    tone: 'light',
    tags: ['coffee', 'branding', 'ring', 'circle', 'product', 'white', 'secret', 'minimal'],
    description: 'Clean white spotlight with dual circular orbit, corner depth petals, and script + bold typography.',
    descriptionUr: 'وائٹ اسٹوڈیو، گول آربٹ رنگ اور اسکرپٹ + بولڈ ٹائپوگرافی۔',
    previewAccent: '#111827',
    previewBg: '#FAFAFA',
    buildDefaultConfig: () => ({
      templateId: 'orbital-product',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#FCFCFC',
      bgColor2: '#F1F5F9',
      transparentBg: false,
      accentColor: '#111827',
      gridStyle: 'none',
      gridOpacity: 0.2,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Top Script Kicker', 'Always', { font: 'script', bold: false, fontSize: 0.082, x: 0.5, y: 0.215, appearAt: 0.1 }),
        tEl('headline', 'Top Bold Headline', 'remember this', { font: 'jakarta', bold: true, fontSize: 0.088, x: 0.5, y: 0.275, appearAt: 0.35 }),
        tEl('bottom', 'Bottom Punchline', 'branding secret', { font: 'jakarta', bold: true, fontSize: 0.085, x: 0.5, y: 0.725, appearAt: 0.85, animation: 'slide-up' }),
      ],
      visuals: [vEl('product', 'Center Product / Object', 'coffee-cup', { x: 0.5, y: 0.5, scale: 0.42, shadowStrength: 0.55, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'overhead-caption',
    name: 'Overhead Plate & Micro Caption',
    nameUr: 'اوور ہیڈ پلیٹ و مائیکرو کیپشن',
    category: 'branding',
    tone: 'light',
    tags: ['latte', 'overhead', 'perfection', 'caption', 'paragraph', 'ring', 'white'],
    description: 'Overhead circular subject inside concentric thin rings with staggered italic + bold words and editorial caption.',
    descriptionUr: 'اوپر سے نظر آنے والا گول آبجیکٹ، ڈبل رنگز اور نیچے ایڈیٹوریل پیراگراف۔',
    previewAccent: '#18181B',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'overhead-caption',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#FFFFFF',
      bgColor2: '#F4F4F5',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'none',
      gridOpacity: 0.15,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Italic Kicker', 'Polished', { font: 'script', bold: false, fontSize: 0.08, x: 0.34, y: 0.255, appearAt: 0.15 }),
        tEl('headline', 'Bold Subject', 'perfection', { font: 'jakarta', bold: true, fontSize: 0.095, x: 0.5, y: 0.305, appearAt: 0.45 }),
        tEl('connector', 'Floating Side Word', 'is', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, x: 0.65, y: 0.68, appearAt: 0.95 }),
        tEl('punch', 'Lower Bold Word', 'alienating', { font: 'jakarta', bold: true, fontSize: 0.078, x: 0.5, y: 0.725, appearAt: 1.25 }),
        tEl('caption', 'Bottom Editorial Note', 'Polished perfection is alienating—people connect more deeply with brands that feel real, imperfect, and human.', {
          font: 'jakarta', bold: false, fontSize: 0.029, color: '#52525B', x: 0.5, y: 0.805, maxWidth: 0.76, appearAt: 1.5, animation: 'fade',
        }),
      ],
      visuals: [vEl('plate', 'Overhead Circular Subject', 'latte-overhead', { x: 0.5, y: 0.5, scale: 0.46, shadowStrength: 0.5, animation: 'spin-slow' })],
    }),
  },
  {
    id: 'graph-specimen',
    name: 'Graph Paper Macro Specimen',
    nameUr: 'گراف پیپر میکرو آبجیکٹ',
    category: 'branding',
    tone: 'light',
    tags: ['grid', 'graph', 'bean', 'macro', 'flaw', 'minimal', 'white'],
    description: 'Centered square architectural grid behind a macro cutout with studio shadow and stacked mixed typography.',
    descriptionUr: 'سینٹرل اسکوائر گرڈ پیپر پر میکرو آبجیکٹ اور ماڈرن ٹیکسٹ۔',
    previewAccent: '#0F172A',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'graph-specimen',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#FFFFFF',
      bgColor2: '#F8FAFC',
      transparentBg: false,
      accentColor: '#111827',
      gridStyle: 'square-grid',
      gridOpacity: 0.35,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('top-script', 'Top Script', 'Introducing', { font: 'script', bold: false, fontSize: 0.072, x: 0.62, y: 0.24, appearAt: 0.1 }),
        tEl('top-bold', 'Top Bold', 'a small', { font: 'jakarta', bold: true, fontSize: 0.115, x: 0.5, y: 0.295, appearAt: 0.35 }),
        tEl('bot-script', 'Lower Script', 'endearing', { font: 'script', bold: false, fontSize: 0.075, x: 0.57, y: 0.675, appearAt: 0.85 }),
        tEl('bot-bold', 'Lower Bold', 'flaw', { font: 'jakarta', bold: true, fontSize: 0.115, x: 0.5, y: 0.725, appearAt: 1.05 }),
        tEl('sub-note', 'Bottom Editorial Caption', 'Introducing a small, endearing flaw makes your brand more approachable and memorable in a way that feels human.', {
          font: 'jakarta', bold: false, fontSize: 0.027, color: '#52525B', x: 0.5, y: 0.815, maxWidth: 0.72, appearAt: 1.35, animation: 'fade',
        }),
      ],
      visuals: [vEl('specimen', 'Macro Center Specimen', 'coffee-bean', { x: 0.5, y: 0.495, scale: 0.44, rotation: -14, shadowStrength: 0.6, animation: 'float' })],
    }),
  },
  {
    id: 'noir-crimson-punch',
    name: 'Noir Crimson Glow Punch',
    nameUr: 'بلیک اینڈ ریڈ گلو پنچ',
    category: 'branding',
    tone: 'dark',
    tags: ['black', 'red', 'glow', 'neon', 'punch', 'dark', 'interrupt'],
    description: 'High-contrast matte black cut-frame with crisp white italic serif over glowing crimson bold punchline.',
    descriptionUr: 'خالص سیاہ اسکرین پر سفید اٹالک اور چمکتے سرخ بولڈ ٹیکسٹ کا پنچ۔',
    previewAccent: '#EF4444',
    previewBg: '#050505',
    buildDefaultConfig: () => ({
      templateId: 'noir-crimson-punch',
      aspect: '9:16',
      duration: 4.0,
      bgColor: '#030303',
      bgColor2: '#0A0A0A',
      transparentBg: false,
      accentColor: '#EF4444',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'White Italic Lead-In', 'or a', { font: 'playfair', italic: true, bold: false, fontSize: 0.064, color: '#FFFFFF', x: 0.52, y: 0.46, appearAt: 0.1, animDuration: 0.35, animation: 'fade' }),
        tEl('punch', 'Glowing Accent Punchline', 'running joke', { font: 'jakarta', bold: true, fontSize: 0.105, color: '#EF4444', glowColor: '#DC2626', glowBlur: 32, x: 0.5, y: 0.525, appearAt: 0.25, animDuration: 0.45, animation: 'scale-snap' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'bounding-box-finale',
    name: 'Selection Bounding Box Finale',
    nameUr: 'سلیکشن باؤنڈنگ باکس فائنل',
    category: 'branding',
    tone: 'light',
    tags: ['box', 'dashed', 'selection', 'handles', 'particles', 'floating'],
    description: 'Floating depth-blurred particles around a designer dashed selection frame with 4 corner anchor handles.',
    descriptionUr: 'ڈیشڈ ڈیزائنر سلیکشن باکس، چار کونے کے اینکر ڈاٹس اور تیرتے ایلیمنٹس۔',
    previewAccent: '#111827',
    previewBg: '#FCFCFC',
    buildDefaultConfig: () => ({
      templateId: 'bounding-box-finale',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#FDFDFD',
      bgColor2: '#F1F5F9',
      transparentBg: false,
      accentColor: '#111827',
      gridStyle: 'none',
      gridOpacity: 0.1,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('line1', 'Top Italic Line', "It's the", { font: 'script', bold: false, fontSize: 0.068, x: 0.31, y: 0.445, align: 'left', appearAt: 0.15, role: 'box-content' }),
        tEl('line2', 'Center Bold Statement', 'branding equivalent', { font: 'jakarta', bold: true, fontSize: 0.066, x: 0.5, y: 0.505, appearAt: 0.4, role: 'box-content' }),
        tEl('line3', 'Bottom Italic Finish', 'of a beauty mark', { font: 'playfair', italic: true, bold: false, fontSize: 0.056, x: 0.58, y: 0.558, appearAt: 0.75, role: 'box-content' }),
      ],
      visuals: [vEl('particle', 'Floating Depth Particle', 'coffee-bean', { x: 0.78, y: 0.25, scale: 0.18, rotation: 32, shadowStrength: 0.25, animation: 'float', role: 'floating' })],
    }),
  },
  {
    id: 'magnifying-lens',
    name: 'Magnifying Glass Focus Reveal',
    nameUr: 'میگنیفائنگ گلاس فوکس ریویل',
    category: 'mindset',
    tone: 'light',
    tags: ['magnifying', 'glass', 'lens', 'blur', 'sharp', 'clients', 'search'],
    description: 'Chrome magnifying glass glides across blurred text, snapping every word razor-sharp inside the lens.',
    descriptionUr: 'میگنیفائنگ گلاس بلر ٹیکسٹ کے اوپر چلتا ہے اور لینز کے اندر ہر لفظ صاف نظر آتا ہے۔',
    previewAccent: '#334155',
    previewBg: '#D8D8D8',
    buildDefaultConfig: () => ({
      templateId: 'magnifying-lens',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#DFDFDF',
      bgColor2: '#A3A3A3',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'plus-dot-grid',
      gridOpacity: 0.55,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('lens-text', 'Magnified Headline', 'Are you struggling to find clients?', { font: 'jakarta', bold: true, fontSize: 0.088, color: '#FFFFFF', shadowBlur: 18, x: 0.5, y: 0.5, maxWidth: 0.95, appearAt: 0.0, animDuration: 0.4, animation: 'fade', role: 'lens-target' }),
        tEl('sub-hint', 'Optional Kicker', 'THE REAL PROBLEM', { font: 'mono', bold: true, uppercase: true, fontSize: 0.028, color: '#27272A', x: 0.5, y: 0.22, appearAt: 0.3, animation: 'fade' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'radar-mindset',
    name: 'Concentric Radar Mindset',
    nameUr: 'کونسنٹرک ریڈار مائنڈ سیٹ',
    category: 'mindset',
    tone: 'light',
    tags: ['brain', 'mindset', 'radar', 'rings', 'ripple', 'pulse'],
    description: 'Expanding concentric radar rings radiate behind a crisp central subject over a plus-dot matrix.',
    descriptionUr: 'پلس ڈاٹ گرڈ پر پھیلتے ہوئے گول ریڈار رنگز اور درمیان میں نمایاں موضوع۔',
    previewAccent: '#7C4A2D',
    previewBg: '#D4D4D4',
    buildDefaultConfig: () => ({
      templateId: 'radar-mindset',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#E5E5E5',
      bgColor2: '#9CA3AF',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'plus-dot-grid',
      gridOpacity: 0.65,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('top-label', 'Top Editorial Label', 'First,', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, color: '#18181B', x: 0.5, y: 0.22, appearAt: 0.2 }),
        tEl('bottom-label', 'Main Statement', 'change your mindset', { font: 'jakarta', bold: true, fontSize: 0.072, color: '#18181B', x: 0.5, y: 0.77, appearAt: 0.55, animation: 'slide-up' }),
      ],
      visuals: [vEl('mind', 'Central Subject / Brain', 'brain-color', { x: 0.5, y: 0.5, scale: 0.48, shadowStrength: 0.6, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'spotlight-fall',
    name: 'Volumetric Spotlight Drop',
    nameUr: 'اسپاٹ لائٹ بیم ڈراپ',
    category: 'mindset',
    tone: 'dark',
    tags: ['spotlight', 'beam', 'dark', 'falling', 'chasing', 'dramatic'],
    description: 'Top-down volumetric light beam cutting through darkness with a suspended cutout subject and italic serif.',
    descriptionUr: 'ڈارک اسٹوڈیو میں اوپر سے پڑتی اسپاٹ لائٹ اور معلق کردار۔',
    previewAccent: '#E2E8F0',
    previewBg: '#0B0B0D',
    buildDefaultConfig: () => ({
      templateId: 'spotlight-fall',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#0A0A0C',
      bgColor2: '#17171A',
      transparentBg: false,
      accentColor: '#FFFFFF',
      gridStyle: 'plus-dot-grid',
      gridOpacity: 0.22,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('word1', 'Top Small Word', 'Stop', { font: 'jakarta', bold: true, fontSize: 0.052, color: '#F8FAFC', x: 0.25, y: 0.225, align: 'left', appearAt: 0.15 }),
        tEl('word2', 'Hero Editorial Italic', 'chasing', { font: 'cormorant', italic: true, bold: false, fontSize: 0.185, color: '#D4D4D8', x: 0.5, y: 0.285, appearAt: 0.35, animation: 'blur-pop' }),
        tEl('word3', 'Lower Right Word', 'them', { font: 'jakarta', bold: true, fontSize: 0.055, color: '#F8FAFC', x: 0.72, y: 0.335, align: 'right', appearAt: 0.65 }),
      ],
      visuals: [vEl('figure', 'Suspended Subject', 'falling-figure', { x: 0.5, y: 0.37, scale: 0.36, grayscale: true, shadowStrength: 0.3, animation: 'float' })],
    }),
  },
  {
    id: 'mosaic-3x3-grid',
    name: '3x3 Social Showcase Mosaic',
    nameUr: '3x3 سوشل شوکیس گرڈ',
    category: 'mindset',
    tone: 'dark',
    tags: ['grid', '3x3', 'reels', 'social', 'mosaic', 'portfolio'],
    description: 'Smooth camera pull-out from a framed center hero card into a 3x3 mosaic of editable showcase tiles.',
    descriptionUr: 'سینٹر کارڈ سے زوم آؤٹ ہو کر 3x3 سوشل شوکیس گرڈ کھلتا ہے۔',
    previewAccent: '#38BDF8',
    previewBg: '#18181B',
    buildDefaultConfig: () => ({
      templateId: 'mosaic-3x3-grid',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#E5E7EB',
      bgColor2: '#CBD5E1',
      transparentBg: false,
      accentColor: '#111827',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('center-title', 'Center Hero Label', 'Showcase Your Work', { font: 'jakarta', bold: true, fontSize: 0.056, color: '#FFFFFF', x: 0.5, y: 0.5, maxWidth: 0.62, appearAt: 0.15 }),
        tEl('badge-sub', 'Bottom Caption', 'LET CLIENTS COME TO YOU', { font: 'mono', bold: true, uppercase: true, fontSize: 0.026, color: '#E2E8F0', x: 0.5, y: 0.565, appearAt: 0.45 }),
      ],
      visuals: [
        vEl('tile-center', 'Center Hero Card Media', 'falling-figure', { x: 0.5, y: 0.5, scale: 0.42, role: 'tile', slotIndex: 4, maskShape: 'rounded', cornerRadius: 10 }),
        vEl('tile-1', 'Top-Left Tile Media', 'reel-tile-1', { x: 0.18, y: 0.18, scale: 0.34, role: 'tile', slotIndex: 0 }),
        vEl('tile-2', 'Top-Center Tile Media', 'reel-tile-2', { x: 0.5, y: 0.18, scale: 0.34, role: 'tile', slotIndex: 1 }),
        vEl('tile-3', 'Top-Right Tile Media', 'reel-tile-3', { x: 0.82, y: 0.18, scale: 0.34, role: 'tile', slotIndex: 2 }),
        vEl('tile-4', 'Mid-Left Tile Media', 'reel-tile-4', { x: 0.18, y: 0.5, scale: 0.34, role: 'tile', slotIndex: 3 }),
        vEl('tile-5', 'Mid-Right Tile Media', 'album-art-3', { x: 0.82, y: 0.5, scale: 0.34, role: 'tile', slotIndex: 5 }),
      ],
    }),
  },
  {
    id: 'polarity-flip',
    name: 'Dark-to-Light Polarity Flip',
    nameUr: 'ڈارک سے لائٹ پولیرٹی فلپ',
    category: 'mindset',
    tone: 'dark',
    tags: ['flip', 'invert', 'contrast', 'dark', 'light', 'calligraphy'],
    description: 'Two-beat polarity switch: matte black statement flips cleanly into bright studio gray.',
    descriptionUr: 'پہلے ڈارک بیک گراؤنڈ پر جملہ اور پھر روشن لائٹ اسٹوڈیو میں کلر انورٹ۔',
    previewAccent: '#FFFFFF',
    previewBg: '#111113',
    buildDefaultConfig: () => ({
      templateId: 'polarity-flip',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#0A0A0C',
      bgColor2: '#D8D8DC',
      transparentBg: false,
      accentColor: '#111827',
      gridStyle: 'plus-dot-grid',
      gridOpacity: 0.45,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('phaseA-top', 'Part 1 Top Label (Dark)', 'From chasing', { font: 'jakarta', bold: true, fontSize: 0.056, color: '#F4F4F5', x: 0.5, y: 0.45, appearAt: 0.1, role: 'polarity-a' }),
        tEl('phaseA-main', 'Part 1 Italic Main (Dark)', 'clients', { font: 'cormorant', italic: true, bold: false, fontSize: 0.17, color: '#A1A1AA', x: 0.5, y: 0.52, appearAt: 0.35, role: 'polarity-a' }),
        tEl('phaseB-top', 'Part 2 Top Label (Light)', 'Client chasing', { font: 'jakarta', bold: true, fontSize: 0.062, color: '#18181B', x: 0.5, y: 0.46, appearAt: 2.35, role: 'polarity-b' }),
        tEl('phaseB-main', 'Part 2 Script Finale (Light)', 'you', { font: 'script', bold: false, fontSize: 0.19, color: '#09090B', x: 0.5, y: 0.545, appearAt: 2.65, role: 'polarity-b' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'color-card-portrait',
    name: 'Rounded Color Card Portrait',
    nameUr: 'کلر کارڈ پورٹریٹ انٹرو',
    category: 'creator',
    tone: 'accent',
    tags: ['card', 'red', 'portrait', 'bio', 'actor', 'creator', 'popout'],
    description: 'Studio gray backdrop with an elevated rounded accent card, overlapping portrait, and bold + script story type.',
    descriptionUr: 'اسٹوڈیو گرے پر راؤنڈڈ کلر کارڈ، اوپر سے نکلتا پورٹریٹ اور اسٹوری ٹیکسٹ۔',
    previewAccent: '#DC2626',
    previewBg: '#D4D4D8',
    buildDefaultConfig: () => ({
      templateId: 'color-card-portrait',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#DFDFE2',
      bgColor2: '#BDBDC2',
      transparentBg: false,
      accentColor: '#DC2626',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('name', 'Top Bold Name', 'Drake', { font: 'jakarta', bold: true, fontSize: 0.135, color: '#18181B', x: 0.5, y: 0.275, appearAt: 0.1 }),
        tEl('bridge', 'Overlapping Script', 'went from', { font: 'script', bold: false, fontSize: 0.082, color: '#18181B', x: 0.44, y: 0.325, appearAt: 0.4 }),
        tEl('accent-word', 'Accent Highlight Word', 'Toronto', { font: 'jakarta', bold: true, fontSize: 0.11, color: '#DC2626', shadowBlur: 14, x: 0.5, y: 0.725, appearAt: 0.75, animation: 'slide-up' }),
        tEl('role-script', 'Bottom Script Role', 'Actor.', { font: 'script', bold: false, fontSize: 0.095, color: '#18181B', x: 0.62, y: 0.785, appearAt: 1.05 }),
      ],
      visuals: [vEl('portrait', 'Card Subject / Portrait', 'creator-portrait', { x: 0.5, y: 0.495, scale: 0.56, shadowStrength: 0.5, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'profile-metrics',
    name: 'Social Profile Metrics Header',
    nameUr: 'سوشل پروفائل میٹرکس ہیڈر',
    category: 'creator',
    tone: 'light',
    tags: ['instagram', 'followers', 'profile', 'verified', 'stats', 'posts'],
    description: 'Minimal monochrome layout with verified handle, 3 animated metric columns, and a side cutout portrait.',
    descriptionUr: 'ویریفائیڈ پروفائل نام، چلتے ہوئے فالوورز نمبرز اور سائیڈ پورٹریٹ۔',
    previewAccent: '#2563EB',
    previewBg: '#D8D8DC',
    buildDefaultConfig: () => ({
      templateId: 'profile-metrics',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#E4E4E7',
      bgColor2: '#C4C4C8',
      transparentBg: false,
      accentColor: '#2563EB',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('handle', 'Profile Handle', 'creatorstudio', { font: 'jakarta', bold: true, fontSize: 0.052, color: '#18181B', x: 0.43, y: 0.19, appearAt: 0.1 }),
        tEl('stat1-val', 'Metric 1 Number', '679', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#18181B', x: 0.25, y: 0.248, appearAt: 0.25, animation: 'count-up', role: 'counter' }),
        tEl('stat1-lbl', 'Metric 1 Label', 'posts', { font: 'jakarta', bold: false, fontSize: 0.036, color: '#3F3F46', x: 0.25, y: 0.278, appearAt: 0.3 }),
        tEl('stat2-val', 'Metric 2 Number', '139M', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#18181B', x: 0.5, y: 0.248, appearAt: 0.4, animation: 'count-up', role: 'counter' }),
        tEl('stat2-lbl', 'Metric 2 Label', 'followers', { font: 'jakarta', bold: false, fontSize: 0.036, color: '#3F3F46', x: 0.5, y: 0.278, appearAt: 0.45 }),
        tEl('stat3-val', 'Metric 3 Number', '3,637', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#18181B', x: 0.75, y: 0.248, appearAt: 0.55, animation: 'count-up', role: 'counter' }),
        tEl('stat3-lbl', 'Metric 3 Label', 'following', { font: 'jakarta', bold: false, fontSize: 0.036, color: '#3F3F46', x: 0.75, y: 0.278, appearAt: 0.6 }),
      ],
      visuals: [vEl('portrait', 'Side Editorial Portrait', 'monochrome-portrait', { x: 0.66, y: 0.66, scale: 0.85, grayscale: true, shadowStrength: 0.55, animation: 'slide-in' })],
    }),
  },
  {
    id: 'monumental-stat',
    name: 'Monumental Stat Backdrop',
    nameUr: 'بڑا نمبر اور ٹرافی اسپاٹ لائٹ',
    category: 'creator',
    tone: 'light',
    tags: ['5x', 'grammy', 'trophy', 'award', 'stat', 'huge', 'number'],
    description: 'Oversized ultra-bold display figure behind a hero award or uploaded cutout with cast shadow.',
    descriptionUr: 'پیچھے بہت بڑا بولڈ نمبر اور عین سامنے ٹرافی یا کسٹم آبجیکٹ۔',
    previewAccent: '#D97706',
    previewBg: '#CECED2',
    buildDefaultConfig: () => ({
      templateId: 'monumental-stat',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#DFDFE2',
      bgColor2: '#B8B8BE',
      transparentBg: false,
      accentColor: '#D97706',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('giant-num', 'Monumental Display Stat', '5x', { font: 'montserrat', bold: true, fontSize: 0.42, color: '#09090B', x: 0.5, y: 0.505, appearAt: 0.08, animDuration: 0.5, animation: 'scale-snap' }),
        tEl('subtitle', 'Lower Context Caption', 'GLOBAL AWARD WINNER', { font: 'mono', bold: true, uppercase: true, fontSize: 0.032, color: '#3F3F46', x: 0.5, y: 0.68, appearAt: 0.65, animation: 'fade' }),
      ],
      visuals: [vEl('award', 'Center Hero Award / Object', 'gold-trophy', { x: 0.52, y: 0.48, scale: 0.42, shadowStrength: 0.65, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'networth-counter',
    name: 'Emerald Currency Counter',
    nameUr: 'نیٹ ورتھ کرنسی کاؤنٹر',
    category: 'creator',
    tone: 'light',
    tags: ['money', 'net worth', 'dollar', '400m', 'finance', 'counter', 'green'],
    description: 'Calligraphic label over an animated emerald rolling currency counter with sweeping foreground bills.',
    descriptionUr: 'کیلیگرافی ٹائٹل کے نیچے سبز رنگ میں بڑھتا ہوا ڈالر کاؤنٹر۔',
    previewAccent: '#16A34A',
    previewBg: '#DCDCE0',
    buildDefaultConfig: () => ({
      templateId: 'networth-counter',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#E6E6E9',
      bgColor2: '#C2C2C7',
      transparentBg: false,
      accentColor: '#16A34A',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Script Category Label', 'Net Worth', { font: 'script', bold: false, fontSize: 0.088, color: '#18181B', x: 0.5, y: 0.445, appearAt: 0.15 }),
        tEl('amount', 'Animated Currency Value', '$400M', { font: 'jakarta', bold: true, fontSize: 0.165, color: '#16A34A', glowColor: '#22C55E', glowBlur: 18, x: 0.5, y: 0.52, appearAt: 0.3, animDuration: 1.4, animation: 'count-up', role: 'counter' }),
      ],
      visuals: [vEl('bill', 'Sweeping Foreground Element', 'dollar-bill', { x: 0.78, y: 0.72, scale: 0.55, rotation: -24, shadowStrength: 0.35, animation: 'float', role: 'floating' })],
    }),
  },
  {
    id: 'orbiting-discography',
    name: 'Circular Avatar & Orbiting Cards',
    nameUr: 'گول پروفائل اور گھومتے کارڈز',
    category: 'creator',
    tone: 'light',
    tags: ['streams', 'orbit', 'discography', 'albums', 'circle', 'avatar', 'cards'],
    description: 'Centered circular avatar with metric readout and 6 editable square cards fanning out in an orbital ring.',
    descriptionUr: 'درمیان میں گول تصویر اور ارد گرد گھومتے ہوئے 6 ایڈیٹیبل کارڈز۔',
    previewAccent: '#18181B',
    previewBg: '#D8D8DC',
    buildDefaultConfig: () => ({
      templateId: 'orbiting-discography',
      aspect: '9:16',
      duration: 5.5,
      bgColor: '#E5E5E8',
      bgColor2: '#BDBDC3',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('big-metric', 'Primary Metric', '130', { font: 'jakarta', bold: true, fontSize: 0.11, color: '#09090B', x: 0.2, y: 0.64, align: 'left', appearAt: 0.2, animation: 'count-up', role: 'counter' }),
        tEl('metric-sub', 'Metric Unit Label', 'Billion Streams', { font: 'jakarta', bold: true, fontSize: 0.056, color: '#18181B', x: 0.2, y: 0.688, align: 'left', appearAt: 0.45 }),
      ],
      visuals: [
        vEl('avatar', 'Center Circular Avatar', 'monochrome-portrait', { x: 0.5, y: 0.46, scale: 0.34, grayscale: true, maskShape: 'circle', shadowStrength: 0.55, role: 'hero' }),
        vEl('card-1', 'Orbit Card 1', 'album-art-1', { x: 0.5, y: 0.22, scale: 0.21, maskShape: 'rounded', cornerRadius: 14, role: 'orbit', slotIndex: 0 }),
        vEl('card-2', 'Orbit Card 2', 'album-art-2', { x: 0.74, y: 0.34, scale: 0.21, maskShape: 'rounded', cornerRadius: 14, role: 'orbit', slotIndex: 1 }),
        vEl('card-3', 'Orbit Card 3', 'album-art-3', { x: 0.74, y: 0.58, scale: 0.21, maskShape: 'rounded', cornerRadius: 14, role: 'orbit', slotIndex: 2 }),
        vEl('card-4', 'Orbit Card 4', 'album-art-4', { x: 0.5, y: 0.7, scale: 0.21, maskShape: 'rounded', cornerRadius: 14, role: 'orbit', slotIndex: 3 }),
        vEl('card-5', 'Orbit Card 5', 'album-art-5', { x: 0.26, y: 0.58, scale: 0.21, maskShape: 'rounded', cornerRadius: 14, role: 'orbit', slotIndex: 4 }),
        vEl('card-6', 'Orbit Card 6', 'album-art-6', { x: 0.26, y: 0.34, scale: 0.21, maskShape: 'rounded', cornerRadius: 14, role: 'orbit', slotIndex: 5 }),
      ],
    }),
  },
  {
    id: 'frost-icon-title',
    name: 'Icon & Frosted Glow Title',
    nameUr: 'آئیکن اور فراسٹ گلو ٹائٹل',
    category: 'creator',
    tone: 'light',
    tags: ['iceman', 'frost', 'blue', 'glow', 'icon', 'badge', 'chapter'],
    description: 'Dark rounded square emblem paired with a glowing frosted title reveal.',
    descriptionUr: 'بائیں جانب ڈارک آئیکن اور دائیں جانب چمکتا ہوا فراسٹ گلو ٹائٹل۔',
    previewAccent: '#0284C7',
    previewBg: '#D4D4D8',
    buildDefaultConfig: () => ({
      templateId: 'frost-icon-title',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#DFDFE3',
      bgColor2: '#BFC0C6',
      transparentBg: false,
      accentColor: '#0EA5E9',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('title', 'Frosted Glow Title', 'Iceman', { font: 'jakarta', bold: true, fontSize: 0.132, color: '#0369A1', glowColor: '#38BDF8', glowBlur: 24, x: 0.62, y: 0.5, align: 'center', appearAt: 0.35, animDuration: 0.9, animation: 'blur-pop', role: 'frost' }),
        tEl('eyebrow', 'Optional Sub-Line', 'NEXT CHAPTER', { font: 'mono', bold: true, uppercase: true, fontSize: 0.028, color: '#52525B', x: 0.5, y: 0.61, appearAt: 0.95, animation: 'fade' }),
      ],
      visuals: [vEl('emblem', 'Square Left Emblem / Cover', 'dark-hand-icon', { x: 0.25, y: 0.5, scale: 0.22, maskShape: 'rounded', cornerRadius: 16, shadowStrength: 0.55, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'diagonal-luxury',
    name: 'Diagonal Corner Product Showcase',
    nameUr: 'ڈائگنل کارنر لگژری شوکیس',
    category: 'luxury',
    tone: 'light',
    tags: ['rolex', 'watch', 'luxury', 'green', 'serif', 'diagonal', 'grid'],
    description: 'Architectural grid lit by diagonal rays with mirrored corner product cutouts and luxury serif typography.',
    descriptionUr: 'گرڈ بیک گراؤنڈ، ترچھی دھوپ کی کرنیں اور اوپر نیچے کونے میں پروڈکٹ۔',
    previewAccent: '#14532D',
    previewBg: '#EFEFEF',
    buildDefaultConfig: () => ({
      templateId: 'diagonal-luxury',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#F3F4F6',
      bgColor2: '#E5E7EB',
      transparentBg: false,
      accentColor: '#166534',
      gridStyle: 'sun-rays',
      gridOpacity: 0.45,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('brand', 'Luxury Brand Serif', 'ROLEX', { font: 'playfair', italic: true, bold: true, uppercase: true, fontSize: 0.135, color: '#14532D', x: 0.5, y: 0.455, appearAt: 0.2, animation: 'blur-pop' }),
        tEl('sub1', 'Sub Headline Line 1', 'most expensive', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#111827', x: 0.47, y: 0.515, appearAt: 0.55, animation: 'slide-up' }),
        tEl('sub2', 'Sub Headline Line 2', 'watch', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#111827', x: 0.35, y: 0.558, appearAt: 0.8, animation: 'slide-up' }),
      ],
      visuals: [
        vEl('watch-top', 'Top-Left Product Cutout', 'luxury-watch', { x: 0.14, y: 0.14, scale: 0.52, rotation: 26, shadowStrength: 0.45, animation: 'slide-in', role: 'hero' }),
        vEl('watch-bot', 'Bottom-Right Mirror Cutout', 'luxury-watch', { x: 0.86, y: 0.88, scale: 0.52, rotation: 26, shadowStrength: 0.45, animation: 'slide-in', role: 'secondary' }),
      ],
    }),
  },
  {
    id: 'botanical-sculpture',
    name: 'Botanical Petal Split Collage',
    nameUr: 'بوٹینیکل پیٹل اسکلپچر کولاج',
    category: 'luxury',
    tone: 'light',
    tags: ['sculpture', 'statue', 'talented', 'petals', 'collage', 'peach'],
    description: 'Curved gallery arch with warm pastel petals behind a split sculpture cutout and kinetic headline.',
    descriptionUr: 'آرکیٹیکچرل گرڈ، پیسٹل پتیوں کے ساتھ اسکلپچر کولاج۔',
    previewAccent: '#FDBA74',
    previewBg: '#EFEFEF',
    buildDefaultConfig: () => ({
      templateId: 'botanical-sculpture',
      aspect: '9:16',
      duration: 4.8,
      bgColor: '#EFEFF1',
      bgColor2: '#E4E4E7',
      transparentBg: false,
      accentColor: '#FDBA74',
      gridStyle: 'square-grid',
      gridOpacity: 0.35,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('lead', 'Top Lead Line', 'YOU CAN BE', { font: 'jakarta', bold: true, uppercase: true, fontSize: 0.052, color: '#18181B', x: 0.1, y: 0.255, align: 'left', appearAt: 0.2 }),
        tEl('accent', 'Soft Accent Keyword', 'TALENTED', { font: 'montserrat', bold: true, uppercase: true, fontSize: 0.082, color: '#FDBA74', shadowBlur: 12, x: 0.1, y: 0.312, align: 'left', appearAt: 0.55, animation: 'blur-pop' }),
      ],
      visuals: [vEl('bust', 'Split Sculpture / Cutout', 'classical-bust', { x: 0.8, y: 0.4, scale: 0.44, grayscale: true, shadowStrength: 0.5, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'ripped-paper-reveal',
    name: 'Neon Ripped Paper Tear',
    nameUr: 'نیون رپڈ پیپر ٹیئر ریویل',
    category: 'luxury',
    tone: 'accent',
    tags: ['ripped', 'paper', 'tear', 'yellow', 'neon', 'bank', 'money'],
    description: 'Vibrant neon matte paper torn horizontally across the center, revealing an editable scene inside.',
    descriptionUr: 'چمکدار نیون پیپر کے بیچ سے پھٹی ہوئی کٹ ونڈو۔',
    previewAccent: '#D9F99D',
    previewBg: '#E6FA12',
    buildDefaultConfig: () => ({
      templateId: 'ripped-paper-reveal',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#E5FB12',
      bgColor2: '#D4EE08',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('inside-title', 'Inside Tear Word', 'BANK', { font: 'playfair', bold: true, uppercase: true, fontSize: 0.072, color: '#18181B', x: 0.5, y: 0.485, appearAt: 0.55, animation: 'scale-snap' }),
        tEl('top-tag', 'Optional Top Caption', 'FOLLOW THE MONEY', { font: 'mono', bold: true, uppercase: true, fontSize: 0.03, color: '#18181B', x: 0.5, y: 0.18, appearAt: 0.2 }),
      ],
      visuals: [
        vEl('tear-media', 'Inside Tear Window Subject', 'bank-facade', { x: 0.5, y: 0.5, scale: 1.0, role: 'tear-inside', animation: 'reveal-mask' }),
        vEl('float-bill', 'Floating Foreground Cutout', 'dollar-bill', { x: 0.78, y: 0.22, scale: 0.44, rotation: -18, shadowStrength: 0.45, role: 'floating', animation: 'float' }),
      ],
    }),
  },
  {
    id: 'brutal-truth-topdown',
    name: 'Top-Down Brutal Truth',
    nameUr: 'ٹاپ ڈاؤن بروٹل ٹروتھ',
    category: 'luxury',
    tone: 'light',
    tags: ['truth', 'brutal', 'overhead', 'topdown', 'vignette', 'monochrome'],
    description: 'Studio vignette backdrop with centered overhead subject between italic serif and massive bold sans.',
    descriptionUr: 'وینیٹ اسٹوڈیو بیک گراؤنڈ پر اوپر سے دکھایا گیا کردار اور مضبوط ہیڈلائن۔',
    previewAccent: '#09090B',
    previewBg: '#D4D4D8',
    buildDefaultConfig: () => ({
      templateId: 'brutal-truth-topdown',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#F4F4F5',
      bgColor2: '#9CA3AF',
      transparentBg: false,
      accentColor: '#09090B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker1', 'Top Small Italic', "THAT'S THE", { font: 'playfair', italic: true, bold: false, uppercase: true, fontSize: 0.036, color: '#27272A', x: 0.4, y: 0.275, appearAt: 0.15 }),
        tEl('kicker2', 'Top Bold Italic', 'BRUTAL', { font: 'playfair', italic: true, bold: true, uppercase: true, fontSize: 0.068, color: '#09090B', x: 0.42, y: 0.312, appearAt: 0.35 }),
        tEl('giant', 'Bottom Massive Word', 'TRUTH', { font: 'montserrat', bold: true, uppercase: true, fontSize: 0.155, color: '#09090B', shadowBlur: 12, x: 0.5, y: 0.725, appearAt: 0.7, animation: 'scale-snap' }),
      ],
      visuals: [vEl('topdown', 'Overhead Subject Cutout', 'overhead-person', { x: 0.5, y: 0.495, scale: 0.46, grayscale: true, shadowStrength: 0.65, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'surveillance-triad',
    name: 'Surveillance Eyes Triad',
    nameUr: 'سرویلنس آئیز ٹرائی ایڈ',
    category: 'luxury',
    tone: 'light',
    tags: ['eyes', 'watching', 'surveillance', 'triangles', 'shards'],
    description: 'Studio window-shadow vignette where 3 triangular eye shards snap inward toward your subject.',
    descriptionUr: 'ونڈو شیڈو اسٹوڈیو میں تین تکونی آنکھوں کے کٹ آؤٹس۔',
    previewAccent: '#18181B',
    previewBg: '#D4D4D8',
    buildDefaultConfig: () => ({
      templateId: 'surveillance-triad',
      aspect: '9:16',
      duration: 4.8,
      bgColor: '#E5E5E7',
      bgColor2: '#9CA3AF',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'window-shadow',
      gridOpacity: 0.4,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('headline', 'Top Editorial Statement', 'EVERYONE IS WATCHING', { font: 'mono', bold: true, uppercase: true, fontSize: 0.034, color: '#18181B', x: 0.5, y: 0.14, appearAt: 0.2, animation: 'typewriter' }),
        tEl('sub', 'Bottom Hook', 'Stand out anyway.', { font: 'playfair', italic: true, bold: true, fontSize: 0.068, color: '#09090B', x: 0.5, y: 0.88, appearAt: 1.0 }),
      ],
      visuals: [
        vEl('center-sub', 'Center Subject', 'overhead-person', { x: 0.5, y: 0.52, scale: 0.26, grayscale: true, shadowStrength: 0.5, role: 'hero' }),
        vEl('eye-shard', 'Triangular Eye Cutout', 'eye-closeup', { x: 0.24, y: 0.25, scale: 0.28, grayscale: true, role: 'secondary' }),
      ],
    }),
  },
  {
    id: 'dual-opposing-cameras',
    name: 'Dual Opposing Cameras Editorial',
    nameUr: 'ڈبل ونٹیج کیمرہ ایڈیٹوریل',
    category: 'luxury',
    tone: 'light',
    tags: ['camera', 'be seen', 'vintage', 'photography', 'grid'],
    description: 'Dashed grid with X-rays and opposing vintage cameras framing bold italic serif centerpiece.',
    descriptionUr: 'ڈیشڈ گرڈ میں اوپر نیچے دو ونٹیج کیمرے اور درمیان میں کلاسک ٹیکسٹ۔',
    previewAccent: '#09090B',
    previewBg: '#DCDCE0',
    buildDefaultConfig: () => ({
      templateId: 'dual-opposing-cameras',
      aspect: '9:16',
      duration: 4.8,
      bgColor: '#E5E7EB',
      bgColor2: '#D1D5DB',
      transparentBg: false,
      accentColor: '#09090B',
      gridStyle: 'dashed-grid',
      gridOpacity: 0.5,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('main', 'Bold Italic Centerpiece', 'BE SEEN', { font: 'playfair', italic: true, bold: true, uppercase: true, fontSize: 0.13, color: '#09090B', x: 0.5, y: 0.485, appearAt: 0.35, animation: 'blur-pop' }),
        tEl('sub', 'Small Caps Subtitle', 'FOR WHAT YOU DO', { font: 'playfair', italic: true, bold: false, uppercase: true, fontSize: 0.044, color: '#27272A', x: 0.52, y: 0.54, appearAt: 0.75, animation: 'fade' }),
      ],
      visuals: [
        vEl('cam-top', 'Top Camera / Object', 'vintage-camera', { x: 0.45, y: 0.17, scale: 0.44, rotation: 16, grayscale: true, shadowStrength: 0.55, animation: 'pendulum', role: 'hero' }),
        vEl('cam-bot', 'Bottom Opposing Camera', 'vintage-camera', { x: 0.6, y: 0.85, scale: 0.44, rotation: -164, grayscale: true, shadowStrength: 0.55, animation: 'pendulum', role: 'secondary' }),
      ],
    }),
  },
  {
    id: 'barcode-floral-macro',
    name: 'Barcode & Floral Macro Editorial',
    nameUr: 'بارکوڈ اور فلورل میکرو ایڈیٹوریل',
    category: 'luxury',
    tone: 'light',
    tags: ['barcode', 'flower', 'daisy', 'floral', 'waking', 'work'],
    description: 'Soft gray grid with top-left barcode, corner floral sprigs, rotating macro daisy, and poetic words.',
    descriptionUr: 'اوپر بائیں طرف بارکوڈ، کونوں پر پھول اور گھومتا ہوا ڈیزی پھول۔',
    previewAccent: '#EAB308',
    previewBg: '#D8D8DC',
    buildDefaultConfig: () => ({
      templateId: 'barcode-floral-macro',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#E2E4E7',
      bgColor2: '#C7CBD1',
      transparentBg: false,
      accentColor: '#EAB308',
      gridStyle: 'dashed-grid',
      gridOpacity: 0.4,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('barcode-num', 'Barcode Serial Number', '05584621620045', { font: 'mono', bold: false, fontSize: 0.024, color: '#27272A', x: 0.22, y: 0.125, appearAt: 0.1, animation: 'fade' }),
        tEl('word1', 'Top Poetic Word', 'Waking', { font: 'playfair', italic: true, bold: true, fontSize: 0.072, color: '#09090B', x: 0.5, y: 0.305, appearAt: 0.25 }),
        tEl('word2', 'Mid-Left Word', 'Showing', { font: 'playfair', italic: true, bold: true, fontSize: 0.072, color: '#09090B', x: 0.27, y: 0.505, appearAt: 0.7 }),
        tEl('word3', 'Bottom Word', 'Work', { font: 'playfair', italic: true, bold: true, fontSize: 0.072, color: '#09090B', x: 0.52, y: 0.695, appearAt: 1.15 }),
      ],
      visuals: [vEl('flower', 'Center Rotating Macro Flower', 'white-daisy', { x: 0.52, y: 0.5, scale: 0.58, shadowStrength: 0.45, animation: 'spin-slow' })],
    }),
  },
  {
    id: 'client-brief-dialogue',
    name: 'Client Brief Dialogue Hook',
    nameUr: 'کلائنٹ بریف ڈائیلاگ ہُک',
    category: 'agency',
    tone: 'light',
    tags: ['client', 'dialogue', 'minimal', 'clean', 'edit', 'hook'],
    description: 'Ultra-clean matte off-white two-beat dialogue opener with word-by-word reveal.',
    descriptionUr: 'سادہ میٹ وائٹ اسکرین پر دو لائن کا صاف ڈائیلاگ انٹرو۔',
    previewAccent: '#18181B',
    previewBg: '#E7E7E7',
    buildDefaultConfig: () => ({
      templateId: 'client-brief-dialogue',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#E7E7E7',
      bgColor2: '#DEDEE0',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('line1', 'Dialogue Line 1', 'Client: I want a minimal', { font: 'jakarta', bold: false, fontSize: 0.058, color: '#18181B', x: 0.14, y: 0.42, align: 'left', appearAt: 0.15, animDuration: 0.8, animation: 'typewriter' }),
        tEl('line1b', 'Dialogue Line 1 Cont.', 'and clean edit.', { font: 'jakarta', bold: true, fontSize: 0.058, color: '#09090B', x: 0.14, y: 0.47, align: 'left', appearAt: 0.85, animDuration: 0.65, animation: 'typewriter' }),
        tEl('line2', 'Reply Punchline', 'Me: Sure thing!', { font: 'jakarta', bold: true, fontSize: 0.064, color: '#09090B', x: 0.14, y: 0.56, align: 'left', appearAt: 1.75, animDuration: 0.6, animation: 'slide-up' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'black-magnifier-concept',
    name: 'Black Loupe Concept Card',
    nameUr: 'بلیک لوپ کانسیپٹ کارڈ',
    category: 'agency',
    tone: 'light',
    tags: ['creativity', 'brain', 'loupe', 'magnifier', 'black', 'white'],
    description: 'Pure white Swiss layout with solid black circular magnifier showcasing a monochrome subject.',
    descriptionUr: 'خالص سفید کینوس، بلیک میگنیفائر سرکل اور ڈکشنری اسٹائل تعریف۔',
    previewAccent: '#09090B',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'black-magnifier-concept',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#FFFFFF',
      bgColor2: '#F8FAFC',
      transparentBg: false,
      accentColor: '#09090B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('title', 'Swiss Bold Headline', 'Creativity', { font: 'jakarta', bold: true, fontSize: 0.135, color: '#09090B', x: 0.5, y: 0.22, appearAt: 0.1 }),
        tEl('left-sub', 'Left Split Word', "isn't", { font: 'jakarta', bold: true, fontSize: 0.056, color: '#18181B', x: 0.25, y: 0.278, appearAt: 0.35 }),
        tEl('right-sub', 'Right Split Word', 'just', { font: 'jakarta', bold: true, fontSize: 0.056, color: '#18181B', x: 0.72, y: 0.278, appearAt: 0.5 }),
        tEl('below-word', 'Soft Lower Word', 'something', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#71717A', x: 0.42, y: 0.735, appearAt: 0.85, animation: 'blur-pop' }),
        tEl('definition', 'Dictionary Definition Copy', 'Creativity is defined as the tendency to generate or recognize ideas, alternatives, or possibilities that are truly original.', {
          font: 'jakarta', bold: false, fontSize: 0.028, color: '#52525B', x: 0.5, y: 0.835, maxWidth: 0.82, appearAt: 1.15, animation: 'fade',
        }),
      ],
      visuals: [vEl('loupe-subject', 'Inside Black Loupe Subject', 'brain-mono', { x: 0.5, y: 0.5, scale: 0.38, grayscale: true, shadowStrength: 0.2, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'eyeball-pointer',
    name: 'Perspective Eyeball Sweep',
    nameUr: 'پرسپیکٹیو آئی بال سوئپ',
    category: 'agency',
    tone: 'light',
    tags: ['eye', 'eyeball', 'seeing', 'world', 'perspective'],
    description: 'Surrealist monochrome eyeball on a sleek diagonal rod sweeping across pure white.',
    descriptionUr: 'سفید کینوس پر ترچھی راڈ کے ساتھ حرکت کرتی ہوئی مونوکروم آنکھ۔',
    previewAccent: '#09090B',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'eyeball-pointer',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FFFFFF',
      bgColor2: '#F4F4F5',
      transparentBg: false,
      accentColor: '#09090B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('top-bold', 'Upper Bold Lead', "It's seeing", { font: 'jakarta', bold: true, fontSize: 0.072, color: '#09090B', x: 0.25, y: 0.65, align: 'left', appearAt: 0.2 }),
        tEl('top-italic', 'Upper Italic Detail', 'the world', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, color: '#27272A', x: 0.34, y: 0.705, align: 'left', appearAt: 0.55 }),
        tEl('sub-ways', 'Top-Right Counterpoint', 'in ways no one else does', { font: 'playfair', italic: true, bold: false, fontSize: 0.048, color: '#3F3F46', x: 0.5, y: 0.165, appearAt: 0.95 }),
      ],
      visuals: [vEl('eyeball', 'Sweeping Eyeball / Circle Subject', 'eyeball-rod', { x: 0.44, y: 0.37, scale: 0.48, grayscale: true, shadowStrength: 0.45, animation: 'pendulum' })],
    }),
  },
  {
    id: 'dotted-halo-idea',
    name: 'Dotted Halo Lightbulb Idea',
    nameUr: 'ڈاٹڈ ہیلو لائٹ بلب آئیڈیا',
    category: 'agency',
    tone: 'light',
    tags: ['lightbulb', 'idea', 'small', 'dotted', 'circle', 'glow'],
    description: 'Centered dotted circular halo around a monochrome lightbulb pulsing with warm glow.',
    descriptionUr: 'ڈاٹڈ دائرے کے اندر چمکتا ہوا لائٹ بلب اور دو لائن کا آئیڈیا ٹیکسٹ۔',
    previewAccent: '#F59E0B',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'dotted-halo-idea',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FFFFFF',
      bgColor2: '#FAFAFA',
      transparentBg: false,
      accentColor: '#F59E0B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('line1a', 'Line 1 Bold', 'Every', { font: 'jakarta', bold: true, fontSize: 0.072, color: '#111827', x: 0.38, y: 0.725, appearAt: 0.25 }),
        tEl('line1b', 'Line 1 Italic Accent', 'idea', { font: 'playfair', italic: true, bold: false, fontSize: 0.078, color: '#111827', x: 0.61, y: 0.725, appearAt: 0.45 }),
        tEl('line2', 'Line 2 Statement', 'No matter how small', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#111827', x: 0.5, y: 0.78, appearAt: 0.75, animation: 'slide-up' }),
      ],
      visuals: [vEl('bulb', 'Center Lightbulb / Object', 'lightbulb', { x: 0.5, y: 0.47, scale: 0.42, shadowStrength: 0.4, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'compass-cursor-box',
    name: 'Grid Compass & Cursor Box',
    nameUr: 'گرڈ کمپاس اور کرسر باکس',
    category: 'agency',
    tone: 'light',
    tags: ['compass', 'progress', 'cursor', 'pointer', 'click', 'grid'],
    description: 'Architectural grid beneath a golden compass with live needle and dashed click-box with cursor arrow.',
    descriptionUr: 'اسکوائر گرڈ پر سنہری کمپاس اور ڈیشڈ باکس پر کلک کرتا کرسر۔',
    previewAccent: '#B45309',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'compass-cursor-box',
      aspect: '9:16',
      duration: 4.8,
      bgColor: '#FFFFFF',
      bgColor2: '#F8FAFC',
      transparentBg: false,
      accentColor: '#B45309',
      gridStyle: 'square-grid',
      gridOpacity: 0.35,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('box-text', 'Dashed Box Statement', 'starts progress.', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#09090B', x: 0.5, y: 0.735, appearAt: 0.55, animation: 'typewriter', role: 'box-content' }),
      ],
      visuals: [vEl('compass', 'Center Compass / Object', 'brass-compass', { x: 0.52, y: 0.42, scale: 0.54, shadowStrength: 0.5, animation: 'scale-pop' })],
    }),
  },
  {
    id: 'viewfinder-silhouette',
    name: 'Viewfinder Silhouette Finale',
    nameUr: 'ویو فائنڈر سلہوٹ فائنل',
    category: 'agency',
    tone: 'light',
    tags: ['viewfinder', 'camera', 'silhouette', 'imagination', 'barcode'],
    description: 'Pure white gallery frame with 4 viewfinder corner brackets, barcode, dotted halo, and silhouette.',
    descriptionUr: 'چاروں کونوں پر کیمرہ ویو فائنڈر بریکٹس، بارکوڈ اور مونوکروم سلہوٹ۔',
    previewAccent: '#09090B',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'viewfinder-silhouette',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#FFFFFF',
      bgColor2: '#F4F4F5',
      transparentBg: false,
      accentColor: '#09090B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('lead', 'Top-Left Bold Lead', 'Let your', { font: 'jakarta', bold: true, fontSize: 0.062, color: '#09090B', x: 0.11, y: 0.145, align: 'left', appearAt: 0.15 }),
        tEl('italic-word', 'Editorial Italic Word', 'imagination', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, color: '#27272A', x: 0.36, y: 0.145, align: 'left', appearAt: 0.4 }),
        tEl('sub-bold', 'Second Line Bold', 'run', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#09090B', x: 0.5, y: 0.195, appearAt: 0.7 }),
        tEl('code', 'Viewfinder Serial Code', 'REC · 24FPS', { font: 'mono', bold: true, fontSize: 0.022, color: '#52525B', x: 0.85, y: 0.86, appearAt: 0.25, animation: 'fade' }),
      ],
      visuals: [vEl('silhouette', 'Back-View Silhouette / Subject', 'suit-silhouette', { x: 0.5, y: 0.65, scale: 0.86, grayscale: true, shadowStrength: 0.25, animation: 'slide-in' })],
    }),
  },
  {
    id: 'milestone-timeline-bar',
    name: 'Editorial Milestone Progress Strip',
    nameUr: 'ایڈیٹوریل مائل اسٹون ٹائم لائن',
    category: 'agency',
    tone: 'light',
    tags: ['timeline', 'milestone', 'progress', 'years', '2026', 'roadmap'],
    description: 'Architectural grid with animated horizontal milestone rail and 3 editable step nodes.',
    descriptionUr: 'آرکیٹیکچرل گرڈ پر چلتی ہوئی ہاریزونٹل مائل اسٹون لائن اور تین مراحل۔',
    previewAccent: '#2563EB',
    previewBg: '#F8FAFC',
    buildDefaultConfig: () => ({
      templateId: 'milestone-timeline-bar',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#F8FAFC',
      bgColor2: '#E2E8F0',
      transparentBg: false,
      accentColor: '#2563EB',
      gridStyle: 'plus-dot-grid',
      gridOpacity: 0.45,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Editorial Kicker', 'The Evolution', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, color: '#334155', x: 0.5, y: 0.2, appearAt: 0.1 }),
        tEl('headline', 'Main Bold Title', 'From Zero to Icon', { font: 'jakarta', bold: true, fontSize: 0.085, color: '#0F172A', x: 0.5, y: 0.265, appearAt: 0.35 }),
        tEl('m1-yr', 'Milestone 1 Year', '2021', { font: 'mono', bold: true, fontSize: 0.045, color: '#0F172A', x: 0.2, y: 0.585, appearAt: 0.7 }),
        tEl('m1-lbl', 'Milestone 1 Label', 'First Sketch', { font: 'jakarta', bold: false, fontSize: 0.03, color: '#475569', x: 0.2, y: 0.625, appearAt: 0.85 }),
        tEl('m2-yr', 'Milestone 2 Year', '2024', { font: 'mono', bold: true, fontSize: 0.045, color: '#0F172A', x: 0.5, y: 0.585, appearAt: 1.4 }),
        tEl('m2-lbl', 'Milestone 2 Label', '1M Reach', { font: 'jakarta', bold: false, fontSize: 0.03, color: '#475569', x: 0.5, y: 0.625, appearAt: 1.55 }),
        tEl('m3-yr', 'Milestone 3 Year', '2026', { font: 'mono', bold: true, fontSize: 0.045, color: '#2563EB', x: 0.8, y: 0.585, appearAt: 2.1 }),
        tEl('m3-lbl', 'Milestone 3 Label', 'Global Brand', { font: 'jakarta', bold: true, fontSize: 0.03, color: '#2563EB', x: 0.8, y: 0.625, appearAt: 2.25 }),
      ],
      visuals: [vEl('node-icon', 'Featured Milestone Badge', 'gold-trophy', { x: 0.5, y: 0.77, scale: 0.24, shadowStrength: 0.45, animation: 'scale-pop' })],
    }),
  },

  // =========================================================================
  // 27 NEW EXACT-MATCH SCENE LAYOUTS FROM ALL 9 REFERENCE VIDEOS
  // =========================================================================
  {
    id: 'editorial-phone-collage',
    name: '3-Phone Parallax Linen Collage',
    nameUr: '3-فون پیرا لیکس ایڈیٹوریل کولاج',
    category: 'agency',
    tone: 'light',
    tags: ['ref1', 'collage', 'phones', 'resources', 'linen', 'parallax', 'minimal'],
    description: 'Warm linen brushed studio backdrop with 3 floating vertical editorial showcase cards gliding in parallax.',
    descriptionUr: 'لینن بیک گراؤنڈ پر 3 فلوٹنگ ایڈیٹوریل موبائل کارڈز اور ہموار پیرا لیکس حرکت۔',
    previewAccent: '#DC2626',
    previewBg: '#DDD5C4',
    buildDefaultConfig: () => ({
      templateId: 'editorial-phone-collage',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#DFD7C8',
      bgColor2: '#CFC5B2',
      transparentBg: false,
      accentColor: '#DC2626',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('card1-title', 'Card 1 Title', 'clear messages', { font: 'jakarta', bold: true, fontSize: 0.036, color: '#09090B', x: 0.31, y: 0.22, appearAt: 0.2 }),
        tEl('card2-title', 'Card 2 Red Headline', 'Millions', { font: 'jakarta', bold: true, fontSize: 0.058, color: '#DC2626', x: 0.74, y: 0.37, appearAt: 0.35 }),
        tEl('card2-sub', 'Card 2 Subtext', 'within 5 days', { font: 'jakarta', bold: true, fontSize: 0.032, color: '#18181B', x: 0.74, y: 0.42, appearAt: 0.55 }),
      ],
      visuals: [
        vEl('card1-prop', 'Top-Left Card Visual', 'eyeball-rod', { x: 0.24, y: 0.31, scale: 0.24, grayscale: true, shadowStrength: 0.35 }),
        vEl('card2-prop', 'Mid-Right Card Visual', 'cash-rolls', { x: 0.73, y: 0.52, scale: 0.26, shadowStrength: 0.35 }),
      ],
    }),
  },
  {
    id: 'kinetic-color-pop',
    name: 'Coral-Cream Kinetic Word Pop',
    nameUr: 'کورل کریم کائنیٹک ورڈ پاپ',
    category: 'creator',
    tone: 'accent',
    tags: ['ref1', 'coral', 'cream', 'kinetic', 'word', 'pop', 'flash'],
    description: 'High-impact warm cream to vibrant coral full-bleed color snap with centered bold kinetic word.',
    descriptionUr: 'کریم اور کورل کلر سوئچ کے ساتھ تیز بولڈ کائنیٹک ٹیکسٹ پاپ۔',
    previewAccent: '#F97316',
    previewBg: '#FB7185',
    buildDefaultConfig: () => ({
      templateId: 'kinetic-color-pop',
      aspect: '9:16',
      duration: 3.5,
      bgColor: '#FEF3C7',
      bgColor2: '#F9735B',
      transparentBg: false,
      accentColor: '#EA580C',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('word-a', 'First Flash Word (Cream BG)', 'TODAY', { font: 'jakarta', bold: true, fontSize: 0.11, color: '#EA580C', x: 0.5, y: 0.5, appearAt: 0.05, animation: 'scale-snap', role: 'polarity-a' }),
        tEl('word-b', 'Second Flash Word (Coral BG)', 'MINIMAL PACK', { font: 'jakarta', bold: true, fontSize: 0.11, color: '#FFFFFF', x: 0.5, y: 0.5, appearAt: 1.5, animation: 'scale-snap', role: 'polarity-b' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'dark-asset-grid',
    name: 'Dark Window Asset Pack Showcase',
    nameUr: 'ڈارک ونڈو ایسٹ پیک شوکیس',
    category: 'agency',
    tone: 'light',
    tags: ['ref1', 'assets', 'grid', 'folder', 'background', 'elements', 'pack'],
    description: 'Warm linen canvas with a sliding matte-black macOS asset grid window and bold orange category label.',
    descriptionUr: 'لینن بیک گراؤنڈ پر ڈارک ایسٹ فولڈر گرڈ اور نیچے بولڈ اورنج کیٹیگری ٹائٹل۔',
    previewAccent: '#EA580C',
    previewBg: '#EFEADF',
    buildDefaultConfig: () => ({
      templateId: 'dark-asset-grid',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#F3EFE6',
      bgColor2: '#E5DEC9',
      transparentBg: false,
      accentColor: '#EA580C',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('label', 'Bottom Orange Category Label', 'backgrounds', { font: 'jakarta', bold: true, fontSize: 0.088, color: '#EA580C', x: 0.5, y: 0.72, appearAt: 0.25, animation: 'scale-snap' }),
        tEl('sub', 'Window Caption', '20+ Ready-to-Edit Minimal Assets', { font: 'mono', bold: false, fontSize: 0.028, color: '#71717A', x: 0.5, y: 0.785, appearAt: 0.55 }),
      ],
      visuals: [
        vEl('featured-asset', 'Center Highlight Asset', 'lightbulb', { x: 0.5, y: 0.45, scale: 0.24, shadowStrength: 0.4 }),
      ],
    }),
  },
  {
    id: 'cream-grid-spotlight',
    name: 'Cream Graph-Paper 3D Prop Card',
    nameUr: 'کریم گراف پیپر تھری ڈی پراپ کارڈ',
    category: 'branding',
    tone: 'light',
    tags: ['ref2', 'cream', 'padlock', 'boxing', 'basket', 'chain', 'branding', 'grid'],
    description: 'Warm ivory paper with square graph patch, blurred black petals, curved orbital hairlines, italic+bold headline & tiny editorial note.',
    descriptionUr: 'کریم گراف پیپر، بلیک بلرڈ پیٹلز، اسکرپٹ + بولڈ ہیڈلائن اور تھری ڈی پراپ۔',
    previewAccent: '#18181B',
    previewBg: '#FAF5EB',
    buildDefaultConfig: () => ({
      templateId: 'cream-grid-spotlight',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FAF5EB',
      bgColor2: '#F2E9D8',
      transparentBg: false,
      accentColor: '#18181B',
      gridStyle: 'square-grid',
      gridOpacity: 0.42,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('top-italic', 'Top Script/Italic Lead', 'No one', { font: 'playfair', italic: true, bold: false, fontSize: 0.072, color: '#27272A', x: 0.31, y: 0.255, align: 'left', appearAt: 0.1 }),
        tEl('top-bold', 'Top Bold Statement', 'wants to share', { font: 'jakarta', bold: true, fontSize: 0.088, color: '#09090B', x: 0.5, y: 0.305, appearAt: 0.3 }),
        tEl('bot-bold', 'Bottom Bold Punch', 'this branding secret', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#3F3F46', x: 0.5, y: 0.725, appearAt: 0.65, animation: 'slide-up' }),
        tEl('sub-note', 'Micro Editorial Footnote', "People don't fall in love with perfection — they fall in love with personality.", { font: 'jakarta', bold: false, fontSize: 0.026, color: '#71717A', x: 0.5, y: 0.79, maxWidth: 0.76, appearAt: 0.95 }),
      ],
      visuals: [
        vEl('prop', 'Center 3D Branding Prop', 'padlock-silver', { x: 0.5, y: 0.5, scale: 0.54, shadowStrength: 0.55, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'dark-masks-indifference',
    name: 'Dark Smiling Masks & Crimson Glow',
    nameUr: 'ڈارک ماسکس اور کرمسن گلو',
    category: 'branding',
    tone: 'dark',
    tags: ['ref2', 'dark', 'masks', 'indifference', 'apathy', 'red glow', 'black'],
    description: 'Pitch-black tension frame with 3 floating pale smiling masks, italic setup, and neon crimson glowing punch word.',
    descriptionUr: 'گہرے کالے بیک گراؤنڈ پر 3 مسکراتے سفید ماسکس اور سرخ چمکتا ہوا الفاظ۔',
    previewAccent: '#EF4444',
    previewBg: '#050505',
    buildDefaultConfig: () => ({
      templateId: 'dark-masks-indifference',
      aspect: '9:16',
      duration: 4.0,
      bgColor: '#050505',
      bgColor2: '#0A0A0D',
      transparentBg: false,
      accentColor: '#EF4444',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('setup', 'Italic Lead Setup', "it's the public's", { font: 'playfair', italic: true, bold: false, fontSize: 0.056, color: '#E4E4E7', x: 0.5, y: 0.47, appearAt: 0.15 }),
        tEl('punch', 'Neon Crimson Glow Word', 'indifference', { font: 'jakarta', bold: true, fontSize: 0.098, color: '#EF4444', x: 0.5, y: 0.535, glowColor: '#DC2626', glowBlur: 32, appearAt: 0.5, animation: 'scale-snap' }),
      ],
      visuals: [
        vEl('mask-hero', 'Floating Mask Subject', 'theater-mask', { x: 0.78, y: 0.24, scale: 0.34, shadowStrength: 0.4, animation: 'float' }),
      ],
    }),
  },
  {
    id: 'clock-ring-countdown',
    name: 'Spinning Wall Clock & Dashed Ring',
    nameUr: 'گھومتی گھڑی اور ڈیشڈ رنگ',
    category: 'branding',
    tone: 'light',
    tags: ['ref2', 'clock', 'time', 'dashed ring', 'cream', 'spin'],
    description: 'Warm cream studio frame with fast-spinning wall clock framed by a thick rotating dashed circular ring.',
    descriptionUr: 'کریم اسٹوڈیو میں تیزی سے گھومتی دیوار گھڑی اور اس کے گرد ڈیشڈ سرکل۔',
    previewAccent: '#52525B',
    previewBg: '#FAF5EB',
    buildDefaultConfig: () => ({
      templateId: 'clock-ring-countdown',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FAF5EB',
      bgColor2: '#F2E9D8',
      transparentBg: false,
      accentColor: '#52525B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('top-lead', 'Top Italic Lead', "People don't", { font: 'jakarta', italic: true, bold: false, fontSize: 0.06, color: '#3F3F46', x: 0.28, y: 0.23, align: 'left', appearAt: 0.1 }),
        tEl('top-bold', 'Top Bold Phrase', 'have time', { font: 'jakarta', bold: true, fontSize: 0.09, color: '#09090B', x: 0.5, y: 0.28, appearAt: 0.3 }),
        tEl('bot-italic', 'Bottom Italic Lead', 'to carefully', { font: 'playfair', italic: true, bold: false, fontSize: 0.056, color: '#3F3F46', x: 0.64, y: 0.72, appearAt: 0.65 }),
        tEl('bot-bold', 'Bottom Bold Phrase', 'compare features', { font: 'jakarta', bold: true, fontSize: 0.072, color: '#09090B', x: 0.5, y: 0.77, appearAt: 0.9, animation: 'slide-up' }),
        tEl('footnote', 'Micro Footnote', 'They make quick, emotional decisions based on how a brand makes them feel.', { font: 'jakarta', bold: false, fontSize: 0.025, color: '#71717A', x: 0.5, y: 0.835, maxWidth: 0.78, appearAt: 1.15 }),
      ],
      visuals: [
        vEl('clock', 'Center Spinning Clock', 'wall-clock', { x: 0.5, y: 0.5, scale: 0.52, shadowStrength: 0.45, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'brain-word-split',
    name: 'Brain-Inside-Word Typographic Hook',
    nameUr: 'برین اِن ورڈ ٹائپوگرافک ہک',
    category: 'mindset',
    tone: 'light',
    tags: ['ref3', 'brain', 'system 1', 'system 2', 'modes', 'psychology', 'amber'],
    description: 'Studio cool gray canvas where a realistic brain replaces the middle letters of "b[🧠]in" with amber "Modes" highlight.',
    descriptionUr: 'اسٹوڈیو گرے بیک گراؤنڈ پر لفظ brain کے درمیان تھری ڈی دماغ اور اورنج Modes ہائی لائٹ۔',
    previewAccent: '#F59E0B',
    previewBg: '#E5E7EB',
    buildDefaultConfig: () => ({
      templateId: 'brain-word-split',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#E8EAEE',
      bgColor2: '#DCDFE5',
      transparentBg: false,
      accentColor: '#F59E0B',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Small Top-Left Kicker', 'Our', { font: 'jakarta', bold: false, fontSize: 0.056, color: '#27272A', x: 0.21, y: 0.415, align: 'left', appearAt: 0.05 }),
        tEl('word-left', 'Left Big Letters', 'b', { font: 'jakarta', bold: true, fontSize: 0.22, color: '#18181B', x: 0.22, y: 0.495, appearAt: 0.1 }),
        tEl('word-right', 'Right Big Letters', 'in', { font: 'jakarta', bold: true, fontSize: 0.22, color: '#18181B', x: 0.78, y: 0.495, appearAt: 0.1 }),
        tEl('sub-left', 'Subtitle Phrase', 'operate in two distinct', { font: 'jakarta', bold: false, fontSize: 0.044, color: '#27272A', x: 0.37, y: 0.59, appearAt: 0.85, animation: 'slide-up' }),
        tEl('sub-accent', 'Amber Accent Word', 'Modes', { font: 'jakarta', bold: true, fontSize: 0.058, color: '#F59E0B', x: 0.75, y: 0.59, appearAt: 1.4, animation: 'scale-snap' }),
      ],
      visuals: [
        vEl('brain', 'Center Brain Object', 'brain-mono', { x: 0.48, y: 0.5, scale: 0.36, grayscale: true, shadowStrength: 0.35, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'system-callout-panel',
    name: 'System 1 / System 2 Callout Diagram',
    nameUr: 'سسٹم 1 اور سسٹم 2 ڈایاگرام',
    category: 'mindset',
    tone: 'light',
    tags: ['ref3', 'system 1', 'system 2', 'callout', 'amber', 'barcode', 'brain', 'bullets'],
    description: 'Clean technical grid with top barcode, warm amber halo over brain lobe, crisp leader pointer line, orange highlight bar & staggered bullet points.',
    descriptionUr: 'ٹیکنیکل گرڈ، بارکوڈ، اورنج ہائی لائٹ بار، پوائنٹر لائن اور بُلٹ پوائنٹس کے ساتھ برین ڈایاگرام۔',
    previewAccent: '#F59E0B',
    previewBg: '#ECEEF1',
    buildDefaultConfig: () => ({
      templateId: 'system-callout-panel',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#ECEEF1',
      bgColor2: '#E2E5EA',
      transparentBg: false,
      accentColor: '#F59E0B',
      gridStyle: 'square-grid',
      gridOpacity: 0.24,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('title', 'Highlighted System Title', 'System 1', { font: 'playfair', italic: true, bold: true, fontSize: 0.088, color: '#18181B', x: 0.16, y: 0.39, align: 'left', appearAt: 0.2 }),
        tEl('b1', 'Bullet 1', '· fast', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, color: '#27272A', x: 0.18, y: 0.485, align: 'left', appearAt: 0.85, animation: 'slide-up' }),
        tEl('b2', 'Bullet 2', '· automatic', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, color: '#27272A', x: 0.18, y: 0.545, align: 'left', appearAt: 1.5, animation: 'slide-up' }),
        tEl('b3', 'Bullet 3', '· unconscious', { font: 'playfair', italic: true, bold: false, fontSize: 0.068, color: '#27272A', x: 0.18, y: 0.605, align: 'left', appearAt: 2.15, animation: 'slide-up' }),
      ],
      visuals: [
        vEl('brain-side', 'Side Brain Lobe Visual', 'brain-color', { x: 0.88, y: 0.47, scale: 0.56, shadowStrength: 0.3, animation: 'slide-in' }),
      ],
    }),
  },
  {
    id: 'forex-film-light',
    name: 'Forex Film Margin — Off-White Editorial',
    nameUr: 'فاریکس فلم مارجن — آف وائٹ ایڈیٹوریل',
    category: 'luxury',
    tone: 'light',
    tags: ['ref4', 'forex', 'trading', 'dice', 'patience', 'structure', 'filmstrip', 'red', 'barcode'],
    description: 'Signature off-white trading film frame with side margin codes (ms Edit, ticks, stars), top ORIGINAL barcode, sweeping curves, and bold crimson punch word.',
    descriptionUr: 'فلم اسٹرپ بارڈرز، بارکوڈ، گول آرک لائنز اور سرخ ہائی لائٹ کے ساتھ ٹریڈنگ ایڈیٹوریل کارڈ۔',
    previewAccent: '#DC2626',
    previewBg: '#F4F4F6',
    buildDefaultConfig: () => ({
      templateId: 'forex-film-light',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#F5F5F7',
      bgColor2: '#E9E9EE',
      transparentBg: false,
      accentColor: '#DC2626',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Small Black Lead', "It's not", { font: 'jakarta', bold: true, fontSize: 0.052, color: '#18181B', x: 0.34, y: 0.295, align: 'left', appearAt: 0.1 }),
        tEl('punch', 'Bold Crimson Keyword', 'Gambling', { font: 'jakarta', bold: true, fontSize: 0.115, color: '#DC2626', x: 0.5, y: 0.355, appearAt: 0.3, animation: 'scale-snap' }),
        tEl('quote', 'Bottom Editorial Quote', '"In a casino, the house always wins. In the market, the disciplined always win."', { font: 'jakarta', bold: false, fontSize: 0.028, color: '#3F3F46', x: 0.5, y: 0.73, maxWidth: 0.72, appearAt: 0.8 }),
      ],
      visuals: [
        vEl('hero', 'Center Trading Subject', 'casino-dice', { x: 0.52, y: 0.535, scale: 0.56, shadowStrength: 0.5, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'forex-film-noir',
    name: 'Forex Film Margin — Dark Crimson Noir',
    nameUr: 'فاریکس فلم مارجن — ڈارک کرمسن نوئر',
    category: 'luxury',
    tone: 'dark',
    tags: ['ref4', 'forex', 'dark', 'noir', 'traders', 'supply', 'demand', 'consistency', 'red'],
    description: 'Moody pitch-black trading film frame with glowing red ambient bokeh, vertical film margins, white + crosses, and bold red/white kinetic type.',
    descriptionUr: 'گہرے کالے بیک گراؤنڈ، سرخ بوکے گلو، فلم مارجن کوڈز اور سفید کراسز کے ساتھ ڈارک ٹریڈنگ سین۔',
    previewAccent: '#DC2626',
    previewBg: '#070709',
    buildDefaultConfig: () => ({
      templateId: 'forex-film-noir',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#070709',
      bgColor2: '#140608',
      transparentBg: false,
      accentColor: '#DC2626',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Small White Lead', 'But', { font: 'jakarta', bold: true, fontSize: 0.048, color: '#F4F4F5', x: 0.31, y: 0.215, align: 'left', appearAt: 0.1 }),
        tEl('punch', 'Crimson Bold Headline', 'traders', { font: 'jakarta', bold: true, fontSize: 0.115, color: '#DC2626', x: 0.44, y: 0.275, appearAt: 0.28, animation: 'scale-snap' }),
        tEl('sub', 'White Secondary Punch', 'lose', { font: 'jakarta', bold: true, fontSize: 0.095, color: '#FFFFFF', x: 0.62, y: 0.34, appearAt: 0.5 }),
        tEl('bottom-lead', 'Bottom Explanation', "Because they don't understand", { font: 'jakarta', bold: false, fontSize: 0.04, color: '#E4E4E7', x: 0.5, y: 0.72, appearAt: 0.85 }),
        tEl('bottom-punch', 'Bottom Bold Conclusion', 'Price', { font: 'jakarta', bold: true, fontSize: 0.11, color: '#FFFFFF', x: 0.5, y: 0.785, appearAt: 1.05, animation: 'scale-snap' }),
      ],
      visuals: [
        vEl('hero', 'Center Dark Trading Visual', 'upward-badge', { x: 0.5, y: 0.53, scale: 0.46, shadowStrength: 0.5, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'candlestick-editorial',
    name: 'Annotated Candlesticks & Film Arc',
    nameUr: 'کینڈل اسٹک چارٹ ایڈیٹوریل',
    category: 'luxury',
    tone: 'light',
    tags: ['ref4', 'candles', 'candlesticks', 'trading', 'chart', 'green', 'red', 'simple'],
    description: 'Clean white editorial frame with film borders, sweeping curves, crimson "Candles" title, and annotated green/red bullish & bearish candlesticks.',
    descriptionUr: 'فلم بارڈرز، سرخ ہیڈنگ اور گرین و ریڈ کینڈل اسٹک ڈایاگرام کے ساتھ ٹریڈنگ سین۔',
    previewAccent: '#DC2626',
    previewBg: '#F6F6F8',
    buildDefaultConfig: () => ({
      templateId: 'candlestick-editorial',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#F6F6F8',
      bgColor2: '#EAEAEF',
      transparentBg: false,
      accentColor: '#DC2626',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Lead Phrase', 'read the', { font: 'jakarta', bold: true, fontSize: 0.056, color: '#18181B', x: 0.34, y: 0.25, align: 'left', appearAt: 0.1 }),
        tEl('punch', 'Crimson Title', 'Candles', { font: 'jakarta', bold: true, fontSize: 0.115, color: '#DC2626', x: 0.5, y: 0.31, appearAt: 0.3, animation: 'scale-snap' }),
        tEl('quote', 'Editorial Quote', '"Candlestick charts are the most detailed and effective way to analyze the market\'s pulse."', { font: 'jakarta', bold: false, fontSize: 0.028, color: '#3F3F46', x: 0.5, y: 0.77, maxWidth: 0.74, appearAt: 0.85 }),
      ],
      visuals: [
        vEl('candles', 'Annotated Candlestick Pair', 'candlestick-pair', { x: 0.5, y: 0.53, scale: 0.58, shadowStrength: 0.25, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'kinetic-glow-word',
    name: 'Pitch-Black Neon Gradient Kinetic Word',
    nameUr: 'بلیک نیون گریڈینٹ کائنیٹک ورڈ',
    category: 'mindset',
    tone: 'dark',
    tags: ['ref5', 'kinetic', 'cooking', 'master it', 'neon', 'glow', 'black', 'typography'],
    description: 'Pitch-black minimal punch slide with centered ultra-bold glowing cyan-to-coral or emerald-to-white typography.',
    descriptionUr: 'کالے بیک گراؤنڈ پر چمکتا ہوا نیون گریڈینٹ کائنیٹک لفظ (cooking / master it)۔',
    previewAccent: '#38BDF8',
    previewBg: '#050505',
    buildDefaultConfig: () => ({
      templateId: 'kinetic-glow-word',
      aspect: '9:16',
      duration: 3.5,
      bgColor: '#050505',
      bgColor2: '#09090B',
      transparentBg: false,
      accentColor: '#38BDF8',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('word', 'Glowing Kinetic Word', 'cooking', { font: 'jakarta', bold: true, fontSize: 0.155, color: '#38BDF8', x: 0.5, y: 0.5, glowColor: '#EF4444', glowBlur: 36, appearAt: 0.1, animation: 'scale-snap', role: 'frost' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'kinetic-floating-props',
    name: 'Kinetic Typography + Floating Corner Props',
    nameUr: 'کائنیٹک ٹیکسٹ اور فلوٹنگ کارنر پراپس',
    category: 'mindset',
    tone: 'light',
    tags: ['ref5', 'kinetic', 'clocks', 'soup', 'flames', 'cooking', 'editing', 'floating'],
    description: 'Bold centered kinetic statement framed by drifting corner 3D props (clocks, steaming bowls, or glowing flames).',
    descriptionUr: 'درمیان میں بولڈ کائنیٹک ٹیکسٹ اور کونوں میں تیرتے ہوئے گھڑیاں، باؤلز یا شعلے۔',
    previewAccent: '#16A34A',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'kinetic-floating-props',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FFFFFF',
      bgColor2: '#F4F4F5',
      transparentBg: false,
      accentColor: '#16A34A',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('line1', 'Top Kinetic Line', 'keep making', { font: 'jakarta', bold: true, fontSize: 0.105, color: '#09090B', x: 0.5, y: 0.44, appearAt: 0.15, animation: 'scale-snap' }),
        tEl('line2', 'Accent Kinetic Line', 'everyday', { font: 'jakarta', bold: true, fontSize: 0.125, color: '#16A34A', x: 0.5, y: 0.545, appearAt: 0.65, animation: 'scale-snap' }),
      ],
      visuals: [
        vEl('corner-a', 'Top-Right Floating Prop', 'soup-bowl', { x: 0.78, y: 0.2, scale: 0.4, shadowStrength: 0.35, animation: 'float' }),
        vEl('corner-b', 'Bottom-Left Floating Prop', 'soup-bowl', { x: 0.22, y: 0.8, scale: 0.48, shadowStrength: 0.35, animation: 'float' }),
      ],
    }),
  },
  {
    id: 'kinetic-underline-card',
    name: 'Pastel Sage & Sweeping Blue Underline',
    nameUr: 'پیسٹل سیج اور بلیو انڈرلائن کارڈ',
    category: 'mindset',
    tone: 'accent',
    tags: ['ref5', 'mint', 'sage', 'blue', 'underline', 'everything', 'editing', 'missing'],
    description: 'Solid pastel mint/steel full-bleed card with bold kinetic statement and animated sweeping hand-drawn underline stroke.',
    descriptionUr: 'پیسٹل بیک گراؤنڈ پر بولڈ کائنیٹک جملہ اور نیچے کھینچی جانے والی نیلی انڈرلائن۔',
    previewAccent: '#0284C7',
    previewBg: '#B7DDD1',
    buildDefaultConfig: () => ({
      templateId: 'kinetic-underline-card',
      aspect: '9:16',
      duration: 4.0,
      bgColor: '#B7DDD1',
      bgColor2: '#A7D3C5',
      transparentBg: false,
      accentColor: '#0284C7',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('line1', 'Top Bold Line', 'it applies to', { font: 'jakarta', bold: true, fontSize: 0.108, color: '#09090B', x: 0.5, y: 0.455, appearAt: 0.1, animation: 'slide-up' }),
        tEl('line2', 'Underlined Punch Line', 'everything', { font: 'jakarta', bold: true, fontSize: 0.12, color: '#09090B', x: 0.5, y: 0.535, appearAt: 0.4, animation: 'scale-snap' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'cobalt-editorial-poster',
    name: 'Cobalt Condensed Butterfly Poster',
    nameUr: 'کوبالٹ بلیو بٹر فلائی پوسٹر',
    category: 'luxury',
    tone: 'light',
    tags: ['ref6', 'cobalt', 'blue', 'butterfly', 'editorial', 'poster', 'shadow', 'chasing'],
    description: 'Studio white poster with diagonal sunlight shadow, giant condensed cobalt "BUTTERFLY", morpho butterfly casting long shadow & blue corner daisies.',
    descriptionUr: 'وائٹ پوسٹر پر بڑا نیلا BUTTERFLY ٹیکسٹ، نیلی تتلی اور لمبا اسٹوڈیو سایہ۔',
    previewAccent: '#0B63A3',
    previewBg: '#FAFAFA',
    buildDefaultConfig: () => ({
      templateId: 'cobalt-editorial-poster',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FAFAFA',
      bgColor2: '#F1F5F9',
      transparentBg: false,
      accentColor: '#0B63A3',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('eyebrow', 'Italic Kicker Above', 'CHASING', { font: 'jakarta', italic: true, bold: false, fontSize: 0.044, color: '#0B63A3', x: 0.72, y: 0.425, appearAt: 0.15 }),
        tEl('giant', 'Monumental Condensed Title', 'BUTTERFLY', { font: 'oswald', bold: true, uppercase: true, fontSize: 0.215, color: '#0B63A3', x: 0.5, y: 0.51, appearAt: 0.25, animation: 'slide-up' }),
        tEl('note-tr', 'Top-Right Editorial Paragraph', 'THEY CAN SYMBOLISE CHANGE, JOY, HOPE, NEW BEGINNINGS, AND FREEDOM.', { font: 'jakarta', italic: true, bold: false, fontSize: 0.022, color: '#0B63A3', x: 0.68, y: 0.22, maxWidth: 0.48, align: 'right', appearAt: 0.75 }),
        tEl('note-bl', 'Bottom-Left Editorial Paragraph', 'CHARACTERISED BY LARGE, OFTEN BRIGHTLY COLOURED WINGS AND CONSPICUOUS FLIGHT.', { font: 'jakarta', italic: true, bold: false, fontSize: 0.022, color: '#0B63A3', x: 0.14, y: 0.73, maxWidth: 0.44, align: 'left', appearAt: 0.95 }),
      ],
      visuals: [
        vEl('hero', 'Center Cobalt Subject', 'blue-butterfly', { x: 0.46, y: 0.45, scale: 0.46, shadowStrength: 0.65, animation: 'float' }),
      ],
    }),
  },
  {
    id: 'cobalt-dandelion-poster',
    name: 'Cobalt Dandelion Clouds Poster',
    nameUr: 'کوبالٹ ڈینڈیلائن کلاؤڈز پوسٹر',
    category: 'luxury',
    tone: 'light',
    tags: ['ref6', 'cobalt', 'flowers', 'dandelion', 'clouds', 'asterisk', 'blue', 'poster'],
    description: 'Studio white poster with drifting blue clouds, giant cobalt "FLOWERS" title, airy white dandelion puff, and rotating cobalt asterisk-flower below.',
    descriptionUr: 'نیلے بادل، سفید ڈینڈیلائن پھول، بڑا FLOWERS ٹیکسٹ اور نیچے گھومتا ہوا نیلا ستارہ پھول۔',
    previewAccent: '#0B63A3',
    previewBg: '#FAFAFA',
    buildDefaultConfig: () => ({
      templateId: 'cobalt-dandelion-poster',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FAFAFA',
      bgColor2: '#F1F5F9',
      transparentBg: false,
      accentColor: '#0B63A3',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('giant', 'Monumental Condensed Word', 'FLOWERS', { font: 'oswald', bold: true, uppercase: true, fontSize: 0.225, color: '#0B63A3', x: 0.5, y: 0.515, appearAt: 0.2, animation: 'slide-up' }),
        tEl('note-br', 'Bottom-Right Micro Paragraph', 'FLOWERS ARE THE BEAUTIFUL, COLOURFUL, AND FRAGRANT REPRODUCTIVE STRUCTURES OF PLANTS.', { font: 'jakarta', italic: true, bold: false, fontSize: 0.022, color: '#0B63A3', x: 0.68, y: 0.69, maxWidth: 0.42, align: 'left', appearAt: 0.8 }),
      ],
      visuals: [
        vEl('hero', 'Center Dandelion Puff', 'dandelion-puff', { x: 0.54, y: 0.48, scale: 0.58, shadowStrength: 0.45, animation: 'pendulum' }),
      ],
    }),
  },
  {
    id: 'cobalt-hourglass-poster',
    name: 'Cobalt "No Time Left" Hourglass Poster',
    nameUr: 'کوبالٹ نو ٹائم لیفٹ ریت گھڑی پوسٹر',
    category: 'luxury',
    tone: 'light',
    tags: ['ref6', 'cobalt', 'time', 'hourglass', 'poster', 'blue', 'copper', 'shadow'],
    description: 'Monumental cobalt "TIME" overlapped by a tilted 3D glass-and-copper hourglass, radiating pale-blue clock-tick arc, and bold editorial framing.',
    descriptionUr: 'بڑے نیلے TIME ٹیکسٹ کے اوپر جھکی ہوئی تھری ڈی ریت گھڑی اور سن ٹِک آرک۔',
    previewAccent: '#0B63A3',
    previewBg: '#FAFAFA',
    buildDefaultConfig: () => ({
      templateId: 'cobalt-hourglass-poster',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FAFAFA',
      bgColor2: '#F1F5F9',
      transparentBg: false,
      accentColor: '#0B63A3',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('top-kicker', 'Top-Left Kicker', 'THERE IS NO', { font: 'jakarta', bold: true, uppercase: true, fontSize: 0.044, color: '#0B63A3', x: 0.27, y: 0.34, align: 'left', appearAt: 0.1 }),
        tEl('giant', 'Monumental TIME Title', 'TIME', { font: 'oswald', bold: true, uppercase: true, fontSize: 0.31, color: '#0B63A3', x: 0.5, y: 0.51, appearAt: 0.22, animation: 'scale-snap' }),
        tEl('bot-right', 'Bottom-Right Punch', 'LEFT.', { font: 'jakarta', bold: true, uppercase: true, fontSize: 0.056, color: '#0B63A3', x: 0.78, y: 0.685, align: 'right', appearAt: 0.75 }),
        tEl('note-bl', 'Bottom-Left Micro Caption', 'TIME IS A PRECIOUS, CONTINUOUS RESOURCE THAT ONCE LOST CANNOT BE REGAINED.', { font: 'jakarta', italic: true, bold: false, fontSize: 0.022, color: '#0B63A3', x: 0.16, y: 0.75, maxWidth: 0.48, align: 'left', appearAt: 1.0 }),
      ],
      visuals: [
        vEl('hero', 'Tilted Glass Hourglass', 'glass-hourglass', { x: 0.5, y: 0.5, scale: 0.64, shadowStrength: 0.6, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'fintech-orbital-ring',
    name: 'Fintech Concentric Orbital Emblem',
    nameUr: 'فن ٹیک آربٹل سرکل ایمبلم',
    category: 'agency',
    tone: 'light',
    tags: ['ref7', 'sadapay', 'fintech', 'pakistan', 'banking', 'orbit', 'mint', 'clean'],
    description: 'Pure white modern fintech opener with 3 rotating concentric gray rings, glowing colored bank/app nodes, and central mint emblem.',
    descriptionUr: 'سفید بیک گراؤنڈ پر 3 گھومتے سرکلز، رنگین بینک آئیکنز اور درمیان میں منٹ گرین ایمبلم۔',
    previewAccent: '#34D399',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'fintech-orbital-ring',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FFFFFF',
      bgColor2: '#FAFAFA',
      transparentBg: false,
      accentColor: '#34D399',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('headline', 'Clean Fintech Intro', 'Banking is changing', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#18181B', x: 0.5, y: 0.8, appearAt: 0.3, animation: 'slide-up' }),
        tEl('sub', 'Subtitle', 'FAST · DIGITAL · BORDERLESS', { font: 'mono', bold: true, fontSize: 0.024, color: '#64748B', x: 0.5, y: 0.855, appearAt: 0.7 }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'fintech-no-cards',
    name: 'Giant "NO" & Twin Clean App Tiles',
    nameUr: 'بڑا NO اور ڈبل ایپ ٹائلز',
    category: 'agency',
    tone: 'light',
    tags: ['ref7', 'sadapay', 'no branches', 'no paperwork', 'tiles', 'clean', 'white'],
    description: 'Pure white studio canvas with giant pale gray "NO" behind two elevated crisp white square tiles (No Branches / No Paperwork).',
    descriptionUr: 'ہلکے گرے NO کے آگے دو کلین سفید ٹائلز — کوئی برانچ نہیں، کوئی کاغذی کارروائی نہیں۔',
    previewAccent: '#FB7185',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'fintech-no-cards',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FFFFFF',
      bgColor2: '#FAFAFA',
      transparentBg: false,
      accentColor: '#FB7185',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('giant-no', 'Giant Pale Background Word', 'NO', { font: 'jakarta', bold: true, fontSize: 0.32, color: '#E4E4E7', x: 0.5, y: 0.44, appearAt: 0.05 }),
        tEl('cap-l', 'Left Tile Caption', 'No branches', { font: 'jakarta', bold: true, fontSize: 0.036, color: '#52525B', x: 0.34, y: 0.65, appearAt: 0.45 }),
        tEl('cap-r', 'Right Tile Caption', 'No paperwork', { font: 'jakarta', bold: true, fontSize: 0.036, color: '#52525B', x: 0.66, y: 0.65, appearAt: 0.95 }),
      ],
      visuals: [
        vEl('tile-l', 'Left Tile Visual', 'bank-facade', { x: 0.34, y: 0.535, scale: 0.16, shadowStrength: 0.15, appearAt: 0.3 }),
        vEl('tile-r', 'Right Tile Visual', 'dollar-bill', { x: 0.66, y: 0.535, scale: 0.16, shadowStrength: 0.15, appearAt: 0.8 }),
      ],
    }),
  },
  {
    id: 'fintech-bento-card',
    name: 'Mint-Coral Fintech Balance Card & Transfer Pill',
    nameUr: 'منٹ کورل فن ٹیک بیلنس کارڈ',
    category: 'agency',
    tone: 'light',
    tags: ['ref7', 'sadapay', 'balance', 'card', 'mint', 'coral', 'transfer', 'fintech'],
    description: 'Elevated white fintech UI card with Mint Balance tile (Rs. 409), Sky Blue Load Money tile, Coral Send & Request tile & transfer pill below.',
    descriptionUr: 'منٹ گرین بیلنس، اسکائی بلیو لوڈ منی اور کورل سینڈ ٹائلز پر مشتمل جدید فن ٹیک کارڈ۔',
    previewAccent: '#34D399',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'fintech-bento-card',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#FFFFFF',
      bgColor2: '#F8FAFC',
      transparentBg: false,
      accentColor: '#34D399',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('balance', 'Editable Balance Amount', 'Rs. 409', { font: 'jakarta', bold: true, fontSize: 0.068, color: '#FFFFFF', x: 0.31, y: 0.43, align: 'left', appearAt: 0.25, animation: 'count-up', role: 'counter' }),
        tEl('recipient', 'Transfer Pill Recipient', 'MUHAMMAD ASAD', { font: 'jakarta', bold: true, fontSize: 0.03, color: '#FFFFFF', x: 0.42, y: 0.725, align: 'left', appearAt: 1.4 }),
        tEl('transfer-amt', 'Transfer Amount', 'Rs. 1,140', { font: 'jakarta', bold: true, fontSize: 0.032, color: '#FFFFFF', x: 0.79, y: 0.725, align: 'right', appearAt: 1.5 }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'fintech-four-phones',
    name: '4-Phone Cross Layout & Center Headline',
    nameUr: '4-فون کراس لے آؤٹ اور ہیڈلائن',
    category: 'agency',
    tone: 'light',
    tags: ['ref7', 'sadapay', 'phones', 'manage', 'fintech', 'app', '4 phones'],
    description: '4 sleek smartphone mockups sliding inward from Top, Bottom, Left, and Right framing a crisp mint + coral headline in the center.',
    descriptionUr: 'چاروں اطراف سے آتے ہوئے 4 اسمارٹ فونز اور درمیان میں منٹ و کورل ہیڈلائن۔',
    previewAccent: '#FB7185',
    previewBg: '#FFFFFF',
    buildDefaultConfig: () => ({
      templateId: 'fintech-four-phones',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FFFFFF',
      bgColor2: '#F8FAFC',
      transparentBg: false,
      accentColor: '#FB7185',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('line1', 'Top Center Line', 'And manage everything', { font: 'jakarta', bold: true, fontSize: 0.056, color: '#FB7185', x: 0.5, y: 0.475, appearAt: 0.25 }),
        tEl('line2', 'Bottom Center Line', 'from your phone', { font: 'jakarta', bold: true, fontSize: 0.062, color: '#10B981', x: 0.5, y: 0.525, appearAt: 0.55, animation: 'scale-snap' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'fintech-coral-wipe',
    name: 'Expanding Coral Circle Wipe & Logo Outro',
    nameUr: 'کورل سرکل وائپ اور لوگو آؤٹرو',
    category: 'agency',
    tone: 'accent',
    tags: ['ref7', 'sadapay', 'coral', 'wipe', 'circle', 'reimagined', 'logo', 'outro'],
    description: 'Clean expanding coral circle reveal over white canvas transitioning smoothly into bold white "Banking Reimagined" & centered app badge.',
    descriptionUr: 'سفید کینوس پر پھیلتا ہوا کورل سرکل وائپ، بولڈ سفید ٹائٹل اور ایپ لوگو بیج۔',
    previewAccent: '#F87171',
    previewBg: '#F87171',
    buildDefaultConfig: () => ({
      templateId: 'fintech-coral-wipe',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#FFFFFF',
      bgColor2: '#F87171',
      transparentBg: false,
      accentColor: '#34D399',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('kicker', 'Intro Line', 'This is Banking', { font: 'jakarta', bold: false, fontSize: 0.062, color: 'rgba(255,255,255,0.88)', x: 0.5, y: 0.42, appearAt: 0.45 }),
        tEl('headline', 'Bold Reimagined Punch', 'Reimagined', { font: 'jakarta', bold: true, fontSize: 0.12, color: '#FFFFFF', x: 0.5, y: 0.5, appearAt: 0.85, animation: 'scale-snap' }),
        tEl('brand', 'Brand Wordmark', 'sadapay', { font: 'jakarta', bold: true, fontSize: 0.078, color: '#FFFFFF', x: 0.56, y: 0.65, appearAt: 1.45, animation: 'slide-up' }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'bento-os-dashboard',
    name: 'Live Bento Smart OS Dashboard Camera Pan',
    nameUr: 'لائیو بینٹو سمارٹ OS ڈیش بورڈ کیمرہ پین',
    category: 'agency',
    tone: 'light',
    tags: ['ref8', 'bento', 'dashboard', 'widgets', 'calendar', 'battery', 'clock', 'mercedes', 'map', 'flight', 'apple'],
    description: 'Full interactive Apple-style Black & White Bento OS widget grid with smooth cinematic camera pan across Calendar, Battery, Clock, EV Car Charge, GPS Map, Flight & Phone Call before full zoom-out.',
    descriptionUr: 'بلیک اینڈ وائٹ بینٹو وجیٹس (کیلنڈر، بیٹری، گھڑی، EV کار، میپ، فلائٹ، کال) پر سنیماٹک کیمرہ پین۔',
    previewAccent: '#22C55E',
    previewBg: '#D1D5DB',
    buildDefaultConfig: () => ({
      templateId: 'bento-os-dashboard',
      aspect: '9:16',
      duration: 6.0,
      bgColor: '#E5E7EB',
      bgColor2: '#9CA3AF',
      transparentBg: false,
      accentColor: '#22C55E',
      gridStyle: 'none',
      gridOpacity: 0,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('car-name', 'EV Vehicle Brand', 'Mercedes-Benz', { font: 'jakarta', bold: true, fontSize: 0.04, color: '#FFFFFF', x: 0.28, y: 0.49, align: 'left', appearAt: 0 }),
        tEl('flight-from', 'Departure City', 'Stuttgart', { font: 'jakarta', bold: true, fontSize: 0.036, color: '#FFFFFF', x: 0.72, y: 0.21, align: 'left', appearAt: 0 }),
        tEl('flight-to', 'Destination City', 'Dubai', { font: 'jakarta', bold: true, fontSize: 0.036, color: '#FFFFFF', x: 0.72, y: 0.3, align: 'left', appearAt: 0 }),
        tEl('caller', 'Active Call Name', 'Mom', { font: 'jakarta', bold: false, fontSize: 0.034, color: '#18181B', x: 0.76, y: 0.4, align: 'center', appearAt: 0 }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'peach-cafe-ribbon',
    name: 'Warm Peach Sunlight Cafe & Orange Ribbon',
    nameUr: 'وارم پیچ سن لائٹ کیفے اور اورنج ربن',
    category: 'branding',
    tone: 'light',
    tags: ['ref9', 'peach', 'minimalist', 'cafe', 'restaurant', 'ribbon', 'sunlight', 'orange', 'case study'],
    description: 'Sunlit apricot studio with soft window shadows, blurred autumn foliage, sweeping vibrant orange ribbon, and 3D corner cafe with floating map pin.',
    descriptionUr: 'دھوپ بھرے پیچ بیک گراؤنڈ، ونڈو شیڈو، اورنج ربن اور تھری ڈی منی کیفے کے ساتھ کیس اسٹڈی اوپنر۔',
    previewAccent: '#F97316',
    previewBg: '#F4E6D6',
    buildDefaultConfig: () => ({
      templateId: 'peach-cafe-ribbon',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#F6ECE1',
      bgColor2: '#E4C19E',
      transparentBg: false,
      accentColor: '#F97316',
      gridStyle: 'window-shadow',
      gridOpacity: 0.65,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('headline', 'Story Opener Line', 'Our client launched a tiny', { font: 'jakarta', bold: false, fontSize: 0.048, color: '#27272A', x: 0.5, y: 0.295, appearAt: 0.15 }),
        tEl('sub', 'Italic Accent Line', 'restaurant in may...', { font: 'playfair', italic: true, bold: false, fontSize: 0.056, color: '#18181B', x: 0.5, y: 0.345, appearAt: 0.55 }),
      ],
      visuals: [
        vEl('cafe', 'Center 3D Miniature Building', 'mini-cafe', { x: 0.5, y: 0.54, scale: 0.52, shadowStrength: 0.5, animation: 'scale-pop' }),
      ],
    }),
  },
  {
    id: 'peach-counter-calendar',
    name: '2,000,000 Views Counter, Flip Calendar & Hourglass',
    nameUr: '2 ملین ویوز کاؤنٹر اور فلپ کیلنڈر',
    category: 'branding',
    tone: 'light',
    tags: ['ref9', 'peach', '2000000', 'views', 'calendar', 'hourglass', 'months', 'social', 'viral'],
    description: 'Warm sunlit case-study metrics slide with rolling 2,000,000 orange counter, white "02 months" pill, flipping desk calendar, hourglass & social icons.',
    descriptionUr: 'چلتا ہوا 2,000,000 ویوز کاؤنٹر، 02 months پِل، فلپ کیلنڈر، ریت گھڑی اور سوشل آئیکنز۔',
    previewAccent: '#F97316',
    previewBg: '#F4E6D6',
    buildDefaultConfig: () => ({
      templateId: 'peach-counter-calendar',
      aspect: '9:16',
      duration: 5.5,
      bgColor: '#F6ECE1',
      bgColor2: '#E4C19E',
      transparentBg: false,
      accentColor: '#F97316',
      gridStyle: 'square-grid',
      gridOpacity: 0.25,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('views', 'Rolling Big Counter', '2,000,000', { font: 'jakarta', bold: true, fontSize: 0.105, color: '#F97316', x: 0.45, y: 0.345, appearAt: 0.15, animation: 'count-up', role: 'counter' }),
        tEl('views-lbl', 'Italic Metric Label', 'views', { font: 'playfair', italic: true, bold: false, fontSize: 0.056, color: '#52525B', x: 0.67, y: 0.395, appearAt: 0.5 }),
        tEl('pill-num', 'Duration Badge Number', '02', { font: 'jakarta', bold: true, fontSize: 0.078, color: '#F97316', x: 0.33, y: 0.485, appearAt: 0.25 }),
        tEl('pill-unit', 'Duration Badge Unit', 'months', { font: 'playfair', italic: true, bold: false, fontSize: 0.042, color: '#71717A', x: 0.46, y: 0.485, appearAt: 0.35 }),
      ],
      visuals: [
        vEl('hourglass', 'Right Hourglass Subject', 'glass-hourglass', { x: 0.72, y: 0.48, scale: 0.34, shadowStrength: 0.45 }),
      ],
    }),
  },
  {
    id: 'peach-winding-road',
    name: 'Winding Orange S-Road & Location Pin',
    nameUr: 'مڑتی ہوئی اورنج سڑک اور لوکیشن پن',
    category: 'branding',
    tone: 'light',
    tags: ['ref9', 'peach', 'road', 'map', '30 minutes', 'norwich', 'pin', 'ribbon', 'travel'],
    description: 'Sunlit apricot background with a winding S-curve highway animating from soft gray to vibrant orange with dashed connector & location pin.',
    descriptionUr: 'سن لائٹ پیچ کینوس پر گرے سے اورنج ہوتی ہوئی بل کھاتی سڑک اور لوکیشن پن۔',
    previewAccent: '#F97316',
    previewBg: '#F4E6D6',
    buildDefaultConfig: () => ({
      templateId: 'peach-winding-road',
      aspect: '9:16',
      duration: 4.5,
      bgColor: '#F6ECE1',
      bgColor2: '#E5C4A1',
      transparentBg: false,
      accentColor: '#F97316',
      gridStyle: 'window-shadow',
      gridOpacity: 0.6,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('time-num', 'Bold Distance / Time', '30', { font: 'jakarta', bold: true, fontSize: 0.092, color: '#18181B', x: 0.31, y: 0.315, appearAt: 0.15 }),
        tEl('time-unit', 'Italic Unit', 'minutes', { font: 'playfair', italic: true, bold: false, fontSize: 0.088, color: '#27272A', x: 0.61, y: 0.315, appearAt: 0.3 }),
        tEl('city', 'Pinned City Name', 'Norwich', { font: 'jakarta', bold: false, fontSize: 0.044, color: '#27272A', x: 0.38, y: 0.445, appearAt: 0.65 }),
      ],
      visuals: [],
    }),
  },
  {
    id: 'peach-gold-frame',
    name: 'Ornate Gold Frame & Blurred Depth Finale',
    nameUr: 'گولڈ فریم اور بلرڈ ڈیپتھ فائنل',
    category: 'branding',
    tone: 'light',
    tags: ['ref9', 'peach', 'gold frame', 'eiffel', 'viral', 'proof', 'depth', 'sunlight'],
    description: 'Warm sunlit backdrop with ornate gold picture frame (replaceable with your own photo!), blurred corner frame reflections & "to go viral." finish.',
    descriptionUr: 'سن لائٹ پیچ بیک گراؤنڈ پر سنہری فریم (جس میں آپ اپنی تصویر لگا سکتے ہیں) اور بلرڈ کارنر ڈیپتھ۔',
    previewAccent: '#D97706',
    previewBg: '#F4E6D6',
    buildDefaultConfig: () => ({
      templateId: 'peach-gold-frame',
      aspect: '9:16',
      duration: 5.0,
      bgColor: '#F6ECE1',
      bgColor2: '#E4C19E',
      transparentBg: false,
      accentColor: '#D97706',
      gridStyle: 'window-shadow',
      gridOpacity: 0.65,
      showDecor: true,
      speed: 1,
      texts: [
        tEl('lead', 'Top Proof Statement', 'So this is proof', { font: 'jakarta', bold: false, fontSize: 0.056, color: '#18181B', x: 0.5, y: 0.295, appearAt: 0.15 }),
        tEl('sub', 'Subtitle Line', "that you don't need to be in the city", { font: 'jakarta', bold: false, fontSize: 0.032, color: '#3F3F46', x: 0.5, y: 0.34, appearAt: 0.45 }),
        tEl('punch-a', 'Closing Line 1', 'to go', { font: 'jakarta', bold: true, fontSize: 0.088, color: '#18181B', x: 0.25, y: 0.77, align: 'left', appearAt: 1.4 }),
        tEl('punch-b', 'Closing Italic Accent', 'viral.', { font: 'playfair', italic: true, bold: false, fontSize: 0.105, color: '#18181B', x: 0.25, y: 0.835, align: 'left', appearAt: 1.75 }),
      ],
      visuals: [
        vEl('frame', 'Ornate Gold Frame / Custom Photo', 'gold-frame-photo', { x: 0.5, y: 0.54, scale: 0.54, rotation: 4, shadowStrength: 0.55, animation: 'scale-pop' }),
      ],
    }),
  },
];

export function getMinimalTemplateById(id: MinimalTemplateId): MinimalTemplateDefinition {
  return MINIMAL_TEMPLATES.find((t) => t.id === id) ?? MINIMAL_TEMPLATES[0];
}

export function createDefaultMinimalScene(
  templateId: MinimalTemplateId = 'orbital-product'
): MinimalTemplateSceneConfig {
  const cfg = getMinimalTemplateById(templateId).buildDefaultConfig();
  cfg.decors = buildDefaultDecorForLayout(cfg);
  return cfg;
}

export function getMinimalCanvasDims(aspect: MinimalAspect): { width: number; height: number } {
  if (aspect === '16:9') return { width: 1920, height: 1080 };
  if (aspect === '1:1') return { width: 1080, height: 1080 };
  return { width: 1080, height: 1920 };
}

export function getFullProjectDuration(project: MinimalFullTemplateProject): number {
  return Number(
    project.scenes.reduce((acc, sc) => acc + Math.max(1, sc.duration), 0).toFixed(2)
  );
}

/** Helper to construct a customized beat/scene inside a full 30–60s video template */
function makeScene(
  index: number,
  layoutId: MinimalTemplateId,
  label: string,
  duration: number,
  transitionIn: MinimalSceneTransition,
  overrides?: {
    texts?: Record<string, string>;
    accentColor?: string;
    bgColor?: string;
    bgColor2?: string;
    prop?: MinimalBuiltInPropId;
  }
): MinimalVideoScene {
  const cfg = createDefaultMinimalScene(layoutId);
  cfg.duration = duration;
  if (overrides?.accentColor) cfg.accentColor = overrides.accentColor;
  if (overrides?.bgColor) cfg.bgColor = overrides.bgColor;
  if (overrides?.bgColor2) cfg.bgColor2 = overrides.bgColor2;
  if (overrides?.texts) {
    cfg.texts = cfg.texts.map((t) =>
      overrides.texts && overrides.texts[t.id] !== undefined
        ? { ...t, text: overrides.texts[t.id] }
        : t
    );
  }
  if (overrides?.prop && cfg.visuals.length > 0) {
    cfg.visuals[0] = { ...cfg.visuals[0], builtInProp: overrides.prop };
  }
  // Rebuild editable decor/shape/dot layers using the final overridden colors & labels
  cfg.decors = buildDefaultDecorForLayout(cfg);
  return {
    id: `sc_${index + 1}_${layoutId}`,
    label,
    duration,
    transitionIn,
    transitionDuration: transitionIn === 'hard-cut' ? 0.15 : 0.45,
    sceneConfig: cfg,
  };
}

function defineFullTemplate(spec: {
  id: string;
  name: string;
  nameUr: string;
  category: MinimalTemplateCategory;
  tone: MinimalTemplateTone;
  tags: string[];
  description: string;
  descriptionUr: string;
  isReferencePack?: boolean;
  scenes: () => MinimalVideoScene[];
}): MinimalFullTemplateDefinition {
  const sample = spec.scenes();
  const totalSec = Math.round(sample.reduce((s, x) => s + x.duration, 0));
  const durationBucket: MinimalDurationBucket = totalSec >= 50 ? '55-60s' : '30-45s';
  return {
    id: spec.id,
    name: spec.name,
    nameUr: spec.nameUr,
    category: spec.category,
    tone: spec.tone,
    durationBucket,
    durationSec: totalSec,
    sceneCount: sample.length,
    isReferencePack: spec.isReferencePack,
    tags: [
      ...spec.tags,
      durationBucket,
      `${totalSec}s`,
      `${sample.length} scenes`,
      ...(spec.isReferencePack ? ['reference', 'exact match', 'ref pack'] : []),
    ],
    description: spec.description,
    descriptionUr: spec.descriptionUr,
    buildProject: () => ({
      fullTemplateId: spec.id,
      name: spec.name,
      nameUr: spec.nameUr,
      aspect: '9:16',
      transparentBg: false,
      speed: 1,
      scenes: spec.scenes(),
    }),
  };
}

/**
 * 29 COMPLETELY UNIQUE, NON-REPEATING FULL-LENGTH MINIMAL VIDEO TEMPLATES
 * - 9 Exact-Match Reference Video Full Templates (Deeply analyzed from all 9 uploaded videos!)
 * - 12 Full Reels (30s to 45s) + 8 Full 1-Minute Shorts (55s to 60s)
 * Every single scene and every single text/visual element inside every scene is 100% editable & replaceable.
 */
export const MINIMAL_FULL_TEMPLATES: MinimalFullTemplateDefinition[] = [
  // =========================================================================
  // REFERENCE PACK: 9 EXACT-MATCH FULL TEMPLATES FROM ALL 9 UPLOADED VIDEOS
  // =========================================================================
  defineFullTemplate({
    id: 'ref-01-editorial-collage-36s',
    name: 'Ref 01 · Editorial Phone Collage & Asset Pack',
    nameUr: 'ریف 01 · ایڈیٹوریل فون کولاج اور ایسٹ پیک (36s)',
    category: 'agency',
    tone: 'light',
    isReferencePack: true,
    tags: ['ref 1', 'collage', 'phones', 'linen', 'coral', 'cream', 'assets', 'pack', 'minimalist'],
    description: 'Exact match to Video 1: 3-phone parallax linen showcase, warm cream/coral kinetic word snaps, sliding dark macOS asset grids, and bold CTA.',
    descriptionUr: 'ویڈیو 1 کی سیم ٹو سیم ٹیمپلیٹ: 3 فلوٹنگ ایڈیٹوریل فون کارڈز، کریم/کورل ورڈ پاپس اور ڈارک ایسٹ فولڈر شوکیس۔',
    scenes: () => [
      makeScene(0, 'editorial-phone-collage', '01 · 3-Phone Parallax Hook', 5.0, 'hard-cut'),
      makeScene(1, 'kinetic-color-pop', '02 · Cream-to-Coral Snap', 3.5, 'zoom-punch', {
        texts: { 'word-a': 'TODAY', 'word-b': 'FULL PACK' },
      }),
      makeScene(2, 'editorial-phone-collage', '03 · Minimal Visuals Preview', 4.5, 'whip-left', {
        texts: { 'card1-title': 'visually appealing', 'card2-title': 'Tons of', 'card2-sub': 'minimal assets' },
      }),
      makeScene(3, 'dark-asset-grid', '04 · Backgrounds Folder', 4.5, 'whip-up', {
        texts: { label: 'backgrounds', sub: 'Window Shadows · Linen · Studio Light' },
      }),
      makeScene(4, 'dark-asset-grid', '05 · Grid Elements Folder', 4.5, 'whip-left', {
        texts: { label: 'grid elements', sub: 'Viewfinders · Dot Matrices · Arrows' },
        prop: 'brass-compass',
      }),
      makeScene(5, 'dark-asset-grid', '06 · Cutout Props Folder', 4.5, 'whip-left', {
        texts: { label: '3D elements', sub: 'Money Briefcase · Eyeball · Props' },
        prop: 'cash-rolls',
      }),
      makeScene(6, 'kinetic-color-pop', '07 · Comment & Follow CTA', 4.5, 'flash-black', {
        texts: { 'word-a': 'COMMENT', 'word-b': 'FOLLOW +' },
      }),
      makeScene(7, 'viewfinder-silhouette', '08 · Creator Pack Outro', 5.0, 'crossfade', {
        texts: { lead: 'Edit in', 'italic-word': 'minimal', 'sub-bold': 'style.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'ref-02-cream-branding-secret-40s',
    name: 'Ref 02 · Cream Graph-Paper Branding Secret',
    nameUr: 'ریف 02 · کریم گراف پیپر برانڈنگ سیکرٹ (40s)',
    category: 'branding',
    tone: 'light',
    isReferencePack: true,
    tags: ['ref 2', 'padlock', 'boxing gloves', 'masks', 'indifference', 'clock', 'basket', 'chain', 'cream', 'branding'],
    description: 'Exact match to Video 2: Silver padlock, hanging boxing gloves, pitch-black smiling masks + red "indifference", spinning wall clock, shopping basket, chrome chain & glowing "FOLLOW ME".',
    descriptionUr: 'ویڈیو 2 کی سیم ٹو سیم ٹیمپلیٹ: سلور تالا، باکسنگ گلوز، بلیک ماسکس، گھومتی گھڑی، باسکٹ اور کروم چین۔',
    scenes: () => [
      makeScene(0, 'cream-grid-spotlight', '01 · Silver Padlock Secret', 5.0, 'hard-cut', {
        prop: 'padlock-silver',
      }),
      makeScene(1, 'cream-grid-spotlight', '02 · Boxing Gloves Challenge', 5.0, 'whip-left', {
        prop: 'boxing-gloves',
        texts: {
          'top-italic': 'Your biggest',
          'top-bold': 'challenge',
          'bot-bold': "isn't your direct competitor",
          'sub-note': "Your biggest challenge isn't your direct competitor — it's the public's indifference.",
        },
      }),
      makeScene(2, 'dark-masks-indifference', '03 · Public Indifference Masks', 4.5, 'flash-black', {
        texts: { setup: "it's the public's", punch: 'indifference' },
      }),
      makeScene(3, 'clock-ring-countdown', '04 · Spinning Wall Clock', 5.5, 'zoom-punch'),
      makeScene(4, 'cream-grid-spotlight', '05 · Quick Emotional Basket', 5.0, 'whip-left', {
        prop: 'shopping-basket',
        texts: {
          'top-italic': 'They make',
          'top-bold': 'quick',
          'bot-bold': 'emotional decisions',
          'sub-note': 'Driven more by instinct and feeling than logic or feature spreadsheets.',
        },
      }),
      makeScene(5, 'cream-grid-spotlight', '06 · Chrome Chain Emotional Pull', 5.5, 'whip-up', {
        prop: 'chain-link',
        texts: {
          'top-italic': 'The goal of',
          'top-bold': 'Branding is to',
          'bot-bold': 'create strong emotional pull',
          'sub-note': 'Make people feel connected, understood, and inspired to choose you over anyone else.',
        },
      }),
      makeScene(6, 'dark-masks-indifference', '07 · Break Through Apathy', 4.5, 'flash-black', {
        texts: { setup: 'to break through', punch: 'the apathy' },
      }),
      makeScene(7, 'kinetic-glow-word', '08 · Glowing FOLLOW ME Outro', 5.0, 'crossfade', {
        accentColor: '#FFFFFF',
        texts: { word: 'FOLLOW ME' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'ref-03-brain-system-split-34s',
    name: 'Ref 03 · System 1 vs System 2 Brain Split',
    nameUr: 'ریف 03 · سسٹم 1 بمقابلہ سسٹم 2 برین اسپلٹ (34s)',
    category: 'mindset',
    tone: 'light',
    isReferencePack: true,
    tags: ['ref 3', 'brain', 'system 1', 'system 2', 'modes', 'fast', 'deliberate', 'amber', 'psychology'],
    description: 'Exact match to Video 3: Iconic "Our b[🧠]in operate in two distinct Modes" opener panning smoothly into System 1 (fast, automatic, unconscious) and System 2 (deliberate, conscious, effort).',
    descriptionUr: 'ویڈیو 3 کی سیم ٹو سیم ٹیمپلیٹ: لفظ brain کے درمیان دماغ اور سسٹم 1 و سسٹم 2 کے اورنج ڈایاگرام۔',
    scenes: () => [
      makeScene(0, 'brain-word-split', '01 · Our Brain Two Modes Hook', 5.5, 'hard-cut'),
      makeScene(1, 'system-callout-panel', '02 · System 1 Fast & Auto', 6.5, 'whip-left', {
        texts: { title: 'System 1', b1: '· fast', b2: '· automatic', b3: '· unconscious' },
      }),
      makeScene(2, 'system-callout-panel', '03 · System 2 Deliberate Effort', 6.5, 'slide-right', {
        texts: { title: 'System 2', b1: '· deliberate', b2: '· conscious', b3: '· effort' },
      }),
      makeScene(3, 'radar-mindset', '04 · Decision Trigger Shift', 5.0, 'zoom-punch', {
        accentColor: '#F59E0B',
        texts: { line1: '95% OF DECISIONS', line2: 'START IN SYSTEM 1' },
      }),
      makeScene(4, 'system-callout-panel', '05 · System 1 Marketing Rule', 5.5, 'whip-left', {
        texts: { title: 'Attention', b1: '· visual hook', b2: '· instant clarity', b3: '· zero friction' },
      }),
      makeScene(5, 'brain-word-split', '06 · Master Both Modes Outro', 5.0, 'crossfade', {
        texts: { kicker: 'Design for', 'sub-left': 'both human thinking', 'sub-accent': 'Systems' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'ref-04-forex-film-strip-56s',
    name: 'Ref 04 · Forex & Trading Editorial Film Strip',
    nameUr: 'ریف 04 · فاریکس اور ٹریڈنگ فلم اسٹرپ (56s)',
    category: 'luxury',
    tone: 'dark',
    isReferencePack: true,
    tags: ['ref 4', 'forex', 'trading', 'trillions', 'gambling', 'dice', 'patience', 'structure', 'candles', 'supply', 'demand', '56s'],
    description: 'Exact match to Video 4 (full 56s 12-scene reel): Cash rolls, red mystery traders, casino dice, hourglass hand, Rubik cube, rising red badge, coin hands, laptop chart, green/red candlesticks & dollar-head trader.',
    descriptionUr: 'ویڈیو 4 کی سیم ٹو سیم 56 سیکنڈ اور 12 سینز کی فل ویڈیو: کیش رولز، ڈائس، ریت گھڑی، روبکس کیوب، کینڈلز اور ڈالر ٹریڈر۔',
    scenes: () => [
      makeScene(0, 'forex-film-light', '01 · Forex Moves Trillions', 4.5, 'hard-cut', {
        prop: 'cash-rolls',
        texts: { kicker: 'forex moves', punch: 'trillions', quote: 'Every single day across global liquidity sessions.' },
      }),
      makeScene(1, 'forex-film-noir', '02 · Why Traders Lose', 5.0, 'flash-black', {
        prop: 'suit-silhouette',
        texts: { kicker: 'But', punch: 'traders', sub: 'lose', 'bottom-lead': "Because they don't understand", 'bottom-punch': 'Price' },
      }),
      makeScene(2, 'forex-film-light', '03 · Not Gambling Dice', 4.5, 'whip-left', {
        prop: 'casino-dice',
      }),
      makeScene(3, 'forex-film-light', '04 · Patience Hourglass Hand', 5.0, 'whip-up', {
        prop: 'hourglass-hand',
        texts: { kicker: "It's", punch: 'Patience', quote: '"The stock market transfers money from the impatient to the patient." — Warren Buffett' },
      }),
      makeScene(4, 'forex-film-light', '05 · Market Structure Cube', 4.5, 'whip-left', {
        prop: 'rubiks-cube',
        texts: { kicker: 'and', punch: 'Structure', quote: 'Trade what you see, not what you think.' },
      }),
      makeScene(5, 'forex-film-noir', '06 · Price Moves Arrow Badge', 4.5, 'flash-black', {
        prop: 'upward-badge',
        texts: { kicker: 'price', punch: 'Moves from', sub: 'imbalance', 'bottom-lead': 'When supply and demand shift', 'bottom-punch': 'AF24E' },
      }),
      makeScene(6, 'forex-film-noir', '07 · Supply to Demand Coins', 5.0, 'zoom-punch', {
        prop: 'coin-hands',
        texts: { kicker: 'from', punch: 'Supply', sub: 'to', 'bottom-lead': 'pure institutional', 'bottom-punch': 'Demand' },
      }),
      makeScene(7, 'forex-film-light', '08 · Drop The Indicators', 4.5, 'whip-up', {
        prop: 'chart-laptop',
        texts: { kicker: 'drop the', punch: 'Indicators', quote: 'Price is the only indicator that never lies. Everything else is a derivative.' },
      }),
      makeScene(8, 'candlestick-editorial', '09 · Read The Candles', 5.0, 'whip-up'),
      makeScene(9, 'forex-film-light', '10 · Keep It Simple Chart', 4.5, 'whip-up', {
        prop: 'chart-laptop',
        texts: { kicker: 'keep it', punch: 'Simple', quote: '"Simplicity is the ultimate sophistication." — Leonardo da Vinci' },
      }),
      makeScene(10, 'forex-film-noir', '11 · Consistency Dollar Trader', 4.5, 'flash-black', {
        prop: 'dollar-trader',
        texts: { kicker: "that's where", punch: 'Consistency', sub: 'lives', 'bottom-lead': 'Deeply ingrained daily', 'bottom-punch': 'Habits' },
      }),
      makeScene(11, 'noir-crimson-punch', '12 · Disciplined Edge Outro', 4.5, 'crossfade', {
        texts: { kicker: 'master price action,', punch: 'stay disciplined.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'ref-05-kinetic-cooking-mastery-36s',
    name: 'Ref 05 · Kinetic Cooking & Editing Mastery',
    nameUr: 'ریف 05 · کائنیٹک کوکنگ اور ایڈیٹنگ ماسٹری (36s)',
    category: 'mindset',
    tone: 'accent',
    isReferencePack: true,
    tags: ['ref 5', 'editing', 'cooking', 'kinetic', 'clocks', 'soup', 'flames', 'master it', 'mint', 'underline'],
    description: 'Exact match to Video 5: Bold white "Editing is", pitch-black neon glow "cooking", floating clocks, steel-blue "something missing", steaming soup bowls, glowing "master it", emerald flames & mint blue-underline finish.',
    descriptionUr: 'ویڈیو 5 کی سیم ٹو سیم ٹیمپلیٹ: نیون گلو cooking، فلوٹنگ گھڑیاں، سوپ باؤلز، چمکتے شعلے اور نیلی انڈرلائن۔',
    scenes: () => [
      makeScene(0, 'kinetic-floating-props', '01 · Editing Is Like...', 3.5, 'hard-cut', {
        texts: { line1: 'Editing', line2: 'is like' },
        prop: 'wall-clock',
      }),
      makeScene(1, 'kinetic-glow-word', '02 · Neon Glow Cooking', 3.5, 'flash-black', {
        accentColor: '#38BDF8',
        texts: { word: 'cooking' },
      }),
      makeScene(2, 'kinetic-floating-props', '03 · Floating Clocks Perfect', 4.5, 'whip-up', {
        prop: 'wall-clock',
        accentColor: '#09090B',
        texts: { line1: "it doesn't", line2: 'turn out perfect' },
      }),
      makeScene(3, 'kinetic-underline-card', '04 · Steel Blue Something Missing', 4.5, 'whip-left', {
        bgColor: '#3B82A6',
        bgColor2: '#2F6F90',
        accentColor: '#FFFFFF',
        texts: { line1: "There's always", line2: 'something missing' },
      }),
      makeScene(4, 'kinetic-floating-props', '05 · Same Dish Everyday Bowls', 5.0, 'zoom-punch', {
        prop: 'soup-bowl',
        accentColor: '#16A34A',
        texts: { line1: 'keep making', line2: 'everyday' },
      }),
      makeScene(5, 'kinetic-glow-word', '06 · Mint Glow Master It', 4.0, 'flash-black', {
        accentColor: '#34D399',
        texts: { word: 'master it' },
      }),
      makeScene(6, 'kinetic-floating-props', '07 · Emerald Flames Punch', 5.0, 'whip-left', {
        bgColor: '#2D936C',
        bgColor2: '#1F7A57',
        accentColor: '#DC2626',
        prop: 'flame-icon',
        texts: { line1: "this isn't just", line2: 'cooking' },
      }),
      makeScene(7, 'kinetic-underline-card', '08 · Mint Applies To Everything', 6.0, 'crossfade', {
        bgColor: '#B7DDD1',
        bgColor2: '#A3D2C3',
        accentColor: '#0284C7',
        texts: { line1: 'it applies to', line2: 'everything' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'ref-06-cobalt-editorial-posters-36s',
    name: 'Ref 06 · Cobalt Blue Editorial Poster Series',
    nameUr: 'ریف 06 · کوبالٹ بلیو ایڈیٹوریل پوسٹرز (36s)',
    category: 'luxury',
    tone: 'light',
    isReferencePack: true,
    tags: ['ref 6', 'cobalt', 'blue', 'butterfly', 'flowers', 'dandelion', 'time', 'hourglass', 'poster', 'shadow'],
    description: 'Exact match to Video 6: Studio white posters with sunlight shadows, monumental cobalt condensed typography, morpho butterfly, dandelion puff with blue clouds & tilted copper glass hourglass.',
    descriptionUr: 'ویڈیو 6 کی سیم ٹو سیم ٹیمپلیٹ: نیلی تتلی BUTTERFLY، سفید ڈینڈیلائن FLOWERS اور ریت گھڑی TIME پوسٹرز۔',
    scenes: () => [
      makeScene(0, 'cobalt-editorial-poster', '01 · Chasing Butterfly Poster', 6.0, 'hard-cut'),
      makeScene(1, 'cobalt-dandelion-poster', '02 · Dandelion Flowers Poster', 6.0, 'whip-up'),
      makeScene(2, 'cobalt-hourglass-poster', '03 · There Is No Time Left', 6.0, 'whip-up'),
      makeScene(3, 'cobalt-editorial-poster', '04 · Freedom & Transformation', 6.0, 'zoom-punch', {
        prop: 'white-daisy',
        texts: {
          eyebrow: 'EMBRACE',
          giant: 'CHANGE',
          'note-tr': 'MINIMAL DESIGN TURNS EVERY FRAME INTO A GALLERY PRINT.',
          'note-bl': 'HIGH CONTRAST COBALT TYPE OVER PURE STUDIO LIGHT.',
        },
      }),
      makeScene(4, 'cobalt-dandelion-poster', '05 · Create Without Noise', 6.0, 'whip-left', {
        texts: {
          giant: 'CLARITY',
          'note-br': 'STRIP AWAY DISTRACTION UNTIL ONLY PURE EMOTION REMAINS.',
        },
      }),
      makeScene(5, 'cobalt-hourglass-poster', '06 · Make Every Second Count', 6.0, 'crossfade', {
        texts: {
          'top-kicker': 'START BEFORE',
          giant: 'NOW',
          'bot-right': 'COUNTS.',
        },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'ref-07-fintech-app-promo-42s',
    name: 'Ref 07 · Fintech App Motion Promo (SadaPay Style)',
    nameUr: 'ریف 07 · فن ٹیک ایپ موشن پرومو (سادہ پے اسٹائل · 42s)',
    category: 'agency',
    tone: 'light',
    isReferencePack: true,
    tags: ['ref 7', 'sadapay', 'fintech', 'pakistan', 'banking', 'mint', 'coral', 'app', 'promo', 'phones'],
    description: 'Exact match to Video 7: Concentric orbital bank emblem, giant "NO" branches/paperwork tiles, Rs. 409 mint/coral Bento card, transfer pill, 4-phone cross frame, and coral circle "Reimagined" wipe.',
    descriptionUr: 'ویڈیو 7 کی سیم ٹو سیم ٹیمپلیٹ: آربٹل کریسنٹ، NO برانچز ٹائلز، Rs. 409 کارڈ، 4-فون کراس اور کورل سرکل وائپ۔',
    scenes: () => [
      makeScene(0, 'fintech-orbital-ring', '01 · Orbital Banking Opener', 5.0, 'hard-cut'),
      makeScene(1, 'fintech-no-cards', '02 · No Branches / No Paperwork', 5.0, 'zoom-punch'),
      makeScene(2, 'fintech-bento-card', '03 · Mint-Coral Balance Card', 6.0, 'whip-left'),
      makeScene(3, 'fintech-four-phones', '04 · 4-Phone Cross Showcase', 5.5, 'zoom-punch'),
      makeScene(4, 'kinetic-color-pop', '05 · Simple · Fast · Modern', 4.5, 'whip-up', {
        bgColor: '#FFFFFF',
        bgColor2: '#FB7185',
        texts: { 'word-a': 'simple.', 'word-b': 'FAST.' },
      }),
      makeScene(5, 'fintech-bento-card', '06 · Instant Send & Request', 5.5, 'whip-left', {
        texts: { balance: 'Rs. 14,850', recipient: 'ALI HASSAN', 'transfer-amt': 'Rs. 5,000' },
      }),
      makeScene(6, 'fintech-four-phones', '07 · Built for Modern Gen', 5.0, 'slide-right', {
        texts: { line1: 'Simple, fast and', line2: 'made for modern life' },
      }),
      makeScene(7, 'fintech-coral-wipe', '08 · Banking Reimagined Wipe', 5.5, 'crossfade'),
    ],
  }),

  defineFullTemplate({
    id: 'ref-08-bento-os-dashboard-38s',
    name: 'Ref 08 · Bento Smart OS Dashboard Camera Pan',
    nameUr: 'ریف 08 · بینٹو سمارٹ OS ڈیش بورڈ کیمرہ پین (38s)',
    category: 'agency',
    tone: 'light',
    isReferencePack: true,
    tags: ['ref 8', 'bento', 'apple', 'widgets', 'dashboard', 'calendar', 'battery', 'clock', 'mercedes', 'map', 'flight'],
    description: 'Exact match to Video 8: Full animated Apple-style Bento OS grid panning smoothly from Daily Activity Calendar → Battery Charge → Roman Clock → Mercedes EV 250KW → GPS Map → Stuttgart-Dubai Flight → Full Reveal.',
    descriptionUr: 'ویڈیو 8 کی سیم ٹو سیم ٹیمپلیٹ: کیلنڈر، بیٹری، رومن گھڑی، مرسڈیز EV چارجنگ، GPS میپ اور فلائٹ وجیٹس پر لائیو کیمرہ پین۔',
    scenes: () => [
      makeScene(0, 'bento-os-dashboard', '01 · Calendar & Battery Pan', 6.5, 'hard-cut'),
      makeScene(1, 'bento-os-dashboard', '02 · Clock & EV Supercharge', 6.5, 'crossfade', {
        accentColor: '#22C55E',
        texts: { 'car-name': 'Mercedes-Benz', 'flight-from': 'Stuttgart', 'flight-to': 'Dubai', caller: 'Mom' },
      }),
      makeScene(2, 'bento-os-dashboard', '03 · GPS Route & Next Flight', 6.5, 'crossfade', {
        accentColor: '#3B82F6',
        texts: { 'car-name': 'Porsche Taycan', 'flight-from': 'London', 'flight-to': 'Tokyo', caller: 'Studio' },
      }),
      makeScene(3, 'bento-os-dashboard', '04 · Live Call & Sync Reveal', 6.5, 'crossfade', {
        accentColor: '#10B981',
        texts: { 'car-name': 'Mercedes-Benz', 'flight-from': 'Karachi', 'flight-to': 'Dubai', caller: 'Team Lead' },
      }),
      makeScene(4, 'bento-os-dashboard', '05 · Full Bento Grid Hero', 7.0, 'zoom-punch'),
      makeScene(5, 'kinetic-glow-word', '06 · Minimal Monogram Outro', 5.0, 'flash-black', {
        accentColor: '#FFFFFF',
        texts: { word: 'OS · 26' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'ref-09-peach-viral-case-study-44s',
    name: 'Ref 09 · Warm Peach Viral Case Study',
    nameUr: 'ریف 09 · وارم پیچ وائرل کیس اسٹڈی (44s)',
    category: 'branding',
    tone: 'light',
    isReferencePack: true,
    tags: ['ref 9', 'peach', 'cafe', 'restaurant', '2000000', 'views', 'calendar', 'village', 'norwich', 'road', 'gold frame', 'viral'],
    description: 'Exact match to Video 9: Warm apricot sunlight shadows, miniature corner cafe with pin, 2,000,000 rolling views + flip calendar, orange drag box, city → village hill, winding S-road & ornate gold frame.',
    descriptionUr: 'ویڈیو 9 کی سیم ٹو سیم ٹیمپلیٹ: منی کیفے، 2,000,000 ویوز کاؤنٹر، فلپ کیلنڈر، شہر تا گاؤں، اورنج روڈ اور سنہری فریم۔',
    scenes: () => [
      makeScene(0, 'peach-cafe-ribbon', '01 · Tiny Restaurant Cafe Hook', 5.5, 'hard-cut'),
      makeScene(1, 'peach-counter-calendar', '02 · 2,000,000 Views & Flip Calendar', 6.5, 'whip-left'),
      makeScene(2, 'compass-cursor-box', '03 · Cursor Drag Wild Part', 4.5, 'whip-up', {
        bgColor: '#F6ECE1',
        bgColor2: '#E4C19E',
        accentColor: '#F97316',
        texts: { 'box-text': "Here's the wild part" },
        prop: 'lightbulb',
      }),
      makeScene(3, 'peach-cafe-ribbon', '04 · Not In A Big City Skyline', 5.0, 'whip-up', {
        prop: 'city-skyline',
        texts: { headline: "It isn't in a big city", sub: 'zero downtown foot traffic...' },
      }),
      makeScene(4, 'peach-cafe-ribbon', '05 · Sunlit Village Hill Island', 5.5, 'whip-up', {
        prop: 'village-hill',
        texts: { headline: "It's a tiny village", sub: 'surrounded by open fields' },
      }),
      makeScene(5, 'peach-winding-road', '06 · 30 Minutes Winding Road', 5.5, 'whip-left'),
      makeScene(6, 'peach-gold-frame', '07 · Ornate Gold Frame Proof', 6.0, 'zoom-punch'),
      makeScene(7, 'peach-gold-frame', '08 · Go Viral Anywhere Outro', 5.5, 'crossfade', {
        texts: { lead: 'Story beats location', sub: 'every single time on social media', 'punch-a': 'make it', 'punch-b': 'viral.' },
      }),
    ],
  }),

  // =========================================================================
  // PART A: 12 FULL-LENGTH 30s – 45s MINIMAL VIDEO TEMPLATES
  // =========================================================================
  defineFullTemplate({
    id: 'branding-imperfection-38s',
    name: 'The Branding Imperfection Secret',
    nameUr: 'برانڈنگ سیکرٹ فل ویڈیو (38s)',
    category: 'branding',
    tone: 'light',
    tags: ['coffee', 'branding', 'secret', 'imperfection', 'white', 'editorial', 'ring', 'bean'],
    description: 'Complete 8-scene minimal brand storytelling reel from orbital coffee hook to selection-box finale.',
    descriptionUr: '8 سینز پر مشتمل مکمل برانڈنگ اسٹوری ویڈیو — آربٹل کپ سے سلیکشن باکس فائنل تک۔',
    scenes: () => [
      makeScene(0, 'orbital-product', '01 · Hook Spotlight', 5.0, 'hard-cut'),
      makeScene(1, 'overhead-caption', '02 · Perfection Trap', 5.5, 'whip-left'),
      makeScene(2, 'graph-specimen', '03 · Endearing Flaw', 5.5, 'whip-left'),
      makeScene(3, 'noir-crimson-punch', '04 · Pattern Interrupt', 3.5, 'flash-black'),
      makeScene(4, 'eyeball-pointer', '05 · Fresh Perspective', 4.5, 'whip-up', {
        texts: { 'top-bold': 'People remember', 'top-italic': 'the human detail', 'sub-ways': 'not robotic polish' },
      }),
      makeScene(5, 'dotted-halo-idea', '06 · Core Insight', 4.5, 'zoom-punch', {
        texts: { line1a: 'One tiny', line1b: 'flaw', line2: 'Makes you unforgettable' },
      }),
      makeScene(6, 'bounding-box-finale', '07 · Brand Beauty Mark', 5.0, 'whip-left'),
      makeScene(7, 'viewfinder-silhouette', '08 · Closing Signature', 4.5, 'crossfade', {
        texts: { lead: 'Build a', 'italic-word': 'human', 'sub-bold': 'brand.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'client-magnet-mindset-42s',
    name: 'Stop Chasing Clients Mindset',
    nameUr: 'کلائنٹس مائنڈ سیٹ فل ویڈیو (42s)',
    category: 'mindset',
    tone: 'dark',
    tags: ['clients', 'magnifying', 'spotlight', 'mindset', 'brain', '3x3', 'mosaic', 'polarity'],
    description: '9-scene minimalist reel taking viewers from magnifying-glass problem hook through volumetric spotlight to polarity flip.',
    descriptionUr: '9 سینز کی مکمل ویڈیو — میگنیفائنگ گلاس، ریڈار مائنڈ سیٹ، اسپاٹ لائٹ اور 3x3 شوکیس گرڈ۔',
    scenes: () => [
      makeScene(0, 'magnifying-lens', '01 · Magnifier Hook', 5.0, 'hard-cut'),
      makeScene(1, 'radar-mindset', '02 · Shift Mindset', 4.5, 'zoom-punch'),
      makeScene(2, 'spotlight-fall', '03 · Stop Chasing', 5.0, 'flash-black'),
      makeScene(3, 'brutal-truth-topdown', '04 · Brutal Truth', 4.5, 'whip-up', {
        texts: { kicker1: 'DESPERATION', kicker2: 'REPELS', giant: 'CLIENTS' },
      }),
      makeScene(4, 'mosaic-3x3-grid', '05 · 3x3 Portfolio Proof', 5.5, 'zoom-punch'),
      makeScene(5, 'surveillance-triad', '06 · Demand Attention', 4.5, 'whip-left', {
        texts: { headline: 'THE MARKET IS WATCHING', sub: 'Let proof speak.' },
      }),
      makeScene(6, 'polarity-flip', '07 · Polarity Flip', 5.0, 'flash-black'),
      makeScene(7, 'compass-cursor-box', '08 · Next Step Action', 4.0, 'whip-up', {
        texts: { 'box-text': 'publish your proof.' },
      }),
      makeScene(8, 'milestone-timeline-bar', '09 · Inbound Growth', 4.0, 'crossfade', {
        texts: { kicker: 'In 90 Days', headline: 'Inbound Authority', 'm1-yr': 'DAY 1', 'm1-lbl': 'Post Work', 'm2-yr': 'DAY 30', 'm2-lbl': 'Inbound DMs', 'm3-yr': 'DAY 90', 'm3-lbl': 'Booked Out' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'creator-rise-bio-45s',
    name: 'Creator Rise & Biography Reel',
    nameUr: 'کریئیٹر بائیوگرافی فل ویڈیو (45s)',
    category: 'creator',
    tone: 'accent',
    tags: ['drake', 'bio', 'creator', 'stats', '400m', '5x', 'orbit', 'discography', 'iceman', 'red card'],
    description: '9-scene documentary biography reel with red portrait card, verified stats, 5x award, $400M counter, and orbiting discography.',
    descriptionUr: '9 سینز کی ڈاکیومنٹری اسٹوری — ریڈ کارڈ، فالوورز اسٹیٹس، 5x ایوارڈ، $400M کاؤنٹر اور گھومتے کارڈز۔',
    scenes: () => [
      makeScene(0, 'color-card-portrait', '01 · Origin Red Card', 5.0, 'hard-cut'),
      makeScene(1, 'profile-metrics', '02 · Verified Reach', 5.0, 'whip-left'),
      makeScene(2, 'monumental-stat', '03 · 5x Trophy Stat', 4.5, 'zoom-punch'),
      makeScene(3, 'networth-counter', '04 · $400M Valuation', 5.0, 'slide-right'),
      makeScene(4, 'orbiting-discography', '05 · Orbiting Catalog', 6.0, 'zoom-punch'),
      makeScene(5, 'dual-opposing-cameras', '06 · Global Spotlight', 4.5, 'whip-up', {
        texts: { main: 'ICONIC', sub: 'EVERY SINGLE ERA' },
      }),
      makeScene(6, 'milestone-timeline-bar', '07 · Decade Timeline', 5.0, 'whip-left', {
        texts: { kicker: 'The Trajectory', headline: 'Decade of Dominance', 'm1-yr': '2011', 'm1-lbl': 'Breakout', 'm2-yr': '2018', 'm2-lbl': '#1 Worldwide', 'm3-yr': '2026', 'm3-lbl': 'Next Era' },
      }),
      makeScene(7, 'frost-icon-title', '08 · Next Chapter Title', 5.0, 'crossfade'),
      makeScene(8, 'viewfinder-silhouette', '09 · Closing Frame', 5.0, 'flash-black', {
        texts: { lead: 'The next', 'italic-word': 'chapter', 'sub-bold': 'begins.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'luxury-brand-psychology-40s',
    name: 'Luxury Brand Psychology Edit',
    nameUr: 'لگژری برانڈ سائیکالوجی ویڈیو (40s)',
    category: 'luxury',
    tone: 'light',
    tags: ['rolex', 'watch', 'luxury', 'ripped', 'paper', 'bank', 'sculpture', 'camera', 'daisy', 'barcode'],
    description: '8-scene luxury editorial montage blending diagonal watches, botanical sculpture, neon torn paper, and barcode macro floral.',
    descriptionUr: '8 سینز پر مشتمل لگژری کولاج — رولیکس واچ، اسکلپچر، نیون رپڈ پیپر، کیمرے اور بارکوڈ فلورل۔',
    scenes: () => [
      makeScene(0, 'diagonal-luxury', '01 · Diagonal Watch Hook', 5.0, 'hard-cut'),
      makeScene(1, 'botanical-sculpture', '02 · Talent vs Craft', 5.0, 'whip-left'),
      makeScene(2, 'ripped-paper-reveal', '03 · Neon Bank Tear', 5.5, 'zoom-punch'),
      makeScene(3, 'brutal-truth-topdown', '04 · Brutal Truth', 4.5, 'flash-black'),
      makeScene(4, 'surveillance-triad', '05 · Status Eyes', 5.0, 'whip-up'),
      makeScene(5, 'dual-opposing-cameras', '06 · Be Seen Cameras', 5.0, 'whip-left'),
      makeScene(6, 'barcode-floral-macro', '07 · Floral Work Ethic', 5.5, 'crossfade'),
      makeScene(7, 'noir-crimson-punch', '08 · Luxury Punch Out', 4.5, 'flash-black', {
        texts: { kicker: 'rareness builds', punch: 'desire.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'agency-minimal-reel-36s',
    name: 'Client Asked for a Minimal Edit',
    nameUr: 'ایجنسی منیمل ایڈٹ شوکیس (36s)',
    category: 'agency',
    tone: 'light',
    tags: ['agency', 'client', 'dialogue', 'creativity', 'eyeball', 'lightbulb', 'compass', 'viewfinder'],
    description: '8-scene agency reel starting with the viral Client/Me dialogue hook and flowing through black loupe, eyeball, lightbulb, and compass.',
    descriptionUr: '8 سینز کی کلین ایجنسی ویڈیو — کلائنٹ ڈائیلاگ سے بلیک لوپ، آنکھ، بلب اور کمپاس تک۔',
    scenes: () => [
      makeScene(0, 'client-brief-dialogue', '01 · Client Dialogue Hook', 4.5, 'hard-cut'),
      makeScene(1, 'black-magnifier-concept', '02 · Creativity Loupe', 5.0, 'whip-up'),
      makeScene(2, 'eyeball-pointer', '03 · Seeing Differently', 4.5, 'whip-left'),
      makeScene(3, 'dotted-halo-idea', '04 · Small Idea Spark', 4.5, 'zoom-punch'),
      makeScene(4, 'compass-cursor-box', '05 · Starts Progress', 4.5, 'whip-left'),
      makeScene(5, 'graph-specimen', '06 · Precision Detail', 4.5, 'whip-up', {
        texts: { 'top-script': 'Crafted', 'top-bold': 'frame by', 'bot-script': 'clean', 'bot-bold': 'frame', 'sub-note': 'Minimalism removes every distraction so your core message lands instantly.' },
      }),
      makeScene(6, 'bounding-box-finale', '07 · Designer Frame', 4.0, 'crossfade', {
        texts: { line1: 'Designed for', line2: 'instant retention', line3: 'zero visual noise' },
      }),
      makeScene(7, 'viewfinder-silhouette', '08 · Imagination Finale', 4.5, 'whip-left'),
    ],
  }),

  defineFullTemplate({
    id: 'silent-wealth-blueprint-44s',
    name: 'The Silent Wealth Blueprint',
    nameUr: 'سائلنٹ ویلتھ بلیو پرنٹ (44s)',
    category: 'luxury',
    tone: 'accent',
    tags: ['wealth', 'finance', 'money', 'bank', 'net worth', 'rolex', 'dark', 'business'],
    description: '9-scene finance & wealth storytelling reel featuring ripped-paper bank reveals, emerald counters, and luxury editorial typography.',
    descriptionUr: '9 سینز کی فنانس اور ویلتھ اسٹوری — رپڈ پیپر بینک، ڈالر کاؤنٹر اور لگژری ٹائپوگرافی۔',
    scenes: () => [
      makeScene(0, 'noir-crimson-punch', '01 · Bold Financial Hook', 4.0, 'hard-cut', {
        texts: { kicker: 'real wealth', punch: 'whispers.' },
      }),
      makeScene(1, 'ripped-paper-reveal', '02 · Inside The Bank', 5.5, 'zoom-punch', {
        texts: { 'inside-title': 'ASSETS', 'top-tag': 'HOW CAPITAL COMPOUNDS' },
      }),
      makeScene(2, 'networth-counter', '03 · Compounding Growth', 5.0, 'whip-left', {
        texts: { kicker: '10-Year Target', amount: '$25M' },
      }),
      makeScene(3, 'magnifying-lens', '04 · Hidden Leverage', 5.0, 'crossfade', {
        texts: { 'lens-text': 'Where does quiet money actually flow?', 'sub-hint': 'CAPITAL RULES' },
      }),
      makeScene(4, 'brutal-truth-topdown', '05 · Salary Illusion', 5.0, 'flash-black', {
        texts: { kicker1: 'OWNERSHIP', kicker2: 'BEATS', giant: 'INCOME' },
      }),
      makeScene(5, 'diagonal-luxury', '06 · Timeless Value', 5.0, 'whip-left', {
        texts: { brand: 'VALUE', sub1: 'compounds over', sub2: 'decades' },
      }),
      makeScene(6, 'monumental-stat', '07 · 10x Asymmetric Bet', 4.5, 'zoom-punch', {
        texts: { 'giant-num': '10x', subtitle: 'ASYMMETRIC LEVERAGE' },
      }),
      makeScene(7, 'compass-cursor-box', '08 · Strategic Direction', 5.0, 'whip-up', {
        texts: { 'box-text': 'own equity early.' },
      }),
      makeScene(8, 'milestone-timeline-bar', '09 · Wealth Roadmap', 5.0, 'crossfade', {
        texts: { kicker: 'Wealth Stages', headline: 'Skill → Cash → Equity', 'm1-yr': 'STEP 1', 'm1-lbl': 'High Skill', 'm2-yr': 'STEP 2', 'm2-lbl': 'Cashflow', 'm3-yr': 'STEP 3', 'm3-lbl': 'Equity' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'viral-content-formula-35s',
    name: '3-Second Viral Hook Formula',
    nameUr: 'وائرل ہُک فارمولا فل ویڈیو (35s)',
    category: 'creator',
    tone: 'light',
    tags: ['viral', 'hook', 'youtube', 'reels', 'growth', 'followers', 'algorithm', 'creator'],
    description: '7-scene creator growth explainer breaking down hook psychology, visual retention, and social proof.',
    descriptionUr: '7 سینز کا وائرل گروتھ فارمولا — ڈائیلاگ ہُک، میگنیفائر، سرویلنس آئیز اور 3x3 شوکیس۔',
    scenes: () => [
      makeScene(0, 'client-brief-dialogue', '01 · Creator Problem', 5.0, 'hard-cut', {
        texts: { line1: 'Creator: Why do my reels', line1b: 'stop at 200 views?', line2: 'Fix the first 3 seconds.' },
      }),
      makeScene(1, 'magnifying-lens', '02 · Visual Curiosity', 5.0, 'whip-left', {
        texts: { 'lens-text': 'Every viewer decides in 1.7 seconds.', 'sub-hint': 'RETENTION LAW #1' },
      }),
      makeScene(2, 'surveillance-triad', '03 · Pattern Interrupt', 5.0, 'zoom-punch', {
        texts: { headline: 'HOLD THEIR EYES', sub: 'Break the scroll pattern.' },
      }),
      makeScene(3, 'mosaic-3x3-grid', '04 · Consistent Library', 5.5, 'whip-up', {
        texts: { 'center-title': 'Stack Winning Hooks', 'badge-sub': 'REPEAT WHAT WORKS' },
      }),
      makeScene(4, 'profile-metrics', '05 · Compounded Reach', 5.0, 'whip-left', {
        texts: { handle: 'yourchannel', 'stat1-val': '180', 'stat1-lbl': 'videos', 'stat2-val': '2.4M', 'stat2-lbl': 'followers', 'stat3-val': '412M', 'stat3-lbl': 'views' },
      }),
      makeScene(5, 'dotted-halo-idea', '06 · Simple Formula', 4.5, 'crossfade', {
        texts: { line1a: 'Hook +', line1b: 'Clarity', line2: 'Wins every algorithm' },
      }),
      makeScene(6, 'bounding-box-finale', '07 · Save & Apply', 5.0, 'whip-left', {
        texts: { line1: 'Save this', line2: '3-second formula', line3: 'for your next shoot' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'founder-origin-story-43s',
    name: 'How One Idea Built an Empire',
    nameUr: 'فاؤنڈر اسٹوری فل ویڈیو (43s)',
    category: 'branding',
    tone: 'light',
    tags: ['startup', 'founder', 'empire', 'idea', 'growth', 'story', 'timeline', 'lightbulb'],
    description: '9-scene startup storytelling reel from first spark and rejection to 100M milestone.',
    descriptionUr: '9 سینز کی اسٹارٹ اپ کامیابی کی کہانی — ایک چھوٹے آئیڈیا سے گلوبل برانڈ تک۔',
    scenes: () => [
      makeScene(0, 'dotted-halo-idea', '01 · The First Spark', 4.5, 'hard-cut', {
        texts: { line1a: 'One tiny', line1b: 'sketch', line2: 'Started a billion-dollar shift' },
      }),
      makeScene(1, 'graph-specimen', '02 · Prototype Craft', 5.0, 'whip-left', {
        texts: { 'top-script': 'Built in', 'top-bold': 'a garage', 'bot-script': 'with zero', 'bot-bold': 'funding', 'sub-note': 'The earliest version looked flawed, rough, and deeply human.' },
      }),
      makeScene(2, 'spotlight-fall', '03 · Early Rejections', 5.0, 'flash-black', {
        texts: { word1: '47', word2: 'rejections', word3: 'in a row' },
      }),
      makeScene(3, 'polarity-flip', '04 · The Turning Point', 5.0, 'flash-black', {
        texts: { 'phaseA-top': 'Nobody believed', 'phaseA-main': 'at first', 'phaseB-top': 'Until users', 'phaseB-main': 'loved it' },
      }),
      makeScene(4, 'milestone-timeline-bar', '05 · 5-Year Ascent', 5.0, 'whip-left'),
      makeScene(5, 'color-card-portrait', '06 · The Founder', 5.0, 'zoom-punch', {
        texts: { name: 'Founder', bridge: 'went from', 'accent-word': 'Zero', 'role-script': 'to Icon.' },
        accentColor: '#1D4ED8',
      }),
      makeScene(6, 'monumental-stat', '07 · Category Leader', 4.5, 'whip-up', {
        texts: { 'giant-num': '#1', subtitle: 'IN 64 COUNTRIES' },
      }),
      makeScene(7, 'networth-counter', '08 · Valuation Mark', 4.5, 'slide-right', {
        texts: { kicker: 'Valuation', amount: '$1.2B' },
      }),
      makeScene(8, 'viewfinder-silhouette', '09 · Legacy Frame', 4.5, 'crossfade', {
        texts: { lead: 'Start before', 'italic-word': 'you feel', 'sub-bold': 'ready.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'attention-economy-essay-34s',
    name: 'The Attention Economy Essay',
    nameUr: 'اٹینشن اکانومی مضمون (34s)',
    category: 'mindset',
    tone: 'light',
    tags: ['attention', 'essay', 'eyes', 'cameras', 'scroll', 'focus', 'monochrome'],
    description: '7-scene monochrome video essay examining focus, surveillance, and creative output.',
    descriptionUr: '7 سینز کا مونوکروم ویڈیو مضمون — فوکس، اٹینشن اور تخلیقی سوچ پر۔',
    scenes: () => [
      makeScene(0, 'brutal-truth-topdown', '01 · Attention Hook', 5.0, 'hard-cut', {
        texts: { kicker1: 'YOUR FOCUS', kicker2: 'IS THE NEW', giant: 'GOLD' },
      }),
      makeScene(1, 'surveillance-triad', '02 · Infinite Scroll', 5.0, 'zoom-punch', {
        texts: { headline: 'EVERY APP COMPETES', sub: 'For your next minute.' },
      }),
      makeScene(2, 'dual-opposing-cameras', '03 · Creator vs Consumer', 5.0, 'whip-left', {
        texts: { main: 'CREATE', sub: 'MORE THAN YOU SCROLL' },
      }),
      makeScene(3, 'eyeball-pointer', '04 · Conscious Vision', 4.5, 'whip-up'),
      makeScene(4, 'noir-crimson-punch', '05 · Wake-Up Cut', 4.0, 'flash-black', {
        texts: { kicker: 'protect your', punch: 'attention.' },
      }),
      makeScene(5, 'mosaic-3x3-grid', '06 · Output Over Noise', 5.5, 'zoom-punch', {
        texts: { 'center-title': 'Ship Daily Work', 'badge-sub': 'SIGNAL OVER NOISE' },
      }),
      makeScene(6, 'bounding-box-finale', '07 · Closing Thesis', 5.0, 'crossfade', {
        texts: { line1: 'Where attention', line2: 'goes, energy flows', line3: 'guard it well' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'creative-director-manifesto-41s',
    name: 'Creative Direction Manifesto',
    nameUr: 'کریئیٹو ڈائریکشن مینی فیسٹو (41s)',
    category: 'luxury',
    tone: 'light',
    tags: ['design', 'taste', 'manifesto', 'sculpture', 'floral', 'editorial', 'minimal', 'art'],
    description: '8-scene art-house manifesto mixing classical sculpture, barcode florals, black loupe, and gallery viewfinder framing.',
    descriptionUr: '8 سینز کا آرٹ ہاؤس مینی فیسٹو — اسکلپچر، بارکوڈ فلورل، بلیک لوپ اور گیلری فریم۔',
    scenes: () => [
      makeScene(0, 'botanical-sculpture', '01 · Taste & Talent', 5.5, 'hard-cut'),
      makeScene(1, 'barcode-floral-macro', '02 · Daily Discipline', 5.5, 'whip-left'),
      makeScene(2, 'black-magnifier-concept', '03 · What Is Taste', 5.5, 'whip-up', {
        texts: { title: 'Good Taste', 'left-sub': 'is', 'right-sub': 'editing', 'below-word': 'ruthlessly', definition: 'Great art direction is knowing what to remove until only emotion remains.' },
      }),
      makeScene(3, 'overhead-caption', '04 · Intentional Restraint', 5.0, 'crossfade', {
        texts: { kicker: 'Quiet', headline: 'confidence', connector: 'beats', punch: 'loud noise', caption: 'When every margin and shadow has a reason, you never need to shout.' },
      }),
      makeScene(4, 'diagonal-luxury', '05 · Timeless Craft', 5.0, 'whip-left', {
        texts: { brand: 'CRAFT', sub1: 'never goes out', sub2: 'of style' },
      }),
      makeScene(5, 'dual-opposing-cameras', '06 · Frame Everything', 5.0, 'zoom-punch'),
      makeScene(6, 'polarity-flip', '07 · Contrast Shift', 5.0, 'flash-black', {
        texts: { 'phaseA-top': 'Less clutter', 'phaseA-main': 'always', 'phaseB-top': 'Means more', 'phaseB-main': 'impact' },
      }),
      makeScene(7, 'viewfinder-silhouette', '08 · Director Sign-Off', 4.5, 'crossfade'),
    ],
  }),

  defineFullTemplate({
    id: 'personal-brand-playbook-39s',
    name: 'Magnetic Personal Brand Playbook',
    nameUr: 'پرسنل برانڈ پلے بک ویڈیو (39s)',
    category: 'branding',
    tone: 'light',
    tags: ['personal brand', 'playbook', 'orbit', 'authority', 'followers', 'compass'],
    description: '8-scene authority-building playbook blending orbital spotlights, verified profile stats, and orbiting project cards.',
    descriptionUr: '8 سینز کی پرسنل برانڈ پلے بک — آربٹل اسپاٹ لائٹ، پروفائل اسٹیٹس اور گھومتے پروجیکٹس۔',
    scenes: () => [
      makeScene(0, 'orbital-product', '01 · Brand Hook', 5.0, 'hard-cut', {
        texts: { kicker: 'Your name', headline: 'is your greatest', bottom: 'digital asset' },
      }),
      makeScene(1, 'profile-metrics', '02 · Trust Proof', 5.0, 'whip-left'),
      makeScene(2, 'orbiting-discography', '03 · Body of Work', 5.5, 'zoom-punch', {
        texts: { 'big-metric': '50+', 'metric-sub': 'Signature Pieces' },
      }),
      makeScene(3, 'spotlight-fall', '04 · Stop Blending In', 4.5, 'flash-black', {
        texts: { word1: 'Never', word2: 'blend', word3: 'into gray' },
      }),
      makeScene(4, 'mosaic-3x3-grid', '05 · Visual Signature', 5.0, 'zoom-punch', {
        texts: { 'center-title': 'Own One Look', 'badge-sub': 'RECOGNIZABLE IN 1 SECOND' },
      }),
      makeScene(5, 'compass-cursor-box', '06 · Clear Positioning', 4.5, 'whip-left', {
        texts: { 'box-text': 'pick one lane.' },
      }),
      makeScene(6, 'frost-icon-title', '07 · Signature Identity', 4.5, 'crossfade', {
        texts: { title: 'Authority', eyebrow: 'BUILT IN PUBLIC' },
      }),
      makeScene(7, 'bounding-box-finale', '08 · Final Reminder', 5.0, 'whip-up', {
        texts: { line1: 'People buy from', line2: 'voices they trust', line3: 'show up daily' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'dark-minimal-mindset-32s',
    name: 'Monochrome Mindset Reset',
    nameUr: 'مونوکروم مائنڈ سیٹ ری سیٹ (32s)',
    category: 'mindset',
    tone: 'dark',
    tags: ['monochrome', 'dark', 'discipline', 'focus', 'spotlight', 'reset', '30s'],
    description: 'Tight 7-scene 32-second high-contrast dark-to-light mindset reset reel with crisp beat cuts.',
    descriptionUr: '32 سیکنڈ کی 7 سینز پر مشتمل تیز رفتار ڈارک ٹو لائٹ مائنڈ سیٹ ویڈیو۔',
    scenes: () => [
      makeScene(0, 'noir-crimson-punch', '01 · Hard Truth Cut', 4.0, 'hard-cut', {
        texts: { kicker: 'nobody is', punch: 'coming.' },
      }),
      makeScene(1, 'spotlight-fall', '02 · Into The Deep', 5.0, 'flash-black', {
        texts: { word1: 'Embrace', word2: 'silence', word3: 'and work' },
      }),
      makeScene(2, 'radar-mindset', '03 · Rewire Focus', 4.5, 'zoom-punch'),
      makeScene(3, 'brutal-truth-topdown', '04 · Discipline Truth', 4.5, 'whip-up', {
        texts: { kicker1: 'ACTION', kicker2: 'CURES', giant: 'DOUBT' },
      }),
      makeScene(4, 'black-magnifier-concept', '05 · Clarity Loupe', 4.5, 'whip-left', {
        texts: { title: 'Clarity', 'left-sub': 'comes', 'right-sub': 'from', 'below-word': 'execution', definition: 'One focused hour of building outperforms ten hours of overthinking.' },
      }),
      makeScene(5, 'polarity-flip', '06 · Light Breakthrough', 5.0, 'flash-black', {
        texts: { 'phaseA-top': 'From waiting', 'phaseA-main': 'for luck', 'phaseB-top': 'To creating', 'phaseB-main': 'proof' },
      }),
      makeScene(6, 'viewfinder-silhouette', '07 · Walk Forward', 4.5, 'crossfade', {
        texts: { lead: 'Lock in', 'italic-word': 'and build', 'sub-bold': 'now.' },
      }),
    ],
  }),

  // =========================================================================
  // PART B: 8 FULL-LENGTH 55s – 60s MINIMAL VIDEO TEMPLATES
  // =========================================================================
  defineFullTemplate({
    id: 'master-brand-storytelling-60s',
    name: 'Complete 60s Brand Storytelling Reel',
    nameUr: 'مکمل 60 سیکنڈ برانڈ اسٹوری ریل (60s)',
    category: 'branding',
    tone: 'light',
    tags: ['60s', '1 minute', 'full video', 'branding', 'storytelling', 'complete', 'editorial'],
    description: 'Full 60-second, 13-scene minimal storytelling master template covering hook, tension, analogy, proof, and closing CTA.',
    descriptionUr: 'پوری 60 سیکنڈ اور 13 سینز کی مکمل برانڈ اسٹوری ٹیلنگ ویڈیو — ہُک سے اختتامی پیغام تک۔',
    scenes: () => [
      makeScene(0, 'orbital-product', '01 · Hook Spotlight', 4.5, 'hard-cut'),
      makeScene(1, 'client-brief-dialogue', '02 · The Common Myth', 4.5, 'whip-left', {
        texts: { line1: 'Founder: Make our brand', line1b: 'look 100% flawless.', line2: 'Wait—that kills trust.' },
      }),
      makeScene(2, 'overhead-caption', '03 · Perfection Problem', 5.0, 'whip-left'),
      makeScene(3, 'magnifying-lens', '04 · Look Closer', 5.0, 'crossfade', {
        texts: { 'lens-text': 'Why do people fall in love with quirks?', 'sub-hint': 'BRAND PSYCHOLOGY' },
      }),
      makeScene(4, 'graph-specimen', '05 · The Small Flaw', 5.0, 'zoom-punch'),
      makeScene(5, 'noir-crimson-punch', '06 · Pattern Interrupt', 3.5, 'flash-black'),
      makeScene(6, 'radar-mindset', '07 · Memory Trigger', 4.5, 'zoom-punch', {
        texts: { 'top-label': 'Our brains', 'bottom-label': 'remember contrast' },
      }),
      makeScene(7, 'eyeball-pointer', '08 · Distinct Vision', 4.5, 'whip-left'),
      makeScene(8, 'botanical-sculpture', '09 · Art of Restraint', 4.5, 'whip-up', {
        texts: { lead: 'REAL OVER', accent: 'PLASTIC' },
      }),
      makeScene(9, 'dotted-halo-idea', '10 · Signature Quirk', 4.5, 'zoom-punch'),
      makeScene(10, 'compass-cursor-box', '11 · Actionable Rule', 4.5, 'whip-left', {
        texts: { 'box-text': 'keep one human edge.' },
      }),
      makeScene(11, 'bounding-box-finale', '12 · Beauty Mark Rule', 5.0, 'crossfade'),
      makeScene(12, 'viewfinder-silhouette', '13 · Closing Signature', 5.0, 'flash-black', {
        texts: { lead: 'Follow for', 'italic-word': 'brand', 'sub-bold': 'craft.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'billion-dollar-case-study-58s',
    name: 'Billion-Dollar Business Case Study',
    nameUr: 'بلین ڈالر بزنس کیس اسٹڈی (58s)',
    category: 'luxury',
    tone: 'accent',
    tags: ['58s', 'case study', 'business', 'billion', 'bank', 'rolex', 'finance', 'documentary'],
    description: '12-scene 58-second business breakdown template with founder portrait, financial tears, valuation counters, and milestone arc.',
    descriptionUr: '58 سیکنڈ اور 12 سینز کی مکمل بزنس کیس اسٹڈی — فاؤنڈر کارڈ، بینک ٹیئر اور ویلیو ایشن کاؤنٹر۔',
    scenes: () => [
      makeScene(0, 'diagonal-luxury', '01 · Luxury Case Hook', 5.0, 'hard-cut', {
        texts: { brand: 'EMPIRE', sub1: 'how one quiet brand', sub2: 'dominated' },
      }),
      makeScene(1, 'color-card-portrait', '02 · The Outsider', 5.0, 'whip-left', {
        texts: { name: 'Year One', bridge: 'started with', 'accent-word': '$12,000', 'role-script': 'savings.' },
        accentColor: '#166534',
      }),
      makeScene(2, 'brutal-truth-topdown', '03 · Industry Barrier', 4.5, 'flash-black', {
        texts: { kicker1: 'BIG RIVALS', kicker2: 'OWNED THE', giant: 'SHELF' },
      }),
      makeScene(3, 'ripped-paper-reveal', '04 · Capital Strategy', 5.0, 'zoom-punch'),
      makeScene(4, 'radar-mindset', '05 · Contrarian Bet', 4.5, 'whip-up', {
        texts: { 'top-label': 'Instead of ads,', 'bottom-label': 'they built scarcity' },
      }),
      makeScene(5, 'profile-metrics', '06 · Organic Demand', 5.0, 'whip-left', {
        texts: { handle: 'iconicbrand', 'stat1-val': '12', 'stat1-lbl': 'drops/yr', 'stat2-val': '4.8M', 'stat2-lbl': 'waitlist', 'stat3-val': '98%', 'stat3-lbl': 'sellout' },
      }),
      makeScene(6, 'monumental-stat', '07 · Margin Multiplier', 4.5, 'zoom-punch', {
        texts: { 'giant-num': '8x', subtitle: 'HIGHER PROFIT MARGIN' },
      }),
      makeScene(7, 'networth-counter', '08 · Valuation Surge', 5.0, 'slide-right', {
        texts: { kicker: 'Company Value', amount: '$3.4B' },
      }),
      makeScene(8, 'orbiting-discography', '09 · Product Ecosystem', 5.5, 'zoom-punch', {
        texts: { 'big-metric': '14', 'metric-sub': 'Flagship Icons' },
      }),
      makeScene(9, 'milestone-timeline-bar', '10 · Growth Curve', 5.0, 'whip-left'),
      makeScene(10, 'compass-cursor-box', '11 · Core Lesson', 4.5, 'whip-up', {
        texts: { 'box-text': 'scarcity beats discounts.' },
      }),
      makeScene(11, 'noir-crimson-punch', '12 · Mic-Drop Finale', 4.5, 'flash-black', {
        texts: { kicker: 'never compete on', punch: 'price.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'freelancer-to-agency-56s',
    name: 'Freelancer to 6-Figure Agency Story',
    nameUr: 'فری لانسر سے ایجنسی سفر (56s)',
    category: 'mindset',
    tone: 'dark',
    tags: ['56s', 'freelancer', 'agency', 'clients', 'portfolio', 'income', 'mindset'],
    description: '12-scene 56-second transformation video covering cold-outreach struggle, portfolio showcase, inbound flip, and revenue climb.',
    descriptionUr: '56 سیکنڈ اور 12 سینز کی فری لانسر سے ایجنسی بننے کی مکمل کہانی۔',
    scenes: () => [
      makeScene(0, 'client-brief-dialogue', '01 · Low-Budget Trap', 4.5, 'hard-cut', {
        texts: { line1: 'Client: Can you edit this', line1b: 'for $15 by tonight?', line2: 'Time to level up.' },
      }),
      makeScene(1, 'magnifying-lens', '02 · The Real Bottleneck', 5.0, 'whip-left'),
      makeScene(2, 'spotlight-fall', '03 · Burnout Spiral', 4.5, 'flash-black'),
      makeScene(3, 'brutal-truth-topdown', '04 · Commodity Truth', 4.5, 'whip-up', {
        texts: { kicker1: 'CHEAP WORK', kicker2: 'ATTRACTS', giant: 'CHAOS' },
      }),
      makeScene(4, 'radar-mindset', '05 · Positioning Reset', 4.5, 'zoom-punch'),
      makeScene(5, 'mosaic-3x3-grid', '06 · Curated 3x3 Proof', 5.5, 'zoom-punch'),
      makeScene(6, 'dual-opposing-cameras', '07 · Visible Authority', 4.5, 'whip-left'),
      makeScene(7, 'profile-metrics', '08 · Inbound Leads', 4.5, 'slide-right', {
        texts: { handle: 'minimalstudio', 'stat1-val': '64', 'stat1-lbl': 'case reels', 'stat2-val': '48K', 'stat2-lbl': 'founders', 'stat3-val': '19', 'stat3-lbl': 'retainers' },
      }),
      makeScene(8, 'networth-counter', '09 · Monthly Revenue', 4.5, 'zoom-punch', {
        texts: { kicker: 'Monthly Retainers', amount: '$32K/mo' },
      }),
      makeScene(9, 'polarity-flip', '10 · The Inbound Flip', 5.0, 'flash-black'),
      makeScene(10, 'compass-cursor-box', '11 · First Step Today', 4.5, 'whip-up', {
        texts: { 'box-text': 'ship 1 showcase daily.' },
      }),
      makeScene(11, 'bounding-box-finale', '12 · Closing CTA', 4.5, 'crossfade', {
        texts: { line1: 'Stop begging', line2: 'start showcasing', line3: 'let clients chase you' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'psychology-of-design-60s',
    name: '1-Minute Psychology of Minimal Design',
    nameUr: 'منیمل ڈیزائن سائیکالوجی (60s)',
    category: 'agency',
    tone: 'light',
    tags: ['60s', 'design', 'minimalism', 'psychology', 'typography', 'white', 'grid', 'creativity'],
    description: '13-scene 60-second visual essay explaining why clean grids, negative space, and editorial typography command instant trust.',
    descriptionUr: '60 سیکنڈ اور 13 سینز کا ڈیزائن ویڈیو مضمون — منیمل گرڈز اور ٹائپوگرافی کی سائیکالوجی۔',
    scenes: () => [
      makeScene(0, 'orbital-product', '01 · Why Minimal Wins', 4.5, 'hard-cut', {
        texts: { kicker: 'Why does', headline: 'minimal design', bottom: 'feel expensive?' },
      }),
      makeScene(1, 'black-magnifier-concept', '02 · Cognitive Load', 5.0, 'whip-left', {
        texts: { title: 'Simplicity', 'left-sub': 'lowers', 'right-sub': 'friction', 'below-word': 'instantly', definition: 'Your brain processes clean contrast 4x faster than cluttered visuals.' },
      }),
      makeScene(2, 'overhead-caption', '03 · Negative Space', 4.5, 'whip-up', {
        texts: { kicker: 'Empty', headline: 'whitespace', connector: 'is', punch: 'confidence', caption: 'Luxury brands leave room to breathe so every pixel earns its place.' },
      }),
      makeScene(3, 'graph-specimen', '04 · Invisible Grid', 4.5, 'whip-left', {
        texts: { 'top-script': 'Every element', 'top-bold': 'aligned', 'bot-script': 'to an', 'bot-bold': 'exact grid', 'sub-note': 'Subtle mathematical grids create subconscious calm and authority.' },
      }),
      makeScene(4, 'noir-crimson-punch', '05 · Contrast Spike', 3.5, 'flash-black', {
        texts: { kicker: 'then one bold', punch: 'contrast cut.' },
      }),
      makeScene(5, 'botanical-sculpture', '06 · Organic Balance', 4.5, 'zoom-punch', {
        texts: { lead: 'BALANCE', accent: 'GEOMETRY' },
      }),
      makeScene(6, 'eyeball-pointer', '07 · Eye Guidance', 4.5, 'whip-left', {
        texts: { 'top-bold': 'Guide the', 'top-italic': 'viewer eye', 'sub-ways': 'one focal point per beat' },
      }),
      makeScene(7, 'barcode-floral-macro', '08 · Micro Texture', 5.0, 'crossfade', {
        texts: { 'barcode-num': 'GRID-08-MINIMAL', word1: 'Clean', word2: 'Sharp', word3: 'Timeless' },
      }),
      makeScene(8, 'dual-opposing-cameras', '09 · Visual Framing', 4.5, 'whip-up'),
      makeScene(9, 'surveillance-triad', '10 · Attention Lock', 4.5, 'zoom-punch'),
      makeScene(10, 'dotted-halo-idea', '11 · One Idea Per Frame', 5.0, 'whip-left'),
      makeScene(11, 'milestone-timeline-bar', '12 · 3-Part Formula', 5.0, 'crossfade', {
        texts: { kicker: 'Minimal Stack', headline: 'Grid · Type · Motion', 'm1-yr': '01', 'm1-lbl': 'Clean Grid', 'm2-yr': '02', 'm2-lbl': 'Serif + Sans', 'm3-yr': '03', 'm3-lbl': 'Crisp Ease' },
      }),
      makeScene(12, 'viewfinder-silhouette', '13 · Master Frame', 5.0, 'flash-black'),
    ],
  }),

  defineFullTemplate({
    id: 'artist-documentary-59s',
    name: '60s Artist & Creator Documentary',
    nameUr: 'آرٹسٹ ڈاکیومنٹری فل ویڈیو (59s)',
    category: 'creator',
    tone: 'accent',
    tags: ['59s', 'artist', 'music', 'documentary', 'drake', 'streams', 'grammy', 'story', 'iceman'],
    description: 'Full 59-second 12-scene celebrity/creator documentary arc from early struggle to global discography and new era.',
    descriptionUr: '59 سیکنڈ اور 12 سینز کی مکمل آرٹسٹ/کریئیٹر ڈاکیومنٹری — آغاز سے عالمی شہرت تک۔',
    scenes: () => [
      makeScene(0, 'color-card-portrait', '01 · Opening Bio Card', 5.0, 'hard-cut'),
      makeScene(1, 'profile-metrics', '02 · Social Footprint', 5.0, 'whip-left'),
      makeScene(2, 'spotlight-fall', '03 · Early Doubters', 4.5, 'flash-black', {
        texts: { word1: 'They said', word2: 'impossible', word3: 'at first' },
      }),
      makeScene(3, 'brutal-truth-topdown', '04 · Relentless Work', 4.5, 'whip-up', {
        texts: { kicker1: 'CONSISTENCY', kicker2: 'BUILT THE', giant: 'CROWN' },
      }),
      makeScene(4, 'monumental-stat', '05 · 5x Major Awards', 5.0, 'zoom-punch'),
      makeScene(5, 'ripped-paper-reveal', '06 · Record Deal Shift', 5.0, 'whip-left', {
        texts: { 'inside-title': 'OWNED', 'top-tag': 'MASTER CATALOG OWNERSHIP' },
      }),
      makeScene(6, 'networth-counter', '07 · $400M Milestone', 5.0, 'slide-right'),
      makeScene(7, 'orbiting-discography', '08 · Iconic Catalog', 6.0, 'zoom-punch'),
      makeScene(8, 'mosaic-3x3-grid', '09 · Cultural Moments', 5.0, 'whip-up', {
        texts: { 'center-title': 'Every Era Viral', 'badge-sub': 'DECADE OF HITS' },
      }),
      makeScene(9, 'dual-opposing-cameras', '10 · Always In Frame', 4.5, 'whip-left'),
      makeScene(10, 'frost-icon-title', '11 · New Era Reveal', 5.0, 'crossfade'),
      makeScene(11, 'viewfinder-silhouette', '12 · Documentary Outro', 4.5, 'flash-black', {
        texts: { lead: 'Watch the', 'italic-word': 'next era', 'sub-bold': 'unfold.' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'luxury-economics-57s',
    name: 'Luxury Economics Deep-Dive',
    nameUr: 'لگژری اکنامکس ڈیپ ڈائیو (57s)',
    category: 'luxury',
    tone: 'light',
    tags: ['57s', 'rolex', 'luxury', 'economics', 'money', 'bank', 'watches', 'editorial'],
    description: '12-scene 57-second editorial explainer dissecting luxury pricing, heritage scarcity, and status psychology.',
    descriptionUr: '57 سیکنڈ اور 12 سینز کا لگژری اکنامکس تجزیہ — قیمتی برانڈز کی اصل سائنس۔',
    scenes: () => [
      makeScene(0, 'diagonal-luxury', '01 · Rolex Pricing Hook', 5.0, 'hard-cut'),
      makeScene(1, 'noir-crimson-punch', '02 · Not About Time', 4.0, 'flash-black', {
        texts: { kicker: 'you never buy', punch: 'just a watch.' },
      }),
      makeScene(2, 'ripped-paper-reveal', '03 · Store of Value', 5.0, 'zoom-punch'),
      makeScene(3, 'networth-counter', '04 · Resale Surge', 4.5, 'whip-left', {
        texts: { kicker: 'Auction Record', amount: '$17.8M' },
      }),
      makeScene(4, 'botanical-sculpture', '05 · Heritage Artistry', 5.0, 'whip-up', {
        texts: { lead: 'CENTURY OF', accent: 'HERITAGE' },
      }),
      makeScene(5, 'overhead-caption', '06 · Swiss Precision', 5.0, 'crossfade', {
        texts: { kicker: 'Hand', headline: 'assembled', connector: 'for', punch: 'generations', caption: 'Every movement takes over a full year of inspection before leaving Geneva.' },
      }),
      makeScene(6, 'surveillance-triad', '07 · Social Signaling', 4.5, 'zoom-punch', {
        texts: { headline: 'RECOGNIZED ACROSS THE ROOM', sub: 'Status without words.' },
      }),
      makeScene(7, 'monumental-stat', '08 · Waitlist Ratio', 4.5, 'whip-left', {
        texts: { 'giant-num': '10y', subtitle: 'AVERAGE WAITLIST' },
      }),
      makeScene(8, 'barcode-floral-macro', '09 · Serial Scarcity', 5.0, 'crossfade', {
        texts: { 'barcode-num': 'GENEVA-1905-LTD', word1: 'Craft', word2: 'Wait', word3: 'Legacy' },
      }),
      makeScene(9, 'polarity-flip', '10 · Price vs Worth', 5.0, 'flash-black', {
        texts: { 'phaseA-top': 'Cost fades', 'phaseA-main': 'quickly', 'phaseB-top': 'Legacy grows', 'phaseB-main': 'forever' },
      }),
      makeScene(10, 'milestone-timeline-bar', '11 · Century Arc', 5.0, 'whip-left', {
        texts: { kicker: 'Heritage Timeline', headline: '100 Years of Equity', 'm1-yr': '1926', 'm1-lbl': 'Oyster Case', 'm2-yr': '1953', 'm2-lbl': 'Submariner', 'm3-yr': '2026', 'm3-lbl': 'Blue Chip' },
      }),
      makeScene(11, 'bounding-box-finale', '12 · Key Takeaway', 4.5, 'whip-up', {
        texts: { line1: 'Control supply', line2: 'command desire', line3: 'luxury rule #1' },
      }),
    ],
  }),

  defineFullTemplate({
    id: 'modern-creator-playbook-55s',
    name: 'Modern Creator Growth Playbook',
    nameUr: 'ماڈرن کریئیٹر گروتھ پلے بک (55s)',
    category: 'creator',
    tone: 'light',
    tags: ['55s', 'creator', 'youtube', 'shorts', 'playbook', 'strategy', 'growth'],
    description: '12-scene 55-second blueprint for creators covering hooks, creative angles, camera craft, and portfolio momentum.',
    descriptionUr: '55 سیکنڈ اور 12 سینز کا ماڈرن کریئیٹر گروتھ پلان — ہُک، کیمرہ، گرڈ اور گروتھ۔',
    scenes: () => [
      makeScene(0, 'client-brief-dialogue', '01 · Creator Question', 4.5, 'hard-cut', {
        texts: { line1: 'New Creator: How do I', line1b: 'stand out in 2026?', line2: 'Follow this 5-step edit.' },
      }),
      makeScene(1, 'magnifying-lens', '02 · Find One Angle', 4.5, 'whip-left', {
        texts: { 'lens-text': 'Pick one sharp idea per video.', 'sub-hint': 'STEP 01 · CLARITY' },
      }),
      makeScene(2, 'radar-mindset', '03 · Think Visually', 4.5, 'zoom-punch', {
        texts: { 'top-label': 'Show it,', 'bottom-label': "don't just say it" },
      }),
      makeScene(3, 'eyeball-pointer', '04 · Unique Perspective', 4.5, 'whip-left'),
      makeScene(4, 'dotted-halo-idea', '05 · Daily Idea Bank', 4.5, 'whip-up'),
      makeScene(5, 'dual-opposing-cameras', '06 · Clean Framing', 4.5, 'whip-left'),
      makeScene(6, 'mosaic-3x3-grid', '07 · 30-Day Consistency', 5.0, 'zoom-punch', {
        texts: { 'center-title': '30 Videos Straight', 'badge-sub': 'BUILD MOMENTUM' },
      }),
      makeScene(7, 'profile-metrics', '08 · Audience Growth', 4.5, 'whip-left'),
      makeScene(8, 'orbiting-discography', '09 · Evergreen Library', 5.5, 'zoom-punch', {
        texts: { 'big-metric': '100', 'metric-sub': 'Evergreen Assets' },
      }),
      makeScene(9, 'compass-cursor-box', '10 · Publish Now', 4.5, 'whip-up', {
        texts: { 'box-text': 'hit publish today.' },
      }),
      makeScene(10, 'frost-icon-title', '11 · Next Level Era', 4.5, 'crossfade', {
        texts: { title: 'Creator', eyebrow: 'YOUR NEXT CHAPTER' },
      }),
      makeScene(11, 'viewfinder-silhouette', '12 · Closing Call', 4.0, 'flash-black'),
    ],
  }),

  defineFullTemplate({
    id: 'ultimate-minimal-showreel-60s',
    name: 'Ultimate 60s Minimal Motion Showreel',
    nameUr: 'الٹیمیٹ 60 سیکنڈ منیمل شو ریل (60s)',
    category: 'agency',
    tone: 'dark',
    tags: ['60s', 'showreel', 'portfolio', 'editor', 'agency', 'all styles', 'minimal', 'showcase'],
    description: '14-scene 60-second flagship editor showreel cycling through 14 signature minimal motion techniques with zero repeats.',
    descriptionUr: '60 سیکنڈ اور 14 منفرد سینز کی مکمل ایڈیٹر شو ریل — ہر سین الگ منیمل اسٹائل میں۔',
    scenes: () => [
      makeScene(0, 'client-brief-dialogue', '01 · Brief Opener', 4.0, 'hard-cut'),
      makeScene(1, 'orbital-product', '02 · Orbital Ring', 4.5, 'whip-left'),
      makeScene(2, 'magnifying-lens', '03 · Lens Refraction', 4.5, 'zoom-punch'),
      makeScene(3, 'spotlight-fall', '04 · Dark Spotlight', 4.5, 'flash-black'),
      makeScene(4, 'color-card-portrait', '05 · Color Card Bio', 4.5, 'whip-up'),
      makeScene(5, 'monumental-stat', '06 · Monumental Type', 4.0, 'zoom-punch'),
      makeScene(6, 'ripped-paper-reveal', '07 · Ripped Paper FX', 4.5, 'whip-left'),
      makeScene(7, 'diagonal-luxury', '08 · Sun-Ray Luxury', 4.5, 'slide-right'),
      makeScene(8, 'black-magnifier-concept', '09 · Black Loupe', 4.5, 'whip-up'),
      makeScene(9, 'orbiting-discography', '10 · Orbital Gallery', 4.5, 'zoom-punch'),
      makeScene(10, 'barcode-floral-macro', '11 · Barcode Macro', 4.5, 'crossfade'),
      makeScene(11, 'noir-crimson-punch', '12 · Crimson Punch', 3.5, 'flash-black', {
        texts: { kicker: 'minimalism that', punch: 'converts.' },
      }),
      makeScene(12, 'compass-cursor-box', '13 · Click Progress', 4.0, 'whip-left'),
      makeScene(13, 'viewfinder-silhouette', '14 · Viewfinder Outro', 4.0, 'crossfade'),
    ],
  }),
];

export function getMinimalFullTemplateById(id: string): MinimalFullTemplateDefinition {
  return MINIMAL_FULL_TEMPLATES.find((t) => t.id === id) ?? MINIMAL_FULL_TEMPLATES[0];
}

export function createDefaultMinimalFullProject(
  fullTemplateId = 'branding-imperfection-38s'
): MinimalFullTemplateProject {
  return getMinimalFullTemplateById(fullTemplateId).buildProject();
}
