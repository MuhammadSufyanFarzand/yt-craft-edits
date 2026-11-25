import {
  CustomCutLine,
  CutPoint,
  ObjectSelectionSpec,
  SLICE_GRADIENTS,
  SliceAspect,
  SliceEasing,
  SliceRiseConfig,
} from '../types/slicerise';

export const CUT_SAMPLES = 40;

export function getSliceCanvasSize(aspect: SliceAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1920, height: 1080 };
}

/** Deterministic PRNG so particles stay rock-solid during timeline scrubbing */
function hashRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function applyEasing(t: number, easing: SliceEasing): number {
  const c = clamp(t, 0, 1);
  if (easing === 'hydraulic') {
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  }
  if (easing === 'snappy') {
    return 1 - Math.pow(1 - c, 5);
  }
  if (easing === 'elastic') {
    if (c === 0 || c === 1) return c;
    const p = 0.42;
    return Math.pow(2, -9 * c) * Math.sin(((c - p / 4) * (2 * Math.PI)) / p) + 1;
  }
  // overshoot (classic punchy pop-up building reveal)
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/** Evaluate normalized Y(x) along a CustomCutLine using piecewise-linear interpolation */
export function evalCutAtX(cut: CustomCutLine, x: number): number {
  const pts = cut.points;
  if (!pts || pts.length === 0) return 0.5;
  if (pts.length === 1) return clamp(pts[0].y, 0.02, 0.98);
  const cx = clamp(x, 0, 1);
  if (cx <= pts[0].x) return clamp(pts[0].y, 0.02, 0.98);
  const last = pts[pts.length - 1];
  if (cx >= last.x) return clamp(last.y, 0.02, 0.98);

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (cx >= a.x && cx <= b.x) {
      const span = b.x - a.x;
      const t = span > 1e-5 ? (cx - a.x) / span : 0;
      return clamp(a.y + (b.y - a.y) * t, 0.02, 0.98);
    }
  }
  return clamp(last.y, 0.02, 0.98);
}

export function getCutMidY(cut: CustomCutLine): number {
  return evalCutAtX(cut, 0.5);
}

export function getCutAngleDeg(cut: CustomCutLine): number {
  const yL = evalCutAtX(cut, 0);
  const yR = evalCutAtX(cut, 1);
  // Rise over normalized run (1.0) -> approximate angle in degrees
  return Math.round((Math.atan2(yR - yL, 1) * 180) / Math.PI);
}

/** Shift an entire cut vertically so its center sits at targetMidY */
export function shiftCutMidY(cut: CustomCutLine, targetMidY: number): CustomCutLine {
  const currentMid = getCutMidY(cut);
  const dy = targetMidY - currentMid;
  return {
    ...cut,
    points: cut.points.map((p) => ({
      x: p.x,
      y: clamp(Number((p.y + dy).toFixed(4)), 0.03, 0.97),
    })),
  };
}

/** Tilt an entire cut to a desired angle in degrees around x = 0.5 while preserving any curve deviation */
export function tiltCutToAngle(cut: CustomCutLine, angleDeg: number): CustomCutLine {
  const yL = evalCutAtX(cut, 0);
  const yR = evalCutAtX(cut, 1);
  const oldSlope = yR - yL;
  const newSlope = Math.tan((clamp(angleDeg, -45, 45) * Math.PI) / 180);
  const dSlope = newSlope - oldSlope;
  return {
    ...cut,
    points: cut.points.map((p) => ({
      x: p.x,
      y: clamp(Number((p.y + (p.x - 0.5) * dSlope).toFixed(4)), 0.03, 0.97),
    })),
  };
}

/** Build a straight or diagonal/slanted cut extended cleanly across x=0..1 */
export function createLineCutFromPoints(
  p1: CutPoint,
  p2: CutPoint,
  id: string
): CustomCutLine {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.abs(dx) < 0.035) {
    // Quick click or tiny drag -> horizontal cut at midpoint Y
    const y = clamp((p1.y + p2.y) / 2, 0.04, 0.96);
    return {
      id,
      points: [
        { x: 0, y },
        { x: 1, y },
      ],
    };
  }
  const slope = clamp(dy / dx, -1.15, 1.15);
  const y0 = clamp(p1.y + (0 - p1.x) * slope, 0.03, 0.97);
  const y1 = clamp(p1.y + (1 - p1.x) * slope, 0.03, 0.97);
  return {
    id,
    points: [
      { x: 0, y: Number(y0.toFixed(4)) },
      { x: 1, y: Number(y1.toFixed(4)) },
    ],
  };
}

/** Build a smooth, monotonic freehand/curved cut across x=0..1 from raw dragged points */
export function createFreehandCutFromPoints(rawPts: CutPoint[], id: string): CustomCutLine {
  if (rawPts.length < 2) {
    const y = clamp(rawPts[0]?.y ?? 0.5, 0.04, 0.96);
    return {
      id,
      points: [
        { x: 0, y },
        { x: 1, y },
      ],
    };
  }

  // Ensure stroke runs left-to-right
  const pts =
    rawPts[0].x <= rawPts[rawPts.length - 1].x ? [...rawPts] : [...rawPts].reverse();

  // Enforce monotonic X by filtering small backward jitters
  const mono: CutPoint[] = [];
  let maxX = -1;
  for (const p of pts) {
    const cx = clamp(p.x, 0, 1);
    const cy = clamp(p.y, 0.03, 0.97);
    if (mono.length === 0 || cx > maxX + 0.015) {
      mono.push({ x: cx, y: cy });
      maxX = cx;
    }
  }

  if (mono.length < 2) {
    const avgY = clamp(
      rawPts.reduce((s, p) => s + p.y, 0) / rawPts.length,
      0.04,
      0.96
    );
    return {
      id,
      points: [
        { x: 0, y: avgY },
        { x: 1, y: avgY },
      ],
    };
  }

  // Extend cleanly to x=0 on the left and x=1 on the right following entry/exit tangents
  const first = mono[0];
  const second = mono[1];
  const leftSlope = clamp((second.y - first.y) / Math.max(0.05, second.x - first.x), -0.9, 0.9);
  if (first.x > 0.005) {
    mono.unshift({ x: 0, y: clamp(first.y - first.x * leftSlope, 0.03, 0.97) });
  } else {
    mono[0].x = 0;
  }

  const last = mono[mono.length - 1];
  const prev = mono[mono.length - 2];
  const rightSlope = clamp((last.y - prev.y) / Math.max(0.05, last.x - prev.x), -0.9, 0.9);
  if (last.x < 0.995) {
    mono.push({ x: 1, y: clamp(last.y + (1 - last.x) * rightSlope, 0.03, 0.97) });
  } else {
    mono[mono.length - 1].x = 1;
  }

  // Resample to 16 smooth vertices across x = 0..1 with light 3-tap smoothing
  const tempCut: CustomCutLine = { id, points: mono };
  const N = 16;
  const rawSampled: number[] = [];
  for (let i = 0; i <= N; i++) {
    rawSampled.push(evalCutAtX(tempCut, i / N));
  }
  const smoothed: CutPoint[] = [];
  for (let i = 0; i <= N; i++) {
    const y =
      i === 0 || i === N
        ? rawSampled[i]
        : rawSampled[i - 1] * 0.2 + rawSampled[i] * 0.6 + rawSampled[i + 1] * 0.2;
    smoothed.push({
      x: Number((i / N).toFixed(4)),
      y: Number(clamp(y, 0.03, 0.97).toFixed(4)),
    });
  }
  return { id, points: smoothed };
}

