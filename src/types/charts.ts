export type ChartAspect = '16:9' | '9:16';

export type ChartType =
  | 'bar-vertical'
  | 'bar-horizontal'
  | 'line'
  | 'area'
  | 'donut'
  | 'versus';

export type ChartEasing = 'smooth' | 'snappy' | 'linear' | 'bounce';

export type ChartScaleMode = 'overall-max' | 'dynamic' | 'custom';

export type ChartNumberFormat = 'comma' | 'compact' | 'decimal';

export type ChartImagePlacement = 'tip' | 'inside' | 'axis';

export type ChartImageShape = 'circle' | 'rounded' | 'square';

export type ChartBgMode =
  | 'dark'
  | 'light'
  | 'gradient'
  | 'transparent'
  | 'chroma'
  | 'solid'
  | 'image';

export type ChartFontId =
  | 'Plus Jakarta Sans'
  | 'Montserrat'
  | 'Bebas Neue'
  | 'Oswald'
  | 'Syne'
  | 'JetBrains Mono';

export interface ChartGradientPreset {
  id: string;
  label: string;
  from: string;
  to: string;
  isDark: boolean;
}

export const CHART_GRADIENTS: ChartGradientPreset[] = [
  { id: 'midnight', label: 'Midnight Slate', from: '#0F172A', to: '#1E293B', isDark: true },
  { id: 'royal-depth', label: 'Royal Blue', from: '#0F172A', to: '#1E3A8A', isDark: true },
  { id: 'emerald-noir', label: 'Emerald Noir', from: '#022C22', to: '#0F172A', isDark: true },
  { id: 'studio-white', label: 'Studio Frost', from: '#FFFFFF', to: '#E2E8F0', isDark: false },
  { id: 'warm-paper', label: 'Warm Editorial', from: '#FFFBEB', to: '#FDE68A', isDark: false },
];

export const CHART_COLOR_SWATCHES = [
  '#2563EB',
  '#EF4444',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F97316',
  '#84CC16',
  '#14B8A6',
];

export interface ChartBadgeIconPreset {
  id: string;
  label: string;
  bg: string;
  glyph: string;
}

export const CHART_BADGE_ICONS: ChartBadgeIconPreset[] = [
  { id: 'none', label: 'None', bg: 'transparent', glyph: '' },
  { id: 'youtube', label: 'Play', bg: '#EF4444', glyph: '▶' },
  { id: 'dollar', label: 'Money', bg: '#10B981', glyph: '$' },
  { id: 'star', label: 'Star', bg: '#F59E0B', glyph: '★' },
  { id: 'bolt', label: 'Bolt', bg: '#2563EB', glyph: '⚡' },
  { id: 'crown', label: 'Crown', bg: '#8B5CF6', glyph: '♛' },
  { id: 'globe', label: 'Global', bg: '#06B6D4', glyph: '◎' },
  { id: 'fire', label: 'Trend', bg: '#F97316', glyph: '▲' },
];

export interface ChartSeriesItem {
  id: string;
  name: string;
  color: string;
  /** Optional uploaded image data/object URL */
  imageUrl?: string;
  /** Optional quick built-in badge icon id (used when no uploaded image) */
  badgeIconId?: string;
  visible: boolean;
}

export interface ChartKeyframe {
  id: string;
  /** Timestamp in seconds within [0, duration] */
  time: number;
  /** Stage label shown on timeline & optional on-canvas badge (e.g., "2022", "Q1", "Target") */
  label: string;
  /** Numeric value for each series id at this timestamp */
  values: Record<string, number>;
}

