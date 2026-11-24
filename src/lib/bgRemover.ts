/**
 * Multi-Color Vector Cartoon Background Removal Engine
 *
 * Removes any solid background color — White, Green, Blue, Red, Black, Custom Hex,
 * or per-image Auto-Detected border color — from vectored / cartoon images:
 * 1. Edge-seeded BFS flood-fill (default) keeps interior details of the same color
 *    (white eyes, green leaves, blue shirts, red hats) intact inside dark outlines.
 * 2. Interactive manual seeds allow 1-click flood-removal of enclosed background pockets
 *    (between arms and body, inside trophy handles, etc.).
 * 3. Perceptual weighted RGB + chroma distance accurately isolates solid hues without
 *    bleeding into neighboring cartoon fills.
 * 4. Generalized matte color decontamination & spill suppression subtracts the exact
 *    removed background color (white, green, blue, red, etc.) from anti-aliased outlines
 *    for crisp, halo-free transparent PNGs.
 */

export type RemovalMode = 'edge' | 'global';

export type BgColorPreset = 'auto' | 'white' | 'green' | 'blue' | 'red' | 'black' | 'custom';

export interface RemovalSettings {
  mode: RemovalMode;
  /** Which background color target to key out */
  colorPreset: BgColorPreset;
  /** Used when colorPreset === 'custom' (or updated by Eyedropper) */
  customHex: string;
  /** 0..100: how far from target background color still counts as background */
  tolerance: number;
  /** 0..100: feather transition band for smooth anti-aliased edges */
  edgeFeather: number;
  /** 0..100: matte un-premultiplication & color spill suppression strength */
  defringeStrength: number;
  /** 0..3: morphological edge trim (px) for noisy JPEG-compressed cartoons */
  choke: number;
  /** Auto-trim outer transparent margin */
  autoCrop: boolean;
  /** Padding (px) around subject when autoCrop is enabled */
  cropPadding: number;
}

export const DEFAULT_SETTINGS: RemovalSettings = {
  mode: 'edge',
  colorPreset: 'auto',
  customHex: '#00C853',
  tolerance: 26,
  edgeFeather: 42,
  defringeStrength: 80,
  choke: 0,
  autoCrop: false,
  cropPadding: 14,
};

export interface SeedPoint {
  /** Normalized 0..1 coordinates relative to original image dimensions */
  nx: number;
  ny: number;
}

export interface CropMap {
  origW: number;
  origH: number;
  minX: number;
  minY: number;
  pad: number;
}

export interface ProcessResult {
  canvas: HTMLCanvasElement;
  outputWidth: number;
  outputHeight: number;
  removedPercent: number;
  detectedBgHex: string;
  cropMap: CropMap | null;
}

