import {
  getObjectRevealMeta,
  OBJECT_FINISH_PALETTES,
  ObjectMediaFit,
  ObjectRevealAspect,
  ObjectRevealConfig,
  ObjectRevealEasing,
} from '../types/objectReveal';

export type ObjectRevealMediaElement = HTMLImageElement | HTMLVideoElement | null;

export interface ObjectRevealHitBox {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  handleX: number;
  handleY: number;
  handleR: number;
}

export interface ObjectRevealRenderOptions {
  isRecording?: boolean;
  showManipulator?: boolean;
  hitBoxOut?: { current: ObjectRevealHitBox | null };
  primaryMedia?: ObjectRevealMediaElement;
  secondaryMedia?: ObjectRevealMediaElement;
  bgImage?: HTMLImageElement | null;
}

export interface ObjectRevealExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  durationSec: number;
}

interface Pt {
  x: number;
  y: number;
}

export function getObjectRevealCanvasSize(aspect: ObjectRevealAspect): {
  width: number;
  height: number;
} {
  return aspect === '9:16' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function applyEasing(t: number, mode: ObjectRevealEasing): number {
  const x = clamp(t, 0, 1);
  if (mode === 'spring') {
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }
  if (mode === 'dramatic') {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  if (mode === 'snappy') {
    return 1 - Math.pow(1 - x, 4);
  }
  // smooth studio cubic ease-out
  return 1 - Math.pow(1 - x, 3);
}

/** Computes normalized 0..1 open progress from timeline clock */
export function computeOpenProgress(config: ObjectRevealConfig, timeSec: number): {
  rawOpen: number;
  easedOpen: number;
  mediaPlayTime: number;
  phase: 'closed' | 'opening' | 'open' | 'closing';
} {
  const openStart = config.startDelay;
  const openEnd = openStart + Math.max(0.25, config.openDuration);
  const closeStart = config.closeAtEnd
    ? Math.max(openEnd + 0.3, config.duration - Math.max(0.3, config.closeDuration))
    : config.duration + 10;

  let rawOpen = 0;
  let phase: 'closed' | 'opening' | 'open' | 'closing' = 'closed';

  if (timeSec < openStart) {
    rawOpen = 0;
    phase = 'closed';
  } else if (timeSec < openEnd) {
    rawOpen = (timeSec - openStart) / Math.max(0.01, openEnd - openStart);
    phase = 'opening';
  } else if (config.closeAtEnd && timeSec >= closeStart) {
    const closeT = clamp(
      (timeSec - closeStart) / Math.max(0.01, config.duration - closeStart),
      0,
      1
    );
    rawOpen = 1 - closeT;
    phase = 'closing';
  } else {
    rawOpen = 1;
    phase = 'open';
  }

  const easedOpen =
    phase === 'closing' ? 1 - applyEasing(1 - rawOpen, 'smooth') : applyEasing(rawOpen, config.easing);

  const mediaPlayTime = Math.max(0, timeSec - openStart);
  return { rawOpen, easedOpen: clamp(easedOpen, 0, 1.06), mediaPlayTime, phase };
}

/** Shared reusable offscreen buffer for pre-cropped screen content */
let mediaBufferCanvas: HTMLCanvasElement | null = null;
function getMediaBuffer(w: number, h: number): HTMLCanvasElement {
  if (!mediaBufferCanvas) {
    mediaBufferCanvas = document.createElement('canvas');
  }
  if (mediaBufferCanvas.width !== w || mediaBufferCanvas.height !== h) {
    mediaBufferCanvas.width = w;
    mediaBufferCanvas.height = h;
  }
  return mediaBufferCanvas;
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

function drawPolyPath(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

/** Built-in rich animated demo video/footage canvas when user hasn't uploaded media yet */
function renderBuiltInDemoScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  accent: string,
  title: string,
  subtitle: string,
  variant: 'primary' | 'secondary'
) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (variant === 'secondary') {
    grad.addColorStop(0, '#F8FAFC');
    grad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Editorial chapter left-page design
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 ${Math.round(w * 0.085)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title || 'CHAPTER ONE', w * 0.12, h * 0.16);

    ctx.fillStyle = accent;
    ctx.fillRect(w * 0.12, h * 0.28, w * 0.26, Math.max(4, h * 0.008));

    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.round(w * 0.042)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(subtitle || 'THE UNTOLD STORY', w * 0.12, h * 0.33);

    // Clean typographic editorial lines
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    const lineCount = 8;
    for (let i = 0; i < lineCount; i++) {
      const lw = i === lineCount - 1 ? w * 0.42 : w * (0.72 - (i % 3) * 0.05);
      ctx.fillRect(w * 0.12, h * (0.45 + i * 0.052), lw, Math.max(4, h * 0.013));
    }

    ctx.fillStyle = '#64748B';
    ctx.font = `600 ${Math.round(w * 0.035)}px "JetBrains Mono", monospace`;
    ctx.fillText('01', w * 0.12, h * 0.88);
    ctx.restore();
    return;
  }

  // Primary animated studio dashboard / documentary demo screen
  grad.addColorStop(0, '#0B1224');
  grad.addColorStop(0.55, '#132241');
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Moving subtle studio grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
  ctx.lineWidth = Math.max(1, w / 640);
  const step = w / 10;
  for (let gx = 0; gx <= w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy <= h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Animated glowing wave chart & KPI bars
  const glow = ctx.createRadialGradient(
    w * (0.5 + 0.18 * Math.sin(timeSec * 0.9)),
    h * 0.45,
    w * 0.04,
    w * 0.5,
    h * 0.5,
    w * 0.6
  );
  glow.addColorStop(0, `${accent}55`);
  glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Top media header bar
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(w * 0.06, h * 0.08, w * 0.88, h * 0.11);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(Math.min(w, h) * 0.055)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title || 'LIVE VIDEO FRAME', w * 0.09, h * 0.135);

  const tcSec = (timeSec % 60).toFixed(1).padStart(4, '0');
  ctx.fillStyle = '#38BDF8';
  ctx.font = `700 ${Math.round(Math.min(w, h) * 0.04)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(`00:${tcSec}`, w * 0.91, h * 0.135);

  // Animated rising bars in center
  const bars = 7;
  const barAreaX = w * 0.09;
  const barAreaW = w * 0.82;
  const barBaseY = h * 0.78;
  const maxBarH = h * 0.44;
  const gap = barAreaW * 0.03;
  const barW = (barAreaW - gap * (bars - 1)) / bars;

  for (let i = 0; i < bars; i++) {
    const wave = 0.35 + 0.58 * (0.5 + 0.5 * Math.sin(timeSec * 1.9 + i * 0.75));
    const bh = maxBarH * wave;
    const bx = barAreaX + i * (barW + gap);
    const by = barBaseY - bh;

    const bGrad = ctx.createLinearGradient(bx, by, bx, barBaseY);
    bGrad.addColorStop(0, i % 2 === 0 ? accent : '#38BDF8');
    bGrad.addColorStop(1, 'rgba(59, 130, 246, 0.22)');
    ctx.fillStyle = bGrad;
    drawRoundedRectPath(ctx, bx, by, barW, bh, Math.min(10, barW * 0.25));
    ctx.fill();
  }

  // Animated play progress bar at bottom
  const progY = h * 0.87;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  drawRoundedRectPath(ctx, w * 0.08, progY, w * 0.84, h * 0.025, 6);
  ctx.fill();

  const progFrac = (timeSec % 6) / 6;
  ctx.fillStyle = accent;
  drawRoundedRectPath(ctx, w * 0.08, progY, w * 0.84 * progFrac, h * 0.025, 6);
  ctx.fill();

  ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
  ctx.font = `600 ${Math.round(Math.min(w, h) * 0.036)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(subtitle || 'Upload your Video or Image', w * 0.5, h * 0.94);

  ctx.restore();
}

/** Pre-renders user's image/video (or built-in demo) into an offscreen buffer with cover/contain + zoom + pan */
function prepareMediaSourceBuffer(
  bufW: number,
  bufH: number,
  media: ObjectRevealMediaElement,
  fit: ObjectMediaFit,
  zoom: number,
  panX: number,
  panY: number,
  timeSec: number,
  accent: string,
  title: string,
  subtitle: string,
  variant: 'primary' | 'secondary' = 'primary'
): HTMLCanvasElement {
  const canvas = getMediaBuffer(bufW, bufH);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, bufW, bufH);
  ctx.fillStyle = '#090E1A';
  ctx.fillRect(0, 0, bufW, bufH);

  const hasVideo = media instanceof HTMLVideoElement && media.readyState >= 2 && media.videoWidth > 0;
  const hasImage =
    media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0;

  if (!hasVideo && !hasImage) {
    renderBuiltInDemoScreen(ctx, bufW, bufH, timeSec, accent, title, subtitle, variant);
    return canvas;
  }

  const sw = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const sh = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;

  const baseScale =
    fit === 'cover' ? Math.max(bufW / sw, bufH / sh) : Math.min(bufW / sw, bufH / sh);
  const finalScale = baseScale * clamp(zoom, 0.5, 3);
  const dw = sw * finalScale;
  const dh = sh * finalScale;
  const dx = (bufW - dw) * 0.5 + panX * bufW * 0.6;
  const dy = (bufH - dh) * 0.5 + panY * bufH * 0.6;

  ctx.drawImage(media, dx, dy, dw, dh);
  return canvas;
}

/**
 * Draws a source canvas warped smoothly onto an arbitrary 4-corner perspective quad (tl, tr, br, bl).
 * Uses horizontal or vertical strip subdivision with affine transforms for tear-free 60fps 3D mapping.
 */
function drawCanvasInPerspectiveQuad(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  tl: Pt,
  tr: Pt,
  br: Pt,
  bl: Pt,
  mode: 'horizontal' | 'vertical' = 'horizontal',
  slices = 18
) {
  const sw = src.width;
  const sh = src.height;
  if (sw <= 1 || sh <= 1) return;

  ctx.save();
  drawPolyPath(ctx, [tl, tr, br, bl]);
  ctx.clip();

  if (mode === 'horizontal') {
    for (let i = 0; i < slices; i++) {
      const v0 = i / slices;
      const v1 = (i + 1) / slices;
      const v1Pad = Math.min(1, v1 + 0.008);

      const p0: Pt = { x: lerp(tl.x, bl.x, v0), y: lerp(tl.y, bl.y, v0) };
      const p1: Pt = { x: lerp(tr.x, br.x, v0), y: lerp(tr.y, br.y, v0) };
      const p2: Pt = { x: lerp(tl.x, bl.x, v1Pad), y: lerp(tl.y, bl.y, v1Pad) };

      const sy = v0 * sh;
      const sliceH = Math.max(1, (v1Pad - v0) * sh);

      const a = (p1.x - p0.x) / sw;
      const b = (p1.y - p0.y) / sw;
      const c = (p2.x - p0.x) / sliceH;
      const d = (p2.y - p0.y) / sliceH;

      ctx.save();
      ctx.transform(a, b, c, d, p0.x, p0.y);
      ctx.drawImage(src, 0, sy, sw, sliceH, 0, 0, sw, sliceH);
      ctx.restore();
    }
  } else {
    for (let i = 0; i < slices; i++) {
      const u0 = i / slices;
      const u1 = (i + 1) / slices;
      const u1Pad = Math.min(1, u1 + 0.008);

      const p0: Pt = { x: lerp(tl.x, tr.x, u0), y: lerp(tl.y, tr.y, u0) };
      const p1: Pt = { x: lerp(tl.x, tr.x, u1Pad), y: lerp(tl.y, tr.y, u1Pad) };
      const p2: Pt = { x: lerp(bl.x, br.x, u0), y: lerp(bl.y, br.y, u0) };

      const sx = u0 * sw;
      const sliceW = Math.max(1, (u1Pad - u0) * sw);

      const a = (p1.x - p0.x) / sliceW;
      const b = (p1.y - p0.y) / sliceW;
      const c = (p2.x - p0.x) / sh;
      const d = (p2.y - p0.y) / sh;

      ctx.save();
      ctx.transform(a, b, c, d, p0.x, p0.y);
      ctx.drawImage(src, sx, 0, sliceW, sh, 0, 0, sliceW, sh);
      ctx.restore();
    }
  }

  ctx.restore();
}

/** Draws subtle moving diagonal glass glare across a 4-point screen quad */
function drawScreenGlare(
  ctx: CanvasRenderingContext2D,
  tl: Pt,
  tr: Pt,
  br: Pt,
  bl: Pt,
  strength: number,
  timeSec: number
) {
  if (strength <= 0.01) return;
  ctx.save();
  drawPolyPath(ctx, [tl, tr, br, bl]);
  ctx.clip();

  const sweep = ((timeSec * 0.25) % 1.8) - 0.4;
  const gx0 = lerp(tl.x, tr.x, sweep);
  const gy0 = lerp(tl.y, tr.y, sweep);
  const gx1 = lerp(bl.x, br.x, sweep + 0.35);
  const gy1 = lerp(bl.y, br.y, sweep + 0.35);

  const grad = ctx.createLinearGradient(gx0 - 90, gy0, gx1 + 90, gy1);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.45, `rgba(255,255,255,${(0.18 * strength).toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(255,255,255,${(0.28 * strength).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(
    Math.min(tl.x, tr.x, bl.x, br.x) - 40,
    Math.min(tl.y, tr.y, bl.y, br.y) - 40,
    Math.max(tl.x, tr.x, bl.x, br.x) - Math.min(tl.x, tr.x, bl.x, br.x) + 80,
    Math.max(tl.y, tr.y, bl.y, br.y) - Math.min(tl.y, tr.y, bl.y, br.y) + 80
  );
  ctx.restore();
}

/** Draws floor contact shadow under an object */
function drawFloorShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  strength: number
) {
  if (strength <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  g.addColorStop(0, `rgba(2, 6, 23, ${(0.52 * strength).toFixed(3)})`);
  g.addColorStop(0.65, `rgba(2, 6, 23, ${(0.18 * strength).toFixed(3)})`);
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draws screen ambient bloom / glow behind an active display */
function drawAmbientScreenGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  intensity: number
) {
  if (intensity <= 0.01) return;
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius);
  g.addColorStop(0, `${color}${Math.round(clamp(intensity * 0.42, 0, 0.6) * 255)
    .toString(16)
    .padStart(2, '0')}`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ============================================================================
   12 DEDICATED 3D OPENING OBJECT RENDERERS
   ============================================================================ */

/** 1. LAPTOP OPENING: Closed aluminum lid hinges open 0° -> 105°, video plays inside */
function drawLaptopObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const baseW = unit * 0.92;
  const baseDepth = unit * 0.29;
  const hingeY = cy + unit * 0.18;
  const frontY = hingeY + baseDepth;
  const lidH = unit * 0.56;

  // Floor shadow
  drawFloorShadow(ctx, cx, frontY + unit * 0.035, baseW * 0.66, unit * 0.09, config.dropShadow);

  // Ambient screen glow once lid opens past 25%
  const screenPower = clamp((open - 0.16) / 0.55, 0, 1);
  if (screenPower > 0.02) {
    drawAmbientScreenGlow(
      ctx,
      cx,
      hingeY - lidH * 0.48,
      unit * 0.72,
      config.accentColor,
      config.screenGlow * screenPower
    );
  }

  // --- LOWER KEYBOARD DECK (3D Perspective Trapezoid) ---
  const bTL: Pt = { x: cx - baseW * 0.46, y: hingeY };
  const bTR: Pt = { x: cx + baseW * 0.46, y: hingeY };
  const bBR: Pt = { x: cx + baseW * 0.56, y: frontY };
  const bBL: Pt = { x: cx - baseW * 0.56, y: frontY };
  const lipH = unit * 0.032;

  // Front aluminum lip thickness
  const lipGrad = ctx.createLinearGradient(bBL.x, frontY, bBR.x, frontY);
  lipGrad.addColorStop(0, pal.bodyDark);
  lipGrad.addColorStop(0.18, pal.bodyLight);
  lipGrad.addColorStop(0.5, pal.bodyMain);
  lipGrad.addColorStop(0.82, pal.bodyLight);
  lipGrad.addColorStop(1, pal.bodyDark);
  ctx.fillStyle = lipGrad;
  drawPolyPath(ctx, [
    bBL,
    bBR,
    { x: bBR.x - unit * 0.015, y: frontY + lipH },
    { x: bBL.x + unit * 0.015, y: frontY + lipH },
  ]);
  ctx.fill();

  // Thumb notch in front lip
  ctx.fillStyle = pal.bodyDark;
  drawRoundedRectPath(ctx, cx - unit * 0.075, frontY + lipH * 0.12, unit * 0.15, lipH * 0.48, 4);
  ctx.fill();

  // Top aluminum deck surface
  const deckGrad = ctx.createLinearGradient(cx, hingeY, cx, frontY);
  deckGrad.addColorStop(0, pal.bodyMain);
  deckGrad.addColorStop(0.55, pal.bodyLight);
  deckGrad.addColorStop(1, pal.bodyMain);
  ctx.fillStyle = deckGrad;
  drawPolyPath(ctx, [bTL, bTR, bBR, bBL]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, unit * 0.0025);
  ctx.stroke();

  // Keyboard well & keys (visible as lid lifts)
  const deckVis = clamp(open * 2.2, 0, 1);
  if (deckVis > 0.05) {
    ctx.save();
    ctx.globalAlpha = deckVis;
    const kbTop = hingeY + baseDepth * 0.12;
    const kbBot = hingeY + baseDepth * 0.62;
    const kTL: Pt = { x: cx - baseW * 0.39, y: kbTop };
    const kTR: Pt = { x: cx + baseW * 0.39, y: kbTop };
    const kBR: Pt = { x: cx + baseW * 0.43, y: kbBot };
    const kBL: Pt = { x: cx - baseW * 0.43, y: kbBot };

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    drawPolyPath(ctx, [kTL, kTR, kBR, kBL]);
    ctx.fill();

    // Key rows
    const rows = 5;
    const cols = 13;
    for (let r = 0; r < rows; r++) {
      const rv0 = (r + 0.14) / rows;
      const rv1 = (r + 0.84) / rows;
      for (let c = 0; c < cols; c++) {
        if (r === 4 && c >= 4 && c <= 8 && c !== 4) continue; // wide spacebar
        const span = r === 4 && c === 4 ? 5 : 1;
        const cu0 = (c + 0.12) / cols;
        const cu1 = (c + span - 0.12) / cols;

        const p0: Pt = {
          x: lerp(lerp(kTL.x, kBL.x, rv0), lerp(kTR.x, kBR.x, rv0), cu0),
          y: lerp(kbTop, kbBot, rv0),
        };
        const p1: Pt = {
          x: lerp(lerp(kTL.x, kBL.x, rv0), lerp(kTR.x, kBR.x, rv0), cu1),
          y: lerp(kbTop, kbBot, rv0),
        };
        const p2: Pt = {
          x: lerp(lerp(kTL.x, kBL.x, rv1), lerp(kTR.x, kBR.x, rv1), cu1),
          y: lerp(kbTop, kbBot, rv1),
        };
        const p3: Pt = {
          x: lerp(lerp(kTL.x, kBL.x, rv1), lerp(kTR.x, kBR.x, rv1), cu0),
          y: lerp(kbTop, kbBot, rv1),
        };
        ctx.fillStyle = '#0F172A';
        drawPolyPath(ctx, [p0, p1, p2, p3]);
        ctx.fill();
      }
    }

    // Glass trackpad
    const tpTop = hingeY + baseDepth * 0.68;
    const tpBot = hingeY + baseDepth * 0.93;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = Math.max(1, unit * 0.002);
    drawPolyPath(ctx, [
      { x: cx - baseW * 0.15, y: tpTop },
      { x: cx + baseW * 0.15, y: tpTop },
      { x: cx + baseW * 0.165, y: tpBot },
      { x: cx - baseW * 0.165, y: tpBot },
    ]);
    ctx.fill();
    ctx.stroke();

    // Subtle screen reflection on keyboard deck when lit
    if (screenPower > 0.1) {
      const refGrad = ctx.createLinearGradient(cx, hingeY, cx, frontY);
      refGrad.addColorStop(0, `${config.accentColor}30`);
      refGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = refGrad;
      drawPolyPath(ctx, [bTL, bTR, bBR, bBL]);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hinge bar
  ctx.fillStyle = '#0B1120';
  drawRoundedRectPath(ctx, cx - baseW * 0.36, hingeY - unit * 0.012, baseW * 0.72, unit * 0.022, 4);
  ctx.fill();

  // --- HINGED 3D LID (Angle from 0 rad closed flat forward -> ~1.72 rad upright open) ---
  const theta = clamp(open, 0, 1.04) * 1.66; // 0 = flat closed on deck, PI/2 = upright 90deg, 1.66 = 95deg open
  const topY = hingeY - Math.sin(theta) * lidH + Math.cos(theta) * baseDepth * 0.96;
  const topHalfW = lerp(baseW * 0.56, baseW * 0.46, Math.sin(theta * 0.65));
  const lidBackSide = theta < 0.38;

  const lTL: Pt = { x: cx - topHalfW, y: topY };
  const lTR: Pt = { x: cx + topHalfW, y: topY };
  const lBR: Pt = { x: cx + baseW * 0.46, y: hingeY };
  const lBL: Pt = { x: cx - baseW * 0.46, y: hingeY };

  if (lidBackSide) {
    // Closed / just starting to open -> brushed metal lid exterior
    const lidGrad = ctx.createLinearGradient(cx, Math.min(topY, hingeY), cx, Math.max(topY, hingeY));
    lidGrad.addColorStop(0, pal.bodyLight);
    lidGrad.addColorStop(0.5, pal.bodyMain);
    lidGrad.addColorStop(1, pal.bodyDark);
    ctx.fillStyle = lidGrad;
    drawPolyPath(ctx, [lTL, lTR, lBR, lBL]);
    ctx.fill();

    // Lid bevel edge
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1.5, unit * 0.003);
    ctx.stroke();

    // Subtle metallic emblem circle on back of lid
    const midY = (topY + hingeY) * 0.5;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(
      cx,
      midY,
      unit * 0.048,
      Math.max(2, Math.abs(hingeY - topY) * 0.14),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else {
    // Open lid interior -> outer metallic rim + black glass bezel + live warped video/image screen!
    const rimPad = unit * 0.012;
    ctx.fillStyle = pal.bodyLight;
    drawPolyPath(ctx, [
      { x: lTL.x - rimPad, y: lTL.y - rimPad },
      { x: lTR.x + rimPad, y: lTR.y - rimPad },
      { x: lBR.x + rimPad * 0.8, y: lBR.y + rimPad * 0.3 },
      { x: lBL.x - rimPad * 0.8, y: lBL.y + rimPad * 0.3 },
    ]);
    ctx.fill();

    // Black glass bezel
    ctx.fillStyle = pal.bezel;
    drawPolyPath(ctx, [lTL, lTR, lBR, lBL]);
    ctx.fill();

    // Inner display quad
    const padX = 0.04;
    const padTop = 0.06;
    const padBot = 0.09;
    const interpLid = (u: number, v: number): Pt => ({
      x: lerp(lerp(lTL.x, lTR.x, u), lerp(lBL.x, lBR.x, u), v),
      y: lerp(lerp(lTL.y, lTR.y, u), lerp(lBL.y, lBR.y, u), v),
    });

    const sTL = interpLid(padX, padTop);
    const sTR = interpLid(1 - padX, padTop);
    const sBR = interpLid(1 - padX, 1 - padBot);
    const sBL = interpLid(padX, 1 - padBot);

    // Prepare media & perspective-map onto the opening laptop display
    const srcCanvas = prepareMediaSourceBuffer(
      960,
      600,
      opts.primaryMedia ?? null,
      config.mediaFit,
      config.mediaZoom,
      config.mediaPanX,
      config.mediaPanY,
      mediaTime,
      config.accentColor,
      config.titleText,
      config.subtitleText
    );

    ctx.save();
    ctx.globalAlpha = screenPower;
    drawCanvasInPerspectiveQuad(ctx, srcCanvas, sTL, sTR, sBR, sBL, 'horizontal', 18);
    ctx.restore();

    // Dark unlit overlay while powering up
    if (screenPower < 0.99) {
      ctx.fillStyle = `rgba(2, 6, 23, ${(1 - screenPower).toFixed(3)})`;
      drawPolyPath(ctx, [sTL, sTR, sBR, sBL]);
      ctx.fill();
    }

    // Webcam notch at top bezel center
    const camPos = interpLid(0.5, padTop * 0.52);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(camPos.x, camPos.y, Math.max(2.5, unit * 0.006), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = screenPower > 0.5 ? '#22C55E' : '#334155';
    ctx.beginPath();
    ctx.arc(camPos.x + unit * 0.015, camPos.y, Math.max(1.5, unit * 0.003), 0, Math.PI * 2);
    ctx.fill();

    // Glass glare sweep
    drawScreenGlare(ctx, sTL, sTR, sBR, sBL, config.screenGlare, mediaTime);
  }
}

/** 2. DESKTOP MONITOR POWER-ON: Studio iMac/PC display tilts up & boots on with LED sweep */
function drawDesktopObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const riseT = clamp(open / 0.55, 0, 1);
  const bootT = clamp((open - 0.35) / 0.65, 0, 1);

  const monW = unit * 0.98;
  const monH = monW / (16 / 9);
  const liftY = lerp(unit * 0.09, 0, riseT);
  const monY = cy - unit * 0.06 + liftY;
  const standBaseY = monY + monH * 0.5 + unit * 0.21;

  // Floor shadow
  drawFloorShadow(ctx, cx, standBaseY + unit * 0.02, monW * 0.44, unit * 0.065, config.dropShadow);

  // Ambient glow behind monitor when powered on
  if (bootT > 0.02) {
    drawAmbientScreenGlow(
      ctx,
      cx,
      monY,
      unit * 0.8,
      config.accentColor,
      config.screenGlow * bootT
    );
  }

  // Stand neck
  const neckW = unit * 0.16;
  const neckGrad = ctx.createLinearGradient(cx, monY + monH * 0.45, cx, standBaseY);
  neckGrad.addColorStop(0, pal.bodyDark);
  neckGrad.addColorStop(0.55, pal.bodyLight);
  neckGrad.addColorStop(1, pal.bodyMain);
  ctx.fillStyle = neckGrad;
  drawPolyPath(ctx, [
    { x: cx - neckW * 0.46, y: monY + monH * 0.45 },
    { x: cx + neckW * 0.46, y: monY + monH * 0.45 },
    { x: cx + neckW * 0.62, y: standBaseY },
    { x: cx - neckW * 0.62, y: standBaseY },
  ]);
  ctx.fill();

  // Stand foot plate
  const footW = unit * 0.38;
  const footGrad = ctx.createLinearGradient(cx - footW / 2, standBaseY, cx + footW / 2, standBaseY);
  footGrad.addColorStop(0, pal.bodyDark);
  footGrad.addColorStop(0.5, pal.bodyLight);
  footGrad.addColorStop(1, pal.bodyDark);
  ctx.fillStyle = footGrad;
  drawRoundedRectPath(ctx, cx - footW / 2, standBaseY - unit * 0.015, footW, unit * 0.032, 8);
  ctx.fill();

  // Subtle perspective tilt as monitor wakes up
  const tilt = (1 - riseT) * 0.08;
  const x0 = cx - monW * 0.5;
  const y0 = monY - monH * 0.5;
  const chinH = unit * 0.055;

  ctx.save();
  ctx.translate(cx, monY);
  ctx.scale(1 - tilt * 0.25, 1 - tilt * 0.45);
  ctx.translate(-cx, -monY);

  // Outer monitor aluminum frame
  ctx.fillStyle = pal.bezel;
  drawRoundedRectPath(
    ctx,
    x0 - unit * 0.014,
    y0 - unit * 0.014,
    monW + unit * 0.028,
    monH + chinH + unit * 0.022,
    unit * 0.024
  );
  ctx.fill();

  // Metallic lower chin strip
  const chinGrad = ctx.createLinearGradient(x0, y0 + monH, x0 + monW, y0 + monH);
  chinGrad.addColorStop(0, pal.bodyMain);
  chinGrad.addColorStop(0.5, pal.bodyLight);
  chinGrad.addColorStop(1, pal.bodyMain);
  ctx.fillStyle = chinGrad;
  drawRoundedRectPath(
    ctx,
    x0 - unit * 0.012,
    y0 + monH - unit * 0.004,
    monW + unit * 0.024,
    chinH + unit * 0.01,
    unit * 0.016
  );
  ctx.fill();

  // Power indicator LED on chin
  ctx.fillStyle = bootT > 0.05 ? '#22C55E' : '#475569';
  ctx.beginPath();
  ctx.arc(x0 + monW - unit * 0.036, y0 + monH + chinH * 0.48, Math.max(3, unit * 0.006), 0, Math.PI * 2);
  ctx.fill();

  // Screen interior
  const pad = unit * 0.018;
  const sx = x0 + pad;
  const sy = y0 + pad;
  const sw = monW - pad * 2;
  const sh = monH - pad * 2;

  ctx.save();
  drawRoundedRectPath(ctx, sx, sy, sw, sh, unit * 0.008);
  ctx.clip();

  ctx.fillStyle = '#050811';
  ctx.fillRect(sx, sy, sw, sh);

  if (bootT > 0.02) {
    // Power-on wipe + brightness ramp
    const srcCanvas = prepareMediaSourceBuffer(
      960,
      540,
      opts.primaryMedia ?? null,
      config.mediaFit,
      config.mediaZoom,
      config.mediaPanX,
      config.mediaPanY,
      mediaTime,
      config.accentColor,
      config.titleText,
      config.subtitleText
    );
    const revealH = sh * clamp(bootT * 1.4, 0, 1);
    const ry = sy + (sh - revealH) * 0.5;
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, ry, sw, revealH);
    ctx.clip();
    ctx.globalAlpha = clamp(bootT * 1.35, 0, 1);
    ctx.drawImage(srcCanvas, sx, sy, sw, sh);
    ctx.restore();

    // Bright boot scanline flash
    if (bootT < 0.72) {
      const flashAlpha = Math.sin((bootT / 0.72) * Math.PI) * 0.75;
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha.toFixed(3)})`;
      ctx.fillRect(sx, ry - 3, sw, 6);
      ctx.fillRect(sx, ry + revealH - 3, sw, 6);
    }
  }
  ctx.restore();

  drawScreenGlare(
    ctx,
    { x: sx, y: sy },
    { x: sx + sw, y: sy },
    { x: sx + sw, y: sy + sh },
    { x: sx, y: sy + sh },
    config.screenGlare,
    mediaTime
  );
  ctx.restore();
}

