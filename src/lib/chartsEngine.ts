import {
  CHART_BADGE_ICONS,
  CHART_GRADIENTS,
  ChartAspect,
  ChartConfig,
  ChartEasing,
  ChartImageShape,
  ChartKeyframe,
  ChartSeriesItem,
} from '../types/charts';

export function getChartCanvasSize(aspect: ChartAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function applyChartEasing(t: number, easing: ChartEasing): number {
  const c = clamp(t, 0, 1);
  if (easing === 'linear') return c;
  if (easing === 'snappy') return 1 - Math.pow(1 - c, 4);
  if (easing === 'bounce') {
    const c1 = 1.35;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
  }
  // smooth cubic in-out
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function formatChartNumber(value: number, config: ChartConfig): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  const sign = safeVal < 0 ? '-' : '';
  const abs = Math.abs(safeVal);
  const dec = Math.max(0, Math.min(2, Math.round(config.decimals)));

  let body: string;
  if (config.numberFormat === 'compact') {
    if (abs >= 1_000_000_000) body = `${(abs / 1_000_000_000).toFixed(dec || 1)}B`;
    else if (abs >= 1_000_000) body = `${(abs / 1_000_000).toFixed(dec || 1)}M`;
    else if (abs >= 1_000) body = `${(abs / 1_000).toFixed(dec || (abs % 1000 === 0 ? 0 : 1))}K`;
    else body = Math.round(abs).toLocaleString('en-US');
  } else if (config.numberFormat === 'decimal') {
    body = abs.toLocaleString('en-US', {
      minimumFractionDigits: Math.max(1, dec),
      maximumFractionDigits: Math.max(1, dec),
    });
  } else {
    // comma exact
    body = abs.toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
  }

  return `${sign}${config.valuePrefix}${body}${config.valueSuffix}`;
}

function niceAxisMax(rawMax: number): number {
  if (!Number.isFinite(rawMax) || rawMax <= 0) return 100;
  const exp = Math.floor(Math.log10(rawMax));
  const mag = Math.pow(10, exp);
  const norm = rawMax / mag;
  let nice = 1;
  if (norm <= 1) nice = 1;
  else if (norm <= 1.2) nice = 1.2;
  else if (norm <= 1.5) nice = 1.5;
  else if (norm <= 2) nice = 2;
  else if (norm <= 2.5) nice = 2.5;
  else if (norm <= 3) nice = 3;
  else if (norm <= 4) nice = 4;
  else if (norm <= 5) nice = 5;
  else if (norm <= 6) nice = 6;
  else if (norm <= 8) nice = 8;
  else nice = 10;
  return nice * mag;
}

export interface EvaluatedChartFrame {
  visibleSeries: ChartSeriesItem[];
  sortedKeyframes: ChartKeyframe[];
  values: Record<string, number>;
  /** Smoothed display rank index (0 = top / largest) for bar-chart race transitions */
  smoothRanks: Record<string, number>;
  axisMax: number;
  activeStageLabel: string;
  /** Normalized progression 0..1 across first..last keyframe */
  timelineProgress: number;
}

export function getSortedKeyframes(keyframes: ChartKeyframe[]): ChartKeyframe[] {
  return [...keyframes].sort((a, b) => a.time - b.time);
}

/**
 * Evaluates exact interpolated value for a single series at timestamp `t`,
 * supporting smooth rises, holds, and drops across arbitrary keyframes.
 */
function sampleSeriesAtTime(
  seriesId: string,
  t: number,
  sortedKf: ChartKeyframe[],
  easing: ChartEasing
): number {
  if (sortedKf.length === 0) return 0;
  if (sortedKf.length === 1 || t <= sortedKf[0].time) {
    return sortedKf[0].values[seriesId] ?? 0;
  }
  const last = sortedKf[sortedKf.length - 1];
  if (t >= last.time) {
    return last.values[seriesId] ?? 0;
  }

  for (let i = 0; i < sortedKf.length - 1; i++) {
    const a = sortedKf[i];
    const b = sortedKf[i + 1];
    if (t >= a.time && t <= b.time) {
      const span = Math.max(0.001, b.time - a.time);
      const rawP = clamp((t - a.time) / span, 0, 1);
      const eased = applyChartEasing(rawP, easing);
      const vA = a.values[seriesId] ?? 0;
      const vB = b.values[seriesId] ?? 0;
      return Math.max(0, vA + (vB - vA) * eased);
    }
  }
  return last.values[seriesId] ?? 0;
}

export function evaluateChartStateAtTime(
  config: ChartConfig,
  time: number
): EvaluatedChartFrame {
  const visibleSeries = config.series.filter((s) => s.visible);
  const sortedKeyframes = getSortedKeyframes(config.keyframes);
  const values: Record<string, number> = {};

  visibleSeries.forEach((s, idx) => {
    const localTime = Math.max(0, time - idx * config.staggerSec);
    values[s.id] = sampleSeriesAtTime(s.id, localTime, sortedKeyframes, config.easing);
  });

  // Compute smooth ranks for horizontal bar race
  const smoothRanks: Record<string, number> = {};
  if (config.autoSortBars && visibleSeries.length > 1) {
    // Compare rank at slightly earlier & slightly later timestamps to glide smoothly when bars overtake
    const getRanksAt = (sampleT: number): Record<string, number> => {
      const scored = visibleSeries.map((s, origIdx) => ({
        id: s.id,
        val: sampleSeriesAtTime(s.id, sampleT, sortedKeyframes, config.easing),
        origIdx,
      }));
      scored.sort((a, b) => (b.val !== a.val ? b.val - a.val : a.origIdx - b.origIdx));
      const out: Record<string, number> = {};
      scored.forEach((item, r) => {
        out[item.id] = r;
      });
      return out;
    };

    const window = 0.28;
    const samples = 5;
    for (const s of visibleSeries) smoothRanks[s.id] = 0;
    for (let k = 0; k < samples; k++) {
      const offset = ((k / (samples - 1)) - 0.5) * window;
      const rMap = getRanksAt(Math.max(0, time + offset));
      for (const s of visibleSeries) {
        smoothRanks[s.id] += rMap[s.id] / samples;
      }
    }
  } else {
    visibleSeries.forEach((s, idx) => {
      smoothRanks[s.id] = idx;
    });
  }

  // Axis scale calculation
  let overallMax = 10;
  for (const kf of sortedKeyframes) {
    for (const s of visibleSeries) {
      const v = kf.values[s.id] ?? 0;
      if (v > overallMax) overallMax = v;
    }
  }

  let currentMax = 10;
  for (const s of visibleSeries) {
    if ((values[s.id] ?? 0) > currentMax) currentMax = values[s.id];
  }

  let axisMax: number;
  if (config.scaleMode === 'custom') {
    axisMax = Math.max(10, config.customMax || 100);
  } else if (config.scaleMode === 'dynamic') {
    const floorMax = Math.max(10, overallMax * 0.12);
    axisMax = Math.max(floorMax, currentMax * 1.15);
  } else {
    axisMax = niceAxisMax(overallMax * 1.08);
  }

  // Active stage label based on closest reached keyframe
  let activeStageLabel = sortedKeyframes[0]?.label ?? '';
  let timelineProgress = 0;
  if (sortedKeyframes.length >= 2) {
    const firstT = sortedKeyframes[0].time;
    const lastT = sortedKeyframes[sortedKeyframes.length - 1].time;
    timelineProgress = clamp((time - firstT) / Math.max(0.01, lastT - firstT), 0, 1);

    for (let i = 0; i < sortedKeyframes.length; i++) {
      const kf = sortedKeyframes[i];
      if (time >= kf.time - 0.05) {
        activeStageLabel = kf.label;
      }
    }
    // If transitioning right into final target, show upcoming target label once >50% through last segment
    if (sortedKeyframes.length === 2) {
      const mid = (firstT + lastT) * 0.45;
      activeStageLabel = time >= mid ? sortedKeyframes[1].label : sortedKeyframes[0].label;
    }
  }

  return {
    visibleSeries,
    sortedKeyframes,
    values,
    smoothRanks,
    axisMax,
    activeStageLabel,
    timelineProgress,
  };
}

function getThemeColors(config: ChartConfig) {
  let isDark = true;
  if (config.bgMode === 'light') isDark = false;
  else if (config.bgMode === 'gradient') {
    const gp = CHART_GRADIENTS.find((g) => g.id === config.bgGradientId) ?? CHART_GRADIENTS[0];
    isDark = gp.isDark;
  } else if (config.bgMode === 'solid') {
    // Check luminance of solid hex
    const hex = config.bgColor.replace('#', '');
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      isDark = lum < 0.56;
    }
  } else if (config.bgMode === 'chroma') {
    isDark = true;
  } else if (config.bgMode === 'transparent') {
    isDark = true;
  }

  return {
    isDark,
    title: isDark ? '#F8FAFC' : '#0F172A',
    subtitle: isDark ? '#94A3B8' : '#475569',
    axisText: isDark ? '#CBD5E1' : '#334155',
    valueText: isDark ? '#FFFFFF' : '#0F172A',
    grid: isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(15, 23, 42, 0.10)',
    axisLine: isDark ? 'rgba(148, 163, 184, 0.40)' : 'rgba(15, 23, 42, 0.28)',
    cardSurface: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.90)',
    cardBorder: isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.12)',
    badgeBorder: isDark ? '#FFFFFF' : '#FFFFFF',
  };
}