/** Generate CustomCutLines for Auto mode (supports straight, slanted, alternating, wave, zigzag) */
export function generateAutoCutLines(config: SliceRiseConfig): CustomCutLine[] {
  const count = Math.max(2, Math.min(40, Math.round(config.sliceCount)));
  const cuts: CustomCutLine[] = [];
  const angleRad = (clamp(config.autoCutAngle, -35, 35) * Math.PI) / 180;
  const slope = Math.tan(angleRad);
  const shape = config.autoCutShape;

  // Keep amplitude reasonable when many slices are stacked
  const bandStep = 1 / count;
  const maxAmp = Math.min(0.18, Math.max(bandStep * 0.85, Math.abs(slope) * 0.35));
  const waveAmp =
    Math.abs(config.autoCutAngle) < 2
      ? Math.min(0.045, bandStep * 0.42)
      : Math.min(0.08, Math.abs(slope) * 0.14);

  for (let i = 1; i < count; i++) {
    const baseY = i / count;
    const id = `auto-cut-${i}`;

    if (shape === 'straight' && Math.abs(config.autoCutAngle) < 0.5) {
      cuts.push({
        id,
        points: [
          { x: 0, y: baseY },
          { x: 1, y: baseY },
        ],
      });
    } else if (shape === 'slant' || (shape === 'straight' && Math.abs(config.autoCutAngle) >= 0.5)) {
      const effectiveSlope =
        shape === 'slant' && Math.abs(config.autoCutAngle) < 1 ? 0.22 : slope;
      const halfDelta = clamp(effectiveSlope * 0.5, -0.24, 0.24);
      cuts.push({
        id,
        points: [
          { x: 0, y: clamp(baseY - halfDelta, 0.02, 0.98) },
          { x: 1, y: clamp(baseY + halfDelta, 0.02, 0.98) },
        ],
      });
    } else if (shape === 'alternate') {
      const dir = i % 2 === 0 ? 1 : -1;
      const effectiveSlope =
        Math.abs(config.autoCutAngle) < 1 ? 0.18 * dir : slope * dir;
      const halfDelta = clamp(effectiveSlope * 0.45, -maxAmp, maxAmp);
      cuts.push({
        id,
        points: [
          { x: 0, y: clamp(baseY - halfDelta, 0.02, 0.98) },
          { x: 1, y: clamp(baseY + halfDelta, 0.02, 0.98) },
        ],
      });
    } else if (shape === 'wave') {
      const pts: CutPoint[] = [];
      const phase = i * 0.7;
      for (let k = 0; k <= 16; k++) {
        const x = k / 16;
        const dy = Math.sin(x * Math.PI * 2 + phase) * waveAmp;
        pts.push({ x, y: clamp(baseY + dy, 0.02, 0.98) });
      }
      cuts.push({ id, points: pts });
    } else {
      // zigzag
      const pts: CutPoint[] = [];
      const peaks = 5;
      for (let k = 0; k <= peaks; k++) {
        const x = k / peaks;
        const sign = (k + i) % 2 === 0 ? -1 : 1;
        pts.push({ x, y: clamp(baseY + sign * waveAmp * 0.85, 0.02, 0.98) });
      }
      cuts.push({ id, points: pts });
    }
  }

  return cuts;
}

export interface SlicePolygonBand {
  index: number;
  /** Sampled top boundary y(x) for x = k / CUT_SAMPLES (0..1) */
  topYs: number[];
  /** Sampled bottom boundary y(x) for x = k / CUT_SAMPLES (0..1) */
  bottomYs: number[];
  /** Mean top & bottom y for sorting, timing, and physics */
  y0: number;
  y1: number;
  minY: number;
  maxY: number;
}

/**
 * Returns non-overlapping top-to-bottom polygonal slice bands that partition [0,1]x[0,1]
 * cleanly with ZERO gaps even for angled, curved, or crossing custom cuts.
 */
export function computeSlicePolygons(config: SliceRiseConfig): SlicePolygonBand[] {
  const cuts =
    config.cutMode === 'manual' ? config.manualCuts : generateAutoCutLines(config);

  const numCuts = cuts.length;
  const numBands = numCuts + 1;

  // For each sample column k, evaluate every cut and sort ascending -> 0 <= b1 <= ... <= bK <= 1
  const boundaryRows: number[][] = Array.from({ length: numBands + 1 }, () =>
    new Array<number>(CUT_SAMPLES + 1).fill(0)
  );

  for (let k = 0; k <= CUT_SAMPLES; k++) {
    const x = k / CUT_SAMPLES;
    boundaryRows[0][k] = 0;
    boundaryRows[numBands][k] = 1;

    if (numCuts > 0) {
      const colVals: number[] = [];
      for (let c = 0; c < numCuts; c++) {
        colVals.push(evalCutAtX(cuts[c], x));
      }
      colVals.sort((a, b) => a - b);
      for (let c = 0; c < numCuts; c++) {
        boundaryRows[c + 1][k] = colVals[c];
      }
    }
  }

  const bands: SlicePolygonBand[] = [];
  for (let b = 0; b < numBands; b++) {
    const topYs = boundaryRows[b];
    const bottomYs = boundaryRows[b + 1];
    let sumTop = 0;
    let sumBot = 0;
    let minY = 1;
    let maxY = 0;
    let maxThickness = 0;

    for (let k = 0; k <= CUT_SAMPLES; k++) {
      sumTop += topYs[k];
      sumBot += bottomYs[k];
      if (topYs[k] < minY) minY = topYs[k];
      if (bottomYs[k] > maxY) maxY = bottomYs[k];
      const th = bottomYs[k] - topYs[k];
      if (th > maxThickness) maxThickness = th;
    }

    if (maxThickness > 0.002) {
      bands.push({
        index: bands.length,
        topYs,
        bottomYs,
        y0: sumTop / (CUT_SAMPLES + 1),
        y1: sumBot / (CUT_SAMPLES + 1),
        minY,
        maxY,
      });
    }
  }

  if (bands.length === 0) {
    const zeros = new Array<number>(CUT_SAMPLES + 1).fill(0);
    const ones = new Array<number>(CUT_SAMPLES + 1).fill(1);
    return [{ index: 0, topYs: zeros, bottomYs: ones, y0: 0, y1: 1, minY: 0, maxY: 1 }];
  }
  return bands;
}

export interface ObjectDrawRect {
  x: number;
  y: number;
  w: number;
  h: number;
  groundPx: number;
}

export function computeObjectRect(
  canvasW: number,
  canvasH: number,
  srcW: number,
  srcH: number,
  config: SliceRiseConfig
): ObjectDrawRect {
  // Full-frame auto-fit for imported photos in YouTube Video (16:9) or YouTube Shorts (9:16)
  if (config.fullFrameFit && !config.autoRemoveObjectBg) {
    const coverScale = Math.max(canvasW / Math.max(1, srcW), canvasH / Math.max(1, srcH));
    const w = srcW * coverScale;
    const h = srcH * coverScale;
    const x = (canvasW - w) / 2;
    const y = (canvasH - h) / 2;
    return { x, y, w, h, groundPx: canvasH };
  }

  const maxH = canvasH * 0.86 * config.objectScale;
  const maxW = canvasW * 0.84 * config.objectScale;
  const scale = Math.min(maxW / Math.max(1, srcW), maxH / Math.max(1, srcH));
  const w = srcW * scale;
  const h = srcH * scale;
  const groundPx = canvasH * config.groundY;
  const x = canvasW * config.objectX - w / 2;
  const y = groundPx - h;
  return { x, y, w, h, groundPx };
}