/** 3. HARDCOVER BOOK OPENING: Front cover hinges 0° -> 180°, revealing Left & Right live pages */
function drawBookObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const pageW = unit * 0.45;
  const pageH = unit * 0.62;
  const thickness = unit * 0.036;

  // Center shifts horizontally so closed book sits centered and open spread sits centered!
  const spineX = lerp(cx - pageW * 0.5, cx, clamp(open, 0, 1));
  const topY = cy - pageH * 0.5;
  const botY = cy + pageH * 0.5;

  drawFloorShadow(
    ctx,
    cx,
    botY + unit * 0.045,
    lerp(pageW * 0.75, pageW * 1.15, clamp(open, 0, 1)),
    unit * 0.08,
    config.dropShadow
  );

  // --- RIGHT BACK COVER + PAPER STACK (Always grounded on the right of spine) ---
  // Hard back cover board
  ctx.fillStyle = pal.bodyDark;
  drawRoundedRectPath(
    ctx,
    spineX - unit * 0.012,
    topY - unit * 0.012,
    pageW + unit * 0.028,
    pageH + unit * 0.024,
    unit * 0.016
  );
  ctx.fill();

  // Paper stack depth edge on right & bottom
  ctx.fillStyle = '#E5DEC9';
  ctx.fillRect(spineX, botY - 2, pageW, thickness * 0.55);
  ctx.fillStyle = '#D6CEB8';
  ctx.fillRect(spineX + pageW - 2, topY + 2, thickness * 0.45, pageH + thickness * 0.5);

  // Right page surface (Primary User Video / Image plays right here!)
  const rPad = unit * 0.024;
  ctx.fillStyle = '#FAF6EE';
  drawRoundedRectPath(ctx, spineX, topY, pageW, pageH, unit * 0.008);
  ctx.fill();

  const rTL: Pt = { x: spineX + rPad, y: topY + rPad };
  const rTR: Pt = { x: spineX + pageW - rPad, y: topY + rPad };
  const rBR: Pt = { x: spineX + pageW - rPad, y: botY - rPad };
  const rBL: Pt = { x: spineX + rPad, y: botY - rPad };

  if (open > 0.06) {
    const srcPrimary = prepareMediaSourceBuffer(
      720,
      920,
      opts.primaryMedia ?? null,
      config.mediaFit,
      config.mediaZoom,
      config.mediaPanX,
      config.mediaPanY,
      mediaTime,
      config.accentColor,
      config.titleText,
      config.subtitleText,
      'primary'
    );
    drawCanvasInPerspectiveQuad(ctx, srcPrimary, rTL, rTR, rBR, rBL, 'vertical', 14);
  }

  // Spine gutter shadow on right page
  const gutterR = ctx.createLinearGradient(spineX, cy, spineX + pageW * 0.22, cy);
  gutterR.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  gutterR.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = gutterR;
  ctx.fillRect(spineX, topY, pageW * 0.22, pageH);

  // --- HINGED FRONT COVER (Swings 0 -> PI around spineX) ---
  const angle = clamp(open, 0, 1) * Math.PI;
  const cosA = Math.cos(angle); // +1 closed (right), 0 vertical, -1 open (left)
  const sinA = Math.sin(angle); // 0 flat, 1 lifting towards viewer
  const outerX = spineX + cosA * pageW;
  const perspLift = sinA * unit * 0.095;

  const cTL: Pt = { x: outerX, y: topY - perspLift };
  const cTR: Pt = { x: spineX, y: topY };
  const cBR: Pt = { x: spineX, y: botY };
  const cBL: Pt = { x: outerX, y: botY + perspLift };

  if (cosA >= 0) {
    // Showing FRONT COVER exterior (still swinging up from right side)
    const covGrad = ctx.createLinearGradient(spineX, cy, outerX, cy);
    covGrad.addColorStop(0, pal.bodyDark);
    covGrad.addColorStop(0.18, pal.bodyMain);
    covGrad.addColorStop(0.85, pal.bodyLight);
    covGrad.addColorStop(1, pal.bodyMain);

    ctx.fillStyle = covGrad;
    drawPolyPath(ctx, [
      { x: spineX, y: topY - unit * 0.012 },
      { x: outerX + unit * 0.014 * cosA, y: topY - perspLift - unit * 0.012 },
      { x: outerX + unit * 0.014 * cosA, y: botY + perspLift + unit * 0.012 },
      { x: spineX, y: botY + unit * 0.012 },
    ]);
    ctx.fill();

    // Gold embossed border & cover title (perspective-scaled horizontally by cosA)
    if (cosA > 0.14) {
      ctx.save();
      ctx.translate(spineX, topY);
      ctx.transform(cosA, -perspLift / pageW, 0, 1 + (perspLift * 2) / pageH, 0, 0);

      // Decorative cover border
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = Math.max(2, unit * 0.004);
      drawRoundedRectPath(
        ctx,
        pageW * 0.09,
        pageH * 0.07,
        pageW * 0.82,
        pageH * 0.86,
        unit * 0.012
      );
      ctx.stroke();

      if (config.showTextLabel) {
        ctx.fillStyle = pal.accent;
        ctx.font = `800 ${Math.round(pageW * 0.12)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((config.titleText || 'CHAPTER ONE').slice(0, 18), pageW * 0.5, pageH * 0.42);

        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.font = `600 ${Math.round(pageW * 0.056)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(
          (config.subtitleText || 'THE UNTOLD STORY').slice(0, 26),
          pageW * 0.5,
          pageH * 0.54
        );
      }
      ctx.restore();
    }
  } else {
    // Showing OPEN LEFT PAGE interior (past 90 deg -> landing flat on left side)
    // Hardcover edge behind left page
    ctx.fillStyle = pal.bodyDark;
    drawPolyPath(ctx, [
      { x: cTL.x - unit * 0.016, y: cTL.y - unit * 0.012 },
      { x: cTR.x, y: cTR.y - unit * 0.012 },
      { x: cBR.x, y: cBR.y + unit * 0.012 },
      { x: cBL.x - unit * 0.016, y: cBL.y + unit * 0.012 },
    ]);
    ctx.fill();

    // Cream left paper page
    ctx.fillStyle = '#FAF6EE';
    drawPolyPath(ctx, [cTL, cTR, cBR, cBL]);
    ctx.fill();

    const widthNow = Math.abs(outerX - spineX);
    if (widthNow > pageW * 0.16) {
      const interpL = (u: number, v: number): Pt => ({
        x: lerp(lerp(cTL.x, cTR.x, u), lerp(cBL.x, cBR.x, u), v),
        y: lerp(lerp(cTL.y, cTR.y, u), lerp(cBL.y, cBR.y, u), v),
      });
      const lpTL = interpL(0.06, 0.05);
      const lpTR = interpL(0.94, 0.05);
      const lpBR = interpL(0.94, 0.95);
      const lpBL = interpL(0.06, 0.95);

      const srcSecondary = prepareMediaSourceBuffer(
        720,
        920,
        opts.secondaryMedia ?? null,
        config.mediaFit,
        1,
        0,
        0,
        mediaTime,
        config.accentColor,
        config.titleText,
        config.subtitleText,
        'secondary'
      );
      drawCanvasInPerspectiveQuad(ctx, srcSecondary, lpTL, lpTR, lpBR, lpBL, 'vertical', 14);
    }

    // Left spine gutter shadow
    const gutterL = ctx.createLinearGradient(spineX, cy, spineX - widthNow * 0.25, cy);
    gutterL.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    gutterL.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = gutterL;
    drawPolyPath(ctx, [cTL, cTR, cBR, cBL]);
    ctx.fill();
  }

  // Spine crease line
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = Math.max(2, unit * 0.004);
  ctx.beginPath();
  ctx.moveTo(spineX, topY - unit * 0.01);
  ctx.lineTo(spineX, botY + unit * 0.01);
  ctx.stroke();
}

