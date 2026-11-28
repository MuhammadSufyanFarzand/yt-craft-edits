export type RaceReaction = '' | 'happy' | 'sad' | 'shocked' | 'angry' | 'celebrate';

export type StickmanHat = 'none' | 'cap' | 'tophat' | 'helmet' | 'headband';
export type StickmanGlasses = 'none' | 'round' | 'shades';
export type StickmanNeck = 'none' | 'tie' | 'scarf' | 'bowtie';

export type StickmanPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'climb'
  | 'celebrate'
  | 'sad'
  | 'shocked'
  | 'fall'
  | 'crown'
  | 'eliminated';

export interface RaceStoryRow {
  id: string;
  year: string;
  entity: string;
  value: string;
  eventTitle: string;
  eventNote: string;
  reaction: RaceReaction;
  eliminated?: boolean;
}

export interface RaceEntityConfig {
  id: string;
  name: string;
  displayName: string;
  color: string;
  hat: StickmanHat;
  glasses: StickmanGlasses;
  neck: StickmanNeck;
  capColor: string;
  logoDataUrl?: string;
  logoPlacement: 'above' | 'body';
  startOffset: number; // -20 to +20 visual starting offset
}

export type RaceTemplateCategory =
  | 'climb'
  | 'racing'
  | 'skyline'
  | 'scoreboard'
  | 'adventure'
  | 'editorial';

export type RaceTemplateId =
  // Climb & Vertical (6)
  | 'mountain-climb'
  | 'ladder-climb'
  | 'staircase-ascent'
  | 'rock-wall'
  | 'elevator-shaft'
  | 'hot-air-balloon'
  // Racing & Speed (6)
  | 'race-track'
  | 'formula-circuit'
  | 'swimming-pool'
  | 'cycling-peloton'
  | 'horse-derby'
  | 'drag-strip'
  // Skyline & Wealth (6)
  | 'city-skyline'
  | 'money-pile'
  | 'product-boxes'
  | 'oil-barrels'
  | 'stock-candles'
  | 'vault-safe'
  // Scoreboards & Broadcast (5)
  | 'sports-scoreboard'
  | 'tv-news-desk'
  | 'arcade-highscores'
  | 'podium-arena'
  | 'bubble-battle'
  // Space, Sea & Flight (5)
  | 'space-rockets'
  | 'ocean-submarine'
  | 'jet-dogfight'
  | 'tug-of-war'
  | 'bridge-builder'
  // Editorial & Classic Charts (4)
  | 'chalkboard-bars'
  | 'paper-timeline'
  | 'thermometer-gauges'
  | 'radial-speedometer';

export interface RaceTemplateMeta {
  id: RaceTemplateId;
  name: string;
  category: RaceTemplateCategory;
  shortDesc: string;
  accent: string;
}

export type RaceAspectRatio = '16:9' | '9:16';
export type RaceThemeMode = 'dark' | 'light' | 'colorful';
export type RaceFontChoice = 'jakarta' | 'oswald' | 'playfair' | 'mono';

export interface RaceStorySettings {
  title: string;
  subtitle: string;
  valueSuffix: string;
  aspectRatio: RaceAspectRatio;
  theme: RaceThemeMode;
  font: RaceFontChoice;
  secondsPerYear: number;
  eventPauseSec: number;
  showValues: boolean;
  showEventCards: boolean;
  showHost: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0 to 1
  exportFps: 30 | 60;
}

export interface RaceValidationError {
  rowIndex: number; // 1-based row number in table (0 for global warning)
  field: 'year' | 'entity' | 'value' | 'eventNote' | 'global';
  message: string;
}

export interface RaceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'spark' | 'confetti' | 'shard';
  rot?: number;
}

export interface RaceRankArrow {
  entityName: string;
  delta: number; // +1, -1, etc.
  bornAt: number;
}

