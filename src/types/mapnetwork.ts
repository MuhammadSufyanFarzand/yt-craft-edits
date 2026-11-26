export type MapAspect = '16:9' | '9:16';

export type MapPresetStyle =
  | 'world-dark'
  | 'world-atlas'
  | 'world-minimal'
  | 'city-tactical'
  | 'regional-terrain'
  | 'custom';

export type MapSignIcon =
  | 'hq'
  | 'pin'
  | 'branch'
  | 'warehouse'
  | 'building'
  | 'flag'
  | 'target'
  | 'plane'
  | 'truck'
  | 'dot';

export type MapRouteStyle =
  | 'curved-solid'
  | 'curved-dashed'
  | 'straight-solid'
  | 'straight-dashed'
  | 'animated-pulse'
  | 'dotted-trail';

export type MapRouteHead = 'arrow' | 'dot' | 'plane' | 'truck' | 'none';

export type MapPlayMode = 'sequential' | 'simultaneous' | 'wave' | 'custom';

export type MapToolMode = 'select' | 'add-pin' | 'connect';

export type MapDatePosition = 'top-right' | 'bottom-left' | 'bottom-right';

export type MapDateStyle = 'broadcast' | 'calendar-chip' | 'minimal';

export interface MapMarker {
  id: string;
  label: string;
  sublabel: string;
  role: 'main' | 'branch';
  icon: MapSignIcon;
  /** Normalized 0..1 position on canvas */
  x: number;
  y: number;
  color: string;
  size: number; // 0.65 .. 1.6
  showLabel: boolean;
  showPulse: boolean;
  appearAt: number; // seconds
  customImageUrl?: string;
}

export interface MapConnection {
  id: string;
  fromId: string;
  toId: string;
  style: MapRouteStyle;
  head: MapRouteHead;
  color: string;
  thickness: number; // 2 .. 14
  curve: number; // -0.55 .. 0.55
  label: string;
  startTime: number; // seconds
  duration: number; // seconds
  glow: boolean;
}

export interface MapNetworkConfig {
  aspect: MapAspect;
  duration: number;
  mapStyle: MapPresetStyle;
  mapDim: number; // 0 .. 0.65
  mapVignette: number; // 0 .. 0.7
  playMode: MapPlayMode;
  routeSpeedSec: number; // default travel duration per connection
  showHeadline: boolean;
  headline: string;
  subtitle: string;
  showDateCounter: boolean;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  datePosition: MapDatePosition;
  dateStyle: MapDateStyle;
  showDayInDate: boolean;
  cameraZoom: boolean;
  showArrivalRipple: boolean;
  markers: MapMarker[];
  connections: MapConnection[];
}

export interface MapBuiltInStyleMeta {
  id: Exclude<MapPresetStyle, 'custom'>;
  nameEn: string;
  nameUr: string;
  accentBg: string;
  swatchA: string;
  swatchB: string;
}

export const MAP_BUILTIN_STYLES: MapBuiltInStyleMeta[] = [
  {
    id: 'city-tactical',
    nameEn: 'City Branches Grid',
    nameUr: 'شہر کا نقشہ (برانچز)',
    accentBg: '#0F172A',
    swatchA: '#1E293B',
    swatchB: '#38BDF8',
  },
  {
    id: 'world-dark',
    nameEn: 'Dark Broadcast World',
    nameUr: 'ڈارک ورلڈ میپ',
    accentBg: '#09111E',
    swatchA: '#0F172A',
    swatchB: '#334155',
  },
  {
    id: 'world-atlas',
    nameEn: 'Editorial Paper Atlas',
    nameUr: 'ونٹیج پیپر اٹلس',
    accentBg: '#DCE8EE',
    swatchA: '#EFE6D5',
    swatchB: '#B7C9D3',
  },
  {
    id: 'world-minimal',
    nameEn: 'Clean Studio Vector',
    nameUr: 'کلین اسٹوڈیو میپ',
    accentBg: '#F1F5F9',
    swatchA: '#FFFFFF',
    swatchB: '#CBD5E1',
  },
  {
    id: 'regional-terrain',
    nameEn: 'Regional Terrain Map',
    nameUr: 'علاقائی ٹیرین میپ',
    accentBg: '#132028',
    swatchA: '#1F363D',
    swatchB: '#2A4D57',
  },
];

export interface MapSignMeta {
  id: MapSignIcon;
  labelEn: string;
  labelUr: string;
}