/** 4. SMARTPHONE TURN-ON & 3D TILT: Phone rotates from side angle into front view & powers on */
function drawPhoneObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const phoneH = unit * 0.84;
  const phoneW = phoneH * 0.485;

  // 3D yaw angle from 58° sideways -> 0° front-facing
  const yaw = (1 - clamp(open, 0, 1)) * 1.02;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const halfW = (phoneW * 0.5) * Math.max(0.28, cosY);
  const persp = sinY * unit * 0.055;
  const sideThick = sinY * unit * 0.036;

  drawFloorShadow(ctx, cx, cy + phoneH * 0.54, phoneW * 0.62, unit * 0.055, config.dropShadow);

  const screenPower = clamp((open - 0.22) / 0.65, 0, 1);
  if (screenPower > 0.02) {
    drawAmbientScreenGlow(ctx, cx, cy, unit * 0.62, config.accentColor, config.screenGlow * screenPower);
  }

  const pTL: Pt = { x: cx - halfW, y: cy - phoneH * 0.5 + persp };
  const pTR: Pt = { x: cx + halfW, y: cy - phoneH * 0.5 - persp };
  const pBR: Pt = { x: cx + halfW, y: cy + phoneH * 0.5 + persp };
  const pBL: Pt = { x: cx - halfW, y: cy + phoneH * 0.5 - persp };

  // Metallic 3D edge extrusion when angled
  if (sideThick > 1.5) {
    const edgeGrad = ctx.createLinearGradient(pTR.x, pTR.y, pTR.x + sideThick, pBR.y);
    edgeGrad.addColorStop(0, pal.bodyLight);
    edgeGrad.addColorStop(0.5, pal.bodyMain);
    edgeGrad.addColorStop(1, pal.bodyDark);
    ctx.fillStyle = edgeGrad;
    drawPolyPath(ctx, [
      pTR,
      { x: pTR.x + sideThick, y: pTR.y + unit * 0.008 },
      { x: pBR.x + sideThick, y: pBR.y - unit * 0.008 },
      pBR,
    ]);
    ctx.fill();
  }

  // Outer titanium body
  ctx.fillStyle = pal.bodyMain;
  drawPolyPath(ctx, [
    { x: pTL.x - unit * 0.01, y: pTL.y - unit * 0.01 },
    { x: pTR.x + unit * 0.01, y: pTR.y - unit * 0.01 },
    { x: pBR.x + unit * 0.01, y: pBR.y + unit * 0.01 },
    { x: pBL.x - unit * 0.01, y: pBL.y + unit * 0.01 },
  ]);
  ctx.fill();

  // Front glass bezel
  ctx.fillStyle = pal.bezel;
  drawPolyPath(ctx, [pTL, pTR, pBR, pBL]);
  ctx.fill();

  // Inner screen quad
  const interpP = (u: number, v: number): Pt => ({
    x: lerp(lerp(pTL.x, pTR.x, u), lerp(pBL.x, pBR.x, u), v),
    y: lerp(lerp(pTL.y, pTR.y, u), lerp(pBL.y, pBR.y, u), v),
  });
  const sTL = interpP(0.055, 0.032);
  const sTR = interpP(0.945, 0.032);
  const sBR = interpP(0.945, 0.968);
  const sBL = interpP(0.055, 0.968);

  const srcCanvas = prepareMediaSourceBuffer(
    540,
    1080,
    opts.primaryMedia ?? null,
    config.mediaFit,
    config.mediaZoom,
    config.mediaPanX,
    config.mediaPanY,
    mediaTime,
    config.accentColor,
    config.titleText,
    config.subtitleText
  );

  ctx.save();
  ctx.globalAlpha = screenPower;
  drawCanvasInPerspectiveQuad(ctx, srcCanvas, sTL, sTR, sBR, sBL, 'vertical', 14);
  ctx.restore();

  if (screenPower < 0.99) {
    ctx.fillStyle = `rgba(2, 6, 23, ${(1 - screenPower).toFixed(3)})`;
    drawPolyPath(ctx, [sTL, sTR, sBR, sBL]);
    ctx.fill();
  }

  // Dynamic Island pill at top of phone screen
  const diCenter = interpP(0.5, 0.064);
  const diW = halfW * 0.56;
  const diH = unit * 0.022;
  ctx.fillStyle = '#020617';
  drawRoundedRectPath(ctx, diCenter.x - diW * 0.5, diCenter.y - diH * 0.5, diW, diH, diH * 0.5);
  ctx.fill();

  drawScreenGlare(ctx, sTL, sTR, sBR, sBL, config.screenGlare, mediaTime);
}