export interface RgbTuple {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RgbTuple {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) || 0,
      g: parseInt(clean[1] + clean[1], 16) || 0,
      b: parseInt(clean[2] + clean[2], 16) || 0,
    };
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return { r: 255, g: 255, b: 255 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

const CANONICAL_PRESET_RGB: Record<Exclude<BgColorPreset, 'auto' | 'custom'>, RgbTuple> = {
  white: { r: 255, g: 255, b: 255 },
  green: { r: 22, g: 196, b: 88 },
  blue: { r: 37, g: 99, b: 235 },
  red: { r: 220, g: 38, b: 38 },
  black: { r: 15, g: 15, b: 18 },
};

function matchesColorFamily(
  r: number,
  g: number,
  b: number,
  preset: Exclude<BgColorPreset, 'auto' | 'custom'>
): boolean {
  switch (preset) {
    case 'white':
      return r > 200 && g > 200 && b > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 42;
    case 'black':
      return r < 62 && g < 62 && b < 62 && Math.max(r, g, b) - Math.min(r, g, b) < 38;
    case 'green':
      return g > 85 && g > r + 24 && g > b + 20;
    case 'blue':
      return b > 85 && b > r + 24 && b > g + 16;
    case 'red':
      return r > 95 && r > g + 30 && r > b + 25;
  }
}

/**
 * Samples border pixels around the perimeter and finds the dominant quantized cluster
 * color, optionally restricted to a chosen color family (so clicking "Green" auto-locks
 * to the exact shade of green in the image's background, whether neon #00FF00 or emerald #16C458).
 */
function detectBorderTargetRgb(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  preset: BgColorPreset,
  customHex: string
): RgbTuple {
  if (preset === 'custom') {
    return hexToRgb(customHex);
  }

  const buckets = new Map<number, { count: number; sr: number; sg: number; sb: number }>();
  const stepX = Math.max(1, Math.floor(w / 90));
  const stepY = Math.max(1, Math.floor(h / 90));

  const addPixel = (x: number, y: number, weight = 1) => {
    const o = (y * w + x) << 2;
    const a = data[o + 3];
    if (a < 200) return;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];

    if (preset !== 'auto' && !matchesColorFamily(r, g, b, preset)) {
      return;
    }

    // Quantize to 16-level buckets (step 16) for robust clustering against JPEG noise
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const existing = buckets.get(key);
    if (existing) {
      existing.count += weight;
      existing.sr += r * weight;
      existing.sg += g * weight;
      existing.sb += b * weight;
    } else {
      buckets.set(key, { count: weight, sr: r * weight, sg: g * weight, sb: b * weight });
    }
  };

  // Corners get slightly higher weight since solid backgrounds almost always occupy corners
  const corners = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
    [Math.min(3, w - 1), Math.min(3, h - 1)],
    [Math.max(0, w - 4), Math.min(3, h - 1)],
    [Math.min(3, w - 1), Math.max(0, h - 4)],
    [Math.max(0, w - 4), Math.max(0, h - 4)],
  ];
  for (const [cx, cy] of corners) {
    addPixel(cx, cy, 4);
  }

  for (let x = 0; x < w; x += stepX) {
    addPixel(x, 0, 1);
    addPixel(x, h - 1, 1);
  }
  for (let y = 0; y < h; y += stepY) {
    addPixel(0, y, 1);
    addPixel(w - 1, y, 1);
  }

  let best: { count: number; sr: number; sg: number; sb: number } | null = null;
  for (const bucket of buckets.values()) {
    if (!best || bucket.count > best.count) {
      best = bucket;
    }
  }

  if (best && best.count > 0) {
    return {
      r: Math.round(best.sr / best.count),
      g: Math.round(best.sg / best.count),
      b: Math.round(best.sb / best.count),
    };
  }

  if (preset === 'auto') {
    return { r: 255, g: 255, b: 255 };
  }
  return CANONICAL_PRESET_RGB[preset];
}

/**
 * Perceptual color distance scaled roughly 0..100 between pixel (r,g,b) and target background (tr,tg,tb).
 * Uses redmean perceptual RGB weighting + chroma difference safeguard so saturated colors
 * don't accidentally eat neutral grays/whites (and vice versa).
 */
function colorDistance(
  r: number,
  g: number,
  b: number,
  tr: number,
  tg: number,
  tb: number,
  targetIsNeutral: boolean
): number {
  const dr = r - tr;
  const dg = g - tg;
  const db = b - tb;

  // Redmean perceptual RGB distance (max ~765 -> scaled to 0..100 via 0.1307)
  const rMean = (r + tr) * 0.5;
  const weightR = 2 + rMean / 256;
  const weightG = 4;
  const weightB = 2 + (255 - rMean) / 256;
  const dist = Math.sqrt(weightR * dr * dr + weightG * dg * dg + weightB * db * db) * 0.1307;

  if (targetIsNeutral) {
    // Protect pale pastel fills when keying out neutral white/black/gray backgrounds
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const chroma = (maxC - minC) * 0.392157;
    return dist + chroma * 0.42;
  }

  // For chromatic targets (green, blue, red, etc.), add directional hue protection
  // so an unrelated hue with similar luminance isn't mistakenly keyed out
  const targetChroma = Math.max(tr, tg, tb) - Math.min(tr, tg, tb);
  const pixChroma = Math.max(r, g, b) - Math.min(r, g, b);
  const chromaGap = Math.max(0, targetChroma - pixChroma) * 0.14;
  return dist + chromaGap;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = src;
  });
}

/** Sample exact hex color at normalized coordinates (nx, ny) on an image (for Eyedropper tool) */
export function samplePixelHex(img: HTMLImageElement, nx: number, ny: number): string {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '#FFFFFF';
  ctx.drawImage(img, 0, 0, w, h);
  const x = Math.min(w - 1, Math.max(0, Math.round(nx * (w - 1))));
  const y = Math.min(h - 1, Math.max(0, Math.round(ny * (h - 1))));
  const px = ctx.getImageData(x, y, 1, 1).data;
  return rgbToHex(px[0], px[1], px[2]);
}