export interface EntityFrameState {
  name: string;
  config: RaceEntityConfig;
  value: number;
  prevValue: number;
  velocity: number; // normalized change rate
  rank: number; // 1-based rank
  prevRank: number;
  smoothRank: number; // smoothly interpolated rank for sliding rows
  normalized: number; // 0..1 relative to frame max
  isLeader: boolean;
  isTied: boolean;
  isEliminated: boolean;
  eliminatedAge: number; // seconds since elimination (-1 if active)
  visible: boolean;
  debutProgress: number; // 0..1 entrance animation
  pose: StickmanPose;
  reaction: RaceReaction;
  justOvertook: number; // 0..1 decay
  screenX: number; // updated by template for camera zoom / particle targeting
  screenY: number;
}

export interface ActiveEventState {
  year: number;
  entityName: string;
  title: string;
  note: string;
  reaction: RaceReaction;
  progress: number; // 0..1 across pause duration
  zoomFactor: number; // 0..1 smooth ease in/out
}

export interface RaceRenderState {
  width: number;
  height: number;
  isVertical: boolean;
  theme: RaceThemeMode;
  fontFamily: string;
  displayFontFamily: string;
  settings: RaceStorySettings;
  phase: 'intro' | 'race' | 'event' | 'outro';
  phaseProgress: number; // 0..1 within current phase
  timelineProgress: number; // 0..1 overall video progress
  currentYear: number;
  displayYearLabel: string;
  startYear: number;
  endYear: number;
  totalYearsCount: number;
  maxValue: number;
  entities: EntityFrameState[];
  activeEvent: ActiveEventState | null;
  hostMessage: string;
  hostMood: StickmanPose;
  tickerText: string;
  particles: RaceParticle[];
  rankArrows: RaceRankArrow[];
  logoImages: Record<string, HTMLImageElement>;
}

export type RaceTemplateRenderer = (
  ctx: CanvasRenderingContext2D,
  state: RaceRenderState,
  time: number
) => void;

export interface RaceStoryProjectFile {
  version: 1;
  app: 'RaceStory Studio';
  templateId: RaceTemplateId;
  settings: RaceStorySettings;
  rows: RaceStoryRow[];
  entities: Record<string, RaceEntityConfig>;
}

export const RACE_TEMPLATE_CATEGORIES: { id: 'all' | RaceTemplateCategory; label: string }[] = [
  { id: 'all', label: 'All (32)' },
  { id: 'climb', label: 'Climb & Ascent' },
  { id: 'racing', label: 'Racing & Speed' },
  { id: 'skyline', label: 'Skyline & Wealth' },
  { id: 'scoreboard', label: 'Scoreboards' },
  { id: 'adventure', label: 'Space & Arena' },
  { id: 'editorial', label: 'Editorial' },
];

