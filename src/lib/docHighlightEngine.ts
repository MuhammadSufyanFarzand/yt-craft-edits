import {
  computeDocTimeline,
  DocAspect,
  DocHighlightConfig,
  DocHighlightMark,
  DocSampleId,
} from '../types/docHighlight';
import { exportSmoothCanvasVideo } from './smoothVideoExporter';

export interface DocRenderOptions {
  image?: HTMLImageElement | null;
  /** When true, renders full document without camera zoom + shows sequence numbers & guides */
  editMode?: boolean;
  selectedMarkId?: string | null;
  /** Active drag-to-draw rubber-band box in normalized document coordinates */
  draftMark?: { x: number; y: number; w: number; h: number } | null;
  isRecording?: boolean;
}

export interface DocImageRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export function getDocCanvasSize(aspect: DocAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// ============================================================================
// HIGH-RESOLUTION BUILT-IN SAMPLE NEWSPAPER & DOCUMENT RENDERERS
// ============================================================================

const sampleCache = new Map<DocSampleId, HTMLCanvasElement>();

export function getSampleDocumentCanvas(sampleId: DocSampleId): HTMLCanvasElement {
  const existing = sampleCache.get(sampleId);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d')!;

  if (sampleId === 'financial-report') {
    drawFinancialReportSample(ctx, canvas.width, canvas.height);
  } else {
    drawVintageGazetteSample(ctx, canvas.width, canvas.height);
  }

  sampleCache.set(sampleId, canvas);
  return canvas;
}

function drawPaperGrain(ctx: CanvasRenderingContext2D, w: number, h: number, tint: string) {
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, w, h);

  // Subtle organic newsprint speckles (deterministic)
  ctx.fillStyle = 'rgba(72, 54, 34, 0.045)';
  for (let i = 0; i < 480; i++) {
    const px = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const py = ((Math.sin(i * 78.233) * 19341.2341) % 1 + 1) % 1;
    const s = 1 + (i % 3);
    ctx.fillRect(px * w, py * h, s, s);
  }

  // Subtle paper fold shading along center
  const fold = ctx.createLinearGradient(w * 0.47, 0, w * 0.53, 0);
  fold.addColorStop(0, 'rgba(0,0,0,0)');
  fold.addColorStop(0.5, 'rgba(60, 44, 24, 0.055)');
  fold.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fold;
  ctx.fillRect(w * 0.47, 0, w * 0.06, h);
}