function getSliceOrderRank(
  bandIdx: number,
  total: number,
  order: SliceRiseConfig['order']
): number {
  if (total <= 1) return 0;
  if (order === 'top-down') return bandIdx;
  if (order === 'center-out') {
    const mid = (total - 1) / 2;
    return Math.abs(bandIdx - mid) * 2;
  }
  // bottom-up (ground floor = 0, top spire = total - 1)
  return total - 1 - bandIdx;
}

interface SliceTiming {
  startT: number;
  endT: number;
  rawProgress: number; // 0 = collapsed, 1 = assembled
  localElapsed: number; // seconds since slice started moving
  lockElapsed: number; // seconds since slice locked into place (negative if not locked yet)
}

function computeSliceTiming(
  rank: number,
  total: number,
  time: number,
  config: SliceRiseConfig
): SliceTiming {
  const totalRise = Math.max(0.25, config.riseDuration);
  const overlap = clamp(config.staggerOverlap, 0.1, 0.92);
  const sliceDur =
    total <= 1 ? totalRise : totalRise / (1 + (total - 1) * (1 - overlap));
  const stagger = total <= 1 ? 0 : (totalRise - sliceDur) / (total - 1);

  const startT = config.startDelay + rank * stagger;
  const endT = startT + sliceDur;

  let rawProgress = 0;
  if (time <= startT) rawProgress = 0;
  else if (time >= endT) rawProgress = 1;
  else rawProgress = (time - startT) / Math.max(0.01, sliceDur);

  // Optional reverse collapse at the end of clip
  if (config.reverseExit) {
    const exitDur = Math.max(0.3, Math.min(config.duration * 0.45, config.exitDuration));
    const exitStart = config.duration - exitDur;
    if (time > exitStart) {
      const revRank = Math.max(0, total - 1 - rank);
      const revSliceDur =
        total <= 1 ? exitDur : exitDur / (1 + (total - 1) * (1 - overlap));
      const revStagger = total <= 1 ? 0 : (exitDur - revSliceDur) / (total - 1);
      const rStart = exitStart + revRank * revStagger;
      const rEnd = rStart + revSliceDur;
      const revP =
        time <= rStart
          ? 0
          : time >= rEnd
          ? 1
          : (time - rStart) / Math.max(0.01, revSliceDur);
      rawProgress = Math.min(rawProgress, 1 - revP);
    }
  }

  return {
    startT,
    endT,
    rawProgress,
    localElapsed: time - startT,
    lockElapsed: time - endT,
  };
}