export const RACE_TEMPLATE_CATALOG: RaceTemplateMeta[] = [
  // Climb & Vertical (6)
  {
    id: 'mountain-climb',
    name: 'Mountain Climb',
    category: 'climb',
    shortDesc: 'Snowy peak with summit flag; stickmen climb slopes and slip on drops.',
    accent: '#38BDF8',
  },
  {
    id: 'ladder-climb',
    name: 'Ladder Climb',
    category: 'climb',
    shortDesc: 'Parallel towering ladders into the sky; rung-by-rung stickman climb.',
    accent: '#F59E0B',
  },
  {
    id: 'staircase-ascent',
    name: 'Grand Staircase',
    category: 'climb',
    shortDesc: 'Monumental rising steps ascending toward a golden crown summit.',
    accent: '#A78BFA',
  },
  {
    id: 'rock-wall',
    name: 'Bouldering Wall',
    category: 'climb',
    shortDesc: 'Colorful indoor climbing wall with safety ropes and chalk grips.',
    accent: '#FB7185',
  },
  {
    id: 'elevator-shaft',
    name: 'Glass Elevators',
    category: 'climb',
    shortDesc: 'Transparent skyscraper lift shafts carrying stickmen up floor by floor.',
    accent: '#2DD4BF',
  },
  {
    id: 'hot-air-balloon',
    name: 'Hot Air Balloons',
    category: 'climb',
    shortDesc: 'Colorful drifting balloons lifting stickman baskets through cloud layers.',
    accent: '#F97316',
  },

  // Racing & Speed (6)
  {
    id: 'race-track',
    name: 'Race Track',
    category: 'racing',
    shortDesc: 'Olympic sprint lanes with overtake speed bursts and leader crown.',
    accent: '#EF4444',
  },
  {
    id: 'formula-circuit',
    name: 'Formula Circuit',
    category: 'racing',
    shortDesc: 'Asphalt pit-lane speedway with checkered curbs and drafting trails.',
    accent: '#F43F5E',
  },
  {
    id: 'swimming-pool',
    name: 'Swim Lanes',
    category: 'racing',
    shortDesc: 'Shimmering aquatic lanes with water ripples, splashes and lane buoys.',
    accent: '#06B6D4',
  },
  {
    id: 'cycling-peloton',
    name: 'Tour Cycling',
    category: 'racing',
    shortDesc: 'Hillside sprint stage with stickmen pedaling racing bicycles.',
    accent: '#EAB308',
  },
  {
    id: 'horse-derby',
    name: 'Stadium Turf',
    category: 'racing',
    shortDesc: 'Lush stadium lanes with turf markers, sprint dust and finish tape.',
    accent: '#22C55E',
  },
  {
    id: 'drag-strip',
    name: 'Rocket Sled Strip',
    category: 'racing',
    shortDesc: 'High-velocity turbo rails with jet exhaust flames and speed lines.',
    accent: '#EC4899',
  },

  // Skyline & Wealth (6)
  {
    id: 'city-skyline',
    name: 'City Skyline',
    category: 'skyline',
    shortDesc: 'Growing & collapsing towers with decade-reactive sky and city lights.',
    accent: '#6366F1',
  },
  {
    id: 'money-pile',
    name: 'Money Coin Pile',
    category: 'skyline',
    shortDesc: 'Towering stacks of gold coins with stickman reacting beside each pile.',
    accent: '#FACC15',
  },
  {
    id: 'product-boxes',
    name: 'Product Stack',
    category: 'skyline',
    shortDesc: 'Growing towers of branded product crates with live stickman reactions.',
    accent: '#F97316',
  },
  {
    id: 'oil-barrels',
    name: 'Barrel Towers',
    category: 'skyline',
    shortDesc: 'Industrial commodity barrel stacks rising across an energy yard.',
    accent: '#94A3B8',
  },
  {
    id: 'stock-candles',
    name: 'Market Candles',
    category: 'skyline',
    shortDesc: 'Financial trading candlesticks with stickmen surfing the live peaks.',
    accent: '#10B981',
  },
  {
    id: 'vault-safe',
    name: 'Gold Bullion Vault',
    category: 'skyline',
    shortDesc: 'Stacking gold bars inside a steel bank vault with guard beams.',
    accent: '#D97706',
  },

  // Scoreboards & Broadcast (5)
  {
    id: 'sports-scoreboard',
    name: 'Sports Scoreboard',
    category: 'scoreboard',
    shortDesc: 'Sliding rank rows, up/down arrows, breaking ticker and mini stickmen.',
    accent: '#3B82F6',
  },
  {
    id: 'tv-news-desk',
    name: 'TV News Bar Race',
    category: 'scoreboard',
    shortDesc: 'Broadcast studio racing bars with LIVE lower-third news ticker.',
    accent: '#DC2626',
  },
  {
    id: 'arcade-highscores',
    name: 'Retro Arcade Board',
    category: 'scoreboard',
    shortDesc: 'Crisp neon cabinet score table with segmented LED meters.',
    accent: '#A855F7',
  },
  {
    id: 'podium-arena',
    name: 'Olympic Podiums',
    category: 'scoreboard',
    shortDesc: 'Spotlight championship pedestals rising and swapping in real time.',
    accent: '#FBBF24',
  },
  {
    id: 'bubble-battle',
    name: 'Bubble Arena',
    category: 'scoreboard',
    shortDesc: 'Proportional floating spheres with stickmen balancing on top.',
    accent: '#34D399',
  },

  // Space, Sea & Flight (5)
  {
    id: 'space-rockets',
    name: 'Space Rockets',
    category: 'adventure',
    shortDesc: 'Launchpads blasting upward through clouds into deep starry orbit.',
    accent: '#818CF8',
  },
  {
    id: 'ocean-submarine',
    name: 'Deep Ocean Dive',
    category: 'adventure',
    shortDesc: 'Underwater sonar depth race with rising bubbles and dive pods.',
    accent: '#0EA5E9',
  },
  {
    id: 'jet-dogfight',
    name: 'Supersonic Jets',
    category: 'adventure',
    shortDesc: 'High-altitude cloud climb with twin contrails and stickman pilots.',
    accent: '#60A5FA',
  },
  {
    id: 'tug-of-war',
    name: 'Territory Arena',
    category: 'adventure',
    shortDesc: 'Power-bar tug battle showing market dominance shifts head-to-head.',
    accent: '#FB923C',
  },
  {
    id: 'bridge-builder',
    name: 'Bridge Spans',
    category: 'adventure',
    shortDesc: 'Extending suspension decks stretching across a dramatic canyon.',
    accent: '#F59E0B',
  },

  // Editorial & Classic Charts (4)
  {
    id: 'chalkboard-bars',
    name: 'Chalkboard Explainer',
    category: 'editorial',
    shortDesc: 'Hand-drawn slate classroom board with crisp chalk bars & stickmen.',
    accent: '#4ADE80',
  },
  {
    id: 'paper-timeline',
    name: 'Financial Broadsheet',
    category: 'editorial',
    shortDesc: 'Editorial newspaper chart with inked columns and headline rules.',
    accent: '#CBD5E1',
  },
  {
    id: 'thermometer-gauges',
    name: 'Mercury Gauges',
    category: 'editorial',
    shortDesc: 'Glass laboratory tubes filling with glowing liquid levels.',
    accent: '#F87171',
  },
  {
    id: 'radial-speedometer',
    name: 'Orbital Rings',
    category: 'editorial',
    shortDesc: 'Concentric radial progress arcs racing around the central year clock.',
    accent: '#22D3EE',
  },
];

