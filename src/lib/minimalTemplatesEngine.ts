import {
  MINIMAL_FONT_MAP,
  MinimalDecorElement,
  MinimalFullTemplateProject,
  MinimalGridStyle,
  MinimalTemplateSceneConfig,
  MinimalTextElement,
  MinimalVideoScene,
  MinimalVisualElement,
  getFullProjectDuration,
  getMinimalCanvasDims,
} from '../types/minimalTemplates';
import { drawBuiltInMinimalProp } from './minimalProps';
import { exportSmoothCanvasVideo } from './smoothVideoExporter';

export interface MinimalHitBox {
  kind: 'text' | 'visual' | 'decor';
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MinimalRenderOptions {
  customImages?: Map<string, HTMLImageElement>;
  selectedElement?: { kind: 'text' | 'visual' | 'decor'; id: string } | null;
  hitBoxesOut?: MinimalHitBox[];
  isRecording?: boolean;
}

export interface MinimalVideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  durationSec: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeOutExpo(t: number): number {
  const c = clamp(t, 0, 1);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

function easeOutBack(t: number): number {
  const c = clamp(t, 0, 1);
  if (c <= 0) return 0;
  if (c >= 1) return 1;
  const c1 = 1.45;
  const c3 = c1 + 1;
  return Math.max(0, 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2));
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function formatAnimatedCounter(rawText: string, progress: number): string {
  const match = rawText.match(/^([^0-9-]*)(-?[\d,.]+)(.*)$/);
  if (!match) return rawText;
  const [, prefix, numStr, suffix] = match;
  const hasComma = numStr.includes(',');
  const decimalMatch = numStr.match(/\.(\d+)/);
  const decimals = decimalMatch ? decimalMatch[1].length : 0;
  const target = parseFloat(numStr.replace(/,/g, ''));
  if (Number.isNaN(target)) return rawText;
  const val = target * easeOutExpo(progress);
  const formatted = hasComma
    ? Math.round(val).toLocaleString('en-US')
    : decimals > 0
      ? val.toFixed(decimals)
      : String(Math.round(val));
  return `${prefix}${formatted}${suffix}`;
}

function buildFontString(el: MinimalTextElement, baseW: number): { css: string; px: number } {
  const px = Math.max(10, Math.round(el.fontSize * baseW));
  const style = el.italic ? 'italic' : 'normal';
  const weight = el.bold ? '800' : '400';
  const family = MINIMAL_FONT_MAP[el.font]?.css ?? '"Plus Jakarta Sans", sans-serif';
  return { css: `${style} ${weight} ${px}px ${family}`, px };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxPx: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxPx || !current) {
        current = test;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

function drawGridOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: MinimalGridStyle,
  opacity: number,
  darkMode: boolean,
  timeSec: number,
  patchOnly = false,
  gridColor?: string,
  gridScale = 1
) {
  if (style === 'none' || opacity <= 0.01) return;
  ctx.save();
  const minDim = Math.min(w, h);
  const scaleMult = clamp(gridScale || 1, 0.45, 2.2);
  const customCol = gridColor && gridColor.trim().length > 0 ? gridColor : null;
  const strokeColor = customCol
    ? customCol
    : darkMode
      ? `rgba(255,255,255,${opacity * 0.42})`
      : `rgba(17,24,39,${opacity * 0.28})`;

  if (style === 'square-grid' || style === 'dashed-grid') {
    const step = Math.max(12, Math.round(minDim * 0.068 * scaleMult));
    const padX = patchOnly ? w * 0.14 : 0;
    const padY = patchOnly ? h * 0.25 : 0;
    const x0 = padX;
    const x1 = w - padX;
    const y0 = padY;
    const y1 = h - padY;

    if (customCol) ctx.globalAlpha = opacity * 0.55;
    ctx.strokeStyle = strokeColor;

    ctx.lineWidth = Math.max(1, minDim * 0.0016);
    if (style === 'dashed-grid') {
      ctx.setLineDash([minDim * 0.012, minDim * 0.012]);
    }

    ctx.beginPath();
    for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) {
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
    }
    for (let y = Math.floor(y0 / step) * step; y <= y1; y += step) {
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (style === 'plus-dot-grid') {
    const step = Math.max(16, Math.round(minDim * 0.082 * scaleMult));
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.max(w, h) * 0.52;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, minDim * 0.0014);

    // Subtle lines fading radially
    for (let x = cx % step; x < w; x += step) {
      for (let y = cy % step; y < h; y += step) {
        const dist = Math.hypot((x - cx) * 1.15, (y - cy) * 0.85);
        const fade = clamp(1 - dist / maxR, 0, 1);
        if (fade < 0.06) continue;
        ctx.globalAlpha = fade * opacity;
        // Crosshair line segment
        ctx.beginPath();
        ctx.moveTo(x - step * 0.5, y);
        ctx.lineTo(x + step * 0.5, y);
        ctx.moveTo(x, y - step * 0.5);
        ctx.lineTo(x, y + step * 0.5);
        ctx.stroke();

        // Crisp dot at intersection
        ctx.fillStyle = customCol || (darkMode ? '#FFFFFF' : '#18181B');
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.4, minDim * 0.0036 * Math.sqrt(scaleMult)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style === 'sun-rays') {
    // Architectural grid + diagonal sunlight window rays
    drawGridOverlay(ctx, w, h, 'dashed-grid', opacity * 0.85, darkMode, timeSec, false, gridColor, gridScale);
    const drift = Math.sin(timeSec * 0.45) * minDim * 0.03;
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${opacity * 0.55})`;
    ctx.beginPath();
    ctx.moveTo(w * 0.1 + drift, 0);
    ctx.lineTo(w * 0.52 + drift, 0);
    ctx.lineTo(w * 0.95 + drift, h);
    ctx.lineTo(w * 0.55 + drift, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(0,0,0,${opacity * 0.07})`;
    ctx.beginPath();
    ctx.moveTo(w * 0.55 + drift, 0);
    ctx.lineTo(w * 0.72 + drift, 0);
    ctx.lineTo(w * 1.1 + drift, h);
    ctx.lineTo(w * 0.95 + drift, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (style === 'window-shadow') {
    // Soft architectural window mullion shadow across studio floor
    ctx.fillStyle = `rgba(0,0,0,${opacity * 0.14})`;
    const bar = minDim * 0.045;
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.18);
    ctx.fillRect(-w, -bar * 0.5, w * 2, bar);
    ctx.fillRect(-bar * 0.5, -h, bar, h * 2);
    ctx.restore();
  }

  ctx.restore();
}

function drawBlurredCornerPetals(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  color = '#09090B'
) {
  const minDim = Math.min(w, h);
  ctx.save();
  ctx.filter = `blur(${Math.round(minDim * 0.016)}px)`;
  ctx.fillStyle = color;

  const clusters = [
    { cx: w * 0.92, cy: h * 0.07, rot: 0.4 + Math.sin(timeSec * 0.7) * 0.06, count: 4 },
    { cx: w * 0.06, cy: h * 0.93, rot: -0.6 - Math.cos(timeSec * 0.65) * 0.06, count: 4 },
  ];

  for (const cl of clusters) {
    ctx.save();
    ctx.translate(cl.cx, cl.cy);
    ctx.rotate(cl.rot);
    for (let i = 0; i < cl.count; i++) {
      ctx.save();
      ctx.rotate((i / cl.count) * Math.PI * 1.35 - 0.5);
      ctx.beginPath();
      ctx.ellipse(minDim * 0.18, 0, minDim * 0.19, minDim * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawBarcodeGraphic(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bw: number,
  bh: number,
  color = '#18181B'
) {
  ctx.save();
  ctx.fillStyle = color;
  const pattern = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 2];
  const totalUnits = pattern.reduce((a, b) => a + b, 0);
  const unit = bw / totalUnits;
  let cursor = x;
  pattern.forEach((u, idx) => {
    if (idx % 2 === 0) {
      ctx.fillRect(cursor, y, Math.max(1, u * unit * 0.92), bh);
    }
    cursor += u * unit;
  });
  ctx.restore();
}

function drawFloralSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = Math.max(1.5, scale * 0.02);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(scale * 0.35, -scale * 0.15, scale * 0.8, -scale * 0.45);
  ctx.stroke();

  const buds = [
    [0.25, -0.1], [0.42, -0.26], [0.58, -0.28], [0.72, -0.44], [0.5, -0.14],
  ];
  buds.forEach(([bx, by]) => {
    ctx.save();
    ctx.translate(bx * scale, by * scale);
    for (let p = 0; p < 5; p++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -scale * 0.045, scale * 0.028, scale * 0.05, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, scale * 0.022, 0, Math.PI * 2);
    ctx.fillStyle = '#D4D4D8';
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

/** Signature Ref-04 vertical film-strip margins, ORIGINAL barcode, stars, ticks & sweeping arcs */
function drawForexFilmMargins(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  dark: boolean
) {
  const minDim = Math.min(w, h);
  const ink = dark ? 'rgba(244,244,245,0.72)' : 'rgba(24,24,27,0.72)';
  const subtle = dark ? 'rgba(244,244,245,0.22)' : 'rgba(24,24,27,0.18)';
  ctx.save();

  // Top-center ORIGINAL micro-barcode
  const bw = w * 0.24;
  const bh = h * 0.022;
  drawBarcodeGraphic(ctx, w * 0.5 - bw * 0.5, h * 0.036, bw, bh, ink);
  ctx.fillStyle = ink;
  ctx.font = `700 ${Math.round(minDim * 0.019)}px "Space Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('ORIGINAL', w * 0.5, h * 0.062);

  // Left & right vertical film-strip codes
  const drawMargin = (xPos: number, isRight: boolean) => {
    ctx.save();
    ctx.strokeStyle = subtle;
    ctx.lineWidth = Math.max(1, minDim * 0.0014);
    ctx.beginPath();
    ctx.moveTo(isRight ? xPos - minDim * 0.024 : xPos + minDim * 0.024, h * 0.05);
    ctx.lineTo(isRight ? xPos - minDim * 0.024 : xPos + minDim * 0.024, h * 0.95);
    ctx.stroke();

    // Vertical tick strips
    ctx.strokeStyle = ink;
    for (let i = 0; i < 36; i++) {
      const ty = h * (0.12 + i * 0.021);
      const tw = i % 5 === 0 ? minDim * 0.016 : minDim * 0.008;
      ctx.beginPath();
      ctx.moveTo(xPos - tw * 0.5, ty);
      ctx.lineTo(xPos + tw * 0.5, ty);
      ctx.stroke();
    }

    // Rotated side labels
    const labels = isRight ? ['ntc™', 'VV', '24FPS', 'AA'] : ['ms Edit', 'AA', 'RAW', 'ntc™'];
    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(minDim * 0.021)}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    labels.forEach((lbl, idx) => {
      ctx.save();
      ctx.translate(xPos, h * (0.17 + idx * 0.22));
      ctx.rotate(isRight ? Math.PI * 0.5 : -Math.PI * 0.5);
      ctx.fillText(lbl, 0, 0);
      ctx.restore();
    });

    // 4-point diamond stars
    const starYs = [0.27, 0.72];
    starYs.forEach((sy) => {
      const r = minDim * 0.013;
      const sx = xPos;
      const cy = h * sy;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(sx, cy - r);
      ctx.quadraticCurveTo(sx, cy, sx + r, cy);
      ctx.quadraticCurveTo(sx, cy, sx, cy + r);
      ctx.quadraticCurveTo(sx, cy, sx - r, cy);
      ctx.quadraticCurveTo(sx, cy, sx, cy - r);
      ctx.fill();
    });
    ctx.restore();
  };

  drawMargin(w * 0.045, false);
  drawMargin(w * 0.955, true);

  // Sweeping thin orbital arc lines across canvas
  const drift = Math.sin(timeSec * 0.45) * minDim * 0.02;
  ctx.strokeStyle = subtle;
  ctx.lineWidth = Math.max(1.2, minDim * 0.0022);
  ctx.beginPath();
  ctx.arc(w * 0.96, h * 0.14 + drift, minDim * 0.62, Math.PI * 0.48, Math.PI * 1.12);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.04, h * 0.84 - drift, minDim * 0.58, -Math.PI * 0.52, Math.PI * 0.14);
  ctx.stroke();

  if (!dark) {
    // Crisp R RESTRICTED badge at bottom-left
    const bx = w * 0.11;
    const by = h * 0.885;
    const rw = minDim * 0.24;
    const rh = minDim * 0.046;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.2, minDim * 0.002);
    ctx.strokeRect(bx, by, rw, rh);
    ctx.fillStyle = ink;
    ctx.fillRect(bx, by, rh, rh);
    ctx.fillStyle = '#F5F5F7';
    ctx.font = `800 ${Math.round(rh * 0.72)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('R', bx + rh * 0.5, by + rh * 0.52);
    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(rh * 0.42)}px "Space Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('RESTRICTED', bx + rh * 1.18, by + rh * 0.52);
  } else {
    // Floating crisp white + crosses in dark trading noir
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1.5, minDim * 0.0026);
    const crosses = [
      [0.2, 0.18],
      [0.82, 0.25],
      [0.18, 0.64],
      [0.81, 0.76],
      [0.26, 0.85],
    ];
    const cr = minDim * 0.012;
    crosses.forEach(([cx, cy], idx) => {
      const ox = cx * w;
      const oy = cy * h + Math.sin(timeSec * 0.9 + idx) * minDim * 0.006;
      ctx.beginPath();
      ctx.moveTo(ox - cr, oy);
      ctx.lineTo(ox + cr, oy);
      ctx.moveTo(ox, oy - cr);
      ctx.lineTo(ox, oy + cr);
      ctx.stroke();
    });
  }

  ctx.restore();
}

/** Ref-06 dramatic studio diagonal sunlight shadow */
function drawCobaltSunlightShadow(ctx: CanvasRenderingContext2D, w: number, h: number, timeSec: number) {
  ctx.save();
  const drift = Math.sin(timeSec * 0.35) * w * 0.018;
  const g = ctx.createLinearGradient(0, 0, w * 0.75, h * 0.65);
  g.addColorStop(0, 'rgba(15,23,42,0.16)');
  g.addColorStop(0.45, 'rgba(15,23,42,0.06)');
  g.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.62 + drift, 0);
  ctx.lineTo(w * 0.18 + drift, h * 0.58);
  ctx.lineTo(0, h * 0.42);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.74 + drift, h);
  ctx.lineTo(w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Ref-06 cobalt multi-petal spinning daisy */
function drawCobaltDaisy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  rot: number,
  petals = 14
) {
  if (r <= 1) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? color : '#1D74B8';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.56, Math.max(1, r * 0.14), Math.max(1, r * 0.44), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1, r * 0.22), 0, Math.PI * 2);
  ctx.fillStyle = '#E0F2FE';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1, r * 0.11), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Ref-07 SadaPay-style mint & coral overlapping crescent S emblem */
function drawFintechCrescentLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  mint = '#34D399',
  coral = '#FB7185'
) {
  if (r <= 1) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, -r * 0.24, Math.max(1, r * 0.52), Math.PI * 0.15, Math.PI * 1.45, false);
  ctx.strokeStyle = mint;
  ctx.lineWidth = Math.max(2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, r * 0.24, Math.max(1, r * 0.52), -Math.PI * 0.85, Math.PI * 0.45, false);
  ctx.strokeStyle = coral;
  ctx.lineWidth = Math.max(2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** Ref-09 blurred warm autumn amber foliage corners */
function drawAmberFoliageCorners(ctx: CanvasRenderingContext2D, w: number, h: number, timeSec: number) {
  const minDim = Math.min(w, h);
  ctx.save();
  ctx.filter = `blur(${Math.round(minDim * 0.02)}px)`;
  const clusters = [
    { cx: w * 0.04, cy: h * 0.96, rot: -0.45 + Math.sin(timeSec * 0.6) * 0.05, col: 'rgba(180,83,9,0.52)' },
    { cx: w * 0.96, cy: h * 0.94, rot: 2.6 - Math.cos(timeSec * 0.55) * 0.05, col: 'rgba(217,119,6,0.46)' },
    { cx: w * 0.94, cy: h * 0.05, rot: 0.75 + Math.sin(timeSec * 0.5) * 0.04, col: 'rgba(194,65,12,0.34)' },
  ];
  for (const cl of clusters) {
    ctx.save();
    ctx.translate(cl.cx, cl.cy);
    ctx.rotate(cl.rot);
    ctx.fillStyle = cl.col;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i - 1.5) * 0.34);
      ctx.beginPath();
      ctx.ellipse(minDim * 0.14, 0, Math.max(1, minDim * 0.16), Math.max(1, minDim * 0.052), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Ref-09 ornate baroque gold frame border when user uploads their own photo */
function drawOrnateGoldBorder(ctx: CanvasRenderingContext2D, cx: number, cy: number, fw: number, fh: number, rotDeg: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);
  const bw = Math.max(8, fw * 0.11);
  const g = ctx.createLinearGradient(-fw * 0.5, -fh * 0.5, fw * 0.5, fh * 0.5);
  g.addColorStop(0, '#FDE68A');
  g.addColorStop(0.3, '#B45309');
  g.addColorStop(0.55, '#F59E0B');
  g.addColorStop(0.8, '#78350F');
  g.addColorStop(1, '#FEF08A');
  ctx.strokeStyle = g;
  ctx.lineWidth = bw;
  ctx.strokeRect(-fw * 0.5, -fh * 0.5, fw, fh);
  ctx.strokeStyle = 'rgba(255,251,235,0.65)';
  ctx.lineWidth = Math.max(1.5, bw * 0.16);
  ctx.strokeRect(-fw * 0.5 + bw * 0.42, -fh * 0.5 + bw * 0.42, fw - bw * 0.84, fh - bw * 0.84);
  ctx.restore();
}

/** Ref-08 Full Apple-style Black & White Bento OS Dashboard with live 5-beat cinematic camera pan */
function drawBentoOsDashboard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: MinimalTemplateSceneConfig,
  t: number
) {
  const minDim = Math.min(w, h);
  const carName = config.texts.find((x) => x.id === 'car-name')?.text || 'Mercedes-Benz';
  const flightFrom = config.texts.find((x) => x.id === 'flight-from')?.text || 'Stuttgart';
  const flightTo = config.texts.find((x) => x.id === 'flight-to')?.text || 'Dubai';
  const caller = config.texts.find((x) => x.id === 'caller')?.text || 'Mom';

  // Board coordinates in normalized grid space (0..1000 x 0..1000 centered)
  const boardW = minDim * 0.9;
  const boardH = boardW * 1.18;
  const bx0 = (w - boardW) * 0.5;
  const by0 = (h - boardH) * 0.5;

  // 5-keyframe smooth cinematic camera pan across the dashboard widgets!
  // Focus points in normalized board coords (0.5, 0.5 = center)
  const kf = [
    { time: 0.0, fx: 0.27, fy: 0.22, zoom: 2.1 },  // Calendar + Battery
    { time: 1.2, fx: 0.27, fy: 0.26, zoom: 2.05 }, // Battery charging up
    { time: 2.1, fx: 0.34, fy: 0.52, zoom: 2.0 },  // Roman Clock + Mercedes EV Supercharge
    { time: 3.3, fx: 0.72, fy: 0.26, zoom: 2.05 }, // Flight Stuttgart -> Dubai
    { time: 4.3, fx: 0.72, fy: 0.64, zoom: 2.0 },  // Live GPS Map + Mom Call
    { time: 5.3, fx: 0.5, fy: 0.5, zoom: 1.02 },   // Full Bento Dashboard Zoom-Out
    { time: 6.5, fx: 0.5, fy: 0.5, zoom: 1.0 },
  ];
  let fx = 0.5;
  let fy = 0.5;
  let zoom = 1.0;
  for (let i = 0; i < kf.length - 1; i++) {
    if (t >= kf[i].time && t <= kf[i + 1].time) {
      const seg = (t - kf[i].time) / Math.max(0.01, kf[i + 1].time - kf[i].time);
      const e = seg < 0.5 ? 2 * seg * seg : 1 - Math.pow(-2 * seg + 2, 2) / 2;
      fx = kf[i].fx + (kf[i + 1].fx - kf[i].fx) * e;
      fy = kf[i].fy + (kf[i + 1].fy - kf[i].fy) * e;
      zoom = kf[i].zoom + (kf[i + 1].zoom - kf[i].zoom) * e;
      break;
    }
  }

  ctx.save();
  const focusX = bx0 + fx * boardW;
  const focusY = by0 + fy * boardH;
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(zoom, zoom);
  ctx.translate(-focusX, -focusY);

  const gap = boardW * 0.032;
  const r = boardW * 0.048;

  const drawCard = (x: number, y: number, cw: number, ch: number, dark: boolean) => {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = boardW * 0.035;
    ctx.shadowOffsetY = boardW * 0.012;
    roundRectPath(ctx, x, y, cw, ch, r);
    ctx.fillStyle = dark ? '#09090B' : '#FFFFFF';
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRectPath(ctx, x, y, cw, ch, r);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)';
    ctx.lineWidth = Math.max(1, boardW * 0.0022);
    ctx.stroke();
    ctx.restore();
  };

  // --- TILE 1: Daily Activity Calendar (Top-Left White) ---
  const c1x = bx0;
  const c1y = by0;
  const c1w = boardW * 0.48;
  const c1h = boardH * 0.28;
  drawCard(c1x, c1y, c1w, c1h, false);
  ctx.save();
  ctx.fillStyle = '#09090B';
  ctx.font = `700 ${Math.round(c1w * 0.082)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Activity', c1x + c1w * 0.09, c1y + c1h * 0.1);
  ctx.fillStyle = '#71717A';
  ctx.font = `600 ${Math.round(c1w * 0.048)}px "Space Mono", monospace`;
  ctx.fillText('DECEMBER', c1x + c1w * 0.09, c1y + c1h * 0.24);
  const cols = 7;
  const rows = 4;
  const dotR = Math.max(2, c1w * 0.029);
  for (let rr = 0; rr < rows; rr++) {
    for (let cc = 0; cc < cols; cc++) {
      const idx = rr * cols + cc;
      const dx = c1x + c1w * (0.12 + cc * 0.126);
      const dy = c1y + c1h * (0.44 + rr * 0.145);
      const active = idx < Math.floor(14 + t * 2.5);
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = idx === 11 || idx === 18 ? '#EF4444' : active ? '#84CC16' : '#E4E4E7';
      ctx.fill();
    }
  }
  ctx.restore();

  // --- TILE 2: Battery Charge Meter (Mid-Left Dark) ---
  const c2x = bx0;
  const c2y = c1y + c1h + gap;
  const c2w = boardW * 0.27;
  const c2h = boardH * 0.22;
  drawCard(c2x, c2y, c2w, c2h, true);
  ctx.save();
  const battPct = Math.round(21 + easeOutCubic(clamp(t / 2.2, 0, 1)) * 57);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(c2w * 0.22)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${battPct}%`, c2x + c2w * 0.12, c2y + c2h * 0.12);
  ctx.fillStyle = '#A1A1AA';
  ctx.font = `600 ${Math.round(c2w * 0.085)}px "Space Mono", monospace`;
  ctx.fillText('FAST CHARGE', c2x + c2w * 0.12, c2y + c2h * 0.34);
  const bars = 8;
  const filledBars = Math.round((battPct / 100) * bars);
  for (let b = 0; b < bars; b++) {
    const bw2 = (c2w * 0.76) / bars - 3;
    const bx2 = c2x + c2w * 0.12 + b * ((c2w * 0.76) / bars);
    roundRectPath(ctx, bx2, c2y + c2h * 0.54, Math.max(2, bw2), c2h * 0.32, 3);
    ctx.fillStyle = b < filledBars ? '#F97316' : '#27272A';
    ctx.fill();
  }
  ctx.restore();