function adjustHexLightness(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = clamp(parseInt(clean.slice(0, 2), 16) + amount, 0, 255);
  const g = clamp(parseInt(clean.slice(2, 4), 16) + amount, 0, 255);
  const b = clamp(parseInt(clean.slice(4, 6), 16) + amount, 0, 255);
  return `rgb(${r}, ${g}, ${b})`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: [number, number, number, number]
) {
  const [tl, tr, br, bl] = radii.map((r) => Math.max(0, Math.min(r, w / 2, h / 2)));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

/** Draws a series' uploaded image OR crisp built-in badge icon with circle/rounded/square frame */
function drawSeriesMediaBadge(
  ctx: CanvasRenderingContext2D,
  series: ChartSeriesItem,
  cx: number,
  cy: number,
  size: number,
  shape: ChartImageShape,
  imageMap: Map<string, HTMLImageElement>,
  borderColor: string,
  s: number
): boolean {
  const img = series.imageUrl ? imageMap.get(series.id) : undefined;
  const hasImg = Boolean(img && img.complete && img.naturalWidth > 0);
  const iconPreset =
    !hasImg && series.badgeIconId && series.badgeIconId !== 'none'
      ? CHART_BADGE_ICONS.find((ic) => ic.id === series.badgeIconId)
      : undefined;

  if (!hasImg && !iconPreset) return false;

  const half = size / 2;
  const x = cx - half;
  const y = cy - half;
  const r = shape === 'circle' ? half : shape === 'rounded' ? size * 0.24 : 4 * s;

  ctx.save();
  // Soft drop shadow for legibility over bars & backgrounds
  ctx.shadowColor = 'rgba(2, 6, 23, 0.35)';
  ctx.shadowBlur = 14 * s;
  ctx.shadowOffsetY = 4 * s;

  ctx.fillStyle = hasImg ? '#FFFFFF' : iconPreset!.bg;
  drawRoundedRectPath(ctx, x, y, size, size, [r, r, r, r]);
  ctx.fill();

  // Reset shadow before drawing inner image/glyph
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.save();
  drawRoundedRectPath(ctx, x, y, size, size, [r, r, r, r]);
  ctx.clip();

  if (hasImg && img) {
    const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  } else if (iconPreset) {
    const grad = ctx.createLinearGradient(x, y, x + size, y + size);
    grad.addColorStop(0, adjustHexLightness(iconPreset.bg, 24));
    grad.addColorStop(1, adjustHexLightness(iconPreset.bg, -24));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, size, size);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(size * 0.48)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconPreset.glyph, cx, cy + 1 * s);
  }
  ctx.restore();

  // Crisp outer rim
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = Math.max(2.5, 3.5 * s);
  drawRoundedRectPath(ctx, x, y, size, size, [r, r, r, r]);
  ctx.stroke();

  ctx.restore();
  return true;
}

export type ChartCanvasTarget =
  | { kind: 'title' }
  | { kind: 'subtitle' }
  | { kind: 'stage'; keyframeId?: string }
  | { kind: 'series'; seriesId: string; part: 'bar' | 'image' | 'value' | 'label' };

export interface ChartHitBox {
  target: ChartCanvasTarget;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Optional polar wedge metadata for exact Donut slice hit-testing */
  donutWedge?: {
    cx: number;
    cy: number;
    innerR: number;
    outerR: number;
    startAngle: number;
    endAngle: number;
  };
}

export function isSameChartTarget(
  a: ChartCanvasTarget | null | undefined,
  b: ChartCanvasTarget | null | undefined
): boolean {
  if (!a || !b) return false;
  if (a.kind !== b.kind) return false;
  if (a.kind === 'series' && b.kind === 'series') {
    return a.seriesId === b.seriesId;
  }
  if (a.kind === 'stage' && b.kind === 'stage') {
    return (a.keyframeId ?? '') === (b.keyframeId ?? '');
  }
  return true;
}

export function hitTestChartCanvas(
  px: number,
  py: number,
  hitBoxes: ChartHitBox[]
): ChartCanvasTarget | null {
  // Check top-most (last pushed) first
  for (let i = hitBoxes.length - 1; i >= 0; i--) {
    const hb = hitBoxes[i];
    if (hb.donutWedge) {
      const { cx, cy, innerR, outerR, startAngle, endAngle } = hb.donutWedge;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      if (dist >= innerR && dist <= outerR) {
        let ang = Math.atan2(dy, dx);
        // Normalize angle relative to startAngle (-PI/2 .. 3*PI/2)
        while (ang < startAngle) ang += Math.PI * 2;
        if (ang >= startAngle && ang <= endAngle) {
          return hb.target;
        }
      }
      continue;
    }
    if (px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) {
      return hb.target;
    }
  }
  return null;
}

export interface ChartRenderOptions {
  isRecording?: boolean;
  bgImage?: HTMLImageElement | null;
  seriesImages?: Map<string, HTMLImageElement>;
  /** Populated with interactive hit regions for click-to-edit on canvas */
  hitBoxesOut?: ChartHitBox[];
  /** Currently selected canvas target (subtle editor frame when not playing/recording) */
  selectedTarget?: ChartCanvasTarget | null;
  /** Currently hovered canvas target */
  hoveredTarget?: ChartCanvasTarget | null;
}

