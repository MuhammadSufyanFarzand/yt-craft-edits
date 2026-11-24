export type Text3DFontId =
  | 'anton'
  | 'bebas'
  | 'montserrat'
  | 'oswald'
  | 'syne'
  | 'playfair'
  | 'pacifico'
  | 'arabic';

export interface Text3DFontDef {
  id: Text3DFontId;
  label: string;
  family: string;
  weight: string;
  sample: string;
}

export const TEXT3D_FONTS: Text3DFontDef[] = [
  {
    id: 'anton',
    label: 'Anton Impact',
    family: '"Anton", Impact, sans-serif',
    weight: '400',
    sample: 'HIGHWAY 3D',
  },
  {
    id: 'bebas',
    label: 'Bebas Cinema',
    family: '"Bebas Neue", sans-serif',
    weight: '400',
    sample: 'EPIC DRONE',
  },
  {
    id: 'montserrat',
    label: 'Montserrat Black',
    family: '"Montserrat", sans-serif',
    weight: '900',
    sample: 'BOLD TITLE',
  },
  {
    id: 'oswald',
    label: 'Oswald Editorial',
    family: '"Oswald", sans-serif',
    weight: '700',
    sample: 'ROUTE 66',
  },
  {
    id: 'syne',
    label: 'Syne Wide',
    family: '"Syne", sans-serif',
    weight: '800',
    sample: 'FUTURE',
  },
  {
    id: 'playfair',
    label: 'Playfair Luxury',
    family: '"Playfair Display", Georgia, serif',
    weight: '900',
    sample: 'Heritage',
  },
  {
    id: 'pacifico',
    label: 'Pacifico Brush',
    family: '"Pacifico", cursive',
    weight: '400',
    sample: 'Road Trip',
  },
  {
    id: 'arabic',
    label: 'Urdu / Arabic Bold',
    family: '"Noto Sans Arabic", "Plus Jakarta Sans", sans-serif',
    weight: '700',
    sample: 'سفر کا آغاز',
  },
];

export type Text3DColorPresetId =
  | 'road-yellow'
  | 'cinema-white'
  | 'neon-cyan'
  | 'hot-sunset'
  | 'gold-24k'
  | 'liquid-chrome'
  | 'crimson-impact'
  | 'emerald-pulse'
  | 'electric-violet'
  | 'road-paint';

export interface Text3DColorPreset {
  id: Text3DColorPresetId;
  nameEn: string;
  nameUr: string;
  fillColor: string;
  fillColor2: string;
  useGradient: boolean;
  extrudeColor: string;
  strokeColor: string;
  strokeWidth: number;
  glowColor: string;
  glowBlur: number;
  blendMode: Text3DBlendMode;
  opacity: number;
}

export type Text3DBlendMode = 'source-over' | 'overlay' | 'screen';