function drawVintageGazetteSample(ctx: CanvasRenderingContext2D, w: number, h: number) {
  drawPaperGrain(ctx, w, h, '#F5EFE2');

  // Outer editorial border
  ctx.strokeStyle = '#29231D';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 36, w - 84, h - 72);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(50, 44, w - 100, h - 88);

  // Top newspaper masthead
  ctx.fillStyle = '#1C1917';
  ctx.font = '900 66px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('THE GLOBAL CHRONICLE', w * 0.5, 62);

  // Edition line
  ctx.strokeStyle = '#29231D';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(86, 144);
  ctx.lineTo(w - 86, 144);
  ctx.moveTo(86, 178);
  ctx.lineTo(w - 86, 178);
  ctx.stroke();

  ctx.font = '600 17px Georgia, serif';
  ctx.fillStyle = '#44403C';
  ctx.textAlign = 'left';
  ctx.fillText('VOL. CXIV · NO. 42', 94, 152);
  ctx.textAlign = 'center';
  ctx.fillText('SPECIAL INVESTIGATIVE EDITION · MONDAY MORNING', w * 0.5, 152);
  ctx.textAlign = 'right';
  ctx.fillText('PRICE: TWO DOLLARS', w - 94, 152);

  // Main Headline
  ctx.fillStyle = '#111111';
  ctx.font = '800 50px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOW ONE TINY DISCOVERY CHANGED THE ENTIRE INDUSTRY', w * 0.5, 200);

  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#57534E';
  ctx.fillText(
    'Internal archives reveal the three overlooked lines that reshaped global markets overnight.',
    w * 0.5,
    264
  );

  // Column divider
  ctx.strokeStyle = 'rgba(41, 35, 29, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.51, 322);
  ctx.lineTo(w * 0.51, h - 80);
  ctx.stroke();

  // Left column paragraphs (Lines 1..10 cleanly spaced for crisp highlighting!)
  const leftLines = [
    '1. Researchers confirmed a 340% efficiency leap in early field tests.',
    '2. Initial press briefings downplayed the breakthrough for months.',
    '3. Independent engineers audited the lab notebooks across four cities.',
    '4. Their measurements matched the original prototype down to 0.02%.',
    '5. Manufacturing costs dropped sharply once legacy parts were removed.',
    '6. Regional factories retooled assembly lines within six short weeks.',
    '7. Over 1.8 million units shipped before competitors noticed the shift.',
    '8. Supply chain analysts scrambled to revise five-year growth charts.',
    '9. Public records later revealed an unpublished patent filed in March.',
    '10. Historians now mark that single week as the modern turning point.',
    '11. Regulatory boards issued updated standards the following autumn.',
    '12. Universities added the case study to core engineering curricula.',
  ];

  const rightLines = [
    '1. Market observers initially called the ambitious projection impossible.',
    '2. Early adopters reported dramatic gains within forty-eight hours.',
    '3. Trade journals dedicated entire front pages to the sudden rollout.',
    '4. Venture funding tripled across neighboring hardware startups.',
    '5. Older production models were quietly phased out by quarter four.',
    '6. Export volume surged across Europe, South Asia, and North America.',
    '7. Consumer satisfaction scores climbed to an unprecedented 96.4%.',
    '8. Key rivals formed an emergency consortium to match the new pace.',
    '9. Archived memos show leadership hesitated until the final night.',
    '10. By year end, global adoption crossed 42 million active households.',
    '11. Economists credited the shift with sparking a decade-long boom.',
    '12. Today, the original blueprint sits preserved in the National Archive.',
  ];

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1C1917';
  ctx.font = '500 22px Georgia, "Times New Roman", serif';

  const startY = 342;
  const rowGap = 58;
  leftLines.forEach((line, i) => {
    ctx.fillText(line, 118, startY + i * rowGap);
  });

  // Right column pull-quote header + lines
  ctx.fillStyle = '#29231D';
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText('ARCHIVED FIELD NOTES & MARKET IMPACT', 862, 336);
  ctx.fillRect(862, 368, 616, 2);

  ctx.font = '500 22px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#1C1917';
  rightLines.forEach((line, i) => {
    ctx.fillText(line, 862, 394 + i * 54);
  });
}

function drawFinancialReportSample(ctx: CanvasRenderingContext2D, w: number, h: number) {
  drawPaperGrain(ctx, w, h, '#FAFAF9');

  // Clean modern executive brief layout
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, 128);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ANNUAL STRATEGY & PERFORMANCE MEMORANDUM', 120, 56);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DOCUMENT REF #409-B  ·  QUARTERLY EXECUTIVE BRIEFING', 120, 96);

  const lines = [
    '01. Net annual revenue expanded by +184% across all core digital channels.',
    '02. Operating overhead declined 27% after automating fulfillment hubs.',
    '03. Average customer retention climbed from 61% to 91.4% in twelve months.',
    '04. New enterprise accounts accounted for 68% of total Q4 bookings.',
    '05. International demand outpaced domestic volume for the first time.',
    '06. Verified cash reserves reached $48.6 Million with zero long-term debt.',
    '07. Infrastructure latency fell below 19ms across 14 global edge regions.',
    '08. Product engineering delivered 42 consecutive on-schedule releases.',
    '09. Independent security audits passed with a flawless 100% rating.',
    '10. Projected 2027 expansion targets 3.2x capacity across three continents.',
    '11. Board approval finalized for the next-generation research lab.',
  ];

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0F172A';
  ctx.font = '500 27px "Plus Jakarta Sans", sans-serif';
  lines.forEach((line, idx) => {
    const y = 256 + idx * 66;
    ctx.fillStyle = idx % 2 === 0 ? '#0F172A' : '#1E293B';
    ctx.fillText(line, 148, y);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(148, y + 44, w - 296, 1);
  });
}

// ============================================================================
// DOCUMENT LAYOUT RECT CALCULATION (Maps normalized 0..1 <-> canvas pixels)
// ============================================================================