export function renderChartFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: ChartConfig,
  time: number,
  opts: ChartRenderOptions = {}
) {
  const isShorts = height > width;
  const s = Math.min(width, height) / 1080;
  const theme = getThemeColors(config);
  const imageMap = opts.seriesImages ?? new Map<string, HTMLImageElement>();
  const font = `"${config.fontFamily}", "Plus Jakarta Sans", sans-serif`;
  const hitBoxes = opts.hitBoxesOut;
  if (hitBoxes) hitBoxes.length = 0;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Background Layer
  ctx.clearRect(0, 0, width, height);
  if (config.bgMode === 'dark') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#0B1120');
    bgGrad.addColorStop(1, '#111C35');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'light') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#FFFFFF');
    bgGrad.addColorStop(1, '#F1F5F9');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'solid') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'chroma') {
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'gradient') {
    const gp = CHART_GRADIENTS.find((g) => g.id === config.bgGradientId) ?? CHART_GRADIENTS[0];
    const grad = ctx.createLinearGradient(0, 0, width * 0.35, height);
    grad.addColorStop(0, gp.from);
    grad.addColorStop(1, gp.to);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'image' && opts.bgImage && opts.bgImage.naturalWidth > 0) {
    const scale = Math.max(
      width / opts.bgImage.naturalWidth,
      height / opts.bgImage.naturalHeight
    );
    const dw = opts.bgImage.naturalWidth * scale;
    const dh = opts.bgImage.naturalHeight * scale;
    ctx.drawImage(opts.bgImage, (width - dw) / 2, (height - dh) / 2, dw, dh);
    // Subtle contrast scrim so numbers remain sharp over photos
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.fillRect(0, 0, width, height);
  }

  const state = evaluateChartStateAtTime(config, time);
  const { visibleSeries, values, smoothRanks, axisMax, activeStageLabel } = state;

  // Layout margins adapted cleanly for YouTube 16:9 and YouTube Shorts 9:16
  const padX = isShorts ? 72 * s : 110 * s;
  const topHeaderY = isShorts ? 135 * s : 72 * s;
  let plotTop = config.showTitle ? (isShorts ? 320 * s : 205 * s) : isShorts ? 180 * s : 110 * s;
  const plotBottom = height - (isShorts ? 225 * s : 135 * s);

  // 2. Title, Subtitle & Live Stage Badge
  if (config.showTitle && (config.title.trim() || config.subtitle.trim())) {
    ctx.save();
    ctx.textAlign = isShorts ? 'center' : 'left';
    ctx.textBaseline = 'top';
    const titleX = isShorts ? width / 2 : padX;
    const maxTextW = width - padX * 2;

    if (config.title.trim()) {
      const titleFontPx = Math.round((isShorts ? 58 : 54) * s);
      ctx.fillStyle = theme.title;
      ctx.font = `800 ${titleFontPx}px ${font}`;
      ctx.fillText(config.title, titleX, topHeaderY, maxTextW);
      if (hitBoxes) {
        const tw = Math.min(maxTextW, ctx.measureText(config.title).width + 20 * s);
        const tx = isShorts ? titleX - tw / 2 : titleX - 10 * s;
        hitBoxes.push({
          target: { kind: 'title' },
          x: tx,
          y: topHeaderY - 8 * s,
          w: Math.max(120 * s, tw),
          h: titleFontPx + 16 * s,
        });
      }
    }
    if (config.subtitle.trim()) {
      const subFontPx = Math.round((isShorts ? 29 : 25) * s);
      const subY = topHeaderY + (isShorts ? 74 : 68) * s;
      ctx.fillStyle = theme.subtitle;
      ctx.font = `500 ${subFontPx}px ${font}`;
      ctx.fillText(config.subtitle, titleX, subY, maxTextW);
      if (hitBoxes) {
        const sw = Math.min(maxTextW, ctx.measureText(config.subtitle).width + 20 * s);
        const sx = isShorts ? titleX - sw / 2 : titleX - 10 * s;
        hitBoxes.push({
          target: { kind: 'subtitle' },
          x: sx,
          y: subY - 6 * s,
          w: Math.max(120 * s, sw),
          h: subFontPx + 14 * s,
        });
      }
    }
    ctx.restore();
  }

  // Stage Badge (e.g., "Target", "2025", "Q3")
  if (config.showStageBadge && activeStageLabel) {
    ctx.save();
    ctx.font = `800 ${Math.round((isShorts ? 42 : 44) * s)}px "JetBrains Mono", ${font}`;
    const labelW = ctx.measureText(activeStageLabel).width + 44 * s;
    const badgeH = 62 * s;
    const bx = isShorts ? width / 2 - labelW / 2 : width - padX - labelW;
    const by = isShorts ? (config.showTitle ? topHeaderY + 125 * s : 85 * s) : topHeaderY + 4 * s;

    if (isShorts && config.showTitle) {
      plotTop = Math.max(plotTop, by + badgeH + 46 * s);
    }

    ctx.fillStyle = theme.cardSurface;
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2 * s;
    drawRoundedRectPath(ctx, bx, by, labelW, badgeH, [14 * s, 14 * s, 14 * s, 14 * s]);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.title;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(activeStageLabel, bx + labelW / 2, by + badgeH / 2 + 1 * s);
    if (hitBoxes) {
      hitBoxes.push({
        target: { kind: 'stage' },
        x: bx - 4 * s,
        y: by - 4 * s,
        w: labelW + 8 * s,
        h: badgeH + 8 * s,
      });
    }
    ctx.restore();
  }

  // Optional Legend Row (for Line / Area / Donut or when enabled)
  if (config.showLegend && visibleSeries.length > 0 && config.chartType !== 'versus') {
    ctx.save();
    const legFont = Math.round(23 * s);
    ctx.font = `600 ${legFont}px ${font}`;
    const items = visibleSeries.map((ser) => ({
      ser,
      w: ctx.measureText(ser.name).width + 44 * s,
    }));
    const totalW = items.reduce((acc, it) => acc + it.w, 0) + Math.max(0, items.length - 1) * 20 * s;
    let curX = isShorts ? Math.max(padX, (width - totalW) / 2) : padX;
    const legY = plotTop - 16 * s;

    items.forEach(({ ser, w }) => {
      if (curX + w > width - padX + 20) return;
      ctx.fillStyle = ser.color;
      drawRoundedRectPath(ctx, curX, legY - 9 * s, 18 * s, 18 * s, [5 * s, 5 * s, 5 * s, 5 * s]);
      ctx.fill();

      ctx.fillStyle = theme.axisText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ser.name, curX + 26 * s, legY);
      if (hitBoxes) {
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'label' },
          x: curX - 6 * s,
          y: legY - 18 * s,
          w: w + 8 * s,
          h: 36 * s,
        });
      }
      curX += w + 18 * s;
    });

    plotTop += 34 * s;
    ctx.restore();
  }

  if (visibleSeries.length === 0) {
    ctx.restore();
    return;
  }

  // 3. Dispatch to Active Chart Renderer
  if (config.chartType === 'bar-vertical') {
    renderVerticalBars(
      ctx,
      width,
      height,
      padX,
      plotTop,
      plotBottom,
      config,
      state,
      theme,
      font,
      imageMap,
      s,
      isShorts,
      hitBoxes
    );
  } else if (config.chartType === 'bar-horizontal') {
    renderHorizontalBars(
      ctx,
      width,
      height,
      padX,
      plotTop,
      plotBottom,
      config,
      state,
      theme,
      font,
      imageMap,
      s,
      isShorts,
      hitBoxes
    );
  } else if (config.chartType === 'line' || config.chartType === 'area') {
    renderLineOrAreaChart(
      ctx,
      width,
      height,
      padX,
      plotTop,
      plotBottom,
      config,
      state,
      time,
      theme,
      font,
      imageMap,
      s,
      isShorts,
      hitBoxes
    );
  } else if (config.chartType === 'donut') {
    renderDonutChart(
      ctx,
      width,
      height,
      padX,
      plotTop,
      plotBottom,
      config,
      state,
      theme,
      font,
      imageMap,
      s,
      isShorts,
      hitBoxes
    );
  } else {
    renderVersusChart(
      ctx,
      width,
      height,
      padX,
      plotTop,
      plotBottom,
      config,
      state,
      theme,
      font,
      imageMap,
      s,
      isShorts,
      hitBoxes
    );
  }

  // 4. Subtle Editor-Only Selection / Hover Indicator (never rendered during Play or Export)
  if (!opts.isRecording && hitBoxes && (opts.selectedTarget || opts.hoveredTarget)) {
    const drawTargetOutline = (target: ChartCanvasTarget, isSelected: boolean) => {
      const allMatches = hitBoxes.filter((hb) => isSameChartTarget(hb.target, target));
      if (allMatches.length === 0) return;

      const wedgeMatches = allMatches.filter((hb) => Boolean(hb.donutWedge));
      const rectMatches = allMatches.filter((hb) => !hb.donutWedge);

      ctx.save();
      ctx.strokeStyle = isSelected ? '#3B82F6' : 'rgba(59, 130, 246, 0.58)';
      ctx.lineWidth = (isSelected ? 4 : 2.5) * s;
      ctx.setLineDash(isSelected ? [] : [8 * s, 6 * s]);

      for (const hb of wedgeMatches) {
        const w = hb.donutWedge!;
        ctx.beginPath();
        ctx.arc(w.cx, w.cy, w.outerR + 5 * s, w.startAngle, w.endAngle);
        ctx.arc(w.cx, w.cy, Math.max(4, w.innerR - 5 * s), w.endAngle, w.startAngle, true);
        ctx.closePath();
        ctx.stroke();
      }

      if (rectMatches.length > 0) {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const hb of rectMatches) {
          if (hb.x < minX) minX = hb.x;
          if (hb.y < minY) minY = hb.y;
          if (hb.x + hb.w > maxX) maxX = hb.x + hb.w;
          if (hb.y + hb.h > maxY) maxY = hb.y + hb.h;
        }
        const pad = 8 * s;
        const rx = minX - pad;
        const ry = minY - pad;
        const rw = maxX - minX + pad * 2;
        const rh = maxY - minY + pad * 2;
        drawRoundedRectPath(ctx, rx, ry, rw, rh, [14 * s, 14 * s, 14 * s, 14 * s]);
        ctx.stroke();
      }
      ctx.restore();
    };

    if (opts.hoveredTarget && !isSameChartTarget(opts.hoveredTarget, opts.selectedTarget)) {
      drawTargetOutline(opts.hoveredTarget, false);
    }
    if (opts.selectedTarget) {
      drawTargetOutline(opts.selectedTarget, true);
    }
  }

  ctx.restore();
}

