import { BwConverterConfig } from '../types/bwConverter';
import { exportSmoothCanvasVideo, seekVideoExact } from './smoothVideoExporter';

export type BwMediaSource = HTMLVideoElement | HTMLImageElement | null;

export interface BwRenderOptions {
  media?: BwMediaSource;
  /** When true, splits preview at splitRatio (left = Original Color, right = Black, White & Gray) */
  compareSplit?: boolean;
  /** Normalized horizontal split position (0.05..0.95) */
  splitRatio?: number;
  isRecording?: boolean;
}

export interface BwVideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  durationSec: number;
  hasAudio: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Builds a fast 256-entry tonal curve Lookup Table (LUT) that maps raw monochrome luminance (0..255)
 * into final Black / White / Gray output luminance based on the user's tone mode and grading sliders.
 */
function buildMonochromeLut(config: BwConverterConfig): Uint8Array {
  const lut = new Uint8Array(256);
  const brightShift = config.brightness * 1.65;
  const contrastFactor =
    config.contrast >= 0
      ? 1 + (config.contrast / 100) * 1.8
      : 1 / (1 + (Math.abs(config.contrast) / 100) * 1.4);
  const gamma = clamp(config.midGrayGamma, 0.45, 2.0);
  const blacksShift = config.blacks * 0.85;
  const whitesShift = config.whites * 0.85;

  const lowT = clamp(config.blackThreshold, 10, 235);
  const highT = clamp(Math.max(lowT + 14, config.whiteThreshold), 24, 248);
  const midGray = clamp(config.midGrayLevel, 45, 215);
  const soft = Math.max(0.5, config.thresholdSoftness);

  for (let i = 0; i < 256; i++) {
    // 1. Brightness + Contrast around mid-gray 128
    let v = (i + brightShift - 128) * contrastFactor + 128;

    // 2. Gamma midtone curve
    const norm = clamp(v / 255, 0, 1);
    v = Math.pow(norm, 1 / gamma) * 255;

    // 3. Targeted Black point (shadows) & White point (highlights)
    const shadowWeight = Math.pow(1 - clamp(v / 255, 0, 1), 1.6);
    const highlightWeight = Math.pow(clamp(v / 255, 0, 1), 1.6);
    v = v + blacksShift * shadowWeight + whitesShift * highlightWeight;
    v = clamp(v, 0, 255);

    // 4. Tone Mode quantization (Smooth Grayscale vs 3-Tone Black/Gray/White vs 2-Tone Pure B&W)
    if (config.toneMode === 'tritone-bwg') {
      const toGray = smoothstep(lowT - soft, lowT + soft, v);
      const toWhite = smoothstep(highT - soft, highT + soft, v);
      // 0 (pure black) -> midGray (neutral gray) -> 255 (pure white)
      v = toGray * midGray + toWhite * (255 - midGray);
    } else if (config.toneMode === 'pure-bw') {
      const cut = lowT;
      const toWhite = smoothstep(cut - soft, cut + soft, v);
      v = toWhite * 255;
    }

    lut[i] = Math.round(clamp(v, 0, 255));
  }

  return lut;
}

/**
 * Draws a rich, colorful animated city-at-sunset & botanical studio demo scene when no media is uploaded yet,
 * so users immediately see the Color -> Black, White & Gray conversion live.
 */
