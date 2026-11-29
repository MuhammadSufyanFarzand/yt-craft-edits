export type BuildingCategory = 'company' | 'apartment' | 'house';

export type BuildingModelId =
  // Company HQ & Commercial (5 distinct structures)
  | 'tech-hq'
  | 'bank-tower'
  | 'startup-office'
  | 'factory-plant'
  | 'retail-flagship'
  // Apartments & Hospitality (4 distinct structures)
  | 'city-apartment'
  | 'luxury-condo'
  | 'classic-flat'
  | 'hotel-plaza'
  // Small Houses & Villas (3 distinct structures)
  | 'suburban-house'
  | 'modern-villa'
  | 'cozy-cottage';

export type BuildingBgMode =
  | 'night'
  | 'day'
  | 'sunset'
  | 'transparent'
  | 'solid'
  | 'green'
  | 'image';

export type BuildingAspect = '16:9' | '9:16';

export type BuildingDoorStyle = 'glass-slide' | 'double-swing' | 'single-swing' | 'cargo-roll';

export type BuildingLogoPlacement = 'rooftop' | 'facade-top' | 'above-door';

export type BuildingTimelinePreset =
  | 'manual-cues'
  | 'floor-by-floor'
  | 'day-to-night'
  | 'company-reveal'
  | 'power-outage';

export interface BuildingStepCue {
  id: string;
  time: number; // seconds
  label: string;
  litWindows: string[]; // array of "row-col" keys that are ON at this cue
  doorOpen: boolean;
  signLit: boolean;
  skyNightAmount: number; // 0 = day, 1 = night
}

export interface BuildingModelMeta {
  id: BuildingModelId;
  category: BuildingCategory;
  nameEn: string;
  nameUr: string;
  structureEn: string;
  structureUr: string;
  floors: number;
  cols: number;
  widthRatio: number;
  heightRatio: number;
  roofStyle:
    | 'flat-glass'
    | 'crown-tower'
    | 'terrace'
    | 'sawtooth'
    | 'awning'
    | 'pitched'
    | 'mansard'
    | 'stepped'
    | 'cottage';
  doorStyle: BuildingDoorStyle;
  defaultFacade: string;
  defaultTrim: string;
  defaultRoof: string;
  defaultSignBg: string;
  defaultCompanyName: string;
}

export interface BuildingStudioConfig {
  modelId: BuildingModelId;
  aspect: BuildingAspect;
  // Editable Identity
  companyName: string;
  showSignboard: boolean;
  signLit: boolean;
  signBgColor: string;
  signTextColor: string;
  // Company Logo on Exterior
  logoDataUrl: string | null;
  logoPlacement: BuildingLogoPlacement;
  logoScale: number; // 0.5..1.8
  logoBackplate: boolean;
  // Building Appearance
  facadeColor: string;
  trimColor: string;
  roofColor: string;
  windowGlowColor: string;
  buildingScale: number; // 0.6..1.35
  // Background
  bgMode: BuildingBgMode;
  bgColor: string;
  showGround: boolean;
  // Current Interactive State (used for Static Image & authoring Timeline Cues)
  litWindows: Record<string, boolean>; // key: "r-c" (r=0 is top floor, r=floors-1 is bottom floor)
  doorOpen: boolean;
  // Timeline Animation
  mode: 'image' | 'timeline';
  timelinePreset: BuildingTimelinePreset;
  duration: number; // 4..14s
  cues: BuildingStepCue[];
}

