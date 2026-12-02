import {
  ALL_BLOTCH_VARIANTS,
  BlotchVariant,
  BRollAspect,
  BRollCloudStyle,
  BRollItem,
  BRollProjectConfig,
  NormPoint,
} from '../types/broll';
import { exportSmoothCanvasVideo } from './smoothVideoExporter';

/** Deterministic PRNG so organic paint blotches render identically on every video frame */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function easeOutQuart(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const inv = 1 - c;
  return 1 - inv * inv * inv * inv;
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

export function getExportDimensions(
  img: HTMLImageElement,
  aspect: BRollAspect
): { width: number; height: number } {
  if (aspect === '16:9') return { width: 1920, height: 1080 };
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  if (aspect === '1:1') return { width: 1080, height: 1080 };

  const iw = img.naturalWidth || img.width || 1920;
  const ih = img.naturalHeight || img.height || 1080;
  const maxDim = 2160;
  const scale = Math.min(1, maxDim / Math.max(iw, ih));
  // Ensure even dimensions for video encoders
  const width = Math.max(2, Math.round((iw * scale) / 2) * 2);
  const height = Math.max(2, Math.round((ih * scale) / 2) * 2);
  return { width, height };
}

export interface FittedImageRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Computes how the base image sits inside the output frame (cover for aspect crops, contain for native) */
export function computeImageRect(
  canvasW: number,
  canvasH: number,
  imgW: number,
  imgH: number,
  aspect: BRollAspect
): FittedImageRect {
  if (aspect === 'image') {
    return { x: 0, y: 0, w: canvasW, h: canvasH };
  }
  const imgRatio = imgW / Math.max(1, imgH);
  const canvasRatio = canvasW / Math.max(1, canvasH);

  // Contain with subtle framing if image ratio differs hugely, or cover if close;
  // Contain keeps 100% of user's image clickable and visible inside the canvas!
  let w = canvasW;
  let h = canvasH;
  if (imgRatio > canvasRatio) {
    h = canvasW / imgRatio;
  } else {
    w = canvasH * imgRatio;
  }
  return {
    x: (canvasW - w) / 2,
    y: (canvasH - h) / 2,
    w,
    h,
  };
}

/** Computes progressive polyline points along a path for smooth animated line drawing */
function tracePolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>,
  progress: number,
  closed: boolean
) {
  if (pts.length < 2) return;
  const fullPts = closed ? [...pts, pts[0]] : pts;

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < fullPts.length - 1; i++) {
    const dx = fullPts[i + 1].x - fullPts[i].x;
    const dy = fullPts[i + 1].y - fullPts[i].y;
    const len = Math.hypot(dx, dy);
    segLens.push(len);
    totalLen += len;
  }

  const targetLen = totalLen * Math.max(0, Math.min(1, progress));
  ctx.beginPath();
  ctx.moveTo(fullPts[0].x, fullPts[0].y);

  let walked = 0;
  for (let i = 0; i < segLens.length; i++) {
    const seg = segLens[i];
    if (walked + seg <= targetLen) {
      ctx.lineTo(fullPts[i + 1].x, fullPts[i + 1].y);
      walked += seg;
    } else {
      const rem = seg > 0 ? (targetLen - walked) / seg : 0;
      const nx = fullPts[i].x + (fullPts[i + 1].x - fullPts[i].x) * rem;
      const ny = fullPts[i].y + (fullPts[i + 1].y - fullPts[i].y) * rem;
      ctx.lineTo(nx, ny);
      break;
    }
  }
}

function traceSmoothClosedLoop(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>
) {
  ctx.beginPath();
  const len = pts.length;
  for (let i = 0; i < len; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % len];
    const midX = (p0.x + p1.x) * 0.5;
    const midY = (p0.y + p1.y) * 0.5;
    if (i === 0) {
      const prev = pts[len - 1];
      ctx.moveTo((prev.x + p0.x) * 0.5, (prev.y + p0.y) * 0.5);
    }
    ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
  }
  ctx.closePath();
}

function makeOrganicPolygon(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  lobes: number,
  irregularity: number,
  rand: () => number
): Array<{ x: number; y: number }> {
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const p3 = rand() * Math.PI * 2;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const pts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < lobes; i++) {
    const ang = (i / lobes) * Math.PI * 2;
    const wobble =
      1 +
      irregularity * 0.48 * Math.sin(ang * 3 + p1) +
      irregularity * 0.34 * Math.cos(ang * 5 + p2) +
      irregularity * 0.22 * Math.sin(ang * 7 + p3) +
      (rand() - 0.5) * irregularity * 0.45;
    const lx = Math.cos(ang) * rx * wobble;
    const ly = Math.sin(ang) * ry * wobble;
    pts.push({
      x: cx + lx * cosR - ly * sinR,
      y: cy + lx * sinR + ly * cosR,
    });
  }
  return pts;
}

/**
 * Design 1: Realistic Watercolor Wash — overlapping wet translucent pools,
 * natural dark pigment capillary rim ("cauliflower edge"), and subtle paper mottling.
 */