/** 5. TABLET FOLIO COVER OPENING: Magnetic cover swings open leftwards to reveal Pro Tablet screen */
function drawTabletObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const tabW = unit * 0.84;
  const tabH = tabW * 0.72;
  const x0 = cx - tabW * 0.5;
  const y0 = cy - tabH * 0.5;

  drawFloorShadow(ctx, cx, y0 + tabH + unit * 0.045, tabW * 0.58, unit * 0.065, config.dropShadow);

  const screenPower = clamp((open - 0.14) / 0.55, 0, 1);
  if (screenPower > 0.02) {
    drawAmbientScreenGlow(ctx, cx, cy, unit * 0.75, config.accentColor, config.screenGlow * screenPower);
  }

  // Aluminum tablet body
  ctx.fillStyle = pal.bodyLight;
  drawRoundedRectPath(ctx, x0 - unit * 0.012, y0 - unit * 0.012, tabW + unit * 0.024, tabH + unit * 0.024, unit * 0.032);
  ctx.fill();

  ctx.fillStyle = pal.bezel;
  drawRoundedRectPath(ctx, x0, y0, tabW, tabH, unit * 0.026);
  ctx.fill();

  // Inner glass display
  const pad = unit * 0.028;
  const sx = x0 + pad;
  const sy = y0 + pad;
  const sw = tabW - pad * 2;
  const sh = tabH - pad * 2;

  ctx.save();
  drawRoundedRectPath(ctx, sx, sy, sw, sh, unit * 0.012);
  ctx.clip();
  ctx.fillStyle = '#050811';
  ctx.fillRect(sx, sy, sw, sh);

  if (screenPower > 0.02) {
    const srcCanvas = prepareMediaSourceBuffer(
      960,
      720,
      opts.primaryMedia ?? null,
      config.mediaFit,
      config.mediaZoom,
      config.mediaPanX,
      config.mediaPanY,
      mediaTime,
      config.accentColor,
      config.titleText,
      config.subtitleText
    );
    ctx.globalAlpha = screenPower;
    ctx.drawImage(srcCanvas, sx, sy, sw, sh);
  }
  ctx.restore();

  drawScreenGlare(
    ctx,
    { x: sx, y: sy },
    { x: sx + sw, y: sy },
    { x: sx + sw, y: sy + sh },
    { x: sx, y: sy + sh },
    config.screenGlare,
    mediaTime
  );

  // Magnetic Folio Smart Cover swinging from right -> left (0 -> 170 deg)
  if (open < 0.98) {
    const ang = clamp(open, 0, 1) * Math.PI * 0.94;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const edgeX = x0 + cosA * tabW;
    const lift = sinA * unit * 0.08;

    ctx.save();
    ctx.globalAlpha = clamp(1 - Math.max(0, (open - 0.78) / 0.22), 0, 1);
    const fGrad = ctx.createLinearGradient(x0, cy, edgeX, cy);
    fGrad.addColorStop(0, pal.bodyDark);
    fGrad.addColorStop(0.5, pal.bodyMain);
    fGrad.addColorStop(1, pal.bodyLight);
    ctx.fillStyle = fGrad;
    drawPolyPath(ctx, [
      { x: x0, y: y0 },
      { x: edgeX, y: y0 - lift },
      { x: edgeX, y: y0 + tabH + lift },
      { x: x0, y: y0 + tabH },
    ]);
    ctx.fill();

    // Tri-fold crease lines on folio cover
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1.5, unit * 0.0025);
    for (const frac of [0.33, 0.66]) {
      const fx = lerp(x0, edgeX, frac);
      ctx.beginPath();
      ctx.moveTo(fx, lerp(y0, y0 - lift, frac));
      ctx.lineTo(fx, lerp(y0 + tabH, y0 + tabH + lift, frac));
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** 6. FOLDABLE PHONE UNFOLDING: Two hinged OLED halves open symmetrically into one large display */
function drawFoldableObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const halfW = unit * 0.38;
  const fullH = unit * 0.72;
  const foldAngle = (1 - clamp(open, 0, 1)) * (Math.PI * 0.48); // 86° folded -> 0° flat wide open
  const projW = Math.max(unit * 0.06, Math.cos(foldAngle) * halfW);
  const persp = Math.sin(foldAngle) * unit * 0.085;

  drawFloorShadow(ctx, cx, cy + fullH * 0.54, projW * 1.35, unit * 0.065, config.dropShadow);

  const screenPower = clamp((open - 0.12) / 0.55, 0, 1);
  if (screenPower > 0.02) {
    drawAmbientScreenGlow(ctx, cx, cy, unit * 0.72, config.accentColor, config.screenGlow * screenPower);
  }

  const topY = cy - fullH * 0.5;
  const botY = cy + fullH * 0.5;

  // Left half quad
  const lTL: Pt = { x: cx - projW, y: topY - persp };
  const lTR: Pt = { x: cx, y: topY };
  const lBR: Pt = { x: cx, y: botY };
  const lBL: Pt = { x: cx - projW, y: botY + persp };

  // Right half quad
  const rTL: Pt = { x: cx, y: topY };
  const rTR: Pt = { x: cx + projW, y: topY - persp };
  const rBR: Pt = { x: cx + projW, y: botY + persp };
  const rBL: Pt = { x: cx, y: botY };

  // Metallic outer shells
  ctx.fillStyle = pal.bodyMain;
  drawPolyPath(ctx, [
    { x: lTL.x - unit * 0.012, y: lTL.y - unit * 0.012 },
    { x: lTR.x, y: lTR.y - unit * 0.012 },
    { x: lBR.x, y: lBR.y + unit * 0.012 },
    { x: lBL.x - unit * 0.012, y: lBL.y + unit * 0.012 },
  ]);
  ctx.fill();
  drawPolyPath(ctx, [
    { x: rTL.x, y: rTL.y - unit * 0.012 },
    { x: rTR.x + unit * 0.012, y: rTR.y - unit * 0.012 },
    { x: rBR.x + unit * 0.012, y: rBR.y + unit * 0.012 },
    { x: rBL.x, y: rBL.y + unit * 0.012 },
  ]);
  ctx.fill();

  // Inner black bezels
  ctx.fillStyle = pal.bezel;
  drawPolyPath(ctx, [lTL, lTR, lBR, lBL]);
  ctx.fill();
  drawPolyPath(ctx, [rTL, rTR, rBR, rBL]);
  ctx.fill();

  // Prepare full-spread media and split left/right onto the two hinged quads!
  const srcFull = prepareMediaSourceBuffer(
    900,
    840,
    opts.primaryMedia ?? null,
    config.mediaFit,
    config.mediaZoom,
    config.mediaPanX,
    config.mediaPanY,
    mediaTime,
    config.accentColor,
    config.titleText,
    config.subtitleText
  );

  // Split into left & right canvases via crop drawing onto two perspective quads
  const leftBuf = document.createElement('canvas');
  leftBuf.width = 450;
  leftBuf.height = 840;
  leftBuf.getContext('2d')?.drawImage(srcFull, 0, 0, 450, 840, 0, 0, 450, 840);

  const rightBuf = document.createElement('canvas');
  rightBuf.width = 450;
  rightBuf.height = 840;
  rightBuf.getContext('2d')?.drawImage(srcFull, 450, 0, 450, 840, 0, 0, 450, 840);

  const interpQ = (tl: Pt, tr: Pt, br: Pt, bl: Pt, u: number, v: number): Pt => ({
    x: lerp(lerp(tl.x, tr.x, u), lerp(bl.x, br.x, u), v),
    y: lerp(lerp(tl.y, tr.y, u), lerp(bl.y, br.y, u), v),
  });

  const lsTL = interpQ(lTL, lTR, lBR, lBL, 0.06, 0.035);
  const lsTR = interpQ(lTL, lTR, lBR, lBL, 1.0, 0.035);
  const lsBR = interpQ(lTL, lTR, lBR, lBL, 1.0, 0.965);
  const lsBL = interpQ(lTL, lTR, lBR, lBL, 0.06, 0.965);

  const rsTL = interpQ(rTL, rTR, rBR, rBL, 0.0, 0.035);
  const rsTR = interpQ(rTL, rTR, rBR, rBL, 0.94, 0.035);
  const rsBR = interpQ(rTL, rTR, rBR, rBL, 0.94, 0.965);
  const rsBL = interpQ(rTL, rTR, rBR, rBL, 0.0, 0.965);

  ctx.save();
  ctx.globalAlpha = screenPower;
  drawCanvasInPerspectiveQuad(ctx, leftBuf, lsTL, lsTR, lsBR, lsBL, 'vertical', 12);
  drawCanvasInPerspectiveQuad(ctx, rightBuf, rsTL, rsTR, rsBR, rsBL, 'vertical', 12);
  ctx.restore();

  // Subtle center hinge shadow
  const creaseW = unit * 0.028;
  const cGrad = ctx.createLinearGradient(cx - creaseW, cy, cx + creaseW, cy);
  cGrad.addColorStop(0, 'rgba(0,0,0,0)');
  cGrad.addColorStop(0.5, `rgba(0,0,0,${(0.32 * (1 - open * 0.65)).toFixed(3)})`);
  cGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cGrad;
  ctx.fillRect(cx - creaseW, topY, creaseW * 2, fullH);
}