export interface ChartConfig {
  chartType: ChartType;
  aspect: ChartAspect;
  duration: number;
  title: string;
  subtitle: string;
  showTitle: boolean;
  showStageBadge: boolean;
  // Motion
  easing: ChartEasing;
  staggerSec: number;
  autoSortBars: boolean;
  // Numbers & Axis
  scaleMode: ChartScaleMode;
  customMax: number;
  numberFormat: ChartNumberFormat;
  decimals: number;
  valuePrefix: string;
  valueSuffix: string;
  showValues: boolean;
  showGrid: boolean;
  showAxes: boolean;
  showLegend: boolean;
  // Geometry & Style
  barRadius: number;
  barThickness: number; // 0.35 .. 0.88
  lineWidth: number; // 3 .. 14
  valueFontSize: number; // 24 .. 72
  fontFamily: ChartFontId;
  showBarGradient: boolean;
  showShadow: boolean;
  // Per-bar / per-series image styling
  imagePlacement: ChartImagePlacement;
  imageShape: ChartImageShape;
  imageSize: number; // 32 .. 120
  // Background
  bgMode: ChartBgMode;
  bgColor: string;
  bgGradientId: string;
  // Data
  series: ChartSeriesItem[];
  keyframes: ChartKeyframe[];
}

export interface ChartTemplateDef {
  id: string;
  nameEn: string;
  nameUr: string;
  descEn: string;
  descUr: string;
  build: (aspect?: ChartAspect) => ChartConfig;
}

export function createDefaultChartConfig(aspect: ChartAspect = '16:9'): ChartConfig {
  return {
    chartType: 'bar-vertical',
    aspect,
    duration: 6,
    title: 'Growth Comparison',
    subtitle: 'Live animated numbers from 0 to target',
    showTitle: true,
    showStageBadge: true,
    easing: 'smooth',
    staggerSec: 0.25,
    autoSortBars: false,
    scaleMode: 'overall-max',
    customMax: 100000,
    numberFormat: 'comma',
    decimals: 0,
    valuePrefix: '',
    valueSuffix: '',
    showValues: true,
    showGrid: true,
    showAxes: true,
    showLegend: false,
    barRadius: 16,
    barThickness: 0.56,
    lineWidth: 7,
    valueFontSize: 44,
    fontFamily: 'Plus Jakarta Sans',
    showBarGradient: true,
    showShadow: true,
    imagePlacement: 'tip',
    imageShape: 'circle',
    imageSize: 74,
    bgMode: 'dark',
    bgColor: '#0F172A',
    bgGradientId: 'midnight',
    series: [
      {
        id: 's1',
        name: 'Item A',
        color: '#3B82F6',
        badgeIconId: 'bolt',
        visible: true,
      },
      {
        id: 's2',
        name: 'Item B',
        color: '#10B981',
        badgeIconId: 'crown',
        visible: true,
      },
    ],
    keyframes: [
      {
        id: 'kf-start',
        time: 0.3,
        label: 'Start',
        values: { s1: 0, s2: 0 },
      },
      {
        id: 'kf-target',
        time: 4.2,
        label: 'Target',
        values: { s1: 10000, s2: 90000 },
      },
    ],
  };
}

