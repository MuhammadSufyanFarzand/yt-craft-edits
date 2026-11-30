export type BwToneMode = 'grayscale' | 'tritone-bwg' | 'pure-bw';

export type BwPresetId =
  | 'classic-gray'
  | 'vintage-reel-1940'
  | 'tritone-bwg'
  | 'noir-contrast'
  | 'silver-film'
  | 'pure-ink-bw'
  | 'matte-gray'
  | 'red-filter-drama'
  | 'newsprint-gray';

export type BwImageExportFormat = 'png' | 'jpg' | 'webp';

export interface BwPreset {
  id: BwPresetId;
  nameEn: string;
  nameUr: string;
  descEn: string;
  descUr: string;
  /** Preview swatch trio: [black, gray, white] */
  swatches: [string, string, string];
  patch: Partial<BwConverterConfig>;
}

export interface BwConverterConfig {
  presetId: BwPresetId;
  toneMode: BwToneMode;
  /** Overall B&W effect strength (0..100%) */
  intensity: number;
  /** Brightness shift (-60..60) */
  brightness: number;
  /** Contrast adjustment (-60..100) */
  contrast: number;
  /** Deepen or lift pure blacks (-50..50) */
  blacks: number;
  /** Midtone gray gamma (0.5..1.8, 1.0 = neutral) */
  midGrayGamma: number;
  /** Boost or soften pure whites (-50..50) */
  whites: number;
  /** For tritone-bwg & pure-bw: luminance below this becomes pure Black (0..220) */
  blackThreshold: number;
  /** For tritone-bwg: luminance above this becomes pure White (40..255) */
  whiteThreshold: number;
  /** For tritone-bwg: target mid-gray level (60..200, default 132) */
  midGrayLevel: number;
  /** Edge transition feathering for 3-tone / 2-tone modes (0..45) */
  thresholdSoftness: number;
  /** Monochrome channel mixer weights (Rec.709 default: 21, 72, 7) */
  redWeight: number;
  greenWeight: number;
  blueWeight: number;
  /** Subtle analog film grain (0..45) */
  grain: number;
  /** Subtle studio edge vignette (0..70) */
  vignette: number;
  /** Vintage 16mm/archival rounded-corner black projector gate matte */
  filmGateBorder: boolean;
  /** Side matte thickness percentage for film gate (4..20%) */
  filmGateWidth: number;
  /** Corner roundness of the film gate window (12..96px) */
  filmGateRadius: number;
  /** Vintage optical lens softness in px (0..3.5) */
  softFocus: number;
  /** Archival vertical hairline scratches & dust specks (0..100%) */
  scratches: number;
  /** Subtle vintage projector brightness flicker & micro gate weave (0..100%) */
  projectorFlicker: number;
  /** Preserve original audio track when exporting uploaded video */
  keepVideoAudio: boolean;
  /** Output resolution scale for video export (1 = native up to 1080p, 0.75 = fast 720p) */
  videoExportQuality: 'hd' | 'balanced';
  /** Image export file format */
  imageFormat: BwImageExportFormat;
}