export const ENTITY_COLOR_PALETTE = [
  '#3B82F6', // Cobalt Blue
  '#EF4444', // Crimson Red
  '#10B981', // Emerald Green
  '#F59E0B', // Amber Gold
  '#8B5CF6', // Violet
  '#EC4899', // Rose Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#84CC16', // Lime
  '#14B8A6', // Teal
];

export const DEFAULT_RACE_SETTINGS: RaceStorySettings = {
  title: 'The Smartphone Wars (2000–2020)',
  subtitle: 'Global Handset & Smartphone Market Share (%)',
  valueSuffix: '%',
  aspectRatio: '16:9',
  theme: 'dark',
  font: 'jakarta',
  secondsPerYear: 1.8,
  eventPauseSec: 3.5,
  showValues: true,
  showEventCards: true,
  showHost: true,
  soundEnabled: true,
  soundVolume: 0.65,
  exportFps: 30,
};

export interface RaceDatasetPreset {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  valueSuffix: string;
  rows: RaceStoryRow[];
  entityOverrides: Partial<Record<string, Partial<RaceEntityConfig>>>;
}

let rowCounter = 1;
export function makeRowId(): string {
  rowCounter += 1;
  return `r_${Date.now().toString(36)}_${rowCounter}`;
}

function r(
  year: number,
  entity: string,
  value: number,
  eventTitle = '',
  eventNote = '',
  reaction: RaceReaction = '',
  eliminated = false
): RaceStoryRow {
  return {
    id: makeRowId(),
    year: String(year),
    entity,
    value: String(value),
    eventTitle,
    eventNote,
    reaction,
    eliminated,
  };
}

