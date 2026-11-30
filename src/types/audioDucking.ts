export type AudioDuckingTemplateId =
  | 'youtube-doc'
  | 'podcast-clean'
  | 'cinematic-swell'
  | 'shorts-punch'
  | 'radio-dj'
  | 'vocal-pocket'
  | 'gaming-commentary'
  | 'meditation-soft';

export type DuckingMasterExportMode = 'both-separate' | 'single-mixed';

export type DemoMusicStyle = 'cinematic' | 'lofi' | 'upbeat';

export interface AudioDuckingConfig {
  templateId: AudioDuckingTemplateId;
  /** Speech detection threshold in dBFS (-48 to -10) */
  thresholdDb: number;
  /** How much to reduce background music during speech (-32 to -2 dB) */
  duckAmountDb: number;
  /** Time for music to dip down when speech begins (10 to 500 ms) */
  attackMs: number;
  /** Hold time to keep music ducked across brief pauses between words (0 to 1200 ms) */
  holdMs: number;
  /** Time for music to swell smoothly back up after speech ends (80 to 2200 ms) */
  releaseMs: number;
  /** Lookahead anticipation so music ducks right before the first syllable (0 to 150 ms) */
  lookaheadMs: number;
  /** Dynamic midrange EQ carve (around 1.3 kHz) during speech (-12 to 0 dB) */
  vocalPocketDb: number;
  /** Original voice track gain in dB (-24 to +18) */
  voiceGainDb: number;
  /** Main voiceover Low / Bass EQ shelf in dB (-12 to +12) */
  voiceLowDb: number;
  /** Main voiceover High / Treble EQ shelf in dB (-12 to +12) */
  voiceHighDb: number;
  /** Background music base level before ducking in dB (-30 to +12) */
  musicBaseDb: number;
  /** Background music Low / Bass EQ shelf in dB (-12 to +12) */
  musicLowDb: number;
  /** Background music High / Treble EQ shelf in dB (-12 to +12) */
  musicHighDb: number;
  /** Delay before voice starts so intro music can swell (0 to 8 s) */
  voiceOffsetSec: number;
  /** Start offset inside background music file (seconds) */
  musicOffsetSec: number;
  /** Extra music swell tail after voice finishes (0 to 8 s) */
  outroTailSec: number;
  /** Smooth fade-in on background music (0 to 5 s) */
  fadeInSec: number;
  /** Smooth fade-out at the end of the track (0 to 6 s) */
  fadeOutSec: number;
  /** Automatically loop music if shorter than voice + tail */
  loopMusic: boolean;
  /** Apply 85Hz vocal high-pass filter, presence polish & broadcast safety limiter */
  voiceClarityBoost: boolean;
  /** How audio is imported into Master Studio's audio section */
  masterExportMode: DuckingMasterExportMode;
}

export interface AudioDuckingTemplateSpec {
  id: AudioDuckingTemplateId;
  nameEn: string;
  nameUr: string;
  taglineEn: string;
  taglineUr: string;
  accent: string;
  /** Short technical summary shown as unboxed metadata */
  profileSummary: string;
  settings: Partial<AudioDuckingConfig>;
}

export interface SpeechRegion {
  start: number;
  end: number;
}

export interface DuckingAnalysisResult {
  totalDuration: number;
  stepSec: number;
  frameCount: number;
  voicePeaks: Float32Array;
  musicPeaks: Float32Array;
  voiceRmsDb: Float32Array;
  /** Smoothed linear gain multiplier applied to music (0..1) */
  duckGainLinear: Float32Array;
  /** Gain reduction in negative dB (0 down to duckAmountDb) */
  duckReductionDb: Float32Array;
  /** 0..1 intensity of speech activity for dynamic EQ vocal pocket */
  duckActivity: Float32Array;
  speechRegions: SpeechRegion[];
  stats: {
    speechPct: number;
    avgReductionDb: number;
    maxReductionDb: number;
    speechCount: number;
  };
}

export interface MasterAudioTransferTrack {
  blob: Blob;
  name: string;
  volume: number;
  role: 'voice' | 'music' | 'mixed';
  waveform: number[];
  durationSec: number;
}

