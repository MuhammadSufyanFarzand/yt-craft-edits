import {
  CALENDAR_BG_GRADIENTS,
  CalendarAspect,
  CalendarConfig,
  CalendarTemplateSpec,
  getCalendarTemplate,
} from '../types/calendar';

export const MONTH_NAMES_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

export const MONTH_NAMES_FULL = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

export const WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const WEEKDAYS_FULL = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export function getCalendarCanvasSize(aspect: CalendarAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1920, height: 1080 };
}

export function getDaysInMonth(year: number, month1To12: number): number {
  const safeM = Math.max(1, Math.min(12, Math.round(month1To12)));
  return new Date(year, safeM, 0).getDate();
}

export function clampDay(year: number, month1To12: number, day: number): number {
  return Math.max(1, Math.min(getDaysInMonth(year, month1To12), Math.round(day)));
}

export function getWeekdayIndex(year: number, month1To12: number, day: number): number {
  return new Date(year, month1To12 - 1, clampDay(year, month1To12, day)).getDay();
}

export function formatCalendarDate(
  year: number,
  month1To12: number,
  day: number,
  format: CalendarConfig['dateFormat'],
  showYear: boolean
): string {
  const m = Math.max(1, Math.min(12, Math.round(month1To12)));
  const d = clampDay(year, m, day);
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  if (format === 'YYYY') return String(year);
  if (format === 'MMMM DD') return `${MONTH_NAMES_FULL[m - 1]} ${dd}`;
  if (format === 'DD / MM / YYYY') return showYear ? `${dd} / ${mm} / ${year}` : `${dd} / ${mm}`;
  if (format === 'DD MMM YYYY') {
    return showYear ? `${dd} ${MONTH_NAMES_SHORT[m - 1]} ${year}` : `${dd} ${MONTH_NAMES_SHORT[m - 1]}`;
  }
  return showYear ? `${MONTH_NAMES_SHORT[m - 1]} ${dd}, ${year}` : `${MONTH_NAMES_SHORT[m - 1]} ${dd}`;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeOutQuart(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 4);
}