export const SAMPLE_PRESETS: RaceDatasetPreset[] = [
  {
    id: 'phone-wars',
    label: 'Smartphone Wars (2000–2020)',
    title: 'The Smartphone Wars (2000–2020)',
    subtitle: 'Global Mobile Market Share (%)',
    valueSuffix: '%',
    entityOverrides: {
      Nokia: { color: '#3B82F6', hat: 'tophat', capColor: '#1D4ED8', neck: 'tie' },
      Samsung: { color: '#06B6D4', hat: 'cap', capColor: '#0284C7', glasses: 'shades' },
      Apple: { color: '#F43F5E', hat: 'none', glasses: 'round', neck: 'scarf' },
      BlackBerry: { color: '#A855F7', hat: 'helmet', capColor: '#7E22CE', neck: 'bowtie' },
      Xiaomi: { color: '#F97316', hat: 'headband', capColor: '#EA580C' },
    },
    rows: [
      // 2000
      r(2000, 'Nokia', 31, '', '', 'celebrate'),
      r(2000, 'Samsung', 6),
      r(2000, 'BlackBerry', 2),
      // 2003
      r(2003, 'Nokia', 35),
      r(2003, 'Samsung', 11),
      r(2003, 'BlackBerry', 5),
      // 2005
      r(2005, 'Nokia', 38),
      r(2005, 'Samsung', 13),
      r(2005, 'BlackBerry', 9),
      // 2007 - iPhone debut!
      r(2007, 'Nokia', 41, '', '', 'happy'),
      r(2007, 'Samsung', 15),
      r(2007, 'BlackBerry', 14),
      r(2007, 'Apple', 4, 'iPhone Launches!', 'Touchscreen changes phones forever', 'celebrate'),
      // 2009
      r(2009, 'Nokia', 36),
      r(2009, 'Samsung', 19),
      r(2009, 'BlackBerry', 20, 'BlackBerry Peaks', 'Enterprise king hits 20% share', 'happy'),
      r(2009, 'Apple', 14),
      // 2011
      r(2011, 'Nokia', 24, '', '', 'sad'),
      r(2011, 'Samsung', 25),
      r(2011, 'Apple', 19),
      r(2011, 'BlackBerry', 11),
      // 2012 - Samsung overtakes + Xiaomi enters
      r(2012, 'Samsung', 31, 'Samsung Takes #1!', 'Galaxy S3 dominates global sales', 'celebrate'),
      r(2012, 'Apple', 21),
      r(2012, 'Nokia', 11, '', '', 'sad'),
      r(2012, 'BlackBerry', 5, '', '', 'shocked'),
      r(2012, 'Xiaomi', 3),
      // 2014 - Nokia & BlackBerry collapse
      r(2014, 'Samsung', 28),
      r(2014, 'Apple', 20),
      r(2014, 'Xiaomi', 8),
      r(2014, 'Nokia', 2, 'Nokia Sells Phone Unit', 'Microsoft deal ends an era', 'sad'),
      r(2014, 'BlackBerry', 0, '', '', 'sad', true),
      // 2016
      r(2016, 'Samsung', 23),
      r(2016, 'Apple', 18),
      r(2016, 'Xiaomi', 11),
      r(2016, 'Nokia', 0, '', '', 'sad', true),
      // 2018
      r(2018, 'Samsung', 21),
      r(2018, 'Apple', 19),
      r(2018, 'Xiaomi', 14, '', '', 'happy'),
      // 2020
      r(2020, 'Samsung', 22),
      r(2020, 'Apple', 24, 'Apple Claims Crown!', 'iPhone 12 5G surges ahead', 'celebrate'),
      r(2020, 'Xiaomi', 16),
    ],
  },
  {
    id: 'tech-giants',
    label: 'Tech Giants Valuation ($B)',
    title: 'Rise of the Tech Titans (2006–2024)',
    subtitle: 'Market Capitalization ($ Billions)',
    valueSuffix: 'B',
    entityOverrides: {
      Microsoft: { color: '#38BDF8', hat: 'glasses' as never, glasses: 'round', neck: 'tie', capColor: '#0284C7' },
      Apple: { color: '#F43F5E', hat: 'tophat', capColor: '#BE123C' },
      Google: { color: '#22C55E', hat: 'cap', capColor: '#15803D' },
      Amazon: { color: '#F59E0B', hat: 'helmet', capColor: '#B45309' },
      NVIDIA: { color: '#84CC16', hat: 'headband', glasses: 'shades', capColor: '#4D7C0F' },
    },
    rows: [
      r(2006, 'Microsoft', 280),
      r(2006, 'Google', 140),
      r(2006, 'Apple', 72),
      r(2006, 'Amazon', 17),
      r(2006, 'NVIDIA', 12),
      r(2010, 'Apple', 295, 'Apple Passes Microsoft', 'iPhone & iPad fuel surge', 'celebrate'),
      r(2010, 'Microsoft', 235),
      r(2010, 'Google', 190),
      r(2010, 'Amazon', 80),
      r(2010, 'NVIDIA', 9),
      r(2014, 'Apple', 640),
      r(2014, 'Microsoft', 385),
      r(2014, 'Google', 360),
      r(2014, 'Amazon', 145),
      r(2014, 'NVIDIA', 11),
      r(2018, 'Apple', 1000, 'First $1 Trillion Giant', 'Apple crosses historic milestone', 'celebrate'),
      r(2018, 'Amazon', 890),
      r(2018, 'Microsoft', 820),
      r(2018, 'Google', 760),
      r(2018, 'NVIDIA', 150),
      r(2021, 'Apple', 2800),
      r(2021, 'Microsoft', 2500),
      r(2021, 'Google', 1900),
      r(2021, 'Amazon', 1700),
      r(2021, 'NVIDIA', 730),
      r(2024, 'NVIDIA', 3350, 'AI Boom Lifts NVIDIA!', 'GPU demand rockets to #1', 'celebrate'),
      r(2024, 'Apple', 3280),
      r(2024, 'Microsoft', 3120),
      r(2024, 'Google', 2150),
      r(2024, 'Amazon', 2020),
    ],
  },
  {
    id: 'ev-race',
    label: 'Global EV Sales Race (K)',
    title: 'The Electric Vehicle Race (2015–2024)',
    subtitle: 'Annual Plug-In Vehicles Sold (Thousands)',
    valueSuffix: 'K',
    entityOverrides: {
      Tesla: { color: '#EF4444', hat: 'cap', glasses: 'shades', capColor: '#B91C1C' },
      BYD: { color: '#3B82F6', hat: 'helmet', capColor: '#1D4ED8' },
      Volkswagen: { color: '#14B8A6', hat: 'tophat', neck: 'tie', capColor: '#0F766E' },
      Nissan: { color: '#A855F7', hat: 'none', neck: 'scarf', capColor: '#7E22CE' },
    },
    rows: [
      r(2015, 'BYD', 62),
      r(2015, 'Tesla', 51),
      r(2015, 'Nissan', 48),
      r(2015, 'Volkswagen', 38),
      r(2018, 'Tesla', 245, 'Model 3 Scales Up', 'Tesla breaks into mass market', 'celebrate'),
      r(2018, 'BYD', 228),
      r(2018, 'Nissan', 92),
      r(2018, 'Volkswagen', 75),
      r(2020, 'Tesla', 499),
      r(2020, 'Volkswagen', 220),
      r(2020, 'BYD', 180),
      r(2020, 'Nissan', 65),
      r(2022, 'BYD', 1850, 'BYD Surges Past 1.8M', 'Affordable EVs explode globally', 'celebrate'),
      r(2022, 'Tesla', 1314),
      r(2022, 'Volkswagen', 572),
      r(2022, 'Nissan', 95),
      r(2024, 'BYD', 3820, 'BYD Extends Massive Lead', 'Global EV crown secured', 'celebrate'),
      r(2024, 'Tesla', 1790),
      r(2024, 'Volkswagen', 745),
      r(2024, 'Nissan', 120),
    ],
  },
];

export function createDefaultEntityConfig(
  name: string,
  index: number,
  override?: Partial<RaceEntityConfig>
): RaceEntityConfig {
  const color = override?.color || ENTITY_COLOR_PALETTE[index % ENTITY_COLOR_PALETTE.length];
  const hats: StickmanHat[] = ['cap', 'tophat', 'headband', 'helmet', 'none'];
  return {
    id: `ent_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${index}`,
    name,
    displayName: override?.displayName || name,
    color,
    hat: override?.hat && ['none', 'cap', 'tophat', 'helmet', 'headband'].includes(override.hat)
      ? override.hat
      : hats[index % hats.length],
    glasses: override?.glasses || 'none',
    neck: override?.neck || (index % 3 === 0 ? 'tie' : index % 3 === 1 ? 'scarf' : 'none'),
    capColor: override?.capColor || color,
    logoDataUrl: override?.logoDataUrl,
    logoPlacement: override?.logoPlacement || 'above',
    startOffset: override?.startOffset ?? 0,
  };
}
