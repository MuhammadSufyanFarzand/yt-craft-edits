import {
  TEXT_MASK_FONT_OPTIONS,
  TextMaskAspect,
  TextMaskConfig,
  TextMaskDemoSceneId,
  TextMaskEasing,
} from '../types/textMask';
import { exportSmoothCanvasVideo, seekVideoExact } from './smoothVideoExporter';

export type TextMaskMediaSource = HTMLImageElement | HTMLVideoElement | null;

export interface TextMaskRenderOptions {
  media?: TextMaskMediaSource;
  isRecording?: boolean;
  showFocusCrosshair?: boolean;
}

export function getTextMaskCanvasSize(aspect: TextMaskAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  if (aspect === '1:1') return { width: 1080, height: 1080 };
  return { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function applyEasing(t: number, easing: TextMaskEasing): number {
  const x = clamp(t, 0, 1);
  if (easing === 'smooth-cubic') {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  if (easing === 'snappy-expo') {
    if (x === 0) return 0;
    if (x === 1) return 1;
    return x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
  }
  if (easing === 'elastic-pop') {
    const c1 = 1.35;
    const c3 = c1 + 1;
    return x < 0.5
      ? (Math.pow(2 * x, 2) * ((c3 + 1) * 2 * x - c3)) / 2
      : 1 - Math.pow(1 - x, 3) * (1 - Math.sin(x * Math.PI) * 0.2);
  }
  // Default 'cinematic-exp': gentle start into dramatic acceleration, smooth landing
  return x < 0.5
    ? 0.5 * Math.pow(2 * x, 2.35)
    : 1 - 0.5 * Math.pow(2 * (1 - x), 1.9);
}

/**
 * Evaluates normalized zoom progress p in [0..1] for the given timestamp:
 * - p = 0.0 -> Full readable Text Mask (image visible inside text)
 * - p = 1.0 -> Zoomed all the way through text into Full-Screen Image
 */
export function evaluateTextMaskProgress(config: TextMaskConfig, time: number): {
  zoomProgress: number;
  phaseLabel: 'text' | 'zooming-out' | 'image' | 'zooming-in';
} {
  const dur = Math.max(1.5, config.duration);
  const u = clamp(time / dur, 0, 1);
  const holdS = clamp(config.holdStartRatio, 0.02, 0.35);
  const holdE = clamp(config.holdEndRatio, 0.02, 0.35);

  if (config.mode === 'text-out') {
    if (u <= holdS) return { zoomProgress: 0, phaseLabel: 'text' };
    if (u >= 1 - holdE) return { zoomProgress: 1, phaseLabel: 'image' };
    const span = Math.max(0.05, 1 - holdS - holdE);
    const p = applyEasing((u - holdS) / span, config.easing);
    return { zoomProgress: p, phaseLabel: 'zooming-out' };
  }

  if (config.mode === 'text-in') {
    if (u <= holdS) return { zoomProgress: 1, phaseLabel: 'image' };
    if (u >= 1 - holdE) return { zoomProgress: 0, phaseLabel: 'text' };
    const span = Math.max(0.05, 1 - holdS - holdE);
    const p = 1 - applyEasing((u - holdS) / span, config.easing);
    return { zoomProgress: p, phaseLabel: 'zooming-in' };
  }

  if (config.mode === 'out-then-in') {
    // Text -> Zoom Out to Image -> Hold Image -> Zoom Back Into Text
    const holdStart = Math.min(0.18, holdS * 0.85);
    const holdMid = 0.22;
    const holdEnd = Math.min(0.18, holdE * 0.85);
    const legSpan = Math.max(0.12, (1 - holdStart - holdMid - holdEnd) * 0.5);

    const t1 = holdStart;
    const t2 = t1 + legSpan;
    const t3 = t2 + holdMid;
    const t4 = t3 + legSpan;

    if (u <= t1) return { zoomProgress: 0, phaseLabel: 'text' };
    if (u < t2) {
      return {
        zoomProgress: applyEasing((u - t1) / legSpan, config.easing),
        phaseLabel: 'zooming-out',
      };
    }
    if (u <= t3) return { zoomProgress: 1, phaseLabel: 'image' };
    if (u < t4) {
      return {
        zoomProgress: 1 - applyEasing((u - t3) / legSpan, config.easing),
        phaseLabel: 'zooming-in',
      };
    }
    return { zoomProgress: 0, phaseLabel: 'text' };
  }

  // 'in-then-out': Full Image -> Shrink into Text -> Hold Text -> Zoom Back Out to Full Image
  const holdStart = Math.min(0.18, holdS * 0.85);
  const holdMid = 0.22;
  const holdEnd = Math.min(0.18, holdE * 0.85);
  const legSpan = Math.max(0.12, (1 - holdStart - holdMid - holdEnd) * 0.5);

  const t1 = holdStart;
  const t2 = t1 + legSpan;
  const t3 = t2 + holdMid;
  const t4 = t3 + legSpan;

  if (u <= t1) return { zoomProgress: 1, phaseLabel: 'image' };
  if (u < t2) {
    return {
      zoomProgress: 1 - applyEasing((u - t1) / legSpan, config.easing),
      phaseLabel: 'zooming-in',
    };
  }
  if (u <= t3) return { zoomProgress: 0, phaseLabel: 'text' };
  if (u < t4) {
    return {
      zoomProgress: applyEasing((u - t3) / legSpan, config.easing),
      phaseLabel: 'zooming-out',
    };
  }
  return { zoomProgress: 1, phaseLabel: 'image' };
}

function getFontOption(id: TextMaskConfig['fontFamily']) {
  return (
    TEXT_MASK_FONT_OPTIONS.find((f) => f.id === id) ?? TEXT_MASK_FONT_OPTIONS[0]
  );
}

function buildCanvasFont(id: TextMaskConfig['fontFamily'], fontSize: number): string {
  const opt = getFontOption(id);
  return `${opt.weight} ${Math.round(fontSize)}px ${opt.cssFamily}`;
}

function containsArabicOrUrdu(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function computeTextMetrics(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: TextMaskConfig
): { lines: string[]; fontSize: number; lineStep: number; fontStr: string } {
  const raw = (config.text || '2023').trimEnd();
  const lines = raw.length > 0 ? raw.split('\n').slice(0, 4) : ['2023'];
  const baseDim = Math.min(w, h);
  let fontSize = Math.round(baseDim * (clamp(config.fontSizePct, 14, 64) / 100));

  // Auto-fit if the longest line exceeds 90% of canvas width
  ctx.font = buildCanvasFont(config.fontFamily, fontSize);
  let maxLineW = 0;
  for (const line of lines) {
    const extraSpacing = containsArabicOrUrdu(line)
      ? 0
      : Math.max(0, line.length - 1) * config.letterSpacing;
    const measured = ctx.measureText(line).width + extraSpacing;
    if (measured > maxLineW) maxLineW = measured;
  }
  const maxAllowedW = w * 0.9;
  if (maxLineW > maxAllowedW && maxLineW > 1) {
    fontSize = Math.max(24, Math.floor(fontSize * (maxAllowedW / maxLineW)));
  }

  const fontStr = buildCanvasFont(config.fontFamily, fontSize);
  const lineStep = fontSize * clamp(config.lineHeight, 0.8, 1.4);
  return { lines, fontSize, lineStep, fontStr };
}

/** Draws text with accurate custom letterSpacing support centered around (cx, cy) */
function drawTrackedTextLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  cx: number,
  cy: number,
  lineStep: number,
  letterSpacing: number,
  mode: 'fill' | 'stroke'
) {
  const totalH = (lines.length - 1) * lineStep;
  const startY = cy - totalH * 0.5;

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ly = startY + i * lineStep;
    // Never split Urdu/Arabic scripts char-by-char so ligatures stay properly joined
    if (Math.abs(letterSpacing) < 0.5 || containsArabicOrUrdu(line)) {
      if (mode === 'fill') ctx.fillText(line, cx, ly);
      else ctx.strokeText(line, cx, ly);
    } else {
      // Measure each character to space accurately
      const chars = Array.from(line);
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      const totalW =
        widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * letterSpacing;
      let cursorX = cx - totalW * 0.5;
      ctx.textAlign = 'left';
      for (let c = 0; c < chars.length; c++) {
        if (mode === 'fill') ctx.fillText(chars[c], cursorX, ly);
        else ctx.strokeText(chars[c], cursorX, ly);
        cursorX += widths[c] + letterSpacing;
      }
      ctx.textAlign = 'center';
    }
  }
}

// Cached auto-focus ink detector so we don't rescan pixels on every animation frame
let cachedInkKey = '';
let cachedInkPoint: { x: number; y: number } = { x: 0.5, y: 0.5 };
let probeCanvas: HTMLCanvasElement | null = null;

/**
 * Finds the deepest solid-ink pixel inside the rendered text closest to canvas center.
 * This guarantees the camera zooms straight THROUGH a filled glyph stroke (e.g. a bold
 * stroke of '0' or '2' in '2023') instead of zooming into an empty inter-letter gap!
 */
export function resolveTextMaskFocusPoint(
  w: number,
  h: number,
  config: TextMaskConfig
): { fx: number; fy: number } {
  if (!config.autoFocusInk) {
    return {
      fx: clamp(config.focusX, 0.08, 0.92) * w,
      fy: clamp(config.focusY, 0.15, 0.85) * h,
    };
  }

  const key = `${w}x${h}|${config.text}|${config.fontFamily}|${config.fontSizePct}|${config.letterSpacing}|${config.lineHeight}|${config.boldness}`;
  if (key === cachedInkKey) {
    return { fx: cachedInkPoint.x * w, fy: cachedInkPoint.y * h };
  }

  const pw = 240;
  const ph = Math.max(120, Math.round((pw * h) / Math.max(1, w)));
  if (!probeCanvas) probeCanvas = document.createElement('canvas');
  probeCanvas.width = pw;
  probeCanvas.height = ph;
  const pctx = probeCanvas.getContext('2d', { willReadFrequently: true });
  if (!pctx) return { fx: w * 0.5, fy: h * 0.5 };

  pctx.clearRect(0, 0, pw, ph);
  const scaleFactor = pw / Math.max(1, w);
  const metrics = computeTextMetrics(pctx, w, h, config);
  pctx.save();
  pctx.scale(scaleFactor, scaleFactor);
  pctx.font = metrics.fontStr;
  pctx.fillStyle = '#FFFFFF';
  drawTrackedTextLines(pctx, metrics.lines, w * 0.5, h * 0.5, metrics.lineStep, config.letterSpacing, 'fill');
  pctx.restore();

  const imgData = pctx.getImageData(0, 0, pw, ph).data;
  const centerX = pw * 0.5;
  const centerY = ph * 0.5;

  // Score each solid pixel by local neighborhood solidity (thickest interior ink!) minus distance from center
  let bestScore = -1e9;
  let bestX = centerX;
  let bestY = centerY;

  for (let y = 4; y < ph - 4; y += 2) {
    for (let x = 4; x < pw - 4; x += 2) {
      const a = imgData[(y * pw + x) * 4 + 3];
      if (a < 220) continue;

      // Measure 5x5 local ink density so we land dead-center inside a thick stroke, never on an edge
      let solidCount = 0;
      for (let dy = -3; dy <= 3; dy += 2) {
        for (let dx = -3; dx <= 3; dx += 2) {
          if (imgData[((y + dy) * pw + (x + dx)) * 4 + 3] > 210) {
            solidCount++;
          }
        }
      }

      const dist = Math.hypot((x - centerX) / pw, (y - centerY) / ph);
      const score = solidCount * 1.45 - dist * 18;
      if (score > bestScore) {
        bestScore = score;
        bestX = x;
        bestY = y;
      }
    }
  }

  cachedInkKey = key;
  cachedInkPoint = { x: bestX / pw, y: bestY / ph };
  return { fx: cachedInkPoint.x * w, fy: cachedInkPoint.y * h };
}

/** High-impact procedural cinematic demo scenes so the tool works beautifully even before uploading */
function drawDemoScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: TextMaskDemoSceneId,
  time: number
) {
  ctx.save();

  if (scene === 'mountain-gold') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0F172A');
    sky.addColorStop(0.32, '#3B1D5A');
    sky.addColorStop(0.62, '#C2410C');
    sky.addColorStop(0.84, '#F59E0B');
    sky.addColorStop(1, '#FEF08A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Radiant golden sun disc
    const sx = w * 0.52;
    const sy = h * 0.44;
    const sunG = ctx.createRadialGradient(sx, sy, 10, sx, sy, w * 0.36);
    sunG.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
    sunG.addColorStop(0.28, 'rgba(253, 224, 71, 0.65)');
    sunG.addColorStop(0.62, 'rgba(249, 115, 22, 0.22)');
    sunG.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, w, h);

    // Layered alpine mountain silhouettes with sunlit snow ridges
    const drawRange = (baseY: number, amp: number, color: string, snowColor: string, seed: number) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 14; i++) {
        const px = (i / 14) * w;
        const py =
          baseY -
          Math.abs(Math.sin(i * 0.85 + seed)) * amp -
          Math.cos(i * 1.9 + seed) * amp * 0.25;
        pts.push([px, py]);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Sunlit ridge highlights
      ctx.strokeStyle = snowColor;
      ctx.lineWidth = Math.max(2, w * 0.0025);
      ctx.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };

    drawRange(h * 0.68, h * 0.24, '#3F1D38', 'rgba(254, 240, 138, 0.5)', 0.6);
    drawRange(h * 0.78, h * 0.26, '#1E1B4B', 'rgba(251, 146, 60, 0.45)', 2.1);
    drawRange(h * 0.9, h * 0.18, '#090D16', 'rgba(253, 186, 116, 0.3)', 4.2);
  } else if (scene === 'cyber-city') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.5, '#0F172A');
    bg.addColorStop(0.85, '#1E3A8A');
    bg.addColorStop(1, '#0EA5E9');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Neon skyline glow orb
    const g = ctx.createRadialGradient(w * 0.5, h * 0.62, 20, w * 0.5, h * 0.62, w * 0.48);
    g.addColorStop(0, 'rgba(56, 189, 248, 0.5)');
    g.addColorStop(0.5, 'rgba(139, 92, 246, 0.25)');
    g.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // City skyscraper blocks with bright warm & cyan lit windows
    const cols = 18;
    const bw = w / cols;
    for (let i = 0; i < cols; i++) {
      const bh = h * (0.28 + ((i * 37) % 42) / 100);
      const bx = i * bw;
      const by = h - bh;
      ctx.fillStyle = i % 2 === 0 ? '#0B1120' : '#111827';
      ctx.fillRect(bx + 2, by, bw - 4, bh);
      ctx.fillStyle = i % 3 === 0 ? '#38BDF8' : i % 3 === 1 ? '#FDE047' : '#F472B6';
      for (let wy = by + 16; wy < h - 24; wy += 24) {
        for (let wx = bx + 10; wx < bx + bw - 14; wx += 18) {
          if (((i * 11 + wy + wx) % 5) !== 0) {
            ctx.fillRect(wx, wy, 9, 10);
          }
        }
      }
    }

    // Animated highway light streaks across bottom
    for (let s = 0; s < 10; s++) {
      const lx = ((s * 240 + time * 180) % (w + 300)) - 150;
      const ly = h * (0.84 + (s % 4) * 0.035);
      ctx.fillStyle = s % 2 === 0 ? 'rgba(56, 189, 248, 0.85)' : 'rgba(251, 146, 60, 0.85)';
      ctx.fillRect(lx, ly, w * 0.12, 4);
    }
  } else if (scene === 'ocean-sunset') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
    sky.addColorStop(0, '#1E1B4B');
    sky.addColorStop(0.45, '#9A3412');
    sky.addColorStop(0.82, '#F97316');
    sky.addColorStop(1, '#FDE047');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.58);

    // Big glowing sun sitting on horizon
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.54, Math.min(w, h) * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Deep ocean water + shimmering sunset reflection
    const sea = ctx.createLinearGradient(0, h * 0.58, 0, h);
    sea.addColorStop(0, '#7C2D12');
    sea.addColorStop(0.35, '#1E293B');
    sea.addColorStop(1, '#020617');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);

    for (let r = 0; r < 22; r++) {
      const frac = r / 22;
      const ry = h * 0.59 + frac * h * 0.39;
      const rw = w * (0.34 - frac * 0.18) * (0.82 + 0.18 * Math.sin(time * 2.5 + r));
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.72 - frac * 0.52).toFixed(2)})`;
      ctx.fillRect(w * 0.5 - rw * 0.5, ry, rw, 4 + frac * 4);
    }
  } else if (scene === 'space-nebula') {
    ctx.fillStyle = '#050714';
    ctx.fillRect(0, 0, w, h);

    const clouds: Array<[number, number, number, string]> = [
      [0.32, 0.42, 0.45, 'rgba(124, 58, 237, 0.55)'],
      [0.68, 0.54, 0.42, 'rgba(236, 72, 153, 0.52)'],
      [0.48, 0.36, 0.35, 'rgba(14, 165, 233, 0.48)'],
      [0.52, 0.65, 0.32, 'rgba(245, 158, 11, 0.38)'],
    ];
    for (const [cxp, cyp, rp, col] of clouds) {
      const g = ctx.createRadialGradient(w * cxp, h * cyp, 10, w * cxp, h * cyp, w * rp);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(5, 7, 20, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    for (let i = 0; i < 160; i++) {
      const sx = (((i * 251 + 19) % 1000) / 1000) * w;
      const sy = (((i * 137 + 43) % 1000) / 1000) * h;
      const sr = (i % 4) * 0.7 + 0.9;
      const alpha = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.8 + i));
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (scene === 'forest-dawn') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#022C22');
    bg.addColorStop(0.42, '#047857');
    bg.addColorStop(0.75, '#6EE7B7');
    bg.addColorStop(1, '#ECFDF5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Diagonal sunbeams
    ctx.save();
    ctx.fillStyle = 'rgba(254, 249, 195, 0.16)';
    for (let b = 0; b < 5; b++) {
      const bx = w * (0.1 + b * 0.2);
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + w * 0.08, 0);
      ctx.lineTo(bx + w * 0.24, h);
      ctx.lineTo(bx + w * 0.12, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Layered pine tree hills
    const layers = [
      { y: h * 0.62, col: '#065F46', count: 22, treeH: h * 0.16 },
      { y: h * 0.75, col: '#064E3B', count: 16, treeH: h * 0.2 },
      { y: h * 0.89, col: '#022C22', count: 12, treeH: h * 0.24 },
    ];
    for (const L of layers) {
      ctx.fillStyle = L.col;
      ctx.fillRect(0, L.y, w, h - L.y);
      for (let i = 0; i < L.count; i++) {
        const tx = ((i + 0.5) / L.count) * w + Math.sin(i * 3) * 18;
        const th = L.treeH * (0.75 + ((i * 29) % 50) / 100);
        const tw = th * 0.42;
        ctx.beginPath();
        ctx.moveTo(tx, L.y - th);
        ctx.lineTo(tx - tw, L.y + 8);
        ctx.lineTo(tx + tw, L.y + 8);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    // 'liquid-gold'
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0C0A09');
    bg.addColorStop(0.35, '#78350F');
    bg.addColorStop(0.62, '#F59E0B');
    bg.addColorStop(0.85, '#FEF08A');
    bg.addColorStop(1, '#451A03');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 9; i++) {
      const yOff = h * (0.1 + i * 0.11);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 249, 195, 0.55)' : 'rgba(217, 119, 6, 0.5)';
      ctx.lineWidth = Math.max(8, h * 0.032);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 40) {
        const y =
          yOff +
          Math.sin(x * 0.0045 + time * 0.9 + i * 0.9) * h * 0.09 +
          Math.cos(x * 0.0022 - i) * h * 0.05;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawFittedImageLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: TextMaskConfig,
  media: TextMaskMediaSource,
  zoomProgress: number,
  time: number
) {
  ctx.save();
  const parallaxScale = 1 + clamp(config.imageZoomAmount, 0, 0.5) * zoomProgress;
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(parallaxScale, parallaxScale);
  ctx.translate(-w * 0.5, -h * 0.5);

  const br = clamp(config.imageBrightness, 0.5, 1.6);
  const ct = clamp(config.imageContrast, 0.5, 1.7);
  if (Math.abs(br - 1) > 0.01 || Math.abs(ct - 1) > 0.01) {
    ctx.filter = `brightness(${br.toFixed(2)}) contrast(${ct.toFixed(2)})`;
  }

  const hasValidMedia =
    media &&
    (media instanceof HTMLVideoElement
      ? media.videoWidth > 0 && media.videoHeight > 0
      : media.naturalWidth > 0 && media.naturalHeight > 0);

  if (hasValidMedia && media) {
    const sw =
      media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
    const sh =
      media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
    const fitScale = Math.max(w / sw, h / sh);
    const dw = sw * fitScale;
    const dh = sh * fitScale;
    ctx.drawImage(media, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
  } else {
    drawDemoScene(ctx, w, h, config.demoScene, time);
  }
  ctx.filter = 'none';
  ctx.restore();

  // Optional cinema vignette over image
  if (config.cinemaVignette > 0.01) {
    const r0 = Math.min(w, h) * 0.28;
    const r1 = Math.max(w, h) * 0.78;
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, r0, w * 0.5, h * 0.5, r1);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, `rgba(0, 0, 0, ${clamp(config.cinemaVignette, 0, 0.9).toFixed(2)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}

function fillBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: TextMaskConfig
) {
  if (config.bgMode === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, config.bgColor);
    g.addColorStop(1, config.bgColor2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, w, h);
  }
}