  // --- TILE 3: Roman Analog Clock (Center-Left White) ---
  const c3x = c2x + c2w + gap;
  const c3y = c2y;
  const c3w = c1w - c2w - gap;
  const c3h = c2h;
  drawCard(c3x, c3y, c3w, c3h, false);
  ctx.save();
  const clkX = c3x + c3w * 0.5;
  const clkY = c3y + c3h * 0.5;
  const clkR = Math.max(6, Math.min(c3w, c3h) * 0.39);
  ctx.beginPath();
  ctx.arc(clkX, clkY, clkR, 0, Math.PI * 2);
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = Math.max(1.5, clkR * 0.06);
  ctx.stroke();
  for (let m = 0; m < 12; m++) {
    const ang = (m / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.strokeStyle = m % 3 === 0 ? '#09090B' : '#A1A1AA';
    ctx.lineWidth = m % 3 === 0 ? Math.max(1.8, clkR * 0.06) : Math.max(1, clkR * 0.03);
    ctx.beginPath();
    ctx.moveTo(clkX + Math.cos(ang) * clkR * 0.76, clkY + Math.sin(ang) * clkR * 0.76);
    ctx.lineTo(clkX + Math.cos(ang) * clkR * 0.92, clkY + Math.sin(ang) * clkR * 0.92);
    ctx.stroke();
  }
  // Hour & minute hands
  ctx.strokeStyle = '#09090B';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, clkR * 0.08);
  ctx.beginPath();
  ctx.moveTo(clkX, clkY);
  ctx.lineTo(clkX + Math.cos(-0.9) * clkR * 0.48, clkY + Math.sin(-0.9) * clkR * 0.48);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, clkR * 0.055);
  ctx.beginPath();
  ctx.moveTo(clkX, clkY);
  ctx.lineTo(clkX + Math.cos(0.45 + t * 0.15) * clkR * 0.68, clkY + Math.sin(0.45 + t * 0.15) * clkR * 0.68);
  ctx.stroke();
  // Ticking red second hand
  const secAng = t * Math.PI * 0.85 - Math.PI * 0.5;
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = Math.max(1.2, clkR * 0.035);
  ctx.beginPath();
  ctx.moveTo(clkX, clkY);
  ctx.lineTo(clkX + Math.cos(secAng) * clkR * 0.78, clkY + Math.sin(secAng) * clkR * 0.78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(clkX, clkY, Math.max(1.5, clkR * 0.07), 0, Math.PI * 2);
  ctx.fillStyle = '#EF4444';
  ctx.fill();
  ctx.restore();

  // --- TILE 4: EV Supercharging Card (Bottom-Left Pitch Black) ---
  const c4x = bx0;
  const c4y = c2y + c2h + gap;
  const c4w = boardW * 0.54;
  const c4h = boardH - (c4y - by0);
  drawCard(c4x, c4y, c4w, c4h, true);
  ctx.save();
  const evP = easeOutCubic(clamp((t - 1.2) / 2.2, 0.18, 1));
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(c4w * 0.068)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(carName, c4x + c4w * 0.08, c4y + c4h * 0.09);
  ctx.fillStyle = config.accentColor || '#22C55E';
  ctx.font = `700 ${Math.round(c4w * 0.045)}px "Space Mono", monospace`;
  ctx.fillText(`SUPERCHARGING · 250KW`, c4x + c4w * 0.08, c4y + c4h * 0.21);

  // Sleek silver top-down EV silhouette
  const carCx = c4x + c4w * 0.5;
  const carCy = c4y + c4h * 0.54;
  const carW = c4w * 0.62;
  const carH = c4h * 0.22;
  const carG = ctx.createLinearGradient(carCx - carW * 0.5, carCy - carH * 0.5, carCx + carW * 0.5, carCy + carH * 0.5);
  carG.addColorStop(0, '#F4F4F5');
  carG.addColorStop(0.5, '#A1A1AA');
  carG.addColorStop(1, '#52525B');
  roundRectPath(ctx, carCx - carW * 0.5, carCy - carH * 0.5, carW, carH, carH * 0.45);
  ctx.fillStyle = carG;
  ctx.fill();
  // Tinted panoramic glass roof
  roundRectPath(ctx, carCx - carW * 0.26, carCy - carH * 0.34, carW * 0.48, carH * 0.68, carH * 0.26);
  ctx.fillStyle = '#09090B';
  ctx.fill();
  // Neon green glow under EV
  ctx.save();
  ctx.shadowColor = config.accentColor || '#22C55E';
  ctx.shadowBlur = 20;
  roundRectPath(ctx, c4x + c4w * 0.08, c4y + c4h * 0.79, c4w * 0.84, c4h * 0.08, 6);
  ctx.fillStyle = '#18181B';
  ctx.fill();
  roundRectPath(ctx, c4x + c4w * 0.08, c4y + c4h * 0.79, c4w * 0.84 * evP, c4h * 0.08, 6);
  ctx.fillStyle = config.accentColor || '#22C55E';
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#A1A1AA';
  ctx.font = `700 ${Math.round(c4w * 0.044)}px "Space Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(evP * 100)}%`, c4x + c4w * 0.92, c4y + c4h * 0.7);
  ctx.restore();