export const AUDIO_DUCKING_TEMPLATES: AudioDuckingTemplateSpec[] = [
  {
    id: 'youtube-doc',
    nameEn: 'YouTube Documentary',
    nameUr: 'یوٹیوب ڈاکیومنٹری',
    taglineEn: 'Warm, natural dip with smooth swells between sentences',
    taglineUr: 'جملوں کے درمیان نرم اور قدرتی میوزک اتار چڑھاؤ',
    accent: '#2563EB',
    profileSummary: '-14 dB · 110ms / 620ms',
    settings: {
      thresholdDb: -30,
      duckAmountDb: -14,
      attackMs: 110,
      holdMs: 340,
      releaseMs: 620,
      lookaheadMs: 45,
      vocalPocketDb: -3.5,
      voiceGainDb: 1.5,
      musicBaseDb: -5,
      voiceOffsetSec: 1.2,
      outroTailSec: 2.5,
      fadeInSec: 0.8,
      fadeOutSec: 2.0,
      voiceClarityBoost: true,
    },
  },
  {
    id: 'podcast-clean',
    nameEn: 'Podcast & Interview',
    nameUr: 'پوڈکاسٹ اور انٹرویو',
    taglineEn: 'Deep, distraction-free voice clarity with steady hold',
    taglineUr: 'صاف آواز کے لیے گہری اور متوازن آڈیو ڈکنگ',
    accent: '#059669',
    profileSummary: '-18 dB · 55ms / 480ms',
    settings: {
      thresholdDb: -32,
      duckAmountDb: -18,
      attackMs: 55,
      holdMs: 440,
      releaseMs: 480,
      lookaheadMs: 40,
      vocalPocketDb: -4.5,
      voiceGainDb: 2.0,
      musicBaseDb: -6,
      voiceOffsetSec: 1.0,
      outroTailSec: 2.0,
      fadeInSec: 0.6,
      fadeOutSec: 1.8,
      voiceClarityBoost: true,
    },
  },
  {
    id: 'cinematic-swell',
    nameEn: 'Cinematic Storytelling',
    nameUr: 'سنیماٹک اسٹوری ٹیلنگ',
    taglineEn: 'Lush intro swell & dramatic slow musical rises on pauses',
    taglineUr: 'شروع اور وقفوں میں ڈرامائی سنیماٹک میوزک اُبھار',
    accent: '#7C3AED',
    profileSummary: '-12 dB · 230ms / 1200ms',
    settings: {
      thresholdDb: -29,
      duckAmountDb: -12,
      attackMs: 230,
      holdMs: 460,
      releaseMs: 1200,
      lookaheadMs: 80,
      vocalPocketDb: -3.0,
      voiceGainDb: 1.0,
      musicBaseDb: -3.5,
      voiceOffsetSec: 2.4,
      outroTailSec: 3.5,
      fadeInSec: 1.5,
      fadeOutSec: 2.8,
      voiceClarityBoost: true,
    },
  },
  {
    id: 'shorts-punch',
    nameEn: 'Reels / Shorts Punch',
    nameUr: 'ریلز / شارٹس پنچ',
    taglineEn: 'Fast snappy ducking built for high-energy vertical edits',
    taglineUr: 'تیز رفتار شارٹس اور ریلز کے لیے فوری اور انرجیٹک ڈکنگ',
    accent: '#EA580C',
    profileSummary: '-11 dB · 30ms / 220ms',
    settings: {
      thresholdDb: -27,
      duckAmountDb: -11,
      attackMs: 30,
      holdMs: 160,
      releaseMs: 220,
      lookaheadMs: 25,
      vocalPocketDb: -2.5,
      voiceGainDb: 2.5,
      musicBaseDb: -4.5,
      voiceOffsetSec: 0.3,
      outroTailSec: 1.0,
      fadeInSec: 0.25,
      fadeOutSec: 0.8,
      voiceClarityBoost: true,
    },
  },
  {
    id: 'radio-dj',
    nameEn: 'Radio Broadcast DJ',
    nameUr: 'ریڈیو براڈکاسٹ ڈی جے',
    taglineEn: 'Instant deep sidechain ducking with crisp broadcast presence',
    taglineUr: 'فوری گہری ڈکنگ اور ریڈیو براڈکاسٹ طرز کی کرسپ آواز',
    accent: '#DC2626',
    profileSummary: '-22 dB · 20ms / 360ms',
    settings: {
      thresholdDb: -31,
      duckAmountDb: -22,
      attackMs: 20,
      holdMs: 420,
      releaseMs: 360,
      lookaheadMs: 35,
      vocalPocketDb: -5.0,
      voiceGainDb: 3.0,
      musicBaseDb: -3.0,
      voiceOffsetSec: 0.8,
      outroTailSec: 1.8,
      fadeInSec: 0.4,
      fadeOutSec: 1.4,
      voiceClarityBoost: true,
    },
  },
  {
    id: 'vocal-pocket',
    nameEn: 'Smart EQ Vocal Pocket',
    nameUr: 'اسمارٹ EQ ووکل پاکٹ',
    taglineEn: 'Gentle volume dip + deep midrange EQ carve so bass stays full',
    taglineUr: 'ہلکا والیوم ڈپ اور مڈ رینج EQ تاکہ بیس برقرار رہے اور آواز صاف ہو',
    accent: '#0891B2',
    profileSummary: '-8 dB + -8 dB Mid EQ',
    settings: {
      thresholdDb: -30,
      duckAmountDb: -8,
      attackMs: 85,
      holdMs: 300,
      releaseMs: 520,
      lookaheadMs: 40,
      vocalPocketDb: -8.5,
      voiceGainDb: 2.0,
      musicBaseDb: -4.0,
      voiceOffsetSec: 0.8,
      outroTailSec: 2.0,
      fadeInSec: 0.6,
      fadeOutSec: 1.6,
      voiceClarityBoost: true,
    },
  },
  {
    id: 'gaming-commentary',
    nameEn: 'Gaming & Commentary',
    nameUr: 'گیمنگ اور کمنٹری',
    taglineEn: 'Extended hold prevents pumping between quick callouts',
    taglineUr: 'وقفوں میں بار بار آواز اوپر نیچے ہونے سے بچانے والا ہولڈ اسٹائل',
    accent: '#4F46E5',
    profileSummary: '-16 dB · 45ms / 600ms Hold',
    settings: {
      thresholdDb: -28,
      duckAmountDb: -16,
      attackMs: 45,
      holdMs: 600,
      releaseMs: 500,
      lookaheadMs: 30,
      vocalPocketDb: -3.5,
      voiceGainDb: 2.0,
      musicBaseDb: -5.5,
      voiceOffsetSec: 0.4,
      outroTailSec: 1.5,
      fadeInSec: 0.3,
      fadeOutSec: 1.2,
      voiceClarityBoost: true,
    },
  },
  {
    id: 'meditation-soft',
    nameEn: 'Soft Ambient & ASMR',
    nameUr: 'سافٹ ایمبینٹ اور پرسکون',
    taglineEn: 'Ultra-gentle glides with zero abrupt transitions',
    taglineUr: 'انتہائی نرم اور سست تبدیلی تاکہ بالکل جھٹکا محسوس نہ ہو',
    accent: '#0D9488',
    profileSummary: '-9 dB · 360ms / 1500ms',
    settings: {
      thresholdDb: -34,
      duckAmountDb: -9,
      attackMs: 360,
      holdMs: 620,
      releaseMs: 1500,
      lookaheadMs: 95,
      vocalPocketDb: -2.0,
      voiceGainDb: 0.5,
      musicBaseDb: -6.0,
      voiceOffsetSec: 2.0,
      outroTailSec: 3.5,
      fadeInSec: 2.0,
      fadeOutSec: 3.0,
      voiceClarityBoost: false,
    },
  },
];