/** 7. RETRO / STUDIO TV POWER-ON: Authentic CRT horizontal beam expand flash -> bright broadcast footage */
function drawTvObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const tvW = unit * 0.94;
  const tvH = unit * 0.62;
  const x0 = cx - tvW * 0.5;
  const y0 = cy - tvH * 0.5;

  drawFloorShadow(ctx, cx, y0 + tvH + unit * 0.06, tvW * 0.56, unit * 0.065, config.dropShadow);

  const beamX = clamp(open / 0.35, 0, 1);
  const beamY = clamp((open - 0.28) / 0.55, 0, 1);

  if (beamY > 0.04) {
    drawAmbientScreenGlow(ctx, cx, cy, unit * 0.78, config.accentColor, config.screenGlow * beamY);
  }

  // Cabinet legs
  ctx.fillStyle = pal.bodyDark;
  drawPolyPath(ctx, [
    { x: x0 + tvW * 0.14, y: y0 + tvH },
    { x: x0 + tvW * 0.2, y: y0 + tvH },
    { x: x0 + tvW * 0.17, y: y0 + tvH + unit * 0.065 },
    { x: x0 + tvW * 0.11, y: y0 + tvH + unit * 0.065 },
  ]);
  ctx.fill();
  drawPolyPath(ctx, [
    { x: x0 + tvW * 0.8, y: y0 + tvH },
    { x: x0 + tvW * 0.86, y: y0 + tvH },
    { x: x0 + tvW * 0.89, y: y0 + tvH + unit * 0.065 },
    { x: x0 + tvW * 0.83, y: y0 + tvH + unit * 0.065 },
  ]);
  ctx.fill();

  // Outer studio TV cabinet
  const cabGrad = ctx.createLinearGradient(x0, y0, x0, y0 + tvH);
  cabGrad.addColorStop(0, pal.bodyLight);
  cabGrad.addColorStop(0.5, pal.bodyMain);
  cabGrad.addColorStop(1, pal.bodyDark);
  ctx.fillStyle = cabGrad;
  drawRoundedRectPath(ctx, x0, y0, tvW, tvH, unit * 0.036);
  ctx.fill();

  // Control panel strip on right side
  const ctrlW = tvW * 0.14;
  const screenW = tvW - ctrlW - unit * 0.055;
  const screenH = tvH - unit * 0.064;
  const sx = x0 + unit * 0.032;
  const sy = y0 + unit * 0.032;

  // Dials & speaker grille
  const dialX = x0 + tvW - ctrlW * 0.55;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(dialX, y0 + tvH * 0.24, unit * 0.032, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.bodyLight;
  ctx.lineWidth = Math.max(2, unit * 0.004);
  ctx.beginPath();
  ctx.moveTo(dialX, y0 + tvH * 0.24);
  ctx.lineTo(dialX + Math.cos(open * 2.1) * unit * 0.025, y0 + tvH * 0.24 + Math.sin(open * 2.1) * unit * 0.025);
  ctx.stroke();

  // Power LED
  ctx.fillStyle = open > 0.05 ? '#22C55E' : '#475569';
  ctx.beginPath();
  ctx.arc(dialX, y0 + tvH * 0.39, unit * 0.01, 0, Math.PI * 2);
  ctx.fill();

  // Speaker grille lines
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  for (let i = 0; i < 6; i++) {
    drawRoundedRectPath(
      ctx,
      dialX - unit * 0.036,
      y0 + tvH * 0.5 + i * unit * 0.034,
      unit * 0.072,
      unit * 0.012,
      3
    );
    ctx.fill();
  }

  // CRT Curved Glass Screen Bezel
  ctx.fillStyle = '#090D16';
  drawRoundedRectPath(ctx, sx - unit * 0.01, sy - unit * 0.01, screenW + unit * 0.02, screenH + unit * 0.02, unit * 0.032);
  ctx.fill();

  ctx.save();
  drawRoundedRectPath(ctx, sx, sy, screenW, screenH, unit * 0.026);
  ctx.clip();

  ctx.fillStyle = '#05070E';
  ctx.fillRect(sx, sy, screenW, screenH);

  if (beamX > 0.02) {
    const bw = screenW * beamX;
    const bh = Math.max(4, screenH * beamY);
    const bx = sx + (screenW - bw) * 0.5;
    const by = sy + (screenH - bh) * 0.5;

    if (beamY > 0.04) {
      const srcCanvas = prepareMediaSourceBuffer(
        860,
        540,
        opts.primaryMedia ?? null,
        config.mediaFit,
        config.mediaZoom,
        config.mediaPanX,
        config.mediaPanY,
        mediaTime,
        config.accentColor,
        config.titleText,
        config.subtitleText
      );
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, bw, bh);
      ctx.clip();
      ctx.drawImage(srcCanvas, sx, sy, screenW, screenH);
      ctx.restore();
    }

    // White CRT flash pulse during turn-on
    if (open < 0.72) {
      const flash = Math.sin((open / 0.72) * Math.PI);
      ctx.fillStyle = `rgba(255,255,255,${(flash * 0.85).toFixed(3)})`;
      ctx.fillRect(bx, by, bw, Math.max(6, bh * (1 - beamY * 0.7)));
    }

    // Subtle scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let ly = sy; ly < sy + screenH; ly += 6) {
      ctx.fillRect(sx, ly, screenW, 2);
    }
  }
  ctx.restore();

  drawScreenGlare(
    ctx,
    { x: sx, y: sy },
    { x: sx + screenW, y: sy },
    { x: sx + screenW, y: sy + screenH },
    { x: sx, y: sy + screenH },
    config.screenGlare,
    mediaTime
  );
}