function drawColorDemoScene(ctx: CanvasRenderingContext2D, w: number, h: number, timeSec: number) {
  // Vibrant sunset sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  sky.addColorStop(0, '#1D4ED8');
  sky.addColorStop(0.45, '#7C3AED');
  sky.addColorStop(0.78, '#EA580C');
  sky.addColorStop(1, '#FACC15');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Glowing sun drifting gently
  const sunX = w * 0.5 + Math.sin(timeSec * 0.45) * w * 0.05;
  const sunY = h * 0.44 + Math.cos(timeSec * 0.35) * h * 0.025;
  const sunR = Math.min(w, h) * 0.14;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.15, sunX, sunY, sunR * 2.2);
  sunGlow.addColorStop(0, '#FEF08A');
  sunGlow.addColorStop(0.4, 'rgba(251, 146, 60, 0.72)');
  sunGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 0.68, 0, Math.PI * 2);
  ctx.fill();

  // Drifting warm clouds
  for (let c = 0; c < 4; c++) {
    const cx = ((w * (0.15 + c * 0.27) + timeSec * (18 + c * 6)) % (w + 260)) - 130;
    const cy = h * (0.16 + (c % 2) * 0.11);
    const cw = w * 0.14;
    const ch = h * 0.042;
    ctx.fillStyle = 'rgba(255, 241, 224, 0.78)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw * 0.55, ch * 0.75, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.34, cy + ch * 0.18, cw * 0.36, ch * 0.58, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.36, cy + ch * 0.16, cw * 0.38, ch * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layered colorful mountains
  const drawMountain = (yBase: number, amp: number, freq: number, phase: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += Math.max(16, w / 48)) {
      const nx = x / w;
      const y =
        yBase -
        Math.abs(Math.sin(nx * Math.PI * freq + phase)) * amp -
        Math.sin(nx * Math.PI * freq * 2.2 + phase) * (amp * 0.25);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };

  drawMountain(h * 0.66, h * 0.18, 2.2, 0.4, '#4338CA');
  drawMountain(h * 0.72, h * 0.15, 3.1, 1.8, '#0F766E');

  // Reflective ocean water
  const waterY = h * 0.68;
  const water = ctx.createLinearGradient(0, waterY, 0, h);
  water.addColorStop(0, '#0284C7');
  water.addColorStop(0.5, '#0369A1');
  water.addColorStop(1, '#0F172A');
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Shimmering sun ripples on water
  for (let i = 0; i < 16; i++) {
    const ry = waterY + 12 + i * ((h - waterY) / 17);
    const rw = sunR * (1.5 - i * 0.065) + Math.sin(timeSec * 3.4 + i) * 14;
    const rx = sunX - rw * 0.5 + Math.cos(timeSec * 2.1 + i * 0.7) * 10;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.75)' : 'rgba(251, 146, 60, 0.55)';
    ctx.fillRect(rx, ry, Math.max(24, rw), Math.max(3, h * 0.006));
  }

  // Colorful foreground sailboat gliding smoothly
  const boatX = w * 0.24 + ((timeSec * 34) % (w * 0.56));
  const boatY = h * 0.77 + Math.sin(timeSec * 2.5) * 4;
  const bs = Math.min(w, h) * 0.0014;
  ctx.save();
  ctx.translate(boatX, boatY);
  ctx.scale(bs, bs);
  // Hull
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(-95, 0);
  ctx.lineTo(105, 0);
  ctx.lineTo(75, 32);
  ctx.lineTo(-72, 32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-84, -4, 178, 8);
  // Mast & Sails
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-4, -155, 8, 155);
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.moveTo(4, -148);
  ctx.lineTo(86, -16);
  ctx.lineTo(4, -16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(-4, -128);
  ctx.lineTo(-72, -16);
  ctx.lineTo(-4, -16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Foreground vivid color calibration strip (subtle top-left cinema slate so B&W conversion contrast is unmistakable)
  const swatches = ['#EF4444', '#F59E0B', '#22C55E', '#06B6D4', '#3B82F6', '#A855F7'];
  const sw = Math.max(16, w * 0.022);
  const sh = Math.max(10, h * 0.016);
  swatches.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(w * 0.03 + i * (sw + 3), h * 0.92, sw, sh);
  });
}

let pixelWorkCanvas: HTMLCanvasElement | null = null;
function getPixelWorkCanvas(w: number, h: number): HTMLCanvasElement {
  if (!pixelWorkCanvas) {
    pixelWorkCanvas = document.createElement('canvas');
  }
  if (pixelWorkCanvas.width !== w || pixelWorkCanvas.height !== h) {
    pixelWorkCanvas.width = w;
    pixelWorkCanvas.height = h;
  }
  return pixelWorkCanvas;
}

/**
 * Applies fast pixel-accurate Black, White & Gray conversion directly on canvas pixel buffer.
 * Supports smooth Grayscale, 3-Tone Black/Gray/White, 2-Tone Pure B&W, RGB channel weights,
 * tonal curves, film grain, and partial intensity blending — plus optional split-screen compare!
 */