/** Trace a closed polygon path between topYs (left->right) and bottomYs (right->left) in object coordinates */
function traceBandPolygon(
  ctx: CanvasRenderingContext2D,
  rect: ObjectDrawRect,
  topYs: number[],
  bottomYs: number[],
  padX = 2
) {
  ctx.beginPath();
  for (let k = 0; k <= CUT_SAMPLES; k++) {
    const xFrac = k / CUT_SAMPLES;
    const px =
      k === 0
        ? rect.x - padX
        : k === CUT_SAMPLES
        ? rect.x + rect.w + padX
        : rect.x + xFrac * rect.w;
    const py = rect.y + topYs[k] * rect.h;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  for (let k = CUT_SAMPLES; k >= 0; k--) {
    const xFrac = k / CUT_SAMPLES;
    const px =
      k === 0
        ? rect.x - padX
        : k === CUT_SAMPLES
        ? rect.x + rect.w + padX
        : rect.x + xFrac * rect.w;
    const py = rect.y + bottomYs[k] * rect.h;
    ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Deterministic earthy dust & dirt cloud particles */
function drawDustClouds(
  ctx: CanvasRenderingContext2D,
  rect: ObjectDrawRect,
  bands: SlicePolygonBand[],
  timings: SliceTiming[],
  config: SliceRiseConfig,
  s: number
) {
  const { dustIntensity, dustColor } = config.effects;
  const total = bands.length;
  const baseWidth = rect.w * 0.85;

  ctx.save();
  for (let i = 0; i < total; i++) {
    const tm = timings[i];
    const age = tm.localElapsed;
    if (age < 0 || age > 1.75) continue;

    const band = bands[i];
    const puffsPerSlice = Math.max(2, Math.round((total > 18 ? 3 : 6) * dustIntensity));
    for (let p = 0; p < puffsPerSlice; p++) {
      const seed = i * 97 + p * 31 + 13;
      const r1 = hashRand(seed);
      const r2 = hashRand(seed + 1);
      const r3 = hashRand(seed + 2);
      const r4 = hashRand(seed + 3);

      const lifeDur = 0.75 + r1 * 0.85;
      const u = age / lifeDur;
      if (u < 0 || u > 1) continue;

      const side = p % 2 === 0 ? -1 : 1;
      const spreadX = (0.12 + r2 * 0.58) * baseWidth * side;
      const driftX = spreadX * (0.28 + 0.85 * Math.pow(u, 0.7));
      const liftY = -(12 + r3 * 68) * s * Math.pow(u, 0.82) * dustIntensity;
      const px = rect.x + rect.w / 2 + driftX;

      const sampleIdx = Math.round(clamp((px - rect.x) / Math.max(1, rect.w), 0, 1) * CUT_SAMPLES);
      const emitY =
        config.animStyle === 'telescope-rise'
          ? rect.groundPx - 4 * s
          : rect.y + band.bottomYs[sampleIdx] * rect.h;

      const py = emitY + liftY + (r4 - 0.5) * 14 * s;
      const radius =
        (18 + r2 * 44) * s * (0.45 + 0.95 * u) * (0.65 + 0.5 * dustIntensity);
      const alpha =
        Math.sin(Math.min(1, u) * Math.PI) * 0.42 * Math.min(1.2, dustIntensity);

      if (alpha <= 0.01) continue;
      const grad = ctx.createRadialGradient(px, py, radius * 0.1, px, py, radius);
      grad.addColorStop(0, dustColor);
      grad.addColorStop(0.55, `${dustColor}99`);
      grad.addColorStop(1, `${dustColor}00`);

      ctx.globalAlpha = Math.min(0.85, alpha);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();

      // Tiny gritty dirt specks ejected outward
      if (p < 3 && u < 0.75) {
        const speckX = rect.x + rect.w / 2 + spreadX * (0.4 + u * 1.15);
        const speckY = emitY - (35 + r3 * 95) * s * u + 125 * s * u * u;
        ctx.globalAlpha = (1 - u / 0.75) * 0.75;
        ctx.fillStyle = dustColor;
        ctx.beginPath();
        ctx.arc(speckX, speckY, (2.2 + r4 * 3.2) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** Deterministic pneumatic smoke / steam billows */
function drawSmokePlumes(
  ctx: CanvasRenderingContext2D,
  rect: ObjectDrawRect,
  bands: SlicePolygonBand[],
  timings: SliceTiming[],
  config: SliceRiseConfig,
  s: number
) {
  const { smokeIntensity } = config.effects;
  const total = bands.length;
  ctx.save();

  for (let i = 0; i < total; i++) {
    const tm = timings[i];
    const age = tm.localElapsed;
    if (age < 0 || age > 2.2) continue;

    const count = total > 18 ? 2 : 4;
    for (let p = 0; p < count; p++) {
      const seed = i * 67 + p * 19 + 401;
      const r1 = hashRand(seed);
      const r2 = hashRand(seed + 1);
      const r3 = hashRand(seed + 2);
      const life = 1.1 + r1 * 1.0;
      const u = age / life;
      if (u < 0 || u > 1) continue;

      const side = p % 2 === 0 ? -1 : 1;
      const px =
        rect.x +
        rect.w / 2 +
        side * rect.w * (0.18 + r2 * 0.42) * (0.35 + 0.9 * u);
      const py = rect.groundPx - (15 + r3 * 130) * s * Math.pow(u, 0.85);
      const rad =
        (24 + r2 * 56) * s * (0.5 + u * 1.2) * (0.7 + 0.5 * smokeIntensity);
      const alpha = Math.sin(u * Math.PI) * 0.28 * smokeIntensity;

      const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
      g.addColorStop(0, 'rgba(248,250,252,0.9)');
      g.addColorStop(0.55, 'rgba(226,232,240,0.45)');
      g.addColorStop(1, 'rgba(226,232,240,0)');

      ctx.globalAlpha = Math.min(0.65, alpha);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Deterministic construction welding sparks along angled/curved cut seams */
function drawSparks(
  ctx: CanvasRenderingContext2D,
  rect: ObjectDrawRect,
  bands: SlicePolygonBand[],
  timings: SliceTiming[],
  config: SliceRiseConfig,
  s: number
) {
  const { sparksIntensity } = config.effects;
  const total = bands.length;
  ctx.save();
  ctx.lineCap = 'round';

  for (let i = 0; i < total; i++) {
    const tm = timings[i];
    const age = tm.lockElapsed >= -0.08 ? tm.lockElapsed + 0.08 : -1;
    if (age < 0 || age > 0.75) continue;

    const band = bands[i];
    const count = Math.max(3, Math.round((total > 18 ? 4 : 8) * sparksIntensity));

    for (let p = 0; p < count; p++) {
      const seed = i * 131 + p * 43 + 77;
      const r1 = hashRand(seed);
      const r2 = hashRand(seed + 1);
      const r3 = hashRand(seed + 2);
      const life = 0.3 + r1 * 0.42;
      const u = age / life;
      if (u < 0 || u > 1) continue;

      const xFrac = 0.2 + r1 * 0.6;
      const sampleIdx = Math.round(xFrac * CUT_SAMPLES);
      const seamY = rect.y + band.bottomYs[sampleIdx] * rect.h;

      const side = p % 2 === 0 ? -1 : 1;
      const vx = side * (90 + r2 * 240) * s;
      const vy = -(60 + r3 * 160) * s;
      const gravity = 460 * s;

      const ox = rect.x + rect.w * xFrac;
      const px = ox + vx * u;
      const py = seamY + vy * u + 0.5 * gravity * u * u;
      const prevU = Math.max(0, u - 0.08);
      const lx = ox + vx * prevU;
      const ly = seamY + vy * prevU + 0.5 * gravity * prevU * prevU;

      ctx.globalAlpha = (1 - u) * 0.95;
      ctx.strokeStyle = p % 3 === 0 ? '#FEF08A' : '#FB923C';
      ctx.lineWidth = (2.2 + r2 * 2.2) * s;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Expanding ground shockwave rings */
function drawShockwaves(
  ctx: CanvasRenderingContext2D,
  rect: ObjectDrawRect,
  bands: SlicePolygonBand[],
  timings: SliceTiming[],
  config: SliceRiseConfig,
  s: number
) {
  const total = bands.length;
  const stride = Math.max(1, Math.floor(total / 5));

  ctx.save();
  for (let i = 0; i < total; i += stride) {
    const tm = timings[i];
    const age = tm.localElapsed;
    if (age < 0 || age > 0.7) continue;

    const u = age / 0.7;
    const rx = rect.w * (0.28 + 0.65 * Math.pow(u, 0.7));
    const ry = rx * 0.16;
    const alpha = (1 - u) * 0.55;

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = config.effects.dustEnabled ? config.effects.dustColor : '#FFFFFF';
    ctx.lineWidth = (5 * (1 - u) + 1.5) * s;
    ctx.beginPath();
    ctx.ellipse(rect.x + rect.w / 2, rect.groundPx + 4 * s, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

interface SliceTransform {
  band: SlicePolygonBand;
  timing: SliceTiming;
  dx: number;
  dy: number;
  alpha: number;
  scaleX: number;
  scaleY: number;
  settled: boolean;
}

function computeSliceTransform(
  band: SlicePolygonBand,
  tm: SliceTiming,
  bands: SlicePolygonBand[],
  rect: ObjectDrawRect,
  config: SliceRiseConfig
): SliceTransform {
  const total = bands.length;
  const p = tm.rawProgress;
  const eased = applyEasing(p, config.easing);
  const destYFinal = rect.y + band.minY * rect.h;
  const destH = Math.max(2, (band.maxY - band.minY) * rect.h);

  let dx = 0;
  let dy = 0;
  let alpha = 1;
  let scaleX = 1;
  let scaleY = 1;

  if (config.animStyle === 'telescope-rise') {
    const collapsedY = rect.groundPx - destH * 0.25 + rect.h * 0.14 * config.collapseDepth;
    dy = (collapsedY - destYFinal) * (1 - eased);
    if (p > 0 && p < 1) {
      const vel = Math.sin(p * Math.PI);
      scaleY = 1 + vel * 0.11;
      scaleX = 1 - vel * 0.035;
    }
    if (p <= 0.001 && config.clipAtGround) alpha = 0;
  } else if (config.animStyle === 'compress-expand') {
    const isBasePiece = band.index === total - 1;
    if (isBasePiece) {
      dy = 0;
    } else {
      const baseTopY = rect.y + bands[total - 1].y0 * rect.h;
      const targetCompressedY =
        baseTopY + (rect.groundPx - baseTopY) * 0.35 * config.collapseDepth - destH * 0.5;
      dy = (targetCompressedY - destYFinal) * (1 - eased);
    }
  } else if (config.animStyle === 'drop-stack') {
    const dropStartY = -destH - rect.h * 0.35 * config.collapseDepth;
    dy = (dropStartY - destYFinal) * (1 - eased);
    alpha = Math.min(1, p * 4);
  } else if (config.animStyle === 'side-weave') {
    const side = band.index % 2 === 0 ? -1 : 1;
    dx = side * rect.w * 0.9 * config.collapseDepth * (1 - eased);
    dy = rect.h * 0.16 * (1 - eased);
    alpha = Math.min(1, p * 3.5);
  }

  const settled =
    p >= 0.999 &&
    Math.abs(dx) < 0.05 &&
    Math.abs(dy) < 0.05 &&
    Math.abs(scaleX - 1) < 0.001 &&
    Math.abs(scaleY - 1) < 0.001 &&
    alpha >= 0.999;

  return { band, timing: tm, dx, dy, alpha, scaleX, scaleY, settled };
}

export interface CutHandleHit {
  cutIndex: number;
  part: 'left' | 'right' | 'body';
}

/** Hit-test an existing manual cut line (endpoints or curve body) in canvas pixel coordinates */
export function hitTestManualCut(
  px: number,
  py: number,
  rect: ObjectDrawRect,
  cuts: CustomCutLine[],
  s: number
): CutHandleHit | null {
  const handleR = 26 * s;
  for (let i = 0; i < cuts.length; i++) {
    const cut = cuts[i];
    const yL = rect.y + evalCutAtX(cut, 0) * rect.h;
    const yR = rect.y + evalCutAtX(cut, 1) * rect.h;
    const xL = rect.x - 18 * s;
    const xR = rect.x + rect.w + 18 * s;

    if (Math.hypot(px - xL, py - yL) <= handleR) {
      return { cutIndex: i, part: 'left' };
    }
    if (Math.hypot(px - xR, py - yR) <= handleR) {
      return { cutIndex: i, part: 'right' };
    }

    if (px >= rect.x - 24 * s && px <= rect.x + rect.w + 24 * s) {
      const xFrac = clamp((px - rect.x) / Math.max(1, rect.w), 0, 1);
      const cy = rect.y + evalCutAtX(cut, xFrac) * rect.h;
      if (Math.abs(py - cy) <= 18 * s) {
        return { cutIndex: i, part: 'body' };
      }
    }
  }
  return null;
}

export interface IsolatedSceneLayers {
  sceneW: number;
  sceneH: number;
  /** Scene with ONLY the unselected/remaining buildings (selected building erased) */
  restCanvas: HTMLCanvasElement;
  /** Tightly cropped canvas containing ONLY the selected building/object */
  selectedCanvas: HTMLCanvasElement;
  /** Exact bounding box of selectedCanvas inside scene coordinates */
  bbox: { x: number; y: number; w: number; h: number };
  selectedPixelCount: number;
}

/**
 * Separates ONE specific building/object out of a background-removed multi-object scene
 * via 1-click connected-component flood-fill, freehand lasso polygon, or box drag.
 */
export function isolateObjectFromScene(
  sceneImg: HTMLImageElement | HTMLCanvasElement,
  selection: ObjectSelectionSpec
): IsolatedSceneLayers | null {
  const srcW =
    sceneImg instanceof HTMLImageElement
      ? sceneImg.naturalWidth || sceneImg.width
      : sceneImg.width;
  const srcH =
    sceneImg instanceof HTMLImageElement
      ? sceneImg.naturalHeight || sceneImg.height
      : sceneImg.height;
  if (srcW <= 2 || srcH <= 2) return null;

  // Draw scene onto working canvas to read pixels
  const work = document.createElement('canvas');
  work.width = srcW;
  work.height = srcH;
  const wCtx = work.getContext('2d', { willReadFrequently: true });
  if (!wCtx) return null;
  wCtx.drawImage(sceneImg, 0, 0, srcW, srcH);

  const imgData = wCtx.getImageData(0, 0, srcW, srcH);
  const src = imgData.data;
  const totalPx = srcW * srcH;
  const mask = new Uint8Array(totalPx); // 1 = belongs to selected object

  if (selection.type === 'click') {
    let sx = Math.round(clamp(selection.nx, 0, 1) * (srcW - 1));
    let sy = Math.round(clamp(selection.ny, 0, 1) * (srcH - 1));

    // If clicked pixel is transparent, search outward up to 28px for nearest opaque object pixel
    if (src[(sy * srcW + sx) * 4 + 3] < 18) {
      let found = false;
      for (let rad = 2; rad <= 28 && !found; rad += 2) {
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          const cx = Math.round(clamp(sx + Math.cos(ang) * rad, 0, srcW - 1));
          const cy = Math.round(clamp(sy + Math.sin(ang) * rad, 0, srcH - 1));
          if (src[(cy * srcW + cx) * 4 + 3] >= 18) {
            sx = cx;
            sy = cy;
            found = true;
            break;
          }
        }
      }
      if (!found) return null;
    }

    // Fast 8-connected BFS flood-fill over non-transparent pixels
    const queue = new Int32Array(totalPx);
    let head = 0;
    let tail = 0;
    const startIdx = sy * srcW + sx;
    mask[startIdx] = 1;
    queue[tail++] = startIdx;

    while (head < tail) {
      const idx = queue[head++];
      const px = idx % srcW;
      const py = (idx - px) / srcW;

      for (let oy = -1; oy <= 1; oy++) {
        const ny = py + oy;
        if (ny < 0 || ny >= srcH) continue;
        const rowOff = ny * srcW;
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue;
          const nx = px + ox;
          if (nx < 0 || nx >= srcW) continue;
          const nIdx = rowOff + nx;
          if (mask[nIdx] === 0 && src[nIdx * 4 + 3] >= 14) {
            mask[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        }
      }
    }

    // Include 1px anti-aliased fringe around selected building so restCanvas has zero stray outline scraps
    for (let i = 0; i < tail; i++) {
      const idx = queue[i];
      const px = idx % srcW;
      const py = (idx - px) / srcW;
      for (let oy = -1; oy <= 1; oy++) {
        const ny = py + oy;
        if (ny < 0 || ny >= srcH) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = px + ox;
          if (nx < 0 || nx >= srcW) continue;
          const nIdx = ny * srcW + nx;
          if (mask[nIdx] === 0 && src[nIdx * 4 + 3] > 0 && src[nIdx * 4 + 3] < 14) {
            mask[nIdx] = 1;
          }
        }
      }
    }
  } else if (selection.type === 'lasso') {
    if (selection.points.length < 3) return null;
    const mCanvas = document.createElement('canvas');
    mCanvas.width = srcW;
    mCanvas.height = srcH;
    const mCtx = mCanvas.getContext('2d', { willReadFrequently: true });
    if (!mCtx) return null;
    mCtx.fillStyle = '#FFFFFF';
    mCtx.beginPath();
    selection.points.forEach((p, idx) => {
      const x = clamp(p.x, 0, 1) * srcW;
      const y = clamp(p.y, 0, 1) * srcH;
      if (idx === 0) mCtx.moveTo(x, y);
      else mCtx.lineTo(x, y);
    });
    mCtx.closePath();
    mCtx.fill();
    const mData = mCtx.getImageData(0, 0, srcW, srcH).data;
    for (let i = 0; i < totalPx; i++) {
      if (mData[i * 4 + 3] > 128 && src[i * 4 + 3] > 0) {
        mask[i] = 1;
      }
    }
  } else {
    // Box selection
    const x0 = Math.floor(clamp(Math.min(selection.x0, selection.x1), 0, 1) * srcW);
    const x1 = Math.ceil(clamp(Math.max(selection.x0, selection.x1), 0, 1) * srcW);
    const y0 = Math.floor(clamp(Math.min(selection.y0, selection.y1), 0, 1) * srcH);
    const y1 = Math.ceil(clamp(Math.max(selection.y0, selection.y1), 0, 1) * srcH);
    for (let y = y0; y < Math.min(srcH, y1); y++) {
      const row = y * srcW;
      for (let x = x0; x < Math.min(srcW, x1); x++) {
        const idx = row + x;
        if (src[idx * 4 + 3] > 0) mask[idx] = 1;
      }
    }
  }

  // Compute tight bounding box of selected pixels
  let minX = srcW;
  let minY = srcH;
  let maxX = -1;
  let maxY = -1;
  let selectedCount = 0;

  for (let y = 0; y < srcH; y++) {
    const row = y * srcW;
    for (let x = 0; x < srcW; x++) {
      const idx = row + x;
      if (mask[idx] === 1 && src[idx * 4 + 3] > 0) {
        selectedCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (selectedCount < 25 || maxX <= minX || maxY <= minY) {
    return null;
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;

  // Build tightly cropped selectedCanvas and complementary restCanvas
  const selectedCanvas = document.createElement('canvas');
  selectedCanvas.width = bw;
  selectedCanvas.height = bh;
  const selCtx = selectedCanvas.getContext('2d')!;
  const selData = selCtx.createImageData(bw, bh);
  const sArr = selData.data;

  const restCanvas = document.createElement('canvas');
  restCanvas.width = srcW;
  restCanvas.height = srcH;
  const restCtx = restCanvas.getContext('2d')!;
  const restData = restCtx.createImageData(srcW, srcH);
  const rArr = restData.data;

  for (let y = 0; y < srcH; y++) {
    const row = y * srcW;
    let rowFirstMask = -1;
    let rowLastMask = -1;
    for (let x = 0; x < srcW; x++) {
      const idx = row + x;
      const off = idx * 4;
      if (mask[idx] === 1) {
        if (rowFirstMask === -1) rowFirstMask = x;
        rowLastMask = x;
        const dstOff = ((y - minY) * bw + (x - minX)) * 4;
        sArr[dstOff] = src[off];
        sArr[dstOff + 1] = src[off + 1];
        sArr[dstOff + 2] = src[off + 2];
        sArr[dstOff + 3] = src[off + 3];
      } else {
        rArr[off] = src[off];
        rArr[off + 1] = src[off + 1];
        rArr[off + 2] = src[off + 2];
        rArr[off + 3] = src[off + 3];
      }
    }

    // If user kept original opaque photo background (Remove BG OFF), softly blend neighboring
    // left/right backdrop pixels across the cutout hole so no harsh blank hole appears behind the rising building.
    if (rowFirstMask !== -1) {
      const leftX = Math.max(0, rowFirstMask - 3);
      const rightX = Math.min(srcW - 1, rowLastMask + 3);
      const lOff = (row + leftX) * 4;
      const rOff = (row + rightX) * 4;
      const lOpaque = mask[row + leftX] === 0 && src[lOff + 3] > 200;
      const rOpaque = mask[row + rightX] === 0 && src[rOff + 3] > 200;
      if (lOpaque || rOpaque) {
        const span = Math.max(1, rowLastMask - rowFirstMask);
        for (let x = rowFirstMask; x <= rowLastMask; x++) {
          const idx = row + x;
          if (mask[idx] !== 1) continue;
          const off = idx * 4;
          const t = lOpaque && rOpaque ? (x - rowFirstMask) / span : lOpaque ? 0 : 1;
          rArr[off] = Math.round(src[lOff] * (1 - t) + src[rOff] * t);
          rArr[off + 1] = Math.round(src[lOff + 1] * (1 - t) + src[rOff + 1] * t);
          rArr[off + 2] = Math.round(src[lOff + 2] * (1 - t) + src[rOff + 2] * t);
          rArr[off + 3] = Math.round(src[lOff + 3] * (1 - t) + src[rOff + 3] * t);
        }
      }
    }
  }

  selCtx.putImageData(selData, 0, 0);
  restCtx.putImageData(restData, 0, 0);

  return {
    sceneW: srcW,
    sceneH: srcH,
    restCanvas,
    selectedCanvas,
    bbox: { x: minX, y: minY, w: bw, h: bh },
    selectedPixelCount: selectedCount,
  };
}

/** Computes both the full scene rect and the exact active slicing target rect (selected building or full scene) */
export function computeActiveTargetRect(
  canvasW: number,
  canvasH: number,
  sceneW: number,
  sceneH: number,
  config: SliceRiseConfig,
  isolatedLayers?: IsolatedSceneLayers | null
): { sceneRect: ObjectDrawRect; targetRect: ObjectDrawRect } {
  const selScale = clamp(config.selectedScale ?? 1, 0.35, 1.85);
  const offX = (config.selectedOffsetX ?? 0) * canvasW;
  const offY = (config.selectedOffsetY ?? 0) * canvasH;

  if (isolatedLayers && config.keepRestOfScene) {
    const sceneRect = computeObjectRect(
      canvasW,
      canvasH,
      isolatedLayers.sceneW,
      isolatedLayers.sceneH,
      config
    );
    const sx = sceneRect.w / Math.max(1, isolatedLayers.sceneW);
    const sy = sceneRect.h / Math.max(1, isolatedLayers.sceneH);
    const { bbox } = isolatedLayers;
    const baseW = bbox.w * sx;
    const baseH = bbox.h * sy;
    const baseCenterX = sceneRect.x + (bbox.x + bbox.w / 2) * sx;
    const baseGroundY = sceneRect.y + (bbox.y + bbox.h) * sy;
    const finalW = baseW * selScale;
    const finalH = baseH * selScale;
    const finalGroundY = baseGroundY + offY;
    const targetRect: ObjectDrawRect = {
      x: baseCenterX - finalW / 2 + offX,
      y: finalGroundY - finalH,
      w: finalW,
      h: finalH,
      groundPx: finalGroundY,
    };
    return { sceneRect, targetRect };
  }

  if (isolatedLayers && !config.keepRestOfScene) {
    // Solo isolated object always fits cleanly inside 16:9 or 9:16 frame without clipping
    const baseRect = computeObjectRect(
      canvasW,
      canvasH,
      isolatedLayers.bbox.w,
      isolatedLayers.bbox.h,
      { ...config, fullFrameFit: false }
    );
    const finalW = baseRect.w * selScale;
    const finalH = baseRect.h * selScale;
    const finalGroundY = baseRect.groundPx + offY;
    const targetRect: ObjectDrawRect = {
      x: baseRect.x + baseRect.w / 2 - finalW / 2 + offX,
      y: finalGroundY - finalH,
      w: finalW,
      h: finalH,
      groundPx: finalGroundY,
    };
    return { sceneRect: targetRect, targetRect };
  }

  const fullRect = computeObjectRect(canvasW, canvasH, sceneW, sceneH, config);
  const finalW = fullRect.w * selScale;
  const finalH = fullRect.h * selScale;
  const finalGroundY = fullRect.groundPx + offY;
  const adjusted: ObjectDrawRect = {
    x: fullRect.x + fullRect.w / 2 - finalW / 2 + offX,
    y: finalGroundY - finalH,
    w: finalW,
    h: finalH,
    groundPx: finalGroundY,
  };
  return { sceneRect: fullRect, targetRect: adjusted };
}

export type DraftSelectionShape =
  | { type: 'lasso'; points: CutPoint[] }
  | { type: 'box'; x0: number; y0: number; x1: number; y1: number };

export interface SliceRenderOptions {
  isRecording?: boolean;
  bgImage?: HTMLImageElement | null;
  /** Optional isolated building layers (rest of skyline static, ONLY selected building sliced & risen!) */
  isolatedLayers?: IsolatedSceneLayers | null;
  /** Subtle selection frame shown ONLY while actively in Select Building mode (never in Cut/Play/Export) */
  showSelectionHighlight?: boolean;
  /** Live lasso/box preview ONLY while user is dragging a selection */
  draftSelectionShape?: DraftSelectionShape | null;
  /** Highlight a single cut ONLY while hovered in the sidebar list or actively dragged */
  hoveredCutIndex?: number | null;
  /** Temporary live preview stroke ONLY while the user's pointer is dragging a brand-new cut */
  draftCutPoints?: CutPoint[] | null;
}

export function renderSliceRiseFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sourceImg: HTMLImageElement | HTMLCanvasElement,
  config: SliceRiseConfig,
  time: number,
  opts: SliceRenderOptions = {}
) {
  const s = Math.min(width, height) / 1080;
  const srcW =
    sourceImg instanceof HTMLImageElement
      ? sourceImg.naturalWidth || sourceImg.width
      : sourceImg.width;
  const srcH =
    sourceImg instanceof HTMLImageElement
      ? sourceImg.naturalHeight || sourceImg.height
      : sourceImg.height;
  if (srcW <= 0 || srcH <= 0) return;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Background
  ctx.clearRect(0, 0, width, height);
  if (config.bgMode === 'solid') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'chroma') {
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'gradient') {
    const gp =
      SLICE_GRADIENTS.find((g) => g.id === config.bgGradientId) ?? SLICE_GRADIENTS[0];
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, gp.from);
    grad.addColorStop(1, gp.to);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (
    config.bgMode === 'image' &&
    opts.bgImage &&
    opts.bgImage.naturalWidth > 0
  ) {
    const scale = Math.max(
      width / opts.bgImage.naturalWidth,
      height / opts.bgImage.naturalHeight
    );
    const dw = opts.bgImage.naturalWidth * scale;
    const dh = opts.bgImage.naturalHeight * scale;
    ctx.drawImage(opts.bgImage, (width - dw) / 2, (height - dh) / 2, dw, dh);
  }

  const isolated = opts.isolatedLayers ?? null;
  const activeImg: HTMLImageElement | HTMLCanvasElement = isolated
    ? isolated.selectedCanvas
    : sourceImg;

  const { sceneRect, targetRect: rect } = computeActiveTargetRect(
    width,
    height,
    srcW,
    srcH,
    config,
    isolated
  );
  const bands = computeSlicePolygons(config);
  const total = bands.length;

  // Compute timings and transforms for every band
  const timings: SliceTiming[] = bands.map((b) => {
    const rank = getSliceOrderRank(b.index, total, config.order);
    return computeSliceTiming(rank, total, time, config);
  });

  const transforms: SliceTransform[] = bands.map((b, i) =>
    computeSliceTransform(b, timings[i], bands, rect, config)
  );

  // Subtle camera micro-shake synced to active slice arrivals
  let shakeX = 0;
  let shakeY = 0;
  if (config.effects.cameraShakeEnabled) {
    let energy = 0;
    for (let i = 0; i < total; i++) {
      const le = timings[i].lockElapsed;
      if (le >= -0.05 && le <= 0.16) {
        energy = Math.max(energy, 1 - Math.abs(le) / 0.16);
      }
    }
    if (energy > 0.01) {
      const mag = energy * 11 * config.effects.cameraShakeIntensity * s;
      shakeX = Math.sin(time * 95) * mag * 0.45;
      shakeY = Math.cos(time * 130) * mag;
    }
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Subtle ground shadow ellipse under scene / selected building
  if (config.showGroundShadow) {
    const shadowHost = isolated && config.keepRestOfScene ? sceneRect : rect;
    const anyProgress =
      isolated && config.keepRestOfScene
        ? 1
        : timings.reduce((acc, t) => Math.max(acc, t.rawProgress), 0);
    const shadowScale = 0.3 + 0.7 * anyProgress;
    const shGrad = ctx.createRadialGradient(
      shadowHost.x + shadowHost.w / 2,
      shadowHost.groundPx + 6 * s,
      8 * s,
      shadowHost.x + shadowHost.w / 2,
      shadowHost.groundPx + 6 * s,
      shadowHost.w * 0.56 * shadowScale
    );
    shGrad.addColorStop(0, 'rgba(2, 6, 23, 0.36)');
    shGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(
      shadowHost.x + shadowHost.w / 2,
      shadowHost.groundPx + 6 * s,
      shadowHost.w * 0.56 * shadowScale,
      20 * s,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Draw OTHER unselected buildings statically in place when keepRestOfScene is enabled
  if (isolated && config.keepRestOfScene) {
    ctx.drawImage(
      isolated.restCanvas,
      sceneRect.x,
      sceneRect.y,
      sceneRect.w,
      sceneRect.h
    );
  }

  // Shockwaves beneath selected building's base
  if (config.effects.shockwaveEnabled) {
    drawShockwaves(ctx, rect, bands, timings, config, s);
  }

  // Back smoke behind rising slices of the selected building
  if (config.effects.smokeEnabled) {
    drawSmokePlumes(ctx, rect, bands, timings, config, s);
  }

  // 2. Render sliced object pieces with ZERO visible seams!
  ctx.save();
  if (config.clipAtGround) {
    ctx.beginPath();
    ctx.rect(-width * 0.2, -height * 0.3, width * 1.4, rect.groundPx + height * 0.3 + 2);
    ctx.clip();
  }

  const allSettled = transforms.every((tr) => tr.settled);

  if (allSettled) {
    // 100% seamless full selected object draw once all slices have locked into place
    ctx.drawImage(activeImg, rect.x, rect.y, rect.w, rect.h);
  } else {
    // Merge contiguous settled runs into unified clip polygons so locked neighbors NEVER show a hairline crack
    const orderedIndices =
      config.animStyle === 'drop-stack'
        ? bands.map((b) => b.index).reverse()
        : bands.map((b) => b.index);

    // Draw moving slices and merged settled runs in proper layering order
    let idxPtr = 0;
    while (idxPtr < orderedIndices.length) {
      const bi = orderedIndices[idxPtr];
      const tr = transforms[bi];

      if (tr.settled) {
        // Gather maximal contiguous run of settled bands (adjacent in band index)
        let minBand = bi;
        let maxBand = bi;
        let nextPtr = idxPtr + 1;
        while (nextPtr < orderedIndices.length) {
          const nbi = orderedIndices[nextPtr];
          if (
            transforms[nbi].settled &&
            (nbi === maxBand + 1 || nbi === minBand - 1)
          ) {
            if (nbi < minBand) minBand = nbi;
            if (nbi > maxBand) maxBand = nbi;
            nextPtr++;
          } else {
            break;
          }
        }

        ctx.save();
        traceBandPolygon(ctx, rect, bands[minBand].topYs, bands[maxBand].bottomYs);
        ctx.clip();
        ctx.drawImage(activeImg, rect.x, rect.y, rect.w, rect.h);
        ctx.restore();

        idxPtr = nextPtr;
        continue;
      }

      if (tr.alpha > 0.01) {
        const { band, dx, dy, alpha, scaleX, scaleY } = tr;
        const centerX = rect.x + rect.w / 2;
        const centerY = rect.y + ((band.y0 + band.y1) / 2) * rect.h;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(centerX + dx, centerY + dy);
        if (scaleX !== 1 || scaleY !== 1) {
          ctx.scale(scaleX, scaleY);
        }
        ctx.translate(-centerX, -centerY);

        traceBandPolygon(ctx, rect, band.topYs, band.bottomYs);
        ctx.clip();
        ctx.drawImage(activeImg, rect.x, rect.y, rect.w, rect.h);
        ctx.restore();
      }

      idxPtr++;
    }
  }

  // Optional sci-fi Seam Glow (OFF by default; follows actual angled/curved cut path when explicitly enabled)
  if (config.effects.seamGlowEnabled) {
    for (let i = 0; i < total - 1; i++) {
      const tr = transforms[i];
      const p = tr.timing.rawProgress;
      const le = tr.timing.lockElapsed;
      if (p > 0.15 && le < 0.35 && tr.alpha > 0.05) {
        const glowAlpha = le < 0 ? p * 0.85 : Math.max(0, 1 - le / 0.35) * 0.85;
        ctx.save();
        ctx.translate(tr.dx, tr.dy);
        ctx.globalAlpha = glowAlpha;
        ctx.shadowColor = config.effects.seamGlowColor;
        ctx.shadowBlur = 16 * s;
        ctx.strokeStyle = config.effects.seamGlowColor;
        ctx.lineWidth = 3.5 * s;
        ctx.beginPath();
        for (let k = 0; k <= CUT_SAMPLES; k++) {
          const px = rect.x + (k / CUT_SAMPLES) * rect.w;
          const py = rect.y + tr.band.bottomYs[k] * rect.h;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  ctx.restore(); // end ground clip

  // 3. Foreground multi-effects: Dust / Dirt Clouds + Sparks
  if (config.effects.dustEnabled) {
    drawDustClouds(ctx, rect, bands, timings, config, s);
  }
  if (config.effects.sparksEnabled) {
    drawSparks(ctx, rect, bands, timings, config, s);
  }

  // 4. Editor-only temporary overlays (NEVER shown in exported video, NEVER shown on paused canvas by default!)
  if (!opts.isRecording) {
    const manualCuts = config.manualCuts;
    const showAllGuides = config.showCutGuides;
    const hoverIdx =
      config.cutMode === 'manual' && opts.hoveredCutIndex !== null && opts.hoveredCutIndex !== undefined
        ? opts.hoveredCutIndex
        : null;

    if (showAllGuides || hoverIdx !== null) {
      ctx.save();
      const cutsToDraw: Array<{ cut: CustomCutLine; idx: number; isManual: boolean }> = [];

      if (config.cutMode === 'manual') {
        manualCuts.forEach((cut, idx) => {
          if (showAllGuides || hoverIdx === idx) {
            cutsToDraw.push({ cut, idx, isManual: true });
          }
        });
      } else if (showAllGuides) {
        generateAutoCutLines(config).forEach((cut, idx) => {
          cutsToDraw.push({ cut, idx, isManual: false });
        });
      }

      for (const item of cutsToDraw) {
        const isHovered = hoverIdx === item.idx;
        ctx.strokeStyle = item.isManual
          ? isHovered
            ? '#EF4444'
            : '#2563EB'
          : 'rgba(37, 99, 235, 0.55)';
        ctx.lineWidth = (item.isManual ? 2.8 : 1.5) * s;
        ctx.setLineDash([9 * s, 5 * s]);
        ctx.beginPath();
        for (let k = 0; k <= CUT_SAMPLES; k++) {
          const xFrac = k / CUT_SAMPLES;
          const px = rect.x + xFrac * rect.w;
          const py = rect.y + evalCutAtX(item.cut, xFrac) * rect.h;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Left & Right draggable tilt handles for manual cuts
        if (item.isManual) {
          const yL = rect.y + evalCutAtX(item.cut, 0) * rect.h;
          const yR = rect.y + evalCutAtX(item.cut, 1) * rect.h;
          ctx.setLineDash([]);
          ctx.fillStyle = isHovered ? '#EF4444' : '#2563EB';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5 * s;
          for (const [hx, hy] of [
            [rect.x - 18 * s, yL],
            [rect.x + rect.w + 18 * s, yR],
          ]) {
            ctx.beginPath();
            ctx.arc(hx, hy, 9 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // Live transient slash/freehand blade stroke ONLY while actively dragging a new cut
    if (opts.draftCutPoints && opts.draftCutPoints.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 3.2 * s;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([10 * s, 6 * s]);
      ctx.beginPath();
      opts.draftCutPoints.forEach((pt, i) => {
        const px = rect.x + pt.x * rect.w;
        const py = rect.y + pt.y * rect.h;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Start & end blade dots
      ctx.setLineDash([]);
      ctx.fillStyle = '#2563EB';
      const first = opts.draftCutPoints[0];
      const last = opts.draftCutPoints[opts.draftCutPoints.length - 1];
      for (const p of [first, last]) {
        ctx.beginPath();
        ctx.arc(rect.x + p.x * rect.w, rect.y + p.y * rect.h, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // Subtle corner brackets around selected building ONLY while actively in Select Building step
    if (opts.showSelectionHighlight && isolated) {
      ctx.save();
      const pad = 8 * s;
      const rx = rect.x - pad;
      const ry = rect.y - pad;
      const rw = rect.w + pad * 2;
      const rh = rect.h + pad * 2;
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 3 * s;
      ctx.setLineDash([10 * s, 6 * s]);
      ctx.strokeRect(rx, ry, rw, rh);

      // Corner brackets
      ctx.setLineDash([]);
      ctx.lineWidth = 5 * s;
      const corner = Math.min(26 * s, rw * 0.25, rh * 0.25);
      ctx.beginPath();
      // Top-left
      ctx.moveTo(rx, ry + corner);
      ctx.lineTo(rx, ry);
      ctx.lineTo(rx + corner, ry);
      // Top-right
      ctx.moveTo(rx + rw - corner, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.lineTo(rx + rw, ry + corner);
      // Bottom-left
      ctx.moveTo(rx, ry + rh - corner);
      ctx.lineTo(rx, ry + rh);
      ctx.lineTo(rx + corner, ry + rh);
      // Bottom-right
      ctx.moveTo(rx + rw - corner, ry + rh);
      ctx.lineTo(rx + rw, ry + rh);
      ctx.lineTo(rx + rw, ry + rh - corner);
      ctx.stroke();
      ctx.restore();
    }

    // Live lasso / box selection draft overlay ONLY while user pointer is dragging a selection
    if (opts.draftSelectionShape) {
      ctx.save();
      ctx.strokeStyle = '#2563EB';
      ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
      ctx.lineWidth = 3 * s;
      ctx.setLineDash([8 * s, 5 * s]);

      if (opts.draftSelectionShape.type === 'box') {
        const { x0, y0, x1, y1 } = opts.draftSelectionShape;
        const bx = sceneRect.x + Math.min(x0, x1) * sceneRect.w;
        const by = sceneRect.y + Math.min(y0, y1) * sceneRect.h;
        const bw = Math.abs(x1 - x0) * sceneRect.w;
        const bh = Math.abs(y1 - y0) * sceneRect.h;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
      } else if (opts.draftSelectionShape.points.length >= 2) {
        ctx.beginPath();
        opts.draftSelectionShape.points.forEach((p, idx) => {
          const px = sceneRect.x + p.x * sceneRect.w;
          const py = sceneRect.y + p.y * sceneRect.h;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore(); // end shake
  ctx.restore();
}

export interface SliceVideoExportResult {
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

export async function exportSliceSnapshotPng(
  sourceImg: HTMLImageElement | HTMLCanvasElement,
  config: SliceRiseConfig,
  time: number,
  bgImage?: HTMLImageElement | null,
  isolatedLayers?: IsolatedSceneLayers | null
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getSliceCanvasSize(config.aspect);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Could not initialize PNG canvas');

  renderSliceRiseFrame(ctx, width, height, sourceImg, config, time, {
    isRecording: true,
    bgImage,
    isolatedLayers,
  });

  return new Promise((resolve, reject) => {
    c.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG'));
        return;
      }
      resolve({
        blob,
        filename: `slice-rise-${Date.now().toString(36)}.png`,
      });
    }, 'image/png');
  });
}

export async function recordSliceRiseVideo(
  sourceImg: HTMLImageElement | HTMLCanvasElement,
  config: SliceRiseConfig,
  bgImage?: HTMLImageElement | null,
  onProgress?: (pct: number, currentSec: number) => void,
  isolatedLayers?: IsolatedSceneLayers | null
): Promise<SliceVideoExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getSliceCanvasSize(config.aspect);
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

  renderSliceRiseFrame(ctx, width, height, sourceImg, config, 0, {
    isRecording: true,
    bgImage,
    isolatedLayers,
  });

  const stream = canvas.captureStream(fps);
  const chunks: Blob[] = [];

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 18_000_000,
    });
  } catch {
    recorder = new MediaRecorder(stream, { videoBitsPerSecond: 14_000_000 });
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<SliceVideoExportResult>((resolve, reject) => {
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
      const pieces =
        config.cutMode === 'manual' ? config.manualCuts.length + 1 : config.sliceCount;
      resolve({
        blob,
        filename: `slice-rise-${pieces}pcs-${Date.now().toString(36)}.${ext}`,
        mimeType,
      });
    };

    recorder.start(250);
    const startMs = performance.now();

    const step = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const clampedSec = Math.min(durationSec, elapsedSec);

      renderSliceRiseFrame(ctx, width, height, sourceImg, config, clampedSec, {
        isRecording: true,
        bgImage,
        isolatedLayers,
      });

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