export function computeDocBaseRect(
  canvasW: number,
  canvasH: number,
  sourceW: number,
  sourceH: number
): DocImageRect {
  const padX = canvasW * 0.055;
  const padY = canvasH * 0.055;
  const availW = canvasW - padX * 2;
  const availH = canvasH - padY * 2;
  const scale = Math.min(availW / Math.max(1, sourceW), availH / Math.max(1, sourceH));
  const dw = sourceW * scale;
  const dh = sourceH * scale;
  return {
    dx: (canvasW - dw) * 0.5,
    dy: (canvasH - dh) * 0.5,
    dw,
    dh,
  };
}

// ============================================================================
// SEQUENTIAL SMOOTH CAMERA EVALUATOR (Line 1 -> Smooth Glide -> Line 10!)
// ============================================================================

export interface DocCameraState {
  /** Normalized document focus center (0..1) */
  focusX: number;
  focusY: number;
  /** Camera zoom factor (1.0 = full document framed cleanly) */
  zoom: number;
  /** Subtle documentary tilt in radians */
  tiltRad: number;
  /** Active highlight index (-1 during intro/outro) */
  activeIndex: number;
  /** Progress (0..1) of each mark's sweep animation */
  markProgress: number[];
  /** Spotlight dim factor (0..1) */
  spotlightStrength: number;
}

function computeTargetZoomForMark(
  mark: DocHighlightMark,
  config: DocHighlightConfig,
  canvasW: number,
  canvasH: number,
  docRect: DocImageRect
): number {
  if (mark.customZoom !== null && mark.customZoom > 0) {
    return clamp(mark.customZoom, 1.1, 6.0);
  }
  const markPxW = Math.max(32, mark.w * docRect.dw);
  const markPxH = Math.max(18, mark.h * docRect.dh);
  // Aim for the highlighted phrase to fill ~68% of viewport width (or ~46% height for tall boxes)
  const desiredWZoom = (canvasW * 0.68) / markPxW;
  const desiredHZoom = (canvasH * 0.48) / markPxH;
  const autoZoom = clamp(Math.min(desiredWZoom, desiredHZoom), 1.45, 4.2);
  return clamp(autoZoom * config.zoomIntensity, 1.15, 5.5);
}