export function applyMonochromePixels(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: BwConverterConfig,
  timeSec: number,
  startX = 0
) {
  const sx = clamp(Math.floor(startX), 0, w);
  const regionW = w - sx;
  if (regionW <= 0 || h <= 0) return;

  const imgData = ctx.getImageData(sx, 0, regionW, h);
  const data = imgData.data;
  const lut = buildMonochromeLut(config);

  const wSum = Math.max(1, config.redWeight + config.greenWeight + config.blueWeight);
  const rW = config.redWeight / wSum;
  const gW = config.greenWeight / wSum;
  const bW = config.blueWeight / wSum;

  const strength = clamp(config.intensity / 100, 0, 1);
  const invStrength = 1 - strength;
  const grainAmt = config.grain * 1.15;
  const hasGrain = grainAmt > 0.5;
  // Subtle archival 16fps projector exposure flicker
  const flickerFrame = Math.floor(timeSec * 16);
  const flickerWave =
    Math.sin(flickerFrame * 1.9) * 0.55 + Math.cos(flickerFrame * 3.7) * 0.45;
  const flickerDelta =
    config.projectorFlicker > 0
      ? flickerWave * (config.projectorFlicker / 100) * 11
      : 0;
  // Deterministic fast frame seed for natural moving film grain
  let seed = ((Math.floor(timeSec * 24) * 1664525 + 1013904223) >>> 0) || 1337;

  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const lumIdx = Math.min(255, Math.max(0, Math.round(r * rW + g * gW + b * bW)));
    let bw = lut[lumIdx] + flickerDelta;

    if (hasGrain) {
      // Fast xorshift32 PRNG for crisp zero-GC film grain
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const n = ((seed & 0xff) / 255 - 0.5) * grainAmt;
      bw = bw + n;
    }

    if (bw < 0) bw = 0;
    else if (bw > 255) bw = 255;

    if (strength >= 0.999) {
      data[i] = bw;
      data[i + 1] = bw;
      data[i + 2] = bw;
    } else {
      data[i] = r * invStrength + bw * strength;
      data[i + 1] = g * invStrength + bw * strength;
      data[i + 2] = b * invStrength + bw * strength;
    }
  }

  ctx.putImageData(imgData, sx, 0);

  // Subtle darkroom vignette on converted area
  if (config.vignette > 0.5) {
    ctx.save();
    if (sx > 0) {
      ctx.beginPath();
      ctx.rect(sx, 0, regionW, h);
      ctx.clip();
    }
    const alpha = clamp((config.vignette / 100) * 0.85, 0, 0.72);
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.3,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.74
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${alpha.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  // Subtle archival vertical scratches & film dust specks
  if (config.scratches > 1) {
    ctx.save();
    if (sx > 0) {
      ctx.beginPath();
      ctx.rect(sx, 0, regionW, h);
      ctx.clip();
    }
    const amt = clamp(config.scratches / 100, 0, 1);
    const frameTick = Math.floor(timeSec * 16);
    const lineCount = Math.max(1, Math.round(amt * 4));
    for (let s = 0; s < lineCount; s++) {
      const h1 = Math.abs(Math.sin((frameTick + 1) * 12.9898 + s * 78.233) * 43758.5453) % 1;
      if (h1 > amt * 0.85 + 0.15) continue;
      const xPos = w * (0.1 + ((h1 * 13.7) % 0.8));
      const isLight = s % 2 === 0;
      ctx.strokeStyle = isLight
        ? `rgba(235, 235, 235, ${(0.08 + amt * 0.12).toFixed(3)})`
        : `rgba(18, 18, 18, ${(0.1 + amt * 0.14).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, w * 0.0011);
      ctx.beginPath();
      ctx.moveTo(xPos, 0);
      ctx.lineTo(xPos + (h1 - 0.5) * 4, h);
      ctx.stroke();
    }
    // Micro archival dust specks
    const dustCount = Math.round(amt * 14);
    for (let d = 0; d < dustCount; d++) {
      const dx = (Math.abs(Math.sin((frameTick + 3) * 41.2 + d * 19.7) * 9182.3) % 1) * w;
      const dy = (Math.abs(Math.cos((frameTick + 5) * 29.4 + d * 53.1) * 4123.7) % 1) * h;
      const r = Math.max(0.8, (w / 1000) * (0.9 + (d % 3) * 0.55));
      ctx.fillStyle =
        d % 3 === 0
          ? `rgba(240, 240, 240, ${(0.14 + amt * 0.22).toFixed(3)})`
          : `rgba(12, 12, 12, ${(0.18 + amt * 0.24).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Authentic 1940s Vintage Film Projector Gate (pure black matte with soft-feathered rounded corners)
  if (config.filmGateBorder) {
    ctx.save();
    if (sx > 0) {
      ctx.beginPath();
      ctx.rect(sx, 0, regionW, h);
      ctx.clip();
    }

    const sidePad = Math.round(w * clamp(config.filmGateWidth / 100, 0.02, 0.24));
    const topPad = Math.round(h * clamp((config.filmGateWidth * 0.22) / 100, 0.006, 0.06));
    const gx = sidePad;
    const gy = topPad;
    const gw = Math.max(20, w - sidePad * 2);
    const gh = Math.max(20, h - topPad * 2);
    const scaleFactor = Math.min(w, h) / 720;
    const rad = Math.min(gw * 0.22, gh * 0.22, config.filmGateRadius * scaleFactor);

    const drawGatePath = (padInset = 0) => {
      const rx = gx + padInset;
      const ry = gy + padInset;
      const rw = Math.max(10, gw - padInset * 2);
      const rh = Math.max(10, gh - padInset * 2);
      const rr = Math.max(4, rad - padInset * 0.5);
      ctx.beginPath();
      ctx.rect(-40, -40, w + 80, h + 80);
      ctx.moveTo(rx + rr, ry);
      ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, rr);
      ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
      ctx.arcTo(rx, ry + rh, rx, ry, rr);
      ctx.arcTo(rx, ry, rx + rw, ry, rr);
      ctx.closePath();
    };

    // Soft optical edge feathering (authentic 16mm projector gate shadow)
    const featherBlur = Math.max(6, Math.round(14 * scaleFactor));
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = featherBlur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#000000';
    drawGatePath(0);
    ctx.fill('evenodd');

    // Second solid pass ensures crisp deep black outer pillarbox with zero edge leak
    ctx.shadowBlur = Math.max(3, Math.round(6 * scaleFactor));
    drawGatePath(-2);
    ctx.fill('evenodd');

    ctx.restore();
  }
}

function drawFittedMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLVideoElement | HTMLImageElement,
  w: number,
  h: number
) {
  const sw =
    media instanceof HTMLVideoElement
      ? media.videoWidth || 1280
      : media.naturalWidth || media.width || 1280;
  const sh =
    media instanceof HTMLVideoElement
      ? media.videoHeight || 720
      : media.naturalHeight || media.height || 720;

  if (sw <= 0 || sh <= 0) return;

  const scale = Math.min(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (w - dw) * 0.5;
  const dy = (h - dh) * 0.5;

  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(media, dx, dy, dw, dh);
}

/**
 * Renders one Black, White & Gray converted frame (Video, Image, or Built-in Demo) onto target canvas.
 */
export function renderBwConverterFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: BwConverterConfig,
  timeSec: number,
  opts: BwRenderOptions = {}
) {
  ctx.clearRect(0, 0, w, h);

  const showSplit = Boolean(opts.compareSplit && !opts.isRecording);
  const splitX = showSplit ? Math.round(clamp(opts.splitRatio ?? 0.5, 0.05, 0.95) * w) : 0;

  const drawSource = (targetCtx: CanvasRenderingContext2D, applyVintageOptics: boolean) => {
    targetCtx.save();
    if (applyVintageOptics) {
      // Subtle 16mm gate micro-weave (gentle horizontal/vertical film jitter)
      if (config.projectorFlicker > 5) {
        const tick = Math.floor(timeSec * 16);
        const jitterAmp = (config.projectorFlicker / 100) * Math.max(1.2, w * 0.0018);
        const jx = Math.sin(tick * 5.3) * jitterAmp * 0.65;
        const jy = Math.cos(tick * 7.1) * jitterAmp;
        targetCtx.translate(jx, jy);
      }
      // Subtle vintage archival lens softness (never affects original color side!)
      if (config.softFocus > 0.08) {
        const blurPx = (config.softFocus * Math.min(w, h)) / 720;
        targetCtx.filter = `blur(${blurPx.toFixed(2)}px)`;
      }
    }

    const media = opts.media ?? null;
    if (media instanceof HTMLVideoElement && media.readyState >= 2) {
      drawFittedMedia(targetCtx, media, w, h);
    } else if (media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0) {
      drawFittedMedia(targetCtx, media, w, h);
    } else {
      drawColorDemoScene(targetCtx, w, h, timeSec);
    }
    targetCtx.restore();
  };

  if (showSplit && splitX > 0) {
    // Draw crisp untouched Original Color on the left side
    drawSource(ctx, false);
    // Draw vintage soft-focused/woven source on the converted right side
    if (config.softFocus > 0.08 || config.projectorFlicker > 5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, w - splitX, h);
      ctx.clip();
      drawSource(ctx, true);
      ctx.restore();
    }
  } else {
    drawSource(ctx, true);
  }

  applyMonochromePixels(ctx, w, h, config, timeSec, splitX);

  // Clean interactive split divider line when comparing Original vs B&W
  if (showSplit && splitX > 0 && splitX < w) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, Math.round(w * 0.0022));
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, h);
    ctx.stroke();

    // Circular center drag handle
    const hr = Math.max(14, Math.round(Math.min(w, h) * 0.024));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(splitX, h * 0.5, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(2, hr * 0.14);
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(splitX - hr * 0.36, h * 0.5);
    ctx.lineTo(splitX - hr * 0.12, h * 0.5 - hr * 0.24);
    ctx.moveTo(splitX - hr * 0.36, h * 0.5);
    ctx.lineTo(splitX - hr * 0.12, h * 0.5 + hr * 0.24);
    ctx.moveTo(splitX + hr * 0.36, h * 0.5);
    ctx.lineTo(splitX + hr * 0.12, h * 0.5 - hr * 0.24);
    ctx.moveTo(splitX + hr * 0.36, h * 0.5);
    ctx.lineTo(splitX + hr * 0.12, h * 0.5 + hr * 0.24);
    ctx.stroke();
    ctx.restore();
  }
}