function easeOutBack(t: number): number {
  const c = clamp(t, 0, 1);
  const c1 = 1.55;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function drawRoundedRect(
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
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawTopRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawSpiralRings(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  count: number,
  accent: string,
  s: number
) {
  const step = w / (count + 1);
  for (let i = 1; i <= count; i++) {
    const rx = x + step * i;
    // Hole shadow
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
    ctx.beginPath();
    ctx.arc(rx, y + 18 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();

    // Metallic ring stem
    const grad = ctx.createLinearGradient(rx - 6 * s, y - 24 * s, rx + 6 * s, y + 20 * s);
    grad.addColorStop(0, '#F8FAFC');
    grad.addColorStop(0.5, '#94A3B8');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, rx - 5.5 * s, y - 22 * s, 11 * s, 40 * s, 5.5 * s);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
    ctx.restore();
  }
}

/** Organic hand-drawn red/accent marker circle around a point with smooth animation progress 0..1 */
function drawAnimatedMarkerCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  progress: number,
  color: string,
  lineWidth: number
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.01) return;
  const totalAngle = Math.PI * 2.18; // slight natural hand-drawn overlap
  const steps = Math.max(8, Math.round(72 * p));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = (i / 72);
    const ang = -Math.PI * 0.62 + u * totalAngle;
    // Slight organic imperfection so it feels hand-circled
    const wobble = 1 + Math.sin(ang * 2.3) * 0.055 + Math.cos(ang * 3.1) * 0.035;
    const endExpand = u > 0.85 ? 1 + (u - 0.85) * 0.45 : 1;
    const px = cx + Math.cos(ang) * rx * wobble * endExpand;
    const py = cy + Math.sin(ang) * ry * wobble * endExpand;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export type CalendarCanvasTarget = 'headline' | 'subtitle' | 'date';

export interface CalendarHitBox {
  target: CalendarCanvasTarget;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function hitTestCalendarCanvas(
  px: number,
  py: number,
  hitBoxes: CalendarHitBox[]
): CalendarCanvasTarget | null {
  for (let i = hitBoxes.length - 1; i >= 0; i--) {
    const hb = hitBoxes[i];
    if (px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) {
      return hb.target;
    }
  }
  return null;
}

export interface CalendarRenderOptions {
  isRecording?: boolean;
  bgImage?: HTMLImageElement | null;
  hitBoxesOut?: CalendarHitBox[];
  selectedTarget?: CalendarCanvasTarget | null;
  hoveredTarget?: CalendarCanvasTarget | null;
  /** Render a crisp static preview frame for template gallery thumbnails */
  isThumbnail?: boolean;
}

function getEffectiveStartDate(config: CalendarConfig, tmpl: CalendarTemplateSpec) {
  const targetDay = clampDay(config.targetYear, config.targetMonth, config.targetDay);
  if (config.startMode === 'custom') {
    return {
      year: config.startYear,
      month: Math.max(1, Math.min(12, config.startMonth)),
      day: clampDay(config.startYear, config.startMonth, config.startDay),
    };
  }
  if (tmpl.motion === 'year-sprint') {
    return {
      year: Math.max(1900, config.targetYear - 18),
      month: 1,
      day: 1,
    };
  }
  if (tmpl.category === 'full-grid' || tmpl.motion === 'grid-hop' || tmpl.motion === 'grid-cross-off') {
    return {
      year: config.targetYear,
      month: config.targetMonth,
      day: 1,
    };
  }
  // Auto start 14 days before target date (or day 1 if close)
  const d = new Date(config.targetYear, config.targetMonth - 1, targetDay);
  d.setDate(d.getDate() - 12);
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
  };
}

function interpolateDayOffset(
  start: { year: number; month: number; day: number },
  target: { year: number; month: number; day: number },
  progress: number
): { year: number; month: number; day: number; floatStep: number; totalSteps: number } {
  const dStart = Date.UTC(start.year, start.month - 1, start.day);
  const dTarget = Date.UTC(target.year, target.month - 1, target.day);
  const diffDays = Math.round((dTarget - dStart) / 86_400_000);
  if (diffDays === 0) {
    return { ...target, floatStep: 0, totalSteps: 0 };
  }
  const floatStep = diffDays * clamp(progress, 0, 1);
  const curDayOffset = Math.round(floatStep);
  const cur = new Date(dStart + curDayOffset * 86_400_000);
  return {
    year: cur.getUTCFullYear(),
    month: cur.getUTCMonth() + 1,
    day: cur.getUTCDate(),
    floatStep,
    totalSteps: Math.abs(diffDays),
  };
}

export function renderCalendarFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: CalendarConfig,
  time: number,
  opts: CalendarRenderOptions = {}
) {
  const tmpl = getCalendarTemplate(config.templateId);
  const isShorts = height > width;
  const s = Math.min(width, height) / 1080;
  const hitBoxes = opts.hitBoxesOut;
  if (hitBoxes) hitBoxes.length = 0;

  const palette = {
    ...tmpl.palette,
    accent: config.useCustomAccent ? config.accentColor : tmpl.palette.accent,
    headerBg: config.useCustomAccent ? config.accentColor : tmpl.palette.headerBg,
  };
  const fontFamily = config.useCustomFont ? config.fontFamily : tmpl.fontFamily;
  const font = `"${fontFamily}", "Plus Jakarta Sans", sans-serif`;

  const targetYear = config.targetYear;
  const targetMonth = Math.max(1, Math.min(12, Math.round(config.targetMonth)));
  const targetDay = clampDay(targetYear, targetMonth, config.targetDay);
  const targetDate = { year: targetYear, month: targetMonth, day: targetDay };
  const startDate = getEffectiveStartDate(config, tmpl);

  // Timeline phases:
  // 1. Entry settle (0..revealStartSec + 0.35s)
  // 2. Main calendar animation (revealStartSec .. revealStartSec + revealDurationSec)
  // 3. Hold until end, with optional exit animation during last 0.65s
  const entryP = easeOutCubic(clamp(time / Math.max(0.25, config.revealStartSec + 0.38), 0, 1));
  const rawReveal = (time - config.revealStartSec) / Math.max(0.25, config.revealDurationSec);
  const revealP = clamp(rawReveal, 0, 1);

  let exitAlpha = 1;
  let exitOffsetY = 0;
  let exitScale = 1;
  if (!opts.isThumbnail && config.exitAnim !== 'none' && config.duration > 1.2) {
    const exitDur = 0.65;
    const exitStart = config.duration - exitDur;
    if (time > exitStart) {
      const ep = easeInOutCubic((time - exitStart) / exitDur);
      if (config.exitAnim === 'fade') {
        exitAlpha = 1 - ep;
      } else if (config.exitAnim === 'slide-down') {
        exitAlpha = 1 - ep * 0.9;
        exitOffsetY = ep * 220 * s;
      } else if (config.exitAnim === 'zoom-out') {
        exitAlpha = 1 - ep;
        exitScale = 1 - ep * 0.22;
      }
    }
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Background Layer
  ctx.clearRect(0, 0, width, height);
  if (config.bgMode === 'template') {
    const grad = ctx.createLinearGradient(0, 0, width * 0.3, height);
    grad.addColorStop(0, palette.bg);
    grad.addColorStop(1, palette.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle radial studio vignette glow behind subject
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      20 * s,
      width * 0.5,
      height * 0.48,
      Math.max(width, height) * 0.55
    );
    glow.addColorStop(0, `${palette.accent}1A`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'chroma') {
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'dark') {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#0B1120');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'light') {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'solid') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'gradient') {
    const gp =
      CALENDAR_BG_GRADIENTS.find((g) => g.id === config.bgGradientId) ?? CALENDAR_BG_GRADIENTS[0];
    const g = ctx.createLinearGradient(0, 0, width * 0.25, height);
    g.addColorStop(0, gp.from);
    g.addColorStop(1, gp.to);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'image' && opts.bgImage) {
    const img = opts.bgImage;
    const sc = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const dw = img.naturalWidth * sc;
    const dh = img.naturalHeight * sc;
    ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
    ctx.fillRect(0, 0, width, height);
  }

  // Determine foreground text tone against active background (for outer headline/subtitle)
  let outerIsDark = palette.isDark;
  if (config.bgMode === 'light') outerIsDark = false;
  else if (config.bgMode === 'dark' || config.bgMode === 'image' || config.bgMode === 'transparent')
    outerIsDark = true;
  else if (config.bgMode === 'gradient') {
    const gp = CALENDAR_BG_GRADIENTS.find((g) => g.id === config.bgGradientId);
    if (gp) outerIsDark = gp.isDark;
  }
  const outerTitleColor =
    config.bgMode === 'template' ? palette.text : outerIsDark ? '#F8FAFC' : '#0F172A';
  const outerMutedColor =
    config.bgMode === 'template' ? palette.muted : outerIsDark ? '#CBD5E1' : '#475569';

  // Apply master user scale + entry/exit transforms around center
  const cx = width / 2;
  const cy = height / 2;
  const masterScale = clamp(config.scale, 0.65, 1.35) * exitScale * (0.92 + 0.08 * entryP);

  ctx.save();
  ctx.globalAlpha = clamp(exitAlpha * (opts.isThumbnail ? 1 : clamp(entryP * 1.4, 0, 1)), 0, 1);
  ctx.translate(cx, cy + exitOffsetY + (opts.isThumbnail ? 0 : (1 - entryP) * 28 * s));
  ctx.scale(masterScale, masterScale);

  const registerLocalBox = (
    target: CalendarCanvasTarget,
    lx: number,
    ly: number,
    lw: number,
    lh: number
  ) => {
    if (!hitBoxes) return;
    hitBoxes.push({
      target,
      x: cx + lx * masterScale,
      y: cy + exitOffsetY + ly * masterScale,
      w: lw * masterScale,
      h: lh * masterScale,
    });
  };

  // Helper to draw outer Headline & Subtitle consistently for layouts that place text above/below
  const drawOuterTexts = (
    headlineY: number,
    subtitleY: number,
    maxW: number,
    headlinePx: number,
    subtitlePx: number
  ) => {
    if (config.showHeadline && config.headline.trim()) {
      ctx.save();
      ctx.fillStyle = outerTitleColor;
      ctx.font = `800 ${Math.round(headlinePx)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(config.headline, 0, headlineY, maxW);
      const tw = Math.min(maxW, Math.max(180 * s, ctx.measureText(config.headline).width + 32 * s));
      registerLocalBox('headline', -tw / 2, headlineY - headlinePx * 0.65, tw, headlinePx * 1.3);
      ctx.restore();
    }

    if (config.showSubtitle && config.subtitle.trim()) {
      ctx.save();
      ctx.fillStyle = outerMutedColor;
      ctx.font = `600 ${Math.round(subtitlePx)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(config.subtitle, 0, subtitleY, maxW);
      const sw = Math.min(maxW, Math.max(160 * s, ctx.measureText(config.subtitle).width + 28 * s));
      registerLocalBox('subtitle', -sw / 2, subtitleY - subtitlePx * 0.7, sw, subtitlePx * 1.4);
      ctx.restore();
    }
  };

  // 2. Dispatch to the 8 Rich Calendar Layout Families
  if (tmpl.category === 'full-grid') {
    renderFullMonthGrid(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      drawOuterTexts,
      registerLocalBox
    );
  } else if (tmpl.category === 'circle-focus') {
    renderCircleFocus(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      drawOuterTexts,
      registerLocalBox
    );
  } else if (tmpl.category === 'fast-counter') {
    renderFastCounter(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      drawOuterTexts,
      registerLocalBox
    );
  } else if (tmpl.category === 'flip-card') {
    renderSplitFlapBoard(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      drawOuterTexts,
      registerLocalBox
    );
  } else if (tmpl.category === 'desk-sheet') {
    renderDeskTearOffSheet(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      drawOuterTexts,
      registerLocalBox
    );
  } else if (tmpl.category === 'timeline-strip') {
    renderTimelineStrip(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      drawOuterTexts,
      registerLocalBox
    );
  } else if (tmpl.category === 'editorial-slate') {
    renderEditorialSlate(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      registerLocalBox
    );
  } else {
    renderMilestoneCard(
      ctx,
      tmpl,
      palette,
      config,
      font,
      targetDate,
      startDate,
      revealP,
      s,
      isShorts,
      registerLocalBox
    );
  }

  ctx.restore();

  // 3. Subtle Editor-Only Selection / Hover Outline (never during play/export/thumbnail)
  if (!opts.isRecording && !opts.isThumbnail && hitBoxes && (opts.selectedTarget || opts.hoveredTarget)) {
    const drawHighlight = (t: CalendarCanvasTarget, isSel: boolean) => {
      const box = hitBoxes.find((b) => b.target === t);
      if (!box) return;
      ctx.save();
      ctx.strokeStyle = isSel ? '#3B82F6' : 'rgba(59, 130, 246, 0.55)';
      ctx.lineWidth = (isSel ? 3.5 : 2) * s;
      ctx.setLineDash(isSel ? [] : [8 * s, 6 * s]);
      drawRoundedRect(ctx, box.x - 8 * s, box.y - 8 * s, box.w + 16 * s, box.h + 16 * s, 14 * s);
      ctx.stroke();
      ctx.restore();
    };
    if (opts.hoveredTarget && opts.hoveredTarget !== opts.selectedTarget) {
      drawHighlight(opts.hoveredTarget, false);
    }
    if (opts.selectedTarget) {
      drawHighlight(opts.selectedTarget, true);
    }
  }

  ctx.restore();
}

// ============================================================================
// FAMILY 1: FULL CALENDAR MONTH SHAPE (Real 7-column Monthly Grid)
// ============================================================================
function renderFullMonthGrid(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  drawOuterTexts: (hy: number, sy: number, mw: number, hp: number, sp: number) => void,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const cardW = (isShorts ? 880 : 980) * s;
  const cardH = (isShorts ? 820 : 690) * s;
  const x = -cardW / 2;
  const y = -cardH / 2 + (config.showHeadline ? 24 * s : 0);
  const rad = tmpl.cornerRadius * s;

  drawOuterTexts(
    y - 72 * s,
    y + cardH + 54 * s,
    cardW * 1.15,
    (isShorts ? 50 : 54) * s,
    (isShorts ? 26 : 28) * s
  );

  // Card Base + Elevation Shadow
  ctx.save();
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.55)' : 'rgba(15,23,42,0.18)';
  ctx.shadowBlur = 46 * s;
  ctx.shadowOffsetY = 20 * s;
  ctx.fillStyle = palette.card;
  drawRoundedRect(ctx, x, y, cardW, cardH, rad);
  ctx.fill();
  ctx.restore();

  // Outer Border / Glass Rim
  ctx.save();
  ctx.strokeStyle = tmpl.variant === 'neon' ? palette.accent : palette.border;
  ctx.lineWidth = (tmpl.variant === 'neon' ? 3 : 2) * s;
  drawRoundedRect(ctx, x, y, cardW, cardH, rad);
  ctx.stroke();
  ctx.restore();

  // Determine if Starting Date differs from Target Date (same month or across months/years)
  const crossMonth = start.year !== target.year || start.month !== target.month;
  const hasRange = crossMonth || start.day !== target.day;

  // Phase 1: sweep from Starting Date -> Target Date (days, months, years)
  // Phase 2: lock on Target Month/Year and play the target-day marker/highlight/pop/stamp reveal
  const sweepEnd = crossMonth
    ? 0.66
    : hasRange && tmpl.motion !== 'grid-hop' && tmpl.motion !== 'grid-cross-off'
    ? 0.48
    : 0;

  const isSweeping = sweepEnd > 0 && revealP < sweepEnd;
  const sweepP = sweepEnd > 0 ? clamp(revealP / sweepEnd, 0, 1) : 1;
  const localRevealP =
    sweepEnd > 0 ? clamp((revealP - sweepEnd) / (1 - sweepEnd), 0, 1) : revealP;

  const curSweep = hasRange
    ? interpolateDayOffset(start, target, easeOutQuart(sweepP))
    : { ...target, floatStep: 0, totalSteps: 0 };

  const displayYear = isSweeping ? curSweep.year : target.year;
  const displayMonth = isSweeping ? curSweep.month : target.month;
  const isTargetMonth = displayYear === target.year && displayMonth === target.month;

  // Header Band (Month + Year)
  const headerH = cardH * 0.21;
  ctx.save();
  ctx.fillStyle = palette.headerBg;
  drawTopRoundedRect(ctx, x, y, cardW, headerH, rad);
  ctx.fill();

  const monthTitle = MONTH_NAMES_FULL[displayMonth - 1];
  const headerLabel = config.showYear ? `${monthTitle}  ${displayYear}` : monthTitle;
  ctx.fillStyle = palette.headerText;
  ctx.font = `800 ${Math.round((isShorts ? 42 : 46) * s)}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(headerLabel, 0, y + headerH * 0.54, cardW - 60 * s);
  ctx.restore();

  // Spiral Binder Rings
  if (tmpl.showRings) {
    drawSpiralRings(ctx, x + 64 * s, y, cardW - 128 * s, 7, palette.accent, s);
  }

  registerLocalBox('date', x, y, cardW, cardH);

  // Weekday Row
  const padX = 36 * s;
  const gridLeft = x + padX;
  const gridW = cardW - padX * 2;
  const colW = gridW / 7;
  const weekdayY = y + headerH + 34 * s;

  ctx.save();
  ctx.font = `700 ${Math.round(20 * s)}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  WEEKDAYS_SHORT.forEach((wd, idx) => {
    ctx.fillStyle = idx === 0 || idx === 6 ? palette.accent : palette.muted;
    ctx.fillText(wd, gridLeft + colW * (idx + 0.5), weekdayY);
  });
  ctx.restore();

  // Divider hairline
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(gridLeft, weekdayY + 22 * s);
  ctx.lineTo(gridLeft + gridW, weekdayY + 22 * s);
  ctx.stroke();
  ctx.restore();

  // Real Calendar Days Grid for current displayed month/year
  const totalDays = getDaysInMonth(displayYear, displayMonth);
  const firstDow = getWeekdayIndex(displayYear, displayMonth, 1);
  const rows = Math.ceil((firstDow + totalDays) / 7);
  const gridTop = weekdayY + 34 * s;
  const gridBottom = y + cardH - 26 * s;
  const rowH = (gridBottom - gridTop) / Math.max(5, rows);

  // Determine active hopping / sweeping day
  const hopStart = start.month === target.month && start.year === target.year ? start.day : 1;
  const hopP = easeOutQuart(localRevealP);
  const activeHopDay = isSweeping
    ? curSweep.day
    : Math.round(hopStart + (target.day - hopStart) * hopP);

  // Cross-off range for grid-cross-off (from start.day to target.day)
  const crossStartDay =
    start.month === target.month && start.year === target.year ? start.day : 1;
  const crossDir = target.day >= crossStartDay ? 1 : -1;
  const crossSpan = Math.abs(target.day - crossStartDay);
  const crossProgress = clamp(localRevealP / 0.78, 0, 1);
  const crossedFloat = crossSpan * easeOutCubic(crossProgress);

  let targetCell: { cx: number; cy: number; rx: number; ry: number; cellW: number; cellH: number } | null =
    null;

  for (let d = 1; d <= totalDays; d++) {
    const slot = firstDow + (d - 1);
    const col = slot % 7;
    const row = Math.floor(slot / 7);
    const cellX = gridLeft + col * colW;
    const cellY = gridTop + row * rowH;
    const cellCx = cellX + colW / 2;
    const cellCy = cellY + rowH / 2;
    const isTarget = isTargetMonth && d === target.day;

    if (isTarget) {
      targetCell = {
        cx: cellCx,
        cy: cellCy,
        rx: Math.min(colW, rowH) * 0.44,
        ry: Math.min(colW, rowH) * 0.42,
        cellW: colW,
        cellH: rowH,
      };
    }

    // Active traveling cursor during sweep OR grid-hop
    const showTravelCursor =
      (isSweeping && d === curSweep.day) || (!isSweeping && tmpl.motion === 'grid-hop' && d === activeHopDay);
    if (showTravelCursor) {
      const isLocked = !isSweeping && d === target.day && localRevealP > 0.92;
      const boxS = isLocked ? 1 + (1 - clamp((localRevealP - 0.92) / 0.08, 0, 1)) * 0.12 : 1;
      const bw = colW * 0.78 * boxS;
      const bh = rowH * 0.78 * boxS;
      ctx.save();
      ctx.fillStyle = palette.accent;
      ctx.shadowColor = `${palette.accent}66`;
      ctx.shadowBlur = isLocked ? 22 * s : 10 * s;
      drawRoundedRect(ctx, cellCx - bw / 2, cellCy - bh / 2, bw, bh, 14 * s);
      ctx.fill();
      ctx.restore();
    }

    // Highlight sweep for target day
    if (!isSweeping && tmpl.motion === 'grid-highlight' && isTarget && localRevealP > 0.06) {
      const hp = easeOutCubic((localRevealP - 0.06) / 0.68);
      const bw = colW * 0.84;
      const bh = rowH * 0.78;
      ctx.save();
      ctx.fillStyle = `${palette.accent}38`;
      drawRoundedRect(ctx, cellCx - bw / 2, cellCy - bh / 2, bw * hp, bh, 12 * s);
      ctx.fill();
      if (hp > 0.6) {
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 3 * s;
        drawRoundedRect(ctx, cellCx - bw / 2, cellCy - bh / 2, bw, bh, 12 * s);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw day number (skip here if 3D pop-out draws it elevated on top)
    const isPop3D = !isSweeping && tmpl.motion === 'grid-pop-3d' && isTarget && localRevealP > 0.1;
    if (!isPop3D) {
      ctx.save();
      ctx.fillStyle = showTravelCursor
        ? '#FFFFFF'
        : isTarget && !isSweeping && localRevealP > 0.35
        ? palette.accent
        : palette.text;
      ctx.font = `${isTarget || showTravelCursor ? '800' : '600'} ${Math.round(
        (isTarget && !isSweeping ? 32 : 27) * s
      )}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d), cellCx, cellCy + 1 * s);
      ctx.restore();
    }

    // Cross-off animated X on days between start and target
    if (!isSweeping && tmpl.motion === 'grid-cross-off' && crossSpan > 0) {
      const stepIdx = (d - crossStartDay) * crossDir;
      if (stepIdx >= 0 && stepIdx < crossSpan && stepIdx < Math.ceil(crossedFloat)) {
        const localP = clamp(crossedFloat - stepIdx, 0, 1);
        const half = Math.min(colW, rowH) * 0.25;
        ctx.save();
        ctx.strokeStyle = `${palette.accent}CC`;
        ctx.lineWidth = 4 * s;
        ctx.lineCap = 'round';
        const s1 = clamp(localP * 2, 0, 1);
        ctx.beginPath();
        ctx.moveTo(cellCx - half, cellCy - half);
        ctx.lineTo(cellCx - half + half * 2 * s1, cellCy - half + half * 2 * s1);
        ctx.stroke();
        if (localP > 0.5) {
          const s2 = clamp((localP - 0.5) * 2, 0, 1);
          ctx.beginPath();
          ctx.moveTo(cellCx + half, cellCy - half);
          ctx.lineTo(cellCx + half - half * 2 * s2, cellCy - half + half * 2 * s2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Target Day Overlay Effects (drawn cleanly on top of the grid once arrived at target month/year)
  if (targetCell && !isSweeping) {
    const { cx: tcx, cy: tcy, rx, ry, cellW, cellH } = targetCell;

    if (tmpl.motion === 'marker-circle' || tmpl.motion === 'grid-cross-off') {
      const cp =
        tmpl.motion === 'grid-cross-off'
          ? clamp((localRevealP - 0.72) / 0.28, 0, 1)
          : easeOutCubic(localRevealP);
      drawAnimatedMarkerCircle(ctx, tcx, tcy, rx * 1.15, ry * 1.1, cp, palette.accent, 6.5 * s);
    } else if (tmpl.motion === 'grid-pop-3d') {
      const pp = easeOutBack(clamp((localRevealP - 0.1) / 0.8, 0, 1));
      const popScale = 1 + 0.42 * pp;
      const bw = cellW * 0.84 * popScale;
      const bh = cellH * 0.84 * popScale;
      ctx.save();
      ctx.shadowColor = `${palette.accent}77`;
      ctx.shadowBlur = 28 * s;
      ctx.shadowOffsetY = 12 * s;
      ctx.fillStyle = palette.accent;
      drawRoundedRect(ctx, tcx - bw / 2, tcy - bh / 2, bw, bh, 18 * s);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(36 * popScale * s)}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(target.day), tcx, tcy + 2 * s);
      ctx.restore();
    } else if (tmpl.motion === 'grid-stamp' && localRevealP > 0.12) {
      const sp = easeOutBack(clamp((localRevealP - 0.12) / 0.55, 0, 1));
      const slamScale = 1.9 - 0.9 * sp;
      ctx.save();
      ctx.translate(tcx, tcy);
      ctx.rotate(-0.18);
      ctx.scale(slamScale, slamScale);
      ctx.globalAlpha = clamp((localRevealP - 0.12) * 3.5, 0, 1);
      const bw = cellW * 0.92;
      const bh = cellH * 0.82;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 5 * s;
      drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, 10 * s);
      ctx.stroke();
      ctx.fillStyle = `${palette.accent}24`;
      ctx.fill();
      ctx.restore();
    } else if (tmpl.motion === 'grid-hop' && localRevealP > 0.88) {
      // Shockwave ring when hop locks onto target day
      const rp = clamp((localRevealP - 0.88) / 0.12, 0, 1);
      ctx.save();
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = (1 - rp) * 0.85;
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(tcx, tcy, rx * (1 + rp * 0.85), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ============================================================================
// FAMILY 2: CIRCLE / RADIAL DATE REVEAL
// ============================================================================
function renderCircleFocus(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  drawOuterTexts: (hy: number, sy: number, mw: number, hp: number, sp: number) => void,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const r = (isShorts ? 310 : 285) * s;
  const p = easeOutCubic(revealP);

  drawOuterTexts(
    -r - 84 * s,
    r + 74 * s,
    (isShorts ? 920 : 1200) * s,
    (isShorts ? 48 : 54) * s,
    (isShorts ? 26 : 28) * s
  );

  // Subtle Circle Medallion Card Backdrop
  ctx.save();
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.5)' : 'rgba(15,23,42,0.14)';
  ctx.shadowBlur = 44 * s;
  ctx.shadowOffsetY = 16 * s;
  ctx.fillStyle = palette.card;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  registerLocalBox('date', -r, -r, r * 2, r * 2);

  // Track ring
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 10 * s;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Motion-specific Outer Circle Geometry
  if (tmpl.motion === 'marker-circle') {
    drawAnimatedMarkerCircle(ctx, 0, 0, r * 1.02, r * 0.99, p, palette.accent, 14 * s);
  } else if (tmpl.motion === 'orbit-lock') {
    const spin = (1 - easeOutQuart(revealP)) * Math.PI * 2.5;
    // Outer rotating arc
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 12 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2 + spin, -Math.PI / 2 + spin + Math.PI * 2 * Math.max(0.25, p));
    ctx.stroke();

    // Inner counter-rotating dashed orbit
    ctx.strokeStyle = palette.accent2;
    ctx.lineWidth = 4 * s;
    ctx.setLineDash([14 * s, 12 * s]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, -spin, -spin + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Orbiting dot
    const dotAng = -Math.PI / 2 + spin + Math.PI * 2 * p;
    ctx.fillStyle = palette.accent2;
    ctx.beginPath();
    ctx.arc(Math.cos(dotAng) * r, Math.sin(dotAng) * r, 14 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (tmpl.motion === 'radar-lock') {
    // 60 dial ticks
    ctx.save();
    for (let i = 0; i < 60; i++) {
      const a = -Math.PI / 2 + (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const active = i / 60 <= p;
      ctx.strokeStyle = active ? palette.accent : palette.border;
      ctx.lineWidth = (major ? 4 : 2) * s;
      const r1 = r * (major ? 0.86 : 0.9);
      const r2 = r * 0.97;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    // Sweep wedge
    const sweepA = -Math.PI / 2 + Math.PI * 2 * p;
    ctx.fillStyle = `${palette.accent}24`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r * 0.85, sweepA - 0.55, sweepA);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (tmpl.motion === 'seal-stamp') {
    const sp = easeOutBack(revealP);
    const slam = 1.45 - 0.45 * sp;
    ctx.save();
    ctx.scale(slam, slam);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3.5 * s;
    ctx.setLineDash([10 * s, 8 * s]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.87, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    // ring-draw
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 13 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    ctx.stroke();

    if (tmpl.variant === 'double-ring') {
      ctx.strokeStyle = palette.accent2;
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Live Interpolated Date Inside Circle
  const cur = interpolateDayOffset(start, target, easeOutQuart(revealP));
  const dayStr = String(cur.day).padStart(2, '0');
  const monthStr = MONTH_NAMES_FULL[cur.month - 1];
  const wdStr = WEEKDAYS_FULL[getWeekdayIndex(cur.year, cur.month, cur.day)];

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Month above
  ctx.fillStyle = palette.accent;
  ctx.font = `800 ${Math.round(34 * s)}px ${font}`;
  ctx.fillText(monthStr, 0, -r * 0.44, r * 1.4);

  // Huge Center Day Number
  ctx.fillStyle = palette.text;
  ctx.font = `900 ${Math.round(188 * s)}px "JetBrains Mono", ${font}`;
  ctx.fillText(dayStr, 0, 4 * s);

  // Year / Weekday below
  const bottomLine =
    config.showWeekday && config.showYear
      ? `${wdStr} · ${cur.year}`
      : config.showYear
      ? String(cur.year)
      : config.showWeekday
      ? wdStr
      : '';
  if (bottomLine) {
    ctx.fillStyle = palette.muted;
    ctx.font = `700 ${Math.round(25 * s)}px ${font}`;
    ctx.fillText(bottomLine, 0, r * 0.46, r * 1.45);
  }
  ctx.restore();
}

// ============================================================================
// FAMILY 3: FAST ROLLING / COUNTING DATE & STOP
// ============================================================================
function renderFastCounter(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  drawOuterTexts: (hy: number, sy: number, mw: number, hp: number, sp: number) => void,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const easeP = easeOutQuart(revealP);

  if (tmpl.motion === 'year-sprint') {
    const cur = interpolateDayOffset(start, target, easeP);
    const curYear = cur.year;
    const lockPop = revealP > 0.9 ? 1 + Math.sin(((revealP - 0.9) / 0.1) * Math.PI) * 0.05 : 1;

    drawOuterTexts(
      -210 * s,
      215 * s,
      (isShorts ? 920 : 1320) * s,
      (isShorts ? 44 : 52) * s,
      (isShorts ? 26 : 28) * s
    );

    ctx.save();
    ctx.scale(lockPop, lockPop);
    const yrPx = Math.round((isShorts ? 210 : 270) * s);
    ctx.fillStyle = palette.text;
    ctx.font = `900 ${yrPx}px "JetBrains Mono", ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(curYear), 0, -18 * s);
    registerLocalBox('date', -420 * s, -170 * s, 840 * s, 320 * s);

    // Accent bar + live Month & Day counting smoothly from start to target
    const subReveal = easeOutCubic(clamp(revealP / 0.25, 0, 1));
    ctx.globalAlpha = subReveal;
    const pillW = (isShorts ? 440 : 520) * s;
    const pillH = 66 * s;
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, -pillW / 2, 108 * s, pillW, pillH, 16 * s);
    ctx.fill();

    ctx.fillStyle = palette.headerText;
    ctx.font = `800 ${Math.round(30 * s)}px ${font}`;
    const fullStr = `${MONTH_NAMES_FULL[cur.month - 1]} ${String(cur.day).padStart(2, '0')}`;
    ctx.fillText(fullStr, 0, 108 * s + pillH / 2 + 1 * s);
    ctx.restore();
    return;
  }

  if (tmpl.motion === 'odometer-roll') {
    const cur = interpolateDayOffset(start, target, easeP);
    const boxW = (isShorts ? 880 : 1080) * s;
    const boxH = (isShorts ? 320 : 350) * s;
    const x = -boxW / 2;
    const y = -boxH / 2;

    drawOuterTexts(
      y - 84 * s,
      y + boxH + 74 * s,
      boxW * 1.1,
      (isShorts ? 46 : 52) * s,
      (isShorts ? 25 : 28) * s
    );

    // Outer metallic/dark chassis
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 42 * s;
    ctx.shadowOffsetY = 18 * s;
    ctx.fillStyle = palette.card;
    drawRoundedRect(ctx, x, y, boxW, boxH, tmpl.cornerRadius * s);
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.restore();

    registerLocalBox('date', x, y, boxW, boxH);

    // 3 Slot Windows: MONTH | DAY | YEAR
    const slots = [
      {
        label: 'MONTH',
        prev: MONTH_NAMES_SHORT[(cur.month + 10) % 12],
        curr: MONTH_NAMES_SHORT[cur.month - 1],
        next: MONTH_NAMES_SHORT[cur.month % 12],
        frac: (cur.floatStep * 0.25) % 1,
        wRatio: 0.34,
      },
      {
        label: 'DAY',
        prev: String(Math.max(1, cur.day - 1)).padStart(2, '0'),
        curr: String(cur.day).padStart(2, '0'),
        next: String(Math.min(31, cur.day + 1)).padStart(2, '0'),
        frac: cur.floatStep - Math.floor(cur.floatStep),
        wRatio: 0.28,
      },
      {
        label: 'YEAR',
        prev: String(cur.year - 1),
        curr: String(cur.year),
        next: String(cur.year + 1),
        frac: revealP < 0.99 ? ((1 - revealP) * 4) % 1 : 0,
        wRatio: 0.38,
      },
    ];

    const pad = 28 * s;
    const gap = 22 * s;
    const availW = boxW - pad * 2 - gap * 2;
    let cursorX = x + pad;
    const drumY = y + 66 * s;
    const drumH = boxH - 98 * s;

    slots.forEach((slot) => {
      const sw = availW * slot.wRatio;
      // Label above drum
      ctx.save();
      ctx.fillStyle = palette.muted;
      ctx.font = `700 ${Math.round(18 * s)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.label, cursorX + sw / 2, y + 36 * s);

      // Drum window
      ctx.fillStyle = palette.cardAlt;
      drawRoundedRect(ctx, cursorX, drumY, sw, drumH, 16 * s);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2 * s;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Clipped spinning drum numbers
      ctx.save();
      drawRoundedRect(ctx, cursorX, drumY, sw, drumH, 16 * s);
      ctx.clip();

      const offsetFrac = revealP >= 0.995 ? 0 : slot.frac * (1 - revealP);
      const midY = drumY + drumH / 2 + offsetFrac * drumH * 0.42;
      const numPx = Math.round((isShorts ? 72 : 94) * s);
      ctx.font = `900 ${numPx}px "JetBrains Mono", ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = palette.muted;
      ctx.globalAlpha = 0.25;
      ctx.fillText(slot.prev, cursorX + sw / 2, midY - drumH * 0.78);
      ctx.fillText(slot.next, cursorX + sw / 2, midY + drumH * 0.78);

      ctx.globalAlpha = 1;
      ctx.fillStyle = slot.label === 'DAY' ? palette.accent : palette.text;
      ctx.fillText(slot.curr, cursorX + sw / 2, midY);

      // Top & bottom recessed drum shadow
      const sh = ctx.createLinearGradient(0, drumY, 0, drumY + drumH);
      sh.addColorStop(0, 'rgba(2, 6, 23, 0.45)');
      sh.addColorStop(0.22, 'rgba(2, 6, 23, 0)');
      sh.addColorStop(0.78, 'rgba(2, 6, 23, 0)');
      sh.addColorStop(1, 'rgba(2, 6, 23, 0.45)');
      ctx.fillStyle = sh;
      ctx.fillRect(cursorX, drumY, sw, drumH);
      ctx.restore();
      ctx.restore();

      cursorX += sw + gap;
    });
    return;
  }

  if (tmpl.motion === 'page-flip-stack') {
    const cur = interpolateDayOffset(start, target, easeP);
    const cardW = (isShorts ? 540 : 520) * s;
    const cardH = (isShorts ? 620 : 560) * s;
    const x = -cardW / 2;
    const y = -cardH / 2 + 12 * s;
    const rad = tmpl.cornerRadius * s;

    drawOuterTexts(
      y - 78 * s,
      y + cardH + 64 * s,
      cardW * 1.8,
      (isShorts ? 48 : 54) * s,
      (isShorts ? 26 : 28) * s
    );

    // Stacked depth sheets underneath
    for (let layer = 3; layer >= 1; layer--) {
      ctx.save();
      ctx.fillStyle = palette.cardAlt;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2 * s;
      drawRoundedRect(ctx, x + layer * 4 * s, y + layer * 10 * s, cardW - layer * 8 * s, cardH, rad);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Active Current Card
    drawSingleDaySheet(ctx, x, y, cardW, cardH, rad, palette, font, cur, config.showYear, config.showWeekday, tmpl.showRings, s);
    registerLocalBox('date', x, y, cardW, cardH);

    // Rapid flipping overlay sheet while counting
    if (revealP < 0.96) {
      const flipCycle = (cur.floatStep % 1 + 1) % 1;
      const flyUp = easeOutCubic(flipCycle);
      ctx.save();
      ctx.globalAlpha = 1 - flyUp * 0.85;
      ctx.translate(0, y);
      ctx.scale(1 - flyUp * 0.08, Math.max(0.05, 1 - flyUp * 1.25));
      ctx.translate(0, -y);
      drawSingleDaySheet(
        ctx,
        x,
        y,
        cardW,
        cardH,
        rad,
        palette,
        font,
        { ...cur, day: Math.max(1, cur.day - 1) },
        config.showYear,
        false,
        false,
        s
      );
      ctx.restore();
    }
    return;
  }

  // Default: count-rush (Bold rapid counting date + lock shockwave)
  const cur = interpolateDayOffset(start, target, easeP);
  const cardW = (isShorts ? 880 : 1040) * s;
  const cardH = (isShorts ? 420 : 390) * s;
  const x = -cardW / 2;
  const y = -cardH / 2;

  drawOuterTexts(
    y - 84 * s,
    y + cardH + 74 * s,
    cardW * 1.05,
    (isShorts ? 48 : 54) * s,
    (isShorts ? 26 : 28) * s
  );

  // Expanding lock pulse ring when count arrives
  if (revealP > 0.86) {
    const pp = (revealP - 0.86) / 0.14;
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = (1 - pp) * 0.7;
    ctx.lineWidth = 6 * s;
    const grow = pp * 46 * s;
    drawRoundedRect(ctx, x - grow, y - grow, cardW + grow * 2, cardH + grow * 2, (tmpl.cornerRadius + 16) * s);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.5)' : 'rgba(15,23,42,0.16)';
  ctx.shadowBlur = 44 * s;
  ctx.shadowOffsetY = 18 * s;
  ctx.fillStyle = palette.card;
  drawRoundedRect(ctx, x, y, cardW, cardH, tmpl.cornerRadius * s);
  ctx.fill();
  ctx.strokeStyle = revealP > 0.92 ? palette.accent : palette.border;
  ctx.lineWidth = (revealP > 0.92 ? 4 : 2) * s;
  ctx.stroke();
  ctx.restore();

  registerLocalBox('date', x, y, cardW, cardH);

  // Progress bar along bottom of card
  ctx.save();
  ctx.fillStyle = palette.border;
  drawRoundedRect(ctx, x + 48 * s, y + cardH - 30 * s, cardW - 96 * s, 10 * s, 5 * s);
  ctx.fill();
  ctx.fillStyle = palette.accent;
  drawRoundedRect(ctx, x + 48 * s, y + cardH - 30 * s, (cardW - 96 * s) * easeP, 10 * s, 5 * s);
  ctx.fill();
  ctx.restore();

  // Giant Formatted Date
  const dateStr = formatCalendarDate(cur.year, cur.month, cur.day, config.dateFormat, config.showYear);
  ctx.save();
  ctx.fillStyle = palette.text;
  ctx.font = `900 ${Math.round((isShorts ? 104 : 134) * s)}px "JetBrains Mono", ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dateStr, 0, y + cardH * 0.44, cardW - 80 * s);

  if (config.showWeekday) {
    ctx.fillStyle = palette.accent;
    ctx.font = `700 ${Math.round(28 * s)}px ${font}`;
    ctx.fillText(WEEKDAYS_FULL[getWeekdayIndex(cur.year, cur.month, cur.day)], 0, y + cardH * 0.74);
  }
  ctx.restore();
}

function drawSingleDaySheet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rad: number,
  palette: CalendarTemplateSpec['palette'],
  font: string,
  cur: { year: number; month: number; day: number },
  showYear: boolean,
  showWeekday: boolean,
  showRings: boolean | undefined,
  s: number
) {
  ctx.save();
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.52)' : 'rgba(15,23,42,0.20)';
  ctx.shadowBlur = 42 * s;
  ctx.shadowOffsetY = 18 * s;
  ctx.fillStyle = palette.card;
  drawRoundedRect(ctx, x, y, w, h, rad);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2 * s;
  drawRoundedRect(ctx, x, y, w, h, rad);
  ctx.stroke();

  // Colored top month strip
  const headH = h * 0.27;
  ctx.fillStyle = palette.headerBg;
  drawTopRoundedRect(ctx, x, y, w, headH, rad);
  ctx.fill();

  ctx.fillStyle = palette.headerText;
  ctx.font = `800 ${Math.round(44 * s)}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(MONTH_NAMES_FULL[cur.month - 1], x + w / 2, y + headH * 0.56, w - 48 * s);

  if (showRings) {
    drawSpiralRings(ctx, x + 52 * s, y, w - 104 * s, 4, palette.accent, s);
  }

  // Huge bold Day numeral
  ctx.fillStyle = palette.text;
  ctx.font = `900 ${Math.round(h * 0.42)}px "JetBrains Mono", ${font}`;
  ctx.fillText(String(cur.day).padStart(2, '0'), x + w / 2, y + headH + (h - headH) * 0.44);

  // Footer weekday & year
  const foot =
    showWeekday && showYear
      ? `${WEEKDAYS_FULL[getWeekdayIndex(cur.year, cur.month, cur.day)]}  ·  ${cur.year}`
      : showYear
      ? String(cur.year)
      : showWeekday
      ? WEEKDAYS_FULL[getWeekdayIndex(cur.year, cur.month, cur.day)]
      : '';
  if (foot) {
    ctx.fillStyle = palette.muted;
    ctx.font = `700 ${Math.round(25 * s)}px ${font}`;
    ctx.fillText(foot, x + w / 2, y + h - 46 * s, w - 48 * s);
  }
  ctx.restore();
}

// ============================================================================
// FAMILY 4: SPLIT-FLAP MECHANICAL BOARD
// ============================================================================
function renderSplitFlapBoard(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  drawOuterTexts: (hy: number, sy: number, mw: number, hp: number, sp: number) => void,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const easeP = easeOutQuart(revealP);
  const cur = interpolateDayOffset(start, target, easeP);

  const tiles = config.showYear
    ? [
        { label: 'MONTH', text: MONTH_NAMES_SHORT[cur.month - 1], accent: false },
        { label: 'DAY', text: String(cur.day).padStart(2, '0'), accent: true },
        { label: 'YEAR', text: String(cur.year), accent: false },
      ]
    : [
        { label: 'MONTH', text: MONTH_NAMES_SHORT[cur.month - 1], accent: false },
        { label: 'DAY', text: String(cur.day).padStart(2, '0'), accent: true },
      ];

  const tileW = (isShorts ? (tiles.length === 3 ? 286 : 380) : 340) * s;
  const tileH = (isShorts ? 320 : 370) * s;
  const gap = (isShorts ? 22 : 34) * s;
  const totalW = tileW * tiles.length + gap * (tiles.length - 1);
  const startX = -totalW / 2;
  const y = -tileH / 2;
  const rad = tmpl.cornerRadius * s;

  drawOuterTexts(
    y - 94 * s,
    y + tileH + 86 * s,
    totalW * 1.15,
    (isShorts ? 46 : 54) * s,
    (isShorts ? 26 : 28) * s
  );

  registerLocalBox('date', startX, y, totalW, tileH);

  // Flap flip oscillation during reveal
  const flipPhase = revealP < 0.96 ? Math.abs(Math.cos(revealP * Math.PI * 10)) : 1;

  tiles.forEach((tile, idx) => {
    const tx = startX + idx * (tileW + gap);
    const tileBg = tile.accent ? palette.accent : palette.card;
    const tileTxt = tile.accent ? palette.headerText : palette.text;

    ctx.save();
    // Base housing shadow
    ctx.shadowColor = 'rgba(2, 6, 23, 0.45)';
    ctx.shadowBlur = 32 * s;
    ctx.shadowOffsetY = 14 * s;
    ctx.fillStyle = tileBg;
    drawRoundedRect(ctx, tx, y, tileW, tileH, rad);
    ctx.fill();
    ctx.restore();

    // Subtle top/bottom split shading
    ctx.save();
    drawRoundedRect(ctx, tx, y, tileW, tileH, rad);
    ctx.clip();

    // Top half lighter tint
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(tx, y, tileW, tileH / 2);

    // Bottom half subtle shade
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(tx, y + tileH / 2, tileW, tileH / 2);

    // Giant Text
    const numPx = Math.round((tile.text.length >= 4 ? (isShorts ? 92 : 114) : isShorts ? 120 : 148) * s);
    ctx.fillStyle = tileTxt;
    ctx.font = `900 ${numPx}px "JetBrains Mono", ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.text, tx + tileW / 2, y + tileH / 2 + 4 * s, tileW - 24 * s);

    // Dynamic folding flap sheen during flip
    if (revealP < 0.96 && idx <= 1) {
      ctx.fillStyle = `rgba(0,0,0,${(1 - flipPhase) * 0.35})`;
      ctx.fillRect(tx, y + tileH / 2, tileW, (tileH / 2) * (1 - flipPhase));
    }

    // Center horizontal split hinge line
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(tx, y + tileH / 2 - 2.5 * s, tileW, 5 * s);

    // Side mechanical hinge pins
    ctx.fillStyle = '#94A3B8';
    drawRoundedRect(ctx, tx + 6 * s, y + tileH / 2 - 14 * s, 8 * s, 28 * s, 3 * s);
    ctx.fill();
    drawRoundedRect(ctx, tx + tileW - 14 * s, y + tileH / 2 - 14 * s, 8 * s, 28 * s, 3 * s);
    ctx.fill();
    ctx.restore();

    // Outer border
    ctx.save();
    ctx.strokeStyle = tile.accent ? palette.accent : palette.border;
    ctx.lineWidth = 2.5 * s;
    drawRoundedRect(ctx, tx, y, tileW, tileH, rad);
    ctx.stroke();

    // Small label underneath tile
    ctx.fillStyle = palette.muted;
    ctx.font = `700 ${Math.round(19 * s)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(tile.label, tx + tileW / 2, y + tileH + 16 * s);
    ctx.restore();
  });
}

// ============================================================================
// FAMILY 5: SINGLE DESK TEAR-OFF SHEET
// ============================================================================
function renderDeskTearOffSheet(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  drawOuterTexts: (hy: number, sy: number, mw: number, hp: number, sp: number) => void,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const easeP = easeOutQuart(revealP);
  const cur = interpolateDayOffset(start, target, easeP);

  const cardW = (isShorts ? 620 : 540) * s;
  const cardH = (isShorts ? 720 : 600) * s;
  const x = -cardW / 2;
  const y = -cardH / 2 + 12 * s;
  const rad = tmpl.cornerRadius * s;

  drawOuterTexts(
    y - 78 * s,
    y + cardH + 66 * s,
    cardW * 1.75,
    (isShorts ? 48 : 54) * s,
    (isShorts ? 26 : 28) * s
  );

  // Underlying desk calendar thickness
  for (let i = 3; i >= 1; i--) {
    ctx.save();
    ctx.fillStyle = palette.cardAlt;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2 * s;
    drawRoundedRect(ctx, x + i * 3 * s, y + i * 9 * s, cardW - i * 6 * s, cardH, rad);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Main revealed sheet
  drawSingleDaySheet(
    ctx,
    x,
    y,
    cardW,
    cardH,
    rad,
    palette,
    font,
    cur,
    config.showYear,
    config.showWeekday,
    tmpl.showRings,
    s
  );
  registerLocalBox('date', x, y, cardW, cardH);

  // Animated tearing & fluttering previous sheet flying down-right
  if (tmpl.motion === 'tear-off' && revealP > 0.02 && revealP < 0.94) {
    const tearCycle = (cur.floatStep % 1 + 1) % 1;
    const drop = easeOutCubic(tearCycle);
    const prevDate = { ...cur, day: Math.max(1, cur.day - 1) };
    ctx.save();
    ctx.globalAlpha = clamp(1 - drop * 1.08, 0, 1);
    ctx.translate(drop * 260 * s, drop * 390 * s);
    ctx.rotate(drop * 0.42);
    drawSingleDaySheet(ctx, x, y, cardW, cardH, rad, palette, font, prevDate, config.showYear, false, false, s);
    ctx.restore();
  }
}

// ============================================================================
// FAMILY 6: HORIZONTAL TIMELINE STRIP & DATE RIBBON
// ============================================================================
function renderTimelineStrip(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  drawOuterTexts: (hy: number, sy: number, mw: number, hp: number, sp: number) => void,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const easeP = easeOutQuart(revealP);
  const dStart = Date.UTC(start.year, start.month - 1, start.day);
  const dTarget = Date.UTC(target.year, target.month - 1, target.day);
  const diffDays = Math.round((dTarget - dStart) / 86_400_000) || 10;
  const floatOffset = diffDays * easeP; // slides from 0 to diffDays

  const stripW = (isShorts ? 960 : 1560) * s;
  const stripH = (isShorts ? 320 : 300) * s;
  const y = -stripH / 2;

  drawOuterTexts(
    y - 102 * s,
    y + stripH + 92 * s,
    stripW * 0.92,
    (isShorts ? 48 : 56) * s,
    (isShorts ? 26 : 28) * s
  );

  // Ribbon track backdrop
  ctx.save();
  ctx.fillStyle = palette.card;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2 * s;
  drawRoundedRect(ctx, -stripW / 2, y, stripW, stripH, Math.min(36 * s, tmpl.cornerRadius * s));
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  registerLocalBox('date', -stripW / 2, y, stripW, stripH);

  // Clipped sliding day cells
  const stepW = (isShorts ? 180 : 210) * s;
  ctx.save();
  drawRoundedRect(ctx, -stripW / 2, y, stripW, stripH, Math.min(36 * s, tmpl.cornerRadius * s));
  ctx.clip();

  // Horizontal ruler line
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(-stripW / 2, y + stripH * 0.78);
  ctx.lineTo(stripW / 2, y + stripH * 0.78);
  ctx.stroke();

  const centerDayIdx = Math.round(floatOffset);
  for (let delta = -6; delta <= 6; delta++) {
    const dayIdx = centerDayIdx + delta;
    const dx = (dayIdx - floatOffset) * stepW;
    if (Math.abs(dx) > stripW * 0.62) continue;

    const dt = new Date(dStart + dayIdx * 86_400_000);
    const dNum = dt.getUTCDate();
    const mNum = dt.getUTCMonth();
    const wNum = dt.getUTCDay();
    const distNorm = clamp(Math.abs(dx) / (stepW * 2.2), 0, 1);
    const alpha = 1 - distNorm * 0.78;
    const scaleItem = 1.18 - distNorm * 0.36;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(dx, 0);
    ctx.scale(scaleItem, scaleItem);

    // Tick mark
    ctx.strokeStyle = Math.abs(dx) < stepW * 0.45 ? palette.accent : palette.muted;
    ctx.lineWidth = (Math.abs(dx) < stepW * 0.45 ? 4 : 2) * s;
    ctx.beginPath();
    ctx.moveTo(0, y + stripH * 0.72);
    ctx.lineTo(0, y + stripH * 0.84);
    ctx.stroke();

    // Month short above
    ctx.fillStyle = Math.abs(dx) < stepW * 0.45 ? palette.accent : palette.muted;
    ctx.font = `700 ${Math.round(20 * s)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(MONTH_NAMES_SHORT[mNum], 0, -56 * s);

    // Day number
    ctx.fillStyle = Math.abs(dx) < stepW * 0.45 ? palette.text : palette.muted;
    ctx.font = `900 ${Math.round(84 * s)}px "JetBrains Mono", ${font}`;
    ctx.fillText(String(dNum).padStart(2, '0'), 0, 8 * s);

    // Weekday below
    if (config.showWeekday) {
      ctx.fillStyle = palette.muted;
      ctx.font = `600 ${Math.round(17 * s)}px ${font}`;
      ctx.fillText(WEEKDAYS_SHORT[wNum], 0, 62 * s);
    }
    ctx.restore();
  }
  ctx.restore();

  // Center Focus Reticle / Magnifying Circle
  const retR = (isShorts ? 132 : 142) * s;
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 6 * s;
  if (tmpl.variant === 'double-ring' || tmpl.variant === 'rounded-pill') {
    ctx.beginPath();
    ctx.arc(0, 0, retR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5 * s;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(0, 0, retR + 14 * s, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    drawRoundedRect(ctx, -stepW * 0.56, y - 16 * s, stepW * 1.12, stripH + 32 * s, 24 * s);
    ctx.stroke();
  }
  // Top pointer triangle
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.moveTo(0, y - 12 * s);
  ctx.lineTo(-16 * s, y - 34 * s);
  ctx.lineTo(16 * s, y - 34 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Year badge pinned cleanly beneath reticle
  if (config.showYear) {
    const curDate = new Date(dStart + Math.round(floatOffset) * 86_400_000);
    ctx.save();
    ctx.fillStyle = palette.accent;
    drawRoundedRect(ctx, -74 * s, y + stripH + 14 * s, 148 * s, 40 * s, 20 * s);
    ctx.fill();
    ctx.fillStyle = palette.headerText;
    ctx.font = `800 ${Math.round(22 * s)}px "JetBrains Mono", ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(curDate.getUTCFullYear()), 0, y + stripH + 35 * s);
    ctx.restore();
  }
}

// ============================================================================
// FAMILY 7: EDITORIAL & DOCUMENTARY TITLE SLATES
// ============================================================================
function renderEditorialSlate(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const easeP = easeOutQuart(revealP);
  const boxW = (isShorts ? 900 : 1320) * s;
  const boxH = (isShorts ? 540 : 450) * s;
  const x = -boxW / 2;
  const y = -boxH / 2;

  // Editorial Frame / Slate Surface
  ctx.save();
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.14)';
  ctx.shadowBlur = 40 * s;
  ctx.shadowOffsetY = 16 * s;
  ctx.fillStyle = palette.card;
  drawRoundedRect(ctx, x, y, boxW, boxH, tmpl.cornerRadius * s);
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
  ctx.restore();

  // Animated top accent rule wipe
  ctx.save();
  ctx.fillStyle = palette.accent;
  ctx.fillRect(x + 48 * s, y + 44 * s, (boxW - 96 * s) * easeP, 6 * s);
  ctx.restore();

  // Compute displayed date string (interpolates live from Starting Date -> Target Date)
  const cur = interpolateDayOffset(start, target, easeP);
  let dateDisplay: string;
  if (tmpl.motion === 'typewriter-slate') {
    const full = formatCalendarDate(
      cur.year,
      cur.month,
      cur.day,
      config.dateFormat,
      config.showYear
    );
    const chars = Math.max(1, Math.round(full.length * clamp(revealP * 1.45, 0, 1)));
    const showCursor = revealP < 0.95 && Math.floor(revealP * 18) % 2 === 0;
    dateDisplay = full.slice(0, chars) + (showCursor ? '_' : '');
  } else {
    dateDisplay = formatCalendarDate(
      cur.year,
      cur.month,
      cur.day,
      config.dateFormat,
      config.showYear
    );
  }

  // Headline kicker above date
  if (config.showHeadline && config.headline.trim()) {
    ctx.save();
    ctx.fillStyle = palette.accent;
    ctx.font = `800 ${Math.round((isShorts ? 32 : 34) * s)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.headline, 0, y + 104 * s, boxW - 100 * s);
    registerLocalBox('headline', -boxW * 0.4, y + 76 * s, boxW * 0.8, 56 * s);
    ctx.restore();
  }

  // Hero Date Typography
  const datePx = Math.round((isShorts ? 92 : 128) * s);
  ctx.save();
  ctx.fillStyle = palette.text;
  ctx.font = `900 ${datePx}px "JetBrains Mono", ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dateDisplay, 0, y + boxH * 0.52, boxW - 96 * s);
  registerLocalBox('date', x + 40 * s, y + boxH * 0.52 - datePx * 0.6, boxW - 80 * s, datePx * 1.2);
  ctx.restore();

  // Bottom rule + Weekday + Subtitle
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x + 48 * s, y + boxH - 112 * s);
  ctx.lineTo(x + boxW - 48 * s, y + boxH - 112 * s);
  ctx.stroke();

  const subParts: string[] = [];
  if (config.showWeekday) {
    subParts.push(WEEKDAYS_FULL[getWeekdayIndex(cur.year, cur.month, cur.day)]);
  }
  if (config.showSubtitle && config.subtitle.trim()) {
    subParts.push(config.subtitle);
  }
  if (subParts.length > 0) {
    ctx.fillStyle = palette.muted;
    ctx.font = `600 ${Math.round((isShorts ? 26 : 28) * s)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subParts.join('  ·  '), 0, y + boxH - 60 * s, boxW - 96 * s);
    registerLocalBox('subtitle', -boxW * 0.42, y + boxH - 86 * s, boxW * 0.84, 52 * s);
  }
  ctx.restore();
}

// ============================================================================
// FAMILY 8: EVENT, LAUNCH & MILESTONE CARDS
// ============================================================================
function renderMilestoneCard(
  ctx: CanvasRenderingContext2D,
  tmpl: CalendarTemplateSpec,
  palette: CalendarTemplateSpec['palette'],
  config: CalendarConfig,
  font: string,
  target: { year: number; month: number; day: number },
  start: { year: number; month: number; day: number },
  revealP: number,
  s: number,
  isShorts: boolean,
  registerLocalBox: (t: CalendarCanvasTarget, x: number, y: number, w: number, h: number) => void
) {
  const easeP = easeOutQuart(revealP);
  const cur = interpolateDayOffset(start, target, easeP);

  const cardW = (isShorts ? 900 : 1260) * s;
  const cardH = (isShorts ? 820 : 480) * s;
  const x = -cardW / 2;
  const y = -cardH / 2;
  const rad = tmpl.cornerRadius * s;

  ctx.save();
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.52)' : 'rgba(15,23,42,0.16)';
  ctx.shadowBlur = 46 * s;
  ctx.shadowOffsetY = 20 * s;
  ctx.fillStyle = palette.card;
  drawRoundedRect(ctx, x, y, cardW, cardH, rad);
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
  ctx.restore();

  // Mini Calendar Icon Block (Left on 16:9, Top on 9:16)
  const badgeW = (isShorts ? 320 : 320) * s;
  const badgeH = (isShorts ? 330 : 340) * s;
  const bx = isShorts ? -badgeW / 2 : x + 64 * s;
  const by = isShorts ? y + 66 * s : y + (cardH - badgeH) / 2;

  drawSingleDaySheet(
    ctx,
    bx,
    by,
    badgeW,
    badgeH,
    24 * s,
    palette,
    font,
    cur,
    config.showYear,
    false,
    tmpl.showRings,
    s
  );
  registerLocalBox('date', bx, by, badgeW, badgeH);

  // Text Column (Right on 16:9, Bottom on 9:16)
  const tx = isShorts ? 0 : bx + badgeW + 64 * s;
  const align: CanvasTextAlign = isShorts ? 'center' : 'left';
  const maxTextW = isShorts ? cardW - 96 * s : cardW - (bx - x + badgeW + 120 * s);
  const topY = isShorts ? by + badgeH + 68 * s : y + 110 * s;

  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  // Weekday + Formatted Date accent line
  const dateLine = `${
    config.showWeekday ? `${WEEKDAYS_FULL[getWeekdayIndex(cur.year, cur.month, cur.day)]} · ` : ''
  }${formatCalendarDate(cur.year, cur.month, cur.day, config.dateFormat, config.showYear)}`;
  ctx.fillStyle = palette.accent;
  ctx.font = `800 ${Math.round(28 * s)}px "JetBrains Mono", ${font}`;
  ctx.fillText(dateLine, tx, topY, maxTextW);

  // Big Headline
  if (config.showHeadline && config.headline.trim()) {
    const hPx = Math.round((isShorts ? 62 : 70) * s);
    ctx.fillStyle = palette.text;
    ctx.font = `900 ${hPx}px ${font}`;
    ctx.fillText(config.headline, tx, topY + 84 * s, maxTextW);
    registerLocalBox(
      'headline',
      isShorts ? -maxTextW / 2 : tx,
      topY + 84 * s - hPx * 0.6,
      maxTextW,
      hPx * 1.2
    );
  }

  // Subtitle
  if (config.showSubtitle && config.subtitle.trim()) {
    const sPx = Math.round((isShorts ? 30 : 32) * s);
    ctx.fillStyle = palette.muted;
    ctx.font = `600 ${sPx}px ${font}`;
    ctx.fillText(config.subtitle, tx, topY + 162 * s, maxTextW);
    registerLocalBox(
      'subtitle',
      isShorts ? -maxTextW / 2 : tx,
      topY + 162 * s - sPx * 0.65,
      maxTextW,
      sPx * 1.3
    );
  }

  // Animated timeline progress bar
  const barW = isShorts ? maxTextW * 0.72 : maxTextW * 0.85;
  const barX = isShorts ? -barW / 2 : tx;
  const barY = topY + 224 * s;
  ctx.fillStyle = palette.border;
  drawRoundedRect(ctx, barX, barY, barW, 12 * s, 6 * s);
  ctx.fill();
  ctx.fillStyle = palette.accent;
  drawRoundedRect(ctx, barX, barY, barW * easeP, 12 * s, 6 * s);
  ctx.fill();

  ctx.restore();
}

// ============================================================================
// EXPORTS (PNG & 1080p VIDEO WITH TRANSPARENT ALPHA SUPPORT)
// ============================================================================
export interface CalendarVideoExportResult {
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

export async function exportCalendarPng(
  config: CalendarConfig,
  time: number,
  opts: CalendarRenderOptions = {}
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getCalendarCanvasSize(config.aspect);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Could not initialize PNG canvas');

  renderCalendarFrame(ctx, width, height, config, time, { ...opts, isRecording: true });

  return new Promise((resolve, reject) => {
    c.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG'));
        return;
      }
      resolve({
        blob,
        filename: `yt-calendar-${config.targetYear}-${String(config.targetMonth).padStart(
          2,
          '0'
        )}-${String(config.targetDay).padStart(2, '0')}.png`,
      });
    }, 'image/png');
  });
}

export async function recordCalendarVideo(
  config: CalendarConfig,
  opts: CalendarRenderOptions = {},
  onProgress?: (pct: number, currentSec: number) => void
): Promise<CalendarVideoExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getCalendarCanvasSize(config.aspect);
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
  renderCalendarFrame(ctx, width, height, config, 0, { ...opts, isRecording: true });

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

  return new Promise<CalendarVideoExportResult>((resolve, reject) => {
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
        filename: `yt-calendar-${config.targetYear}-${String(config.targetMonth).padStart(
          2,
          '0'
        )}-${String(config.targetDay).padStart(2, '0')}-${config.aspect.replace(':', 'x')}.${ext}`,
        mimeType,
      });
    };

    recorder.start(250);
    const startMs = performance.now();

    const step = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const clampedSec = Math.min(durationSec, elapsedSec);

      renderCalendarFrame(ctx, width, height, config, clampedSec, { ...opts, isRecording: true });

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