/** 8. ENVELOPE REVEAL: Top flap unseals & swings open, crisp media card slides upward out of pocket */
function drawEnvelopeObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const envW = unit * 0.82;
  const envH = unit * 0.48;
  const baseY = cy + unit * 0.14;
  const x0 = cx - envW * 0.5;
  const y0 = baseY - envH * 0.5;

  const flapT = clamp(open / 0.45, 0, 1);
  const slideT = clamp((open - 0.32) / 0.68, 0, 1);

  drawFloorShadow(ctx, cx, y0 + envH + unit * 0.04, envW * 0.56, unit * 0.06, config.dropShadow);

  // Envelope back interior
  ctx.fillStyle = pal.bodyDark;
  drawRoundedRectPath(ctx, x0, y0, envW, envH, unit * 0.018);
  ctx.fill();

  // Open top flap BEHIND the rising card once past 90°
  const flapAngle = flapT * Math.PI;
  const flapTipY = y0 + Math.cos(flapAngle) * (envH * 0.56);
  if (flapAngle >= Math.PI * 0.5) {
    ctx.fillStyle = pal.bodyMain;
    drawPolyPath(ctx, [
      { x: x0, y: y0 + 2 },
      { x: x0 + envW, y: y0 + 2 },
      { x: cx, y: flapTipY },
    ]);
    ctx.fill();
  }

  // --- RISING PHOTO / VIDEO CARD SLIDING OUT OF ENVELOPE ---
  const cardW = envW * 0.88;
  const cardH = cardW / (16 / 10);
  const cardY = lerp(y0 + envH * 0.12, y0 - cardH * 0.62, slideT);
  const cardX = cx - cardW * 0.5;

  // Clip card so it stays inside the bottom of the envelope pocket
  ctx.save();
  ctx.beginPath();
  ctx.rect(cardX - 30, cardY - 30, cardW + 60, y0 + envH - cardY + 25);
  ctx.clip();

  // White matte photo card border
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, unit * 0.016);
  ctx.fill();

  const pad = unit * 0.02;
  const srcCanvas = prepareMediaSourceBuffer(
    880,
    550,
    opts.primaryMedia ?? null,
    config.mediaFit,
    config.mediaZoom,
    config.mediaPanX,
    config.mediaPanY,
    mediaTime,
    config.accentColor,
    config.titleText,
    config.subtitleText
  );
  ctx.save();
  drawRoundedRectPath(ctx, cardX + pad, cardY + pad, cardW - pad * 2, cardH - pad * 2, unit * 0.008);
  ctx.clip();
  ctx.drawImage(srcCanvas, cardX + pad, cardY + pad, cardW - pad * 2, cardH - pad * 2);
  ctx.restore();
  ctx.restore();

  // Envelope front pocket triangles
  const pktGrad = ctx.createLinearGradient(x0, y0, x0, y0 + envH);
  pktGrad.addColorStop(0, pal.bodyLight);
  pktGrad.addColorStop(1, pal.bodyMain);
  ctx.fillStyle = pktGrad;
  drawPolyPath(ctx, [
    { x: x0, y: y0 },
    { x: cx, y: y0 + envH * 0.55 },
    { x: x0, y: y0 + envH },
  ]);
  ctx.fill();
  drawPolyPath(ctx, [
    { x: x0 + envW, y: y0 },
    { x: cx, y: y0 + envH * 0.55 },
    { x: x0 + envW, y: y0 + envH },
  ]);
  ctx.fill();

  ctx.fillStyle = pal.bodyMain;
  drawPolyPath(ctx, [
    { x: x0, y: y0 + envH },
    { x: cx, y: y0 + envH * 0.45 },
    { x: x0 + envW, y: y0 + envH },
  ]);
  ctx.fill();

  // Sealed front flap when < 90°
  if (flapAngle < Math.PI * 0.5) {
    ctx.fillStyle = pal.bodyLight;
    drawPolyPath(ctx, [
      { x: x0, y: y0 },
      { x: x0 + envW, y: y0 },
      { x: cx, y: flapTipY },
    ]);
    ctx.fill();

    // Wax seal button on closed flap
    ctx.fillStyle = config.accentColor;
    ctx.beginPath();
    ctx.arc(cx, flapTipY - unit * 0.015, unit * 0.034, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Helper: determines newspaper sheet fill, stack edge, border, and ink colors based on preset or user paperBgMode */
function resolveNewspaperPalette(
  config: ObjectRevealConfig,
  defaultPaper: string,
  defaultStack: string,
  defaultBorder: string,
  defaultInk: string,
  defaultSubInk: string
): {
  transparentPaper: boolean;
  paper: string;
  stack: string;
  border: string;
  ink: string;
  subInk: string;
  lineColor: string;
} {
  const mode = config.paperBgMode || 'preset';
  if (mode === 'transparent') {
    const darkScene = config.bgMode === 'dark' || config.bgMode === 'gradient';
    return {
      transparentPaper: true,
      paper: 'rgba(255,255,255,0)',
      stack: 'rgba(0,0,0,0)',
      border: darkScene ? 'rgba(248,250,252,0.55)' : 'rgba(15,23,42,0.45)',
      ink: darkScene ? '#F8FAFC' : '#0F172A',
      subInk: darkScene ? '#CBD5E1' : '#475569',
      lineColor: darkScene ? 'rgba(248,250,252,0.28)' : 'rgba(15,23,42,0.22)',
    };
  }
  if (mode === 'color') {
    const hex = config.paperBgColor || '#F6F1E6';
    // Estimate luminance to pick crisp contrasting ink
    const r = parseInt(hex.slice(1, 3), 16) || 240;
    const g = parseInt(hex.slice(3, 5), 16) || 240;
    const b = parseInt(hex.slice(5, 7), 16) || 240;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const isDark = lum < 0.45;
    return {
      transparentPaper: false,
      paper: hex,
      stack: isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.16)',
      border: isDark ? 'rgba(255,255,255,0.24)' : 'rgba(15,23,42,0.28)',
      ink: isDark ? '#F8FAFC' : '#18181B',
      subInk: isDark ? '#CBD5E1' : '#52525B',
      lineColor: isDark ? 'rgba(248,250,252,0.22)' : 'rgba(24,24,27,0.22)',
    };
  }
  return {
    transparentPaper: false,
    paper: defaultPaper,
    stack: defaultStack,
    border: defaultBorder,
    ink: defaultInk,
    subInk: defaultSubInk,
    lineColor: 'rgba(28, 25, 23, 0.22)',
  };
}

/** 9A. CLASSIC BROADSHEET, TABLOID, VINTAGE GAZETTE, FINANCIAL PRESS & MODERN PRESS */
function drawNewspaperObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const variant = config.objectId;
  const foldT = clamp(open, 0, 1);

  if (variant === 'newspaper-spread') {
    drawDoubleSpreadNewspaper(ctx, cx, cy, unit, open, config, mediaTime, opts);
    return;
  }

  let paperW = unit * 0.9;
  let paperH = unit * 0.74;
  let defaultPaper = '#F6F1E6';
  let defaultStack = '#D6CEBD';
  let defaultBorder = '#C9BFA9';
  let defaultInk = '#1C1917';
  let defaultSubInk = '#57534E';

  if (variant === 'newspaper-tabloid') {
    paperW = unit * 0.84;
    paperH = unit * 0.82;
    defaultPaper = '#F8FAFC';
    defaultStack = '#CBD5E1';
    defaultBorder = '#94A3B8';
    defaultInk = '#0F172A';
    defaultSubInk = '#475569';
  } else if (variant === 'newspaper-vintage') {
    paperW = unit * 0.88;
    paperH = unit * 0.78;
    defaultPaper = '#E9D9B8';
    defaultStack = '#C2AD84';
    defaultBorder = '#8C7248';
    defaultInk = '#2B1F14';
    defaultSubInk = '#5E4932';
  } else if (variant === 'newspaper-financial') {
    paperW = unit * 0.92;
    paperH = unit * 0.74;
    defaultPaper = '#F5D6C3';
    defaultStack = '#D9B199';
    defaultBorder = '#C19277';
    defaultInk = '#231815';
    defaultSubInk = '#6B4B3E';
  } else if (variant === 'newspaper-modern') {
    paperW = unit * 0.92;
    paperH = unit * 0.76;
    defaultPaper = '#FFFFFF';
    defaultStack = '#E2E8F0';
    defaultBorder = '#CBD5E1';
    defaultInk = '#09090B';
    defaultSubInk = '#52525B';
  }

  const pal = resolveNewspaperPalette(
    config,
    defaultPaper,
    defaultStack,
    defaultBorder,
    defaultInk,
    defaultSubInk
  );

  // Entry animation choreography per newspaper style
  let scaleX = lerp(0.52, 1, foldT);
  let scaleY = lerp(0.58, 1, clamp(foldT * 1.15, 0, 1));
  let rot = lerp(-0.14, 0, foldT);

  if (variant === 'newspaper-tabloid') {
    // Classic documentary spinning newspaper slam-in!
    scaleX = lerp(0.22, 1, foldT);
    scaleY = lerp(0.22, 1, foldT);
    rot = lerp(-Math.PI * 1.4, 0, foldT);
  } else if (variant === 'newspaper-vintage') {
    scaleX = lerp(0.45, 1, foldT);
    scaleY = lerp(0.85, 1, foldT);
    rot = lerp(0.08, 0, foldT);
  } else if (variant === 'newspaper-modern') {
    scaleX = lerp(0.82, 1, foldT);
    scaleY = lerp(0.75, 1, foldT);
    rot = lerp(-0.04, 0, foldT);
  }

  if (!pal.transparentPaper) {
    drawFloorShadow(
      ctx,
      cx,
      cy + paperH * 0.52 * scaleY,
      paperW * 0.56 * scaleX,
      unit * 0.06,
      config.dropShadow
    );
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scaleX, scaleY);

  const x0 = -paperW * 0.5;
  const y0 = -paperH * 0.5;
  const pad = paperW * 0.046;

  // Sheet stack & paper body (skipped when paperBgMode === 'transparent')
  if (!pal.transparentPaper) {
    ctx.fillStyle = pal.stack;
    drawRoundedRectPath(ctx, x0 + 9, y0 + 9, paperW, paperH, 6);
    ctx.fill();

    ctx.fillStyle = pal.paper;
    drawRoundedRectPath(ctx, x0, y0, paperW, paperH, 6);
    ctx.fill();

    // Vintage sepia edge vignette texture
    if (variant === 'newspaper-vintage' && config.paperBgMode === 'preset') {
      const vig = ctx.createRadialGradient(0, 0, paperW * 0.2, 0, 0, paperW * 0.68);
      vig.addColorStop(0, 'rgba(139, 98, 43, 0)');
      vig.addColorStop(1, 'rgba(92, 61, 24, 0.26)');
      ctx.fillStyle = vig;
      drawRoundedRectPath(ctx, x0, y0, paperW, paperH, 6);
      ctx.fill();
    }

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, x0, y0, paperW, paperH, 6);
    ctx.stroke();
  } else {
    // Crisp editorial frame outline when sheet is transparent
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, x0, y0, paperW, paperH, 6);
    ctx.stroke();
  }

  // --- HEADER / MASTHEAD PER NEWSPAPER VARIANT ---
  let mediaTop = y0 + pad * 3.3;
  let mediaH = paperH * 0.54;
  let mediaX = x0 + pad;
  let mediaW = paperW - pad * 2;

  if (variant === 'newspaper-tabloid') {
    // Bold Red & Black Breaking News Banner
    const banH = paperH * 0.145;
    ctx.fillStyle = config.accentColor === '#3B82F6' ? '#DC2626' : config.accentColor;
    ctx.fillRect(x0 + pad, y0 + pad * 0.7, paperW - pad * 2, banH);

    if (config.showTextLabel) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(paperW * 0.068)}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        (config.titleText || 'BREAKING NEWS').toUpperCase(),
        0,
        y0 + pad * 0.7 + banH * 0.52
      );
    }

    ctx.fillStyle = pal.ink;
    ctx.fillRect(x0 + pad, y0 + pad * 0.7 + banH + 6, paperW - pad * 2, 4);

    if (config.showTextLabel) {
      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${Math.round(paperW * 0.025)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        (config.subtitleText || 'EXCLUSIVE INVESTIGATION · WORLD REPORT').toUpperCase(),
        0,
        y0 + pad * 0.7 + banH + 15
      );
    }

    mediaTop = y0 + pad * 0.7 + banH + paperH * 0.065;
    mediaH = paperH * 0.56;
    mediaW = (paperW - pad * 2) * 0.72;

    // Right sidebar scoop column beside the video!
    const sbX = mediaX + mediaW + pad * 0.45;
    const sbW = paperW - pad * 2 - mediaW - pad * 0.45;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(sbX, mediaTop, sbW, paperH * 0.055);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(paperW * 0.019)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOP SCOOP', sbX + sbW * 0.5, mediaTop + paperH * 0.028);

    ctx.fillStyle = pal.lineColor;
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(
        sbX,
        mediaTop + paperH * 0.08 + i * paperH * 0.052,
        sbW * (i % 3 === 2 ? 0.68 : 0.95),
        Math.max(4, paperH * 0.015)
      );
    }
  } else if (variant === 'newspaper-vintage') {
    // Ornate double-ruled vintage border inside sheet
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x0 + pad * 0.6, y0 + pad * 0.6, paperW - pad * 1.2, paperH - pad * 1.2);
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + pad * 0.78, y0 + pad * 0.78, paperW - pad * 1.56, paperH - pad * 1.56);

    if (config.showTextLabel) {
      ctx.fillStyle = pal.ink;
      ctx.font = `900 ${Math.round(paperW * 0.056)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText((config.titleText || 'THE ARCHIVE GAZETTE').toUpperCase(), 0, y0 + pad * 1.15);

      ctx.fillRect(x0 + pad * 1.1, y0 + pad * 2.55, paperW - pad * 2.2, 2);
      ctx.fillRect(x0 + pad * 1.1, y0 + pad * 2.7, paperW - pad * 2.2, 1);

      ctx.fillStyle = pal.subInk;
      ctx.font = `700 ${Math.round(paperW * 0.02)}px Georgia, serif`;
      ctx.fillText(
        config.subtitleText || 'VOL. XLII · HISTORICAL EDITION · 1924',
        0,
        y0 + pad * 2.86
      );
    }

    mediaX = x0 + pad * 1.15;
    mediaW = paperW - pad * 2.3;
    mediaTop = y0 + pad * 3.6;
    mediaH = paperH * 0.51;
  } else if (variant === 'newspaper-financial') {
    // Financial Times Masthead + Live Market Ticker Strip
    if (config.showTextLabel) {
      ctx.fillStyle = pal.ink;
      ctx.font = `900 ${Math.round(paperW * 0.05)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        (config.titleText || 'FINANCIAL TIMES REVIEW').toUpperCase(),
        0,
        y0 + pad * 0.65
      );
    }

    // Dark Market Ticker Strip
    const tickY = y0 + pad * 2.05;
    const tickH = paperH * 0.055;
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(x0 + pad, tickY, paperW - pad * 2, tickH);

    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 ${Math.round(paperW * 0.019)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'MARKETS  ▲ S&P +1.8%   ▲ NASDAQ +2.9%   ▲ GOLD $2,640   ● LIVE REPORT',
      0,
      tickY + tickH * 0.52
    );

    mediaTop = tickY + tickH + pad * 0.45;
    mediaH = paperH * 0.57;
  } else if (variant === 'newspaper-modern') {
    // Crisp Swiss Modern Editorial Header + Giant Full-Width Hero Video
    if (config.showTextLabel) {
      ctx.fillStyle = pal.ink;
      ctx.font = `900 ${Math.round(paperW * 0.052)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText((config.titleText || 'THE MODERN DISPATCH').toUpperCase(), x0 + pad, y0 + pad * 0.65);

      ctx.fillStyle = config.accentColor;
      ctx.fillRect(x0 + pad, y0 + pad * 1.95, paperW * 0.16, 4);

      ctx.fillStyle = pal.subInk;
      ctx.font = `600 ${Math.round(paperW * 0.02)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.fillText(config.subtitleText || 'SPECIAL REPORT', x0 + paperW - pad, y0 + pad * 1.15);
    }

    mediaTop = y0 + pad * 2.35;
    mediaH = paperH * 0.66;
  } else {
    // Default Classic Broadsheet
    if (config.showTextLabel) {
      ctx.fillStyle = pal.ink;
      ctx.font = `900 ${Math.round(paperW * 0.054)}px "Plus Jakarta Sans", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText((config.titleText || 'THE DAILY CHRONICLE').toUpperCase(), 0, y0 + pad * 0.7);

      ctx.fillRect(x0 + pad, y0 + pad * 2.1, paperW - pad * 2, 3);
      ctx.fillRect(x0 + pad, y0 + pad * 2.3, paperW - pad * 2, 1);

      ctx.fillStyle = pal.subInk;
      ctx.font = `700 ${Math.round(paperW * 0.021)}px "JetBrains Mono", monospace`;
      ctx.fillText(config.subtitleText || 'SPECIAL EDITION · BREAKING REPORT', 0, y0 + pad * 2.48);
    }
    mediaTop = y0 + pad * 3.25;
    mediaH = paperH * 0.54;
  }

  // --- LIVE VIDEO / IMAGE HERO BOX INSIDE NEWSPAPER ---
  const srcCanvas = prepareMediaSourceBuffer(
    960,
    580,
    opts.primaryMedia ?? null,
    config.mediaFit,
    config.mediaZoom,
    config.mediaPanX,
    config.mediaPanY,
    mediaTime,
    config.accentColor,
    config.titleText,
    config.subtitleText
  );
  ctx.drawImage(srcCanvas, mediaX, mediaTop, mediaW, mediaH);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = Math.max(1.5, unit * 0.0028);
  ctx.strokeRect(mediaX, mediaTop, mediaW, mediaH);

  // --- EDITORIAL COLUMNS BELOW MEDIA BOX ---
  const colY = mediaTop + mediaH + pad * 0.45;
  const remainH = y0 + paperH - pad * 0.7 - colY;
  if (remainH > unit * 0.03) {
    const colCount = variant === 'newspaper-modern' ? 2 : 3;
    const fullRowW = paperW - pad * 2;
    const colW = (fullRowW - pad * 0.45 * (colCount - 1)) / colCount;
    const lineCount = Math.min(4, Math.max(2, Math.floor(remainH / (unit * 0.022))));
    ctx.fillStyle = pal.lineColor;
    for (let col = 0; col < colCount; col++) {
      const cxCol = x0 + pad + col * (colW + pad * 0.45);
      for (let ln = 0; ln < lineCount; ln++) {
        ctx.fillRect(
          cxCol,
          colY + ln * (remainH / lineCount),
          colW * (ln === lineCount - 1 ? 0.65 : 0.96),
          Math.max(3, unit * 0.009)
        );
      }
    }
  }

  // Center fold crease shadow fading out as newspaper opens flat
  if (!pal.transparentPaper && foldT < 0.95) {
    const creaseAlpha = (1 - foldT) * 0.28;
    const cg = ctx.createLinearGradient(-40, 0, 40, 0);
    cg.addColorStop(0, 'rgba(0,0,0,0)');
    cg.addColorStop(0.5, `rgba(0,0,0,${creaseAlpha.toFixed(3)})`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(-40, y0, 80, paperH);
  }

  ctx.restore();
}

/** 9B. DOUBLE-PAGE OPEN NEWSPAPER SPREAD: 3D center-hinged 2-page broadsheet opening wide */
function drawDoubleSpreadNewspaper(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = resolveNewspaperPalette(
    config,
    '#F5F0E4',
    '#D4CBB8',
    '#B8AE98',
    '#1C1917',
    '#57534E'
  );

  const pageW = unit * 0.52;
  const pageH = unit * 0.7;
  const spineX = lerp(cx - pageW * 0.5, cx, clamp(open, 0, 1));
  const topY = cy - pageH * 0.5;
  const botY = cy + pageH * 0.5;

  if (!pal.transparentPaper) {
    drawFloorShadow(
      ctx,
      cx,
      botY + unit * 0.04,
      lerp(pageW * 0.75, pageW * 1.25, clamp(open, 0, 1)),
      unit * 0.07,
      config.dropShadow
    );
  }

  // --- RIGHT PAGE (Primary Live Video / Image plays inside lead story) ---
  if (!pal.transparentPaper) {
    ctx.fillStyle = pal.stack;
    ctx.fillRect(spineX + 6, topY + 6, pageW, pageH);
    ctx.fillStyle = pal.paper;
    ctx.fillRect(spineX, topY, pageW, pageH);
  }
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(spineX, topY, pageW, pageH);

  const rPad = pageW * 0.07;
  if (open > 0.06) {
    // Right page masthead continuation
    if (config.showTextLabel) {
      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${Math.round(pageW * 0.065)}px Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        (config.subtitleText || 'FEATURE STORY').toUpperCase().slice(0, 26),
        spineX + rPad,
        topY + rPad * 0.75
      );
      ctx.fillRect(spineX + rPad, topY + rPad * 1.9, pageW - rPad * 2, 2);
    }

    const mediaY = topY + rPad * 2.3;
    const mediaW = pageW - rPad * 2;
    const mediaH = pageH * 0.56;
    const srcPrimary = prepareMediaSourceBuffer(
      840,
      620,
      opts.primaryMedia ?? null,
      config.mediaFit,
      config.mediaZoom,
      config.mediaPanX,
      config.mediaPanY,
      mediaTime,
      config.accentColor,
      config.titleText,
      config.subtitleText,
      'primary'
    );
    ctx.drawImage(srcPrimary, spineX + rPad, mediaY, mediaW, mediaH);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(spineX + rPad, mediaY, mediaW, mediaH);

    // Article text lines under right media
    ctx.fillStyle = pal.lineColor;
    for (let ln = 0; ln < 4; ln++) {
      ctx.fillRect(
        spineX + rPad,
        mediaY + mediaH + rPad * 0.55 + ln * unit * 0.022,
        mediaW * (ln === 3 ? 0.65 : 0.96),
        unit * 0.01
      );
    }
  }

  // Spine crease shadow on right page
  if (!pal.transparentPaper) {
    const gR = ctx.createLinearGradient(spineX, cy, spineX + pageW * 0.16, cy);
    gR.addColorStop(0, 'rgba(15,23,42,0.24)');
    gR.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = gR;
    ctx.fillRect(spineX, topY, pageW * 0.16, pageH);
  }

  // --- HINGED LEFT PAGE (Unfolds 0 -> PI around spineX) ---
  const angle = clamp(open, 0, 1) * Math.PI;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const outerX = spineX + cosA * pageW;
  const lift = sinA * unit * 0.085;

  const pTL: Pt = { x: outerX, y: topY - lift };
  const pTR: Pt = { x: spineX, y: topY };
  const pBR: Pt = { x: spineX, y: botY };
  const pBL: Pt = { x: outerX, y: botY + lift };

  if (!pal.transparentPaper) {
    ctx.fillStyle = pal.paper;
    drawPolyPath(ctx, [pTL, pTR, pBR, pBL]);
    ctx.fill();
  }
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  drawPolyPath(ctx, [pTL, pTR, pBR, pBL]);
  ctx.stroke();

  if (cosA < -0.14) {
    // Open left sheet visible!
    const interpL = (u: number, v: number): Pt => ({
      x: lerp(lerp(pTL.x, pTR.x, u), lerp(pBL.x, pBR.x, u), v),
      y: lerp(lerp(pTL.y, pTR.y, u), lerp(pBL.y, pBR.y, u), v),
    });
    const lpTL = interpL(0.07, 0.07);
    const lpTR = interpL(0.93, 0.07);
    const lpBR = interpL(0.93, 0.93);
    const lpBL = interpL(0.07, 0.93);

    const srcSec = prepareMediaSourceBuffer(
      760,
      960,
      opts.secondaryMedia ?? null,
      config.mediaFit,
      1,
      0,
      0,
      mediaTime,
      config.accentColor,
      config.titleText || 'THE WORLD OBSERVER',
      config.subtitleText || 'SUNDAY SPECIAL',
      'secondary'
    );
    drawCanvasInPerspectiveQuad(ctx, srcSec, lpTL, lpTR, lpBR, lpBL, 'vertical', 14);
  } else if (cosA > 0.14 && config.showTextLabel) {
    // Closed folded front newspaper cover before opening
    ctx.save();
    ctx.translate(spineX, topY);
    ctx.transform(cosA, -lift / pageW, 0, 1 + (lift * 2) / pageH, 0, 0);
    ctx.fillStyle = pal.ink;
    ctx.font = `900 ${Math.round(pageW * 0.1)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((config.titleText || 'THE WORLD OBSERVER').slice(0, 18), pageW * 0.5, pageH * 0.24);
    ctx.fillRect(pageW * 0.1, pageH * 0.34, pageW * 0.8, 3);
    ctx.fillStyle = pal.lineColor;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(pageW * 0.1, pageH * (0.42 + i * 0.075), pageW * 0.8, pageH * 0.025);
    }
    ctx.restore();
  }

  // Spine crease line
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(spineX, topY);
  ctx.lineTo(spineX, botY);
  ctx.stroke();
}

/** 10. DIRECTOR MONITOR + CLAPPER SLATE: Clapper snaps shut & reveals live 4K broadcast monitor */
function drawClapperObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const monW = unit * 0.92;
  const monH = monW / (16 / 9);
  const x0 = cx - monW * 0.5;
  const y0 = cy - monH * 0.5 + unit * 0.04;

  const snapT = clamp(open / 0.42, 0, 1);
  const screenPower = clamp((open - 0.35) / 0.45, 0, 1);

  drawFloorShadow(ctx, cx, y0 + monH + unit * 0.055, monW * 0.55, unit * 0.06, config.dropShadow);

  // Rugged broadcast monitor housing
  ctx.fillStyle = '#0F172A';
  drawRoundedRectPath(ctx, x0 - unit * 0.024, y0 - unit * 0.024, monW + unit * 0.048, monH + unit * 0.048, unit * 0.022);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Monitor screen
  ctx.save();
  drawRoundedRectPath(ctx, x0, y0, monW, monH, unit * 0.01);
  ctx.clip();
  ctx.fillStyle = '#020617';
  ctx.fillRect(x0, y0, monW, monH);

  if (screenPower > 0.02) {
    const srcCanvas = prepareMediaSourceBuffer(
      960,
      540,
      opts.primaryMedia ?? null,
      config.mediaFit,
      config.mediaZoom,
      config.mediaPanX,
      config.mediaPanY,
      mediaTime,
      config.accentColor,
      config.titleText,
      config.subtitleText
    );
    ctx.globalAlpha = screenPower;
    ctx.drawImage(srcCanvas, x0, y0, monW, monH);
  }

  // Broadcast REC HUD corners & timecode
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(2, unit * 0.003);
  const brk = unit * 0.036;
  const inset = unit * 0.024;
  // 4 viewfinder corner brackets
  for (const [bx, by, sx, sy] of [
    [x0 + inset, y0 + inset, 1, 1],
    [x0 + monW - inset, y0 + inset, -1, 1],
    [x0 + inset, y0 + monH - inset, 1, -1],
    [x0 + monW - inset, y0 + monH - inset, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(bx + sx * brk, by);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + sy * brk);
    ctx.stroke();
  }

  // Blinking REC dot & scene label
  const blink = Math.floor(mediaTime * 2) % 2 === 0;
  ctx.fillStyle = blink ? '#EF4444' : '#7F1D1D';
  ctx.beginPath();
  ctx.arc(x0 + inset + unit * 0.02, y0 + inset + unit * 0.022, unit * 0.009, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(unit * 0.024)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`REC  ${config.titleText || 'SCENE 04'}`, x0 + inset + unit * 0.038, y0 + inset + unit * 0.022);
  ctx.restore();

  // Hinged black/white cinema clapper stick on top that snaps down!
  const clapBarH = unit * 0.056;
  const clapAngle = lerp(-0.55, 0, snapT);
  ctx.save();
  ctx.translate(x0 - unit * 0.024, y0 - unit * 0.026);
  ctx.rotate(clapAngle);
  ctx.fillStyle = '#0F172A';
  drawRoundedRectPath(ctx, 0, -clapBarH, monW + unit * 0.048, clapBarH, 6);
  ctx.fill();

  ctx.save();
  drawRoundedRectPath(ctx, 0, -clapBarH, monW + unit * 0.048, clapBarH, 6);
  ctx.clip();
  ctx.fillStyle = '#F8FAFC';
  for (let i = 0; i < 8; i++) {
    const sx = i * (monW * 0.14) + unit * 0.02;
    drawPolyPath(ctx, [
      { x: sx, y: -clapBarH },
      { x: sx + monW * 0.065, y: -clapBarH },
      { x: sx + monW * 0.035, y: 0 },
      { x: sx - monW * 0.03, y: 0 },
    ]);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

/** 11. CITY LED BILLBOARD: Architectural steel truss frame lights up tile-by-tile */
function drawBillboardObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const bw = unit * 0.96;
  const bh = bw / (16 / 9);
  const x0 = cx - bw * 0.5;
  const y0 = cy - bh * 0.5 - unit * 0.06;
  const powerT = clamp(open, 0, 1);

  if (powerT > 0.08) {
    drawAmbientScreenGlow(ctx, cx, y0 + bh * 0.5, unit * 0.85, config.accentColor, config.screenGlow * powerT);
  }

  // Steel support pylon & cross truss below billboard
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - unit * 0.055, y0 + bh, unit * 0.11, unit * 0.28);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(cx - unit * 0.02, y0 + bh, unit * 0.04, unit * 0.28);

  // Outer industrial steel frame
  ctx.fillStyle = '#1E293B';
  drawRoundedRectPath(ctx, x0 - unit * 0.024, y0 - unit * 0.024, bw + unit * 0.048, bh + unit * 0.048, 10);
  ctx.fill();

  // Top spotlights
  for (const frac of [0.2, 0.5, 0.8]) {
    const lx = x0 + bw * frac;
    ctx.fillStyle = '#475569';
    ctx.fillRect(lx - 4, y0 - unit * 0.055, 8, unit * 0.034);
    ctx.fillStyle = powerT > 0.3 ? '#FEF08A' : '#64748B';
    ctx.beginPath();
    ctx.arc(lx, y0 - unit * 0.055, unit * 0.012, 0, Math.PI * 2);
    ctx.fill();
  }

  // LED Screen area with tile-by-tile activation
  const srcCanvas = prepareMediaSourceBuffer(
    960,
    540,
    opts.primaryMedia ?? null,
    config.mediaFit,
    config.mediaZoom,
    config.mediaPanX,
    config.mediaPanY,
    mediaTime,
    config.accentColor,
    config.titleText,
    config.subtitleText
  );

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, bw, bh);
  ctx.clip();
  ctx.fillStyle = '#05070D';
  ctx.fillRect(x0, y0, bw, bh);

  const cols = 6;
  const rows = 3;
  const tw = bw / cols;
  const th = bh / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const delay = (idx / (cols * rows)) * 0.65;
      const tileAlpha = clamp((powerT - delay) / 0.35, 0, 1);
      if (tileAlpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = tileAlpha;
      ctx.drawImage(
        srcCanvas,
        (c / cols) * srcCanvas.width,
        (r / rows) * srcCanvas.height,
        srcCanvas.width / cols,
        srcCanvas.height / rows,
        x0 + c * tw,
        y0 + r * th,
        tw + 0.8,
        th + 0.8
      );
      ctx.restore();
    }
  }

  // Subtle LED panel seams
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1;
  for (let c = 1; c < cols; c++) {
    ctx.beginPath();
    ctx.moveTo(x0 + c * tw, y0);
    ctx.lineTo(x0 + c * tw, y0 + bh);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    ctx.beginPath();
    ctx.moveTo(x0, y0 + r * th);
    ctx.lineTo(x0 + bw, y0 + r * th);
    ctx.stroke();
  }
  ctx.restore();
}