export function evaluateDocCamera(
  config: DocHighlightConfig,
  timeSec: number,
  canvasW: number,
  canvasH: number,
  docRect: DocImageRect
): DocCameraState {
  const plan = computeDocTimeline(config);
  const marks = config.marks;
  const markProgress = new Array<number>(marks.length).fill(0);

  if (marks.length === 0) {
    return {
      focusX: 0.5,
      focusY: 0.5,
      zoom: 1.0,
      tiltRad: 0,
      activeIndex: -1,
      markProgress,
      spotlightStrength: 0,
    };
  }

  // Compute target pose for every mark in sequence
  const poses = marks.map((m, i) => ({
    fx: m.x + m.w * 0.5,
    fy: m.y + m.h * 0.5,
    zoom: computeTargetZoomForMark(m, config, canvasW, canvasH, docRect),
    tiltDeg: config.subtleTilt ? (i % 2 === 0 ? -1.4 : 1.4) : 0,
  }));

  // 1. Opening full-page establishing shot
  if (timeSec < plan.introEnd) {
    const p = plan.introEnd > 0 ? clamp(timeSec / plan.introEnd, 0, 1) : 1;
    return {
      focusX: 0.5,
      focusY: 0.5,
      zoom: 1.0 + p * 0.03,
      tiltRad: 0,
      activeIndex: -1,
      markProgress,
      spotlightStrength: 0,
    };
  }

  // 2. Walk through sequential highlight segments (#1 -> #2 -> #3 ...)
  for (let i = 0; i < plan.segments.length; i++) {
    const seg = plan.segments[i];
    const target = poses[i];
    const prev = i === 0 ? { fx: 0.5, fy: 0.5, zoom: 1.03, tiltDeg: 0 } : poses[i - 1];

    // Fill previous marks if keepPreviousMarks is enabled
    if (timeSec >= seg.glideStart) {
      for (let prevIdx = 0; prevIdx < i; prevIdx++) {
        markProgress[prevIdx] = config.keepPreviousMarks ? 1 : 0;
      }
    }

    // Phase A: Smooth camera glide from previous mark -> current mark
    if (timeSec >= seg.glideStart && timeSec < seg.arriveTime) {
      const rawP = clamp((timeSec - seg.glideStart) / Math.max(0.05, seg.arriveTime - seg.glideStart), 0, 1);
      const e = easeInOutCubic(rawP);

      const fx = lerp(prev.fx, target.fx, e);
      const fy = lerp(prev.fy, target.fy, e);
      let zoom = lerp(prev.zoom, target.zoom, e);

      // Subtle cinematic zoom breath while traveling between distant lines (e.g., Line 1 -> Line 10!)
      const dist = Math.hypot(target.fx - prev.fx, target.fy - prev.fy);
      if (i > 0 && dist > 0.08) {
        const dipFactor =
          config.travelMode === 'pull-out-dip'
            ? clamp(0.45 + dist * 0.4, 0.45, 0.72)
            : clamp(0.12 + dist * 0.16, 0.08, 0.26);
        const arc = Math.sin(rawP * Math.PI);
        zoom = zoom * (1 - arc * dipFactor) + 1.05 * (arc * dipFactor * (config.travelMode === 'pull-out-dip' ? 0.55 : 0.18));
      }

      const tiltRad = (lerp(prev.tiltDeg, target.tiltDeg, e) * Math.PI) / 180;
      // Start sweeping highlight slightly before glide settles for organic documentary flow
      const earlyDraw = rawP > 0.78 ? ((rawP - 0.78) / 0.22) * 0.18 : 0;
      markProgress[i] = earlyDraw;

      const spotIn = i === 0 ? e : 1 - Math.sin(rawP * Math.PI) * 0.35;
      return {
        focusX: fx,
        focusY: fy,
        zoom: Math.max(1.0, zoom),
        tiltRad,
        activeIndex: i,
        markProgress,
        spotlightStrength: clamp(spotIn, 0, 1),
      };
    }

    // Phase B: Sweeping highlight / underline + reading hold with subtle cinematic push-in drift
    if (timeSec >= seg.arriveTime && timeSec < seg.holdEndTime) {
      const drawDur = Math.max(0.08, seg.drawEndTime - seg.arriveTime);
      const rawDraw = clamp((timeSec - seg.arriveTime) / drawDur, 0, 1);
      markProgress[i] = 0.18 + easeOutCubic(rawDraw) * 0.82;

      const stayTotal = Math.max(0.1, seg.holdEndTime - seg.arriveTime);
      const stayP = clamp((timeSec - seg.arriveTime) / stayTotal, 0, 1);

      // Gentle slow Ken Burns breath so the image never feels frozen during reading hold
      const zoomDrift = target.zoom * (1 + stayP * 0.045);
      const panDriftX = (stayP - 0.5) * 0.008;

      return {
        focusX: target.fx + panDriftX,
        focusY: target.fy,
        zoom: zoomDrift,
        tiltRad: (target.tiltDeg * Math.PI) / 180,
        activeIndex: i,
        markProgress,
        spotlightStrength: 1,
      };
    }
  }

  // 3. Outro: smoothly pull back to show the full highlighted newspaper
  for (let k = 0; k < marks.length; k++) {
    markProgress[k] = config.keepPreviousMarks || k === marks.length - 1 ? 1 : 0;
  }

  const lastPose = poses[poses.length - 1];
  if (!config.outroPullOut) {
    return {
      focusX: lastPose.fx,
      focusY: lastPose.fy,
      zoom: lastPose.zoom * 1.045,
      tiltRad: (lastPose.tiltDeg * Math.PI) / 180,
      activeIndex: marks.length - 1,
      markProgress,
      spotlightStrength: 1,
    };
  }

  const pullP = clamp((timeSec - plan.outroStart) / Math.max(0.25, config.glideSec), 0, 1);
  const e = easeInOutCubic(pullP);
  return {
    focusX: lerp(lastPose.fx, 0.5, e),
    focusY: lerp(lastPose.fy, 0.5, e),
    zoom: lerp(lastPose.zoom * 1.045, 1.0, e),
    tiltRad: (lerp(lastPose.tiltDeg, 0, e) * Math.PI) / 180,
    activeIndex: -1,
    markProgress,
    spotlightStrength: 1 - e,
  };
}

