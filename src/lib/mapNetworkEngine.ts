import {
  MapAspect,
  MapConnection,
  MapMarker,
  MapNetworkConfig,
  MapPresetStyle,
  MapSignIcon,
} from '../types/mapnetwork';

export interface MapHitTarget {
  type: 'marker' | 'connection' | 'headline' | 'date';
  id: string;
}

export interface MapHitBox {
  target: MapHitTarget;
  x: number;
  y: number;
  w: number;
  h: number;
  /** For curved connections, sample points along curve for precise click detection */
  curvePoints?: Array<{ x: number; y: number }>;
}

export interface MapRenderOptions {
  isRecording?: boolean;
  customMapImage?: HTMLImageElement | null;
  markerImages?: Map<string, HTMLImageElement>;
  selectedTarget?: MapHitTarget | null;
  hoveredTarget?: MapHitTarget | null;
  /** Live rubber-band connection preview while drawing a route from a marker */
  draftConnection?: { fromId: string; toX: number; toY: number } | null;
  hitBoxesOut?: MapHitBox[];
}

export interface MapExportVideoResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

export function getMapCanvasSize(aspect: MapAspect): { width: number; height: number } {
  return aspect === '9:16' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

const MONTH_SHORT_UPPER = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

const MONTH_FULL_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function parseIsoDateUtc(iso: string): { year: number; month: number; day: number; ms: number } {
  const parts = (iso || '').split('-').map((n) => Number(n));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const y = Math.max(100, Math.min(9999, Math.round(parts[0])));
    const m = Math.max(1, Math.min(12, Math.round(parts[1])));
    const maxD = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const d = Math.max(1, Math.min(maxD, Math.round(parts[2])));
    const dt = new Date(0);
    dt.setUTCFullYear(y, m - 1, d);
    dt.setUTCHours(0, 0, 0, 0);
    return { year: y, month: m, day: d, ms: dt.getTime() };
  }
  const dt = new Date(Date.UTC(2024, 0, 1));
  return { year: 2024, month: 1, day: 1, ms: dt.getTime() };
}

export function interpolateMapDate(
  config: MapNetworkConfig,
  currentTime: number
): { year: number; month: number; day: number; progress: number; startYear: number; endYear: number } {
  const s = parseIsoDateUtc(config.startDate);
  const e = parseIsoDateUtc(config.endDate);

  // Sync date sweep cleanly with map animation: begins at 0.2s and finishes when the last route arrives (or 0.8s before clip end)
  const animStart = 0.2;
  let lastRouteEnd = 0;
  for (const c of config.connections) {
    lastRouteEnd = Math.max(lastRouteEnd, c.startTime + c.duration);
  }
  const animEnd =
    lastRouteEnd > animStart + 0.3
      ? Math.min(config.duration - 0.15, lastRouteEnd)
      : Math.max(animStart + 0.5, config.duration - 0.8);

  const rawProg = Math.max(0, Math.min(1, (currentTime - animStart) / Math.max(0.25, animEnd - animStart)));
  // Smooth slight ease at start & end while keeping continuous ticking through days/months/years
  const prog = rawProg < 0.08
    ? (rawProg / 0.08) * 0.06
    : rawProg > 0.92
      ? 0.94 + ((rawProg - 0.92) / 0.08) * 0.06
      : 0.06 + ((rawProg - 0.08) / 0.84) * 0.88;

  const currentMs = s.ms + (e.ms - s.ms) * prog;
  const cur = new Date(Math.round(currentMs));

  return {
    year: cur.getUTCFullYear(),
    month: cur.getUTCMonth() + 1,
    day: cur.getUTCDate(),
    progress: rawProg,
    startYear: s.year,
    endYear: e.year,
  };
}