/** Keeps an HTMLVideoElement synced cleanly during live preview or Master Studio playback */
export function syncBwVideoElement(
  media: BwMediaSource,
  localTime: number,
  shouldPlay: boolean
) {
  if (!(media instanceof HTMLVideoElement) || media.readyState < 1) return;
  const dur = Number.isFinite(media.duration) && media.duration > 0.05 ? media.duration : 10;
  const target = clamp(localTime % dur, 0, Math.max(0.04, dur - 0.03));

  if (shouldPlay) {
    if (Math.abs(media.currentTime - target) > 0.32) {
      try {
        media.currentTime = target;
      } catch {
        // ignore seek race
      }
    }
    if (media.paused) {
      media.play().catch(() => {});
    }
  } else {
    if (!media.paused) media.pause();
    if (Math.abs(media.currentTime - target) > 0.06) {
      try {
        media.currentTime = target;
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Exports a Black, White & Gray converted image at FULL native resolution (PNG, JPG, or WebP).
 */
export async function exportBwImageBlob(
  config: BwConverterConfig,
  media: BwMediaSource,
  timeSec: number
): Promise<{ blob: Blob; filename: string; width: number; height: number }> {
  let outW = 1920;
  let outH = 1080;

  if (media instanceof HTMLImageElement && media.naturalWidth > 0) {
    outW = media.naturalWidth;
    outH = media.naturalHeight;
  } else if (media instanceof HTMLVideoElement && media.videoWidth > 0) {
    outW = media.videoWidth;
    outH = media.videoHeight;
  }

  const canvas = getPixelWorkCanvas(outW, outH);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not initialize image export canvas.');

  renderBwConverterFrame(ctx, outW, outH, config, timeSec, {
    media,
    compareSplit: false,
    isRecording: true,
  });

  const mime =
    config.imageFormat === 'jpg'
      ? 'image/jpeg'
      : config.imageFormat === 'webp'
        ? 'image/webp'
        : 'image/png';
  const ext = config.imageFormat;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image export failed.'))),
      mime,
      config.imageFormat === 'png' ? undefined : 0.94
    );
  });

  return {
    blob,
    filename: `black-white-gray-${config.presetId}.${ext}`,
    width: outW,
    height: outH,
  };
}

function computeExportDimensions(media: BwMediaSource, quality: 'hd' | 'balanced'): {
  width: number;
  height: number;
} {
  let natW = 1280;
  let natH = 720;
  if (media instanceof HTMLVideoElement && media.videoWidth > 0) {
    natW = media.videoWidth;
    natH = media.videoHeight;
  } else if (media instanceof HTMLImageElement && media.naturalWidth > 0) {
    natW = media.naturalWidth;
    natH = media.naturalHeight;
  }

  const maxSide = quality === 'hd' ? 1280 : 960;
  const scale = Math.min(1, maxSide / Math.max(natW, natH));
  const width = Math.max(2, Math.round(natW * scale) & ~1);
  const height = Math.max(2, Math.round(natH * scale) & ~1);
  return { width, height };
}

function pickAudioVideoMime(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const m of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  }
  return 'video/webm';
}