function renderVerticalBars(
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  padX: number,
  plotTop: number,
  plotBottom: number,
  config: ChartConfig,
  state: EvaluatedChartFrame,
  theme: ReturnType<typeof getThemeColors>,
  font: string,
  imageMap: Map<string, HTMLImageElement>,
  s: number,
  isShorts: boolean,
  hitBoxes?: ChartHitBox[]
) {
  const { visibleSeries, values, axisMax } = state;
  const yAxisW = config.showAxes ? (isShorts ? 115 * s : 145 * s) : 0;
  const left = padX + yAxisW;
  const right = width - padX;
  const plotW = Math.max(100, right - left);
  // Reserve headroom for value numbers & tip badge images above tallest bar
  const headroom = (config.imagePlacement === 'tip' ? config.imageSize + 68 : 68) * s;
  const chartTop = plotTop + headroom;
  const chartBottom = plotBottom - (config.imagePlacement === 'axis' ? config.imageSize + 44 : 46) * s;
  const chartH = Math.max(120, chartBottom - chartTop);

  // Grid & Y-Axis Ticks
  const gridSteps = 5;
  ctx.save();
  for (let i = 0; i <= gridSteps; i++) {
    const frac = i / gridSteps;
    const gy = chartBottom - frac * chartH;
    const tickVal = axisMax * frac;

    if (config.showGrid) {
      ctx.strokeStyle = i === 0 ? theme.axisLine : theme.grid;
      ctx.lineWidth = (i === 0 ? 2.5 : 1.5) * s;
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(right, gy);
      ctx.stroke();
    }

    if (config.showAxes) {
      ctx.fillStyle = theme.axisText;
      ctx.font = `600 ${Math.round((isShorts ? 22 : 23) * s)}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatChartNumber(tickVal, config), left - 18 * s, gy);
    }
  }
  ctx.restore();

  // Bars
  const count = visibleSeries.length;
  const slotW = plotW / count;
  const maxBarW = isShorts ? 260 * s : 320 * s;
  const barW = Math.min(maxBarW, slotW * clamp(config.barThickness, 0.3, 0.88));
  const rad = config.barRadius * s;
  const imgSize = config.imageSize * s * (count > 5 ? 0.78 : 1);

  visibleSeries.forEach((ser, idx) => {
    const val = Math.max(0, values[ser.id] ?? 0);
    const ratio = clamp(val / Math.max(1e-5, axisMax), 0, 1.05);
    const barH = Math.max(0, ratio * chartH);
    const cx = left + slotW * (idx + 0.5);
    const bx = cx - barW / 2;
    const by = chartBottom - barH;

    // Bar fill
    if (barH > 1.5) {
      ctx.save();
      if (config.showShadow) {
        ctx.shadowColor = 'rgba(2, 6, 23, 0.28)';
        ctx.shadowBlur = 22 * s;
        ctx.shadowOffsetY = 8 * s;
      }

      if (config.showBarGradient) {
        const g = ctx.createLinearGradient(bx, by, bx, chartBottom);
        g.addColorStop(0, adjustHexLightness(ser.color, 26));
        g.addColorStop(0.55, ser.color);
        g.addColorStop(1, adjustHexLightness(ser.color, -28));
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = ser.color;
      }

      drawRoundedRectPath(ctx, bx, by, barW, barH, [rad, rad, 4 * s, 4 * s]);
      ctx.fill();

      // Top glossy rim highlight
      if (config.showBarGradient && barH > 24 * s) {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        const sheen = ctx.createLinearGradient(bx, by, bx + barW, by);
        sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
        sheen.addColorStop(0.35, 'rgba(255,255,255,0.08)');
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sheen;
        drawRoundedRectPath(ctx, bx, by, barW, barH, [rad, rad, 4 * s, 4 * s]);
        ctx.fill();
      }
      ctx.restore();
    }

    if (hitBoxes) {
      const hitH = Math.max(48 * s, barH);
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: 'bar' },
        x: bx,
        y: chartBottom - hitH,
        w: barW,
        h: hitH,
      });
    }

    // Per-bar image placement
    let hasTipBadge = false;
    if (config.imagePlacement === 'tip') {
      const badgeCy = by - imgSize * 0.55 - 8 * s;
      hasTipBadge = drawSeriesMediaBadge(
        ctx,
        ser,
        cx,
        badgeCy,
        imgSize,
        config.imageShape,
        imageMap,
        theme.badgeBorder,
        s
      );
      if (hasTipBadge && hitBoxes) {
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'image' },
          x: cx - imgSize / 2,
          y: badgeCy - imgSize / 2,
          w: imgSize,
          h: imgSize,
        });
      }
    } else if (config.imagePlacement === 'inside' && barH >= imgSize + 18 * s) {
      const badgeSize = Math.min(imgSize, barW * 0.72);
      const badgeCy = by + imgSize * 0.58 + 10 * s;
      const drawn = drawSeriesMediaBadge(
        ctx,
        ser,
        cx,
        badgeCy,
        badgeSize,
        config.imageShape,
        imageMap,
        theme.badgeBorder,
        s
      );
      if (drawn && hitBoxes) {
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'image' },
          x: cx - badgeSize / 2,
          y: badgeCy - badgeSize / 2,
          w: badgeSize,
          h: badgeSize,
        });
      }
    } else if (config.imagePlacement === 'axis') {
      const badgeSize = Math.min(imgSize, slotW * 0.6);
      const badgeCy = chartBottom + imgSize * 0.52 + 12 * s;
      const drawn = drawSeriesMediaBadge(
        ctx,
        ser,
        cx,
        badgeCy,
        badgeSize,
        config.imageShape,
        imageMap,
        theme.badgeBorder,
        s
      );
      if (drawn && hitBoxes) {
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'image' },
          x: cx - badgeSize / 2,
          y: badgeCy - badgeSize / 2,
          w: badgeSize,
          h: badgeSize,
        });
      }
    }

    // Live Counting Number above Bar (or above Tip Image)
    if (config.showValues) {
      const valFontPx = Math.round(config.valueFontSize * s * (count > 5 ? 0.72 : 1));
      const valY = hasTipBadge ? by - imgSize - 26 * s : by - 18 * s;
      const valText = formatChartNumber(val, config);
      ctx.save();
      ctx.fillStyle = theme.valueText;
      ctx.font = `800 ${valFontPx}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(valText, cx, valY, slotW * 0.96);
      if (hitBoxes) {
        const vw = Math.min(slotW * 0.96, Math.max(70 * s, ctx.measureText(valText).width + 16 * s));
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'value' },
          x: cx - vw / 2,
          y: valY - valFontPx * 1.05,
          w: vw,
          h: valFontPx * 1.15,
        });
      }
      ctx.restore();
    }

    // Category Name Label underneath X-axis
    const labelY =
      config.imagePlacement === 'axis'
        ? chartBottom + imgSize + 36 * s
        : chartBottom + 24 * s;
    const lblFontPx = Math.round((isShorts ? 27 : 28) * s * (count > 5 ? 0.82 : 1));
    ctx.save();
    ctx.fillStyle = theme.title;
    ctx.font = `700 ${lblFontPx}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(ser.name, cx, labelY, slotW * 0.92);
    if (hitBoxes) {
      const lw = Math.min(slotW * 0.92, Math.max(84 * s, ctx.measureText(ser.name).width + 18 * s));
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: 'label' },
        x: cx - lw / 2,
        y: labelY - 4 * s,
        w: lw,
        h: lblFontPx * 1.3,
      });
    }
    ctx.restore();
  });
}

function renderHorizontalBars(
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  padX: number,
  plotTop: number,
  plotBottom: number,
  config: ChartConfig,
  state: EvaluatedChartFrame,
  theme: ReturnType<typeof getThemeColors>,
  font: string,
  imageMap: Map<string, HTMLImageElement>,
  s: number,
  isShorts: boolean,
  hitBoxes?: ChartHitBox[]
) {
  const { visibleSeries, values, smoothRanks, axisMax } = state;
  const count = visibleSeries.length;
  const imgSize = Math.min(config.imageSize * s, ((plotBottom - plotTop) / Math.max(1, count)) * 0.65);

  const labelColW = (isShorts ? 185 : 240) * s + (config.imagePlacement === 'axis' ? imgSize + 18 * s : 0);
  const valueReserveR = (isShorts ? 190 : 240) * s + (config.imagePlacement === 'tip' ? imgSize * 0.6 : 0);
  const left = padX + labelColW;
  const right = width - padX - valueReserveR;
  const plotW = Math.max(120, right - left);
  const chartTop = plotTop + 44 * s;
  const chartBottom = plotBottom - 20 * s;
  const chartH = Math.max(140, chartBottom - chartTop);

  // Vertical X-Axis Gridlines
  const gridSteps = 4;
  ctx.save();
  for (let i = 0; i <= gridSteps; i++) {
    const frac = i / gridSteps;
    const gx = left + frac * plotW;
    const tickVal = axisMax * frac;

    if (config.showGrid) {
      ctx.strokeStyle = i === 0 ? theme.axisLine : theme.grid;
      ctx.lineWidth = (i === 0 ? 2.5 : 1.5) * s;
      ctx.beginPath();
      ctx.moveTo(gx, chartTop);
      ctx.lineTo(gx, chartBottom);
      ctx.stroke();
    }

    if (config.showAxes) {
      ctx.fillStyle = theme.axisText;
      ctx.font = `600 ${Math.round(21 * s)}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(formatChartNumber(tickVal, config), gx, chartTop - 14 * s);
    }
  }
  ctx.restore();

  const slotH = chartH / count;
  const barH = Math.min(130 * s, slotH * clamp(config.barThickness, 0.35, 0.85));
  const rad = config.barRadius * s;

  visibleSeries.forEach((ser, idx) => {
    const val = Math.max(0, values[ser.id] ?? 0);
    const ratio = clamp(val / Math.max(1e-5, axisMax), 0, 1.05);
    const barW = Math.max(0, ratio * plotW);
    const rankPos = smoothRanks[ser.id] ?? idx;
    const cy = chartTop + slotH * (rankPos + 0.5);
    const by = cy - barH / 2;

    // Left Axis Label + optional axis image
    ctx.save();
    let labelRightX = left - 20 * s;
    if (config.imagePlacement === 'axis') {
      const badgeCx = left - imgSize / 2 - 16 * s;
      const drawn = drawSeriesMediaBadge(
        ctx,
        ser,
        badgeCx,
        cy,
        imgSize,
        config.imageShape,
        imageMap,
        theme.badgeBorder,
        s
      );
      if (drawn) {
        labelRightX = left - imgSize - 30 * s;
        if (hitBoxes) {
          hitBoxes.push({
            target: { kind: 'series', seriesId: ser.id, part: 'image' },
            x: badgeCx - imgSize / 2,
            y: cy - imgSize / 2,
            w: imgSize,
            h: imgSize,
          });
        }
      }
    }

    const lblFontPx = Math.round((isShorts ? 26 : 29) * s);
    const maxLblW = Math.max(80, labelRightX - padX);
    ctx.fillStyle = theme.title;
    ctx.font = `700 ${lblFontPx}px ${font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(ser.name, labelRightX, cy, maxLblW);
    if (hitBoxes) {
      const lw = Math.min(maxLblW, Math.max(80 * s, ctx.measureText(ser.name).width + 14 * s));
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: 'label' },
        x: labelRightX - lw,
        y: cy - lblFontPx * 0.72,
        w: lw + 8 * s,
        h: lblFontPx * 1.44,
      });
    }
    ctx.restore();

    // Horizontal Bar Fill
    if (barW > 1.5) {
      ctx.save();
      if (config.showShadow) {
        ctx.shadowColor = 'rgba(2, 6, 23, 0.25)';
        ctx.shadowBlur = 18 * s;
        ctx.shadowOffsetY = 6 * s;
      }
      if (config.showBarGradient) {
        const g = ctx.createLinearGradient(left, by, left + barW, by);
        g.addColorStop(0, adjustHexLightness(ser.color, -20));
        g.addColorStop(0.65, ser.color);
        g.addColorStop(1, adjustHexLightness(ser.color, 26));
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = ser.color;
      }
      drawRoundedRectPath(ctx, left, by, barW, barH, [4 * s, rad, rad, 4 * s]);
      ctx.fill();
      ctx.restore();
    }

    if (hitBoxes) {
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: 'bar' },
        x: left,
        y: by,
        w: Math.max(54 * s, barW),
        h: barH,
      });
    }

    // Optional tip / inside image
    let tipOffset = 0;
    if (config.imagePlacement === 'tip') {
      const badgeCx = left + barW;
      const drawn = drawSeriesMediaBadge(
        ctx,
        ser,
        badgeCx,
        cy,
        imgSize,
        config.imageShape,
        imageMap,
        theme.badgeBorder,
        s
      );
      if (drawn) {
        tipOffset = imgSize * 0.56;
        if (hitBoxes) {
          hitBoxes.push({
            target: { kind: 'series', seriesId: ser.id, part: 'image' },
            x: badgeCx - imgSize / 2,
            y: cy - imgSize / 2,
            w: imgSize,
            h: imgSize,
          });
        }
      }
    } else if (config.imagePlacement === 'inside' && barW > imgSize + 24 * s) {
      const badgeSize = Math.min(imgSize, barH * 0.78);
      const badgeCx = left + barW - imgSize * 0.58 - 8 * s;
      const drawn = drawSeriesMediaBadge(
        ctx,
        ser,
        badgeCx,
        cy,
        badgeSize,
        config.imageShape,
        imageMap,
        theme.badgeBorder,
        s
      );
      if (drawn && hitBoxes) {
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'image' },
          x: badgeCx - badgeSize / 2,
          y: cy - badgeSize / 2,
          w: badgeSize,
          h: badgeSize,
        });
      }
    }

    // Live Value Label beside bar tip
    if (config.showValues) {
      const valFontPx = Math.round(config.valueFontSize * s * 0.85);
      const valStr = formatChartNumber(val, config);
      const valX = left + barW + tipOffset + 18 * s;
      const maxValW = Math.max(60 * s, width - padX - valX + 20 * s);
      ctx.save();
      ctx.fillStyle = theme.valueText;
      ctx.font = `800 ${valFontPx}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(valStr, valX, cy, maxValW);
      if (hitBoxes) {
        const vw = Math.min(maxValW, Math.max(70 * s, ctx.measureText(valStr).width + 14 * s));
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'value' },
          x: valX - 6 * s,
          y: cy - valFontPx * 0.72,
          w: vw,
          h: valFontPx * 1.44,
        });
      }
      ctx.restore();
    }
  });
}