function drawAnimatedDateCounter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  unit: number,
  config: MapNetworkConfig,
  currentTime: number,
  isSelected: boolean,
  isHovered: boolean,
  isRecording: boolean,
  hitBoxesOut?: MapHitBox[]
) {
  if (!config.showDateCounter) return;

  const { year, month, day, progress, startYear, endYear } = interpolateMapDate(config, currentTime);
  const dayStr = String(day).padStart(2, '0');
  const monShort = MONTH_SHORT_UPPER[month - 1] ?? 'JAN';
  const monFull = MONTH_FULL_NAMES[month - 1] ?? 'January';
  const yearStr = String(year);

  const padOuter = unit * 0.04;
  const introAlpha = Math.min(1, currentTime / 0.35);

  ctx.save();
  ctx.globalAlpha = isRecording ? introAlpha : 1;

  let boxW = 0;
  let boxH = 0;

  if (config.dateStyle === 'calendar-chip') {
    boxW = unit * (config.showDayInDate ? 0.25 : 0.21);
    boxH = unit * 0.145;
  } else if (config.dateStyle === 'minimal') {
    boxW = unit * (config.showDayInDate ? 0.31 : 0.25);
    boxH = unit * 0.088;
  } else {
    // 'broadcast'
    boxW = unit * (config.showDayInDate ? 0.33 : 0.26);
    boxH = unit * 0.125;
  }

  let bx = w - padOuter - boxW;
  let by = padOuter;
  if (config.datePosition === 'bottom-left') {
    bx = padOuter;
    by = h - padOuter - boxH;
  } else if (config.datePosition === 'bottom-right') {
    bx = w - padOuter - boxW;
    by = h - padOuter - boxH;
  }

  // On 9:16 vertical shorts, if top-right overlaps headline, move date counter cleanly below headline
  if (w < h && config.datePosition === 'top-right' && config.showHeadline) {
    by = padOuter + unit * 0.125;
  }

  if (config.dateStyle === 'calendar-chip') {
    // Tear-off style documentary calendar date block (Month red header + Day + Year)
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Top crimson header bar for Month + Year
    const headerH = boxH * 0.36;
    ctx.save();
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.clip();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(bx, by, boxW, headerH);
    ctx.restore();

    ctx.strokeStyle =
      !isRecording && isSelected
        ? '#3B82F6'
        : !isRecording && isHovered
          ? 'rgba(59,130,246,0.7)'
          : 'rgba(15,23,42,0.22)';
    ctx.lineWidth = !isRecording && isSelected ? 3 : 1.5;
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(headerH * 0.56)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(monShort, bx + boxW * 0.5, by + headerH * 0.54);

    // Big Day + Year body
    ctx.fillStyle = '#0F172A';
    if (config.showDayInDate) {
      ctx.font = `800 ${Math.round(boxH * 0.34)}px "JetBrains Mono", monospace`;
      ctx.fillText(`${dayStr} · ${yearStr}`, bx + boxW * 0.5, by + headerH + (boxH - headerH) * 0.48);
    } else {
      ctx.font = `800 ${Math.round(boxH * 0.38)}px "JetBrains Mono", monospace`;
      ctx.fillText(yearStr, bx + boxW * 0.5, by + headerH + (boxH - headerH) * 0.48);
    }

    // Thin progress rail at bottom of card
    const barM = boxW * 0.08;
    const barW = boxW - barM * 2;
    const barY = by + boxH - 8;
    ctx.fillStyle = '#E2E8F0';
    drawRoundedRectPath(ctx, bx + barM, barY, barW, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    drawRoundedRectPath(ctx, bx + barM, barY, Math.max(4, barW * progress), 4, 2);
    ctx.fill();
  } else if (config.dateStyle === 'minimal') {
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, 12);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle =
      !isRecording && isSelected
        ? '#3B82F6'
        : !isRecording && isHovered
          ? 'rgba(59,130,246,0.65)'
          : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = !isRecording && isSelected ? 2.5 : 1.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(boxH * 0.44)}px "JetBrains Mono", monospace`;
    const text = config.showDayInDate ? `${dayStr} ${monShort} ${yearStr}` : `${monFull} ${yearStr}`;
    ctx.fillText(text, bx + boxW / 2, by + boxH * 0.46, boxW - 20);

    // Subtle timeline bar
    const barPad = 14;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(bx + barPad, by + boxH - 9, boxW - barPad * 2, 3);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(bx + barPad, by + boxH - 9, (boxW - barPad * 2) * progress, 3);
  } else {
    // 'broadcast' — Crisp Documentary Day / Month / Year Segmented Readout Plate
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle =
      !isRecording && isSelected
        ? '#3B82F6'
        : !isRecording && isHovered
          ? 'rgba(59,130,246,0.7)'
          : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = !isRecording && isSelected ? 2.8 : 1.3;
    ctx.stroke();

    const innerPadX = boxW * 0.065;
    const innerPadY = boxH * 0.14;
    const contentW = boxW - innerPadX * 2;
    const valY = by + boxH * 0.46;
    const lblY = by + innerPadY + 2;

    const lblSize = Math.round(boxH * 0.13);
    const valSize = Math.round(boxH * 0.32);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';

    if (config.showDayInDate) {
      const col1X = bx + innerPadX + contentW * 0.16;
      const col2X = bx + innerPadX + contentW * 0.47;
      const col3X = bx + innerPadX + contentW * 0.81;

      // Subtle vertical dividers
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + innerPadX + contentW * 0.31, by + boxH * 0.18);
      ctx.lineTo(bx + innerPadX + contentW * 0.31, by + boxH * 0.72);
      ctx.moveTo(bx + innerPadX + contentW * 0.63, by + boxH * 0.18);
      ctx.lineTo(bx + innerPadX + contentW * 0.63, by + boxH * 0.72);
      ctx.stroke();

      // Micro column headers
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 ${lblSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('DAY', col1X, lblY);
      ctx.fillText('MONTH', col2X, lblY);
      ctx.fillText('YEAR', col3X, lblY);

      // Tabular live values
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#38BDF8';
      ctx.font = `800 ${valSize}px "JetBrains Mono", monospace`;
      ctx.fillText(dayStr, col1X, valY + 3);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(valSize * 0.92)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(monShort, col2X, valY + 3);

      ctx.fillStyle = '#F59E0B';
      ctx.font = `800 ${valSize}px "JetBrains Mono", monospace`;
      ctx.fillText(yearStr, col3X, valY + 3);
    } else {
      const col1X = bx + innerPadX + contentW * 0.32;
      const col2X = bx + innerPadX + contentW * 0.75;

      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + innerPadX + contentW * 0.54, by + boxH * 0.18);
      ctx.lineTo(bx + innerPadX + contentW * 0.54, by + boxH * 0.72);
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 ${lblSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('MONTH', col1X, lblY);
      ctx.fillText('YEAR', col2X, lblY);

      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${valSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(monShort, col1X, valY + 3);

      ctx.fillStyle = '#F59E0B';
      ctx.font = `800 ${valSize}px "JetBrains Mono", monospace`;
      ctx.fillText(yearStr, col2X, valY + 3);
    }

    // Bottom progress rail with Start Year -> End Year markers
    const barY = by + boxH * 0.8;
    const barH = Math.max(4, boxH * 0.055);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    drawRoundedRectPath(ctx, bx + innerPadX, barY, contentW, barH, barH / 2);
    ctx.fill();

    const barGrad = ctx.createLinearGradient(bx + innerPadX, 0, bx + innerPadX + contentW, 0);
    barGrad.addColorStop(0, '#38BDF8');
    barGrad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = barGrad;
    drawRoundedRectPath(ctx, bx + innerPadX, barY, Math.max(barH, contentW * progress), barH, barH / 2);
    ctx.fill();

    const microY = by + boxH * 0.91;
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.font = `600 ${Math.round(boxH * 0.11)}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(String(startYear), bx + innerPadX, microY);
    ctx.textAlign = 'right';
    ctx.fillText(String(endYear), bx + boxW - innerPadX, microY);
  }

  ctx.restore();

  if (hitBoxesOut) {
    hitBoxesOut.push({
      target: { type: 'date', id: 'date-range' },
      x: bx,
      y: by,
      w: boxW,
      h: boxH,
    });
  }
}

// ============================================================================
// PROCEDURAL HIGH-RES MAP BACKDROPS (Cached Offscreen Canvases, 100% CORS-Safe)
// ============================================================================

const PROCEDURAL_MAP_CACHE = new Map<string, HTMLCanvasElement>();