export const BUILDING_MODEL_CATALOG: BuildingModelMeta[] = [
  // Company HQ & Commercial (5 truly distinct architectural structures)
  {
    id: 'tech-hq',
    category: 'company',
    nameEn: 'Silicon Glass Campus',
    nameUr: 'سلیکون گلاس کیمپس',
    structureEn: 'Cantilevered Twin-Wing HQ',
    structureUr: 'ماڈرن ٹوئن ونگ گلاس HQ',
    floors: 5,
    cols: 6,
    widthRatio: 0.68,
    heightRatio: 0.62,
    roofStyle: 'flat-glass',
    doorStyle: 'glass-slide',
    defaultFacade: '#1E3A5F',
    defaultTrim: '#38BDF8',
    defaultRoof: '#0F172A',
    defaultSignBg: '#0B1324',
    defaultCompanyName: 'APEX TECH',
  },
  {
    id: 'bank-tower',
    category: 'company',
    nameEn: 'Grand Columned Bank',
    nameUr: 'گرینڈ کالم بینک',
    structureEn: 'Neoclassical Dome & Columns',
    structureUr: 'گنبد اور ستونوں والی عمارت',
    floors: 3,
    cols: 6,
    widthRatio: 0.66,
    heightRatio: 0.56,
    roofStyle: 'crown-tower',
    doorStyle: 'double-swing',
    defaultFacade: '#CBD5E1',
    defaultTrim: '#94A3B8',
    defaultRoof: '#334155',
    defaultSignBg: '#1E293B',
    defaultCompanyName: 'NATIONAL BANK',
  },
  {
    id: 'startup-office',
    category: 'company',
    nameEn: 'Creative Loft Studio',
    nameUr: 'کریئیٹو لوفٹ اسٹوڈیو',
    structureEn: 'Brick Warehouse + Glass Wing',
    structureUr: 'اینٹوں کا لوفٹ + گلاس ونگ',
    floors: 4,
    cols: 6,
    widthRatio: 0.66,
    heightRatio: 0.58,
    roofStyle: 'terrace',
    doorStyle: 'glass-slide',
    defaultFacade: '#8B3A2B',
    defaultTrim: '#F59E0B',
    defaultRoof: '#27272A',
    defaultSignBg: '#18181B',
    defaultCompanyName: 'NOVA STUDIO',
  },
  {
    id: 'factory-plant',
    category: 'company',
    nameEn: 'Industrial Factory Plant',
    nameUr: 'انڈسٹریل فیکٹری پلانٹ',
    structureEn: 'Sawtooth Hall + Silos & Stacks',
    structureUr: 'سائلوز، چمنی اور کارگو ہال',
    floors: 2,
    cols: 6,
    widthRatio: 0.74,
    heightRatio: 0.48,
    roofStyle: 'sawtooth',
    doorStyle: 'cargo-roll',
    defaultFacade: '#475569',
    defaultTrim: '#F97316',
    defaultRoof: '#334155',
    defaultSignBg: '#0F172A',
    defaultCompanyName: 'TITAN WORKS',
  },
  {
    id: 'retail-flagship',
    category: 'company',
    nameEn: 'Corner Flagship Store',
    nameUr: 'کارنر فلیگ شپ اسٹور',
    structureEn: 'Glass Showroom + Striped Awning',
    structureUr: 'شیشے کا شو روم اور سائبان',
    floors: 2,
    cols: 5,
    widthRatio: 0.64,
    heightRatio: 0.5,
    roofStyle: 'awning',
    doorStyle: 'double-swing',
    defaultFacade: '#E2E8F0',
    defaultTrim: '#B91C1C',
    defaultRoof: '#7F1D1D',
    defaultSignBg: '#991B1B',
    defaultCompanyName: 'METRO STORE',
  },

  // Apartments & Hospitality (4 truly distinct architectural structures)
  {
    id: 'city-apartment',
    category: 'apartment',
    nameEn: 'Metro Brick Apartments',
    nameUr: 'میٹرو برک اپارٹمنٹس',
    structureEn: 'U-Wing Brick + Fire Escape',
    structureUr: 'فائر اسکیپ ونگ اپارٹمنٹس',
    floors: 5,
    cols: 5,
    widthRatio: 0.58,
    heightRatio: 0.65,
    roofStyle: 'terrace',
    doorStyle: 'double-swing',
    defaultFacade: '#9A3412',
    defaultTrim: '#D6D3D1',
    defaultRoof: '#431407',
    defaultSignBg: '#1E293B',
    defaultCompanyName: 'PARK RESIDENCE',
  },
  {
    id: 'luxury-condo',
    category: 'apartment',
    nameEn: 'Sky-Garden Residences',
    nameUr: 'اسکائی گارڈن کونڈو',
    structureEn: 'Stepped Terraces & Balconies',
    structureUr: 'اسٹیپڈ ٹیرس اور بالکونیاں',
    floors: 5,
    cols: 4,
    widthRatio: 0.56,
    heightRatio: 0.68,
    roofStyle: 'stepped',
    doorStyle: 'glass-slide',
    defaultFacade: '#E2E8F0',
    defaultTrim: '#0EA5E9',
    defaultRoof: '#334155',
    defaultSignBg: '#0F172A',
    defaultCompanyName: 'SKYLINE CONDOS',
  },
  {
    id: 'classic-flat',
    category: 'apartment',
    nameEn: 'Parisian Mansard Block',
    nameUr: 'پیرس کلاسک فلیٹس',
    structureEn: 'Limestone + Slate Mansard Roof',
    structureUr: 'مانسارڈ چھت اور آئرن بالکونی',
    floors: 4,
    cols: 5,
    widthRatio: 0.6,
    heightRatio: 0.62,
    roofStyle: 'mansard',
    doorStyle: 'double-swing',
    defaultFacade: '#E7E5E4',
    defaultTrim: '#78716C',
    defaultRoof: '#334155',
    defaultSignBg: '#1C1917',
    defaultCompanyName: 'ROYAL FLATS',
  },
  {
    id: 'hotel-plaza',
    category: 'apartment',
    nameEn: 'Grand Resort Hotel',
    nameUr: 'گرینڈ ریزورٹ ہوٹل',
    structureEn: 'Central Tower + Twin Wings + Canopy',
    structureUr: 'سینٹرل ٹاور، دو ونگز اور پورچ',
    floors: 5,
    cols: 6,
    widthRatio: 0.74,
    heightRatio: 0.64,
    roofStyle: 'crown-tower',
    doorStyle: 'glass-slide',
    defaultFacade: '#1E293B',
    defaultTrim: '#EAB308',
    defaultRoof: '#0F172A',
    defaultSignBg: '#0F172A',
    defaultCompanyName: 'GRAND PALACE',
  },

  // Small Houses & Villas (3 truly distinct architectural structures)
  {
    id: 'suburban-house',
    category: 'house',
    nameEn: 'Family House & Garage',
    nameUr: 'فیملی ہاؤس اور گیراج',
    structureEn: 'Gable Roof + Porch + Side Garage',
    structureUr: 'ڈھلوان چھت، برآمدہ اور گیراج',
    floors: 2,
    cols: 4,
    widthRatio: 0.68,
    heightRatio: 0.46,
    roofStyle: 'pitched',
    doorStyle: 'single-swing',
    defaultFacade: '#FEF3C7',
    defaultTrim: '#B45309',
    defaultRoof: '#6B2A1A',
    defaultSignBg: '#78350F',
    defaultCompanyName: 'MAPLE HOUSE',
  },
  {
    id: 'modern-villa',
    category: 'house',
    nameEn: 'Cantilevered Glass Villa',
    nameUr: 'ماڈرن گلاس ولا ہاؤس',
    structureEn: 'Wide Horizontal Concrete + Pool',
    structureUr: 'چوڑا کنکریٹ ولا اور سوئمنگ پول',
    floors: 2,
    cols: 4,
    widthRatio: 0.72,
    heightRatio: 0.44,
    roofStyle: 'flat-glass',
    doorStyle: 'glass-slide',
    defaultFacade: '#F1F5F9',
    defaultTrim: '#92400E',
    defaultRoof: '#1E293B',
    defaultSignBg: '#0F172A',
    defaultCompanyName: 'VILLA NO. 07',
  },
  {
    id: 'cozy-cottage',
    category: 'house',
    nameEn: 'Stone Countryside Cottage',
    nameUr: 'پتھر کا کوٹیج ہاؤس',
    structureEn: 'Cross-Gable Stone + Chimney + Fence',
    structureUr: 'پتھر کی دیواریں، چمنی اور باڑ',
    floors: 2,
    cols: 3,
    widthRatio: 0.6,
    heightRatio: 0.46,
    roofStyle: 'cottage',
    doorStyle: 'single-swing',
    defaultFacade: '#D6B88D',
    defaultTrim: '#78350F',
    defaultRoof: '#451A03',
    defaultSignBg: '#451A03',
    defaultCompanyName: 'OAK COTTAGE',
  },
];