function renderLineOrAreaChart(
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  padX: number,
  plotTop: number,
  plotBottom: number,
  config: ChartConfig,
  state: EvaluatedChartFrame,
  time: number,
  theme: ReturnType<typeof getThemeColors>,
  font: string,
  imageMap: Map<string, HTMLImageElement>,
  s: number,
  isShorts: boolean,
  hitBoxes?: ChartHitBox[]
) {
  const { visibleSeries, sortedKeyframes, axisMax } = state;
  const yAxisW = config.showAxes ? (isShorts ? 115 * s : 145 * s) : 0;
  const left = padX + yAxisW;
  const right = width - padX - (isShorts ? 44 * s : 120 * s);
  const plotW = Math.max(120, right - left);
  const chartTop = plotTop + 42 * s;
  const chartBottom = plotBottom - 56 * s;
  const chartH = Math.max(150, chartBottom - chartTop);

  // Horizontal Grid & Y-Axis
  const gridSteps = 5;
  ctx.save();
  for (let i = 0; i <= gridSteps; i++) {
    const frac = i / gridSteps;
    const gy = chartBottom - frac * chartH;
    const tickVal = axisMax * frac;

    if (config.showGrid) {
      ctx.strokeStyle = i === 0 ? theme.axisLine : theme.grid;
      ctx.lineWidth = (i === 0 ? 2.5 : 1.5) * s;
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(right, gy);
      ctx.stroke();
    }
    if (config.showAxes) {
      ctx.fillStyle = theme.axisText;
      ctx.font = `600 ${Math.round(22 * s)}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatChartNumber(tickVal, config), left - 18 * s, gy);
    }
  }
  ctx.restore();

  if (sortedKeyframes.length === 0) return;
  const tStart = sortedKeyframes[0].time;
  const tEnd = Math.max(tStart + 0.1, sortedKeyframes[sortedKeyframes.length - 1].time);

  // X-axis stage labels
  if (config.showAxes) {
    const stageFontPx = Math.round(22 * s);
    ctx.save();
    ctx.fillStyle = theme.axisText;
    ctx.font = `600 ${stageFontPx}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    sortedKeyframes.forEach((kf) => {
      const xFrac = clamp((kf.time - tStart) / (tEnd - tStart), 0, 1);
      const kx = left + xFrac * plotW;
      ctx.fillText(kf.label, kx, chartBottom + 18 * s);
      if (hitBoxes) {
        const kw = Math.max(66 * s, ctx.measureText(kf.label).width + 18 * s);
        hitBoxes.push({
          target: { kind: 'stage', keyframeId: kf.id },
          x: kx - kw / 2,
          y: chartBottom + 14 * s,
          w: kw,
          h: stageFontPx * 1.45,
        });
      }
    });
    ctx.restore();
  }

  // Progressive reveal from tStart to current time across smooth sampled points
  const revealT = clamp(time, tStart, tEnd);
  const revealFrac = clamp((revealT - tStart) / (tEnd - tStart), 0, 1);
  const sampleCount = Math.max(2, Math.round(revealFrac * 96));

  visibleSeries.forEach((ser) => {
    const pts: Array<{ x: number; y: number; val: number }> = [];
    for (let i = 0; i <= sampleCount; i++) {
      const u = i / sampleCount;
      const st = tStart + (revealT - tStart) * u;
      const val = sampleSeriesAtTime(ser.id, st, sortedKeyframes, config.easing);
      const x = left + ((st - tStart) / (tEnd - tStart)) * plotW;
      const y = chartBottom - clamp(val / Math.max(1e-5, axisMax), 0, 1.05) * chartH;
      pts.push({ x, y, val });
    }

    if (pts.length < 2) {
      const p0 = pts[0];
      if (!p0) return;
      pts.push({ ...p0, x: p0.x + 2 });
    }

    // Area Fill
    if (config.chartType === 'area') {
      ctx.save();
      const areaGrad = ctx.createLinearGradient(0, chartTop, 0, chartBottom);
      areaGrad.addColorStop(0, `${ser.color}66`);
      areaGrad.addColorStop(1, `${ser.color}05`);
      ctx.fillStyle = areaGrad;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, chartBottom);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, chartBottom);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Crisp Line Stroke
    ctx.save();
    if (config.showShadow) {
      ctx.shadowColor = `${ser.color}88`;
      ctx.shadowBlur = 16 * s;
    }
    ctx.strokeStyle = ser.color;
    ctx.lineWidth = config.lineWidth * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.restore();

    // Leading Endpoint Dot / Image Badge + Live Value Label
    const tip = pts[pts.length - 1];
    const badgeSize = Math.min(64 * s, config.imageSize * s * 0.85);
    const drewBadge = drawSeriesMediaBadge(
      ctx,
      ser,
      tip.x,
      tip.y,
      badgeSize,
      config.imageShape,
      imageMap,
      ser.color,
      s
    );

    if (!drewBadge) {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = ser.color;
      ctx.lineWidth = 4.5 * s;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (hitBoxes) {
      const tipHitSize = drewBadge ? badgeSize : 36 * s;
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: drewBadge ? 'image' : 'bar' },
        x: tip.x - tipHitSize / 2,
        y: tip.y - tipHitSize / 2,
        w: tipHitSize,
        h: tipHitSize,
      });
    }

    if (config.showValues) {
      const valStr = formatChartNumber(tip.val, config);
      const valFontPx = Math.round(config.valueFontSize * s * 0.72);
      ctx.save();
      ctx.font = `800 ${valFontPx}px "JetBrains Mono", ${font}`;
      const tw = ctx.measureText(valStr).width + 26 * s;
      const th = valFontPx + 18 * s;
      const pillX = clamp(tip.x - tw / 2, left, width - padX - tw);
      const pillY = Math.max(chartTop - 36 * s, tip.y - (drewBadge ? badgeSize * 0.62 : 18 * s) - th);

      ctx.fillStyle = ser.color;
      drawRoundedRectPath(ctx, pillX, pillY, tw, th, [10 * s, 10 * s, 10 * s, 10 * s]);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(valStr, pillX + tw / 2, pillY + th / 2 + 1 * s);
      if (hitBoxes) {
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'value' },
          x: pillX,
          y: pillY,
          w: tw,
          h: th,
        });
      }
      ctx.restore();
    }
  });
}