// Simplified accurate world landmass polygons in normalized [0..1, 0..1] equirectangular space
const WORLD_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [
    [0.05, 0.22], [0.11, 0.16], [0.2, 0.17], [0.27, 0.21], [0.33, 0.27],
    [0.31, 0.34], [0.27, 0.4], [0.23, 0.45], [0.2, 0.48], [0.22, 0.52],
    [0.19, 0.54], [0.16, 0.49], [0.14, 0.42], [0.11, 0.34], [0.07, 0.27],
  ],
  // Greenland
  [
    [0.34, 0.11], [0.41, 0.1], [0.43, 0.17], [0.39, 0.24], [0.35, 0.2],
  ],
  // South America
  [
    [0.24, 0.54], [0.29, 0.55], [0.35, 0.61], [0.37, 0.68], [0.34, 0.76],
    [0.3, 0.85], [0.27, 0.89], [0.25, 0.82], [0.24, 0.71], [0.22, 0.61],
  ],
  // Europe
  [
    [0.44, 0.27], [0.48, 0.21], [0.54, 0.19], [0.59, 0.22], [0.6, 0.32],
    [0.56, 0.38], [0.52, 0.37], [0.48, 0.39], [0.45, 0.36], [0.45, 0.31],
  ],
  // UK & Ireland
  [
    [0.44, 0.29], [0.46, 0.29], [0.46, 0.33], [0.44, 0.33],
  ],
  // Africa
  [
    [0.44, 0.42], [0.5, 0.4], [0.56, 0.43], [0.6, 0.49], [0.62, 0.55],
    [0.59, 0.65], [0.56, 0.75], [0.52, 0.8], [0.49, 0.75], [0.48, 0.62],
    [0.44, 0.54], [0.42, 0.48],
  ],
  // Madagascar
  [
    [0.61, 0.68], [0.63, 0.69], [0.62, 0.75], [0.6, 0.74],
  ],
  // Asia + Middle East + India + SE Asia
  [
    [0.59, 0.21], [0.69, 0.17], [0.81, 0.19], [0.91, 0.22], [0.92, 0.29],
    [0.86, 0.35], [0.84, 0.43], [0.81, 0.51], [0.78, 0.57], [0.74, 0.54],
    [0.71, 0.59], [0.68, 0.51], [0.64, 0.52], [0.6, 0.48], [0.58, 0.42],
    [0.59, 0.35],
  ],
  // Japan
  [
    [0.86, 0.36], [0.88, 0.38], [0.87, 0.44], [0.85, 0.43],
  ],
  // Indonesia Archipelago
  [
    [0.76, 0.61], [0.81, 0.62], [0.86, 0.64], [0.84, 0.66], [0.77, 0.64],
  ],
  // Australia
  [
    [0.78, 0.71], [0.85, 0.69], [0.9, 0.74], [0.89, 0.82], [0.84, 0.84],
    [0.78, 0.8], [0.77, 0.75],
  ],
  // New Zealand
  [
    [0.93, 0.82], [0.95, 0.83], [0.93, 0.88], [0.91, 0.87],
  ],
];

function drawWorldMapBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: 'world-dark' | 'world-atlas' | 'world-minimal'
) {
  const palette =
    theme === 'world-dark'
      ? {
          oceanTop: '#07101F',
          oceanBot: '#0D1B2E',
          grid: 'rgba(148,163,184,0.09)',
          landFill: '#1B2A41',
          landStroke: '#38BDF8',
          landStrokeAlpha: 0.28,
          subLines: 'rgba(255,255,255,0.05)',
          labelColor: 'rgba(148,163,184,0.22)',
        }
      : theme === 'world-atlas'
        ? {
            oceanTop: '#D2E2EA',
            oceanBot: '#BFD4DF',
            grid: 'rgba(71,85,105,0.14)',
            landFill: '#EFE6D2',
            landStroke: '#8C7A5B',
            landStrokeAlpha: 0.65,
            subLines: 'rgba(140,122,91,0.16)',
            labelColor: 'rgba(71,85,105,0.34)',
          }
        : {
            oceanTop: '#E8EEF5',
            oceanBot: '#DFE7F0',
            grid: 'rgba(100,116,139,0.1)',
            landFill: '#FFFFFF',
            landStroke: '#94A3B8',
            landStrokeAlpha: 0.65,
            subLines: 'rgba(148,163,184,0.18)',
            labelColor: 'rgba(100,116,139,0.32)',
          };

  // Ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, palette.oceanTop);
  grad.addColorStop(1, palette.oceanBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Lat/Lon cartographic grid
  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = Math.max(1, w * 0.0008);
  const cols = 12;
  const rows = 6;
  for (let i = 1; i < cols; i++) {
    const x = (i / cols) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let j = 1; j < rows; j++) {
    const y = (j / rows) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Equator dashed line
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.56);
  ctx.lineTo(w, h * 0.56);
  ctx.stroke();
  ctx.restore();

  // Map landmass framing (keeps aspect clean in 16:9 and 9:16)
  const mapW = w;
  const mapH = h;

  // Draw continents with subtle coastal glow / shadow
  ctx.save();
  for (const poly of WORLD_POLYGONS) {
    ctx.beginPath();
    poly.forEach(([nx, ny], idx) => {
      const px = nx * mapW;
      const py = ny * mapH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();

    ctx.save();
    ctx.shadowColor =
      theme === 'world-dark' ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.08)';
    ctx.shadowBlur = w * 0.012;
    ctx.fillStyle = palette.landFill;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = palette.landStrokeAlpha;
    ctx.strokeStyle = palette.landStroke;
    ctx.lineWidth = Math.max(1.2, w * 0.0014);
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Subtle decorative interior dots / borders on continents
  ctx.fillStyle = palette.subLines;
  const dotStep = Math.round(Math.max(16, w * 0.014));
  for (let y = dotStep; y < h; y += dotStep) {
    for (let x = dotStep; x < w; x += dotStep) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  // Subtle ocean labels
  ctx.fillStyle = palette.labelColor;
  ctx.font = `600 ${Math.round(w * 0.012)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('ATLANTIC OCEAN', w * 0.37, h * 0.49);
  ctx.fillText('INDIAN OCEAN', w * 0.68, h * 0.69);
  ctx.fillText('PACIFIC OCEAN', w * 0.11, h * 0.66);

  // Compass rose in bottom-left for atlas look
  const cx = w * 0.065;
  const cy = h * 0.87;
  const cr = Math.min(w, h) * 0.036;
  ctx.strokeStyle = palette.labelColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - cr * 1.25);
  ctx.lineTo(cx, cy + cr * 1.25);
  ctx.moveTo(cx - cr * 1.25, cy);
  ctx.lineTo(cx + cr * 1.25, cy);
  ctx.stroke();
  ctx.font = `700 ${Math.round(cr * 0.45)}px "JetBrains Mono", monospace`;
  ctx.fillText('N', cx, cy - cr * 1.38);
  ctx.restore();
}

function drawCityTacticalMap(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Deep slate architectural city map
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, h);

  // Subtle park zones
  const parks: Array<[number, number, number, number]> = [
    [0.08, 0.14, 0.14, 0.13],
    [0.64, 0.12, 0.17, 0.14],
    [0.38, 0.66, 0.15, 0.15],
    [0.77, 0.74, 0.14, 0.14],
  ];
  ctx.fillStyle = '#132A2E';
  for (const [x, y, pw, ph] of parks) {
    drawRoundedRectPath(ctx, x * w, y * h, pw * w, ph * h, 14);
    ctx.fill();
  }

  // City blocks & minor street grid
  ctx.strokeStyle = 'rgba(148,163,184,0.11)';
  ctx.lineWidth = Math.max(1, w * 0.0011);
  const stepX = w / 22;
  const stepY = h / 14;
  for (let x = stepX; x < w; x += stepX) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = stepY; y < h; y += stepY) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Building footprints (subtle blocks)
  ctx.fillStyle = 'rgba(30,41,59,0.72)';
  for (let gx = 0; gx < 22; gx++) {
    for (let gy = 0; gy < 14; gy++) {
      const hash = ((gx * 37 + gy * 71) % 19) / 19;
      if (hash > 0.42) {
        const bx = gx * stepX + stepX * 0.14;
        const by = gy * stepY + stepY * 0.16;
        const bw = stepX * (0.45 + hash * 0.26);
        const bh = stepY * (0.42 + (1 - hash) * 0.25);
        ctx.fillRect(bx, by, bw, bh);
      }
    }
  }

  // Winding river running across the city
  ctx.save();
  ctx.strokeStyle = '#0C2D48';
  ctx.lineWidth = Math.min(w, h) * 0.052;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.05, h * 0.34);
  ctx.bezierCurveTo(w * 0.26, h * 0.28, w * 0.36, h * 0.62, w * 0.62, h * 0.56);
  ctx.bezierCurveTo(w * 0.79, h * 0.52, w * 0.88, h * 0.34, w * 1.05, h * 0.42);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56,189,248,0.16)';
  ctx.lineWidth = Math.min(w, h) * 0.056;
  ctx.stroke();
  ctx.restore();

  // Ring road & major highways
  ctx.save();
  ctx.strokeStyle = 'rgba(248,250,252,0.16)';
  ctx.lineWidth = Math.max(2.5, w * 0.003);
  // Central ring road
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.51, w * 0.24, h * 0.28, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Arterial highways radiating out
  const highways: Array<[number, number, number, number]> = [
    [0, h * 0.52, w, h * 0.48],
    [w * 0.5, 0, w * 0.5, h],
    [w * 0.14, 0, w * 0.86, h],
    [w * 0.88, 0, w * 0.12, h],
  ];
  for (const [x1, y1, x2, y2] of highways) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Subtle zone labels
  ctx.fillStyle = 'rgba(148,163,184,0.22)';
  ctx.font = `700 ${Math.round(w * 0.011)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('NORTH DISTRICT', w * 0.24, h * 0.18);
  ctx.fillText('CENTRAL METRO', w * 0.5, h * 0.44);
  ctx.fillText('EAST INDUSTRIAL', w * 0.8, h * 0.2);
  ctx.fillText('SOUTH CORRIDOR', w * 0.56, h * 0.88);
  ctx.restore();
}

function drawRegionalTerrainMap(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#102129');
  grad.addColorStop(0.55, '#152C36');
  grad.addColorStop(1, '#0F1E26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Topographic contour rings
  ctx.save();
  const hills: Array<[number, number, number]> = [
    [0.22, 0.26, 0.24],
    [0.74, 0.3, 0.28],
    [0.44, 0.66, 0.25],
    [0.82, 0.78, 0.2],
  ];
  for (const [hx, hy, hr] of hills) {
    for (let ring = 1; ring <= 6; ring++) {
      ctx.beginPath();
      const rx = hr * w * (ring / 6);
      const ry = hr * h * (ring / 6) * 0.85;
      ctx.ellipse(hx * w, hy * h, rx, ry, ring * 0.22, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(56,189,248,${0.05 + (6 - ring) * 0.016})`;
      ctx.lineWidth = Math.max(1, w * 0.001);
      ctx.stroke();
    }
  }

  // Regional boundary dashed lines
  ctx.strokeStyle = 'rgba(226,232,240,0.16)';
  ctx.lineWidth = Math.max(1.5, w * 0.0014);
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(w * 0.36, 0);
  ctx.lineTo(w * 0.41, h * 0.46);
  ctx.lineTo(w * 0.33, h);
  ctx.moveTo(w * 0.41, h * 0.46);
  ctx.lineTo(w, h * 0.56);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle coordinate ticks
  ctx.fillStyle = 'rgba(148,163,184,0.28)';
  ctx.font = `600 ${Math.round(w * 0.01)}px "JetBrains Mono", monospace`;
  ctx.fillText('31.52° N · 74.35° E', w * 0.04, h * 0.94);
  ctx.restore();
}

function getProceduralMapCanvas(
  style: Exclude<MapPresetStyle, 'custom'>,
  w: number,
  h: number
): HTMLCanvasElement {
  const key = `${style}-${w}x${h}`;
  const cached = PROCEDURAL_MAP_CACHE.get(key);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (ctx) {
    if (style === 'city-tactical') drawCityTacticalMap(ctx, w, h);
    else if (style === 'regional-terrain') drawRegionalTerrainMap(ctx, w, h);
    else drawWorldMapBase(ctx, w, h, style);
  }
  if (PROCEDURAL_MAP_CACHE.size > 16) PROCEDURAL_MAP_CACHE.clear();
  PROCEDURAL_MAP_CACHE.set(key, off);
  return off;
}

// ============================================================================
// GEOMETRY & CURVE UTILITIES
// ============================================================================

function computeControlPoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curve: number
): { cx: number; cy: number } {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  // Perpendicular vector
  const nx = -dy;
  const ny = dx;
  return {
    cx: mx + nx * curve,
    cy: my + ny * curve,
  };
}

function evalQuad(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  t: number
): { x: number; y: number; angle: number } {
  const mt = 1 - t;
  const x = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
  const y = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
  const dxdt = 2 * mt * (cx - x1) + 2 * t * (x2 - cx);
  const dydt = 2 * mt * (cy - y1) + 2 * t * (y2 - cy);
  return { x, y, angle: Math.atan2(dydt, dxdt) };
}

function drawRouteHeadIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  head: MapConnection['head'],
  size: number,
  color: string
) {
  if (head === 'none') return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  if (head === 'arrow') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size * 0.72, 0);
    ctx.lineTo(-size * 0.65, -size * 0.56);
    ctx.lineTo(-size * 0.34, 0);
    ctx.lineTo(-size * 0.65, size * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.35)';
    ctx.lineWidth = Math.max(1, size * 0.08);
    ctx.stroke();
  } else if (head === 'dot') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.22;
    ctx.stroke();
  } else if (head === 'plane') {
    // Crisp sleek airplane silhouette pointing along +X
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.1);
    ctx.beginPath();
    ctx.moveTo(size * 0.85, 0);
    ctx.lineTo(size * 0.15, -size * 0.18);
    ctx.lineTo(-size * 0.22, -size * 0.82);
    ctx.lineTo(-size * 0.42, -size * 0.82);
    ctx.lineTo(-size * 0.18, -size * 0.18);
    ctx.lineTo(-size * 0.68, -size * 0.14);
    ctx.lineTo(-size * 0.85, -size * 0.42);
    ctx.lineTo(-size * 0.96, -size * 0.42);
    ctx.lineTo(-size * 0.82, 0);
    ctx.lineTo(-size * 0.96, size * 0.42);
    ctx.lineTo(-size * 0.85, size * 0.42);
    ctx.lineTo(-size * 0.68, size * 0.14);
    ctx.lineTo(-size * 0.18, size * 0.18);
    ctx.lineTo(-size * 0.42, size * 0.82);
    ctx.lineTo(-size * 0.22, size * 0.82);
    ctx.lineTo(size * 0.15, size * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (head === 'truck') {
    ctx.fillStyle = color;
    drawRoundedRectPath(ctx, -size * 0.72, -size * 0.42, size * 0.95, size * 0.84, size * 0.14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, size * 0.22, -size * 0.34, size * 0.45, size * 0.68, size * 0.12);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1.2, size * 0.08);
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// VECTOR MAP SIGN RENDERERS (10 Crisp Broadcast Icons)
// ============================================================================

function drawSignGlyph(
  ctx: CanvasRenderingContext2D,
  icon: MapSignIcon,
  r: number,
  glyphColor: string
) {
  ctx.save();
  ctx.fillStyle = glyphColor;
  ctx.strokeStyle = glyphColor;
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (icon === 'hq') {
    // 5-point crisp star for Main HQ
    const spikes = 5;
    const outer = r * 0.56;
    const inner = r * 0.26;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'branch') {
    // Storefront awning + base
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.06);
    ctx.lineTo(-r * 0.34, -r * 0.42);
    ctx.lineTo(r * 0.34, -r * 0.42);
    ctx.lineTo(r * 0.44, -r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeRect(-r * 0.34, -r * 0.04, r * 0.68, r * 0.46);
    ctx.fillRect(-r * 0.1, r * 0.14, r * 0.2, r * 0.28);
  } else if (icon === 'building') {
    // Office tower with windows
    ctx.strokeRect(-r * 0.32, -r * 0.48, r * 0.64, r * 0.92);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        ctx.fillRect(
          -r * 0.18 + col * r * 0.22,
          -r * 0.34 + row * r * 0.22,
          r * 0.13,
          r * 0.13
        );
      }
    }
  } else if (icon === 'warehouse') {
    // Gable roof + cargo box
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.06);
    ctx.lineTo(0, -r * 0.46);
    ctx.lineTo(r * 0.48, -r * 0.06);
    ctx.lineTo(r * 0.4, -r * 0.06);
    ctx.lineTo(r * 0.4, r * 0.42);
    ctx.lineTo(-r * 0.4, r * 0.42);
    ctx.lineTo(-r * 0.4, -r * 0.06);
    ctx.closePath();
    ctx.stroke();
    ctx.fillRect(-r * 0.2, r * 0.08, r * 0.4, r * 0.32);
  } else if (icon === 'flag') {
    // Flagpole + pennant
    ctx.beginPath();
    ctx.moveTo(-r * 0.26, r * 0.48);
    ctx.lineTo(-r * 0.26, -r * 0.46);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.44);
    ctx.lineTo(r * 0.42, -r * 0.2);
    ctx.lineTo(-r * 0.24, r * 0.06);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'target') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(0, -r * 0.28);
    ctx.moveTo(0, r * 0.28);
    ctx.lineTo(0, r * 0.56);
    ctx.moveTo(-r * 0.56, 0);
    ctx.lineTo(-r * 0.28, 0);
    ctx.moveTo(r * 0.28, 0);
    ctx.lineTo(r * 0.56, 0);
    ctx.stroke();
  } else if (icon === 'plane') {
    ctx.rotate(-Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(r * 0.52, 0);
    ctx.lineTo(r * 0.1, -r * 0.12);
    ctx.lineTo(-r * 0.12, -r * 0.52);
    ctx.lineTo(-r * 0.26, -r * 0.52);
    ctx.lineTo(-r * 0.1, -r * 0.12);
    ctx.lineTo(-r * 0.42, -r * 0.1);
    ctx.lineTo(-r * 0.52, -r * 0.28);
    ctx.lineTo(-r * 0.58, -r * 0.28);
    ctx.lineTo(-r * 0.48, 0);
    ctx.lineTo(-r * 0.58, r * 0.28);
    ctx.lineTo(-r * 0.52, r * 0.28);
    ctx.lineTo(-r * 0.42, r * 0.1);
    ctx.lineTo(-r * 0.1, r * 0.12);
    ctx.lineTo(-r * 0.26, r * 0.52);
    ctx.lineTo(-r * 0.12, r * 0.52);
    ctx.lineTo(r * 0.1, r * 0.12);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'truck') {
    ctx.fillRect(-r * 0.46, -r * 0.22, r * 0.56, r * 0.42);
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r * 0.12);
    ctx.lineTo(r * 0.34, -r * 0.12);
    ctx.lineTo(r * 0.46, r * 0.04);
    ctx.lineTo(r * 0.46, r * 0.2);
    ctx.lineTo(r * 0.12, r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.24, r * 0.26, r * 0.11, 0, Math.PI * 2);
    ctx.arc(r * 0.28, r * 0.26, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'pin' || icon === 'dot') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMapMarker(
  ctx: CanvasRenderingContext2D,
  marker: MapMarker,
  px: number,
  py: number,
  unit: number,
  currentTime: number,
  isLightMap: boolean,
  customImg: HTMLImageElement | undefined,
  isSelected: boolean,
  isHovered: boolean,
  isRecording: boolean,
  hitBoxesOut?: MapHitBox[]
) {
  const localT = currentTime - marker.appearAt;
  const visible = isRecording ? localT >= 0 : localT >= -0.001;
  const ghostMode = !visible && !isRecording;

  const popProg = visible ? Math.min(1, localT / 0.42) : 1;
  const popScale = visible ? easeOutBack(popProg) : 1;
  const baseRadius = unit * 0.025 * marker.size * (marker.role === 'main' ? 1.18 : 1);

  ctx.save();
  ctx.translate(px, py);
  if (ghostMode) {
    ctx.globalAlpha = 0.26;
  }

  // Animated concentric radar pulse rings once visible
  if (visible && marker.showPulse) {
    const pulseCount = marker.role === 'main' ? 2 : 1;
    for (let i = 0; i < pulseCount; i++) {
      const cycle = ((currentTime * 0.72 + i * 0.5) % 1 + 1) % 1;
      const ringR = baseRadius * (1.05 + cycle * (marker.role === 'main' ? 2.2 : 1.55));
      ctx.save();
      ctx.globalAlpha = (1 - cycle) * 0.52;
      ctx.strokeStyle = marker.color;
      ctx.lineWidth = Math.max(2, unit * 0.003);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.scale(popScale, popScale);

  // Selection / Hover ring (only when not recording)
  if (!isRecording && (isSelected || isHovered)) {
    ctx.save();
    ctx.strokeStyle = isSelected ? '#2563EB' : 'rgba(59,130,246,0.65)';
    ctx.lineWidth = Math.max(2.5, unit * 0.0035);
    ctx.setLineDash(isSelected ? [] : [6, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 1.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Ground anchor shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, baseRadius * 0.88, baseRadius * 0.78, baseRadius * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (marker.icon === 'pin' && !customImg) {
    // Classic teardrop pin shape anchored at (0, 0)
    const pinR = baseRadius * 1.05;
    const pinCy = -pinR * 1.12;
    ctx.save();
    ctx.fillStyle = marker.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.5, unit * 0.0032);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-pinR * 0.9, -pinR * 0.55, -pinR, pinCy - pinR * 0.1, -pinR, pinCy);
    ctx.arc(0, pinCy, pinR, Math.PI, 0, false);
    ctx.bezierCurveTo(pinR, pinCy - pinR * 0.1, pinR * 0.9, -pinR * 0.55, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, pinCy, pinR * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (marker.icon === 'dot' && !customImg) {
    // Minimal broadcast node dot
    ctx.save();
    ctx.fillStyle = marker.color;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(3, unit * 0.004);
    ctx.stroke();
    ctx.restore();
  } else {
    // Crisp circular emblem badge (with subtle bottom pointer for HQ / branches)
    ctx.save();
    ctx.fillStyle = marker.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(3, unit * 0.0038);
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (customImg && customImg.complete && customImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 0.86, 0, Math.PI * 2);
      ctx.clip();
      const s = Math.max((baseRadius * 1.72) / customImg.naturalWidth, (baseRadius * 1.72) / customImg.naturalHeight);
      const dw = customImg.naturalWidth * s;
      const dh = customImg.naturalHeight * s;
      ctx.drawImage(customImg, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    } else {
      drawSignGlyph(ctx, marker.icon, baseRadius, '#FFFFFF');
    }
    ctx.restore();
  }

  // Crisp Broadcast Label Plate below marker
  if (marker.showLabel && marker.label.trim()) {
    const fontSize = Math.round(unit * (marker.role === 'main' ? 0.022 : 0.0185));
    const subSize = Math.round(unit * 0.013);
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const titleW = ctx.measureText(marker.label).width;
    let subW = 0;
    if (marker.sublabel.trim()) {
      ctx.font = `600 ${subSize}px "JetBrains Mono", monospace`;
      subW = ctx.measureText(marker.sublabel).width;
    }
    const padX = fontSize * 0.65;
    const padY = fontSize * 0.34;
    const boxW = Math.max(titleW, subW) + padX * 2;
    const hasSub = Boolean(marker.sublabel.trim());
    const boxH = hasSub ? fontSize + subSize + padY * 2.2 : fontSize + padY * 2;
    const labelY = baseRadius + unit * 0.014;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.32)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = isLightMap ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.88)';
    drawRoundedRectPath(ctx, -boxW / 2, labelY, boxW, boxH, 9);
    ctx.fill();
    ctx.restore();

    // Subtle colored top-edge accent indicator inside plate
    ctx.save();
    ctx.strokeStyle = isSelected && !isRecording ? '#3B82F6' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = isSelected && !isRecording ? 2.5 : 1.2;
    drawRoundedRectPath(ctx, -boxW / 2, labelY, boxW, boxH, 9);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(marker.label, 0, labelY + padY);

    if (hasSub) {
      ctx.fillStyle = marker.color;
      ctx.font = `600 ${subSize}px "JetBrains Mono", monospace`;
      ctx.fillText(marker.sublabel, 0, labelY + padY + fontSize + 3);
    }
    ctx.restore();
  }

  ctx.restore();

  if (hitBoxesOut) {
    const hitR = Math.max(baseRadius * 1.45, unit * 0.038);
    hitBoxesOut.push({
      target: { type: 'marker', id: marker.id },
      x: px - hitR,
      y: py - hitR * 1.35,
      w: hitR * 2,
      h: hitR * 2.5,
    });
  }
}

// ============================================================================
// MAIN ANIMATED ROUTE RENDERER
// ============================================================================

function drawAnimatedConnection(
  ctx: CanvasRenderingContext2D,
  conn: MapConnection,
  from: MapMarker,
  to: MapMarker,
  w: number,
  h: number,
  unit: number,
  currentTime: number,
  showArrivalRipple: boolean,
  isSelected: boolean,
  isHovered: boolean,
  isRecording: boolean,
  hitBoxesOut?: MapHitBox[]
) {
  const x1 = from.x * w;
  const y1 = from.y * h;
  const x2 = to.x * w;
  const y2 = to.y * h;

  const isStraight = conn.style === 'straight-solid' || conn.style === 'straight-dashed';
  const effCurve = isStraight ? 0 : conn.curve;
  const { cx, cy } = computeControlPoint(x1, y1, x2, y2, effCurve);

  // Sample curve points for hit-testing even before route starts
  const curvePts: Array<{ x: number; y: number }> = [];
  const sampleCount = 22;
  for (let i = 0; i <= sampleCount; i++) {
    const pt = evalQuad(x1, y1, cx, cy, x2, y2, i / sampleCount);
    curvePts.push({ x: pt.x, y: pt.y });
  }
  if (hitBoxesOut) {
    hitBoxesOut.push({
      target: { type: 'connection', id: conn.id },
      x: Math.min(x1, x2, cx),
      y: Math.min(y1, y2, cy),
      w: Math.max(x1, x2, cx) - Math.min(x1, x2, cx),
      h: Math.max(y1, y2, cy) - Math.min(y1, y2, cy),
      curvePoints: curvePts,
    });
  }

  const rawProg = (currentTime - conn.startTime) / Math.max(0.1, conn.duration);
  const notStarted = rawProg <= 0;

  if (notStarted && isRecording) return;

  // In edit mode, show a subtle guide line before the arrow launches so user can select/edit it easily
  if (notStarted && !isRecording) {
    ctx.save();
    ctx.strokeStyle = isSelected ? '#3B82F6' : conn.color;
    ctx.globalAlpha = isSelected ? 0.65 : isHovered ? 0.45 : 0.22;
    ctx.lineWidth = Math.max(2, (conn.thickness * unit) / 1080);
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const progress = easeInOutCubic(Math.min(1, rawProg));
  const strokeW = Math.max(2, (conn.thickness * unit) / 1080);
  const steps = Math.max(16, Math.round(64 * progress));

  // Trim end slightly short of destination marker center so arrowhead points cleanly into the pin
  const maxT = Math.min(0.95, progress * 0.95);
  const minT = 0.04;
  if (maxT <= minT) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Build path up to current animated progress
  const tracePartialPath = () => {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = minT + ((maxT - minT) * i) / steps;
      const p = evalQuad(x1, y1, cx, cy, x2, y2, t);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
  };

  // Optional soft outer glow / selection highlight
  if (conn.glow || (!isRecording && (isSelected || isHovered))) {
    ctx.save();
    tracePartialPath();
    ctx.strokeStyle = !isRecording && isSelected ? '#3B82F6' : conn.color;
    ctx.globalAlpha = !isRecording && isSelected ? 0.55 : 0.26;
    ctx.lineWidth = strokeW * 2.8;
    ctx.stroke();
    ctx.restore();
  }

  // Main route stroke
  if (conn.style === 'dotted-trail') {
    const dotSpacing = Math.max(12, strokeW * 2.6);
    const totalLen = Math.hypot(x2 - x1, y2 - y1) * (1 + Math.abs(effCurve) * 0.6);
    const count = Math.max(4, Math.floor((totalLen * (maxT - minT)) / dotSpacing));
    ctx.fillStyle = conn.color;
    for (let i = 0; i <= count; i++) {
      const t = minT + ((maxT - minT) * i) / Math.max(1, count);
      const p = evalQuad(x1, y1, cx, cy, x2, y2, t);
      ctx.beginPath();
      ctx.arc(p.x, p.y, strokeW * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    tracePartialPath();
    ctx.strokeStyle = conn.color;
    ctx.lineWidth = strokeW;
    if (conn.style === 'curved-dashed' || conn.style === 'straight-dashed') {
      ctx.setLineDash([strokeW * 2.8, strokeW * 1.8]);
      ctx.lineDashOffset = -currentTime * 42;
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated traveling light pulse along beam once established
    if (conn.style === 'animated-pulse') {
      const pulseT = minT + ((currentTime * 0.65) % 1) * (maxT - minT);
      const p0 = evalQuad(x1, y1, cx, cy, x2, y2, Math.max(minT, pulseT - 0.08));
      const p1 = evalQuad(x1, y1, cx, cy, x2, y2, pulseT);
      const pGrad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
      pGrad.addColorStop(0, 'rgba(255,255,255,0)');
      pGrad.addColorStop(1, 'rgba(255,255,255,0.95)');
      ctx.strokeStyle = pGrad;
      ctx.lineWidth = strokeW * 1.15;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }

  // Traveling Arrowhead / Plane / Truck right at the active tip
  const tip = evalQuad(x1, y1, cx, cy, x2, y2, maxT);
  const headSize = Math.max(14, strokeW * 3.1);
  drawRouteHeadIcon(ctx, tip.x, tip.y, tip.angle, conn.head, headSize, conn.color);

  // Arrival impact ripple burst right when arrow lands at destination
  if (showArrivalRipple && rawProg >= 0.92 && rawProg <= 1.75) {
    const rProg = Math.min(1, (rawProg - 0.92) / 0.83);
    const ripR = unit * (0.02 + easeOutCubic(rProg) * 0.065);
    ctx.save();
    ctx.globalAlpha = (1 - rProg) * 0.8;
    ctx.strokeStyle = conn.color;
    ctx.lineWidth = Math.max(2.5, strokeW * 0.7);
    ctx.beginPath();
    ctx.arc(x2, y2, ripR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Optional Route Label at midpoint once half drawn
  if (conn.label.trim() && progress > 0.55) {
    const mid = evalQuad(x1, y1, cx, cy, x2, y2, 0.5);
    const labelAlpha = Math.min(1, (progress - 0.55) / 0.25);
    const fz = Math.round(unit * 0.0155);
    ctx.save();
    ctx.globalAlpha = labelAlpha;
    ctx.font = `700 ${fz}px "JetBrains Mono", monospace`;
    const tw = ctx.measureText(conn.label).width;
    const bw = tw + fz * 1.1;
    const bh = fz * 1.75;
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    drawRoundedRectPath(ctx, mid.x - bw / 2, mid.y - bh / 2, bw, bh, 7);
    ctx.fill();
    ctx.strokeStyle = conn.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(conn.label, mid.x, mid.y + 1);
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// MAIN SCENE RENDERER
// ============================================================================

export function renderMapNetworkFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: MapNetworkConfig,
  currentTime: number,
  options: MapRenderOptions = {}
) {
  const {
    isRecording = false,
    customMapImage = null,
    markerImages,
    selectedTarget = null,
    hoveredTarget = null,
    draftConnection = null,
    hitBoxesOut,
  } = options;

  const unit = Math.min(w, h);
  const isLightMap = config.mapStyle === 'world-atlas' || config.mapStyle === 'world-minimal';

  ctx.clearRect(0, 0, w, h);

  // Optional gentle cinematic Ken Burns camera zoom during playback
  const camZoom =
    config.cameraZoom && isRecording
      ? 1 + 0.055 * (Math.min(config.duration, Math.max(0, currentTime)) / Math.max(1, config.duration))
      : 1;

  ctx.save();
  if (camZoom !== 1) {
    ctx.translate(w / 2, h / 2);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-w / 2, -h / 2);
  }

  // 1. Map Backdrop
  if (config.mapStyle === 'custom' && customMapImage && customMapImage.complete && customMapImage.naturalWidth > 0) {
    const scale = Math.max(w / customMapImage.naturalWidth, h / customMapImage.naturalHeight);
    const dw = customMapImage.naturalWidth * scale;
    const dh = customMapImage.naturalHeight * scale;
    ctx.drawImage(customMapImage, (w - dw) / 2, (h - dh) / 2, dw, dh);
  } else {
    const fallbackStyle: Exclude<MapPresetStyle, 'custom'> =
      config.mapStyle === 'custom' ? 'city-tactical' : config.mapStyle;
    const mapCanvas = getProceduralMapCanvas(fallbackStyle, w, h);
    ctx.drawImage(mapCanvas, 0, 0, w, h);
  }

  // 2. Optional Map Dim & Vignette (makes pins & animated arrows pop cleanly)
  if (config.mapDim > 0) {
    ctx.fillStyle = `rgba(2, 6, 23, ${config.mapDim})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (config.mapVignette > 0) {
    const vig = ctx.createRadialGradient(w / 2, h / 2, unit * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(2, 6, 23, ${config.mapVignette})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Marker lookup
  const markerById = new Map<string, MapMarker>();
  config.markers.forEach((m) => markerById.set(m.id, m));

  // 3. Draw Animated Connections under Markers
  for (const conn of config.connections) {
    const from = markerById.get(conn.fromId);
    const to = markerById.get(conn.toId);
    if (!from || !to) continue;
    drawAnimatedConnection(
      ctx,
      conn,
      from,
      to,
      w,
      h,
      unit,
      currentTime,
      config.showArrivalRipple,
      selectedTarget?.type === 'connection' && selectedTarget.id === conn.id,
      hoveredTarget?.type === 'connection' && hoveredTarget.id === conn.id,
      isRecording,
      hitBoxesOut
    );
  }

  // 4. Draft Rubber-Band Connection Line (when user is drawing a route between 2 pins)
  if (!isRecording && draftConnection) {
    const from = markerById.get(draftConnection.fromId);
    if (from) {
      const fx = from.x * w;
      const fy = from.y * h;
      const tx = draftConnection.toX * w;
      const ty = draftConnection.toY * h;
      const { cx, cy } = computeControlPoint(fx, fy, tx, ty, 0.2);
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = Math.max(3, unit * 0.0045);
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      const angle = Math.atan2(ty - cy, tx - cx);
      drawRouteHeadIcon(ctx, tx, ty, angle, 'arrow', Math.max(16, unit * 0.02), '#38BDF8');
      ctx.restore();
    }
  }

  // 5. Draw Markers (Branches first, Main HQ on top)
  const orderedMarkers = [...config.markers].sort((a, b) =>
    a.role === 'main' && b.role !== 'main' ? 1 : a.role !== 'main' && b.role === 'main' ? -1 : 0
  );
  for (const marker of orderedMarkers) {
    drawMapMarker(
      ctx,
      marker,
      marker.x * w,
      marker.y * h,
      unit,
      currentTime,
      isLightMap,
      markerImages?.get(marker.id),
      selectedTarget?.type === 'marker' && selectedTarget.id === marker.id,
      hoveredTarget?.type === 'marker' && hoveredTarget.id === marker.id,
      isRecording,
      hitBoxesOut
    );
  }

  ctx.restore();

  // 6. Clean Broadcast Headline Plate (Top-Left, unzoomed so it stays rock-steady)
  if (config.showHeadline && (config.headline.trim() || config.subtitle.trim())) {
    const padOuter = unit * 0.04;
    const titleSize = Math.round(unit * 0.032);
    const subSize = Math.round(unit * 0.017);
    const introAlpha = Math.min(1, currentTime / 0.35);

    ctx.save();
    ctx.globalAlpha = isRecording ? introAlpha : 1;
    ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", sans-serif`;
    const tw = config.headline.trim() ? ctx.measureText(config.headline).width : 0;
    ctx.font = `500 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    const sw = config.subtitle.trim() ? ctx.measureText(config.subtitle).width : 0;

    const padX = unit * 0.024;
    const padY = unit * 0.016;
    const boxW = Math.min(w - padOuter * 2, Math.max(tw, sw) + padX * 2);
    const boxH =
      padY * 2 +
      (config.headline.trim() ? titleSize : 0) +
      (config.subtitle.trim() ? subSize + 8 : 0);

    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    drawRoundedRectPath(ctx, padOuter, padOuter, boxW, boxH, 14);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const hlSelected = !isRecording && selectedTarget?.type === 'headline';
    const hlHovered = !isRecording && hoveredTarget?.type === 'headline';
    ctx.strokeStyle = hlSelected ? '#3B82F6' : hlHovered ? 'rgba(59,130,246,0.65)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = hlSelected ? 2.5 : 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    let ty = padOuter + padY;
    if (config.headline.trim()) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(config.headline, padOuter + padX, ty, boxW - padX * 2);
      ty += titleSize + 8;
    }
    if (config.subtitle.trim()) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 ${subSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(config.subtitle, padOuter + padX, ty, boxW - padX * 2);
    }
    ctx.restore();

    if (hitBoxesOut) {
      hitBoxesOut.push({
        target: { type: 'headline', id: 'headline' },
        x: padOuter,
        y: padOuter,
        w: boxW,
        h: boxH,
      });
    }
  }

  // 7. Live Animated Date Counter (Start Date -> End Date with Day / Month / Year ticking)
  drawAnimatedDateCounter(
    ctx,
    w,
    h,
    unit,
    config,
    currentTime,
    selectedTarget?.type === 'date',
    hoveredTarget?.type === 'date',
    isRecording,
    hitBoxesOut
  );
}

// ============================================================================
// CANVAS HIT TESTING
// ============================================================================

export function hitTestMapCanvas(
  px: number,
  py: number,
  hitBoxes: MapHitBox[]
): MapHitTarget | null {
  // Prioritize date counter & headline overlays, then markers, then curved connections
  for (let i = hitBoxes.length - 1; i >= 0; i--) {
    const b = hitBoxes[i];
    if (b.target.type === 'date' || b.target.type === 'headline') {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        return b.target;
      }
    }
  }

  for (let i = hitBoxes.length - 1; i >= 0; i--) {
    const b = hitBoxes[i];
    if (b.target.type === 'marker') {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        return b.target;
      }
    }
  }

  for (let i = hitBoxes.length - 1; i >= 0; i--) {
    const b = hitBoxes[i];
    if (b.target.type === 'connection' && b.curvePoints && b.curvePoints.length > 1) {
      const threshold = 24;
      for (const pt of b.curvePoints) {
        if (Math.hypot(px - pt.x, py - pt.y) <= threshold) {
          return b.target;
        }
      }
    }
  }

  return null;
}

// ============================================================================
// PNG & 1080p WEBM EXPORT
// ============================================================================

export async function exportMapNetworkPng(
  config: MapNetworkConfig,
  currentTime: number,
  options: { customMapImage?: HTMLImageElement | null; markerImages?: Map<string, HTMLImageElement> } = {}
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getMapCanvasSize(config.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  renderMapNetworkFrame(ctx, width, height, config, currentTime, {
    isRecording: true,
    customMapImage: options.customMapImage,
    markerImages: options.markerImages,
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
  });

  return {
    blob,
    filename: `yt-craft-map-network-${config.aspect.replace(':', 'x')}.png`,
  };
}

export async function recordMapNetworkVideo(
  config: MapNetworkConfig,
  options: { customMapImage?: HTMLImageElement | null; markerImages?: Map<string, HTMLImageElement> } = {},
  onProgress?: (pct: number, currentSec: number) => void
): Promise<MapExportVideoResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getMapCanvasSize(config.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 7_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Video recording failed.'));
  });

  recorder.start(200);

  const totalMs = Math.max(1000, config.duration * 1000);
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      const elapsedMs = now - startWall;
      const sec = Math.min(config.duration, elapsedMs / 1000);

      renderMapNetworkFrame(ctx, width, height, config, sec, {
        isRecording: true,
        customMapImage: options.customMapImage,
        markerImages: options.markerImages,
      });

      const pct = Math.min(99, Math.round((elapsedMs / totalMs) * 100));
      onProgress?.(pct, sec);

      if (elapsedMs < totalMs) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(step);
  });

  recorder.stop();
  stream.getTracks().forEach((t) => t.stop());

  const blob = await stopped;
  onProgress?.(100, config.duration);

  return {
    blob,
    filename: `yt-craft-map-network-${config.aspect.replace(':', 'x')}-${config.duration}s.webm`,
    mimeType,
  };
}