function drawWatercolorBlotch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  rand: () => number,
  color: string,
  opacity: number,
  animProgress: number,
  blendMode: GlobalCompositeOperation
) {
  const spread = 0.16 + 0.84 * easeOutCubic(animProgress);
  const r = baseRadius * spread;
  if (r < 1) return;

  const rot = rand() * Math.PI * 2;
  const aspect = 0.78 + rand() * 0.36;
  const mainPts = makeOrganicPolygon(cx, cy, r * 1.08, r * aspect, rot, 24, 0.32, rand);
  const pool2Offset = r * 0.24;
  const pool2Ang = rand() * Math.PI * 2;
  const pool2Pts = makeOrganicPolygon(
    cx + Math.cos(pool2Ang) * pool2Offset,
    cy + Math.sin(pool2Ang) * pool2Offset,
    r * 0.86,
    r * 0.74,
    rot + 0.9,
    20,
    0.34,
    rand
  );
  const pool3Offset = r * 0.22;
  const pool3Pts = makeOrganicPolygon(
    cx - Math.cos(pool2Ang + 0.8) * pool3Offset,
    cy - Math.sin(pool2Ang + 0.8) * pool3Offset,
    r * 0.72,
    r * 0.88,
    rot - 0.7,
    18,
    0.3,
    rand
  );

  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  // Soft wet outer wash
  ctx.globalAlpha = opacity * 0.34 * Math.min(1, animProgress * 1.4);
  ctx.filter = `blur(${Math.max(2, baseRadius * 0.09)}px)`;
  traceSmoothClosedLoop(ctx, mainPts);
  ctx.fill();
  ctx.filter = 'none';

  // Primary translucent pigment washes
  ctx.globalAlpha = opacity * 0.56 * Math.min(1, animProgress * 1.3);
  traceSmoothClosedLoop(ctx, mainPts);
  ctx.fill();

  ctx.globalAlpha = opacity * 0.42 * Math.min(1, animProgress * 1.25);
  traceSmoothClosedLoop(ctx, pool2Pts);
  ctx.fill();

  ctx.globalAlpha = opacity * 0.36 * Math.min(1, animProgress * 1.2);
  traceSmoothClosedLoop(ctx, pool3Pts);
  ctx.fill();

  // Realistic drying watercolor capillary rim (subtle darker pigment ring at border)
  ctx.globalAlpha = opacity * 0.44 * easeOutCubic(Math.max(0, (animProgress - 0.15) / 0.85));
  ctx.lineWidth = Math.max(1.5, baseRadius * 0.055);
  ctx.filter = `blur(${Math.max(0.8, baseRadius * 0.025)}px)`;
  traceSmoothClosedLoop(ctx, mainPts);
  ctx.stroke();
  ctx.filter = 'none';

  // Subtle pigment granulation / paper-grain mottling inside
  const granCount = 8;
  for (let i = 0; i < granCount; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = r * (0.15 + rand() * 0.62);
    const gr = r * (0.08 + rand() * 0.16);
    ctx.globalAlpha = opacity * (0.14 + rand() * 0.14) * animProgress;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(ang) * dist,
      cy + Math.sin(ang) * dist,
      gr * 1.25,
      gr * 0.82,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // 2-3 stray wet watercolor droplets
  const dropSpread = easeOutCubic(Math.max(0, (animProgress - 0.2) / 0.8));
  for (let d = 0; d < 3; d++) {
    const ang = rand() * Math.PI * 2;
    const dist = baseRadius * (1.16 + rand() * 0.35) * dropSpread;
    const dr = baseRadius * (0.045 + rand() * 0.065) * dropSpread;
    if (dr < 0.8) continue;
    ctx.globalAlpha = opacity * 0.55 * dropSpread;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Design 2: Dynamic Ink Splatter — liquid impact core with uneven radiating
 * splash arms, tapered liquid beads, and directional micro spray droplets.
 */
function drawInkSplatterBlotch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  rand: () => number,
  color: string,
  opacity: number,
  animProgress: number,
  blendMode: GlobalCompositeOperation
) {
  const impact = easeOutBack(Math.min(1, animProgress * 1.15));
  const coreR = baseRadius * 0.72 * Math.max(0.12, impact);
  if (coreR < 1) return;

  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.fillStyle = color;

  // Irregular liquid center core
  const corePts = makeOrganicPolygon(cx, cy, coreR * 1.05, coreR * 0.94, rand() * Math.PI, 16, 0.38, rand);
  ctx.globalAlpha = Math.min(0.95, opacity * 1.05) * Math.min(1, animProgress * 1.5);
  traceSmoothClosedLoop(ctx, corePts);
  ctx.fill();

  // 7-10 radiating organic liquid splash tendrils / spikes
  const armCount = 7 + Math.floor(rand() * 4);
  const splashP = easeOutCubic(animProgress);
  for (let i = 0; i < armCount; i++) {
    const baseAng = (i / armCount) * Math.PI * 2 + (rand() - 0.5) * 0.42;
    const armLen = baseRadius * (0.72 + rand() * 0.78) * splashP;
    const baseHalfW = coreR * (0.22 + rand() * 0.16);
    const tipR = baseRadius * (0.055 + rand() * 0.075) * splashP;

    const tipX = cx + Math.cos(baseAng) * armLen;
    const tipY = cy + Math.sin(baseAng) * armLen;
    const perpX = -Math.sin(baseAng);
    const perpY = Math.cos(baseAng);

    // Tapered liquid streak from core out to beaded tip
    ctx.globalAlpha = opacity * (0.85 + rand() * 0.15) * splashP;
    ctx.beginPath();
    ctx.moveTo(cx + perpX * baseHalfW, cy + perpY * baseHalfW);
    ctx.quadraticCurveTo(
      cx + Math.cos(baseAng) * armLen * 0.55 + perpX * (tipR * 0.55),
      cy + Math.sin(baseAng) * armLen * 0.55 + perpY * (tipR * 0.55),
      tipX + perpX * tipR * 0.85,
      tipY + perpY * tipR * 0.85
    );
    ctx.arc(tipX, tipY, Math.max(1, tipR), baseAng - Math.PI * 0.5, baseAng + Math.PI * 0.5);
    ctx.quadraticCurveTo(
      cx + Math.cos(baseAng) * armLen * 0.55 - perpX * (tipR * 0.55),
      cy + Math.sin(baseAng) * armLen * 0.55 - perpY * (tipR * 0.55),
      cx - perpX * baseHalfW,
      cy - perpY * baseHalfW
    );
    ctx.closePath();
    ctx.fill();

    // Elongated flying droplet detached just past some tendrils
    if (rand() > 0.3) {
      const flyDist = armLen + baseRadius * (0.14 + rand() * 0.34) * splashP;
      const dropR = Math.max(1, tipR * (0.62 + rand() * 0.55));
      ctx.globalAlpha = opacity * (0.65 + rand() * 0.3) * splashP;
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(baseAng) * flyDist,
        cy + Math.sin(baseAng) * flyDist,
        dropR * 1.45,
        dropR * 0.78,
        baseAng,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // Fine mist / micro splatter specks around perimeter
  const speckCount = 10 + Math.floor(rand() * 8);
  const mistP = easeOutCubic(Math.max(0, (animProgress - 0.12) / 0.88));
  for (let s = 0; s < speckCount; s++) {
    const ang = rand() * Math.PI * 2;
    const dist = baseRadius * (0.95 + rand() * 0.88) * mistP;
    const sr = baseRadius * (0.025 + rand() * 0.055) * mistP;
    if (sr < 0.7) continue;
    ctx.globalAlpha = opacity * (0.45 + rand() * 0.45) * mistP;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(ang) * dist,
      cy + Math.sin(ang) * dist,
      sr * 1.25,
      sr * 0.85,
      ang,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Design 3: Textured Brush / Sponge Paint Dab — angled tactile stamp made from
 * clustered rough paint daubs, subtle bristle streaks, and dry-edge stipple grain.
 */
function drawBrushDabBlotch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  rand: () => number,
  color: string,
  opacity: number,
  animProgress: number,
  blendMode: GlobalCompositeOperation
) {
  const press = 0.2 + 0.8 * easeOutCubic(animProgress);
  const r = baseRadius * press;
  if (r < 1) return;

  const angle = rand() * Math.PI * 2;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.fillStyle = color;

  // 6 clustered overlapping textured paint daubs along an angled stroke axis
  const clusterCount = 6;
  for (let i = 0; i < clusterCount; i++) {
    const along = ((i / (clusterCount - 1)) - 0.5) * r * 1.05;
    const across = (rand() - 0.5) * r * 0.52;
    const px = cx + along * cosA - across * sinA;
    const py = cy + along * sinA + across * cosA;
    const subRx = r * (0.48 + rand() * 0.34);
    const subRy = r * (0.32 + rand() * 0.26);
    const subPts = makeOrganicPolygon(px, py, subRx, subRy, angle + (rand() - 0.5) * 0.5, 14, 0.42, rand);

    ctx.globalAlpha = opacity * (0.36 + rand() * 0.24) * Math.min(1, animProgress * 1.35);
    traceSmoothClosedLoop(ctx, subPts);
    ctx.fill();
  }

  // Bristle drag streaks along the dab angle
  const bristleCount = 9;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let b = 0; b < bristleCount; b++) {
    const across = ((b / (bristleCount - 1)) - 0.5) * r * 1.05;
    const halfLen = r * (0.55 + rand() * 0.48);
    const jitter = (rand() - 0.5) * r * 0.2;
    const sx = cx + (-halfLen + jitter) * cosA - across * sinA;
    const sy = cy + (-halfLen + jitter) * sinA + across * cosA;
    const ex = cx + (halfLen + jitter) * cosA - across * sinA;
    const ey = cy + (halfLen + jitter) * sinA + across * cosA;

    ctx.globalAlpha = opacity * (0.28 + rand() * 0.28) * animProgress;
    ctx.lineWidth = Math.max(1.2, r * (0.045 + rand() * 0.06));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Dry-sponge stipple texture specks around the rough edges
  const stippleCount = 16;
  for (let s = 0; s < stippleCount; s++) {
    const along = (rand() - 0.5) * r * 2.1;
    const across = (rand() - 0.5) * r * 1.45;
    const px = cx + along * cosA - across * sinA;
    const py = cy + along * sinA + across * cosA;
    const sr = r * (0.03 + rand() * 0.065);
    if (sr < 0.7) continue;
    ctx.globalAlpha = opacity * (0.28 + rand() * 0.35) * animProgress;
    ctx.beginPath();
    ctx.ellipse(px, py, sr * 1.3, sr * 0.7, angle + rand() * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Design 4: Paper Ink Bleed — fountain-pen / marker drop soaking unevenly into paper
 * fibers: dense dark center, soft feathered capillary bloom, and fibrous edge tendrils.
 */
function drawInkBleedBlotch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  rand: () => number,
  color: string,
  opacity: number,
  animProgress: number,
  blendMode: GlobalCompositeOperation
) {
  const soak = easeOutCubic(animProgress);
  const coreScale = 0.2 + 0.8 * Math.min(1, animProgress * 1.35);
  const r = baseRadius * soak;
  if (r < 1) return;

  const rot = rand() * Math.PI * 2;
  const bleedPts = makeOrganicPolygon(cx, cy, r * 1.18, r * (0.86 + rand() * 0.28), rot, 28, 0.36, rand);
  const midPts = makeOrganicPolygon(cx, cy, r * 0.88, r * 0.84, rot + 0.4, 22, 0.28, rand);
  const corePts = makeOrganicPolygon(
    cx,
    cy,
    baseRadius * 0.52 * coreScale,
    baseRadius * 0.48 * coreScale,
    rot - 0.3,
    16,
    0.22,
    rand
  );

  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.fillStyle = color;

  // Wide capillary feather soak into paper fibers
  ctx.globalAlpha = opacity * 0.32 * soak;
  ctx.filter = `blur(${Math.max(3, baseRadius * 0.16)}px)`;
  traceSmoothClosedLoop(ctx, bleedPts);
  ctx.fill();

  // Mid absorbed ink halo with delicate soft blur
  ctx.globalAlpha = opacity * 0.62 * soak;
  ctx.filter = `blur(${Math.max(1.2, baseRadius * 0.055)}px)`;
  traceSmoothClosedLoop(ctx, midPts);
  ctx.fill();
  ctx.filter = 'none';

  // Rich saturated ink drop nucleus
  ctx.globalAlpha = Math.min(0.95, opacity * 0.92) * Math.min(1, animProgress * 1.4);
  traceSmoothClosedLoop(ctx, corePts);
  ctx.fill();

  // Subtle paper-fiber bleed veins radiating slightly beyond mid ring
  const veinCount = 5 + Math.floor(rand() * 4);
  for (let v = 0; v < veinCount; v++) {
    const ang = rand() * Math.PI * 2;
    const dist = r * (0.72 + rand() * 0.38);
    const vr = r * (0.14 + rand() * 0.14);
    ctx.globalAlpha = opacity * 0.3 * soak;
    ctx.filter = `blur(${Math.max(1.5, baseRadius * 0.06)}px)`;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(ang) * dist,
      cy + Math.sin(ang) * dist,
      vr * 1.3,
      vr * 0.68,
      ang,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.filter = 'none';

  ctx.restore();
}

/** Dispatches to one of 4 distinct realistic blotch designs deterministically */
function drawOrganicBlotch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  seed: number,
  variant: BlotchVariant | undefined,
  color: string,
  opacity: number,
  animProgress: number,
  blendMode: GlobalCompositeOperation
) {
  const rand = mulberry32(seed);
  const resolved: BlotchVariant =
    variant ?? ALL_BLOTCH_VARIANTS[Math.abs(seed) % ALL_BLOTCH_VARIANTS.length];

  switch (resolved) {
    case 'watercolor':
      drawWatercolorBlotch(ctx, cx, cy, baseRadius, rand, color, opacity, animProgress, blendMode);
      break;
    case 'splatter':
      drawInkSplatterBlotch(ctx, cx, cy, baseRadius, rand, color, opacity, animProgress, blendMode);
      break;
    case 'dab':
      drawBrushDabBlotch(ctx, cx, cy, baseRadius, rand, color, opacity, animProgress, blendMode);
      break;
    case 'bleed':
      drawInkBleedBlotch(ctx, cx, cy, baseRadius, rand, color, opacity, animProgress, blendMode);
      break;
  }
}

/**
 * Draws a custom image (e.g. a country flag or photo) strictly inside the caller's
 * active ctx.clip() region, supporting cover/contain/stretch, zoom, pan, blend, and opacity.
 */
function drawClippedFillImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  minX: number,
  minY: number,
  boxW: number,
  boxH: number,
  item: BRollItem,
  alpha: number
) {
  if (boxW < 1 || boxH < 1 || alpha <= 0.004) return;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (iw <= 0 || ih <= 0) return;

  const fit = item.fillImageFit ?? 'cover';
  const zoom = Math.max(0.5, Math.min(3.5, item.fillImageScale ?? 1));
  const offX = (item.fillImageOffsetX ?? 0) * boxW;
  const offY = (item.fillImageOffsetY ?? 0) * boxH;

  let drawW = boxW;
  let drawH = boxH;
  if (fit === 'cover') {
    const scale = Math.max(boxW / iw, boxH / ih) * zoom;
    drawW = iw * scale;
    drawH = ih * scale;
  } else if (fit === 'contain') {
    const scale = Math.min(boxW / iw, boxH / ih) * zoom;
    drawW = iw * scale;
    drawH = ih * scale;
  } else {
    drawW = boxW * zoom;
    drawH = boxH * zoom;
  }

  const dx = minX + (boxW - drawW) * 0.5 + offX;
  const dy = minY + (boxH - drawH) * 0.5 + offY;

  ctx.globalCompositeOperation = item.fillImageBlend ?? 'source-over';
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

export interface DraftOverlay {
  type: 'region' | 'brush';
  points: NormPoint[];
  color: string;
  opacity: number;
  noColorFill?: boolean;
  strokeWidth: number;
}

export interface BRollCameraTransform {
  scale: number;
  pivotX: number;
  pivotY: number;
  destX: number;
  destY: number;
  /** 0..1 progress through the aerial cloud-parting dive (1 when cloudZoom is off) */
  cloudProgress: number;
  /** Normalized 0..1 image coordinate that the aerial zoom focuses on */
  targetNorm: NormPoint;
}

function getItemCenterNorm(item: BRollItem): NormPoint {
  if (!item.points || item.points.length === 0) return { x: 0.5, y: 0.5 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of item.points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  return {
    x: Math.max(0.05, Math.min(0.95, cx)),
    y: Math.max(0.05, Math.min(0.95, cy)),
  };
}

/** Deterministically resolves the normalized focus point for Aerial Cloud Zoom (WYSIWYG across preview & export) */
export function resolveCloudZoomTarget(
  items: BRollItem[],
  config: BRollProjectConfig
): NormPoint {
  if (config.cloudTarget === 'center') {
    return { x: 0.5, y: 0.5 };
  }

  const visible = items.filter((it) => it.visible && it.points.length > 0);
  if (visible.length === 0) return { x: 0.5, y: 0.5 };

  if (config.cloudTargetItemId) {
    const explicit = visible.find((it) => it.id === config.cloudTargetItemId);
    if (explicit) return getItemCenterNorm(explicit);
  }

  // Prefer the earliest highlighted region, then blotch, then brush, then text
  const priority: Record<BRollItem['type'], number> = {
    region: 0,
    blotch: 1,
    brush: 2,
    text: 3,
  };
  const sorted = [...visible].sort((a, b) => {
    const pd = priority[a.type] - priority[b.type];
    if (pd !== 0) return pd;
    return a.startTime - b.startTime;
  });

  return getItemCenterNorm(sorted[0]);
}

/**
 * Computes the active camera transform for a frame (Aerial Cloud Zoom or subtle Ken Burns).
 * Exported so interactive pointer picking in BRollStudio can apply the exact inverse transform.
 */
export function computeBRollCameraTransform(
  canvasW: number,
  canvasH: number,
  rect: FittedImageRect,
  items: BRollItem[],
  config: BRollProjectConfig,
  currentTime: number,
  options?: { isRecording?: boolean }
): BRollCameraTransform {
  const targetNorm = resolveCloudZoomTarget(items, config);

  if (config.cloudZoom) {
    const diveDur = Math.max(1.2, Math.min(config.duration, config.cloudDuration ?? 3.2));
    const rawP = Math.max(0, Math.min(1, currentTime / diveDur));
    // Smooth cinematic aerial glide: graceful acceleration through clouds -> silky landing on target
    const diveEase = 0.58 * easeInOutCubic(rawP) + 0.42 * easeOutQuart(rawP);

    const targetZoom = Math.max(1.15, Math.min(2.9, config.cloudZoomLevel ?? 1.85));
    // After the dive lands, keep a very subtle breathing push-in so the frame never feels frozen
    const postDur = Math.max(0.1, config.duration - diveDur);
    const postP = currentTime > diveDur ? Math.min(1, (currentTime - diveDur) / postDur) : 0;
    const postDrift = config.kenBurns ? 0.055 * (0.5 - 0.5 * Math.cos(postP * Math.PI)) : 0.025 * postP;

    const scale = 1 + (targetZoom - 1) * diveEase + postDrift;

    const imgCx = rect.x + rect.w * 0.5;
    const imgCy = rect.y + rect.h * 0.5;
    const fx = rect.x + targetNorm.x * rect.w;
    const fy = rect.y + targetNorm.y * rect.h;

    // Clamp pan strictly so zoomed image always fills the image rect with zero letterbox gaps
    const maxShiftX = Math.max(0, (rect.w * (scale - 1)) * 0.5);
    const maxShiftY = Math.max(0, (rect.h * (scale - 1)) * 0.5);
    const desiredShiftX = (imgCx - fx) * scale;
    const desiredShiftY = (imgCy - fy) * scale;
    const shiftX = Math.max(-maxShiftX, Math.min(maxShiftX, desiredShiftX));
    const shiftY = Math.max(-maxShiftY, Math.min(maxShiftY, desiredShiftY));

    return {
      scale,
      pivotX: imgCx,
      pivotY: imgCy,
      destX: imgCx + shiftX,
      destY: imgCy + shiftY,
      cloudProgress: rawP,
      targetNorm,
    };
  }

  // Standard subtle Ken Burns push-in
  const shouldZoom = config.kenBurns && (options?.isRecording || currentTime > 0);
  const progressGlobal = config.duration > 0 ? Math.min(1, currentTime / config.duration) : 0;
  const camZoom = shouldZoom ? 1 + 0.065 * (0.5 - 0.5 * Math.cos(progressGlobal * Math.PI)) : 1;

  return {
    scale: camZoom,
    pivotX: canvasW * 0.5,
    pivotY: canvasH * 0.5,
    destX: canvasW * 0.5,
    destY: canvasH * 0.5,
    cloudProgress: 1,
    targetNorm,
  };
}

// ============================================================================
// Realistic Volumetric Parting Cloud Renderer (Offscreen-Cached 60 FPS Sprites)
// ============================================================================

interface CloudPalette {
  highlight: [number, number, number];
  mid: [number, number, number];
  shadow: [number, number, number];
  veilRgb: string;
}

const CLOUD_PALETTES: Record<BRollCloudStyle, CloudPalette> = {
  'soft-white': {
    highlight: [255, 255, 255],
    mid: [243, 248, 255],
    shadow: [186, 202, 224],
    veilRgb: '236, 244, 255',
  },
  'golden-mist': {
    highlight: [255, 250, 238],
    mid: [255, 233, 208],
    shadow: [204, 165, 152],
    veilRgb: '255, 238, 218',
  },
  dramatic: {
    highlight: [242, 248, 255],
    mid: [202, 216, 234],
    shadow: [122, 142, 170],
    veilRgb: '206, 220, 238',
  },
};

const cloudSpriteCache = new Map<string, HTMLCanvasElement>();

function drawSoftCloudPuff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgb: [number, number, number],
  alpha: number
) {
  if (rx <= 1 || ry <= 1 || alpha <= 0.002) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  const [r, g, b] = rgb;
  grad.addColorStop(0, `rgba(${r},${g},${b},${alpha.toFixed(4)})`);
  grad.addColorStop(0.28, `rgba(${r},${g},${b},${(alpha * 0.78).toFixed(4)})`);
  grad.addColorStop(0.55, `rgba(${r},${g},${b},${(alpha * 0.36).toFixed(4)})`);
  grad.addColorStop(0.8, `rgba(${r},${g},${b},${(alpha * 0.1).toFixed(4)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getCloudSpriteCanvas(style: BRollCloudStyle, variant: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${style}-${variant}`;
  const cached = cloudSpriteCache.get(key);
  if (cached) return cached;

  const w = 560;
  const h = 340;
  const raw = document.createElement('canvas');
  raw.width = w;
  raw.height = h;
  const rctx = raw.getContext('2d');
  if (!rctx) return null;

  const pal = CLOUD_PALETTES[style] ?? CLOUD_PALETTES['soft-white'];
  const rand = mulberry32(91031 + variant * 7919);

  // Build 4-6 organic cumulus ridge centers across an asymmetric elongated horizontal cloud
  const ridgeCount = 4 + (variant % 3);
  const ridges: { cx: number; cy: number; rx: number; ry: number }[] = [];
  for (let i = 0; i < ridgeCount; i++) {
    const t = ridgeCount === 1 ? 0.5 : i / (ridgeCount - 1);
    const arc = Math.sin(t * Math.PI); // taller in the middle, wispy & low at ends
    const cx = w * (0.22 + t * 0.56 + (rand() - 0.5) * 0.08);
    const cy = h * (0.56 - arc * 0.14 + (rand() - 0.5) * 0.09);
    const rx = w * (0.12 + arc * 0.11 + rand() * 0.05);
    const ry = h * (0.14 + arc * 0.12 + rand() * 0.04);
    ridges.push({ cx, cy, rx, ry });
  }

  // Pass 1: Broad gossamer vapor halo so cloud edges dissolve seamlessly into air
  for (const rg of ridges) {
    drawSoftCloudPuff(
      rctx,
      rg.cx + (rand() - 0.5) * 26,
      rg.cy + 6,
      rg.rx * 1.48,
      rg.ry * 1.25,
      pal.mid,
      0.11
    );
  }
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = w * (0.5 + side * (0.18 + rand() * 0.24));
    const ty = h * (0.5 + (rand() - 0.5) * 0.24);
    drawSoftCloudPuff(
      rctx,
      tx,
      ty,
      58 + rand() * 64,
      26 + rand() * 28,
      pal.mid,
      0.08 + rand() * 0.06
    );
  }

  // Pass 2: Cool atmospheric underside shadow puffs (gives genuine 3D cloud volume)
  for (const rg of ridges) {
    for (let k = 0; k < 4; k++) {
      const ox = (rand() - 0.5) * rg.rx * 0.95;
      const oy = rg.ry * (0.18 + rand() * 0.36);
      drawSoftCloudPuff(
        rctx,
        rg.cx + ox,
        rg.cy + oy,
        rg.rx * (0.55 + rand() * 0.45),
        rg.ry * (0.48 + rand() * 0.34),
        pal.shadow,
        0.13 + rand() * 0.09
      );
    }
  }

  // Pass 3: Billowing cumulus body lobes (layered multi-scale soft puffs)
  for (const rg of ridges) {
    for (let k = 0; k < 6; k++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.7) * 0.65;
      const px = rg.cx + Math.cos(ang) * rg.rx * dist;
      const py = rg.cy + Math.sin(ang) * rg.ry * dist * 0.85;
      const pr = (0.44 + rand() * 0.48) * rg.rx;
      const pyScale = 0.68 + rand() * 0.28;
      drawSoftCloudPuff(rctx, px, py, pr, pr * pyScale, pal.mid, 0.2 + rand() * 0.14);
    }
  }

  // Pass 4: Sunlit upper silver-lining highlights (top-left warm illumination)
  for (const rg of ridges) {
    for (let k = 0; k < 5; k++) {
      const ox = (rand() - 0.58) * rg.rx * 0.85;
      const oy = -rg.ry * (0.12 + rand() * 0.42);
      const pr = rg.rx * (0.38 + rand() * 0.42);
      drawSoftCloudPuff(
        rctx,
        rg.cx + ox,
        rg.cy + oy,
        pr,
        pr * (0.64 + rand() * 0.24),
        pal.highlight,
        0.24 + rand() * 0.18
      );
    }
  }

  // Composite onto final feathered sprite canvas so edges are genuinely atmospheric & vaporous
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d');
  if (!octx) {
    cloudSpriteCache.set(key, raw);
    return raw;
  }

  octx.save();
  try {
    octx.filter = 'blur(6px)';
  } catch {
    // Fallback gracefully on environments without Canvas2D filter
  }
  octx.globalAlpha = 0.86;
  octx.drawImage(raw, 0, 0);
  octx.restore();

  // Layer a slightly crisper sunlit core on top so billowing cloud texture stays believable
  octx.save();
  try {
    octx.filter = 'blur(1.8px)';
  } catch {
    // Ignore if unsupported
  }
  octx.globalAlpha = 0.48;
  octx.drawImage(raw, 0, 0);
  octx.restore();

  cloudSpriteCache.set(key, out);
  return out;
}

interface CloudBankSpec {
  variant: number;
  /** Starting anchor in normalized canvas coordinates (0..1) */
  baseX: number;
  baseY: number;
  /** Width relative to canvas width */
  sizeW: number;
  /** Horizontal parting direction & speed (-1 = parts left, +1 = parts right) */
  partDirX: number;
  /** Vertical parting drift */
  partDirY: number;
  /** Perspective fly-through expansion factor */
  flyScale: number;
  /** Peak opacity before user density scaling */
  baseAlpha: number;
  /** 0 = mid-altitude wisp, 1 = foreground hero parting bank */
  layer: 0 | 1;
  /** Slight organic tilt in radians */
  rot: number;
  /** Mirror horizontally for richer natural variety */
  flipX?: boolean;
  /** Progress at which this cloud finishes clearing out (0.68 .. 0.98) */
  clearAt: number;
}

const AERIAL_CLOUD_BANKS: CloudBankSpec[] = [
  // Layer 0: Mid-altitude light gossamer wisps gently veiling the map/image before parting
  {
    variant: 0,
    baseX: 0.34,
    baseY: 0.44,
    sizeW: 0.86,
    partDirX: -0.58,
    partDirY: -0.06,
    flyScale: 0.65,
    baseAlpha: 0.46,
    layer: 0,
    rot: -0.05,
    clearAt: 0.72,
  },
  {
    variant: 1,
    baseX: 0.66,
    baseY: 0.56,
    sizeW: 0.88,
    partDirX: 0.58,
    partDirY: 0.08,
    flyScale: 0.68,
    baseAlpha: 0.46,
    layer: 0,
    rot: 0.06,
    flipX: true,
    clearAt: 0.74,
  },
  {
    variant: 2,
    baseX: 0.5,
    baseY: 0.28,
    sizeW: 0.92,
    partDirX: -0.22,
    partDirY: -0.44,
    flyScale: 0.58,
    baseAlpha: 0.4,
    layer: 0,
    rot: 0.02,
    clearAt: 0.68,
  },
  {
    variant: 3,
    baseX: 0.52,
    baseY: 0.74,
    sizeW: 0.92,
    partDirX: 0.24,
    partDirY: 0.44,
    flyScale: 0.58,
    baseAlpha: 0.38,
    layer: 0,
    rot: -0.03,
    flipX: true,
    clearAt: 0.7,
  },

  // Layer 1: Hero foreground left & right parting cloud banks (fly right past the lens!)
  {
    variant: 4,
    baseX: 0.26,
    baseY: 0.24,
    sizeW: 0.98,
    partDirX: -0.78,
    partDirY: -0.22,
    flyScale: 0.92,
    baseAlpha: 0.76,
    layer: 1,
    rot: -0.08,
    clearAt: 0.88,
  },
  {
    variant: 5,
    baseX: 0.22,
    baseY: 0.64,
    sizeW: 1.04,
    partDirX: -0.84,
    partDirY: 0.16,
    flyScale: 0.98,
    baseAlpha: 0.78,
    layer: 1,
    rot: 0.05,
    flipX: true,
    clearAt: 0.92,
  },
  {
    variant: 1,
    baseX: 0.36,
    baseY: 0.48,
    sizeW: 0.84,
    partDirX: -0.76,
    partDirY: -0.04,
    flyScale: 1.05,
    baseAlpha: 0.64,
    layer: 1,
    rot: -0.04,
    clearAt: 0.82,
  },
  {
    variant: 3,
    baseX: 0.74,
    baseY: 0.26,
    sizeW: 0.98,
    partDirX: 0.78,
    partDirY: -0.2,
    flyScale: 0.92,
    baseAlpha: 0.76,
    layer: 1,
    rot: 0.07,
    flipX: true,
    clearAt: 0.88,
  },
  {
    variant: 0,
    baseX: 0.78,
    baseY: 0.66,
    sizeW: 1.04,
    partDirX: 0.84,
    partDirY: 0.18,
    flyScale: 0.98,
    baseAlpha: 0.78,
    layer: 1,
    rot: -0.06,
    clearAt: 0.92,
  },
  {
    variant: 2,
    baseX: 0.64,
    baseY: 0.5,
    sizeW: 0.84,
    partDirX: 0.76,
    partDirY: 0.04,
    flyScale: 1.05,
    baseAlpha: 0.64,
    layer: 1,
    rot: 0.04,
    flipX: true,
    clearAt: 0.82,
  },
];

function drawAerialPartingClouds(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  cam: BRollCameraTransform,
  config: BRollProjectConfig
) {
  const p = cam.cloudProgress;
  if (p >= 0.995) return;

  const style: BRollCloudStyle = config.cloudStyle ?? 'soft-white';
  const density = Math.max(0.25, Math.min(1, config.cloudDensity ?? 0.72));
  const pal = CLOUD_PALETTES[style] ?? CLOUD_PALETTES['soft-white'];

  // Layer A: Subtle high-altitude atmospheric aerial haze that clears as camera descends
  const veilFade = Math.pow(Math.max(0, 1 - p / 0.72), 1.55);
  if (veilFade > 0.004) {
    const focusX = canvasW * (0.3 + cam.targetNorm.x * 0.4);
    const focusY = canvasH * (0.3 + cam.targetNorm.y * 0.4);
    const maxR = Math.hypot(canvasW, canvasH) * 0.75;
    const hazeGrad = ctx.createRadialGradient(focusX, focusY, maxR * 0.05, focusX, focusY, maxR);
    hazeGrad.addColorStop(0, `rgba(${pal.veilRgb}, ${(0.07 * density * veilFade).toFixed(4)})`);
    hazeGrad.addColorStop(0.55, `rgba(${pal.veilRgb}, ${(0.18 * density * veilFade).toFixed(4)})`);
    hazeGrad.addColorStop(1, `rgba(${pal.veilRgb}, ${(0.34 * density * veilFade).toFixed(4)})`);
    ctx.save();
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
  }

  // Layer B & C: Mid-altitude wisps + Hero foreground parting cloud banks
  const aspectAdjust = Math.max(0.85, Math.min(1.45, canvasH / Math.max(1, canvasW)));
  const spriteRatio = 340 / 560;

  // Gently bias the parting corridor toward the selected/highlighted target area
  const corridorShiftX = (cam.targetNorm.x - 0.5) * 0.16;
  const corridorShiftY = (cam.targetNorm.y - 0.5) * 0.12;

  for (const spec of AERIAL_CLOUD_BANKS) {
    const localP = Math.max(0, Math.min(1, p / spec.clearAt));
    if (localP >= 0.998) continue;

    const sprite = getCloudSpriteCanvas(style, spec.variant);
    if (!sprite) continue;

    // Smooth parting motion: gently accelerates outward as camera dives between the clouds
    const partEase = 0.55 * easeInOutCubic(localP) + 0.45 * easeOutCubic(localP);
    const scaleMult = 1 + spec.flyScale * Math.pow(partEase, 1.12);

    // Alpha stays soft & atmospheric near start, then feathers away smoothly to zero
    const fadeCurve = Math.pow(1 - localP, spec.layer === 1 ? 1.55 : 1.75);
    const alpha = Math.min(0.95, spec.baseAlpha * density * fadeCurve);
    if (alpha <= 0.004) continue;

    const cx =
      canvasW * (spec.baseX + corridorShiftX + spec.partDirX * partEase);
    const cy =
      canvasH * (spec.baseY + corridorShiftY + spec.partDirY * partEase);

    const drawW = canvasW * spec.sizeW * scaleMult * Math.sqrt(aspectAdjust);
    const drawH = drawW * spriteRatio;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    if (spec.rot !== 0) {
      ctx.rotate(spec.rot * (1 + partEase * 0.6));
    }
    if (spec.flipX) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    ctx.restore();
  }
}

export function renderBRollFrame(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  img: HTMLImageElement,
  items: BRollItem[],
  config: BRollProjectConfig,
  currentTime: number,
  options?: {
    draft?: DraftOverlay | null;
    selectedId?: string | null;
    isRecording?: boolean;
    regionImages?: Map<string, HTMLImageElement>;
  }
) {
  // Crisp high-quality scaling for photos & vector artwork
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Clean cinematic backdrop when letterboxing non-matching aspect ratios
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const rect = computeImageRect(canvasW, canvasH, imgW, imgH, config.aspect);

  const cam = computeBRollCameraTransform(
    canvasW,
    canvasH,
    rect,
    items,
    config,
    currentTime,
    options
  );

  ctx.save();
  if (cam.scale !== 1 || cam.destX !== cam.pivotX || cam.destY !== cam.pivotY) {
    ctx.translate(cam.destX, cam.destY);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.pivotX, -cam.pivotY);
  }

  // Draw base image
  ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);

  const refScale = Math.min(rect.w, rect.h) / 1080;

  // Render all active timeline items
  for (const item of items) {
    if (!item.visible) continue;
    if (currentTime < item.startTime) continue;
    if (currentTime > item.endTime) continue;

    const animP =
      item.animDuration > 0.01
        ? Math.min(1, (currentTime - item.startTime) / item.animDuration)
        : 1;

    // Gentle fade-out if item ends before the full clip duration
    let exitAlpha = 1;
    if (item.endTime < config.duration - 0.05) {
      const rem = item.endTime - currentTime;
      if (rem < 0.25) {
        exitAlpha = Math.max(0, rem / 0.25);
      }
    }

    const mappedPts = item.points.map((pt) => ({
      x: rect.x + pt.x * rect.w,
      y: rect.y + pt.y * rect.h,
    }));

    if (item.type === 'region' && mappedPts.length >= 3) {
      const strokeP = easeOutCubic(Math.min(1, animP / 0.68));
      const fillP = easeOutCubic(Math.max(0, (animP - 0.22) / 0.78));
      const regionImg = options?.regionImages?.get(item.id);
      const hasColorTint = !item.noColorFill && item.opacity > 0.005;

      // Clipped Image Fill (e.g. country flag / photo) + optional translucent Color Tint inside exact drawn region
      if (fillP > 0.01) {
        if (regionImg) {
          let minX = Infinity;
          let maxX = -Infinity;
          let minY = Infinity;
          let maxY = -Infinity;
          for (const p of mappedPts) {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
          }

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(mappedPts[0].x, mappedPts[0].y);
          for (let i = 1; i < mappedPts.length; i++) {
            ctx.lineTo(mappedPts[i].x, mappedPts[i].y);
          }
          ctx.closePath();
          ctx.clip();

          drawClippedFillImage(
            ctx,
            regionImg,
            minX,
            minY,
            maxX - minX,
            maxY - minY,
            item,
            (item.fillImageOpacity ?? 1) * fillP * exitAlpha
          );
          ctx.restore();
        }

        if (hasColorTint) {
          ctx.save();
          ctx.globalCompositeOperation = item.blendMode;
          ctx.globalAlpha = item.opacity * fillP * exitAlpha;
          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.moveTo(mappedPts[0].x, mappedPts[0].y);
          for (let i = 1; i < mappedPts.length; i++) {
            ctx.lineTo(mappedPts[i].x, mappedPts[i].y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Animated perimeter outline tracing around the region
      if (item.showOutline && strokeP > 0.01) {
        ctx.save();
        const outlineAlpha = hasColorTint
          ? Math.min(0.95, item.opacity + 0.45)
          : 0.9;
        ctx.globalAlpha = outlineAlpha * exitAlpha;
        ctx.strokeStyle = item.color;
        ctx.lineWidth = Math.max(2, item.strokeWidth * refScale);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        tracePolyline(ctx, mappedPts, strokeP, true);
        ctx.stroke();
        ctx.restore();
      }
    } else if (item.type === 'blotch' && mappedPts.length >= 1) {
      const baseR = item.radius * Math.min(rect.w, rect.h);
      const regionImg = options?.regionImages?.get(item.id);
      const hasColorTint = !item.noColorFill && item.opacity > 0.005;

      if (regionImg) {
        const spread = 0.16 + 0.84 * easeOutCubic(animP);
        const r = baseR * spread;
        if (r >= 1) {
          const rand = mulberry32(item.seed);
          const rot = rand() * Math.PI * 2;
          const aspect = 0.78 + rand() * 0.36;
          const clipPts = makeOrganicPolygon(
            mappedPts[0].x,
            mappedPts[0].y,
            r * 1.08,
            r * aspect,
            rot,
            24,
            0.32,
            rand
          );
          let minX = Infinity;
          let maxX = -Infinity;
          let minY = Infinity;
          let maxY = -Infinity;
          for (const p of clipPts) {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
          }
          ctx.save();
          traceSmoothClosedLoop(ctx, clipPts);
          ctx.clip();
          drawClippedFillImage(
            ctx,
            regionImg,
            minX,
            minY,
            maxX - minX,
            maxY - minY,
            item,
            (item.fillImageOpacity ?? 1) * Math.min(1, animP * 1.35) * exitAlpha
          );
          ctx.restore();
        }
      }

      if (hasColorTint || !regionImg) {
        drawOrganicBlotch(
          ctx,
          mappedPts[0].x,
          mappedPts[0].y,
          baseR,
          item.seed,
          item.blotchVariant,
          item.color,
          (hasColorTint ? item.opacity : 0) * exitAlpha,
          animP,
          item.blendMode
        );
      }
    } else if (item.type === 'brush' && mappedPts.length >= 2) {
      const strokeP = easeOutCubic(animP);
      ctx.save();
      ctx.globalCompositeOperation = item.blendMode;
      ctx.globalAlpha = item.opacity * exitAlpha;
      ctx.strokeStyle = item.color;
      ctx.lineWidth = Math.max(6, item.strokeWidth * 3.4 * refScale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      tracePolyline(ctx, mappedPts, strokeP, false);
      ctx.stroke();
      ctx.restore();
    } else if (item.type === 'text' && mappedPts.length >= 1) {
      const anchor = mappedPts[0];
      const rawText = (item.text ?? '').trim();
      if (rawText) {
        const anim = item.textAnim ?? 'typewriter';
        const fontPx = Math.max(14, Math.round((item.fontSize ?? 32) * refScale));
        let displayText = rawText;
        let dy = 0;
        let scale = 1;
        let alpha = exitAlpha;

        if (anim === 'typewriter') {
          const count = Math.max(1, Math.ceil(rawText.length * easeOutCubic(animP)));
          displayText = rawText.slice(0, count);
        } else if (anim === 'slide-up') {
          const ep = easeOutCubic(animP);
          dy = (1 - ep) * 26 * refScale;
          alpha *= ep;
        } else if (anim === 'pop') {
          scale = Math.max(0.1, easeOutBack(animP));
          alpha *= Math.min(1, animP * 2);
        } else {
          alpha *= easeOutCubic(animP);
        }

        ctx.save();
        ctx.translate(anchor.x, anchor.y + dy);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;
        ctx.font = `700 ${fontPx}px Inter, system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const metrics = ctx.measureText(rawText);
        const padX = fontPx * 0.55;
        const padY = fontPx * 0.34;
        const boxW = metrics.width + padX * 2;
        const boxH = fontPx + padY * 2;

        if (item.textBgBox !== false) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
          ctx.shadowBlur = 12 * refScale;
          ctx.shadowOffsetY = 3 * refScale;
          ctx.beginPath();
          ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, Math.max(6, fontPx * 0.24));
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.strokeStyle = `${item.color}66`;
          ctx.lineWidth = Math.max(1.5, 2 * refScale);
          ctx.stroke();
        } else {
          ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
          ctx.shadowBlur = 8 * refScale;
        }

        ctx.fillStyle = item.color;
        ctx.fillText(displayText, 0, 0);
        ctx.restore();
      }
    }

    // Subtle selection indicator (only in interactive editor, NEVER in exported video!)
    if (!options?.isRecording && options?.selectedId === item.id) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.75;
      if (item.type === 'blotch' && mappedPts[0]) {
        const r = item.radius * Math.min(rect.w, rect.h) * 1.15;
        ctx.beginPath();
        ctx.arc(mappedPts[0].x, mappedPts[0].y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (item.type === 'text' && mappedPts[0]) {
        const fontPx = Math.max(14, Math.round((item.fontSize ?? 32) * refScale));
        ctx.font = `700 ${fontPx}px Inter, system-ui, -apple-system, sans-serif`;
        const tw = ctx.measureText((item.text ?? 'TEXT').trim() || 'TEXT').width;
        const bw = tw + fontPx * 1.3;
        const bh = fontPx * 1.9;
        ctx.strokeRect(mappedPts[0].x - bw / 2, mappedPts[0].y - bh / 2, bw, bh);
      } else if (mappedPts.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(mappedPts[0].x, mappedPts[0].y);
        for (let i = 1; i < mappedPts.length; i++) ctx.lineTo(mappedPts[i].x, mappedPts[i].y);
        if (item.type === 'region') ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Render live drawing stroke preview while pointer is dragging
  const draft = options?.draft;
  if (!options?.isRecording && draft && draft.points.length >= 2) {
    const mapped = draft.points.map((pt) => ({
      x: rect.x + pt.x * rect.w,
      y: rect.y + pt.y * rect.h,
    }));

    ctx.save();
    if (draft.type === 'region') {
      ctx.beginPath();
      ctx.moveTo(mapped[0].x, mapped[0].y);
      for (let i = 1; i < mapped.length; i++) ctx.lineTo(mapped[i].x, mapped[i].y);
      ctx.closePath();

      if (!draft.noColorFill && draft.opacity > 0.005) {
        ctx.fillStyle = draft.color;
        ctx.globalAlpha = draft.opacity * 0.5;
        ctx.fill();
      }

      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = draft.color;
      ctx.lineWidth = Math.max(2.5, draft.strokeWidth * refScale);
      ctx.setLineDash([6, 4]);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    } else {
      ctx.globalAlpha = draft.opacity;
      ctx.strokeStyle = draft.color;
      ctx.lineWidth = Math.max(6, draft.strokeWidth * 3.4 * refScale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(mapped[0].x, mapped[0].y);
      for (let i = 1; i < mapped.length; i++) ctx.lineTo(mapped[i].x, mapped[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();

  // Render realistic parting foreground clouds in lens/screen space when Aerial Cloud Zoom is enabled.
  // Suppressed while actively tracing a freehand draft so drawing regions stays crystal clear.
  if (config.cloudZoom && !options?.draft) {
    drawAerialPartingClouds(ctx, canvasW, canvasH, cam, config);
  }
}

export interface RecordedVideoResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

function pickSupportedVideoMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.640032', ext: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1.64002A', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

/**
 * Records the complete timeline animation from 0.0s to config.duration into a silky-smooth
 * Full-HD downloadable B-Roll video clip using deterministic frame-by-frame encoding.
 */
export async function recordTimelineVideo(
  img: HTMLImageElement,
  items: BRollItem[],
  config: BRollProjectConfig,
  onProgress: (pct: number, currentSec: number) => void,
  regionImages?: Map<string, HTMLImageElement>
): Promise<RecordedVideoResult> {
  const { width, height } = getExportDimensions(img, config.aspect);
  const durationSec = Math.max(1, config.duration);
  const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');

  const result = await exportSmoothCanvasVideo({
    width,
    height,
    duration: durationSec,
    fps: durationSec <= 25 ? Math.max(60, config.fps || 60) : Math.min(60, config.fps || 30),
    transparent: false,
    filenameBase: `broll-highlight-1080p-${stamp}`,
    renderFrame: (ctx, tSec) => {
      renderBRollFrame(ctx, width, height, img, items, config, tSec, {
        isRecording: true,
        regionImages,
      });
    },
    onProgress: (pct) => {
      onProgress(pct, Number(((pct / 100) * durationSec).toFixed(2)));
    },
  });

  onProgress(100, durationSec);

  return {
    blob: result.blob,
    filename: result.filename,
    mimeType: result.mimeType,
  };
}