function renderDonutChart(
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  _padX: number,
  plotTop: number,
  plotBottom: number,
  config: ChartConfig,
  state: EvaluatedChartFrame,
  theme: ReturnType<typeof getThemeColors>,
  font: string,
  imageMap: Map<string, HTMLImageElement>,
  s: number,
  isShorts: boolean,
  hitBoxes?: ChartHitBox[]
) {
  const { visibleSeries, values } = state;
  const cx = width / 2;
  const cy = (plotTop + plotBottom) / 2;
  const avail = Math.min(width * 0.74, plotBottom - plotTop - 40 * s);
  const outerR = Math.max(90 * s, avail * (isShorts ? 0.38 : 0.42));
  const innerR = outerR * 0.56;

  const total = visibleSeries.reduce((sum, ser) => sum + Math.max(0, values[ser.id] ?? 0), 0);

  // Empty ring base
  ctx.save();
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = outerR - innerR;
  ctx.beginPath();
  ctx.arc(cx, cy, (outerR + innerR) / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (total > 0.001) {
    let startAngle = -Math.PI / 2;
    const gapAngle = visibleSeries.length > 1 ? 0.025 : 0;

    visibleSeries.forEach((ser) => {
      const val = Math.max(0, values[ser.id] ?? 0);
      const share = val / total;
      const sweep = Math.max(0, share * Math.PI * 2 - gapAngle);
      const endAngle = startAngle + sweep;

      if (sweep > 0.008) {
        ctx.save();
        if (config.showShadow) {
          ctx.shadowColor = 'rgba(2, 6, 23, 0.25)';
          ctx.shadowBlur = 18 * s;
        }
        ctx.fillStyle = ser.color;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, startAngle, endAngle);
        ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (hitBoxes) {
          hitBoxes.push({
            target: { kind: 'series', seriesId: ser.id, part: 'bar' },
            x: cx - outerR,
            y: cy - outerR,
            w: outerR * 2,
            h: outerR * 2,
            donutWedge: { cx, cy, innerR, outerR, startAngle, endAngle },
          });
        }

        // Mid-angle label + image badge
        const midA = startAngle + sweep / 2;
        if (share >= 0.05) {
          const badgeR = outerR + 54 * s;
          const bx = cx + Math.cos(midA) * badgeR;
          const by = cy + Math.sin(midA) * badgeR;
          const imgSz = Math.min(58 * s, config.imageSize * s * 0.8);

          const drew = drawSeriesMediaBadge(
            ctx,
            ser,
            bx,
            by,
            imgSz,
            config.imageShape,
            imageMap,
            theme.badgeBorder,
            s
          );
          if (drew && hitBoxes) {
            hitBoxes.push({
              target: { kind: 'series', seriesId: ser.id, part: 'image' },
              x: bx - imgSz / 2,
              y: by - imgSz / 2,
              w: imgSz,
              h: imgSz,
            });
          }

          if (config.showValues) {
            const sideRight = Math.cos(midA) >= 0;
            const tx = bx + (sideRight ? 1 : -1) * ((drew ? imgSz * 0.62 : 12 * s) + 12 * s);
            const pctStr = `${Math.round(share * 100)}%`;
            const detailStr = `${ser.name} · ${formatChartNumber(val, config)}`;
            ctx.save();
            ctx.textAlign = sideRight ? 'left' : 'right';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = theme.title;
            ctx.font = `800 ${Math.round(28 * s)}px "JetBrains Mono", ${font}`;
            const pctW = ctx.measureText(pctStr).width;
            ctx.fillText(pctStr, tx, by - 14 * s);

            ctx.fillStyle = theme.subtitle;
            ctx.font = `600 ${Math.round(21 * s)}px ${font}`;
            const detW = ctx.measureText(detailStr).width;
            ctx.fillText(detailStr, tx, by + 14 * s);
            if (hitBoxes) {
              const cw = Math.max(pctW, detW) + 12 * s;
              hitBoxes.push({
                target: { kind: 'series', seriesId: ser.id, part: 'label' },
                x: sideRight ? tx - 4 * s : tx - cw + 4 * s,
                y: by - 32 * s,
                w: cw,
                h: 64 * s,
              });
            }
            ctx.restore();
          }
        }
      }

      startAngle += share * Math.PI * 2;
    });
  }

  // Center Live Total Counter
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.subtitle;
  ctx.font = `600 ${Math.round(24 * s)}px ${font}`;
  ctx.fillText('TOTAL', cx, cy - 30 * s);

  ctx.fillStyle = theme.valueText;
  ctx.font = `800 ${Math.round(config.valueFontSize * s * 1.05)}px "JetBrains Mono", ${font}`;
  ctx.fillText(formatChartNumber(total, config), cx, cy + 16 * s, innerR * 1.75);
  ctx.restore();
}

