import {
  ALL_BLOTCH_VARIANTS,
  BlotchVariant,
  BRollAspect,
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

  // Subtle Ken Burns push-in camera motion during playback or video export
  const shouldZoom = config.kenBurns && (options?.isRecording || currentTime > 0);
  const progressGlobal = config.duration > 0 ? Math.min(1, currentTime / config.duration) : 0;
  const camZoom = shouldZoom ? 1 + 0.065 * (0.5 - 0.5 * Math.cos(progressGlobal * Math.PI)) : 1;

  ctx.save();
  if (camZoom !== 1) {
    ctx.translate(canvasW * 0.5, canvasH * 0.5);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-canvasW * 0.5, -canvasH * 0.5);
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