export const MAP_SIGN_ICONS: MapSignMeta[] = [
  { id: 'hq', labelEn: 'Main HQ', labelUr: 'مین برانچ' },
  { id: 'pin', labelEn: 'Map Pin', labelUr: 'لوکیشن پن' },
  { id: 'branch', labelEn: 'Branch / Shop', labelUr: 'برانچ / شاپ' },
  { id: 'building', labelEn: 'Office Tower', labelUr: 'آفس بلڈنگ' },
  { id: 'warehouse', labelEn: 'Warehouse', labelUr: 'گودام / ہب' },
  { id: 'flag', labelEn: 'Flag', labelUr: 'جھنڈا' },
  { id: 'target', labelEn: 'Radar Beacon', labelUr: 'ریڈار ٹارگٹ' },
  { id: 'plane', labelEn: 'Airport', labelUr: 'ایئرپورٹ' },
  { id: 'truck', labelEn: 'Delivery', labelUr: 'ڈلیوری' },
  { id: 'dot', labelEn: 'City Dot', labelUr: 'سٹی پوائنٹ' },
];

export interface MapRouteStyleMeta {
  id: MapRouteStyle;
  labelEn: string;
  labelUr: string;
}

export const MAP_ROUTE_STYLES: MapRouteStyleMeta[] = [
  { id: 'curved-solid', labelEn: 'Curved Arrow', labelUr: 'مڑا ہوا ایرو' },
  { id: 'curved-dashed', labelEn: 'Curved Dashed', labelUr: 'ڈیشڈ کرو' },
  { id: 'animated-pulse', labelEn: 'Glowing Beam', labelUr: 'چمکدار بیم' },
  { id: 'straight-solid', labelEn: 'Straight Arrow', labelUr: 'سیدھا ایرو' },
  { id: 'straight-dashed', labelEn: 'Straight Dashed', labelUr: 'سیدھی ڈیش لائن' },
  { id: 'dotted-trail', labelEn: 'Dotted Trail', labelUr: 'ڈاٹڈ ٹریک' },
];

export interface MapScenarioPreset {
  id: string;
  nameEn: string;
  nameUr: string;
  descEn: string;
  descUr: string;
  build: (aspect: MapAspect) => MapNetworkConfig;
}

/**
 * Re-computes marker & connection start times cleanly based on selected PlayMode
 * ('sequential', 'simultaneous', 'wave', or leaves 'custom' intact).
 */
export function applyPlayModeTiming(config: MapNetworkConfig): MapNetworkConfig {
  if (config.playMode === 'custom') return config;

  const markers = config.markers.map((m) => ({ ...m }));
  const connections = config.connections.map((c) => ({ ...c }));
  const routeDur = Math.max(0.35, config.routeSpeedSec);

  const markerMap = new Map<string, MapMarker>();
  markers.forEach((m) => markerMap.set(m.id, m));

  // Identify roots (main role or nodes without incoming connections)
  const incomingIds = new Set(connections.map((c) => c.toId));
  markers.forEach((m) => {
    if (m.role === 'main' || !incomingIds.has(m.id)) {
      m.appearAt = 0.2;
    } else {
      m.appearAt = 0.45;
    }
  });

  if (config.playMode === 'simultaneous') {
    const startAt = 0.65;
    connections.forEach((c) => {
      c.startTime = startAt;
      c.duration = routeDur;
      const target = markerMap.get(c.toId);
      if (target && target.role !== 'main') {
        target.appearAt = Number((startAt + routeDur * 0.85).toFixed(2));
      }
    });
    const recommendedDuration = Math.max(4, Math.ceil(startAt + routeDur + 2.0));
    return { ...config, duration: Math.max(config.duration, recommendedDuration), markers, connections };
  }

  if (config.playMode === 'wave') {
    const baseStart = 0.6;
    const step = 0.28;
    let maxEnd = baseStart + routeDur;
    connections.forEach((c, idx) => {
      c.startTime = Number((baseStart + idx * step).toFixed(2));
      c.duration = routeDur;
      const arrive = c.startTime + c.duration * 0.88;
      maxEnd = Math.max(maxEnd, c.startTime + c.duration);
      const target = markerMap.get(c.toId);
      if (target && target.role !== 'main') {
        target.appearAt = Number(arrive.toFixed(2));
      }
    });
    const recommendedDuration = Math.max(5, Math.ceil(maxEnd + 1.6));
    return { ...config, duration: Math.max(config.duration, recommendedDuration), markers, connections };
  }

  // 'sequential': one connection completes and pops its destination before the next launches
  let cursor = 0.65;
  const pauseBetween = 0.22;
  connections.forEach((c) => {
    const src = markerMap.get(c.fromId);
    if (src && src.appearAt > cursor - 0.15) {
      cursor = Number((src.appearAt + 0.2).toFixed(2));
    }
    c.startTime = Number(cursor.toFixed(2));
    c.duration = routeDur;
    const arrive = c.startTime + c.duration;
    const target = markerMap.get(c.toId);
    if (target && target.role !== 'main') {
      target.appearAt = Number((arrive - 0.12).toFixed(2));
    }
    cursor = arrive + pauseBetween;
  });

  const recommendedDuration = Math.max(6, Math.ceil(cursor + 1.5));
  return { ...config, duration: Math.max(config.duration, recommendedDuration), markers, connections };
}