let maskOffscreen: HTMLCanvasElement | null = null;
function getMaskOffscreen(w: number, h: number): HTMLCanvasElement {
  if (!maskOffscreen) maskOffscreen = document.createElement('canvas');
  if (maskOffscreen.width !== w || maskOffscreen.height !== h) {
    maskOffscreen.width = w;
    maskOffscreen.height = h;
  }
  return maskOffscreen;
}

/** Syncs an uploaded video clip used inside Text Mask Studio during playback/export */
export function syncTextMaskVideo(media: TextMaskMediaSource, localTime: number, playing: boolean) {
  if (!(media instanceof HTMLVideoElement)) return;
  const dur = Number.isFinite(media.duration) && media.duration > 0.1 ? media.duration : 10;
  const target = localTime % dur;
  if (playing) {
    if (Math.abs(media.currentTime - target) > 0.35) {
      try {
        media.currentTime = target;
      } catch {
        // ignore seek race
      }
    }
    if (media.paused) media.play().catch(() => {});
  } else {
    if (!media.paused) media.pause();
    if (Math.abs(media.currentTime - target) > 0.04) {
      try {
        media.currentTime = target;
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Renders one crisp frame of the Text-Through Zoom Reveal effect (Text -> Image or Image -> Text).
 * Supports opaque Solid/Gradient mask plates AND true Alpha Transparent overlays for Master Video Studio!
 */
export function renderTextMaskFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: TextMaskConfig,
  time: number,
  opts: TextMaskRenderOptions = {}
): void {
  const { zoomProgress } = evaluateTextMaskProgress(config, time);
  const maxScale = clamp(config.maxZoomScale, 12, 70);
  // True exponential camera dolly scale: feels visually constant-speed from 1x -> 35x!
  const textScale = Math.pow(maxScale, zoomProgress);

  const metrics = computeTextMetrics(ctx, w, h, config);
  const { fx, fy } = resolveTextMaskFocusPoint(w, h, config);

  // Smooth safety blend in the final 12% so thin strokes or corners never leave slivers at full-screen image
  const maskHoldFade = zoomProgress <= 0.85 ? 1 : clamp((0.97 - zoomProgress) / 0.12, 0, 1);

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (config.bgMode === 'transparent') {
    // TRUE ALPHA MODE (Image exists strictly inside the zooming text letters, expanding to full-screen image!)
    if (zoomProgress >= 0.97) {
      drawFittedImageLayer(ctx, w, h, config, opts.media ?? null, zoomProgress, time);
    } else {
      const mCanvas = getMaskOffscreen(w, h);
      const mctx = mCanvas.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, w, h);
        // 1. Draw solid white text shape scaled around focal ink point
        mctx.save();
        mctx.translate(fx, fy);
        mctx.scale(textScale, textScale);
        mctx.translate(-fx, -fy);
        mctx.font = metrics.fontStr;
        mctx.fillStyle = '#FFFFFF';
        drawTrackedTextLines(
          mctx,
          metrics.lines,
          w * 0.5,
          h * 0.5,
          metrics.lineStep,
          config.letterSpacing,
          'fill'
        );
        mctx.restore();

        // 2. Clip image strictly inside text letters using 'source-in'
        mctx.save();
        mctx.globalCompositeOperation = 'source-in';
        drawFittedImageLayer(mctx, w, h, config, opts.media ?? null, zoomProgress, time);
        mctx.restore();

        // Optional drop shadow behind floating text on transparent canvas
        if (config.showShadow && zoomProgress < 0.7) {
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = Math.round(Math.min(w, h) * 0.03 * (1 - zoomProgress));
          ctx.shadowOffsetY = Math.round(Math.min(w, h) * 0.012 * (1 - zoomProgress));
          ctx.drawImage(mCanvas, 0, 0);
          ctx.restore();
        } else {
          ctx.drawImage(mCanvas, 0, 0);
        }

        // Smooth full-frame crossfade during final pass-through (0.85 -> 0.97)
        if (zoomProgress > 0.85) {
          ctx.save();
          ctx.globalAlpha = clamp((zoomProgress - 0.85) / 0.12, 0, 1);
          drawFittedImageLayer(ctx, w, h, config, opts.media ?? null, zoomProgress, time);
          ctx.restore();
        }
      }
    }
  } else {
    // OPAQUE BACKDROP PLATE MODE (Classic Documentary / Cinema Text-Through Cutout!)
    // 1. Draw full-screen Image underneath
    drawFittedImageLayer(ctx, w, h, config, opts.media ?? null, zoomProgress, time);

    // 2. Build Mask Plate with transparent text hole punched via destination-out
    if (maskHoldFade > 0.005) {
      const mCanvas = getMaskOffscreen(w, h);
      const mctx = mCanvas.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, w, h);
        fillBackdrop(mctx, w, h, config);

        // Punch razor-sharp text aperture right through the backdrop plate
        mctx.save();
        mctx.globalCompositeOperation = 'destination-out';
        mctx.translate(fx, fy);
        mctx.scale(textScale, textScale);
        mctx.translate(-fx, -fy);
        mctx.font = metrics.fontStr;
        mctx.fillStyle = '#000000';
        drawTrackedTextLines(
          mctx,
          metrics.lines,
          w * 0.5,
          h * 0.5,
          metrics.lineStep,
          config.letterSpacing,
          'fill'
        );
        mctx.restore();

        // Draw punched backdrop plate over the image
        ctx.save();
        ctx.globalAlpha = maskHoldFade;
        ctx.drawImage(mCanvas, 0, 0);
        ctx.restore();
      }
    }
  }

  // 3. Optional Crisp Text Outline Stroke (scales smoothly with letters and fades gracefully as you pass through)
  if (config.showOutline && config.outlineWidth > 0 && zoomProgress < 0.72) {
    const strokeAlpha = clamp(1 - zoomProgress / 0.65, 0, 1);
    ctx.save();
    ctx.globalAlpha = strokeAlpha;
    ctx.translate(fx, fy);
    ctx.scale(textScale, textScale);
    ctx.translate(-fx, -fy);
    ctx.font = metrics.fontStr;
    ctx.strokeStyle = config.outlineColor;
    ctx.lineWidth = config.outlineWidth;
    ctx.lineJoin = 'round';
    drawTrackedTextLines(
      ctx,
      metrics.lines,
      w * 0.5,
      h * 0.5,
      metrics.lineStep,
      config.letterSpacing,
      'stroke'
    );
    ctx.restore();
  }

  // 4. Optional Fully Editable Subtitle / Tagline (custom font, color, size, position & removable!)
  if (config.showSubtitle && config.subtitle.trim().length > 0 && zoomProgress < 0.34) {
    const subAlpha = clamp(1 - zoomProgress / 0.26, 0, 1);
    const subSizePct = clamp(config.subtitleSizePct ?? 3.2, 1.4, 8);
    const subSize = Math.max(16, Math.round(Math.min(w, h) * (subSizePct / 100)));
    const halfTextBlock = (metrics.lines.length * metrics.lineStep) * 0.5;
    const isAbove = config.subtitlePosition === 'above';
    const rawSubY = isAbove
      ? h * 0.5 - halfTextBlock - subSize * 1.35 + (config.subtitleOffsetY ?? 0)
      : h * 0.5 + halfTextBlock + subSize * 1.45 + (config.subtitleOffsetY ?? 0);
    const subY = clamp(rawSubY, subSize * 1.2, h - subSize * 1.2);

    const subText = config.subtitleUppercase
      ? config.subtitle.trim().toUpperCase()
      : config.subtitle.trim();
    const subLines = subText.split('\n').slice(0, 2);
    const subFontId = config.subtitleFontFamily ?? 'montserrat';
    const subSpacing = clamp(config.subtitleLetterSpacing ?? 6, 0, 28);

    const isLightBg =
      config.bgMode === 'solid' &&
      (config.bgColor.toLowerCase() === '#ffffff' || config.bgColor.toLowerCase() === '#f8fafc');
    const subColor =
      config.subtitleColor && config.subtitleColor.trim().length > 0
        ? config.subtitleColor
        : isLightBg
        ? '#334155'
        : '#E2E8F0';

    ctx.save();
    ctx.globalAlpha = subAlpha * 0.94;
    ctx.translate(0, isAbove ? -zoomProgress * 60 : zoomProgress * 60);
    ctx.font = buildCanvasFont(subFontId, subSize);
    ctx.fillStyle = subColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTrackedTextLines(
      ctx,
      subLines,
      w * 0.5,
      subY,
      subSize * 1.25,
      subSpacing,
      'fill'
    );
    ctx.restore();
  }

  // 5. Optional Cinematic Pass-Through Light Flash Pulse
  if (config.speedFlash && zoomProgress > 0.55 && zoomProgress < 0.94) {
    const distFromPeak = Math.abs(zoomProgress - 0.76) / 0.18;
    const flashAlpha = Math.max(0, 1 - distFromPeak) * 0.42;
    if (flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // 6. Editor-only Zoom Target Crosshair (never shown when recording or exporting!)
  if (opts.showFocusCrosshair && !opts.isRecording && zoomProgress < 0.25) {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(2, w * 0.002);
    const r = Math.max(14, Math.min(w, h) * 0.024);
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.moveTo(fx - r * 1.6, fy);
    ctx.lineTo(fx + r * 1.6, fy);
    ctx.moveTo(fx, fy - r * 1.6);
    ctx.lineTo(fx, fy + r * 1.6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/** Records a butter-smooth deterministic 60fps MP4/WebM video of the Text-Through Zoom Reveal effect */
export async function recordTextMaskVideo(
  config: TextMaskConfig,
  opts: {
    media?: TextMaskMediaSource;
    onProgress?: (pct: number) => void;
  }
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getTextMaskCanvasSize(config.aspect);
  const slug = (config.text || 'text-zoom')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);

  const mediaVideo = opts.media instanceof HTMLVideoElement ? opts.media : null;

  const result = await exportSmoothCanvasVideo({
    width,
    height,
    duration: Math.max(1.5, config.duration),
    fps: config.duration <= 20 ? 60 : 30,
    transparent: config.bgMode === 'transparent',
    filenameBase: `text-zoom-${slug || 'reveal'}`,
    renderFrame: async (ctx, t) => {
      if (mediaVideo) {
        await seekVideoExact(mediaVideo, t);
      }
      renderTextMaskFrame(ctx, width, height, config, t, {
        media: opts.media ?? null,
        isRecording: true,
        showFocusCrosshair: false,
      });
    },
    onProgress: opts.onProgress,
  });

  return { blob: result.blob, filename: result.filename };
}