export function getBuildingModelMeta(id: BuildingModelId): BuildingModelMeta {
  return BUILDING_MODEL_CATALOG.find((m) => m.id === id) || BUILDING_MODEL_CATALOG[0];
}

export function buildInitialLitMap(meta: BuildingModelMeta): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (let r = 0; r < meta.floors; r++) {
    for (let c = 0; c < meta.cols; c++) {
      map[`${r}-${c}`] = (r * 3 + c) % 3 !== 0;
    }
  }
  return map;
}

export function buildDefaultCues(meta: BuildingModelMeta, duration = 6): BuildingStepCue[] {
  const bottomHalf: string[] = [];
  const all: string[] = [];
  for (let r = 0; r < meta.floors; r++) {
    for (let c = 0; c < meta.cols; c++) {
      const k = `${r}-${c}`;
      all.push(k);
      if (r >= Math.floor(meta.floors / 2)) bottomHalf.push(k);
    }
  }
  return [
    {
      id: 'cue_1',
      time: 0,
      label: 'Lights Off · Closed',
      litWindows: [],
      doorOpen: false,
      signLit: false,
      skyNightAmount: 1,
    },
    {
      id: 'cue_2',
      time: Number((duration * 0.28).toFixed(1)),
      label: 'Lower Floors + Door Open',
      litWindows: bottomHalf,
      doorOpen: true,
      signLit: true,
      skyNightAmount: 1,
    },
    {
      id: 'cue_3',
      time: Number((duration * 0.65).toFixed(1)),
      label: 'Full Building Lit',
      litWindows: all,
      doorOpen: true,
      signLit: true,
      skyNightAmount: 1,
    },
  ];
}

export function createDefaultBuildingConfig(
  modelId: BuildingModelId = 'tech-hq',
  aspect: BuildingAspect = '16:9'
): BuildingStudioConfig {
  const meta = getBuildingModelMeta(modelId);
  return {
    modelId,
    aspect,
    companyName: meta.defaultCompanyName,
    showSignboard: true,
    signLit: true,
    signBgColor: meta.defaultSignBg,
    signTextColor: '#FFFFFF',
    logoDataUrl: null,
    logoPlacement: 'rooftop',
    logoScale: 1.0,
    logoBackplate: true,
    facadeColor: meta.defaultFacade,
    trimColor: meta.defaultTrim,
    roofColor: meta.defaultRoof,
    windowGlowColor: '#FDE047',
    buildingScale: 1.0,
    bgMode: 'night',
    bgColor: '#0B1120',
    showGround: true,
    litWindows: buildInitialLitMap(meta),
    doorOpen: false,
    mode: 'image',
    timelinePreset: 'floor-by-floor',
    duration: 6.0,
    cues: buildDefaultCues(meta, 6.0),
  };
}