export const TEXT3D_COLOR_PRESETS: Text3DColorPreset[] = [
  {
    id: 'road-yellow',
    nameEn: 'Road Yellow',
    nameUr: 'روڈ پیلا',
    fillColor: '#FDE047',
    fillColor2: '#F59E0B',
    useGradient: true,
    extrudeColor: '#78350F',
    strokeColor: '#1E293B',
    strokeWidth: 2,
    glowColor: '#FACC15',
    glowBlur: 0,
    blendMode: 'source-over',
    opacity: 0.96,
  },
  {
    id: 'cinema-white',
    nameEn: 'Cinema White',
    nameUr: 'سینیما سفید',
    fillColor: '#FFFFFF',
    fillColor2: '#E2E8F0',
    useGradient: true,
    extrudeColor: '#334155',
    strokeColor: '#0F172A',
    strokeWidth: 1.5,
    glowColor: '#FFFFFF',
    glowBlur: 0,
    blendMode: 'source-over',
    opacity: 0.98,
  },
  {
    id: 'neon-cyan',
    nameEn: 'Neon Cyan',
    nameUr: 'نیون سیان',
    fillColor: '#67E8F9',
    fillColor2: '#06B6D4',
    useGradient: true,
    extrudeColor: '#0E7490',
    strokeColor: '#ECFEFF',
    strokeWidth: 1.5,
    glowColor: '#22D3EE',
    glowBlur: 24,
    blendMode: 'source-over',
    opacity: 1,
  },
  {
    id: 'hot-sunset',
    nameEn: 'Hot Sunset',
    nameUr: 'سن سیٹ',
    fillColor: '#FB923C',
    fillColor2: '#EC4899',
    useGradient: true,
    extrudeColor: '#831843',
    strokeColor: '#FFF7ED',
    strokeWidth: 1.5,
    glowColor: '#F43F5E',
    glowBlur: 12,
    blendMode: 'source-over',
    opacity: 0.98,
  },
  {
    id: 'gold-24k',
    nameEn: '24K Gold',
    nameUr: 'گولڈ 3D',
    fillColor: '#FEF08A',
    fillColor2: '#B45309',
    useGradient: true,
    extrudeColor: '#451A03',
    strokeColor: '#FEF9C3',
    strokeWidth: 1.5,
    glowColor: '#F59E0B',
    glowBlur: 8,
    blendMode: 'source-over',
    opacity: 1,
  },
  {
    id: 'liquid-chrome',
    nameEn: 'Chrome Metal',
    nameUr: 'کروم میٹل',
    fillColor: '#F8FAFC',
    fillColor2: '#64748B',
    useGradient: true,
    extrudeColor: '#1E293B',
    strokeColor: '#FFFFFF',
    strokeWidth: 2,
    glowColor: '#94A3B8',
    glowBlur: 6,
    blendMode: 'source-over',
    opacity: 1,
  },
  {
    id: 'crimson-impact',
    nameEn: 'Crimson Red',
    nameUr: 'گہرا لال',
    fillColor: '#FF4D4D',
    fillColor2: '#B91C1C',
    useGradient: true,
    extrudeColor: '#450A0A',
    strokeColor: '#FFFFFF',
    strokeWidth: 2,
    glowColor: '#EF4444',
    glowBlur: 10,
    blendMode: 'source-over',
    opacity: 0.98,
  },
  {
    id: 'emerald-pulse',
    nameEn: 'Emerald Mint',
    nameUr: 'ایمرالڈ گرین',
    fillColor: '#34D399',
    fillColor2: '#059669',
    useGradient: true,
    extrudeColor: '#064E3B',
    strokeColor: '#ECFDF5',
    strokeWidth: 1.5,
    glowColor: '#10B981',
    glowBlur: 14,
    blendMode: 'source-over',
    opacity: 0.98,
  },
  {
    id: 'electric-violet',
    nameEn: 'Electric Violet',
    nameUr: 'الیکٹرک پرپل',
    fillColor: '#C084FC',
    fillColor2: '#4F46E5',
    useGradient: true,
    extrudeColor: '#1E1B4B',
    strokeColor: '#F5F3FF',
    strokeWidth: 1.5,
    glowColor: '#A855F7',
    glowBlur: 18,
    blendMode: 'source-over',
    opacity: 0.98,
  },
  {
    id: 'road-paint',
    nameEn: 'Asphalt Paint',
    nameUr: 'سڑک پینٹ',
    fillColor: '#F8FAFC',
    fillColor2: '#CBD5E1',
    useGradient: false,
    extrudeColor: '#334155',
    strokeColor: '#0F172A',
    strokeWidth: 0,
    glowColor: '#FFFFFF',
    glowBlur: 0,
    blendMode: 'overlay',
    opacity: 0.85,
  },
];

export type Text3DPlacementPresetId =
  | 'road-curve'
  | 'drone-topdown'
  | 'road-flat'
  | 'wall-left'
  | 'standing-3d'
  | 'aerial-arc';

export interface Text3DPlacementPreset {
  id: Text3DPlacementPresetId;
  nameEn: string;
  nameUr: string;
  x: number;
  y: number;
  pitch: number;
  yaw: number;
  roll: number;
  curveBend: number;
  perspective: number;
  extrudeDepth: number;
  shadowIntensity: number;
  fontSize: number;
  letterSpacing: number;
}