function renderVersusChart(
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  padX: number,
  plotTop: number,
  plotBottom: number,
  config: ChartConfig,
  state: EvaluatedChartFrame,
  theme: ReturnType<typeof getThemeColors>,
  font: string,
  imageMap: Map<string, HTMLImageElement>,
  s: number,
  isShorts: boolean,
  hitBoxes?: ChartHitBox[]
) {
  const { visibleSeries, values, axisMax } = state;
  const count = visibleSeries.length;
  const totalSum = visibleSeries.reduce((acc, ser) => acc + Math.max(0, values[ser.id] ?? 0), 0);

  const areaTop = plotTop + 26 * s;
  const areaBottom = plotBottom - 36 * s;
  const areaH = Math.max(200, areaBottom - areaTop);
  const gap = (isShorts ? 32 : 28) * s;
  const rowH = Math.min(260 * s, (areaH - gap * Math.max(0, count - 1)) / Math.max(1, count));
  const totalStackH = rowH * count + gap * Math.max(0, count - 1);
  const startY = areaTop + (areaH - totalStackH) / 2;

  const boxW = width - padX * 2;
  const rad = Math.max(14 * s, config.barRadius * s);

  visibleSeries.forEach((ser, idx) => {
    const val = Math.max(0, values[ser.id] ?? 0);
    const pct = totalSum > 0.01 ? (val / totalSum) * 100 : 0;
    const fillRatio = clamp(val / Math.max(1e-5, axisMax), 0, 1);

    const ry = startY + idx * (rowH + gap);

    // Card surface track
    ctx.save();
    ctx.fillStyle = theme.cardSurface;
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2 * s;
    drawRoundedRectPath(ctx, padX, ry, boxW, rowH, [rad, rad, rad, rad]);
    ctx.fill();
    ctx.stroke();

    if (hitBoxes) {
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: 'bar' },
        x: padX,
        y: ry,
        w: boxW,
        h: rowH,
      });
    }

    // Inner layout
    const innerPad = 28 * s;
    const imgSz = Math.min(config.imageSize * s, rowH * 0.62);
    const badgeCx = padX + innerPad + imgSz / 2;
    const badgeCy = ry + rowH / 2;
    const drewBadge = drawSeriesMediaBadge(
      ctx,
      ser,
      badgeCx,
      badgeCy,
      imgSz,
      config.imageShape,
      imageMap,
      ser.color,
      s
    );
    if (drewBadge && hitBoxes) {
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: 'image' },
        x: badgeCx - imgSz / 2,
        y: badgeCy - imgSz / 2,
        w: imgSz,
        h: imgSz,
      });
    }

    const contentX = padX + innerPad + (drewBadge ? imgSz + 26 * s : 0);
    const contentW = padX + boxW - innerPad - contentX;
    const topLineY = ry + rowH * 0.34;
    const barY = ry + rowH * 0.58;
    const meterH = Math.max(26 * s, rowH * 0.24);

    // Category Name (Left) & Huge Live Counter (Right)
    const nameFontPx = Math.round((isShorts ? 34 : 38) * s);
    ctx.fillStyle = theme.title;
    ctx.font = `800 ${nameFontPx}px ${font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(ser.name, contentX, topLineY, contentW * 0.52);
    if (hitBoxes) {
      const nw = Math.min(contentW * 0.52, Math.max(90 * s, ctx.measureText(ser.name).width + 14 * s));
      hitBoxes.push({
        target: { kind: 'series', seriesId: ser.id, part: 'label' },
        x: contentX - 4 * s,
        y: topLineY - nameFontPx * 0.72,
        w: nw,
        h: nameFontPx * 1.44,
      });
    }

    if (config.showValues) {
      const valFontPx = Math.round(config.valueFontSize * s * (isShorts ? 0.92 : 1.05));
      const valStr = `${formatChartNumber(val, config)}  (${Math.round(pct)}%)`;
      ctx.fillStyle = theme.valueText;
      ctx.font = `800 ${valFontPx}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(valStr, contentX + contentW, topLineY, contentW * 0.58);
      if (hitBoxes) {
        const vw = Math.min(contentW * 0.58, Math.max(110 * s, ctx.measureText(valStr).width + 14 * s));
        hitBoxes.push({
          target: { kind: 'series', seriesId: ser.id, part: 'value' },
          x: contentX + contentW - vw,
          y: topLineY - valFontPx * 0.72,
          w: vw + 4 * s,
          h: valFontPx * 1.44,
        });
      }
    }

    // Meter Track
    ctx.fillStyle = theme.grid;
    drawRoundedRectPath(ctx, contentX, barY, contentW, meterH, [meterH / 2, meterH / 2, meterH / 2, meterH / 2]);
    ctx.fill();

    // Meter Fill
    const fillW = Math.max(0, fillRatio * contentW);
    if (fillW > 2) {
      if (config.showBarGradient) {
        const g = ctx.createLinearGradient(contentX, barY, contentX + fillW, barY);
        g.addColorStop(0, adjustHexLightness(ser.color, -18));
        g.addColorStop(1, adjustHexLightness(ser.color, 26));
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = ser.color;
      }
      drawRoundedRectPath(
        ctx,
        contentX,
        barY,
        Math.max(meterH, fillW),
        meterH,
        [meterH / 2, meterH / 2, meterH / 2, meterH / 2]
      );
      ctx.fill();
    }

    ctx.restore();
  });
}