export const CHART_TEMPLATES: ChartTemplateDef[] = [
  {
    id: '10k-vs-90k',
    nameEn: '10K vs 90K Bars',
    nameUr: '10,000 بمقابلہ 90,000 بار',
    descEn: 'Two bold rising bars counting live to 10,000 and 90,000.',
    descUr: 'دو پٹیاں جو 0 سے 10,000 اور 90,000 تک لائیو نمبرز کے ساتھ بڑھتی ہیں۔',
    build: (aspect = '16:9') => createDefaultChartConfig(aspect),
  },
  {
    id: 'rise-and-fall',
    nameEn: 'Rise & Fall Timeline',
    nameUr: 'بڑھتا اور گرتا گراف',
    descEn: '4-stage timeline where categories surge up and drop back down.',
    descUr: '4 مراحل کا گراف جس میں نمبرز اوپر بھی جاتے ہیں اور نیچے بھی گرتے ہیں۔',
    build: (aspect = '16:9') => ({
      ...createDefaultChartConfig(aspect),
      chartType: 'bar-vertical',
      duration: 8,
      title: 'Quarterly Market Shift',
      subtitle: 'Watch values rise and fall across 4 timeline stages',
      staggerSec: 0.12,
      barThickness: 0.62,
      valueFontSize: 36,
      imageSize: 60,
      valuePrefix: '$',
      series: [
        { id: 's1', name: 'Alpha', color: '#3B82F6', badgeIconId: 'bolt', visible: true },
        { id: 's2', name: 'Beta', color: '#F59E0B', badgeIconId: 'star', visible: true },
        { id: 's3', name: 'Gamma', color: '#10B981', badgeIconId: 'dollar', visible: true },
        { id: 's4', name: 'Delta', color: '#EF4444', badgeIconId: 'fire', visible: true },
      ],
      keyframes: [
        { id: 'kf-1', time: 0.2, label: 'Q1', values: { s1: 18000, s2: 42000, s3: 12000, s4: 28000 } },
        { id: 'kf-2', time: 2.5, label: 'Q2', values: { s1: 64000, s2: 31000, s3: 48000, s4: 75000 } },
        { id: 'kf-3', time: 5.0, label: 'Q3', values: { s1: 35000, s2: 84000, s3: 92000, s4: 41000 } },
        { id: 'kf-4', time: 7.2, label: 'Q4', values: { s1: 79000, s2: 52000, s3: 68000, s4: 96000 } },
      ],
    }),
  },
  {
    id: 'bar-race',
    nameEn: 'Top 5 Bar Race',
    nameUr: 'ٹاپ 5 بار ریس',
    descEn: 'Horizontal racing bars that dynamically overtake each other.',
    descUr: 'لیٹی ہوئی پٹیاں جو نمبرز بڑھنے پر خودکار ایک دوسرے سے آگے نکلتی ہیں۔',
    build: (aspect = '16:9') => ({
      ...createDefaultChartConfig(aspect),
      chartType: 'bar-horizontal',
      duration: 9,
      title: 'Top Creators Race',
      subtitle: 'Dynamic auto-sorting leaderboard (2022 – 2026)',
      autoSortBars: true,
      staggerSec: 0,
      scaleMode: 'dynamic',
      barThickness: 0.66,
      valueFontSize: 34,
      imageSize: 56,
      bgMode: 'gradient',
      bgGradientId: 'royal-depth',
      series: [
        { id: 's1', name: 'Channel A', color: '#EF4444', badgeIconId: 'youtube', visible: true },
        { id: 's2', name: 'Channel B', color: '#3B82F6', badgeIconId: 'bolt', visible: true },
        { id: 's3', name: 'Channel C', color: '#10B981', badgeIconId: 'dollar', visible: true },
        { id: 's4', name: 'Channel D', color: '#F59E0B', badgeIconId: 'crown', visible: true },
        { id: 's5', name: 'Channel E', color: '#8B5CF6', badgeIconId: 'star', visible: true },
      ],
      keyframes: [
        { id: 'kf-1', time: 0.2, label: '2022', values: { s1: 24000, s2: 18000, s3: 15000, s4: 11000, s5: 9000 } },
        { id: 'kf-2', time: 3.0, label: '2024', values: { s1: 42000, s2: 55000, s3: 39000, s4: 61000, s5: 29000 } },
        { id: 'kf-3', time: 6.0, label: '2025', values: { s1: 71000, s2: 64000, s3: 86000, s4: 74000, s5: 58000 } },
        { id: 'kf-4', time: 8.3, label: '2026', values: { s1: 95000, s2: 88000, s3: 112000, s4: 81000, s5: 104000 } },
      ],
    }),
  },
  {
    id: 'trend-line',
    nameEn: 'Line & Area Trend',
    nameUr: 'لائن / ایریا ٹرینڈ',
    descEn: 'Animated rising and dipping trend curves with moving value tags.',
    descUr: 'اوپر نیچے جاتی اینیمیٹڈ لائن جو ٹائم لائن کے ساتھ چلتی ہے۔',
    build: (aspect = '16:9') => ({
      ...createDefaultChartConfig(aspect),
      chartType: 'area',
      duration: 7,
      title: 'Monthly Views & Revenue',
      subtitle: 'Progressive timeline curve with peaks and dips',
      staggerSec: 0,
      lineWidth: 7,
      valueFontSize: 34,
      imageSize: 52,
      showLegend: true,
      bgMode: 'dark',
      series: [
        { id: 's1', name: 'Organic', color: '#10B981', badgeIconId: 'fire', visible: true },
        { id: 's2', name: 'Paid Ads', color: '#3B82F6', badgeIconId: 'dollar', visible: true },
      ],
      keyframes: [
        { id: 'kf-1', time: 0.2, label: 'Jan', values: { s1: 12000, s2: 22000 } },
        { id: 'kf-2', time: 1.8, label: 'Mar', values: { s1: 38000, s2: 45000 } },
        { id: 'kf-3', time: 3.4, label: 'May', values: { s1: 29000, s2: 62000 } },
        { id: 'kf-4', time: 5.0, label: 'Jul', values: { s1: 76000, s2: 48000 } },
        { id: 'kf-5', time: 6.4, label: 'Sep', values: { s1: 94000, s2: 56000 } },
      ],
    }),
  },
  {
    id: 'donut-share',
    nameEn: 'Donut Breakdown',
    nameUr: 'ڈونٹ / پائی گراف',
    descEn: 'Sweeping radial slices with dynamic total counter & badges.',
    descUr: 'گول ڈونٹ گراف جس میں فیصد اور کل نمبر لائیو چلتے ہیں۔',
    build: (aspect = '16:9') => ({
      ...createDefaultChartConfig(aspect),
      chartType: 'donut',
      duration: 6,
      title: 'Audience Share Breakdown',
      subtitle: 'Animated proportion slices with live center total',
      staggerSec: 0.15,
      valueFontSize: 34,
      imageSize: 54,
      showLegend: true,
      bgMode: 'light',
      series: [
        { id: 's1', name: 'Shorts', color: '#EF4444', badgeIconId: 'youtube', visible: true },
        { id: 's2', name: 'Long Video', color: '#2563EB', badgeIconId: 'star', visible: true },
        { id: 's3', name: 'Live Stream', color: '#10B981', badgeIconId: 'bolt', visible: true },
        { id: 's4', name: 'Posts', color: '#F59E0B', badgeIconId: 'globe', visible: true },
      ],
      keyframes: [
        { id: 'kf-1', time: 0.2, label: 'Start', values: { s1: 0, s2: 0, s3: 0, s4: 0 } },
        { id: 'kf-2', time: 3.6, label: '2025', values: { s1: 54000, s2: 28000, s3: 12000, s4: 6000 } },
        { id: 'kf-3', time: 5.4, label: '2026', values: { s1: 68000, s2: 34000, s3: 19000, s4: 9000 } },
      ],
    }),
  },
  {
    id: 'versus-duel',
    nameEn: 'Head-to-Head VS',
    nameUr: 'مقابلہ (VS) بار',
    descEn: 'Bold split comparison ideal for YouTube Shorts & explainers.',
    descUr: 'یوٹیوب شارٹس اور ویڈیوز کے لیے دو چیزوں کا شاندار مقابلہ گراف۔',
    build: (aspect = '9:16') => ({
      ...createDefaultChartConfig(aspect),
      chartType: 'versus',
      duration: 6,
      title: 'Head-to-Head Comparison',
      subtitle: '10,000 vs 90,000 live animated meter',
      staggerSec: 0.2,
      valueFontSize: 52,
      imageSize: 88,
      bgMode: 'gradient',
      bgGradientId: 'midnight',
      series: [
        { id: 's1', name: 'Option A', color: '#F97316', badgeIconId: 'fire', visible: true },
        { id: 's2', name: 'Option B', color: '#2563EB', badgeIconId: 'crown', visible: true },
      ],
      keyframes: [
        { id: 'kf-1', time: 0.3, label: 'Start', values: { s1: 0, s2: 0 } },
        { id: 'kf-2', time: 4.0, label: 'Final', values: { s1: 10000, s2: 90000 } },
      ],
    }),
  },
];