export function processCartoonImage(
  img: HTMLImageElement,
  settings: RemovalSettings,
  extraSeeds: SeedPoint[] = []
): ProcessResult {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const totalPixels = w * h;

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      canvas: workCanvas,
      outputWidth: w,
      outputHeight: h,
      removedPercent: 0,
      detectedBgHex: '#FFFFFF',
      cropMap: null,
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Determine exact target background RGB for this image
  const target = detectBorderTargetRgb(data, w, h, settings.colorPreset, settings.customHex);
  const { r: tr, g: tg, b: tb } = target;
  const detectedBgHex = rgbToHex(tr, tg, tb);
  const targetChroma = Math.max(tr, tg, tb) - Math.min(tr, tg, tb);
  const targetIsNeutral = targetChroma < 26;

  // Tolerance scaling: chromatic green/blue/red screens have slightly wider compression gradients
  const tolScale = targetIsNeutral ? 0.88 : 1.05;
  const hardThresh = Math.max(2, settings.tolerance * tolScale);
  const featherBand = Math.max(0, settings.edgeFeather * (targetIsNeutral ? 0.55 : 0.65));
  const softThresh = hardThresh + featherBand;

  // Precompute perceptual color distance per pixel
  const distMap = new Float32Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    const o = i << 2;
    const a = data[o + 3];
    if (a < 12) {
      distMap[i] = 0;
    } else {
      distMap[i] = colorDistance(
        data[o],
        data[o + 1],
        data[o + 2],
        tr,
        tg,
        tb,
        targetIsNeutral
      );
    }
  }

  // bgMask: 1 = confirmed transparent background, 0 = foreground
  const bgMask = new Uint8Array(totalPixels);

  if (settings.mode === 'global') {
    for (let i = 0; i < totalPixels; i++) {
      if (distMap[i] <= hardThresh) {
        bgMask[i] = 1;
      }
    }
  } else {
    const queue = new Int32Array(totalPixels);
    let qHead = 0;
    let qTail = 0;

    const tryEnqueue = (idx: number, threshold: number) => {
      if (bgMask[idx] === 0 && distMap[idx] <= threshold) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    // Seed along all 4 borders
    for (let x = 0; x < w; x++) {
      tryEnqueue(x, hardThresh);
      tryEnqueue((h - 1) * w + x, hardThresh);
    }
    for (let y = 1; y < h - 1; y++) {
      tryEnqueue(y * w, hardThresh);
      tryEnqueue(y * w + (w - 1), hardThresh);
    }

    // Seed user-clicked manual enclosed pockets (matches the clicked pocket's own color too!)
    for (const seed of extraSeeds) {
      const sx = Math.min(w - 1, Math.max(0, Math.round(seed.nx * (w - 1))));
      const sy = Math.min(h - 1, Math.max(0, Math.round(seed.ny * (h - 1))));
      const idx = sy * w + sx;
      if (bgMask[idx] === 0) {
        const seedDist = distMap[idx];
        if (seedDist <= Math.max(hardThresh + 24, 52)) {
          bgMask[idx] = 1;
          queue[qTail++] = idx;
        }
      }
    }

    // 4-connected BFS flood fill
    while (qHead < qTail) {
      const curr = queue[qHead++];
      const x = curr % w;
      const y = (curr - x) / w;

      if (x > 0) tryEnqueue(curr - 1, hardThresh);
      if (x + 1 < w) tryEnqueue(curr + 1, hardThresh);
      if (y > 0) tryEnqueue(curr - w, hardThresh);
      if (y + 1 < h) tryEnqueue(curr + w, hardThresh);
    }
  }

  // Optional morphological choke (expand background mask inward by N pixels)
  const chokePx = Math.min(3, Math.max(0, Math.round(settings.choke)));
  if (chokePx > 0) {
    let current = bgMask;
    for (let step = 0; step < chokePx; step++) {
      const next = new Uint8Array(current);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const idx = row + x;
          if (current[idx] === 1) continue;
          if (
            (x > 0 && current[idx - 1] === 1) ||
            (x + 1 < w && current[idx + 1] === 1) ||
            (y > 0 && current[idx - w] === 1) ||
            (y + 1 < h && current[idx + w] === 1)
          ) {
            next[idx] = 1;
          }
        }
      }
      current = next;
    }
    bgMask.set(current);
  }

  // Identify boundary pixels (within 2 px of removed background) for smooth anti-aliasing
  // & generalized RGB matte color decontamination
  const borderDist = new Uint8Array(totalPixels);
  borderDist.fill(3);

  for (let i = 0; i < totalPixels; i++) {
    if (bgMask[i] === 1) {
      borderDist[i] = 0;
    }
  }

  // Pass 1: 1px frontier (8-connected)
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      if (borderDist[idx] === 0) continue;
      let touchesBg = false;
      for (let dy = -1; dy <= 1 && !touchesBg; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        const nrow = ny * w;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          if (borderDist[nrow + nx] === 0) {
            touchesBg = true;
            break;
          }
        }
      }
      if (touchesBg) borderDist[idx] = 1;
    }
  }

  // Pass 2: 2px frontier (4-connected)
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      if (borderDist[idx] !== 3) continue;
      if (
        (x > 0 && borderDist[idx - 1] === 1) ||
        (x + 1 < w && borderDist[idx + 1] === 1) ||
        (y > 0 && borderDist[idx - w] === 1) ||
        (y + 1 < h && borderDist[idx + w] === 1)
      ) {
        borderDist[idx] = 2;
      }
    }
  }

  const defringe = settings.defringeStrength / 100;
  let removedCount = 0;

  // Identify dominant spill channel for chromatic backgrounds (green/blue/red spill suppression)
  const spillChannel =
    !targetIsNeutral && tg > tr + 25 && tg > tb + 20
      ? 'g'
      : !targetIsNeutral && tb > tr + 25 && tb > tg + 20
        ? 'b'
        : !targetIsNeutral && tr > tg + 30 && tr > tb + 25
          ? 'r'
          : null;

  for (let i = 0; i < totalPixels; i++) {
    const o = i << 2;
    const bd = borderDist[i];

    if (bd === 0) {
      data[o + 3] = 0;
      removedCount++;
      continue;
    }

    if ((bd === 1 || bd === 2) && featherBand > 0.5) {
      const d = distMap[i];
      const maxEdgeD = bd === 1 ? softThresh : hardThresh + featherBand * 0.55;

      if (d < maxEdgeD) {
        const origAlpha = data[o + 3] / 255;
        const t = Math.min(1, Math.max(0, (d - hardThresh) / Math.max(1, maxEdgeD - hardThresh)));
        const smoothAlpha = t * t * (3 - 2 * t);
        const finalAlpha = origAlpha * smoothAlpha;

        if (finalAlpha < 0.02) {
          data[o + 3] = 0;
          removedCount++;
          continue;
        }

        // Generalized matte color decontamination:
        // Observed = alpha * trueFg + (1 - alpha) * targetBg
        if (defringe > 0 && smoothAlpha < 0.98) {
          const safeA = Math.max(0.22, smoothAlpha);
          const unmixR = Math.max(0, Math.min(255, (data[o] - (1 - smoothAlpha) * tr) / safeA));
          const unmixG = Math.max(0, Math.min(255, (data[o + 1] - (1 - smoothAlpha) * tg) / safeA));
          const unmixB = Math.max(0, Math.min(255, (data[o + 2] - (1 - smoothAlpha) * tb) / safeA));

          data[o] = Math.round(data[o] + (unmixR - data[o]) * defringe);
          data[o + 1] = Math.round(data[o + 1] + (unmixG - data[o + 1]) * defringe);
          data[o + 2] = Math.round(data[o + 2] + (unmixB - data[o + 2]) * defringe);
        }

        data[o + 3] = Math.round(finalAlpha * 255);
      }

      // Chroma spill suppression on immediate 1px boundary for green/blue/red screens
      if (bd === 1 && defringe > 0 && spillChannel) {
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const s = defringe * 0.72;
        if (spillChannel === 'g') {
          const cap = Math.max(r, b);
          if (g > cap) data[o + 1] = Math.round(g - (g - cap) * s);
        } else if (spillChannel === 'b') {
          const cap = Math.max(r, g);
          if (b > cap) data[o + 2] = Math.round(b - (b - cap) * s);
        } else if (spillChannel === 'r') {
          const cap = Math.max(g, b);
          if (r > cap) data[o] = Math.round(r - (r - cap) * s);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const removedPercent = Math.round((removedCount / Math.max(1, totalPixels)) * 100);

  // Optional auto-crop transparent margins
  if (settings.autoCrop) {
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (data[((row + x) << 2) | 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX >= minX && maxY >= minY) {
      const pad = Math.max(0, Math.round(settings.cropPadding));
      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const outW = cropW + pad * 2;
      const outH = cropH + pad * 2;

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const outCtx = outCanvas.getContext('2d');
      if (outCtx) {
        outCtx.drawImage(workCanvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);
        return {
          canvas: outCanvas,
          outputWidth: outW,
          outputHeight: outH,
          removedPercent,
          detectedBgHex,
          cropMap: { origW: w, origH: h, minX, minY, pad },
        };
      }
    }
  }

  return {
    canvas: workCanvas,
    outputWidth: w,
    outputHeight: h,
    removedPercent,
    detectedBgHex,
    cropMap: null,
  };
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG'));
    }, 'image/png');
  });
}

export async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await canvasToPngBlob(canvas);
  const buffer = await blob.arrayBuffer();
  return new Uint8Array(buffer);
}