export const TEXT3D_PLACEMENT_PRESETS: Text3DPlacementPreset[] = [
  {
    id: 'road-curve',
    nameEn: 'Road Curve 3D',
    nameUr: 'سڑک کا موڑ 3D',
    x: 0.51,
    y: 0.67,
    pitch: 64,
    yaw: -6,
    roll: -4,
    curveBend: 58,
    perspective: 72,
    extrudeDepth: 16,
    shadowIntensity: 0.72,
    fontSize: 96,
    letterSpacing: 10,
  },
  {
    id: 'drone-topdown',
    nameEn: 'Drone Top-Down',
    nameUr: 'اوپر سے ڈرون شاٹ',
    x: 0.5,
    y: 0.55,
    pitch: 16,
    yaw: 0,
    roll: -8,
    curveBend: 18,
    perspective: 42,
    extrudeDepth: 12,
    shadowIntensity: 0.82,
    fontSize: 104,
    letterSpacing: 14,
  },
  {
    id: 'road-flat',
    nameEn: 'Highway Straight',
    nameUr: 'سیدھی سڑک فلیٹ',
    x: 0.5,
    y: 0.72,
    pitch: 70,
    yaw: 0,
    roll: 0,
    curveBend: 0,
    perspective: 80,
    extrudeDepth: 12,
    shadowIntensity: 0.65,
    fontSize: 108,
    letterSpacing: 12,
  },
  {
    id: 'wall-left',
    nameEn: 'Building Wall',
    nameUr: 'عمارت کی دیوار',
    x: 0.36,
    y: 0.45,
    pitch: 6,
    yaw: -42,
    roll: -2,
    curveBend: 0,
    perspective: 68,
    extrudeDepth: 22,
    shadowIntensity: 0.6,
    fontSize: 92,
    letterSpacing: 6,
  },
  {
    id: 'standing-3d',
    nameEn: 'Standing Cinema 3D',
    nameUr: 'کھڑا سینیما 3D',
    x: 0.5,
    y: 0.52,
    pitch: -8,
    yaw: 22,
    roll: 0,
    curveBend: 0,
    perspective: 58,
    extrudeDepth: 28,
    shadowIntensity: 0.75,
    fontSize: 112,
    letterSpacing: 8,
  },
  {
    id: 'aerial-arc',
    nameEn: 'Curved Sky Arc',
    nameUr: 'آسمان پر کرو آرک',
    x: 0.5,
    y: 0.35,
    pitch: -22,
    yaw: 0,
    roll: 0,
    curveBend: -48,
    perspective: 55,
    extrudeDepth: 18,
    shadowIntensity: 0.45,
    fontSize: 94,
    letterSpacing: 12,
  },
];

export type Text3DAnimStyle = 'road-reveal' | 'rise' | 'pop' | 'fade' | 'none';

export interface Text3DLayer {
  id: string;
  text: string;
  /** Normalized 0..1 anchor inside media frame */
  x: number;
  y: number;
  fontSize: number;
  fontId: Text3DFontId;
  letterSpacing: number;
  /** 3D plane pitch (X tilt in degrees, -82..82; positive lays text back onto road/ground) */
  pitch: number;
  /** 3D plane yaw (Y turn in degrees, -75..75) */
  yaw: number;
  /** 3D plane roll (Z spin in degrees, -180..180) */
  roll: number;
  /** Curved road bend (-100..100; positive curves upward/into a right-bending road) */
  curveBend: number;
  /** Perspective camera intensity (15..100) */
  perspective: number;
  /** 3D extruded block thickness (0..40) */
  extrudeDepth: number;
  /** Ground drop-shadow intensity (0..1) */
  shadowIntensity: number;
  fillColor: string;
  fillColor2: string;
  useGradient: boolean;
  extrudeColor: string;
  strokeColor: string;
  strokeWidth: number;
  glowColor: string;
  glowBlur: number;
  opacity: number;
  blendMode: Text3DBlendMode;
  anim: Text3DAnimStyle;
  startTime: number;
  animDuration: number;
  endTime: number;
  /** Subtle motion tracking drift over clip duration (normalized units) */
  driftX: number;
  driftY: number;
  visible: boolean;
}

export function createDefaultText3DLayer(
  id: string,
  presetId: Text3DPlacementPresetId = 'road-curve',
  duration = 8,
  text = 'TURN AHEAD'
): Text3DLayer {
  const p =
    TEXT3D_PLACEMENT_PRESETS.find((item) => item.id === presetId) ?? TEXT3D_PLACEMENT_PRESETS[0];
  const col = TEXT3D_COLOR_PRESETS[0];
  return {
    id,
    text,
    x: p.x,
    y: p.y,
    fontSize: p.fontSize,
    fontId: 'anton',
    letterSpacing: p.letterSpacing,
    pitch: p.pitch,
    yaw: p.yaw,
    roll: p.roll,
    curveBend: p.curveBend,
    perspective: p.perspective,
    extrudeDepth: p.extrudeDepth,
    shadowIntensity: p.shadowIntensity,
    fillColor: col.fillColor,
    fillColor2: col.fillColor2,
    useGradient: col.useGradient,
    extrudeColor: col.extrudeColor,
    strokeColor: col.strokeColor,
    strokeWidth: col.strokeWidth,
    glowColor: col.glowColor,
    glowBlur: col.glowBlur,
    opacity: col.opacity,
    blendMode: col.blendMode,
    anim: 'road-reveal',
    startTime: 0.25,
    animDuration: 1.15,
    endTime: duration,
    driftX: 0,
    driftY: 0,
    visible: true,
  };
}