export const BW_PRESETS: BwPreset[] = [
  {
    id: 'classic-gray',
    nameEn: 'Classic Black, White & Gray',
    nameUr: 'کلاسک بلیک، وائٹ اور گرے',
    descEn: 'Balanced studio monochrome with clean blacks, pure whites, and smooth neutral grays.',
    descUr: 'صاف سیاہ، خالص سفید اور متوازن گرے شیڈز کے ساتھ کلاسک بلیک اینڈ وائٹ۔',
    swatches: ['#0A0A0A', '#7A7A7A', '#F5F5F5'],
    patch: {
      toneMode: 'grayscale',
      intensity: 100,
      brightness: 0,
      contrast: 12,
      blacks: -4,
      midGrayGamma: 1.0,
      whites: 6,
      redWeight: 22,
      greenWeight: 71,
      blueWeight: 7,
      grain: 0,
      vignette: 0,
      filmGateBorder: false,
      softFocus: 0,
      scratches: 0,
      projectorFlicker: 0,
    },
  },
  {
    id: 'vintage-reel-1940',
    nameEn: '1940s Archival Film Reel',
    nameUr: '1940s آرکائیو فلم ریل (راؤنڈڈ فریم)',
    descEn: 'Authentic old newsreel look with soft-feathered rounded black border, silver grays, gentle lens softness, and film flicker.',
    descUr: 'پرانی ڈاکیومنٹری فلم جیسا راؤنڈڈ بلیک بارڈر، نرم سلور گرے شیڈز، ہلکی پرانی لینس سوفٹنیس اور فلم گرین۔',
    swatches: ['#050505', '#6E6E6E', '#DCDCDC'],
    patch: {
      toneMode: 'grayscale',
      intensity: 100,
      brightness: -2,
      contrast: 16,
      blacks: 8,
      midGrayGamma: 1.03,
      whites: -10,
      redWeight: 32,
      greenWeight: 56,
      blueWeight: 12,
      grain: 17,
      vignette: 32,
      filmGateBorder: true,
      filmGateWidth: 9,
      filmGateRadius: 52,
      softFocus: 1.1,
      scratches: 36,
      projectorFlicker: 45,
    },
  },
  {
    id: 'tritone-bwg',
    nameEn: '3-Tone Black / Gray / White',
    nameUr: '3-ٹون بلیک، گرے اور وائٹ',
    descEn: 'Distinct pure black, solid neutral gray, and bright white tonal bands.',
    descUr: 'واضح سیاہ، نیوٹرل گرے اور چمکدار سفید تین الگ ٹونز میں تبدیلی۔',
    swatches: ['#000000', '#848484', '#FFFFFF'],
    patch: {
      toneMode: 'tritone-bwg',
      intensity: 100,
      brightness: 0,
      contrast: 18,
      blacks: 0,
      midGrayGamma: 1.0,
      whites: 0,
      blackThreshold: 82,
      whiteThreshold: 176,
      midGrayLevel: 132,
      thresholdSoftness: 12,
      redWeight: 25,
      greenWeight: 67,
      blueWeight: 8,
      grain: 0,
      vignette: 0,
    },
  },
  {
    id: 'noir-contrast',
    nameEn: 'Cinema Noir',
    nameUr: 'سنیما نوئر ہائی کنٹراسٹ',
    descEn: 'Deep ink shadows, crisp silver highlights, and dramatic contrast.',
    descUr: 'گہرے سیاہ سائے، چمکدار سفید لائٹس اور ڈرامائی سنیما کنٹراسٹ۔',
    swatches: ['#000000', '#4A4A4A', '#FFFFFF'],
    patch: {
      toneMode: 'grayscale',
      intensity: 100,
      brightness: -4,
      contrast: 46,
      blacks: -18,
      midGrayGamma: 0.92,
      whites: 18,
      redWeight: 32,
      greenWeight: 60,
      blueWeight: 8,
      grain: 8,
      vignette: 26,
    },
  },
  {
    id: 'silver-film',
    nameEn: 'Silver Gelatin Film',
    nameUr: 'سلور فلم ڈارک روم',
    descEn: 'Classic 35mm darkroom monochrome with rich mid-grays and gentle grain.',
    descUr: 'کلاسک 35mm فلم جیسا نرم گرے ٹون اور ہلکا اینالاگ گرین۔',
    swatches: ['#141414', '#858585', '#EFEFEF'],
    patch: {
      toneMode: 'grayscale',
      intensity: 100,
      brightness: 3,
      contrast: 20,
      blacks: -6,
      midGrayGamma: 1.06,
      whites: 8,
      redWeight: 30,
      greenWeight: 59,
      blueWeight: 11,
      grain: 14,
      vignette: 16,
    },
  },
  {
    id: 'pure-ink-bw',
    nameEn: 'Pure Ink Black & White',
    nameUr: 'خالص سیاہ اور سفید (2-ٹون)',
    descEn: 'Graphic high-contrast black and white silhouette with zero muddiness.',
    descUr: 'تیز گرافک اسٹائل میں صرف خالص سیاہ اور سفید ٹون۔',
    swatches: ['#000000', '#1A1A1A', '#FFFFFF'],
    patch: {
      toneMode: 'pure-bw',
      intensity: 100,
      brightness: 0,
      contrast: 24,
      blacks: 0,
      midGrayGamma: 1.0,
      whites: 0,
      blackThreshold: 126,
      whiteThreshold: 126,
      midGrayLevel: 128,
      thresholdSoftness: 8,
      redWeight: 26,
      greenWeight: 66,
      blueWeight: 8,
      grain: 0,
      vignette: 0,
    },
  },
  {
    id: 'matte-gray',
    nameEn: 'Soft Matte Gray',
    nameUr: 'سافٹ میٹ گرے',
    descEn: 'Lifted charcoal blacks and silky editorial grays for calm documentary footage.',
    descUr: 'نرم چارکول بلیک اور ملائم گرے شیڈز، ڈاکیومنٹری ویڈیوز کے لیے بہترین۔',
    swatches: ['#262626', '#8E8E8E', '#E4E4E4'],
    patch: {
      toneMode: 'grayscale',
      intensity: 100,
      brightness: 4,
      contrast: -12,
      blacks: 16,
      midGrayGamma: 1.08,
      whites: -12,
      redWeight: 24,
      greenWeight: 68,
      blueWeight: 8,
      grain: 5,
      vignette: 10,
    },
  },
  {
    id: 'red-filter-drama',
    nameEn: 'Dramatic Red Filter',
    nameUr: 'ڈرامائی ریڈ فلٹر اسکائی',
    descEn: 'Darkens blue skies deeply while keeping skin tones and clouds bright.',
    descUr: 'نیلے آسمان کو گہرا سیاہ اور بادلوں و چہروں کو روشن دکھاتا ہے۔',
    swatches: ['#050505', '#686868', '#FAFAFA'],
    patch: {
      toneMode: 'grayscale',
      intensity: 100,
      brightness: -2,
      contrast: 32,
      blacks: -12,
      midGrayGamma: 0.98,
      whites: 14,
      redWeight: 78,
      greenWeight: 20,
      blueWeight: 2,
      grain: 6,
      vignette: 18,
    },
  },
  {
    id: 'newsprint-gray',
    nameEn: 'Archival Newsprint',
    nameUr: 'آرکائیو اخبار گرے',
    descEn: 'Crisp documentary press print with punchy midtones and subtle texture.',
    descUr: 'پرانے اخبار اور دستاویزی فوٹیج جیسا نمایاں بلیک اینڈ گرے لُک۔',
    swatches: ['#1A1A1A', '#757575', '#ECECEC'],
    patch: {
      toneMode: 'grayscale',
      intensity: 100,
      brightness: 2,
      contrast: 28,
      blacks: 6,
      midGrayGamma: 0.96,
      whites: -4,
      redWeight: 28,
      greenWeight: 62,
      blueWeight: 10,
      grain: 18,
      vignette: 14,
      filmGateBorder: false,
      softFocus: 0,
      scratches: 0,
      projectorFlicker: 0,
    },
  },
];

export function createDefaultBwConverterConfig(): BwConverterConfig {
  return {
    presetId: 'classic-gray',
    toneMode: 'grayscale',
    intensity: 100,
    brightness: 0,
    contrast: 12,
    blacks: -4,
    midGrayGamma: 1.0,
    whites: 6,
    blackThreshold: 82,
    whiteThreshold: 176,
    midGrayLevel: 132,
    thresholdSoftness: 12,
    redWeight: 22,
    greenWeight: 71,
    blueWeight: 7,
    grain: 0,
    vignette: 0,
    filmGateBorder: false,
    filmGateWidth: 9,
    filmGateRadius: 52,
    softFocus: 0,
    scratches: 0,
    projectorFlicker: 0,
    keepVideoAudio: true,
    videoExportQuality: 'hd',
    imageFormat: 'png',
  };
}