/** 12. POLAROID PRINT EJECT: Classic instant photo ejects downward & develops into crisp live video/image */
function drawPolaroidObject(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  open: number,
  config: ObjectRevealConfig,
  mediaTime: number,
  opts: ObjectRevealRenderOptions
) {
  const pal = OBJECT_FINISH_PALETTES[config.finish];
  const ejectT = clamp(open / 0.55, 0, 1);
  const devT = clamp((open - 0.25) / 0.75, 0, 1);

  const cardW = unit * 0.56;
  const cardH = unit * 0.68;
  const slotY = cy - unit * 0.34;
  const cardY = lerp(slotY - cardH * 0.85, cy - cardH * 0.42, ejectT);
  const cardX = cx - cardW * 0.5;

  drawFloorShadow(
    ctx,
    cx,
    cardY + cardH + unit * 0.035,
    cardW * 0.54,
    unit * 0.045,
    config.dropShadow * ejectT
  );

  // Clip card below camera ejection slot
  ctx.save();
  ctx.beginPath();
  ctx.rect(cardX - 40, slotY, cardW + 80, cardH + unit * 0.5);
  ctx.clip();

  // White Polaroid card
  ctx.fillStyle = '#FAFAF9';
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 6);
  ctx.fill();
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Square photo window
  const pad = cardW * 0.068;
  const pw = cardW - pad * 2;
  const ph = pw;
  const px = cardX + pad;
  const py = cardY + pad;

  const srcCanvas = prepareMediaSourceBuffer(
    760,
    760,
    opts.primaryMedia ?? null,
    config.mediaFit,
    config.mediaZoom,
    config.mediaPanX,
    config.mediaPanY,
    mediaTime,
    config.accentColor,
    config.titleText,
    config.subtitleText
  );

  ctx.save();
  ctx.fillStyle = '#132026';
  ctx.fillRect(px, py, pw, ph);
  ctx.globalAlpha = clamp(devT, 0, 1);
  ctx.drawImage(srcCanvas, px, py, pw, ph);
  ctx.restore();

  // Handwritten caption at bottom white margin
  if (config.showTextLabel) {
    ctx.fillStyle = '#1C1917';
    ctx.font = `700 ${Math.round(cardW * 0.062)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.titleText || 'MEMORIES · 2026', cx, py + ph + (cardH - pad - ph) * 0.52);
  }
  ctx.restore();

  // Sleek camera printer slot bar at top (fades out once fully ejected)
  const slotAlpha = clamp(1 - Math.max(0, (open - 0.72) / 0.28), 0.15, 1);
  ctx.save();
  ctx.globalAlpha = slotAlpha;
  const barW = cardW * 1.18;
  const barH = unit * 0.078;
  ctx.fillStyle = pal.bodyMain;
  drawRoundedRectPath(ctx, cx - barW * 0.5, slotY - barH, barW, barH, unit * 0.018);
  ctx.fill();
  ctx.fillStyle = '#090D16';
  drawRoundedRectPath(ctx, cx - cardW * 0.52, slotY - unit * 0.016, cardW * 1.04, unit * 0.018, 4);
  ctx.fill();
  ctx.restore();
}

/* ============================================================================
   MAIN UNIFIED FRAME RENDERER
   ============================================================================ */

export function renderObjectRevealFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: ObjectRevealConfig,
  timeSec: number,
  opts: ObjectRevealRenderOptions = {}
) {
  ctx.clearRect(0, 0, w, h);

  // 1. Background
  if (config.bgMode === 'dark') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    g.addColorStop(0, '#1E293B');
    g.addColorStop(1, '#070B14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (config.bgMode === 'light') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (config.bgMode === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, config.bgGradientA);
    g.addColorStop(1, config.bgGradientB);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (config.bgMode === 'chroma') {
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(0, 0, w, h);
  } else if (config.bgMode === 'solid') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, w, h);
  } else if (config.bgMode === 'image' && opts.bgImage) {
    const iw = opts.bgImage.naturalWidth || w;
    const ih = opts.bgImage.naturalHeight || h;
    const sc = Math.max(w / iw, h / ih);
    ctx.drawImage(opts.bgImage, (w - iw * sc) * 0.5, (h - ih * sc) * 0.5, iw * sc, ih * sc);
  }

  // 2. Compute opening & camera choreography
  const { easedOpen, mediaPlayTime } = computeOpenProgress(config, timeSec);
  const normT = clamp(timeSec / Math.max(0.5, config.duration), 0, 1);
  const meta = getObjectRevealMeta(config.objectId);

  const baseUnit = Math.min(w, h) * 0.88;
  const autoFillScale = Math.max(
    w / Math.max(1, baseUnit * meta.baseRatioW),
    h / Math.max(1, baseUnit * meta.baseRatioH)
  );

  let camScale = config.fullScreenFill ? autoFillScale : config.objectScale;
  let camShiftX = (config.offsetX ?? 0) * w;
  let camShiftY = (config.offsetY ?? 0) * h;
  let camRot = 0;

  if (config.cameraMotion === 'push-in') {
    camScale *= lerp(0.95, 1.07, normT);
  } else if (config.cameraMotion === 'orbit-3d') {
    camScale *= 1 + 0.025 * Math.sin(timeSec * 1.1);
    camShiftX += Math.sin(timeSec * 0.9) * w * 0.016;
    camShiftY += Math.cos(timeSec * 0.75) * h * 0.012;
    camRot = Math.sin(timeSec * 0.7) * 0.02;
  } else if (config.cameraMotion === 'zoom-into-screen') {
    const zoomPhase = clamp((normT - 0.62) / 0.38, 0, 1);
    const zEase = zoomPhase * zoomPhase * (3 - 2 * zoomPhase);
    camScale *= lerp(0.96, 1.85, zEase);
    camShiftY += lerp(0, h * 0.08, zEase);
  }

  const unit = baseUnit * camScale;
  const cx = w * 0.5 + camShiftX;
  const cy = h * 0.5 + camShiftY;

  ctx.save();
  if (Math.abs(camRot) > 0.0001) {
    ctx.translate(cx, cy);
    ctx.rotate(camRot);
    ctx.translate(-cx, -cy);
  }

  // 3. Draw selected 3D opening object
  switch (config.objectId) {
    case 'laptop':
      drawLaptopObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'desktop':
      drawDesktopObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'book':
      drawBookObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'phone':
      drawPhoneObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'tablet':
      drawTabletObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'foldable':
      drawFoldableObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'tv':
      drawTvObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'envelope':
      drawEnvelopeObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'newspaper':
    case 'newspaper-tabloid':
    case 'newspaper-vintage':
    case 'newspaper-spread':
    case 'newspaper-financial':
    case 'newspaper-modern':
      drawNewspaperObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'clapper':
      drawClapperObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'billboard':
      drawBillboardObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
    case 'polaroid':
      drawPolaroidObject(ctx, cx, cy, unit, easedOpen, config, mediaPlayTime, opts);
      break;
  }

  ctx.restore();

  // 4. Interactive bounding box & resize handle (never drawn during video export/recording)
  const boxW = unit * meta.baseRatioW;
  const boxH = unit * meta.baseRatioH;
  const bx = cx - boxW * 0.5;
  const by = cy - boxH * 0.5;
  const s = Math.min(w, h) / 1080;
  const handleX = clamp(bx + boxW, 24 * s, w - 24 * s);
  const handleY = clamp(by + boxH, 24 * s, h - 24 * s);
  const handleR = 26 * s;

  if (opts.hitBoxOut) {
    opts.hitBoxOut.current = {
      x: bx,
      y: by,
      w: boxW,
      h: boxH,
      cx,
      cy,
      handleX,
      handleY,
      handleR,
    };
  }

  if (!opts.isRecording && opts.showManipulator) {
    ctx.save();
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.85)';
    ctx.lineWidth = 2.5 * s;
    ctx.setLineDash([10 * s, 7 * s]);
    ctx.strokeRect(
      clamp(bx, 4 * s, w - 8 * s),
      clamp(by, 4 * s, h - 8 * s),
      Math.min(boxW, w - 8 * s),
      Math.min(boxH, h - 8 * s)
    );
    ctx.setLineDash([]);

    // Blue corner resize handle
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.arc(handleX, handleY, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner blue dot
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(handleX, handleY, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Syncs an HTMLVideoElement inside an Opening Object to a given local timeline time */
export function syncObjectRevealVideo(
  video: HTMLVideoElement | null | undefined,
  config: ObjectRevealConfig,
  localTime: number,
  isPlaying: boolean
) {
  if (!video || !(video instanceof HTMLVideoElement)) return;
  const nat = Math.max(0.2, video.duration || 10);
  const playT = Math.max(0, localTime - config.startDelay) * config.videoSpeed;
  const raw = config.videoTrimStart + playT;
  const target = config.videoLoop ? raw % nat : clamp(raw, 0, Math.max(0.05, nat - 0.04));

  video.playbackRate = config.videoSpeed;
  video.loop = config.videoLoop;

  if (isPlaying && localTime >= config.startDelay) {
    if (Math.abs(video.currentTime - target) > 0.28) {
      try {
        video.currentTime = target;
      } catch {
        // ignore seek race
      }
    }
    if (video.paused) {
      video.play().catch(() => {});
    }
  } else {
    if (!video.paused) video.pause();
    if (Math.abs(video.currentTime - target) > 0.08) {
      try {
        video.currentTime = target;
      } catch {
        // ignore
      }
    }
  }
}

/** Records a crisp Full-HD WebM video of the opening object animation */
export async function recordObjectRevealVideo(
  config: ObjectRevealConfig,
  opts: ObjectRevealRenderOptions,
  onProgress?: (pct: number) => void
): Promise<ObjectRevealExportResult> {
  const { width, height } = getObjectRevealCanvasSize(config.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create 2D canvas context');

  const stream = canvas.captureStream(30);
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType =
    candidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 10_000_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const primaryVid = opts.primaryMedia instanceof HTMLVideoElement ? opts.primaryMedia : null;
  if (primaryVid) {
    primaryVid.muted = true;
    try {
      primaryVid.currentTime = config.videoTrimStart;
    } catch {
      // ignore
    }
  }

  return new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Recording failed'));
    recorder.onstop = () => {
      if (primaryVid && !primaryVid.paused) primaryVid.pause();
      const blob = new Blob(chunks, { type: mimeType });
      resolve({
        blob,
        filename: `object-reveal-${config.objectId}-${config.aspect.replace(':', 'x')}.webm`,
        mimeType,
        durationSec: config.duration,
      });
    };

    recorder.start(100);
    const totalMs = Math.max(1000, config.duration * 1000);
    const startTs = performance.now();

    const step = (now: number) => {
      const elapsedMs = now - startTs;
      const tSec = Math.min(config.duration, elapsedMs / 1000);
      if (primaryVid) {
        syncObjectRevealVideo(primaryVid, config, tSec, true);
      }
      renderObjectRevealFrame(ctx, width, height, config, tSec, {
        ...opts,
        isRecording: true,
      });
      onProgress?.(Math.min(99, Math.round((elapsedMs / totalMs) * 100)));

      if (elapsedMs < totalMs) {
        requestAnimationFrame(step);
      } else {
        onProgress?.(100);
        setTimeout(() => recorder.stop(), 80);
      }
    };

    requestAnimationFrame(step);
  });
}