export interface ChartVideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

function pickRecorderMime(needsAlpha: boolean): { mimeType: string; ext: string } {
  const candidates = needsAlpha
    ? [
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
      ]
    : [
        { mimeType: 'video/mp4;codecs=avc1.640028', ext: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
      ];

  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export async function exportChartSnapshotPng(
  config: ChartConfig,
  time: number,
  opts: ChartRenderOptions = {}
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getChartCanvasSize(config.aspect);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Could not initialize PNG canvas');

  renderChartFrame(ctx, width, height, config, time, { ...opts, isRecording: true });

  return new Promise((resolve, reject) => {
    c.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG'));
        return;
      }
      resolve({
        blob,
        filename: `yt-chart-${config.chartType}-${config.aspect.replace(':', 'x')}.png`,
      });
    }, 'image/png');
  });
}

export async function recordChartVideo(
  config: ChartConfig,
  opts: ChartRenderOptions = {},
  onProgress?: (pct: number, currentSec: number) => void
): Promise<ChartVideoExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getChartCanvasSize(config.aspect);
  const needsAlpha = config.bgMode === 'transparent';
  const { mimeType, ext } = pickRecorderMime(needsAlpha);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.position = 'fixed';
  canvas.style.left = '-99999px';
  canvas.style.top = '0';
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.pointerEvents = 'none';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d', { alpha: needsAlpha });
  if (!ctx) {
    document.body.removeChild(canvas);
    throw new Error('Could not initialize video canvas');
  }

  const fps = 30;
  const durationSec = Math.max(1.5, config.duration);

  renderChartFrame(ctx, width, height, config, 0, { ...opts, isRecording: true });

  const stream = canvas.captureStream(fps);
  const chunks: Blob[] = [];

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 16_000_000,
    });
  } catch {
    recorder = new MediaRecorder(stream, { videoBitsPerSecond: 12_000_000 });
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<ChartVideoExportResult>((resolve, reject) => {
    recorder.onerror = () => {
      try {
        document.body.removeChild(canvas);
      } catch {
        // ignore
      }
      reject(new Error('Video export failed'));
    };

    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      try {
        document.body.removeChild(canvas);
      } catch {
        // ignore
      }
      const blob = new Blob(chunks, { type: mimeType });
      resolve({
        blob,
        filename: `yt-chart-${config.chartType}-${config.aspect.replace(':', 'x')}-${Date.now().toString(36)}.${ext}`,
        mimeType,
      });
    };

    recorder.start(250);
    const startMs = performance.now();

    const step = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const clampedSec = Math.min(durationSec, elapsedSec);

      renderChartFrame(ctx, width, height, config, clampedSec, { ...opts, isRecording: true });

      const pct = Math.min(99, Math.round((clampedSec / durationSec) * 100));
      onProgress?.(pct, Number(clampedSec.toFixed(2)));

      if (elapsedSec < durationSec) {
        requestAnimationFrame(step);
      } else {
        onProgress?.(100, durationSec);
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 120);
      }
    };

    requestAnimationFrame(step);
  });
}