/**
 * Converts an uploaded Video (or demo scene) into a smooth Black, White & Gray video file.
 * - Preserves original video audio cleanly when `keepVideoAudio` is ON and audio is present.
 * - Uses deterministic WebCodecs MP4 (exact frame timestamps, zero stutter) when no audio track needs muxing.
 */
export async function exportBwConvertedVideo(
  config: BwConverterConfig,
  media: BwMediaSource,
  videoUrl: string | null,
  durationSec: number,
  onProgress?: (pct: number) => void
): Promise<BwVideoExportResult> {
  const { width, height } = computeExportDimensions(media, config.videoExportQuality);
  const totalDur = Math.max(1, durationSec);

  // Attempt to decode original video's audio if requested
  let decodedAudio: AudioBuffer | null = null;
  let audioCtx: AudioContext | null = null;

  if (config.keepVideoAudio && media instanceof HTMLVideoElement && videoUrl) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
        const resp = await fetch(videoUrl);
        const arr = await resp.arrayBuffer();
        decodedAudio = await audioCtx.decodeAudioData(arr);
      }
    } catch {
      // Video has no audio track or unsupported audio codec — cleanly fall back to deterministic WebCodecs MP4!
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      decodedAudio = null;
    }
  }

  // Fast & Ultra-Smooth Path: Deterministic WebCodecs MP4/WebM when no audio needs real-time muxing
  if (!decodedAudio || !audioCtx) {
    if (media instanceof HTMLVideoElement && !media.paused) {
      media.pause();
    }
    const fps = totalDur <= 25 ? 30 : 30;
    const result = await exportSmoothCanvasVideo({
      width,
      height,
      duration: totalDur,
      fps,
      transparent: false,
      filenameBase: `black-white-gray-${config.presetId}`,
      bitrate: 10_000_000,
      onProgress,
      renderFrame: async (ctx, t) => {
        if (media instanceof HTMLVideoElement) {
          await seekVideoExact(media, t, 220);
        }
        renderBwConverterFrame(ctx, width, height, config, t, {
          media,
          compareSplit: false,
          isRecording: true,
        });
      },
    });

    return {
      blob: result.blob,
      filename: result.filename,
      mimeType: result.mimeType,
      durationSec: Number(totalDur.toFixed(1)),
      hasAudio: false,
    };
  }

  // Audio-Preserving Real-Time Path: captureStream(0) + requestFrame() + Web Audio scheduled original track
  if (typeof MediaRecorder === 'undefined') {
    audioCtx.close().catch(() => {});
    throw new Error('Video recording is not supported in this browser.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    audioCtx.close().catch(() => {});
    throw new Error('Could not initialize video conversion canvas.');
  }

  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const dest = audioCtx.createMediaStreamDestination();
  const srcNode = audioCtx.createBufferSource();
  srcNode.buffer = decodedAudio;
  srcNode.connect(dest);

  const canvasStream = canvas.captureStream(0);
  const videoTrack = canvasStream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeType = pickAudioVideoMime();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 12_000_000,
    audioBitsPerSecond: 192_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Black & white video export failed.'));
  });

  const videoEl = media as HTMLVideoElement;
  const origMuted = videoEl.muted;
  videoEl.muted = true;
  await seekVideoExact(videoEl, 0, 220);

  renderBwConverterFrame(ctx, width, height, config, 0, {
    media: videoEl,
    compareSplit: false,
    isRecording: true,
  });

  const nowAudio = audioCtx.currentTime + 0.05;
  srcNode.start(nowAudio, 0, totalDur);
  recorder.start();
  videoTrack?.requestFrame?.();

  videoEl.play().catch(() => {});
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      const t = Math.min(totalDur, elapsed);

      if (Math.abs(videoEl.currentTime - t) > 0.35) {
        try {
          videoEl.currentTime = t;
        } catch {
          // ignore
        }
      }
      if (videoEl.paused && t < totalDur - 0.05) {
        videoEl.play().catch(() => {});
      }

      renderBwConverterFrame(ctx, width, height, config, t, {
        media: videoEl,
        compareSplit: false,
        isRecording: true,
      });
      videoTrack?.requestFrame?.();
      onProgress?.(Math.min(99, Math.round((t / totalDur) * 99)));

      if (elapsed >= totalDur) {
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  await new Promise((r) => setTimeout(r, 80));
  if (recorder.state !== 'inactive') {
    recorder.stop();
  }
  const blob = await stopPromise;

  try {
    srcNode.stop();
  } catch {
    // ignore
  }
  audioCtx.close().catch(() => {});
  videoEl.pause();
  videoEl.muted = origMuted;
  canvasStream.getTracks().forEach((tr) => tr.stop());
  onProgress?.(100);

  return {
    blob,
    filename: `black-white-gray-${config.presetId}.webm`,
    mimeType,
    durationSec: Number(totalDur.toFixed(1)),
    hasAudio: true,
  };
}