export const MAP_SCENARIO_PRESETS: MapScenarioPreset[] = [
  {
    id: 'hq-city-branches',
    nameEn: 'Main Branch → 5 City Branches',
    nameUr: 'مین برانچ سے 5 سٹی برانچز',
    descEn: 'Central HQ radiating animated arrows to 5 regional branches on a dark city grid.',
    descUr: 'مرکزی ہیڈ آفس سے شہر کے 5 علاقوں میں پھیلتی ہوئی برانچز اور اینیمیٹڈ ایروز۔',
    build: (aspect) => {
      const isVert = aspect === '9:16';
      const base: MapNetworkConfig = {
        aspect,
        duration: 8,
        mapStyle: 'city-tactical',
        mapDim: 0.18,
        mapVignette: 0.35,
        playMode: 'sequential',
        routeSpeedSec: 0.95,
        showHeadline: true,
        headline: 'MAIN BRANCH EXPANSION',
        subtitle: 'HQ Connected to 5 Regional Branches',
        showDateCounter: true,
        startDate: '2021-01-10',
        endDate: '2026-11-26',
        datePosition: 'top-right',
        dateStyle: 'broadcast',
        showDayInDate: true,
        cameraZoom: true,
        showArrivalRipple: true,
        markers: [
          {
            id: 'm-hq',
            label: 'Main Branch (HQ)',
            sublabel: 'Central Hub',
            role: 'main',
            icon: 'hq',
            x: 0.5,
            y: isVert ? 0.48 : 0.52,
            color: '#F59E0B',
            size: 1.25,
            showLabel: true,
            showPulse: true,
            appearAt: 0.2,
          },
          {
            id: 'm-b1',
            label: 'North Branch',
            sublabel: 'Branch 01',
            role: 'branch',
            icon: 'branch',
            x: isVert ? 0.28 : 0.25,
            y: isVert ? 0.25 : 0.26,
            color: '#38BDF8',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.4,
          },
          {
            id: 'm-b2',
            label: 'East Hub',
            sublabel: 'Branch 02',
            role: 'branch',
            icon: 'branch',
            x: isVert ? 0.78 : 0.77,
            y: isVert ? 0.3 : 0.28,
            color: '#38BDF8',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 2.5,
          },
          {
            id: 'm-b3',
            label: 'West Plaza',
            sublabel: 'Branch 03',
            role: 'branch',
            icon: 'pin',
            x: isVert ? 0.2 : 0.2,
            y: isVert ? 0.67 : 0.72,
            color: '#34D399',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 3.6,
          },
          {
            id: 'm-b4',
            label: 'South Depot',
            sublabel: 'Branch 04',
            role: 'branch',
            icon: 'warehouse',
            x: isVert ? 0.54 : 0.58,
            y: isVert ? 0.78 : 0.8,
            color: '#34D399',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 4.7,
          },
          {
            id: 'm-b5',
            label: 'Airport Express',
            sublabel: 'Branch 05',
            role: 'branch',
            icon: 'plane',
            x: isVert ? 0.8 : 0.82,
            y: isVert ? 0.64 : 0.66,
            color: '#F43F5E',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 5.8,
          },
        ],
        connections: [
          {
            id: 'c-1',
            fromId: 'm-hq',
            toId: 'm-b1',
            style: 'curved-solid',
            head: 'arrow',
            color: '#F59E0B',
            thickness: 5,
            curve: 0.22,
            label: '',
            startTime: 0.65,
            duration: 0.95,
            glow: true,
          },
          {
            id: 'c-2',
            fromId: 'm-hq',
            toId: 'm-b2',
            style: 'curved-solid',
            head: 'arrow',
            color: '#38BDF8',
            thickness: 5,
            curve: -0.22,
            label: '',
            startTime: 1.8,
            duration: 0.95,
            glow: true,
          },
          {
            id: 'c-3',
            fromId: 'm-hq',
            toId: 'm-b3',
            style: 'curved-solid',
            head: 'arrow',
            color: '#34D399',
            thickness: 5,
            curve: -0.2,
            label: '',
            startTime: 2.95,
            duration: 0.95,
            glow: true,
          },
          {
            id: 'c-4',
            fromId: 'm-hq',
            toId: 'm-b4',
            style: 'curved-solid',
            head: 'arrow',
            color: '#34D399',
            thickness: 5,
            curve: 0.2,
            label: '',
            startTime: 4.1,
            duration: 0.95,
            glow: true,
          },
          {
            id: 'c-5',
            fromId: 'm-hq',
            toId: 'm-b5',
            style: 'curved-dashed',
            head: 'arrow',
            color: '#F43F5E',
            thickness: 5,
            curve: 0.18,
            label: '',
            startTime: 5.25,
            duration: 0.95,
            glow: true,
          },
        ],
      };
      return applyPlayModeTiming(base);
    },
  },
  {
    id: 'global-simultaneous',
    nameEn: 'Global Hub → Simultaneous Broadcast',
    nameUr: 'گلوبل ہب سے اکٹھے کنکشنز',
    descEn: 'All international branch routes launch simultaneously from HQ across the world map.',
    descUr: 'ورلڈ میپ پر مرکزی برانچ سے تمام ممالک کی برانچز کی طرف ایک ساتھ چلتے ایروز۔',
    build: (aspect) => {
      const base: MapNetworkConfig = {
        aspect,
        duration: 6,
        mapStyle: 'world-dark',
        mapDim: 0.12,
        mapVignette: 0.35,
        playMode: 'simultaneous',
        routeSpeedSec: 1.6,
        showHeadline: true,
        headline: 'GLOBAL NETWORK LAUNCH',
        subtitle: 'Simultaneous Expansion Across 5 Continents',
        showDateCounter: true,
        startDate: '2018-03-01',
        endDate: '2026-10-15',
        datePosition: 'top-right',
        dateStyle: 'broadcast',
        showDayInDate: true,
        cameraZoom: true,
        showArrivalRipple: true,
        markers: [
          {
            id: 'g-hq',
            label: 'Global HQ · Dubai',
            sublabel: 'Headquarters',
            role: 'main',
            icon: 'hq',
            x: 0.61,
            y: 0.5,
            color: '#F59E0B',
            size: 1.25,
            showLabel: true,
            showPulse: true,
            appearAt: 0.2,
          },
          {
            id: 'g-1',
            label: 'London',
            sublabel: 'Europe Hub',
            role: 'branch',
            icon: 'building',
            x: 0.47,
            y: 0.33,
            color: '#38BDF8',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.8,
          },
          {
            id: 'g-2',
            label: 'New York',
            sublabel: 'Americas',
            role: 'branch',
            icon: 'building',
            x: 0.26,
            y: 0.39,
            color: '#38BDF8',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.8,
          },
          {
            id: 'g-3',
            label: 'Tokyo',
            sublabel: 'East Asia',
            role: 'branch',
            icon: 'target',
            x: 0.85,
            y: 0.42,
            color: '#34D399',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.8,
          },
          {
            id: 'g-4',
            label: 'Sydney',
            sublabel: 'APAC',
            role: 'branch',
            icon: 'flag',
            x: 0.86,
            y: 0.77,
            color: '#F43F5E',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.8,
          },
          {
            id: 'g-5',
            label: 'São Paulo',
            sublabel: 'LATAM',
            role: 'branch',
            icon: 'pin',
            x: 0.34,
            y: 0.73,
            color: '#A78BFA',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.8,
          },
        ],
        connections: [
          {
            id: 'gc-1',
            fromId: 'g-hq',
            toId: 'g-1',
            style: 'animated-pulse',
            head: 'arrow',
            color: '#38BDF8',
            thickness: 5,
            curve: 0.25,
            label: '',
            startTime: 0.65,
            duration: 1.6,
            glow: true,
          },
          {
            id: 'gc-2',
            fromId: 'g-hq',
            toId: 'g-2',
            style: 'animated-pulse',
            head: 'plane',
            color: '#38BDF8',
            thickness: 5,
            curve: 0.3,
            label: '',
            startTime: 0.65,
            duration: 1.6,
            glow: true,
          },
          {
            id: 'gc-3',
            fromId: 'g-hq',
            toId: 'g-3',
            style: 'animated-pulse',
            head: 'plane',
            color: '#34D399',
            thickness: 5,
            curve: -0.26,
            label: '',
            startTime: 0.65,
            duration: 1.6,
            glow: true,
          },
          {
            id: 'gc-4',
            fromId: 'g-hq',
            toId: 'g-4',
            style: 'animated-pulse',
            head: 'arrow',
            color: '#F43F5E',
            thickness: 5,
            curve: -0.22,
            label: '',
            startTime: 0.65,
            duration: 1.6,
            glow: true,
          },
          {
            id: 'gc-5',
            fromId: 'g-hq',
            toId: 'g-5',
            style: 'animated-pulse',
            head: 'arrow',
            color: '#A78BFA',
            thickness: 5,
            curve: -0.2,
            label: '',
            startTime: 0.65,
            duration: 1.6,
            glow: true,
          },
        ],
      };
      return applyPlayModeTiming(base);
    },
  },
  {
    id: 'documentary-chain',
    nameEn: 'Documentary Route (1 → 2 → 3 → 4)',
    nameUr: 'ڈاکیومنٹری روٹ (ایک کے بعد ایک)',
    descEn: 'Editorial paper atlas tracking a step-by-step route from Stop 1 to Stop 4.',
    descUr: 'ونٹیج اٹلس میپ پر ایک لوکیشن سے دوسری، پھر تیسری اور چوتھی تک چلتا ہوا ڈاکیومنٹری راستہ۔',
    build: (aspect) => {
      const base: MapNetworkConfig = {
        aspect,
        duration: 8,
        mapStyle: 'world-atlas',
        mapDim: 0.04,
        mapVignette: 0.25,
        playMode: 'sequential',
        routeSpeedSec: 1.25,
        showHeadline: true,
        headline: 'HISTORIC TRADE ROUTE',
        subtitle: 'Tracking Every Stop Along the Journey',
        showDateCounter: true,
        startDate: '1995-04-12',
        endDate: '2025-09-20',
        datePosition: 'top-right',
        dateStyle: 'calendar-chip',
        showDayInDate: true,
        cameraZoom: true,
        showArrivalRipple: true,
        markers: [
          {
            id: 'd-1',
            label: '1. Origin City',
            sublabel: 'Start',
            role: 'main',
            icon: 'flag',
            x: 0.22,
            y: 0.42,
            color: '#DC2626',
            size: 1.15,
            showLabel: true,
            showPulse: true,
            appearAt: 0.2,
          },
          {
            id: 'd-2',
            label: '2. Atlantic Port',
            sublabel: 'Checkpoint',
            role: 'branch',
            icon: 'pin',
            x: 0.46,
            y: 0.36,
            color: '#DC2626',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.8,
          },
          {
            id: 'd-3',
            label: '3. Suez Crossing',
            sublabel: 'Transit',
            role: 'branch',
            icon: 'pin',
            x: 0.59,
            y: 0.48,
            color: '#DC2626',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 3.4,
          },
          {
            id: 'd-4',
            label: '4. Final Destination',
            sublabel: 'Arrival',
            role: 'branch',
            icon: 'target',
            x: 0.78,
            y: 0.52,
            color: '#0F766E',
            size: 1.15,
            showLabel: true,
            showPulse: true,
            appearAt: 5.0,
          },
        ],
        connections: [
          {
            id: 'dc-1',
            fromId: 'd-1',
            toId: 'd-2',
            style: 'curved-dashed',
            head: 'arrow',
            color: '#DC2626',
            thickness: 5,
            curve: 0.26,
            label: 'Leg 1',
            startTime: 0.65,
            duration: 1.25,
            glow: false,
          },
          {
            id: 'dc-2',
            fromId: 'd-2',
            toId: 'd-3',
            style: 'curved-dashed',
            head: 'arrow',
            color: '#DC2626',
            thickness: 5,
            curve: -0.22,
            label: 'Leg 2',
            startTime: 2.1,
            duration: 1.25,
            glow: false,
          },
          {
            id: 'dc-3',
            fromId: 'd-3',
            toId: 'd-4',
            style: 'curved-dashed',
            head: 'arrow',
            color: '#0F766E',
            thickness: 5,
            curve: 0.22,
            label: 'Final Leg',
            startTime: 3.55,
            duration: 1.25,
            glow: false,
          },
        ],
      };
      return applyPlayModeTiming(base);
    },
  },
  {
    id: 'supply-wave',
    nameEn: 'Logistics Delivery Wave',
    nameUr: 'سپلائی چین اور ڈلیوری ویو',
    descEn: 'Rapid staggered truck delivery routes from Central Warehouse to regional stores.',
    descUr: 'مرکزی گودام سے مختلف اسٹورز کی طرف تیز لہر میں چلتے ڈلیوری ٹرک روٹس۔',
    build: (aspect) => {
      const base: MapNetworkConfig = {
        aspect,
        duration: 6,
        mapStyle: 'regional-terrain',
        mapDim: 0.14,
        mapVignette: 0.3,
        playMode: 'wave',
        routeSpeedSec: 1.35,
        showHeadline: true,
        headline: 'REGIONAL SUPPLY NETWORK',
        subtitle: 'Central Depot → 4 Distribution Outlets',
        showDateCounter: true,
        startDate: '2024-01-01',
        endDate: '2026-06-30',
        datePosition: 'top-right',
        dateStyle: 'broadcast',
        showDayInDate: true,
        cameraZoom: true,
        showArrivalRipple: true,
        markers: [
          {
            id: 's-hq',
            label: 'Central Warehouse',
            sublabel: 'Dispatch HQ',
            role: 'main',
            icon: 'warehouse',
            x: 0.24,
            y: 0.54,
            color: '#F97316',
            size: 1.2,
            showLabel: true,
            showPulse: true,
            appearAt: 0.2,
          },
          {
            id: 's-1',
            label: 'Store Alpha',
            sublabel: 'North Zone',
            role: 'branch',
            icon: 'branch',
            x: 0.56,
            y: 0.25,
            color: '#22C55E',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 1.8,
          },
          {
            id: 's-2',
            label: 'Store Beta',
            sublabel: 'Midtown',
            role: 'branch',
            icon: 'branch',
            x: 0.78,
            y: 0.42,
            color: '#22C55E',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 2.1,
          },
          {
            id: 's-3',
            label: 'Store Gamma',
            sublabel: 'Harbor',
            role: 'branch',
            icon: 'branch',
            x: 0.73,
            y: 0.74,
            color: '#22C55E',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 2.4,
          },
          {
            id: 's-4',
            label: 'Store Delta',
            sublabel: 'South Valley',
            role: 'branch',
            icon: 'branch',
            x: 0.46,
            y: 0.78,
            color: '#22C55E',
            size: 1.0,
            showLabel: true,
            showPulse: true,
            appearAt: 2.7,
          },
        ],
        connections: [
          {
            id: 'sc-1',
            fromId: 's-hq',
            toId: 's-1',
            style: 'dotted-trail',
            head: 'truck',
            color: '#F97316',
            thickness: 5,
            curve: 0.2,
            label: '',
            startTime: 0.6,
            duration: 1.35,
            glow: true,
          },
          {
            id: 'sc-2',
            fromId: 's-hq',
            toId: 's-2',
            style: 'dotted-trail',
            head: 'truck',
            color: '#38BDF8',
            thickness: 5,
            curve: 0.16,
            label: '',
            startTime: 0.9,
            duration: 1.35,
            glow: true,
          },
          {
            id: 'sc-3',
            fromId: 's-hq',
            toId: 's-3',
            style: 'dotted-trail',
            head: 'truck',
            color: '#22C55E',
            thickness: 5,
            curve: -0.18,
            label: '',
            startTime: 1.2,
            duration: 1.35,
            glow: true,
          },
          {
            id: 'sc-4',
            fromId: 's-hq',
            toId: 's-4',
            style: 'dotted-trail',
            head: 'truck',
            color: '#EAB308',
            thickness: 5,
            curve: -0.22,
            label: '',
            startTime: 1.5,
            duration: 1.35,
            glow: true,
          },
        ],
      };
      return applyPlayModeTiming(base);
    },
  },
];

export function createDefaultMapNetworkConfig(aspect: MapAspect = '16:9'): MapNetworkConfig {
  return MAP_SCENARIO_PRESETS[0].build(aspect);
}