export function createDefaultAudioDuckingConfig(
  templateId: AudioDuckingTemplateId = 'youtube-doc'
): AudioDuckingConfig {
  const tpl =
    AUDIO_DUCKING_TEMPLATES.find((t) => t.id === templateId) ?? AUDIO_DUCKING_TEMPLATES[0];
  return {
    templateId: tpl.id,
    thresholdDb: -30,
    duckAmountDb: -14,
    attackMs: 110,
    holdMs: 340,
    releaseMs: 620,
    lookaheadMs: 45,
    vocalPocketDb: -3.5,
    voiceGainDb: 1.5,
    voiceLowDb: 0,
    voiceHighDb: 0,
    musicBaseDb: -5,
    musicLowDb: 0,
    musicHighDb: 0,
    voiceOffsetSec: 1.2,
    musicOffsetSec: 0,
    outroTailSec: 2.5,
    fadeInSec: 0.8,
    fadeOutSec: 2.0,
    loopMusic: true,
    voiceClarityBoost: true,
    masterExportMode: 'both-separate',
    ...tpl.settings,
  };
}

export function applyDuckingTemplate(
  current: AudioDuckingConfig,
  templateId: AudioDuckingTemplateId
): AudioDuckingConfig {
  const tpl = AUDIO_DUCKING_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return current;
  return {
    ...current,
    ...tpl.settings,
    templateId: tpl.id,
  };
}