  // --- TILE 5: Next Flight Boarding Card (Top-Right Dark) ---
  const c5x = bx0 + c1w + gap;
  const c5y = by0;
  const c5w = boardW - c1w - gap;
  const c5h = boardH * 0.32;
  drawCard(c5x, c5y, c5w, c5h, true);
  ctx.save();
  ctx.fillStyle = '#A1A1AA';
  ctx.font = `700 ${Math.round(c5w * 0.052)}px "Space Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('NEXT FLIGHT · EK 048', c5x + c5w * 0.1, c5y + c5h * 0.1);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(c5w * 0.11)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(flightFrom, c5x + c5w * 0.1, c5y + c5h * 0.25);
  ctx.fillStyle = '#38BDF8';
  ctx.font = `700 ${Math.round(c5w * 0.06)}px "Space Mono", monospace`;
  ctx.fillText('STR  ────── ✈ ──────  DXB', c5x + c5w * 0.1, c5y + c5h * 0.49);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(c5w * 0.11)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(flightTo, c5x + c5w * 0.1, c5y + c5h * 0.66);
  ctx.restore();

  // --- TILE 6: Active Phone Call Card (Mid-Right White) ---
  const c6x = c5x;
  const c6y = c5y + c5h + gap;
  const c6w = c5w;
  const c6h = boardH * 0.22;
  drawCard(c6x, c6y, c6w, c6h, false);
  ctx.save();
  ctx.fillStyle = '#16A34A';
  ctx.font = `700 ${Math.round(c6w * 0.05)}px "Space Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('ACTIVE CALL · 02:14', c6x + c6w * 0.5, c6y + c6h * 0.12);
  ctx.fillStyle = '#09090B';
  ctx.font = `800 ${Math.round(c6w * 0.12)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(caller, c6x + c6w * 0.5, c6y + c6h * 0.3);
  // Green & Red call action dots + animated voice bars
  const callR = Math.max(6, c6h * 0.13);
  ctx.beginPath();
  ctx.arc(c6x + c6w * 0.26, c6y + c6h * 0.74, callR, 0, Math.PI * 2);
  ctx.fillStyle = '#22C55E';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c6x + c6w * 0.74, c6y + c6h * 0.74, callR, 0, Math.PI * 2);
  ctx.fillStyle = '#EF4444';
  ctx.fill();
  for (let v = 0; v < 5; v++) {
    const vh = c6h * (0.06 + Math.abs(Math.sin(t * 7 + v * 1.1)) * 0.14);
    ctx.fillStyle = '#18181B';
    roundRectPath(ctx, c6x + c6w * 0.42 + v * (c6w * 0.04), c6y + c6h * 0.74 - vh * 0.5, c6w * 0.022, vh, 2);
    ctx.fill();
  }
  ctx.restore();

  // --- TILE 7: Live GPS Route Map (Bottom-Right Dark) ---
  const c7x = bx0 + c4w + gap;
  const c7y = c6y + c6h + gap;
  const c7w = boardW - c4w - gap;
  const c7h = boardH - (c7y - by0);
  drawCard(c7x, c7y, c7w, c7h, true);
  ctx.save();
  roundRectPath(ctx, c7x, c7y, c7w, c7h, r);
  ctx.clip();
  // Subtle dark street grid
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = Math.max(1, c7w * 0.008);
  for (let g = 1; g < 6; g++) {
    ctx.beginPath();
    ctx.moveTo(c7x + (c7w * g) / 6, c7y);
    ctx.lineTo(c7x + (c7w * g) / 6, c7y + c7h);
    ctx.moveTo(c7x, c7y + (c7h * g) / 6);
    ctx.lineTo(c7x + c7w, c7y + (c7h * g) / 6);
    ctx.stroke();
  }
  // Glowing blue navigation route polyline
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = Math.max(3, c7w * 0.032);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(c7x + c7w * 0.2, c7y + c7h * 0.85);
  ctx.lineTo(c7x + c7w * 0.32, c7y + c7h * 0.58);
  ctx.lineTo(c7x + c7w * 0.66, c7y + c7h * 0.45);
  ctx.lineTo(c7x + c7w * 0.78, c7y + c7h * 0.22);
  ctx.stroke();
  // Pulsing live GPS dot
  const gpsP = (Math.sin(t * 4) + 1) * 0.5;
  ctx.beginPath();
  ctx.arc(c7x + c7w * 0.78, c7y + c7h * 0.22, Math.max(3, c7w * (0.045 + gpsP * 0.025)), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(56,189,248,0.28)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c7x + c7w * 0.78, c7y + c7h * 0.22, Math.max(2, c7w * 0.032), 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(c7w * 0.072)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('12 min · 8.4 km', c7x + c7w * 0.09, c7y + c7h * 0.92);
  ctx.restore();

  ctx.restore();
}

/**
 * Universal renderer for EVERY editable MinimalDecorElement (single dot, ring,
 * dashed-ring, line, arc, cross, star, card, barcode, petal, daisy, map pin,
 * bracket, ribbon, spotlight, badge, phone mockup, glow orb, watermark, or Bento widget).
 * Every item gets an accurate clickable hitbox (minimum 28px so even a tiny dot is clickable!)
 * and supports custom uploaded PNG replacement.
 */
function drawDecorElement(
  ctx: CanvasRenderingContext2D,
  d: MinimalDecorElement,
  w: number,
  h: number,
  t: number,
  customImages?: Map<string, HTMLImageElement>,
  hitBoxesOut?: MinimalHitBox[],
  selectedElement?: { kind: 'text' | 'visual' | 'decor'; id: string } | null,
  isRecording?: boolean
) {
  if (!d.visible) return;
  const localT = t - d.appearAt;
  if (localT < 0 && d.animation !== 'none') return;

  const minDim = Math.min(w, h);
  const pop =
    d.animation === 'none' ? 1 : easeOutBack(clamp(localT / 0.48, 0, 1));
  const pulseScale =
    d.animation === 'pulse' ? 1 + Math.sin(t * 3.4) * 0.08 : 1;
  const floatY =
    d.animation === 'float' ? Math.sin(t * 1.45 + d.x * 6) * minDim * 0.012 : 0;
  const spinRad =
    d.animation === 'spin' ? t * 0.35 : 0;

  let cx = d.x * w;
  let cy = d.y * h + floatY;
  if (d.animation === 'orbit') {
    const oR = (d.orbitRadius ?? 0.25) * minDim;
    const ang = (d.orbitAngle ?? 0) + t * (d.orbitSpeed ?? 0.55);
    cx = d.x * w + Math.cos(ang) * oR;
    cy = d.y * h + Math.sin(ang) * oR;
  }

  const ew = Math.max(4, d.w * minDim * pop * pulseScale);
  const eh = Math.max(4, d.h * minDim * pop * pulseScale);
  const sw = Math.max(1, d.strokeWidth * minDim);
  const rotRad = (d.rotation * Math.PI) / 180 + spinRad;

  ctx.save();
  ctx.globalAlpha = clamp(d.opacity * (d.animation === 'none' ? 1 : clamp(localT / 0.25, 0, 1)), 0, 1);
  if (d.blur > 0.5) {
    ctx.filter = `blur(${Math.round((d.blur / 1080) * minDim)}px)`;
  }
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);

  // If user replaced this dot/shape with their own custom uploaded PNG/image!
  const customImg = d.customImageUrl ? customImages?.get(d.customImageUrl) : undefined;
  if (customImg && customImg.complete && customImg.naturalWidth > 0) {
    const sc = Math.min(ew / customImg.naturalWidth, eh / customImg.naturalHeight);
    const dw = customImg.naturalWidth * sc;
    const dh = customImg.naturalHeight * sc;
    ctx.drawImage(customImg, -dw * 0.5, -dh * 0.5, dw, dh);
  } else {
    switch (d.shape) {
      case 'dot': {
        const rad = Math.max(1.5, Math.min(ew, eh) * 0.5);
        if (d.color2 && d.strokeWidth > 0.004) {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1.5, rad + sw * 0.6), 0, Math.PI * 2);
          ctx.fillStyle = d.color2;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();
        break;
      }
      case 'ring':
      case 'dashed-ring': {
        const rad = Math.max(2, Math.min(ew, eh) * 0.5);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = sw;
        if (d.shape === 'dashed-ring' || d.dashed) {
          ctx.setLineDash([Math.max(4, sw * 2.4), Math.max(4, sw * 2.1)]);
        }
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }
      case 'line': {
        ctx.strokeStyle = d.color;
        ctx.lineWidth = sw;
        ctx.lineCap = 'round';
        if (d.dashed) ctx.setLineDash([Math.max(5, sw * 2.4), Math.max(5, sw * 2)]);
        ctx.beginPath();
        ctx.moveTo(-ew * 0.5, 0);
        ctx.lineTo(ew * 0.5, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }
      case 'arc': {
        const rad = Math.max(3, Math.min(ew, eh) * 0.5);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = sw;
        ctx.lineCap = 'round';
        if (d.dashed) ctx.setLineDash([Math.max(5, sw * 2.2), Math.max(5, sw * 2)]);
        ctx.beginPath();
        ctx.arc(0, 0, rad, -Math.PI * 0.25, Math.PI * 0.65);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }
      case 'plus-cross': {
        const arm = Math.max(3, Math.min(ew, eh) * 0.5);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = sw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-arm, 0);
        ctx.lineTo(arm, 0);
        ctx.moveTo(0, -arm);
        ctx.lineTo(0, arm);
        ctx.stroke();
        break;
      }
      case 'diamond-star': {
        const r = Math.max(3, Math.min(ew, eh) * 0.5);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.fill();
        break;
      }
      case 'pill-card': {
        const cr = Math.min(ew, eh) * clamp(d.cornerRadius, 0, 0.5);
        if (d.color !== 'transparent') {
          ctx.shadowColor = 'rgba(15,23,42,0.12)';
          ctx.shadowBlur = Math.min(28, minDim * 0.03);
          ctx.shadowOffsetY = Math.min(12, minDim * 0.01);
          roundRectPath(ctx, -ew * 0.5, -eh * 0.5, ew, eh, cr);
          ctx.fillStyle = d.color;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        if (d.color2 && (d.dashed || d.color === 'transparent' || d.strokeWidth >= 0.002)) {
          roundRectPath(ctx, -ew * 0.5, -eh * 0.5, ew, eh, cr);
          ctx.strokeStyle = d.color2;
          ctx.lineWidth = sw;
          if (d.dashed) ctx.setLineDash([Math.max(6, sw * 2.2), Math.max(5, sw * 1.8)]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (d.labelText) {
          ctx.fillStyle = d.color2 || '#FFFFFF';
          ctx.font = `700 ${Math.max(10, Math.round(Math.min(ew, eh) * 0.22))}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.labelText, 0, 0);
        }
        break;
      }
      case 'badge-circle': {
        const rad = Math.max(4, Math.min(ew, eh) * 0.5);
        ctx.shadowColor = 'rgba(15,23,42,0.16)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.shadowBlur = 0;
        if (d.labelText === 'S' && rad > 26) {
          drawFintechCrescentLogo(ctx, 0, 0, rad * 0.56, d.color2 || '#34D399', '#FB7185');
        } else if (d.labelText) {
          ctx.fillStyle = d.color2 || '#FFFFFF';
          ctx.font = `800 ${Math.max(9, Math.round(rad * 0.92))}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.labelText, 0, 1);
        }
        break;
      }
      case 'barcode': {
        drawBarcodeGraphic(ctx, -ew * 0.5, -eh * 0.45, ew, eh * 0.72, d.color);
        if (d.subText) {
          ctx.fillStyle = d.color;
          ctx.font = `700 ${Math.max(9, Math.round(eh * 0.34))}px "Space Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(d.subText, 0, eh * 0.34);
        }
        break;
      }
      case 'petal-cluster': {
        ctx.fillStyle = d.color;
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i - 1.5) * 0.38);
          ctx.beginPath();
          ctx.ellipse(ew * 0.16, 0, Math.max(2, ew * 0.38), Math.max(2, eh * 0.19), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      case 'daisy-flower': {
        const petals = d.labelText === '5' ? 5 : 14;
        drawCobaltDaisy(ctx, 0, 0, Math.max(6, Math.min(ew, eh) * 0.5), d.color, 0, petals);
        break;
      }
      case 'map-pin': {
        const pr = Math.max(4, ew * 0.45);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(0, -pr * 0.45, pr, Math.PI, 0, false);
        ctx.lineTo(0, pr * 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -pr * 0.45, Math.max(1.5, pr * 0.4), 0, Math.PI * 2);
        ctx.fillStyle = d.color2 || '#FFFFFF';
        ctx.fill();
        break;
      }
      case 'bracket-corner': {
        ctx.strokeStyle = d.color;
        ctx.lineWidth = sw;
        ctx.lineCap = 'square';
        ctx.beginPath();
        ctx.moveTo(-ew * 0.5, eh * 0.5);
        ctx.lineTo(-ew * 0.5, -eh * 0.5);
        ctx.lineTo(ew * 0.5, -eh * 0.5);
        ctx.stroke();
        break;
      }
      case 'ribbon-wave': {
        ctx.strokeStyle = d.color;
        ctx.lineWidth = Math.max(6, sw);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-ew * 0.5, eh * 0.35);
        ctx.bezierCurveTo(-ew * 0.18, -eh * 0.42, ew * 0.18, eh * 0.42, ew * 0.5, -eh * 0.35);
        ctx.stroke();
        if (d.dashed && d.color2) {
          ctx.strokeStyle = d.color2;
          ctx.lineWidth = Math.max(2, sw * 0.14);
          ctx.setLineDash([Math.max(8, sw * 0.4), Math.max(8, sw * 0.4)]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        break;
      }
      case 'spotlight-cone': {
        const g = ctx.createLinearGradient(0, -eh * 0.5, 0, eh * 0.5);
        g.addColorStop(0, d.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-ew * 0.16, -eh * 0.5);
        ctx.lineTo(ew * 0.16, -eh * 0.5);
        ctx.lineTo(ew * 0.5, eh * 0.5);
        ctx.lineTo(-ew * 0.5, eh * 0.5);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'phone-mockup': {
        ctx.shadowColor = 'rgba(15,23,42,0.18)';
        ctx.shadowBlur = 22;
        roundRectPath(ctx, -ew * 0.5, -eh * 0.5, ew, eh, ew * 0.14);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.shadowBlur = 0;
        const bz = Math.max(4, ew * 0.05);
        roundRectPath(ctx, -ew * 0.5 + bz, -eh * 0.5 + bz, ew - bz * 2, eh - bz * 2, ew * 0.11);
        ctx.fillStyle = d.color;
        ctx.fill();
        if (d.labelText) {
          ctx.fillStyle = d.color2 || '#18181B';
          ctx.font = `800 ${Math.max(10, Math.round(ew * 0.14))}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.labelText, 0, 0);
        }
        break;
      }
      case 'glow-orb': {
        const rad = Math.max(4, Math.max(ew, eh) * 0.5);
        const rg = ctx.createRadialGradient(0, 0, rad * 0.05, 0, 0, rad);
        rg.addColorStop(0, d.color);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(2, ew * 0.5), Math.max(2, eh * 0.5), 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'watermark-symbol': {
        ctx.fillStyle = d.color;
        ctx.font = `800 ${Math.max(18, Math.round(Math.min(ew, eh) * 0.92))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.labelText || '?', 0, 0);
        break;
      }
      case 'bento-widget': {
        const cr = Math.min(ew, eh) * 0.14;
        const isDarkWidget = d.color.toLowerCase() === '#09090b' || d.color.toLowerCase() === '#18181b';
        ctx.shadowColor = 'rgba(0,0,0,0.22)';
        ctx.shadowBlur = minDim * 0.03;
        ctx.shadowOffsetY = minDim * 0.01;
        roundRectPath(ctx, -ew * 0.5, -eh * 0.5, ew, eh, cr);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.shadowBlur = 0;
        const fg = isDarkWidget ? '#FFFFFF' : '#09090B';
        const acc = d.color2 || '#22C55E';

        if (d.widgetKind === 'calendar') {
          ctx.fillStyle = fg;
          ctx.font = `700 ${Math.round(ew * 0.09)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(d.labelText || 'Activity', -ew * 0.41, -eh * 0.4);
          ctx.fillStyle = '#71717A';
          ctx.font = `600 ${Math.round(ew * 0.052)}px "Space Mono", monospace`;
          ctx.fillText(d.subText || 'DECEMBER', -ew * 0.41, -eh * 0.24);
          const dotR = Math.max(2, ew * 0.032);
          for (let rr = 0; rr < 4; rr++) {
            for (let cc = 0; cc < 7; cc++) {
              const idx = rr * 7 + cc;
              const dx = -ew * 0.37 + cc * (ew * 0.123);
              const dy = -eh * 0.03 + rr * (eh * 0.13);
              ctx.beginPath();
              ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
              ctx.fillStyle = idx === 11 || idx === 18 ? '#EF4444' : idx < Math.floor(14 + t * 2.5) ? acc : '#E4E4E7';
              ctx.fill();
            }
          }
        } else if (d.widgetKind === 'battery') {
          const battPct = Math.round(21 + easeOutCubic(clamp(t / 2.2, 0, 1)) * 57);
          ctx.fillStyle = fg;
          ctx.font = `800 ${Math.round(ew * 0.22)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`${battPct}%`, -ew * 0.38, -eh * 0.38);
          ctx.fillStyle = '#A1A1AA';
          ctx.font = `600 ${Math.round(ew * 0.082)}px "Space Mono", monospace`;
          ctx.fillText(d.subText || 'FAST CHARGE', -ew * 0.38, -eh * 0.12);
          const filled = Math.round((battPct / 100) * 8);
          for (let b = 0; b < 8; b++) {
            roundRectPath(ctx, -ew * 0.38 + b * (ew * 0.098), eh * 0.08, Math.max(2, ew * 0.072), eh * 0.3, 3);
            ctx.fillStyle = b < filled ? acc : '#27272A';
            ctx.fill();
          }
        } else if (d.widgetKind === 'clock') {
          const clkR = Math.max(6, Math.min(ew, eh) * 0.38);
          ctx.beginPath();
          ctx.arc(0, 0, clkR, 0, Math.PI * 2);
          ctx.strokeStyle = '#E4E4E7';
          ctx.lineWidth = Math.max(1.5, clkR * 0.07);
          ctx.stroke();
          ctx.strokeStyle = fg;
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(2, clkR * 0.09);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(-0.9) * clkR * 0.48, Math.sin(-0.9) * clkR * 0.48);
          ctx.stroke();
          ctx.strokeStyle = acc;
          ctx.lineWidth = Math.max(1.4, clkR * 0.045);
          const sAng = t * Math.PI * 0.85 - Math.PI * 0.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(sAng) * clkR * 0.78, Math.sin(sAng) * clkR * 0.78);
          ctx.stroke();
        } else if (d.widgetKind === 'ev') {
          const evP = easeOutCubic(clamp((t - 0.6) / 2.2, 0.25, 1));
          ctx.fillStyle = fg;
          ctx.font = `700 ${Math.round(ew * 0.072)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(d.labelText || 'Mercedes-Benz', -ew * 0.42, -eh * 0.41);
          ctx.fillStyle = acc;
          ctx.font = `700 ${Math.round(ew * 0.045)}px "Space Mono", monospace`;
          ctx.fillText(d.subText || 'SUPERCHARGING · 250KW', -ew * 0.42, -eh * 0.27);
          roundRectPath(ctx, -ew * 0.3, -eh * 0.08, ew * 0.6, eh * 0.22, eh * 0.11);
          ctx.fillStyle = '#D4D4D8';
          ctx.fill();
          roundRectPath(ctx, -ew * 0.14, -eh * 0.04, ew * 0.28, eh * 0.14, eh * 0.06);
          ctx.fillStyle = '#09090B';
          ctx.fill();
          roundRectPath(ctx, -ew * 0.42, eh * 0.28, ew * 0.84, eh * 0.1, 6);
          ctx.fillStyle = '#27272A';
          ctx.fill();
          roundRectPath(ctx, -ew * 0.42, eh * 0.28, ew * 0.84 * evP, eh * 0.1, 6);
          ctx.fillStyle = acc;
          ctx.fill();
        } else if (d.widgetKind === 'desktop-cal') {
          const months = ['APRIL', 'MAY', 'JUNE', 'JULY', 'AUG', 'SEP'];
          const mIdx = Math.min(months.length - 1, Math.floor(t * 1.15));
          roundRectPath(ctx, -ew * 0.5, -eh * 0.5, ew, eh * 0.3, cr);
          ctx.fillStyle = acc;
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `800 ${Math.round(ew * 0.13)}px "Space Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.labelText && d.labelText !== 'MAY' ? d.labelText : months[mIdx], 0, -eh * 0.35);
          ctx.fillStyle = '#18181B';
          ctx.font = `800 ${Math.round(ew * 0.34)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(String(12 + mIdx * 3), 0, eh * 0.14);
        } else {
          // Flight, Call, GPS clean editable cards
          ctx.fillStyle = acc;
          ctx.font = `700 ${Math.max(8, Math.round(ew * 0.056))}px "Space Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(d.subText || 'LIVE WIDGET', -ew * 0.4, -eh * 0.38);
          ctx.fillStyle = fg;
          ctx.font = `800 ${Math.max(10, Math.round(ew * 0.1))}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(d.labelText || d.label, -ew * 0.4, -eh * 0.12);
          if (d.widgetKind === 'gps') {
            ctx.strokeStyle = acc;
            ctx.lineWidth = Math.max(2.5, ew * 0.03);
            ctx.beginPath();
            ctx.moveTo(-ew * 0.32, eh * 0.34);
            ctx.lineTo(0, eh * 0.14);
            ctx.lineTo(ew * 0.3, eh * 0.02);
            ctx.stroke();
          } else if (d.widgetKind === 'call') {
            ctx.beginPath();
            ctx.arc(-ew * 0.22, eh * 0.25, Math.max(4, eh * 0.13), 0, Math.PI * 2);
            ctx.fillStyle = '#22C55E';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ew * 0.22, eh * 0.25, Math.max(4, eh * 0.13), 0, Math.PI * 2);
            ctx.fillStyle = '#EF4444';
            ctx.fill();
          }
        }
        break;
      }
    }
  }
  ctx.restore();

  // Comfortable clickable hitbox (min 28x28 so even a single tiny dot is effortless to click & drag!)
  const hitW = Math.max(28, ew + 12);
  const hitH = Math.max(28, eh + 12);
  const bx = cx - hitW * 0.5;
  const by = cy - hitH * 0.5;
  if (hitBoxesOut) {
    hitBoxesOut.push({ kind: 'decor', id: d.id, x: bx, y: by, w: hitW, h: hitH });
  }

  if (!isRecording && selectedElement?.kind === 'decor' && selectedElement.id === d.id) {
    ctx.save();
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = Math.max(2, minDim * 0.0028);
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(bx, by, hitW, hitH);
    ctx.setLineDash([]);
    // Crisp blue selection corner handles
    const hs = Math.max(5, minDim * 0.008);
    ctx.fillStyle = '#2563EB';
    [
      [bx, by],
      [bx + hitW, by],
      [bx, by + hitH],
      [bx + hitW, by + hitH],
    ].forEach(([hx, hy]) => {
      ctx.fillRect(hx - hs * 0.5, hy - hs * 0.5, hs, hs);
    });
    ctx.restore();
  }
}

function drawVisualElement(
  ctx: CanvasRenderingContext2D,
  v: MinimalVisualElement,
  w: number,
  h: number,
  timeSec: number,
  accentColor: string,
  customImages?: Map<string, HTMLImageElement>,
  overridePos?: { x: number; y: number; scale?: number; rotation?: number },
  hitBoxesOut?: MinimalHitBox[],
  selectedElement?: { kind: 'text' | 'visual' | 'decor'; id: string } | null,
  isRecording?: boolean
) {
  if (!v.visible) return;
  const elapsed = timeSec - v.appearAt;
  if (elapsed < 0 && !overridePos) return;

  const p = clamp(elapsed / Math.max(0.12, v.animDuration), 0, 1);
  const eased = easeOutCubic(p);

  const minDim = Math.min(w, h);
  const baseSize = minDim * (overridePos?.scale ?? v.scale);
  let cx = (overridePos?.x ?? v.x) * w;
  let cy = (overridePos?.y ?? v.y) * h;
  let scaleAnim = 1;
  let rotRad = ((overridePos?.rotation ?? v.rotation) * Math.PI) / 180;
  let alpha = v.opacity * eased;

  if (v.animation === 'scale-pop') {
    scaleAnim = 0.72 + 0.28 * easeOutBack(p);
  } else if (v.animation === 'float') {
    scaleAnim = 0.85 + 0.15 * eased;
    cy += Math.sin(timeSec * 2.1 + v.x * 5) * minDim * 0.015;
  } else if (v.animation === 'slide-in') {
    const dir = v.x < 0.5 ? -1 : 1;
    cx += (1 - easeOutExpo(p)) * minDim * 0.22 * dir;
  } else if (v.animation === 'spin-slow') {
    scaleAnim = 0.82 + 0.18 * eased;
    rotRad += timeSec * 0.22;
  } else if (v.animation === 'pendulum') {
    scaleAnim = 0.85 + 0.15 * eased;
    rotRad += Math.sin(timeSec * 1.9 + v.y * 4) * 0.08;
  } else if (v.animation === 'reveal-mask') {
    scaleAnim = 1.06 - 0.06 * eased;
  }

  const drawSize = baseSize * scaleAnim;
  const img = v.customImageUrl
    ? customImages?.get(v.customImageUrl) ?? customImages?.get(v.id)
    : undefined;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);

  if (v.shadowStrength > 0.02) {
    ctx.shadowColor = `rgba(0,0,0,${0.48 * v.shadowStrength})`;
    ctx.shadowBlur = minDim * 0.045 * v.shadowStrength;
    ctx.shadowOffsetX = minDim * 0.012 * v.shadowStrength;
    ctx.shadowOffsetY = minDim * 0.028 * v.shadowStrength;
  }

  const applyMask = () => {
    if (v.maskShape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, drawSize * 0.5, 0, Math.PI * 2);
      ctx.clip();
    } else if (v.maskShape === 'rounded') {
      roundRectPath(
        ctx,
        -drawSize * 0.5,
        -drawSize * 0.5,
        drawSize,
        drawSize,
        (v.cornerRadius / 100) * drawSize
      );
      ctx.clip();
    } else if (v.maskShape === 'square') {
      ctx.beginPath();
      ctx.rect(-drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.clip();
    }
  };

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    if (v.grayscale) {
      ctx.filter = 'grayscale(100%) contrast(1.08)';
    }
    if (v.maskShape !== 'none') {
      // Draw shadow shape first before clipping if masked
      ctx.save();
      ctx.fillStyle = '#09090B';
      if (v.maskShape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, drawSize * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (v.maskShape === 'rounded') {
        roundRectPath(
          ctx,
          -drawSize * 0.5,
          -drawSize * 0.5,
          drawSize,
          drawSize,
          (v.cornerRadius / 100) * drawSize
        );
        ctx.fill();
      } else {
        ctx.fillRect(-drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      }
      ctx.restore();
      ctx.shadowColor = 'transparent';
      applyMask();
      const coverScale = Math.max(drawSize / img.naturalWidth, drawSize / img.naturalHeight);
      const dw = img.naturalWidth * coverScale;
      const dh = img.naturalHeight * coverScale;
      ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
    } else {
      const fitScale = Math.min(drawSize / img.naturalWidth, drawSize / img.naturalHeight);
      const dw = img.naturalWidth * fitScale;
      const dh = img.naturalHeight * fitScale;
      ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
    }
    ctx.restore();
  } else {
    ctx.save();
    if (v.grayscale) {
      ctx.filter = 'grayscale(100%) contrast(1.08)';
    }
    if (v.maskShape !== 'none') {
      applyMask();
    }
    drawBuiltInMinimalProp(ctx, v.builtInProp, drawSize, timeSec, accentColor);
    ctx.restore();
  }

  ctx.restore();

  if (hitBoxesOut) {
    hitBoxesOut.push({
      kind: 'visual',
      id: v.id,
      x: cx - drawSize * 0.5,
      y: cy - drawSize * 0.5,
      w: drawSize,
      h: drawSize,
    });
  }

  if (!isRecording && selectedElement?.kind === 'visual' && selectedElement.id === v.id) {
    ctx.save();
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = Math.max(2, minDim * 0.003);
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
  }
}

function drawTextElement(
  ctx: CanvasRenderingContext2D,
  el: MinimalTextElement,
  w: number,
  h: number,
  timeSec: number,
  hitBoxesOut?: MinimalHitBox[],
  selectedElement?: { kind: 'text' | 'visual' | 'decor'; id: string } | null,
  isRecording?: boolean,
  extraBlurPx = 0
) {
  if (!el.visible) return;
  const elapsed = timeSec - el.appearAt;
  if (elapsed < 0) return;

  const p = clamp(elapsed / Math.max(0.1, el.animDuration), 0, 1);
  const eased = easeOutCubic(p);

  const baseW = Math.min(w, h);
  const { css, px } = buildFontString(el, baseW);

  let rawText = el.uppercase ? el.text.toUpperCase() : el.text;
  if (el.animation === 'count-up' || el.role === 'counter') {
    rawText = formatAnimatedCounter(rawText, p);
  } else if (el.animation === 'typewriter') {
    const chars = Math.max(1, Math.round(rawText.length * eased));
    rawText = rawText.slice(0, chars);
  }

  ctx.save();
  ctx.font = css;
  ctx.textAlign = el.align;
  ctx.textBaseline = 'middle';

  const maxPx = w * el.maxWidth;
  const lines = wrapTextLines(ctx, rawText, maxPx);
  const lineHeight = px * 1.22;
  const totalH = lines.length * lineHeight;

  let tx = el.x * w;
  let ty = el.y * h;
  let alpha = el.opacity * eased;
  let scale = 1;
  let blurPx = extraBlurPx;

  if (el.animation === 'blur-pop') {
    blurPx += (1 - eased) * Math.max(6, baseW * 0.016);
    scale = 0.94 + 0.06 * eased;
  } else if (el.animation === 'slide-up') {
    ty += (1 - eased) * baseW * 0.055;
  } else if (el.animation === 'scale-snap') {
    scale = 0.72 + 0.28 * easeOutBack(p);
  }

  ctx.translate(tx, ty);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp(alpha, 0, 1);

  if (blurPx > 0.3) {
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  }

  if (el.glowColor && (el.glowBlur ?? 0) > 0) {
    ctx.shadowColor = el.glowColor;
    ctx.shadowBlur = ((el.glowBlur ?? 20) * baseW) / 1080;
  } else if ((el.shadowBlur ?? 0) > 0) {
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = ((el.shadowBlur ?? 12) * baseW) / 1080;
    ctx.shadowOffsetY = (4 * baseW) / 1080;
  }

  ctx.fillStyle = el.color;
  let maxLineW = 0;
  lines.forEach((line, idx) => {
    const ly = -totalH * 0.5 + lineHeight * (idx + 0.5);
    const mw = ctx.measureText(line).width;
    if (mw > maxLineW) maxLineW = mw;

    if (el.role === 'frost') {
      // Frosted icy gradient text look (like "Iceman")
      const grad = ctx.createLinearGradient(0, ly - px * 0.5, 0, ly + px * 0.5);
      grad.addColorStop(0, '#E0F2FE');
      grad.addColorStop(0.45, el.color);
      grad.addColorStop(1, '#082F49');
      ctx.fillStyle = grad;
      ctx.fillText(line, 0, ly);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1, px * 0.025);
      ctx.strokeText(line, 0, ly);
    } else {
      ctx.fillText(line, 0, ly);
    }
  });

  ctx.restore();

  const boxW = Math.max(maxLineW + 18, baseW * 0.14);
  const boxH = Math.max(totalH + 14, px * 1.2);
  const boxX =
    el.align === 'left'
      ? tx - 9
      : el.align === 'right'
        ? tx - boxW + 9
        : tx - boxW * 0.5;
  const boxY = ty - boxH * 0.5;

  if (hitBoxesOut) {
    hitBoxesOut.push({ kind: 'text', id: el.id, x: boxX, y: boxY, w: boxW, h: boxH });
  }

  if (!isRecording && selectedElement?.kind === 'text' && selectedElement.id === el.id) {
    ctx.save();
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = Math.max(2, baseW * 0.0028);
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.restore();
  }
}

/**
 * Main render function for all 30 Minimal Editing Templates.
 * Supports arbitrary canvas resolution (9:16, 16:9, 1:1), transparent overlays,
 * custom uploaded images replacing any element, and click/drag hitboxes.
 */
export function renderMinimalTemplateFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: MinimalTemplateSceneConfig,
  rawTimeSec: number,
  options: MinimalRenderOptions = {}
) {
  const { customImages, selectedElement, hitBoxesOut, isRecording } = options;
  if (hitBoxesOut) hitBoxesOut.length = 0;

  const t = Math.max(0, rawTimeSec) * (config.speed || 1);
  const minDim = Math.min(w, h);
  const tid = config.templateId;

  ctx.clearRect(0, 0, w, h);

  // Determine dark mode / polarity flip background
  const flipProgress =
    tid === 'polarity-flip'
      ? clamp((t - 2.15) / 0.35, 0, 1)
      : tid === 'kinetic-color-pop'
        ? clamp((t - 1.45) / 0.14, 0, 1)
        : 0;
  const isPolarityLight = (tid === 'polarity-flip' || tid === 'kinetic-color-pop') && flipProgress > 0.5;
  const isDarkBg =
    tid === 'noir-crimson-punch' ||
    tid === 'spotlight-fall' ||
    tid === 'dark-masks-indifference' ||
    tid === 'forex-film-noir' ||
    tid === 'kinetic-glow-word' ||
    (tid === 'polarity-flip' && !isPolarityLight);

  // 1. Background
  if (!config.transparentBg) {
    if (tid === 'polarity-flip') {
      if (isPolarityLight) {
        const g = ctx.createRadialGradient(w * 0.25, h * 0.15, minDim * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.55, config.bgColor2 || '#D8D8DC');
        g.addColorStop(1, '#9CA3AF');
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = config.bgColor || '#0A0A0C';
      }
      ctx.fillRect(0, 0, w, h);
    } else if (tid === 'kinetic-color-pop') {
      ctx.fillStyle = isPolarityLight ? config.bgColor2 || '#F9735B' : config.bgColor || '#FEF3C7';
      ctx.fillRect(0, 0, w, h);
    } else if (tid === 'brutal-truth-topdown' || tid === 'surveillance-triad' || tid === 'bento-os-dashboard') {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.48, minDim * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
      g.addColorStop(0, config.bgColor);
      g.addColorStop(0.68, config.bgColor);
      g.addColorStop(1, config.bgColor2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (tid === 'magnifying-lens' || tid === 'radar-mindset' || tid === 'brain-word-split') {
      const g = ctx.createRadialGradient(w * 0.18, h * 0.12, minDim * 0.05, w * 0.6, h * 0.65, Math.max(w, h) * 0.9);
      g.addColorStop(0, '#FAFAFA');
      g.addColorStop(0.5, config.bgColor);
      g.addColorStop(1, config.bgColor2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (tid === 'fintech-coral-wipe') {
      ctx.fillStyle = config.bgColor || '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, config.bgColor);
      g.addColorStop(1, config.bgColor2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // 2. Architectural Grid / Light Rays Layer
  const patchGrid =
    tid === 'graph-specimen' ||
    tid === 'compass-cursor-box' ||
    tid === 'cream-grid-spotlight' ||
    tid === 'peach-counter-calendar';
  drawGridOverlay(
    ctx,
    w,
    h,
    config.gridStyle,
    config.gridOpacity,
    isDarkBg,
    t,
    patchGrid,
    config.gridColor,
    config.gridScale
  );

  const hasEditableDecors = Array.isArray(config.decors);
  const backDecors = hasEditableDecors
    ? (config.decors ?? []).filter((d) => d.layer !== 'front')
    : [];
  const frontDecors = hasEditableDecors
    ? (config.decors ?? []).filter((d) => d.layer === 'front')
    : [];

  // Render editable BACK graphic / dot / shape layers first
  if (config.showDecor && hasEditableDecors && tid !== 'bento-os-dashboard') {
    if (tid === 'cobalt-editorial-poster' || tid === 'cobalt-dandelion-poster' || tid === 'cobalt-hourglass-poster') {
      drawCobaltSunlightShadow(ctx, w, h, t);
    }
    backDecors.forEach((d) =>
      drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
    );
  }

  // 3. Legacy Static Scenic Decor (only runs if a scene has no decomposed decors array)
  if (!hasEditableDecors && config.showDecor) {
  if (tid === 'orbital-product') {
    drawBlurredCornerPetals(ctx, w, h, t, '#09090B');
    const ringP = easeOutCubic(clamp(t / 0.85, 0, 1));
    const ringR = minDim * 0.34 * (0.88 + 0.12 * ringP);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(t * 0.14);
    ctx.strokeStyle = config.accentColor;
    ctx.globalAlpha = 0.65 * ringP;
    ctx.lineWidth = Math.max(1.4, minDim * 0.0022);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, -Math.PI * 0.25, Math.PI * 0.72);
    ctx.stroke();
    ctx.setLineDash([minDim * 0.006, minDim * 0.011]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 1.03, Math.PI * 0.75, Math.PI * 1.72);
    ctx.stroke();
    ctx.restore();
  }

  if (tid === 'overhead-caption' && config.showDecor) {
    drawBlurredCornerPetals(ctx, w, h, t, '#09090B');
    const ringP = easeOutCubic(clamp(t / 0.75, 0, 1));
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.strokeStyle = config.accentColor;
    ctx.globalAlpha = 0.55 * ringP;
    ctx.lineWidth = Math.max(1.2, minDim * 0.002);
    ctx.beginPath();
    ctx.arc(0, 0, minDim * 0.33, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-t * 0.18);
    ctx.setLineDash([minDim * 0.005, minDim * 0.01]);
    ctx.beginPath();
    ctx.arc(0, 0, minDim * 0.365, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (tid === 'graph-specimen' && config.showDecor) {
    drawBlurredCornerPetals(ctx, w, h, t, '#09090B');
  }

  if (tid === 'noir-crimson-punch' && config.showDecor) {
    // Subtle dark crimson radial breathing pulse
    const pulse = 0.65 + 0.35 * Math.sin(t * 4);
    const rg = ctx.createRadialGradient(w * 0.5, h * 0.52, minDim * 0.02, w * 0.5, h * 0.52, minDim * 0.45);
    rg.addColorStop(0, `rgba(220,38,38,${0.18 * pulse})`);
    rg.addColorStop(1, 'rgba(220,38,38,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }

  if (tid === 'bounding-box-finale') {
    // Drifting out-of-focus depth particles around the bounding box
    if (config.showDecor) {
      const floatEl = config.visuals.find((v) => v.role === 'floating') ?? config.visuals[0];
      if (floatEl && floatEl.visible) {
        const spots = [
          { x: 0.18, y: 0.12, s: 0.14, r: 22, blur: 6 },
          { x: 0.68, y: 0.16, s: 0.11, r: -40, blur: 3 },
          { x: 0.9, y: 0.3, s: 0.19, r: 50, blur: 8 },
          { x: 0.12, y: 0.82, s: 0.16, r: -25, blur: 7 },
          { x: 0.82, y: 0.78, s: 0.12, r: 18, blur: 4 },
        ];
        spots.forEach((sp, i) => {
          ctx.save();
          ctx.filter = `blur(${Math.round((sp.blur * minDim) / 1080)}px)`;
          const dy = Math.sin(t * 1.4 + i * 1.7) * 0.018;
          drawVisualElement(ctx, floatEl, w, h, t, config.accentColor, customImages, {
            x: sp.x,
            y: sp.y + dy,
            scale: sp.s,
            rotation: sp.r + t * 8 * (i % 2 === 0 ? 1 : -1),
          });
          ctx.restore();
        });
      }
    }

    // Dashed designer bounding box + 4 solid corner anchor dots
    const bp = easeOutExpo(clamp(t / 0.6, 0, 1));
    const bw = w * 0.76 * bp;
    const bh = h * 0.175;
    const bx = w * 0.5 - bw * 0.5;
    const by = h * 0.5 - bh * 0.5;
    ctx.save();
    ctx.strokeStyle = config.accentColor;
    ctx.lineWidth = Math.max(2, minDim * 0.0034);
    ctx.setLineDash([minDim * 0.014, minDim * 0.012]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);

    const dotR = Math.max(4, minDim * 0.011);
    ctx.fillStyle = config.accentColor;
    [
      [bx, by],
      [bx + bw, by],
      [bx, by + bh],
      [bx + bw, by + bh],
    ].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  if (tid === 'radar-mindset' && config.showDecor) {
    // Expanding concentric subtle radar rings
    const cx = w * 0.5;
    const cy = h * 0.5;
    for (let i = 0; i < 4; i++) {
      const phase = (t * 0.55 + i * 0.25) % 1;
      const rad = minDim * (0.2 + phase * 0.42);
      ctx.save();
      ctx.strokeStyle = config.accentColor;
      ctx.globalAlpha = (1 - phase) * 0.36;
      ctx.lineWidth = Math.max(1.5, minDim * 0.0025);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (tid === 'spotlight-fall' && config.showDecor) {
    // Volumetric top-down spotlight cone
    const cone = ctx.createRadialGradient(w * 0.5, 0, minDim * 0.02, w * 0.5, h * 0.28, h * 0.78);
    cone.addColorStop(0, 'rgba(255,255,255,0.68)');
    cone.addColorStop(0.32, 'rgba(255,255,255,0.22)');
    cone.addColorStop(0.75, 'rgba(255,255,255,0.04)');
    cone.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.35, 0);
    ctx.lineTo(w * 0.65, 0);
    ctx.lineTo(w * 0.96, h);
    ctx.lineTo(w * 0.04, h);
    ctx.closePath();
    ctx.fillStyle = cone;
    ctx.fill();
    ctx.restore();
  }

  if (tid === 'color-card-portrait') {
    // Elevated rounded accent color card behind the portrait
    const cardP = easeOutBack(clamp(t / 0.65, 0, 1));
    const cardW = minDim * 0.64 * (0.85 + 0.15 * cardP);
    const cardH = cardW * 1.02;
    const cx = w * 0.5 - cardW * 0.5;
    const cy = h * 0.5 - cardH * 0.48;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = minDim * 0.065;
    ctx.shadowOffsetX = minDim * 0.015;
    ctx.shadowOffsetY = minDim * 0.032;
    const cg = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
    cg.addColorStop(0, config.accentColor);
    cg.addColorStop(1, '#7F1D1D');
    roundRectPath(ctx, cx, cy, cardW, cardH, minDim * 0.055);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.restore();
  }

  if (tid === 'botanical-sculpture' && config.showDecor) {
    // Gallery arch & warm pastel petal burst on right edge
    ctx.save();
    ctx.strokeStyle = 'rgba(24,24,27,0.12)';
    ctx.lineWidth = Math.max(2, minDim * 0.004);
    ctx.beginPath();
    ctx.ellipse(w * 0.92, h * 0.5, minDim * 0.55, h * 0.44, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.stroke();

    // Radiating warm peach/accent petals
    const burstP = Math.max(0, easeOutBack(clamp((t - 0.15) / 0.75, 0, 1)));
    if (burstP > 0.005) {
      const rx = Math.max(0.5, minDim * 0.16 * burstP);
      const ry = Math.max(0.5, minDim * 0.055 * burstP);
      ctx.translate(w * 0.78, h * 0.41);
      ctx.rotate(t * 0.08);
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.shadowColor = 'rgba(0,0,0,0.12)';
        ctx.shadowBlur = minDim * 0.025;
        ctx.beginPath();
        ctx.ellipse(minDim * 0.18 * burstP, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = config.accentColor;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  if (tid === 'black-magnifier-concept') {
    if (config.showDecor) {
      drawBlurredCornerPetals(ctx, w, h, t, '#09090B');
    }
    // Solid black circular magnifying loupe + diagonal handle
    const lp = Math.max(0, easeOutBack(clamp(t / 0.6, 0, 1)));
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rad = Math.max(0, minDim * 0.275 * lp);
    if (rad > 0.5) {
      ctx.save();
      ctx.strokeStyle = config.accentColor;
      ctx.lineWidth = minDim * 0.048;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - rad * 0.65, cy + rad * 0.65);
      ctx.lineTo(cx - rad * 1.9, cy + rad * 1.9);
      ctx.stroke();
      ctx.fillStyle = config.accentColor;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (tid === 'dotted-halo-idea' && config.showDecor) {
    const p = easeOutCubic(clamp(t / 0.7, 0, 1));
    const haloR = minDim * 0.34 * p;
    if (haloR > 0.5) {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.47);
      ctx.rotate(t * 0.15);
      ctx.strokeStyle = '#71717A';
      ctx.lineWidth = Math.max(2, minDim * 0.0032);
      ctx.setLineDash([minDim * 0.006, minDim * 0.012]);
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (tid === 'compass-cursor-box' && config.showDecor) {
    // Dashed rectangular box + animated pointer arrow clicking bottom-right
    const bp = easeOutExpo(clamp((t - 0.35) / 0.55, 0, 1));
    const bw = w * 0.66 * bp;
    const bh = h * 0.088;
    const bx = w * 0.5 - bw * 0.5;
    const by = h * 0.735 - bh * 0.5;
    ctx.save();
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = Math.max(2, minDim * 0.003);
    ctx.setLineDash([minDim * 0.01, minDim * 0.01]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);

    // Animated clicking mouse cursor arrow
    const clickP = easeOutExpo(clamp((t - 0.75) / 0.6, 0, 1));
    const curX = bx + bw - minDim * 0.01 + (1 - clickP) * minDim * 0.16;
    const curY = by + bh - minDim * 0.01 + (1 - clickP) * minDim * 0.14;
    const cs = minDim * 0.095;
    ctx.translate(curX, curY);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cs * 0.9, cs * 0.32);
    ctx.lineTo(cs * 0.5, cs * 0.48);
    ctx.lineTo(cs * 0.34, cs * 0.9);
    ctx.closePath();
    ctx.fillStyle = '#09090B';
    ctx.fill();
    ctx.restore();
  }

  if (tid === 'viewfinder-silhouette' && config.showDecor) {
    // Giant dotted circle behind silhouette + 4 viewfinder corner brackets + barcode
    const p = easeOutCubic(clamp(t / 0.7, 0, 1));
    ctx.save();
    ctx.translate(w * 0.5, h * 0.44);
    ctx.rotate(t * 0.08);
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = Math.max(2, minDim * 0.0032);
    ctx.setLineDash([minDim * 0.006, minDim * 0.012]);
    ctx.beginPath();
    ctx.arc(0, 0, minDim * 0.45 * p, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4 crisp corner viewfinder brackets
    const pad = minDim * 0.055;
    const arm = minDim * 0.045;
    ctx.save();
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = Math.max(2, minDim * 0.0036);
    [
      [pad, pad, 1, 1],
      [w - pad, pad, -1, 1],
      [pad, h - pad, 1, -1],
      [w - pad, h - pad, -1, -1],
    ].forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + arm * dy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + arm * dx, cy);
      ctx.stroke();
    });
    drawBarcodeGraphic(ctx, w - pad - minDim * 0.2, h - pad - minDim * 0.08, minDim * 0.18, minDim * 0.055, '#18181B');
    ctx.restore();
  }

  if (tid === 'barcode-floral-macro' && config.showDecor) {
    drawBarcodeGraphic(ctx, w * 0.08, h * 0.045, minDim * 0.28, minDim * 0.072, '#27272A');
    drawFloralSprig(ctx, w * 0.72, h * 0.08, minDim * 0.34, 0.7);
    drawFloralSprig(ctx, w * 0.04, h * 0.88, minDim * 0.36, -0.5);
  }

  if (tid === 'dual-opposing-cameras' && config.showDecor) {
    // Diagonal subtle studio light X-rays
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = minDim * 0.045;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, 0);
    ctx.lineTo(w * 0.92, h);
    ctx.moveTo(w * 0.92, 0);
    ctx.lineTo(w * 0.08, h);
    ctx.stroke();
    ctx.restore();
  }

  if (tid === 'milestone-timeline-bar' && config.showDecor) {
    const lineY = h * 0.51;
    const xStart = w * 0.14;
    const xEnd = w * 0.86;
    const prog = easeOutExpo(clamp((t - 0.35) / 2.2, 0, 1));
    ctx.save();
    ctx.strokeStyle = 'rgba(15,23,42,0.16)';
    ctx.lineWidth = Math.max(3, minDim * 0.005);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xStart, lineY);
    ctx.lineTo(xEnd, lineY);
    ctx.stroke();

    ctx.strokeStyle = config.accentColor;
    ctx.beginPath();
    ctx.moveTo(xStart, lineY);
    ctx.lineTo(xStart + (xEnd - xStart) * prog, lineY);
    ctx.stroke();

    [0.2, 0.5, 0.8].forEach((nx, i) => {
      const active = prog >= i * 0.42;
      ctx.beginPath();
      ctx.arc(w * nx, lineY, minDim * (active ? 0.022 : 0.015), 0, Math.PI * 2);
      ctx.fillStyle = active ? config.accentColor : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = config.accentColor;
      ctx.lineWidth = Math.max(2, minDim * 0.004);
      ctx.stroke();
    });
    ctx.restore();
  }
  } // end legacy static decor block 1

  // 4. Template-Specialized Composite Rendering
  if (tid === 'magnifying-lens') {
    // Render blurred text first, then draw realistic chrome magnifying glass with sharp magnified text clipped inside!
    const lensTarget = config.texts.find((tx) => tx.role === 'lens-target') ?? config.texts[0];
    const otherTexts = config.texts.filter((tx) => tx !== lensTarget);

    // Horizontal pan across the sentence so the lens scans through every word
    const scanPhase = clamp((t - 0.15) / Math.max(2.0, config.duration - 0.6), 0, 1);
    const lensX = w * (0.24 + 0.54 * easeOutCubic(scanPhase));
    const lensY = h * 0.5;
    const lensR = minDim * 0.21;

    // 1. Blurred background text
    if (lensTarget && lensTarget.visible) {
      drawTextElement(ctx, lensTarget, w, h, t, hitBoxesOut, selectedElement, isRecording, Math.max(5, minDim * 0.009));
    }

    // 2. Magnifying glass handle & shadow
    ctx.save();
    ctx.translate(lensX, lensY);
    const handleAng = 2.38 - scanPhase * 0.65;
    ctx.rotate(handleAng);
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = minDim * 0.03;
    // Ferrule
    roundRectPath(ctx, lensR * 0.96, -minDim * 0.018, minDim * 0.07, minDim * 0.036, 4);
    ctx.fillStyle = '#D4D4D8';
    ctx.fill();
    // Matte black handle
    roundRectPath(ctx, lensR * 0.96 + minDim * 0.065, -minDim * 0.024, minDim * 0.34, minDim * 0.048, minDim * 0.02);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.restore();

    // 3. Sharp magnified text clipped inside the glass lens
    ctx.save();
    ctx.beginPath();
    ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
    ctx.clip();
    // Subtle bright lens glass tint
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(lensX - lensR, lensY - lensR, lensR * 2, lensR * 2);

    if (lensTarget && lensTarget.visible) {
      ctx.save();
      ctx.translate(lensX, lensY);
      ctx.scale(1.18, 1.18);
      ctx.translate(-lensX, -lensY);
      drawTextElement(ctx, { ...lensTarget, color: '#09090B', shadowBlur: 0 }, w, h, t, undefined, null, true, 0);
      ctx.restore();
    }

    // Specular glass crescent reflection
    ctx.beginPath();
    ctx.arc(lensX - lensR * 0.25, lensY - lensR * 0.25, lensR * 0.72, Math.PI * 1.05, Math.PI * 1.55);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = minDim * 0.012;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // 4. Chrome rim ring
    ctx.save();
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = minDim * 0.022;
    ctx.beginPath();
    ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#F4F4F5';
    ctx.lineWidth = minDim * 0.008;
    ctx.beginPath();
    ctx.arc(lensX, lensY, lensR - minDim * 0.004, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Render any extra visuals / texts / front decors
    config.visuals.forEach((v) =>
      drawVisualElement(ctx, v, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording)
    );
    otherTexts.forEach((tx) =>
      drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording)
    );
    if (config.showDecor && hasEditableDecors) {
      frontDecors.forEach((d) =>
        drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
      );
    }
    return;
  }

  // =========================================================================
  // 27 NEW EXACT-MATCH REFERENCE VIDEO RENDERERS (VIDEOS 1–9)
  // =========================================================================
  if (tid === 'bento-os-dashboard') {
    if (hasEditableDecors) {
      // Every single Bento OS widget card is an individually selectable, draggable, editable element!
      backDecors.forEach((d) =>
        drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
      );
      config.visuals.forEach((v) =>
        drawVisualElement(ctx, v, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording)
      );
      config.texts.forEach((tx) =>
        drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording)
      );
      frontDecors.forEach((d) =>
        drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
      );
      return;
    }
    drawBentoOsDashboard(ctx, w, h, config, t);
    return;
  }

  if (!hasEditableDecors && config.showDecor) {
  if (tid === 'editorial-phone-collage') {
    // Subtle warm linen horizontal weave texture + 3 floating parallax editorial phone cards
    ctx.save();
    ctx.strokeStyle = 'rgba(120,104,84,0.06)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const slide1 = Math.sin(t * 0.85) * h * 0.012;
    const slide2 = -Math.sin(t * 0.78 + 0.8) * h * 0.014;
    const slide3 = Math.cos(t * 0.7) * h * 0.01;
    const drawPhoneCard = (x: number, y: number, cw: number, ch: number, p: number) => {
      const pop = easeOutCubic(clamp((t - p) / 0.55, 0, 1));
      ctx.save();
      ctx.globalAlpha = pop;
      ctx.translate(0, (1 - pop) * h * 0.06);
      ctx.shadowColor = 'rgba(24,24,27,0.16)';
      ctx.shadowBlur = minDim * 0.04;
      ctx.shadowOffsetY = minDim * 0.018;
      roundRectPath(ctx, x, y, cw, ch, minDim * 0.036);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
    };
    // Card 1 (Top-Left)
    const c1x = w * 0.06, c1y = h * 0.14 + slide1, c1w = w * 0.44, c1h = h * 0.34;
    drawPhoneCard(c1x, c1y, c1w, c1h, 0.0);
    drawBarcodeGraphic(ctx, c1x + c1w * 0.56, c1y + c1h * 0.85, c1w * 0.34, c1h * 0.06, '#27272A');

    // Card 2 (Mid-Right)
    const c2x = w * 0.52, c2y = h * 0.27 + slide2, c2w = w * 0.43, c2h = h * 0.4;
    drawPhoneCard(c2x, c2y, c2w, c2h, 0.12);
    ctx.strokeStyle = 'rgba(220,38,38,0.28)';
    ctx.lineWidth = Math.max(1.5, minDim * 0.0025);
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(c2x + c2w * 0.12, c2y + c2h * 0.72);
    ctx.quadraticCurveTo(c2x + c2w * 0.5, c2y + c2h * 0.58, c2x + c2w * 0.88, c2y + c2h * 0.84);
    ctx.stroke();
    ctx.setLineDash([]);
    drawBarcodeGraphic(ctx, c2x + c2w * 0.12, c2y + c2h * 0.88, c2w * 0.35, c2h * 0.05, '#27272A');

    // Card 3 (Bottom-Left Adobe-style minimal showcase card)
    const c3x = w * 0.07, c3y = h * 0.54 + slide3, c3w = w * 0.42, c3h = h * 0.34;
    drawPhoneCard(c3x, c3y, c3w, c3h, 0.22);
    const badgeSz = c3w * 0.24;
    roundRectPath(ctx, c3x + c3w * 0.12, c3y + c3h * 0.12, badgeSz, badgeSz, badgeSz * 0.22);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(badgeSz * 0.62)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', c3x + c3w * 0.12 + badgeSz * 0.5, c3y + c3h * 0.12 + badgeSz * 0.54);
    // Curved filmstrip ribbon inside Card 3
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = c3w * 0.09;
    ctx.beginPath();
    ctx.moveTo(c3x + c3w * 0.1, c3y + c3h * 0.74);
    ctx.quadraticCurveTo(c3x + c3w * 0.52, c3y + c3h * 0.52, c3x + c3w * 0.9, c3y + c3h * 0.78);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = c3w * 0.025;
    ctx.setLineDash([6, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (tid === 'dark-asset-grid' && config.showDecor) {
    // Matte-black macOS folder window sliding cleanly across warm linen studio
    const winP = easeOutExpo(clamp(t / 0.75, 0, 1));
    const winW = w * 0.86;
    const winH = h * 0.42;
    const winX = (w - winW) * 0.5 + (1 - winP) * w * 0.22;
    const winY = h * 0.23;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = minDim * 0.05;
    ctx.shadowOffsetY = minDim * 0.02;
    roundRectPath(ctx, winX, winY, winW, winH, minDim * 0.028);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, winX, winY, winW, winH, minDim * 0.028);
    ctx.clip();
    // Title bar
    ctx.fillStyle = '#27272A';
    ctx.fillRect(winX, winY, winW, winH * 0.11);
    const dotColors = ['#EF4444', '#F59E0B', '#22C55E'];
    dotColors.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(winX + winW * (0.06 + i * 0.042), winY + winH * 0.055, Math.max(2, minDim * 0.008), 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });
    ctx.fillStyle = '#A1A1AA';
    ctx.font = `600 ${Math.round(minDim * 0.022)}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MINIMAL ASSETS · PACK 01', winX + winW * 0.5, winY + winH * 0.055);

    // 4x3 scrolling asset thumbnails inside the dark macOS window
    const scrollX = -((t * winW * 0.07) % (winW * 0.25));
    const pad = winW * 0.032;
    const cellW = (winW - pad * 5) / 4;
    const cellH = (winH * 0.84 - pad * 4) / 3;
    for (let rr = 0; rr < 3; rr++) {
      for (let cc = 0; cc < 5; cc++) {
        const cx = winX + pad + cc * (cellW + pad) + scrollX;
        const cy = winY + winH * 0.14 + rr * (cellH + pad * 0.8);
        roundRectPath(ctx, cx, cy, cellW, cellH, minDim * 0.012);
        ctx.fillStyle = (rr + cc) % 2 === 0 ? '#27272A' : '#3F3F46';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Mini graphic preview inside each tile
        ctx.strokeStyle = (rr + cc) % 3 === 0 ? config.accentColor : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx + cellW * 0.5, cy + cellH * 0.5, Math.max(3, Math.min(cellW, cellH) * 0.24), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (tid === 'cream-grid-spotlight' && config.showDecor) {
    drawBlurredCornerPetals(ctx, w, h, t, '#09090B');
    // Sweeping thin charcoal orbital arcs
    const p = easeOutCubic(clamp(t / 0.8, 0, 1));
    ctx.save();
    ctx.strokeStyle = 'rgba(24,24,27,0.28)';
    ctx.lineWidth = Math.max(1.2, minDim * 0.002);
    ctx.globalAlpha = p;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, Math.max(1, minDim * 0.36), -Math.PI * 0.65 + t * 0.1, Math.PI * 0.3 + t * 0.1);
    ctx.stroke();
    ctx.setLineDash([minDim * 0.006, minDim * 0.012]);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, Math.max(1, minDim * 0.41), Math.PI * 0.35 - t * 0.08, Math.PI * 1.4 - t * 0.08);
    ctx.stroke();
    ctx.restore();
  }

  if (tid === 'dark-masks-indifference' && config.showDecor) {
    // Diagonal dark charcoal ribbon wave + crimson ambient glow + 2 peripheral blurred masks
    ctx.save();
    const glowG = ctx.createRadialGradient(w * 0.5, h * 0.53, minDim * 0.02, w * 0.5, h * 0.53, minDim * 0.44);
    glowG.addColorStop(0, 'rgba(220,38,38,0.28)');
    glowG.addColorStop(0.6, 'rgba(220,38,38,0.08)');
    glowG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowG;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = minDim * 0.09;
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, h * 0.72);
    ctx.bezierCurveTo(w * 0.32, h * 0.42, w * 0.68, h * 0.62, w * 1.1, h * 0.28);
    ctx.stroke();

    // 2 extra blurred glowing smiling masks floating gently at left & bottom
    ctx.filter = `blur(${Math.round(minDim * 0.008)}px)`;
    ctx.globalAlpha = 0.62;
    ctx.save();
    ctx.translate(w * 0.15, h * 0.34 + Math.sin(t * 1.1) * minDim * 0.015);
    ctx.rotate(-0.22);
    drawBuiltInMinimalProp(ctx, 'theater-mask', minDim * 0.28, t, config.accentColor);
    ctx.restore();
    ctx.save();
    ctx.translate(w * 0.28, h * 0.79 + Math.cos(t * 0.95) * minDim * 0.015);
    ctx.rotate(0.18);
    drawBuiltInMinimalProp(ctx, 'theater-mask', minDim * 0.34, t, config.accentColor);
    ctx.restore();
    ctx.restore();
  }

  if (tid === 'clock-ring-countdown' && config.showDecor) {
    drawBlurredCornerPetals(ctx, w, h, t, '#09090B');
    const ringP = easeOutCubic(clamp(t / 0.7, 0, 1));
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(t * 0.28);
    ctx.strokeStyle = config.accentColor || '#52525B';
    ctx.globalAlpha = 0.75 * ringP;
    ctx.lineWidth = Math.max(3, minDim * 0.009);
    ctx.setLineDash([minDim * 0.022, minDim * 0.018]);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, minDim * 0.32), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = Math.max(1.2, minDim * 0.002);
    ctx.globalAlpha = 0.32 * ringP;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, minDim * 0.365), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (tid === 'system-callout-panel' && config.showDecor) {
    // Top-right barcode + amber brain halo + amber highlight bar behind title + leader line
    const bw = w * 0.24;
    const bh = h * 0.032;
    drawBarcodeGraphic(ctx, w * 0.7, h * 0.055, bw, bh, '#18181B');
    ctx.save();
    ctx.fillStyle = '#3F3F46';
    ctx.font = `600 ${Math.round(minDim * 0.02)}px "Space Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('No : 1234567890', w * 0.94, h * 0.092);

    // Warm translucent amber halo pulsing behind side brain
    const brainV = config.visuals.find((v) => v.id === 'brain-side') ?? config.visuals[0];
    const bx = (brainV?.x ?? 0.88) * w;
    const by = (brainV?.y ?? 0.47) * h;
    const haloR = Math.max(2, minDim * (0.28 + Math.sin(t * 2.2) * 0.015));
    const hg = ctx.createRadialGradient(bx, by, haloR * 0.1, bx, by, haloR);
    hg.addColorStop(0, 'rgba(245,158,11,0.38)');
    hg.addColorStop(0.65, 'rgba(245,158,11,0.16)');
    hg.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(bx, by, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Amber highlight bar behind title + crisp black right-angle leader line to brain lobe
    const titleEl = config.texts.find((tx) => tx.id === 'title');
    if (titleEl && titleEl.visible) {
      const barP = easeOutExpo(clamp((t - titleEl.appearAt) / 0.55, 0, 1));
      const { px } = buildFontString(titleEl, minDim);
      const tx0 = titleEl.x * w - minDim * 0.015;
      const ty0 = titleEl.y * h - px * 0.56;
      const barW = Math.min(w * 0.52, Math.max(w * 0.34, titleEl.text.length * px * 0.54)) * barP;
      const barH = px * 1.12;
      ctx.fillStyle = config.accentColor || '#F59E0B';
      roundRectPath(ctx, tx0, ty0, Math.max(2, barW), barH, 6);
      ctx.fill();

      // Right-angle leader pointer from title bar to brain
      const lineP = easeOutCubic(clamp((t - titleEl.appearAt - 0.18) / 0.5, 0, 1));
      if (lineP > 0.01) {
        const startX = tx0 + barW + minDim * 0.015;
        const startY = titleEl.y * h;
        const targetX = bx - minDim * 0.11;
        const targetY = by - minDim * 0.02;
        const curX = startX + (targetX - startX) * lineP;
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = Math.max(2, minDim * 0.003);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(curX, startY);
        if (lineP > 0.75) {
          const dyP = (lineP - 0.75) / 0.25;
          ctx.lineTo(targetX, startY + (targetY - startY) * dyP);
        }
        ctx.stroke();
        if (lineP > 0.92) {
          ctx.beginPath();
          ctx.arc(targetX, targetY, Math.max(3, minDim * 0.009), 0, Math.PI * 2);
          ctx.fillStyle = '#18181B';
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  if ((tid === 'forex-film-light' || tid === 'candlestick-editorial') && config.showDecor) {
    drawForexFilmMargins(ctx, w, h, t, false);
  }

  if (tid === 'forex-film-noir' && config.showDecor) {
    // Glowing crimson ambient bokeh blobs + white vertical film margins
    ctx.save();
    const b1 = ctx.createRadialGradient(w * 0.85, h * 0.22, 4, w * 0.85, h * 0.22, minDim * 0.48);
    b1.addColorStop(0, 'rgba(220,38,38,0.42)');
    b1.addColorStop(0.55, 'rgba(185,28,28,0.14)');
    b1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = b1;
    ctx.fillRect(0, 0, w, h);

    const b2 = ctx.createRadialGradient(w * 0.14, h * 0.78, 4, w * 0.14, h * 0.78, minDim * 0.44);
    b2.addColorStop(0, 'rgba(220,38,38,0.34)');
    b2.addColorStop(0.55, 'rgba(153,27,27,0.1)');
    b2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = b2;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    drawForexFilmMargins(ctx, w, h, t, true);

    // Optional glowing red "?" badges flanking suit silhouette (Ref-04 mystery traders)
    const hero = config.visuals.find((v) => v.id === 'hero');
    if (hero && hero.builtInProp === 'suit-silhouette') {
      ctx.save();
      ctx.fillStyle = '#EF4444';
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 18;
      ctx.font = `800 ${Math.round(minDim * 0.11)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const bob = Math.sin(t * 2.5) * minDim * 0.012;
      ctx.fillText('?', w * 0.26, h * 0.48 + bob);
      ctx.fillText('?', w * 0.74, h * 0.51 - bob);
      ctx.restore();
    }
  }

  if (tid === 'kinetic-glow-word' && config.showDecor) {
    ctx.save();
    const g1 = ctx.createRadialGradient(w * 0.44, h * 0.5, 4, w * 0.44, h * 0.5, minDim * 0.48);
    g1.addColorStop(0, `${config.accentColor || '#38BDF8'}44`);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);
    const wordEl = config.texts[0];
    if (wordEl?.glowColor) {
      const g2 = ctx.createRadialGradient(w * 0.58, h * 0.52, 4, w * 0.58, h * 0.52, minDim * 0.42);
      g2.addColorStop(0, `${wordEl.glowColor}38`);
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  if (tid === 'kinetic-floating-props' && config.showDecor) {
    // Extra corner dancing props when flame-icon or wall-clock is selected (4-corner Ref-05 rhythm)
    const hasFlame = config.visuals.some((v) => v.builtInProp === 'flame-icon');
    const hasClock = config.visuals.some((v) => v.builtInProp === 'wall-clock');
    if (hasFlame) {
      ctx.save();
      ctx.translate(w * 0.18, h * 0.22 + Math.sin(t * 2.2) * minDim * 0.015);
      drawBuiltInMinimalProp(ctx, 'flame-icon', minDim * 0.24, t + 1.1, config.accentColor);
      ctx.restore();
      ctx.save();
      ctx.translate(w * 0.84, h * 0.8 + Math.cos(t * 2.1) * minDim * 0.015);
      drawBuiltInMinimalProp(ctx, 'flame-icon', minDim * 0.28, t + 2.4, config.accentColor);
      ctx.restore();
    } else if (hasClock) {
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.translate(w * 0.82, h * 0.78 + Math.sin(t * 1.4) * minDim * 0.012);
      drawBuiltInMinimalProp(ctx, 'wall-clock', minDim * 0.24, t + 0.9, config.accentColor);
      ctx.restore();
    }
  }

  if (tid === 'kinetic-underline-card' && config.showDecor) {
    // Faint monumental "?" watermark on steel blue cards OR sweeping hand-drawn underline under line2
    const isSteelCard = config.bgColor.toLowerCase() === '#3b82a6';
    if (isSteelCard) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.font = `800 ${Math.round(minDim * 0.78)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', w * 0.5, h * 0.54);
      ctx.restore();
    } else {
      const l2 = config.texts.find((tx) => tx.id === 'line2');
      if (l2 && l2.visible) {
        const up = easeOutExpo(clamp((t - l2.appearAt - 0.15) / 0.65, 0, 1));
        if (up > 0.01) {
          const { px } = buildFontString(l2, minDim);
          const span = Math.min(w * 0.72, Math.max(w * 0.34, l2.text.length * px * 0.52));
          const x0 = l2.x * w - span * 0.5;
          const x1 = x0 + span * up;
          const y0 = l2.y * h + px * 0.62;
          ctx.save();
          ctx.strokeStyle = config.accentColor || '#0284C7';
          ctx.lineWidth = Math.max(5, minDim * 0.014);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 - minDim * 0.014, x1, y0 + minDim * 0.005);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  if (tid === 'cobalt-editorial-poster' && config.showDecor) {
    drawCobaltSunlightShadow(ctx, w, h, t);
    drawCobaltDaisy(ctx, w * 0.1, h * 0.14, minDim * 0.15, config.accentColor || '#0B63A3', t * 0.25, 14);
    drawCobaltDaisy(ctx, w * 0.9, h * 0.85, minDim * 0.19, config.accentColor || '#0B63A3', -t * 0.22, 16);
  }

  if (tid === 'cobalt-dandelion-poster' && config.showDecor) {
    drawCobaltSunlightShadow(ctx, w, h, t);
    // Drifting soft cobalt-tinted clouds at top
    ctx.save();
    const drift = Math.sin(t * 0.45) * w * 0.04;
    ctx.fillStyle = 'rgba(11,99,163,0.14)';
    ctx.filter = `blur(${Math.round(minDim * 0.012)}px)`;
    [
      [0.24, 0.16, 0.2],
      [0.52, 0.13, 0.24],
      [0.78, 0.18, 0.18],
    ].forEach(([cx, cy, rr]) => {
      ctx.beginPath();
      ctx.ellipse(cx * w + drift, cy * h, Math.max(1, minDim * rr), Math.max(1, minDim * rr * 0.38), 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    // Giant rotating cobalt 5-petal asterisk-flower at bottom
    drawCobaltDaisy(ctx, w * 0.28, h * 0.84, minDim * 0.21, config.accentColor || '#0B63A3', t * 0.35, 5);
  }

  if (tid === 'cobalt-hourglass-poster' && config.showDecor) {
    drawCobaltSunlightShadow(ctx, w, h, t);
    // Radiating pale-blue sun-tick semicircle arc at bottom
    ctx.save();
    ctx.translate(w * 0.5, h * 0.96);
    const arcR = minDim * 0.34;
    ctx.strokeStyle = 'rgba(11,99,163,0.28)';
    for (let i = 0; i <= 24; i++) {
      const ang = Math.PI + (i / 24) * Math.PI;
      const len = i % 3 === 0 ? minDim * 0.055 : minDim * 0.028;
      ctx.lineWidth = i % 3 === 0 ? Math.max(2, minDim * 0.004) : Math.max(1.2, minDim * 0.002);
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * arcR, Math.sin(ang) * arcR);
      ctx.lineTo(Math.cos(ang) * (arcR + len), Math.sin(ang) * (arcR + len));
      ctx.stroke();
    }
    ctx.restore();
  }

  if (tid === 'fintech-orbital-ring' && config.showDecor) {
    // 3 concentric rotating orbital rings with 6 glowing fintech nodes + central mint/coral crescent
    const cx = w * 0.5;
    const cy = h * 0.44;
    const pop = easeOutExpo(clamp(t / 0.85, 0, 1));
    ctx.save();
    const radii = [minDim * 0.18, minDim * 0.29, minDim * 0.4];
    radii.forEach((rr, idx) => {
      const rad = Math.max(1, rr * pop);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(148,163,184,0.34)';
      ctx.lineWidth = Math.max(1.4, minDim * 0.0024);
      ctx.stroke();

      // 2 orbiting nodes per ring
      const nodeColors = ['#34D399', '#FB7185', '#38BDF8', '#A855F7', '#F59E0B', '#10B981'];
      for (let n = 0; n < 2; n++) {
        const ang = t * (0.55 - idx * 0.14) * (idx % 2 === 0 ? 1 : -1) + n * Math.PI + idx * 0.9;
        const nx = cx + Math.cos(ang) * rad;
        const ny = cy + Math.sin(ang) * rad;
        const nr = Math.max(2, minDim * 0.032 * pop);
        ctx.save();
        ctx.shadowColor = nodeColors[idx * 2 + n];
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(nx, ny, nr, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(nx, ny, Math.max(1, nr * 0.56), 0, Math.PI * 2);
        ctx.fillStyle = nodeColors[idx * 2 + n];
        ctx.fill();
        ctx.restore();
      }
    });
    // Central white medallion + mint/coral emblem
    const medR = Math.max(2, minDim * 0.115 * pop);
    ctx.shadowColor = 'rgba(16,185,129,0.22)';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, medR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowBlur = 0;
    drawFintechCrescentLogo(ctx, cx, cy, medR * 0.58, config.accentColor || '#34D399', '#FB7185');
    ctx.restore();
  }

  if (tid === 'fintech-bento-card' && config.showDecor) {
    // Elevated white Bento card hosting Mint Balance + Sky Load Money + Coral Send & Request + Coral Transfer Pill
    const pop = easeOutExpo(clamp(t / 0.65, 0, 1));
    const cardW = w * 0.84;
    const cardH = h * 0.34;
    const cx = (w - cardW) * 0.5;
    const cy = h * 0.28 + (1 - pop) * h * 0.04;
    const pad = cardW * 0.04;
    const rad = minDim * 0.038;

    ctx.save();
    ctx.globalAlpha = pop;
    ctx.shadowColor = 'rgba(15,23,42,0.12)';
    ctx.shadowBlur = minDim * 0.05;
    ctx.shadowOffsetY = minDim * 0.018;
    roundRectPath(ctx, cx, cy, cardW, cardH, rad);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    const leftW = cardW * 0.51;
    const rightW = cardW - leftW - pad * 3;
    const innerH = cardH - pad * 2;
    const halfRightH = (innerH - pad) * 0.5;

    // 1. Mint Current Balance tile
    ctx.save();
    ctx.globalAlpha = pop;
    roundRectPath(ctx, cx + pad, cy + pad, leftW, innerH, rad * 0.72);
    ctx.fillStyle = config.accentColor || '#34D399';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `600 ${Math.round(minDim * 0.028)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Current balance', cx + pad * 1.7, cy + pad * 1.7);
    // Mastercard overlapping red/amber circles at bottom-left
    const mcR = Math.max(2, minDim * 0.024);
    ctx.beginPath();
    ctx.arc(cx + pad * 2.2, cy + cardH - pad * 2.1, mcR, 0, Math.PI * 2);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + pad * 2.2 + mcR * 1.15, cy + cardH - pad * 2.1, mcR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245,158,11,0.9)';
    ctx.fill();

    // 2. Sky Blue Load Money tile
    const rx = cx + pad * 2 + leftW;
    roundRectPath(ctx, rx, cy + pad, rightW, halfRightH, rad * 0.72);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(minDim * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('↓', rx + pad * 0.7, cy + pad * 1.5);
    ctx.font = `700 ${Math.round(minDim * 0.028)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Load money', rx + pad * 0.7, cy + pad + halfRightH * 0.56);

    // 3. Coral Send & Request tile
    const ry2 = cy + pad * 2 + halfRightH;
    roundRectPath(ctx, rx, ry2, rightW, halfRightH, rad * 0.72);
    ctx.fillStyle = '#F87171';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(minDim * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('↗', rx + pad * 0.7, ry2 + pad * 0.5);
    ctx.font = `700 ${Math.round(minDim * 0.026)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Send & Request', rx + pad * 0.7, ry2 + halfRightH * 0.56);

    // 4. Transfer pill sliding in below
    const pillP = easeOutBack(clamp((t - 1.1) / 0.55, 0, 1));
    if (pillP > 0.01) {
      const pw = cardW * 0.94;
      const ph = h * 0.088;
      const px = (w - pw) * 0.5;
      const py = h * 0.68 + (1 - pillP) * h * 0.04;
      ctx.save();
      ctx.shadowColor = 'rgba(248,113,113,0.32)';
      ctx.shadowBlur = 20;
      roundRectPath(ctx, px, py, pw, ph, ph * 0.38);
      ctx.fillStyle = '#F87171';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(px + ph * 0.52, py + ph * 0.5, Math.max(2, ph * 0.28), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(ph * 0.34)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('↗', px + ph * 0.52, py + ph * 0.52);
      ctx.restore();
    }
    ctx.restore();
  }

  if (tid === 'fintech-four-phones' && config.showDecor) {
    // 4 sleek black-bezel smartphones sliding inward from Top, Bottom, Left, Right framing center headline
    const slideP = easeOutExpo(clamp(t / 0.85, 0, 1));
    const drawMiniPhone = (px: number, py: number, pw: number, ph: number, screenCol: string, uiKind: number) => {
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.18)';
      ctx.shadowBlur = 24;
      roundRectPath(ctx, px, py, pw, ph, pw * 0.14);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      const bz = Math.max(4, pw * 0.045);
      roundRectPath(ctx, px + bz, py + bz, pw - bz * 2, ph - bz * 2, pw * 0.11);
      ctx.fillStyle = screenCol;
      ctx.fill();
      ctx.shadowBlur = 0;
      // Crisp screen mini-UI
      if (uiKind === 0) {
        for (let r = 0; r < 3; r++) {
          roundRectPath(ctx, px + bz * 2.2, py + ph * (0.28 + r * 0.2), pw - bz * 4.4, ph * 0.13, 8);
          ctx.fillStyle = r === 0 ? '#34D399' : '#F4F4F5';
          ctx.fill();
        }
      } else if (uiKind === 1) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 ${Math.round(pw * 0.18)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Rs. 0', px + pw * 0.5, py + ph * 0.32);
      } else if (uiKind === 2) {
        roundRectPath(ctx, px + bz * 2.4, py + ph * 0.22, pw - bz * 4.8, ph * 0.52, 12);
        ctx.fillStyle = '#34D399';
        ctx.fill();
      } else {
        for (let r = 0; r < 3; r++) {
          roundRectPath(ctx, px + bz * 2.4, py + ph * (0.28 + r * 0.19), pw * 0.4, ph * 0.08, 6);
          ctx.fillStyle = '#34D399';
          ctx.fill();
        }
      }
      ctx.restore();
    };
    const pw = w * 0.36;
    const ph = h * 0.32;
    const off = (1 - slideP) * minDim * 0.35;
    drawMiniPhone(w * 0.5 - pw * 0.5, h * 0.04 - off, pw, ph, '#FFFFFF', 0);
    drawMiniPhone(w * 0.5 - pw * 0.5, h * 0.64 + off, pw, ph, '#F87171', 1);
    drawMiniPhone(-pw * 0.58 - off, h * 0.34, pw, ph, '#F8FAFC', 2);
    drawMiniPhone(w - pw * 0.42 + off, h * 0.34, pw, ph, '#F8FAFC', 3);
  }

  if (tid === 'fintech-coral-wipe' && config.showDecor) {
    // Expanding coral circle wiping smoothly from center out to fill screen + white S logo badge
    const wipeP = easeOutExpo(clamp(t / 0.85, 0, 1));
    const maxR = Math.hypot(w, h) * 0.68;
    const rad = Math.max(1, maxR * wipeP);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, rad, 0, Math.PI * 2);
    ctx.fillStyle = config.bgColor2 || '#F87171';
    ctx.fill();
    ctx.restore();

    const badgeP = easeOutBack(clamp((t - 1.25) / 0.5, 0, 1));
    if (badgeP > 0.02) {
      const bsz = minDim * 0.115 * badgeP;
      const bx = w * 0.27 - bsz * 0.5;
      const by = h * 0.65 - bsz * 0.5;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 16;
      roundRectPath(ctx, bx, by, bsz, bsz, bsz * 0.28);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.shadowBlur = 0;
      drawFintechCrescentLogo(ctx, bx + bsz * 0.5, by + bsz * 0.5, bsz * 0.34, config.accentColor || '#34D399', '#F87171');
      ctx.restore();
    }
  }

  if (tid === 'peach-cafe-ribbon' && config.showDecor) {
    // Sweeping vibrant tangerine S-ribbon flowing behind the 3D cafe + blurred amber foliage
    const ribP = easeOutCubic(clamp(t / 1.0, 0, 1));
    ctx.save();
    ctx.strokeStyle = config.accentColor || '#F97316';
    ctx.lineWidth = Math.max(14, minDim * 0.075);
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.88 * ribP;
    ctx.beginPath();
    ctx.moveTo(-w * 0.12, h * 0.72);
    ctx.bezierCurveTo(w * 0.25, h * 0.44, w * 0.65, h * 0.74, w * 1.12, h * 0.44);
    ctx.stroke();
    ctx.restore();
    drawAmberFoliageCorners(ctx, w, h, t);
  }

  if (tid === 'peach-counter-calendar' && config.showDecor) {
    drawAmberFoliageCorners(ctx, w, h, t);
    // White pill behind "02 months"
    const pillP = easeOutBack(clamp((t - 0.18) / 0.45, 0, 1));
    if (pillP > 0.02) {
      const pw = w * 0.38 * pillP;
      const ph = h * 0.068 * pillP;
      ctx.save();
      ctx.shadowColor = 'rgba(180,83,9,0.16)';
      ctx.shadowBlur = 18;
      roundRectPath(ctx, w * 0.395 - pw * 0.5, h * 0.485 - ph * 0.5, pw, ph, ph * 0.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
    }

    // Animated flipping monthly desk calendar (APRIL -> MAY -> JUNE -> AUG -> SEP)
    const months = ['APRIL', 'MAY', 'JUNE', 'JULY', 'AUG', 'SEP'];
    const mIdx = Math.min(months.length - 1, Math.floor(t * 1.15));
    const calW = w * 0.28;
    const calH = calW * 0.92;
    const calX = w * 0.21;
    const calY = h * 0.57;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = 18;
    roundRectPath(ctx, calX, calY, calW, calH, minDim * 0.022);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowBlur = 0;
    roundRectPath(ctx, calX, calY, calW, calH * 0.28, minDim * 0.022);
    ctx.fillStyle = config.accentColor || '#F97316';
    ctx.fill();
    // Binder rings
    ctx.fillStyle = '#52525B';
    ctx.fillRect(calX + calW * 0.24, calY - calH * 0.08, calW * 0.06, calH * 0.18);
    ctx.fillRect(calX + calW * 0.7, calY - calH * 0.08, calW * 0.06, calH * 0.18);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(calW * 0.13)}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(months[mIdx], calX + calW * 0.5, calY + calH * 0.15);
    ctx.fillStyle = '#18181B';
    ctx.font = `800 ${Math.round(calW * 0.34)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(String(12 + mIdx * 3), calX + calW * 0.5, calY + calH * 0.64);
    ctx.restore();

    // Row of 6 circular orange social badges popping sequentially below
    const icons = ['IG', 'TT', 'YT', 'X', 'FB', 'IN'];
    icons.forEach((lbl, idx) => {
      const ip = easeOutBack(clamp((t - 0.55 - idx * 0.11) / 0.35, 0, 1));
      if (ip <= 0.02) return;
      const ir = Math.max(2, minDim * 0.036 * ip);
      const ix = w * (0.17 + idx * 0.132);
      const iy = h * 0.775;
      ctx.save();
      ctx.beginPath();
      ctx.arc(ix, iy, ir, 0, Math.PI * 2);
      ctx.fillStyle = config.accentColor || '#F97316';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(ir * 0.8)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, ix, iy + 1);
      ctx.restore();
    });
  }

  if (tid === 'peach-winding-road' && config.showDecor) {
    drawAmberFoliageCorners(ctx, w, h, t);
    // Winding perspective S-road animating from soft gray to tangerine orange
    const fillP = easeOutCubic(clamp((t - 0.2) / 1.8, 0, 1));
    ctx.save();
    const traceRoad = () => {
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h * 0.98);
      ctx.bezierCurveTo(w * 0.12, h * 0.78, w * 0.86, h * 0.68, w * 0.48, h * 0.54);
      ctx.bezierCurveTo(w * 0.32, h * 0.48, w * 0.58, h * 0.43, w * 0.52, h * 0.39);
    };
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#A1A1AA';
    ctx.lineWidth = Math.max(12, minDim * 0.068);
    traceRoad();
    ctx.stroke();

    // Orange animated overlay rising bottom-to-top via clip rect
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, h * (0.98 - fillP * 0.62), w, h);
    ctx.clip();
    ctx.strokeStyle = config.accentColor || '#F97316';
    ctx.lineWidth = Math.max(12, minDim * 0.068);
    traceRoad();
    ctx.stroke();
    ctx.restore();

    // Dashed white center highway stripe
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(2, minDim * 0.006);
    ctx.setLineDash([minDim * 0.02, minDim * 0.02]);
    traceRoad();
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp tangerine map pin next to Norwich + curved dashed connector
    const pinX = w * 0.54;
    const pinY = h * 0.425 + Math.sin(t * 3.5) * minDim * 0.006;
    const pr = Math.max(3, minDim * 0.026);
    ctx.fillStyle = config.accentColor || '#F97316';
    ctx.beginPath();
    ctx.arc(pinX, pinY - pr * 0.5, pr, Math.PI, 0, false);
    ctx.lineTo(pinX, pinY + pr * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pinX, pinY - pr * 0.5, Math.max(1, pr * 0.4), 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.strokeStyle = 'rgba(24,24,27,0.35)';
    ctx.lineWidth = Math.max(1.5, minDim * 0.0025);
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(w * 0.48, h * 0.355);
    ctx.quadraticCurveTo(w * 0.58, h * 0.37, pinX, pinY - pr * 1.6);
    ctx.stroke();
    ctx.restore();
  }

  if (tid === 'peach-gold-frame' && config.showDecor) {
    drawAmberFoliageCorners(ctx, w, h, t);
    // 2 blurred depth-of-field gold frame corner reflections + dashed side arc
    ctx.save();
    ctx.filter = `blur(${Math.round(minDim * 0.016)}px)`;
    ctx.globalAlpha = 0.45;
    drawOrnateGoldBorder(ctx, w * 0.08, h * 0.14 + Math.sin(t * 0.7) * 8, minDim * 0.32, minDim * 0.42, -14);
    drawOrnateGoldBorder(ctx, w * 0.92, h * 0.86 - Math.cos(t * 0.65) * 8, minDim * 0.36, minDim * 0.46, 12);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(180,83,9,0.34)';
    ctx.lineWidth = Math.max(1.6, minDim * 0.003);
    ctx.setLineDash([minDim * 0.012, minDim * 0.012]);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.54, Math.max(1, minDim * 0.39), -Math.PI * 0.32, Math.PI * 0.32);
    ctx.stroke();
    ctx.restore();
  }
  } // end legacy static decor block 2

  if (tid === 'mosaic-3x3-grid') {
    // Camera pulls out from zoomed-in center hero card to reveal full 3x3 social showcase grid
    const zoomOutP = easeOutExpo(clamp((t - 0.35) / 1.4, 0, 1));
    const camScale = 2.6 - 1.6 * zoomOutP; // starts zoomed on center card -> pulls back to 1.0 full 3x3
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(camScale, camScale);
    ctx.translate(-w * 0.5, -h * 0.5);

    const cols = 3;
    const rows = 3;
    const gap = minDim * 0.022;
    const cellW = (w - gap * (cols + 1)) / cols;
    const cellH = (h - gap * (rows + 1)) / rows;

    for (let idx = 0; idx < 9; idx++) {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      const x = gap + c * (cellW + gap);
      const y = gap + r * (cellH + gap);
      const isCenter = idx === 4;

      ctx.save();
      roundRectPath(ctx, x, y, cellW, cellH, minDim * 0.018);
      ctx.fillStyle = isCenter ? '#09090B' : idx % 2 === 0 ? '#18181B' : '#27272A';
      ctx.fill();
      ctx.clip();

      const tileVisual = config.visuals.find((v) => v.slotIndex === idx);
      if (tileVisual && tileVisual.visible) {
        drawVisualElement(
          ctx,
          tileVisual,
          w,
          h,
          t,
          config.accentColor,
          customImages,
          { x: (x + cellW * 0.5) / w, y: (y + cellH * 0.5) / h, scale: (Math.max(cellW, cellH) * 0.95) / minDim },
          hitBoxesOut,
          selectedElement,
          isRecording
        );
      } else {
        // Clean minimal editorial placeholder pattern for unfilled outer cells
        const g = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
        g.addColorStop(0, '#1E293B');
        g.addColorStop(1, '#0F172A');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, cellW, cellH);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 12, y + 12, cellW - 24, cellH - 24);
      }

      if (isCenter) {
        // Spotlight inside center card
        const sg = ctx.createRadialGradient(x + cellW * 0.5, y, 4, x + cellW * 0.5, y + cellH * 0.4, cellH * 0.7);
        sg.addColorStop(0, 'rgba(255,255,255,0.45)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(x, y, cellW, cellH);
      }
      ctx.restore();
    }
    ctx.restore();

    // Render Texts & editable front decors on top
    config.texts.forEach((tx) =>
      drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording)
    );
    if (config.showDecor && hasEditableDecors) {
      frontDecors.forEach((d) =>
        drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
      );
    }
    return;
  }

  if (tid === 'ripped-paper-reveal') {
    // Draw inside-tear scene FIRST inside jagged horizontal paper tear strip, then frame with vibrant neon paper + depth shadow!
    const tearOpen = easeOutExpo(clamp((t - 0.1) / 0.75, 0, 1));
    const halfBand = h * (0.04 + 0.145 * tearOpen);
    const cy = h * 0.5;

    const buildJaggedY = (xNorm: number, seed: number) =>
      Math.sin(xNorm * 28 + seed) * h * 0.011 +
      Math.cos(xNorm * 67 + seed * 1.7) * h * 0.006 +
      Math.sin(xNorm * 115 + seed * 0.5) * h * 0.003;

    // 1. Inside tear window visual
    ctx.save();
    ctx.beginPath();
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const xn = i / steps;
      const py = cy - halfBand + buildJaggedY(xn, 1.3);
      if (i === 0) ctx.moveTo(0, py);
      else ctx.lineTo(xn * w, py);
    }
    for (let i = steps; i >= 0; i--) {
      const xn = i / steps;
      const py = cy + halfBand + buildJaggedY(xn, 4.7);
      ctx.lineTo(xn * w, py);
    }
    ctx.closePath();
    ctx.clip();

    const insideVisual = config.visuals.find((v) => v.role === 'tear-inside') ?? config.visuals[0];
    if (insideVisual && insideVisual.visible) {
      drawVisualElement(
        ctx,
        insideVisual,
        w,
        h,
        t,
        config.accentColor,
        customImages,
        { x: insideVisual.x, y: insideVisual.y, scale: Math.max(w, h) / minDim * insideVisual.scale * 0.9 },
        hitBoxesOut,
        selectedElement,
        isRecording
      );
    }
    // Inner paper shadow vignette
    const innerShade = ctx.createLinearGradient(0, cy - halfBand, 0, cy + halfBand);
    innerShade.addColorStop(0, 'rgba(0,0,0,0.48)');
    innerShade.addColorStop(0.18, 'rgba(0,0,0,0)');
    innerShade.addColorStop(0.82, 'rgba(0,0,0,0)');
    innerShade.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = innerShade;
    ctx.fillRect(0, cy - halfBand - 20, w, halfBand * 2 + 40);
    ctx.restore();

    // 2. White fibrous torn edge stroke along top and bottom tear
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(3, minDim * 0.008);
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const xn = i / steps;
      const py = cy - halfBand + buildJaggedY(xn, 1.3);
      if (i === 0) ctx.moveTo(0, py);
      else ctx.lineTo(xn * w, py);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const xn = i / steps;
      const py = cy + halfBand + buildJaggedY(xn, 4.7);
      if (i === 0) ctx.moveTo(0, py);
      else ctx.lineTo(xn * w, py);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Floating foreground visuals (e.g. bills or uploaded stickers)
    config.visuals
      .filter((v) => v.role !== 'tear-inside')
      .forEach((v) =>
        drawVisualElement(ctx, v, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording)
      );

    // 4. Texts & editable front decors
    config.texts.forEach((tx) =>
      drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording)
    );
    if (config.showDecor && hasEditableDecors) {
      frontDecors.forEach((d) =>
        drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
      );
    }
    return;
  }

  if (tid === 'orbiting-discography') {
    // 6 orbiting square album/project cards fanning out smoothly around central circular avatar
    const fanP = easeOutExpo(clamp((t - 0.55) / 1.15, 0, 1));
    const orbitAngle = t * 0.42;
    const orbitRadius = minDim * 0.345 * fanP;
    const hero = config.visuals.find((v) => v.role === 'hero');
    const orbitCards = config.visuals.filter((v) => v.role === 'orbit');
    const centerX = (hero?.x ?? 0.5) * w;
    const centerY = (hero?.y ?? 0.46) * h;

    orbitCards.forEach((card, idx) => {
      if (!card.visible) return;
      const ang = orbitAngle + (idx / Math.max(1, orbitCards.length)) * Math.PI * 2 - Math.PI * 0.5;
      const ox = (centerX + Math.cos(ang) * orbitRadius) / w;
      const oy = (centerY + Math.sin(ang) * orbitRadius) / h;
      drawVisualElement(
        ctx,
        card,
        w,
        h,
        t,
        config.accentColor,
        customImages,
        { x: ox, y: oy, rotation: (ang * 180) / Math.PI + 90 },
        hitBoxesOut,
        selectedElement,
        isRecording
      );
    });

    // Hero circular avatar on top
    if (hero) {
      drawVisualElement(ctx, hero, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording);
    }
    config.visuals
      .filter((v) => v.role !== 'hero' && v.role !== 'orbit')
      .forEach((v) =>
        drawVisualElement(ctx, v, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording)
      );
    config.texts.forEach((tx) =>
      drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording)
    );
    if (config.showDecor && hasEditableDecors) {
      frontDecors.forEach((d) =>
        drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
      );
    }
    return;
  }

  if (tid === 'surveillance-triad') {
    // Center overhead subject + 3 sharp triangular monochrome eye shards snapping inward
    const hero = config.visuals.find((v) => v.role === 'hero');
    const eyeEl = config.visuals.find((v) => v.role === 'secondary');
    if (hero) {
      drawVisualElement(ctx, hero, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording);
    }

    if (eyeEl && eyeEl.visible) {
      const shards = [
        { cx: w * 0.22, cy: h * 0.26, rot: 0.42, delay: 0.25 },
        { cx: w * 0.82, cy: h * 0.46, rot: 2.35, delay: 0.5 },
        { cx: w * 0.34, cy: h * 0.77, rot: -1.15, delay: 0.75 },
      ];
      const triR = minDim * eyeEl.scale * 0.75;
      shards.forEach((sh, i) => {
        const sp = easeOutBack(clamp((t - sh.delay) / 0.45, 0, 1));
        if (sp <= 0.01) return;
        ctx.save();
        ctx.translate(sh.cx, sh.cy);
        ctx.rotate(sh.rot);
        ctx.scale(sp, sp);
        ctx.beginPath();
        ctx.moveTo(0, -triR);
        ctx.lineTo(triR * 0.72, triR * 0.7);
        ctx.lineTo(-triR * 0.72, triR * 0.7);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#E4E4E7';
        ctx.fillRect(-triR, -triR, triR * 2, triR * 2);
        const img = eyeEl.customImageUrl
          ? customImages?.get(eyeEl.customImageUrl) ?? customImages?.get(eyeEl.id)
          : undefined;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.filter = eyeEl.grayscale ? 'grayscale(100%) contrast(1.15)' : 'none';
          const sc = Math.max((triR * 2) / img.naturalWidth, (triR * 2) / img.naturalHeight);
          ctx.drawImage(img, -img.naturalWidth * sc * 0.5, -img.naturalHeight * sc * 0.5, img.naturalWidth * sc, img.naturalHeight * sc);
        } else {
          drawBuiltInMinimalProp(ctx, eyeEl.builtInProp, triR * 1.45, t, config.accentColor);
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(24,24,27,0.35)';
        ctx.lineWidth = Math.max(1.5, minDim * 0.0025);
        ctx.stroke();
        ctx.restore();

        if (i === 0 && hitBoxesOut) {
          hitBoxesOut.push({ kind: 'visual', id: eyeEl.id, x: sh.cx - triR * 0.7, y: sh.cy - triR * 0.7, w: triR * 1.4, h: triR * 1.4 });
        }
      });
    }

    config.visuals
      .filter((v) => v.role !== 'hero' && v.role !== 'secondary')
      .forEach((v) =>
        drawVisualElement(ctx, v, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording)
      );
    config.texts.forEach((tx) =>
      drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording)
    );
    if (config.showDecor && hasEditableDecors) {
      frontDecors.forEach((d) =>
        drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
      );
    }
    return;
  }

  // 5. Standard Layered Render Order
  // Draw large background display typography BEHIND hero visuals in monumental / cobalt / fintech-no layouts!
  const behindHeroTexts =
    tid === 'monumental-stat'
      ? config.texts.filter((tx) => tx.id === 'giant-num')
      : tid === 'color-card-portrait'
        ? config.texts.filter((tx) => tx.id === 'name')
        : tid === 'cobalt-editorial-poster' ||
            tid === 'cobalt-dandelion-poster' ||
            tid === 'cobalt-hourglass-poster'
          ? config.texts.filter((tx) => tx.id === 'giant')
          : tid === 'fintech-no-cards'
            ? config.texts.filter((tx) => tx.id === 'giant-no')
            : [];
  const frontTexts = config.texts.filter((tx) => !behindHeroTexts.includes(tx));

  behindHeroTexts.forEach((tx) =>
    drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording)
  );

  // Elevated crisp white square tiles IN FRONT of giant "NO" for fintech-no-cards (legacy fallback)
  if (!hasEditableDecors && tid === 'fintech-no-cards' && config.showDecor) {
    const tiles = [
      { cx: w * 0.34, cy: h * 0.535, delay: 0.25 },
      { cx: w * 0.66, cy: h * 0.535, delay: 0.72 },
    ];
    const tw = w * 0.26;
    const th = tw;
    tiles.forEach((tile) => {
      const tp = easeOutBack(clamp((t - tile.delay) / 0.45, 0, 1));
      if (tp <= 0.02) return;
      ctx.save();
      ctx.translate(tile.cx, tile.cy);
      ctx.scale(tp, tp);
      ctx.shadowColor = 'rgba(15,23,42,0.12)';
      ctx.shadowBlur = minDim * 0.04;
      ctx.shadowOffsetY = minDim * 0.014;
      roundRectPath(ctx, -tw * 0.5, -th * 0.5, tw, th, tw * 0.2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(228,228,231,0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Tiny coral "x" badge at top-right of each tile
      const br = Math.max(2, tw * 0.11);
      ctx.beginPath();
      ctx.arc(tw * 0.38, -th * 0.38, br, 0, Math.PI * 2);
      ctx.fillStyle = config.accentColor || '#FB7185';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, br * 0.26);
      ctx.beginPath();
      ctx.moveTo(tw * 0.38 - br * 0.35, -th * 0.38 - br * 0.35);
      ctx.lineTo(tw * 0.38 + br * 0.35, -th * 0.38 + br * 0.35);
      ctx.moveTo(tw * 0.38 + br * 0.35, -th * 0.38 - br * 0.35);
      ctx.lineTo(tw * 0.38 - br * 0.35, -th * 0.38 + br * 0.35);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Visual Elements
  config.visuals.forEach((v) => {
    if (!hasEditableDecors && tid === 'bounding-box-finale' && v.role === 'floating') return; // already rendered around box in legacy mode
    drawVisualElement(ctx, v, w, h, t, config.accentColor, customImages, undefined, hitBoxesOut, selectedElement, isRecording);
    // If user uploaded a custom photo into peach-gold-frame, wrap it in the ornate baroque gold picture frame!
    if (tid === 'peach-gold-frame' && v.id === 'frame' && v.visible && v.customImageUrl) {
      const fw = minDim * v.scale * 0.72;
      const fh = minDim * v.scale * 0.92;
      drawOrnateGoldBorder(ctx, v.x * w, v.y * h, fw, fh, v.rotation);
    }
  });

  // Verified blue checkmark next to handle in profile-metrics (legacy fallback)
  if (!hasEditableDecors && tid === 'profile-metrics' && config.showDecor) {
    const handleEl = config.texts.find((tx) => tx.id === 'handle');
    if (handleEl && handleEl.visible && t >= handleEl.appearAt) {
      const { css, px } = buildFontString(handleEl, minDim);
      ctx.save();
      ctx.font = css;
      const hw = ctx.measureText(handleEl.text).width;
      const bx = handleEl.x * w + hw * 0.5 + px * 0.55;
      const by = handleEl.y * h;
      const br = Math.max(1, px * 0.34);
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = config.accentColor;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, br * 0.25);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - br * 0.35, by);
      ctx.lineTo(bx - br * 0.08, by + br * 0.28);
      ctx.lineTo(bx + br * 0.38, by - br * 0.26);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Front Texts (handling polarity flip & kinetic-color-pop visibility)
  frontTexts.forEach((tx) => {
    if (tid === 'polarity-flip' || tid === 'kinetic-color-pop') {
      if (tx.role === 'polarity-a' && isPolarityLight) return;
      if (tx.role === 'polarity-b' && !isPolarityLight) return;
    }
    drawTextElement(ctx, tx, w, h, t, hitBoxesOut, selectedElement, isRecording);
  });

  // Editable FRONT graphic / dot / badge layers (drawn on top, always clickable & draggable!)
  if (config.showDecor && hasEditableDecors) {
    frontDecors.forEach((d) =>
      drawDecorElement(ctx, d, w, h, t, customImages, hitBoxesOut, selectedElement, isRecording)
    );
  }
}

export async function exportMinimalTemplatePng(
  config: MinimalTemplateSceneConfig,
  timeSec: number,
  customImages: Map<string, HTMLImageElement>
): Promise<Blob> {
  const { width, height } = getMinimalCanvasDims(config.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  renderMinimalTemplateFrame(ctx, width, height, config, timeSec, {
    customImages,
    isRecording: true,
  });
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to create PNG blob'))),
      'image/png'
    );
  });
}

export async function exportMinimalTemplateVideo(
  config: MinimalTemplateSceneConfig,
  customImages: Map<string, HTMLImageElement>,
  onProgress?: (pct: number) => void
): Promise<MinimalVideoExportResult> {
  const { width, height } = getMinimalCanvasDims(config.aspect);
  const res = await exportSmoothCanvasVideo({
    width,
    height,
    duration: config.duration,
    fps: 60,
    transparent: config.transparentBg,
    filenameBase: `minimal-${config.templateId}`,
    onProgress,
    renderFrame: (ctx, t) => {
      renderMinimalTemplateFrame(ctx, width, height, config, t, {
        customImages,
        isRecording: true,
      });
    },
  });
  return {
    blob: res.blob,
    filename: res.filename,
    mimeType: res.mimeType,
    durationSec: config.duration,
  };
}

// ============================================================================
// MULTI-SCENE FULL VIDEO PROJECT RENDERER & EXPORTER (30s–45s & 55s–60s)
// ============================================================================

export interface MinimalResolvedScene {
  sceneIndex: number;
  scene: MinimalVideoScene;
  sceneStart: number;
  sceneEnd: number;
  localTime: number;
  prevScene: MinimalVideoScene | null;
  prevLocalTime: number;
  transitionProgress: number; // 0..1 (1 = fully settled in current scene)
}

export function resolveMinimalSceneAtTime(
  project: MinimalFullTemplateProject,
  rawTimeSec: number
): MinimalResolvedScene {
  const scenes = project.scenes;
  const totalDur = Math.max(1, getFullProjectDuration(project));
  const t = clamp(rawTimeSec, 0, Math.max(0, totalDur - 0.001));

  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const dur = Math.max(1, sc.duration);
    const end = cursor + dur;
    if (t < end || i === scenes.length - 1) {
      const localTime = clamp(t - cursor, 0, dur);
      const prevScene = i > 0 ? scenes[i - 1] : null;
      const transDur = prevScene
        ? clamp(sc.transitionDuration || 0.4, 0.08, Math.min(dur * 0.45, 0.9))
        : 0;
      const transitionProgress =
        prevScene && sc.transitionIn !== 'hard-cut' && localTime < transDur
          ? clamp(localTime / transDur, 0, 1)
          : 1;
      const prevLocalTime = prevScene ? Math.max(0, prevScene.duration - 0.05) : 0;
      return {
        sceneIndex: i,
        scene: sc,
        sceneStart: cursor,
        sceneEnd: end,
        localTime,
        prevScene,
        prevLocalTime,
        transitionProgress,
      };
    }
    cursor = end;
  }

  const fallback = scenes[0];
  return {
    sceneIndex: 0,
    scene: fallback,
    sceneStart: 0,
    sceneEnd: fallback?.duration ?? 5,
    localTime: 0,
    prevScene: null,
    prevLocalTime: 0,
    transitionProgress: 1,
  };
}

let scratchCanvasA: HTMLCanvasElement | null = null;
let scratchCanvasB: HTMLCanvasElement | null = null;

function getTransitionScratchPair(w: number, h: number): {
  a: HTMLCanvasElement;
  ctxA: CanvasRenderingContext2D;
  b: HTMLCanvasElement;
  ctxB: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  if (!scratchCanvasA) scratchCanvasA = document.createElement('canvas');
  if (!scratchCanvasB) scratchCanvasB = document.createElement('canvas');
  if (scratchCanvasA.width !== w || scratchCanvasA.height !== h) {
    scratchCanvasA.width = w;
    scratchCanvasA.height = h;
  }
  if (scratchCanvasB.width !== w || scratchCanvasB.height !== h) {
    scratchCanvasB.width = w;
    scratchCanvasB.height = h;
  }
  const ctxA = scratchCanvasA.getContext('2d');
  const ctxB = scratchCanvasB.getContext('2d');
  if (!ctxA || !ctxB) return null;
  return { a: scratchCanvasA, ctxA, b: scratchCanvasB, ctxB };
}

function easeInOutQuart(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

/**
 * Renders any timestamp of a full 30–60s multi-scene MinimalFullTemplateProject,
 * including crisp minimal transitions between scenes.
 */
export function renderMinimalFullProjectFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: MinimalFullTemplateProject,
  rawTimeSec: number,
  options: MinimalRenderOptions = {}
): MinimalResolvedScene | null {
  if (!project.scenes || project.scenes.length === 0) {
    ctx.clearRect(0, 0, w, h);
    return null;
  }

  const resolved = resolveMinimalSceneAtTime(project, rawTimeSec);
  const { scene, localTime, prevScene, prevLocalTime, transitionProgress } = resolved;

  const activeCfg: MinimalTemplateSceneConfig = {
    ...scene.sceneConfig,
    aspect: project.aspect,
    transparentBg: project.transparentBg,
    duration: scene.duration,
    speed: project.speed || 1,
  };

  if (
    prevScene &&
    transitionProgress < 1 &&
    scene.transitionIn !== 'hard-cut'
  ) {
    const pair = getTransitionScratchPair(w, h);
    if (pair) {
      const prevCfg: MinimalTemplateSceneConfig = {
        ...prevScene.sceneConfig,
        aspect: project.aspect,
        transparentBg: project.transparentBg,
        duration: prevScene.duration,
        speed: project.speed || 1,
      };

      renderMinimalTemplateFrame(pair.ctxA, w, h, prevCfg, prevLocalTime, {
        customImages: options.customImages,
        isRecording: true,
      });

      renderMinimalTemplateFrame(pair.ctxB, w, h, activeCfg, localTime, {
        customImages: options.customImages,
        selectedElement: options.selectedElement,
        hitBoxesOut: options.hitBoxesOut,
        isRecording: options.isRecording,
      });

      const p = easeInOutQuart(transitionProgress);
      const trans = scene.transitionIn;

      ctx.clearRect(0, 0, w, h);
      ctx.save();

      if (trans === 'whip-left') {
        const dx = -p * w;
        ctx.drawImage(pair.a, dx, 0, w, h);
        ctx.drawImage(pair.b, dx + w, 0, w, h);
      } else if (trans === 'slide-right') {
        const dx = p * w;
        ctx.drawImage(pair.a, dx, 0, w, h);
        ctx.drawImage(pair.b, dx - w, 0, w, h);
      } else if (trans === 'whip-up') {
        const dy = -p * h;
        ctx.drawImage(pair.a, 0, dy, w, h);
        ctx.drawImage(pair.b, 0, dy + h, w, h);
      } else if (trans === 'zoom-punch') {
        // Outgoing scales in slightly & fades out while incoming snaps smoothly from 1.12x to 1.0x
        ctx.save();
        ctx.globalAlpha = 1 - p;
        const sA = 1 + p * 0.14;
        ctx.translate(w * 0.5, h * 0.5);
        ctx.scale(sA, sA);
        ctx.drawImage(pair.a, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = p;
        const sB = 1.12 - p * 0.12;
        ctx.translate(w * 0.5, h * 0.5);
        ctx.scale(sB, sB);
        ctx.drawImage(pair.b, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      } else if (trans === 'flash-black') {
        if (p < 0.5) {
          const outP = p * 2;
          ctx.drawImage(pair.a, 0, 0, w, h);
          ctx.fillStyle = `rgba(9,9,11,${outP})`;
          ctx.fillRect(0, 0, w, h);
        } else {
          const inP = (p - 0.5) * 2;
          ctx.drawImage(pair.b, 0, 0, w, h);
          ctx.fillStyle = `rgba(9,9,11,${1 - inP})`;
          ctx.fillRect(0, 0, w, h);
        }
      } else {
        // Smooth crossfade
        ctx.globalAlpha = 1 - p;
        ctx.drawImage(pair.a, 0, 0, w, h);
        ctx.globalAlpha = p;
        ctx.drawImage(pair.b, 0, 0, w, h);
      }

      ctx.restore();
      return resolved;
    }
  }

  renderMinimalTemplateFrame(ctx, w, h, activeCfg, localTime, options);
  return resolved;
}

export async function exportMinimalFullProjectPng(
  project: MinimalFullTemplateProject,
  timeSec: number,
  customImages: Map<string, HTMLImageElement>
): Promise<Blob> {
  const { width, height } = getMinimalCanvasDims(project.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  renderMinimalFullProjectFrame(ctx, width, height, project, timeSec, {
    customImages,
    isRecording: true,
  });
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to create PNG blob'))),
      'image/png'
    );
  });
}

export async function exportMinimalFullProjectVideo(
  project: MinimalFullTemplateProject,
  customImages: Map<string, HTMLImageElement>,
  onProgress?: (pct: number) => void
): Promise<MinimalVideoExportResult> {
  const { width, height } = getMinimalCanvasDims(project.aspect);
  const totalDuration = Math.max(1, getFullProjectDuration(project));
  // 30fps keeps 30–60s high-res WebCodecs encoding fast, crisp, and memory-safe in browser
  const fps = totalDuration > 25 ? 30 : 60;
  const res = await exportSmoothCanvasVideo({
    width,
    height,
    duration: totalDuration,
    fps,
    transparent: project.transparentBg,
    filenameBase: `minimal-${project.fullTemplateId}`,
    onProgress,
    renderFrame: (ctx, t) => {
      renderMinimalFullProjectFrame(ctx, width, height, project, t, {
        customImages,
        isRecording: true,
      });
    },
  });
  return {
    blob: res.blob,
    filename: res.filename,
    mimeType: res.mimeType,
    durationSec: totalDuration,
  };
}