// ============================================================================
// REALISTIC MULTI-COLOR HIGHLIGHT & UNDERLINE MARK RENDERER
// ============================================================================

function drawHighlightMark(
  ctx: CanvasRenderingContext2D,
  mark: DocHighlightMark,
  docRect: DocImageRect,
  progress: number
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.005) return;

  const mx = docRect.dx + mark.x * docRect.dw;
  const my = docRect.dy + mark.y * docRect.dh;
  const mw = Math.max(8, mark.w * docRect.dw);
  const mh = Math.max(6, mark.h * docRect.dh);
  const sweepW = mw * p;

  ctx.save();

  if (mark.style === 'highlight') {
    // Authentic marker pen highlight using multiply blend so newspaper ink stays razor-sharp!
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = clamp(mark.opacity, 0.2, 0.92);
    ctx.fillStyle = mark.color;

    const padY = mh * 0.08 * mark.thickness;
    const h = mh + padY * 2;
    const y = my - padY;

    // Slightly angled chisel-tip marker polygon for genuine hand-highlighted feel
    const skew = Math.min(10, h * 0.18);
    ctx.beginPath();
    ctx.moveTo(mx + skew * 0.5, y);
    ctx.lineTo(mx + sweepW + skew * 0.5, y - 0.8);
    ctx.lineTo(mx + sweepW - skew * 0.5, y + h);
    ctx.lineTo(mx - skew * 0.5, y + h + 0.6);
    ctx.closePath();
    ctx.fill();

    // Subtle soft glowing edge on top layer for dark/photo images where multiply might dim
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = clamp(mark.opacity * 0.22, 0.06, 0.25);
    ctx.fill();
  } else if (mark.style === 'underline' || mark.style === 'double-underline') {
    const strokeW = clamp(mh * 0.22 * mark.thickness, 3.5, 16);
    const lineY = my + mh + strokeW * 0.35;

    ctx.strokeStyle = mark.color;
    ctx.globalAlpha = clamp(mark.opacity, 0.4, 1);
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Subtle organic pen wave across the underline
    const drawOrganicStroke = (yOff: number, frac: number) => {
      const f = clamp(frac, 0, 1);
      if (f <= 0.005) return;
      const steps = 18;
      const endStep = Math.max(1, Math.ceil(steps * f));
      ctx.beginPath();
      for (let s = 0; s <= endStep; s++) {
        const t = Math.min(f, s / steps);
        const px = mx + mw * t;
        const wave = Math.sin(t * Math.PI * 2.5) * (strokeW * 0.22);
        if (s === 0) ctx.moveTo(px, lineY + yOff + wave);
        else ctx.lineTo(px, lineY + yOff + wave);
      }
      ctx.stroke();
    };

    if (mark.style === 'underline') {
      drawOrganicStroke(0, p);
    } else {
      drawOrganicStroke(-strokeW * 0.45, Math.min(1, p * 1.45));
      if (p > 0.32) {
        drawOrganicStroke(strokeW * 0.75, (p - 0.32) / 0.68);
      }
    }
  } else if (mark.style === 'box') {
    const strokeW = clamp(Math.min(mw, mh) * 0.14 * mark.thickness, 3.5, 12);
    const pad = Math.max(4, strokeW * 0.8);
    const rx = mx - pad;
    const ry = my - pad;
    const rw = mw + pad * 2;
    const rh = mh + pad * 2;

    // Soft translucent tint inside box
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = clamp(mark.opacity * 0.28, 0.08, 0.34) * p;
    ctx.fillStyle = mark.color;
    roundRectPath(ctx, rx, ry, rw, rh, 10);
    ctx.fill();

    // Animated perimeter border draw
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = clamp(mark.opacity, 0.5, 1);
    ctx.strokeStyle = mark.color;
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const perim = (rw + rh) * 2;
    ctx.setLineDash([perim * p, perim]);
    roundRectPath(ctx, rx, ry, rw, rh, 10);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (mark.style === 'circle') {
    const strokeW = clamp(Math.min(mw, mh) * 0.14 * mark.thickness, 3.5, 12);
    const cx = mx + mw * 0.5;
    const cy = my + mh * 0.5;
    const rx = mw * 0.56;
    const ry = mh * 0.72;

    ctx.strokeStyle = mark.color;
    ctx.globalAlpha = clamp(mark.opacity, 0.5, 1);
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const startAngle = -Math.PI * 0.65;
    const endAngle = startAngle + Math.PI * 2.08 * p;
    ctx.ellipse(cx, cy, rx, ry, -0.04, startAngle, endAngle);
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// MAIN FRAME RENDERER & SMOOTH 60FPS VIDEO EXPORTER
// ============================================================================

function drawDeskBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdrop: DocHighlightConfig['backdrop']
) {
  if (backdrop === 'transparent') return;

  if (backdrop === 'warm-paper') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#EAE0CF');
    g.addColorStop(1, '#D7C9B1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (backdrop === 'editorial-slate') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    g.addColorStop(0, '#1E293B');
    g.addColorStop(1, '#0B1120');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  // Default: Warm Dark Documentary Studio Desk
  const g = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.06, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  g.addColorStop(0, '#221E1A');
  g.addColorStop(0.55, '#141210');
  g.addColorStop(1, '#090807');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function renderDocHighlightFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: DocHighlightConfig,
  timeSec: number,
  opts: DocRenderOptions = {}
): DocImageRect {
  ctx.clearRect(0, 0, w, h);

  // 1. Studio desk backdrop
  drawDeskBackdrop(ctx, w, h, config.backdrop);

  // 2. Resolve source document image (uploaded image or built-in sample newspaper)
  const source: HTMLImageElement | HTMLCanvasElement =
    opts.image && opts.image.complete && opts.image.naturalWidth > 0
      ? opts.image
      : getSampleDocumentCanvas(config.sampleId);

  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const docRect = computeDocBaseRect(w, h, srcW, srcH);

  const isEdit = Boolean(opts.editMode && !opts.isRecording);
  const cam = isEdit
    ? {
        focusX: 0.5,
        focusY: 0.5,
        zoom: 1.0,
        tiltRad: 0,
        activeIndex: -1,
        markProgress: config.marks.map(() => 1),
        spotlightStrength: 0,
      }
    : evaluateDocCamera(config, timeSec, w, h, docRect);

  // 3. Apply smooth camera zoom & pan transform
  const focusCanvasX = docRect.dx + cam.focusX * docRect.dw;
  const focusCanvasY = docRect.dy + cam.focusY * docRect.dh;

  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  if (Math.abs(cam.tiltRad) > 0.0002) {
    ctx.rotate(cam.tiltRad);
  }
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-focusCanvasX, -focusCanvasY);

  // Paper drop shadow
  if (config.paperShadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, docRect.dx, docRect.dy, docRect.dw, docRect.dh, 6);
    ctx.fill();
    ctx.restore();
  }

  // Draw the newspaper / document image crisply
  ctx.save();
  roundRectPath(ctx, docRect.dx, docRect.dy, docRect.dw, docRect.dh, 6);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, docRect.dx, docRect.dy, docRect.dw, docRect.dh);

  // Draw all active/revealed highlights & underlines
  for (let i = 0; i < config.marks.length; i++) {
    const prog = cam.markProgress[i] ?? 0;
    if (prog > 0) {
      drawHighlightMark(ctx, config.marks[i], docRect, prog);
    }
  }

  // Optional documentary spotlight dim outside the active zoomed highlight
  if (!isEdit && config.spotlightDim > 0.01 && cam.activeIndex >= 0 && cam.spotlightStrength > 0.01) {
    const activeMark = config.marks[cam.activeIndex];
    if (activeMark) {
      const mx = docRect.dx + activeMark.x * docRect.dw;
      const my = docRect.dy + activeMark.y * docRect.dh;
      const mw = activeMark.w * docRect.dw;
      const mh = activeMark.h * docRect.dh;
      const padX = Math.max(18, mw * 0.06);
      const padY = Math.max(16, mh * 0.75);

      ctx.save();
      ctx.fillStyle = `rgba(10, 12, 18, ${(config.spotlightDim * cam.spotlightStrength).toFixed(3)})`;
      ctx.beginPath();
      ctx.rect(docRect.dx, docRect.dy, docRect.dw, docRect.dh);
      // Cut out soft rounded window around active highlight using evenodd fill
      const rx = mx - padX;
      const ry = my - padY;
      const rw = mw + padX * 2;
      const rh = mh + padY * 2;
      const r = 12;
      ctx.moveTo(rx + r, ry);
      ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, r);
      ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, r);
      ctx.arcTo(rx, ry + rh, rx, ry, r);
      ctx.arcTo(rx, ry, rx + rw, ry, r);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.restore();
    }
  }

  // Live rubber-band preview while user is dragging to draw a new highlight
  if (isEdit && opts.draftMark && opts.draftMark.w > 0.005 && opts.draftMark.h > 0.005) {
    const previewMark: DocHighlightMark = {
      id: 'draft',
      x: opts.draftMark.x,
      y: opts.draftMark.y,
      w: opts.draftMark.w,
      h: opts.draftMark.h,
      style: config.activeToolStyle,
      color: config.activeColor,
      opacity: config.activeToolStyle === 'highlight' ? 0.55 : 0.92,
      thickness: 1.0,
      label: '',
      customZoom: null,
      holdSec: 1.2,
    };
    drawHighlightMark(ctx, previewMark, docRect, 1);

    // Crisp dashed drag box guide
    ctx.save();
    ctx.strokeStyle = config.activeColor;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 5]);
    ctx.strokeRect(
      docRect.dx + opts.draftMark.x * docRect.dw,
      docRect.dy + opts.draftMark.y * docRect.dh,
      opts.draftMark.w * docRect.dw,
      opts.draftMark.h * docRect.dh
    );
    ctx.restore();
  }

  ctx.restore(); // end document clip

  // Edit-mode sequence path connectors & numbered step badges (#1 -> #2 -> #3)
  if (isEdit && config.marks.length > 0) {
    // Dotted sequence travel path lines connecting #1 -> #2 -> #3
    if (config.marks.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.58)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      config.marks.forEach((m, idx) => {
        const cx = docRect.dx + (m.x + m.w * 0.5) * docRect.dw;
        const cy = docRect.dy + (m.y + m.h * 0.5) * docRect.dh;
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    config.marks.forEach((m, idx) => {
      const mx = docRect.dx + m.x * docRect.dw;
      const my = docRect.dy + m.y * docRect.dh;
      const mw = m.w * docRect.dw;
      const mh = m.h * docRect.dh;
      const isSelected = m.id === opts.selectedMarkId;

      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(mx - 5, my - 5, mw + 10, mh + 10);
        ctx.restore();
      }

      // Crisp sequence number badge (#1, #2, #3...)
      const badgeR = 18;
      const bx = Math.max(docRect.dx + badgeR, mx - 8);
      const by = Math.max(docRect.dy + badgeR, my - 8);
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#2563EB' : '#0F172A';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = m.color;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 17px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), bx, by + 1);
      ctx.restore();
    });
  }

  ctx.restore(); // end camera transform

  // 4. Subtle documentary screen-edge vignette (only on opaque backdrops)
  if (config.backdrop !== 'transparent' && config.paperShadow) {
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.34,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  return docRect;
}

export async function recordDocHighlightVideo(
  config: DocHighlightConfig,
  image: HTMLImageElement | null,
  onProgress?: (pct: number) => void
) {
  const { width, height } = getDocCanvasSize(config.aspect);
  const plan = computeDocTimeline(config);

  const result = await exportSmoothCanvasVideo({
    width,
    height,
    duration: plan.totalDuration,
    fps: plan.totalDuration <= 25 ? 60 : 30,
    transparent: config.backdrop === 'transparent',
    filenameBase: `highlight-zoom-sequence`,
    onProgress,
    renderFrame: (ctx, timeSec) => {
      renderDocHighlightFrame(ctx, width, height, config, timeSec, {
        image,
        editMode: false,
        isRecording: true,
      });
    },
  });

  return result;
}
