import {
  BuildingAspect,
  BuildingDoorStyle,
  BuildingModelMeta,
  BuildingStudioConfig,
  getBuildingModelMeta,
} from '../types/buildingStudio';

export interface BuildingHitRegion {
  kind: 'window' | 'door' | 'sign';
  key: string; // e.g. "2-1" for window row-col, "door", "sign"
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BuildingRenderOptions {
  logoImage?: HTMLImageElement | null;
  bgImage?: HTMLImageElement | null;
  isRecording?: boolean;
  hitRegionsOut?: BuildingHitRegion[];
  hoveredKey?: string | null;
}

export function getBuildingCanvasSize(aspect: BuildingAspect): { width: number; height: number } {
  return aspect === '9:16' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function shadeHex(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  const nr = clamp(Math.round(r * factor), 0, 255);
  const ng = clamp(Math.round(g * factor), 0, 255);
  const nb = clamp(Math.round(b * factor), 0, 255);
  return `rgb(${nr}, ${ng}, ${nb})`;
}

function rgbaHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

interface EvaluatedBuildingState {
  windowGlow: Record<string, number>;
  doorProgress: number;
  signGlow: number;
  skyNightBlend: number;
}

/** Computes exact window brightnesses, door opening progress, and sign glow at `time` */
function evaluateBuildingState(
  config: BuildingStudioConfig,
  meta: BuildingModelMeta,
  time: number
): EvaluatedBuildingState {
  const windowGlow: Record<string, number> = {};

  if (config.mode === 'image') {
    for (let r = 0; r < meta.floors; r++) {
      for (let c = 0; c < meta.cols; c++) {
        const k = `${r}-${c}`;
        windowGlow[k] = config.litWindows[k] ? 1 : 0;
      }
    }
    return {
      windowGlow,
      doorProgress: config.doorOpen ? 1 : 0,
      signGlow: config.signLit ? 1 : 0,
      skyNightBlend: config.bgMode === 'night' ? 1 : config.bgMode === 'sunset' ? 0.55 : 0,
    };
  }

  const dur = Math.max(1, config.duration);
  const p = clamp(time / dur, 0, 1);

  if (config.timelinePreset === 'floor-by-floor') {
    const doorProgress = easeOutCubic((p - 0.08) / 0.22);
    const signGlow = easeOutCubic((p - 0.12) / 0.2);
    for (let r = 0; r < meta.floors; r++) {
      const floorFromBottom = meta.floors - 1 - r;
      const floorStart = 0.14 + (floorFromBottom / Math.max(1, meta.floors)) * 0.62;
      for (let c = 0; c < meta.cols; c++) {
        const k = `${r}-${c}`;
        const colStagger = (c / Math.max(1, meta.cols)) * 0.08;
        const raw = clamp((p - (floorStart + colStagger)) / 0.09, 0, 1);
        windowGlow[k] = easeOutCubic(raw);
      }
    }
    return { windowGlow, doorProgress, signGlow, skyNightBlend: 1 };
  }

  if (config.timelinePreset === 'day-to-night') {
    const skyNightBlend = easeOutCubic(clamp((p - 0.08) / 0.52, 0, 1));
    const doorProgress = easeOutCubic(clamp((p - 0.15) / 0.25, 0, 1));
    const signGlow = easeOutCubic(clamp((p - 0.35) / 0.25, 0, 1));
    for (let r = 0; r < meta.floors; r++) {
      for (let c = 0; c < meta.cols; c++) {
        const k = `${r}-${c}`;
        const seed = ((r * 7 + c * 13) % 10) / 10;
        const startT = 0.32 + seed * 0.42;
        const target = config.litWindows[k] === false ? 0.15 : 1;
        windowGlow[k] = easeOutCubic(clamp((p - startT) / 0.1, 0, 1)) * target;
      }
    }
    return { windowGlow, doorProgress, signGlow, skyNightBlend };
  }

  if (config.timelinePreset === 'company-reveal') {
    const doorProgress = easeOutCubic(clamp((p - 0.1) / 0.25, 0, 1));
    const signGlow = easeOutCubic(clamp((p - 0.28) / 0.22, 0, 1));
    for (let r = 0; r < meta.floors; r++) {
      for (let c = 0; c < meta.cols; c++) {
        const k = `${r}-${c}`;
        const distFromCenter = Math.abs(c - (meta.cols - 1) * 0.5) / Math.max(1, meta.cols);
        const startT = 0.38 + distFromCenter * 0.25 + (r / Math.max(1, meta.floors)) * 0.15;
        const on = config.litWindows[k] ?? true;
        windowGlow[k] = on ? easeOutCubic(clamp((p - startT) / 0.12, 0, 1)) : 0;
      }
    }
    return { windowGlow, doorProgress, signGlow, skyNightBlend: 1 };
  }

  if (config.timelinePreset === 'power-outage') {
    const doorProgress = 1 - easeOutCubic(clamp((p - 0.6) / 0.25, 0, 1));
    const signGlow = p < 0.72 ? 1 : Math.max(0, 1 - (p - 0.72) / 0.15);
    for (let r = 0; r < meta.floors; r++) {
      const offStart = 0.16 + (r / Math.max(1, meta.floors)) * 0.56;
      for (let c = 0; c < meta.cols; c++) {
        const k = `${r}-${c}`;
        const stagger = ((c * 3) % Math.max(1, meta.cols)) * 0.035;
        const cut = offStart + stagger;
        if (p < cut) {
          windowGlow[k] = 1;
        } else if (p < cut + 0.05) {
          windowGlow[k] = Math.sin(p * 180 + c) > 0 ? 0.75 : 0.1;
        } else {
          windowGlow[k] = 0;
        }
      }
    }
    return { windowGlow, doorProgress, signGlow, skyNightBlend: 1 };
  }

  // Manual User Timeline Cues
  const sorted = [...config.cues].sort((a, b) => a.time - b.time);
  if (sorted.length === 0) {
    for (let r = 0; r < meta.floors; r++) {
      for (let c = 0; c < meta.cols; c++) {
        windowGlow[`${r}-${c}`] = config.litWindows[`${r}-${c}`] ? 1 : 0;
      }
    }
    return {
      windowGlow,
      doorProgress: config.doorOpen ? 1 : 0,
      signGlow: config.signLit ? 1 : 0,
      skyNightBlend: 1,
    };
  }

  let prevCue = sorted[0];
  let nextCue = sorted[0];
  let blend = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (time >= sorted[i].time) {
      prevCue = sorted[i];
      nextCue = sorted[Math.min(sorted.length - 1, i + 1)];
    }
  }
  if (nextCue !== prevCue) {
    const span = Math.max(0.05, Math.min(0.45, nextCue.time - prevCue.time));
    const transStart = nextCue.time - span;
    if (time >= transStart) {
      blend = easeOutCubic(clamp((time - transStart) / span, 0, 1));
    }
  }

  const prevSet = new Set(prevCue.litWindows);
  const nextSet = new Set(nextCue.litWindows);
  for (let r = 0; r < meta.floors; r++) {
    for (let c = 0; c < meta.cols; c++) {
      const k = `${r}-${c}`;
      const a = prevSet.has(k) ? 1 : 0;
      const b = nextSet.has(k) ? 1 : 0;
      windowGlow[k] = a + (b - a) * blend;
    }
  }

  const dA = prevCue.doorOpen ? 1 : 0;
  const dB = nextCue.doorOpen ? 1 : 0;
  const sA = prevCue.signLit ? 1 : 0;
  const sB = nextCue.signLit ? 1 : 0;

  return {
    windowGlow,
    doorProgress: dA + (dB - dA) * blend,
    signGlow: sA + (sB - sA) * blend,
    skyNightBlend: prevCue.skyNightAmount + (nextCue.skyNightAmount - prevCue.skyNightAmount) * blend,
  };
}

// ==================== REALISTIC ARCHITECTURAL PRIMITIVES ====================

type SurfaceMaterial =
  | 'glass-curtain'
  | 'brick'
  | 'stone'
  | 'concrete'
  | 'siding'
  | 'corrugated'
  | 'cobblestone'
  | 'timber';

type WindowStyle =
  | 'modern-curtain'
  | 'arched-classic'
  | 'industrial-loft'
  | 'casement-house'
  | 'balcony-glass'
  | 'showroom'
  | 'dormer';

interface DrawContext {
  ctx: CanvasRenderingContext2D;
  config: BuildingStudioConfig;
  meta: BuildingModelMeta;
  evalState: EvaluatedBuildingState;
  time: number;
  hoveredKey: string | null;
  isRecording: boolean;
  hitRegions?: BuildingHitRegion[];
  groundY: number;
  cx: number;
  bW: number;
  bH: number;
  nightFactor: number;
}

interface StructureAnchors {
  signX: number;
  signY: number;
  signMaxW: number;
  rooftopLogoY: number;
  facadeLogoY: number;
  aboveDoorLogoY: number;
  aboveDoorLogoX: number;
  signOnRoof: boolean;
}

/** Draws a dimensional 2.5D architectural volume with side depth wall, cornice, and realistic material texture */
function draw3DVolume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  depthX: number,
  depthY: number,
  baseColor: string,
  material: SurfaceMaterial,
  nightFactor: number,
  trimColor?: string
) {
  ctx.save();
  const dim = 1 - nightFactor * 0.22;

  // 1. Right 3D extruded perspective depth wall
  if (depthX > 0) {
    const sideGrad = ctx.createLinearGradient(x + w, y, x + w + depthX, y + h);
    sideGrad.addColorStop(0, shadeHex(baseColor, 0.68 * dim));
    sideGrad.addColorStop(1, shadeHex(baseColor, 0.45 * dim));
    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + depthX, y - depthY);
    ctx.lineTo(x + w + depthX, y + h - depthY * 0.55);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Subtle side wall horizontal floor shadow bands
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.16)';
    ctx.lineWidth = 1;
    for (let sy = y + 28; sy < y + h - 10; sy += 34) {
      ctx.beginPath();
      ctx.moveTo(x + w, sy);
      ctx.lineTo(x + w + depthX, sy - depthY * 0.75);
      ctx.stroke();
    }
  }

  // 2. Top 3D parapet/roof bevel cap
  if (depthX > 0 && depthY > 0) {
    ctx.fillStyle = shadeHex(baseColor, 1.15 * dim);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + depthX, y - depthY);
    ctx.lineTo(x + w + depthX, y - depthY);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Main Front Facade with directional architectural lighting
  const frontGrad = ctx.createLinearGradient(x, y, x + w, y + h * 0.4);
  frontGrad.addColorStop(0, shadeHex(baseColor, 1.1 * dim));
  frontGrad.addColorStop(0.55, shadeHex(baseColor, 0.98 * dim));
  frontGrad.addColorStop(1, shadeHex(baseColor, 0.84 * dim));

  ctx.fillStyle = frontGrad;
  ctx.fillRect(x, y, w, h);

  // 4. Clipped Surface Material Texture Detail
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (material === 'brick') {
    const bh = 11;
    const bw = 26;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1;
    let row = 0;
    for (let by = y; by < y + h; by += bh) {
      const offset = (row % 2) * (bw * 0.5);
      // Slight tone variation on occasional bricks
      for (let bx = x - offset; bx < x + w; bx += bw) {
        const hash = ((row * 31 + Math.round(bx)) % 7);
        if (hash === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.09)';
          ctx.fillRect(bx, by, bw, bh);
        } else if (hash === 3) {
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.fillRect(bx, by, bw, bh);
        }
      }
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.lineTo(x + w, by);
      ctx.stroke();
      for (let bx = x - offset; bx < x + w; bx += bw) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, by + bh);
        ctx.stroke();
      }
      row++;
    }
  } else if (material === 'stone') {
    const sh = 24;
    const sw = 58;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 1.2;
    let row = 0;
    for (let sy = y; sy < y + h; sy += sh) {
      const off = (row % 2) * (sw * 0.5);
      ctx.beginPath();
      ctx.moveTo(x, sy);
      ctx.lineTo(x + w, sy);
      ctx.stroke();
      // Top bevel highlight on each stone course
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(x, sy + 1, w, 2);
      for (let sx = x - off; sx < x + w; sx += sw) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + sh);
        ctx.stroke();
      }
      row++;
    }
  } else if (material === 'glass-curtain') {
    // Diagonal sky reflection ribbons across glass facade
    const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(186, 230, 253, 0.2)');
    sheen.addColorStop(0.28, 'rgba(186, 230, 253, 0.03)');
    sheen.addColorStop(0.52, 'rgba(224, 242, 254, 0.16)');
    sheen.addColorStop(0.75, 'rgba(15, 23, 42, 0.08)');
    sheen.addColorStop(1, 'rgba(56, 189, 248, 0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);

    // Sleek vertical aluminum mullions
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
    ctx.lineWidth = 1.5;
    for (let gx = x + 36; gx < x + w; gx += 36) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
  } else if (material === 'siding') {
    const plankH = 12;
    for (let py = y; py < y + h; py += plankH) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, py, w, 2);
      ctx.fillStyle = 'rgba(15,23,42,0.16)';
      ctx.fillRect(x, py + plankH - 2, w, 2);
    }
  } else if (material === 'corrugated') {
    for (let rx = x; rx < x + w; rx += 10) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(rx, y, 4, h);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(rx + 5, y, 4, h);
    }
  } else if (material === 'cobblestone') {
    const ch = 16;
    let row = 0;
    for (let cy = y; cy < y + h; cy += ch) {
      let cx = x - (row % 2) * 14;
      while (cx < x + w) {
        const cw = 22 + ((row * 13 + Math.round(cx)) % 14);
        const shade = ((row * 7 + Math.round(cx)) % 3) * 0.06;
        ctx.fillStyle = shade > 0.07 ? `rgba(0,0,0,${shade})` : 'rgba(255,255,255,0.07)';
        ctx.beginPath();
        ctx.roundRect(cx + 1, cy + 1, cw - 2, ch - 2, 5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(30, 20, 10, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        cx += cw;
      }
      row++;
    }
  } else if (material === 'timber') {
    for (let tx = x; tx < x + w; tx += 9) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(tx, y, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(tx + 2, y, 2, h);
    }
  } else if (material === 'concrete') {
    ctx.strokeStyle = 'rgba(15,23,42,0.11)';
    ctx.lineWidth = 1;
    for (let cy = y + 48; cy < y + h; cy += 48) {
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x + w, cy);
      ctx.stroke();
    }
    for (let cx = x + 68; cx < x + w; cx += 68) {
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + h);
      ctx.stroke();
    }
  }

  // Soft ambient occlusion shadow at top cornice & bottom base
  const topAO = ctx.createLinearGradient(x, y, x, y + 18);
  topAO.addColorStop(0, 'rgba(2, 6, 23, 0.28)');
  topAO.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(x, y, w, 18);

  const botAO = ctx.createLinearGradient(x, y + h - 20, x, y + h);
  botAO.addColorStop(0, 'rgba(2, 6, 23, 0)');
  botAO.addColorStop(1, 'rgba(2, 6, 23, 0.25)');
  ctx.fillStyle = botAO;
  ctx.fillRect(x, y + h - 20, w, 20);
  ctx.restore();

  // Crisp outer architectural edge line
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, w, h);

  // Optional trim parapet cornice strip
  if (trimColor) {
    ctx.fillStyle = shadeHex(trimColor, 0.95 * dim);
    ctx.fillRect(x - 4, y - 4, w + 8, 7);
    if (depthX > 0) {
      ctx.fillStyle = shadeHex(trimColor, 0.65 * dim);
      ctx.beginPath();
      ctx.moveTo(x + w + 4, y - 4);
      ctx.lineTo(x + w + depthX + 3, y - depthY - 4);
      ctx.lineTo(x + w + depthX + 3, y - depthY + 3);
      ctx.lineTo(x + w + 4, y + 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Draws a hyper-realistic interactive window with recessed sill, glass sheen, and furnished lit room interior */
function drawRealisticWindow(
  dc: DrawContext,
  key: string,
  x: number,
  y: number,
  w: number,
  h: number,
  style: WindowStyle,
  seed: number
) {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 2 || h < 2) return;

  const { ctx, config, evalState, hoveredKey, isRecording, hitRegions } = dc;
  const glow = clamp(evalState.windowGlow[key] ?? 0, 0, 1);
  const isHovered = hoveredKey === key && !isRecording;

  if (hitRegions) {
    hitRegions.push({ kind: 'window', key, x, y, w, h });
  }

  ctx.save();
  const radius: number | number[] =
    style === 'arched-classic' || style === 'industrial-loft'
      ? [w * 0.48, w * 0.48, 2, 2]
      : style === 'dormer'
      ? [w * 0.5, w * 0.5, w * 0.5, w * 0.5]
      : 3;

  // Ambient light spill halo onto facade wall when lit
  if (glow > 0.05) {
    const r0 = Math.max(0.5, Math.min(w, h) * 0.2);
    const r1 = Math.max(r0 + 1, Math.max(w, h) * 1.15);
    const spill = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.5,
      r0,
      x + w * 0.5,
      y + h * 0.5,
      r1
    );
    spill.addColorStop(0, rgbaHex(config.windowGlowColor, 0.42 * glow));
    spill.addColorStop(1, rgbaHex(config.windowGlowColor, 0));
    ctx.fillStyle = spill;
    ctx.fillRect(x - w * 0.5, y - h * 0.5, w * 2, h * 2);
  }

  // Outer recessed masonry reveal shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, radius);
  ctx.fill();

  // Clip interior glass pane
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  // Base unlit architectural glass gradient
  const darkGlass = ctx.createLinearGradient(x, y, x + w, y + h);
  darkGlass.addColorStop(0, '#0F172A');
  darkGlass.addColorStop(0.5, '#1E293B');
  darkGlass.addColorStop(1, '#090E1A');
  ctx.fillStyle = darkGlass;
  ctx.fillRect(x, y, w, h);

  if (glow > 0.02) {
    // Warm realistic lit interior room depth!
    ctx.save();
    ctx.globalAlpha = glow;
    const roomGrad = ctx.createLinearGradient(x, y, x, y + h);
    roomGrad.addColorStop(0, '#FFFBEB');
    roomGrad.addColorStop(0.28, config.windowGlowColor);
    roomGrad.addColorStop(0.75, shadeHex(config.windowGlowColor, 0.86));
    roomGrad.addColorStop(1, shadeHex(config.windowGlowColor, 0.58));
    ctx.fillStyle = roomGrad;
    ctx.fillRect(x, y, w, h);

    // Interior ceiling shadow & subtle hanging pendant or recessed blinds
    ctx.fillStyle = 'rgba(30, 27, 20, 0.16)';
    ctx.fillRect(x, y, w, h * 0.16);

    // Subtle interior furniture/curtain silhouettes for genuine architectural realism
    if (seed % 3 === 0) {
      // Soft side curtains
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(x, y, w * 0.16, h);
      ctx.fillRect(x + w * 0.84, y, w * 0.16, h);
    } else if (seed % 3 === 1) {
      // Office desk & monitor silhouette near bottom of window
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(x + w * 0.12, y + h * 0.74, w * 0.76, h * 0.26);
      ctx.fillRect(x + w * 0.42, y + h * 0.54, w * 0.24, h * 0.2);
    } else {
      // Partial venetian blind slats near top + warm lamp glow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      for (let by = y + 3; by < y + h * 0.34; by += 5) {
        ctx.fillRect(x, by, w, 2);
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.42, Math.max(0.5, Math.min(w, h) * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Crisp angled daylight sky reflection streak on dark glass
    ctx.fillStyle = 'rgba(148, 197, 255, 0.18)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, y);
    ctx.lineTo(x + w * 0.46, y);
    ctx.lineTo(x + w * 0.12, y + h);
    ctx.lineTo(x - w * 0.1, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.58, y);
    ctx.lineTo(x + w * 0.72, y);
    ctx.lineTo(x + w * 0.38, y + h);
    ctx.lineTo(x + w * 0.24, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Interior Window Mullions / Sashes by style
  ctx.strokeStyle =
    style === 'modern-curtain' || style === 'balcony-glass'
      ? 'rgba(15, 23, 42, 0.42)'
      : 'rgba(15, 23, 42, 0.58)';
  ctx.lineWidth = style === 'industrial-loft' ? 1.8 : 1.4;

  if (style === 'industrial-loft') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.33, y);
    ctx.lineTo(x + w * 0.33, y + h);
    ctx.moveTo(x + w * 0.66, y);
    ctx.lineTo(x + w * 0.66, y + h);
    ctx.moveTo(x, y + h * 0.38);
    ctx.lineTo(x + w, y + h * 0.38);
    ctx.moveTo(x, y + h * 0.7);
    ctx.lineTo(x + w, y + h * 0.7);
    ctx.stroke();
  } else if (style === 'casement-house' || style === 'arched-classic') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y + h);
    ctx.moveTo(x, y + h * 0.52);
    ctx.lineTo(x + w, y + h * 0.52);
    ctx.stroke();
  } else if (style === 'balcony-glass') {
    // Modern glass sliding balcony divider
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y + h);
    ctx.stroke();
  }
  ctx.restore();

  // Outer Window Frame
  ctx.strokeStyle = isHovered ? '#38BDF8' : shadeHex(config.trimColor, 0.92);
  ctx.lineWidth = isHovered ? 3.4 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();

  // Stone / Metal Window Sill + Drop Shadow (except curtain wall)
  if (style !== 'modern-curtain' && style !== 'showroom' && style !== 'dormer') {
    ctx.fillStyle = shadeHex(config.trimColor, 0.95);
    ctx.fillRect(x - 4, y + h - 1, w + 8, 5);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
    ctx.fillRect(x - 3, y + h + 4, w + 6, 3);
  }

  // Balcony glass balustrade rail for luxury condos
  if (style === 'balcony-glass') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.fillRect(x - 5, y + h * 0.62, w + 10, h * 0.38);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 5, y + h * 0.62, w + 10, h * 0.38);
  }

  ctx.restore();
}

/** Draws a realistic entrance doorway with canopy, glowing lobby interior, light spill, and smooth door animation */
function drawRealisticDoor(
  dc: DrawContext,
  x: number,
  y: number,
  w: number,
  h: number,
  style: BuildingDoorStyle,
  opts?: { arched?: boolean; canopy?: boolean }
) {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 4 || h < 4) return;
  const { ctx, config, evalState, hoveredKey, isRecording, hitRegions } = dc;
  const openProgress = clamp(evalState.doorProgress, 0, 1);
  const isHovered = hoveredKey === 'door' && !isRecording;

  if (hitRegions) {
    hitRegions.push({ kind: 'door', key: 'door', x, y, w, h });
  }

  ctx.save();
  const radius: number | number[] = opts?.arched ? [w * 0.5, w * 0.5, 0, 0] : [4, 4, 0, 0];

  // Architectural entrance canopy with warm recessed downlights
  if (opts?.canopy !== false) {
    ctx.fillStyle = shadeHex(config.trimColor, 0.85);
    ctx.beginPath();
    ctx.roundRect(x - 16, y - 14, w + 32, 12, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
    ctx.fillRect(x - 12, y - 2, w + 24, 5);
    // Tiny warm canopy soffit spotlights
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(x + w * 0.25, y - 4, 2.5, 0, Math.PI * 2);
    ctx.arc(x + w * 0.75, y - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm interior lobby revealed behind opening door
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const lobbyG = ctx.createLinearGradient(x, y, x, y + h);
  lobbyG.addColorStop(0, '#FFFBEB');
  lobbyG.addColorStop(0.45, config.windowGlowColor);
  lobbyG.addColorStop(1, '#B45309');
  ctx.fillStyle = lobbyG;
  ctx.fillRect(x, y, w, h);

  // Perspective lobby interior floor & reception wall
  ctx.fillStyle = 'rgba(120, 53, 15, 0.22)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w * 0.22, y + h * 0.72);
  ctx.lineTo(x + w * 0.78, y + h * 0.72);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Animated Door Panels
  if (style === 'cargo-roll') {
    const shutterH = h * (1 - openProgress * 0.86);
    const sg = ctx.createLinearGradient(x, y, x + w, y);
    sg.addColorStop(0, '#64748B');
    sg.addColorStop(0.5, '#475569');
    sg.addColorStop(1, '#334155');
    ctx.fillStyle = sg;
    ctx.fillRect(x, y, w, shutterH);
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 1.6;
    for (let sy = y + 10; sy < y + shutterH; sy += 10) {
      ctx.beginPath();
      ctx.moveTo(x, sy);
      ctx.lineTo(x + w, sy);
      ctx.stroke();
    }
    // Yellow/black industrial caution strip at bottom of shutter
    if (shutterH > 12) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(x, y + shutterH - 8, w, 8);
      ctx.fillStyle = '#0F172A';
      for (let hx = x; hx < x + w; hx += 18) {
        ctx.fillRect(hx, y + shutterH - 8, 9, 8);
      }
    }
  } else if (style === 'glass-slide') {
    const slide = openProgress * (w * 0.44);
    const drawLeaf = (lx: number) => {
      const gg = ctx.createLinearGradient(lx, y, lx + w * 0.5, y + h);
      gg.addColorStop(0, 'rgba(30, 58, 138, 0.82)');
      gg.addColorStop(0.5, 'rgba(15, 23, 42, 0.78)');
      gg.addColorStop(1, 'rgba(30, 64, 175, 0.85)');
      ctx.fillStyle = gg;
      ctx.fillRect(lx, y, w * 0.5, h);
      // Glass reflection streak
      ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.beginPath();
      ctx.moveTo(lx + 4, y);
      ctx.lineTo(lx + w * 0.24, y);
      ctx.lineTo(lx + 4, y + h * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(lx, y, w * 0.5, h);
    };
    drawLeaf(x - slide);
    drawLeaf(x + w * 0.5 + slide);
    // Chrome vertical push bars
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x + w * 0.5 - slide - 6, y + h * 0.42, 3, h * 0.22);
    ctx.fillRect(x + w * 0.5 + slide + 3, y + h * 0.42, 3, h * 0.22);
  } else if (style === 'double-swing') {
    const leafW = w * 0.5 * (1 - openProgress * 0.78);
    ctx.fillStyle = shadeHex(config.roofColor, 1.12);
    ctx.strokeStyle = config.trimColor;
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, leafW, h);
    ctx.strokeRect(x, y, leafW, h);
    ctx.fillRect(x + w - leafW, y, leafW, h);
    ctx.strokeRect(x + w - leafW, y, leafW, h);
    // Recessed decorative panels on doors
    if (leafW > 14) {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.strokeRect(x + 5, y + 10, leafW - 10, h * 0.42);
      ctx.strokeRect(x + w - leafW + 5, y + 10, leafW - 10, h * 0.42);
    }
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(x + leafW - 6, y + h * 0.5, 3.5, 12);
    ctx.fillRect(x + w - leafW + 2.5, y + h * 0.5, 3.5, 12);
  } else {
    // Residential single wood door
    const leafW = w * (1 - openProgress * 0.8);
    const wood = ctx.createLinearGradient(x, y, x + leafW, y);
    wood.addColorStop(0, '#92400E');
    wood.addColorStop(1, '#5B2308');
    ctx.fillStyle = wood;
    ctx.fillRect(x, y, leafW, h);
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, leafW, h);
    if (leafW > 18) {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.strokeRect(x + 6, y + 10, leafW - 12, h * 0.34);
      ctx.strokeRect(x + 6, y + h * 0.52, leafW - 12, h * 0.34);
    }
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(x + leafW - 9, y + h * 0.54, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Golden light spill onto sidewalk/porch when door is open!
  if (openProgress > 0.05) {
    ctx.save();
    const spillG = ctx.createLinearGradient(x, y + h, x, y + h + 34);
    spillG.addColorStop(0, rgbaHex(config.windowGlowColor, 0.45 * openProgress));
    spillG.addColorStop(1, rgbaHex(config.windowGlowColor, 0));
    ctx.fillStyle = spillG;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w + 52 * openProgress, y + h + 34);
    ctx.lineTo(x - 52 * openProgress, y + h + 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Outer doorway frame
  ctx.strokeStyle = isHovered ? '#38BDF8' : shadeHex(config.trimColor, 0.95);
  ctx.lineWidth = isHovered ? 4 : 2.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();

  ctx.restore();
}

/** Draws subtle realistic trees, cypresses, or manicured shrubs around building foundations */
function drawLandscaping(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  kind: 'tree' | 'cypress' | 'bush',
  nightFactor: number
) {
  ctx.save();
  const dim = 1 - nightFactor * 0.32;
  if (kind === 'bush') {
    const r = 18 * scale;
    ctx.fillStyle = shadeHex('#15803D', dim);
    ctx.beginPath();
    ctx.arc(x - r * 0.65, groundY - r * 0.55, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x + r * 0.65, groundY - r * 0.55, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x, groundY - r * 0.85, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeHex('#22C55E', dim * 0.92);
    ctx.beginPath();
    ctx.arc(x - r * 0.25, groundY - r * 0.95, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'cypress') {
    ctx.fillStyle = shadeHex('#57534E', dim);
    ctx.fillRect(x - 3 * scale, groundY - 18 * scale, 6 * scale, 18 * scale);
    ctx.fillStyle = shadeHex('#166534', dim);
    ctx.beginPath();
    ctx.ellipse(x, groundY - 46 * scale, 13 * scale, 36 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeHex('#15803D', dim);
    ctx.beginPath();
    ctx.ellipse(x - 3 * scale, groundY - 50 * scale, 7 * scale, 26 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = shadeHex('#78350F', dim);
    ctx.fillRect(x - 5 * scale, groundY - 40 * scale, 10 * scale, 40 * scale);
    ctx.fillStyle = shadeHex('#166534', dim);
    ctx.beginPath();
    ctx.arc(x, groundY - 64 * scale, 30 * scale, 0, Math.PI * 2);
    ctx.arc(x - 20 * scale, groundY - 50 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.arc(x + 20 * scale, groundY - 50 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeHex('#22C55E', dim * 0.9);
    ctx.beginPath();
    ctx.arc(x - 9 * scale, groundY - 72 * scale, 16 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Helper to lay out a clean window grid inside any architectural wing/section */
function drawWindowGridInRect(
  dc: DrawContext,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  rowStart: number,
  rowEnd: number,
  colStart: number,
  colEnd: number,
  style: WindowStyle,
  padX = 18,
  padY = 14
) {
  const rows = rowEnd - rowStart + 1;
  const cols = colEnd - colStart + 1;
  if (rows <= 0 || cols <= 0) return;

  const gapX = Math.max(8, rw * 0.045);
  const gapY = Math.max(8, rh * 0.06);
  const winW = Math.max(14, (rw - padX * 2 - gapX * (cols - 1)) / cols);
  const winH = Math.max(16, (rh - padY * 2 - gapY * (rows - 1)) / rows);

  for (let i = 0; i < rows; i++) {
    const r = rowStart + i;
    for (let j = 0; j < cols; j++) {
      const c = colStart + j;
      const wx = rx + padX + j * (winW + gapX);
      const wy = ry + padY + i * (winH + gapY);
      drawRealisticWindow(dc, `${r}-${c}`, wx, wy, winW, winH, style, r * 7 + c * 11);
    }
  }
}

// ==================== 12 DISTINCT ARCHITECTURAL STRUCTURE RENDERERS ====================

/** 1. Silicon Glass Campus: 3-volume cantilevered twin-wing glass HQ with steel diagrid */
function renderTechHQ(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const leftW = bW * 0.27;
  const centerW = bW * 0.44;
  const rightW = bW * 0.29;
  const leftH = bH * 0.62;
  const centerH = bH;
  const rightH = bH * 0.78;

  const startX = cx - bW * 0.5;
  const centerX = startX + leftW - 6;
  const rightX = centerX + centerW - 8;

  // Left sleek lower wing
  draw3DVolume(
    ctx,
    startX,
    groundY - leftH,
    leftW,
    leftH,
    18,
    12,
    shadeHex(config.facadeColor, 0.94),
    'glass-curtain',
    nightFactor,
    config.trimColor
  );
  // Right cantilevered upper sky-bridge wing resting on concrete V-piloti columns
  const rightPodiumH = rightH * 0.24;
  ctx.save();
  ctx.fillStyle = shadeHex('#475569', 1 - nightFactor * 0.2);
  ctx.fillRect(rightX + rightW * 0.22, groundY - rightPodiumH, 12, rightPodiumH);
  ctx.fillRect(rightX + rightW * 0.72, groundY - rightPodiumH, 12, rightPodiumH);
  ctx.restore();
  draw3DVolume(
    ctx,
    rightX,
    groundY - rightH,
    rightW,
    rightH - rightPodiumH + 8,
    22,
    14,
    shadeHex(config.facadeColor, 1.04),
    'glass-curtain',
    nightFactor,
    config.trimColor
  );

  // Tall Central Atrium Tower with angled rooftop crown
  draw3DVolume(
    ctx,
    centerX,
    groundY - centerH,
    centerW,
    centerH,
    26,
    16,
    config.facadeColor,
    'glass-curtain',
    nightFactor,
    config.trimColor
  );

  // Angled modern steel rooftop crown + glowing LED accent strip
  ctx.save();
  ctx.fillStyle = config.roofColor;
  ctx.beginPath();
  ctx.moveTo(centerX - 6, groundY - centerH);
  ctx.lineTo(centerX + centerW * 0.75, groundY - centerH - 36);
  ctx.lineTo(centerX + centerW + 10, groundY - centerH - 12);
  ctx.lineTo(centerX + centerW + 10, groundY - centerH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = config.trimColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX - 4, groundY - centerH);
  ctx.lineTo(centerX + centerW * 0.75, groundY - centerH - 35);
  ctx.stroke();
  ctx.restore();

  // Subtle architectural steel X-diagrid bracing on central atrium
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(centerX, groundY - centerH * 0.85);
  ctx.lineTo(centerX + centerW, groundY - centerH * 0.24);
  ctx.moveTo(centerX + centerW, groundY - centerH * 0.85);
  ctx.lineTo(centerX, groundY - centerH * 0.24);
  ctx.stroke();
  ctx.restore();

  // Windows across all 3 distinct wings (5 rows x 6 cols mapped cleanly!)
  // Left Wing: rows 2..4, cols 0..1
  drawWindowGridInRect(dc, startX, groundY - leftH + 14, leftW - 10, leftH - 32, 2, 4, 0, 1, 'modern-curtain', 14, 12);
  // Center Atrium: rows 0..3, cols 2..3 (above lobby)
  const lobbyH = Math.max(96, centerH * 0.22);
  drawWindowGridInRect(dc, centerX, groundY - centerH + 16, centerW, centerH - lobbyH - 22, 0, 3, 2, 3, 'modern-curtain', 18, 12);
  // Right Cantilevered Wing: rows 1..3, cols 4..5
  drawWindowGridInRect(
    dc,
    rightX + 8,
    groundY - rightH + 14,
    rightW - 12,
    rightH - rightPodiumH - 22,
    1,
    3,
    4,
    5,
    'modern-curtain',
    14,
    12
  );
  // Extra ground-level showroom windows on row 4 cols 2 & 5 for full grid coverage
  drawRealisticWindow(dc, '4-2', centerX + 16, groundY - lobbyH + 22, centerW * 0.2, lobbyH - 34, 'showroom', 42);
  drawRealisticWindow(dc, '4-3', centerX + centerW - 16 - centerW * 0.2, groundY - lobbyH + 22, centerW * 0.2, lobbyH - 34, 'showroom', 43);

  // Recessed Grand Sliding Glass Entrance in Center Atrium
  const doorW = Math.min(130, centerW * 0.36);
  const doorH = Math.min(110, lobbyH - 12);
  drawRealisticDoor(dc, centerX + (centerW - doorW) * 0.5, groundY - doorH, doorW, doorH, 'glass-slide');

  // Modern architectural trees flanking campus
  drawLandscaping(ctx, startX - 24, groundY, 0.95, 'bush', nightFactor);
  drawLandscaping(ctx, rightX + rightW + 26, groundY, 1.05, 'tree', nightFactor);

  return {
    signX: centerX + centerW * 0.5,
    signY: groundY - centerH - 64,
    signMaxW: centerW * 1.1,
    rooftopLogoY: groundY - centerH - 120,
    facadeLogoY: groundY - centerH + 46,
    aboveDoorLogoX: centerX + centerW * 0.5,
    aboveDoorLogoY: groundY - doorH - 44,
    signOnRoof: true,
  };
}

/** 2. Grand Columned Bank: Neoclassical Dome + Triangular Pediment + Marble Columns + Symmetrical Wings */
function renderBankTower(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const dim = 1 - nightFactor * 0.22;

  const baseStepH = 26;
  const wingH = bH * 0.72;
  const centerW = bW * 0.46;
  const wingW = (bW - centerW) * 0.5 + 14;
  const leftX = cx - bW * 0.5;
  const centerX = cx - centerW * 0.5;
  const rightX = cx + centerW * 0.5 - 14;

  // Grand Classical Ribbed Dome behind central portico
  const domeR = Math.max(12, centerW * 0.38);
  const domeBaseY = groundY - bH * 0.84;
  ctx.save();
  // Drum base under dome
  ctx.fillStyle = shadeHex(config.facadeColor, 0.86 * dim);
  ctx.fillRect(cx - domeR * 0.92, domeBaseY - 26, domeR * 1.84, 34);
  // Dome hemisphere
  const domeG = ctx.createRadialGradient(
    cx - domeR * 0.3,
    domeBaseY - domeR * 0.6,
    Math.max(1, Math.min(8, domeR * 0.25)),
    cx,
    domeBaseY - 24,
    domeR
  );
  domeG.addColorStop(0, shadeHex(config.roofColor, 1.45 * dim));
  domeG.addColorStop(0.65, shadeHex(config.roofColor, 0.95 * dim));
  domeG.addColorStop(1, shadeHex(config.roofColor, 0.55 * dim));
  ctx.fillStyle = domeG;
  ctx.beginPath();
  ctx.arc(cx, domeBaseY - 24, domeR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(cx, domeBaseY - 24, Math.abs(i) * domeR * 0.28 + 3, domeR, 0, Math.PI, 0);
    ctx.stroke();
  }
  // Golden lantern cupola finial
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(cx - 10, domeBaseY - domeR - 42, 20, 18);
  ctx.beginPath();
  ctx.moveTo(cx, domeBaseY - domeR - 64);
  ctx.lineTo(cx - 13, domeBaseY - domeR - 42);
  ctx.lineTo(cx + 13, domeBaseY - domeR - 42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Left & Right Stone Wings
  draw3DVolume(ctx, leftX, groundY - wingH - baseStepH, wingW, wingH, 0, 0, config.facadeColor, 'stone', nightFactor, config.trimColor);
  draw3DVolume(ctx, rightX, groundY - wingH - baseStepH, wingW, wingH, 20, 12, config.facadeColor, 'stone', nightFactor, config.trimColor);

  // Central Monumental Portico Volume
  const portH = bH * 0.82;
  draw3DVolume(ctx, centerX, groundY - portH - baseStepH, centerW, portH, 16, 10, shadeHex(config.facadeColor, 1.04), 'stone', nightFactor);

  // Grand Triangular Classical Pediment
  const pedY = groundY - portH - baseStepH;
  const pedH = Math.min(82, bH * 0.2);
  ctx.save();
  ctx.fillStyle = shadeHex(config.facadeColor, 1.06 * dim);
  ctx.strokeStyle = shadeHex(config.trimColor, 0.75 * dim);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(centerX - 18, pedY + 4);
  ctx.lineTo(cx, pedY - pedH);
  ctx.lineTo(centerX + centerW + 18, pedY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Recessed inner tympanum triangle
  ctx.fillStyle = shadeHex(config.facadeColor, 0.85 * dim);
  ctx.beginPath();
  ctx.moveTo(centerX + 8, pedY - 4);
  ctx.lineTo(cx, pedY - pedH + 16);
  ctx.lineTo(centerX + centerW - 8, pedY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Broad Granite Entrance Steps
  ctx.save();
  for (let s = 0; s < 4; s++) {
    const sw = bW * 0.96 + s * 16;
    const sh = baseStepH / 4;
    ctx.fillStyle = shadeHex(config.facadeColor, (0.95 - s * 0.08) * dim);
    ctx.fillRect(cx - sw * 0.5, groundY - baseStepH + s * sh, sw, sh);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(cx - sw * 0.5, groundY - baseStepH + (s + 1) * sh - 1.5, sw, 1.5);
  }
  ctx.restore();

  // Windows: Left Wing (cols 0..1, rows 0..2) & Right Wing (cols 4..5, rows 0..2) + Center Portico upper (cols 2..3, rows 0..1)
  drawWindowGridInRect(dc, leftX + 6, groundY - wingH - baseStepH + 18, wingW - 22, wingH - 28, 0, 2, 0, 1, 'arched-classic', 14, 14);
  drawWindowGridInRect(dc, rightX + 16, groundY - wingH - baseStepH + 18, wingW - 22, wingH - 28, 0, 2, 4, 5, 'arched-classic', 14, 14);
  drawWindowGridInRect(dc, centerX + 28, pedY + 24, centerW - 56, portH * 0.48, 0, 1, 2, 3, 'arched-classic', 16, 12);

  // Bronze Double Entrance Doors inside Portico
  const doorW = Math.min(112, centerW * 0.34);
  const doorH = Math.min(114, portH * 0.36);
  drawRealisticDoor(dc, cx - doorW * 0.5, groundY - baseStepH - doorH, doorW, doorH, 'double-swing', { canopy: false });

  // 6 Fluted Marble Columns framing the Portico (drawn in front for authentic architectural depth!)
  ctx.save();
  const colCount = 6;
  for (let i = 0; i < colCount; i++) {
    // Skip blocking the direct center of the door — place 3 on left & 3 on right
    const ratio = i < 3 ? 0.05 + i * 0.12 : 0.71 + (i - 3) * 0.12;
    const colX = centerX + centerW * ratio;
    const colW = Math.max(12, centerW * 0.052);
    const colTop = pedY + 8;
    const colH = groundY - baseStepH - colTop;
    const cg = ctx.createLinearGradient(colX, colTop, colX + colW, colTop);
    cg.addColorStop(0, shadeHex('#F8FAFC', dim));
    cg.addColorStop(0.55, shadeHex('#CBD5E1', dim));
    cg.addColorStop(1, shadeHex('#64748B', dim));
    ctx.fillStyle = cg;
    ctx.fillRect(colX, colTop, colW, colH);
    // Capital & plinth base
    ctx.fillStyle = shadeHex('#E2E8F0', dim);
    ctx.fillRect(colX - 4, colTop, colW + 8, 9);
    ctx.fillRect(colX - 4, groundY - baseStepH - 10, colW + 8, 10);
  }
  ctx.restore();

  drawLandscaping(ctx, leftX - 24, groundY, 1.0, 'cypress', nightFactor);
  drawLandscaping(ctx, rightX + wingW + 32, groundY, 1.0, 'cypress', nightFactor);

  return {
    signX: cx,
    signY: pedY + 4,
    signMaxW: centerW * 0.96,
    rooftopLogoY: domeBaseY - domeR - 95,
    facadeLogoY: pedY - pedH * 0.42,
    aboveDoorLogoX: cx,
    aboveDoorLogoY: groundY - baseStepH - doorH - 36,
    signOnRoof: false,
  };
}

/** 3. Creative Startup Loft Studio: Asymmetric Tall Brick Warehouse + Modern Cantilevered Glass Wing */
function renderStartupOffice(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const loftW = bW * 0.58;
  const glassW = bW * 0.44;
  const loftH = bH;
  const glassH = bH * 0.66;

  const loftX = cx - bW * 0.5;
  const glassX = loftX + loftW - 10;

  // Left 4-Story Exposed Brick Warehouse Loft
  draw3DVolume(ctx, loftX, groundY - loftH, loftW, loftH, 20, 12, config.facadeColor, 'brick', nightFactor, config.trimColor);

  // Rooftop Pergola & String Lights on Brick Loft
  ctx.save();
  const roofY = groundY - loftH;
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 3;
  ctx.strokeRect(loftX + 24, roofY - 34, loftW - 48, 34);
  // Warm festive rooftop string lights
  ctx.beginPath();
  ctx.moveTo(loftX + 24, roofY - 28);
  ctx.quadraticCurveTo(loftX + loftW * 0.5, roofY - 12, loftX + loftW - 24, roofY - 28);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const lx = loftX + 24 + (loftW - 48) * t;
    const ly = roofY - 28 + Math.sin(t * Math.PI) * 9;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Right 2-Story Modern Black-Steel Glass Studio Wing
  draw3DVolume(ctx, glassX, groundY - glassH, glassW, glassH, 22, 14, '#1E293B', 'glass-curtain', nightFactor, config.trimColor);

  // Warm timber overhang slab on glass studio roof
  ctx.save();
  ctx.fillStyle = '#92400E';
  ctx.fillRect(glassX - 8, groundY - glassH - 10, glassW + 22, 12);
  ctx.restore();

  // Brick Loft Arched Industrial Windows (rows 0..3, cols 0..3)
  const lobbyH = Math.max(94, loftH * 0.24);
  drawWindowGridInRect(dc, loftX + 6, roofY + 20, loftW - 12, loftH - lobbyH - 22, 0, 2, 0, 3, 'industrial-loft', 18, 12);
  drawRealisticWindow(dc, '3-0', loftX + 20, groundY - lobbyH + 14, loftW * 0.24, lobbyH - 26, 'industrial-loft', 30);
  drawRealisticWindow(dc, '3-3', loftX + loftW - 20 - loftW * 0.24, groundY - lobbyH + 14, loftW * 0.24, lobbyH - 26, 'industrial-loft', 33);

  // Glass Studio Panoramic Windows (rows 1..3, cols 4..5)
  drawWindowGridInRect(dc, glassX + 10, groundY - glassH + 16, glassW - 20, glassH - 28, 1, 3, 4, 5, 'modern-curtain', 14, 14);

  // Sliding Glass Main Entrance in Brick Loft Center
  const doorW = Math.min(115, loftW * 0.3);
  const doorH = Math.min(104, lobbyH - 10);
  drawRealisticDoor(dc, loftX + (loftW - doorW) * 0.5, groundY - doorH, doorW, doorH, 'glass-slide');

  drawLandscaping(ctx, loftX - 20, groundY, 0.9, 'bush', nightFactor);
  drawLandscaping(ctx, glassX + glassW + 24, groundY, 0.95, 'tree', nightFactor);

  return {
    signX: loftX + loftW * 0.5,
    signY: roofY - 78,
    signMaxW: loftW * 0.92,
    rooftopLogoY: roofY - 132,
    facadeLogoY: roofY + 40,
    aboveDoorLogoX: loftX + loftW * 0.5,
    aboveDoorLogoY: groundY - doorH - 42,
    signOnRoof: true,
  };
}

/** 4. Industrial Factory Plant: Twin Cylindrical Silos + Sawtooth Hall + Smokestacks + Cargo Bay + Office Wing */
function renderFactoryPlant(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor, time } = dc;
  const dim = 1 - nightFactor * 0.22;

  const siloAreaW = bW * 0.2;
  const hallW = bW * 0.54;
  const officeW = bW * 0.26;

  const startX = cx - bW * 0.5;
  const hallX = startX + siloAreaW - 8;
  const officeX = hallX + hallW - 6;

  const hallH = bH * 0.88;
  const officeH = bH * 0.72;

  // Tall Red/White Striped Smokestacks behind hall with gentle animated smoke puffs
  ctx.save();
  const stacks = [
    { x: hallX + hallW * 0.72, h: hallH + 120, w: 28 },
    { x: hallX + hallW * 0.84, h: hallH + 92, w: 22 },
  ];
  for (const st of stacks) {
    const sy = groundY - st.h;
    const sg = ctx.createLinearGradient(st.x, sy, st.x + st.w, sy);
    sg.addColorStop(0, shadeHex('#64748B', dim));
    sg.addColorStop(0.5, shadeHex('#94A3B8', dim));
    sg.addColorStop(1, shadeHex('#334155', dim));
    ctx.fillStyle = sg;
    ctx.fillRect(st.x, sy, st.w, st.h);
    // Aviation warning stripes
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(st.x, sy + 10, st.w, 10);
    ctx.fillRect(st.x, sy + 30, st.w, 10);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(st.x, sy + 20, st.w, 10);

    // Soft rising steam/smoke puffs
    for (let k = 0; k < 4; k++) {
      const phase = (time * 0.35 + k * 0.25) % 1;
      const px = st.x + st.w * 0.5 + phase * 58;
      const py = sy - 10 - phase * 72;
      const pr = 10 + phase * 22;
      ctx.fillStyle = `rgba(226, 232, 240, ${(0.28 * (1 - phase)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Left Twin Metallic Cylindrical Storage Silos
  ctx.save();
  const siloW = siloAreaW * 0.48;
  const siloH = bH * 0.96;
  for (let i = 0; i < 2; i++) {
    const sx = startX + i * (siloW + 6);
    const sy = groundY - siloH;
    const cg = ctx.createLinearGradient(sx, sy, sx + siloW, sy);
    cg.addColorStop(0, shadeHex('#CBD5E1', dim));
    cg.addColorStop(0.35, shadeHex('#F8FAFC', dim));
    cg.addColorStop(0.75, shadeHex('#64748B', dim));
    cg.addColorStop(1, shadeHex('#334155', dim));
    ctx.fillStyle = cg;
    ctx.fillRect(sx, sy, siloW, siloH);
    // Dome cap on silo
    ctx.beginPath();
    ctx.ellipse(sx + siloW * 0.5, sy, siloW * 0.5, 16, 0, Math.PI, 0);
    ctx.fill();
    // Steel horizontal hoops
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    for (let ry = sy + 28; ry < groundY - 12; ry += 36) {
      ctx.beginPath();
      ctx.moveTo(sx, ry);
      ctx.lineTo(sx + siloW, ry);
      ctx.stroke();
    }
  }
  // Overhead steel pipe bridge connecting silos to main factory hall
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(startX + siloW, groundY - siloH * 0.72);
  ctx.lineTo(hallX + 18, groundY - hallH * 0.72);
  ctx.stroke();
  ctx.restore();

  // Sawtooth Factory Skylight Roof on Main Hall
  ctx.save();
  const teeth = 4;
  const tw = hallW / teeth;
  const roofY = groundY - hallH;
  for (let i = 0; i < teeth; i++) {
    ctx.fillStyle = shadeHex(config.roofColor, dim);
    ctx.beginPath();
    ctx.moveTo(hallX + i * tw, roofY);
    ctx.lineTo(hallX + i * tw + tw * 0.22, roofY - 46);
    ctx.lineTo(hallX + (i + 1) * tw, roofY);
    ctx.closePath();
    ctx.fill();
    // Skylight glass pane on steep face
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hallX + i * tw + 2, roofY - 2);
    ctx.lineTo(hallX + i * tw + tw * 0.22, roofY - 44);
    ctx.stroke();
  }
  ctx.restore();

  // Main Corrugated Steel Manufacturing Hall
  draw3DVolume(ctx, hallX, roofY, hallW, hallH, 16, 10, config.facadeColor, 'corrugated', nightFactor, config.trimColor);

  // Right 2-Story Supervisor Office Wing
  draw3DVolume(ctx, officeX, groundY - officeH, officeW, officeH, 20, 12, shadeHex(config.facadeColor, 1.15), 'concrete', nightFactor, config.trimColor);

  // Upper Clerestory Factory Windows (row 0, cols 0..3) & Right Office Windows (rows 0..1, cols 4..5)
  drawWindowGridInRect(dc, hallX + 12, roofY + 18, hallW - 24, hallH * 0.34, 0, 0, 0, 3, 'industrial-loft', 14, 10);
  drawWindowGridInRect(dc, officeX + 8, groundY - officeH + 16, officeW - 16, officeH - 28, 0, 1, 4, 5, 'modern-curtain', 12, 14);
  // Lower side inspection windows on factory hall (row 1, cols 0 & 3)
  drawRealisticWindow(dc, '1-0', hallX + 20, groundY - hallH * 0.44, hallW * 0.16, hallH * 0.22, 'industrial-loft', 10);
  drawRealisticWindow(dc, '1-3', hallX + hallW - 20 - hallW * 0.16, groundY - hallH * 0.44, hallW * 0.16, hallH * 0.22, 'industrial-loft', 13);

  // Huge Rolling Steel Cargo Shutter Bay in Center of Hall
  const doorW = Math.min(200, hallW * 0.44);
  const doorH = Math.min(138, hallH * 0.48);
  drawRealisticDoor(dc, hallX + (hallW - doorW) * 0.5, groundY - doorH, doorW, doorH, 'cargo-roll');

  return {
    signX: hallX + hallW * 0.5,
    signY: roofY - 82,
    signMaxW: hallW * 0.9,
    rooftopLogoY: roofY - 134,
    facadeLogoY: roofY + 34,
    aboveDoorLogoX: hallX + hallW * 0.5,
    aboveDoorLogoY: groundY - doorH - 42,
    signOnRoof: true,
  };
}

/** 5. Corner Flagship Retail Store: Curved Glass Showroom + Striped Boutique Awnings + Upper Balcony Floor */
function renderRetailFlagship(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const dim = 1 - nightFactor * 0.2;
  const x = cx - bW * 0.5;
  const y = groundY - bH;

  // Main Limestone Boutique Structure
  draw3DVolume(ctx, x, y, bW, bH, 24, 14, config.facadeColor, 'stone', nightFactor, config.trimColor);

  // Ornate Rooftop Parapet Balustrade
  ctx.save();
  ctx.fillStyle = shadeHex(config.roofColor, dim);
  ctx.fillRect(x - 10, y - 22, bW + 20, 22);
  ctx.fillStyle = shadeHex(config.trimColor, dim);
  ctx.fillRect(x - 14, y - 28, bW + 28, 8);
  ctx.restore();

  const lowerH = bH * 0.52;
  const upperH = bH - lowerH;

  // Upper Floor Windows (row 0, cols 0..4) with mini iron balconies
  drawWindowGridInRect(dc, x + 16, y + 16, bW - 32, upperH - 28, 0, 0, 0, 4, 'arched-classic', 14, 12);

  // Street-Level Large Glass Display Showrooms (row 1, cols 0..1 on left, 3..4 on right)
  const doorW = Math.min(126, bW * 0.24);
  const doorH = Math.min(132, lowerH - 20);
  const doorX = cx - doorW * 0.5;
  const sideW = doorX - x - 26;

  drawWindowGridInRect(dc, x + 14, groundY - lowerH + 28, sideW, lowerH - 42, 1, 1, 0, 1, 'showroom', 6, 6);
  drawWindowGridInRect(dc, doorX + doorW + 12, groundY - lowerH + 28, sideW, lowerH - 42, 1, 1, 3, 4, 'showroom', 6, 6);

  // Striped Boutique Fabric Awning spanning storefront above displays & entrance
  ctx.save();
  const awningY = groundY - lowerH - 4;
  const awningH = 26;
  const stripes = 14;
  const sw = (bW + 16) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? shadeHex(config.trimColor, dim) : shadeHex('#F8FAFC', dim);
    ctx.beginPath();
    ctx.moveTo(x - 8 + i * sw, awningY);
    ctx.lineTo(x - 8 + (i + 1) * sw, awningY);
    ctx.lineTo(x - 8 + (i + 1) * sw, awningY + awningH);
    ctx.arc(x - 8 + (i + 0.5) * sw, awningY + awningH, sw * 0.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Grand Boutique Double Entrance Door
  drawRealisticDoor(dc, doorX, groundY - doorH, doorW, doorH, 'double-swing', { canopy: false });

  // Warm Vintage Streetlamp beside Flagship Store
  ctx.save();
  const lx = x - 34;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lx, groundY);
  ctx.lineTo(lx, groundY - 140);
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.shadowColor = '#FDE047';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(lx, groundY - 146, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawLandscaping(ctx, x + bW + 30, groundY, 0.9, 'bush', nightFactor);

  return {
    signX: cx,
    signY: y - 78,
    signMaxW: bW * 0.86,
    rooftopLogoY: y - 134,
    facadeLogoY: y + 40,
    aboveDoorLogoX: cx,
    aboveDoorLogoY: awningY - 34,
    signOnRoof: true,
  };
}

/** 6. Metro Brick Apartments: U-Shaped Multi-Bay Red Brick + Wrought-Iron Fire Escape + Rooftop Water Tower */
function renderCityApartment(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const dim = 1 - nightFactor * 0.22;

  const wingW = bW * 0.34;
  const midW = bW * 0.36;
  const leftX = cx - bW * 0.5;
  const midX = cx - midW * 0.5;
  const rightX = cx + bW * 0.5 - wingW;

  const wingH = bH;
  const midH = bH * 0.92;

  // Classic NYC/Urban Wooden Rooftop Water Tower on Steel Stilts (Right Roof)
  ctx.save();
  const wtX = rightX + wingW * 0.52;
  const wtBase = groundY - wingH;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wtX - 16, wtBase);
  ctx.lineTo(wtX - 10, wtBase - 34);
  ctx.moveTo(wtX + 16, wtBase);
  ctx.lineTo(wtX + 10, wtBase - 34);
  ctx.moveTo(wtX - 13, wtBase - 14);
  ctx.lineTo(wtX + 13, wtBase - 24);
  ctx.stroke();
  ctx.fillStyle = shadeHex('#78350F', dim);
  ctx.fillRect(wtX - 20, wtBase - 76, 40, 44);
  ctx.fillStyle = shadeHex('#451A03', dim);
  ctx.beginPath();
  ctx.moveTo(wtX - 23, wtBase - 76);
  ctx.lineTo(wtX, wtBase - 96);
  ctx.lineTo(wtX + 23, wtBase - 76);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Central Recessed Courtyard Block (drawn behind wings)
  draw3DVolume(ctx, midX, groundY - midH, midW, midH, 0, 0, shadeHex(config.facadeColor, 0.85), 'brick', nightFactor, config.trimColor);
  // Protruding Left & Right Brick Wings
  draw3DVolume(ctx, leftX, groundY - wingH, wingW, wingH, 12, 8, config.facadeColor, 'brick', nightFactor, config.trimColor);
  draw3DVolume(ctx, rightX, groundY - wingH, wingW, wingH, 22, 14, config.facadeColor, 'brick', nightFactor, config.trimColor);

  // Windows across 3 sections (5 floors x 5 cols)
  const lobbyH = Math.max(92, bH * 0.2);
  drawWindowGridInRect(dc, leftX + 6, groundY - wingH + 18, wingW - 12, wingH - 32, 0, 4, 0, 1, 'casement-house', 12, 12);
  drawWindowGridInRect(dc, midX + 8, groundY - midH + 18, midW - 16, midH - lobbyH - 20, 0, 3, 2, 2, 'casement-house', 24, 12);
  drawWindowGridInRect(dc, rightX + 6, groundY - wingH + 18, wingW - 12, wingH - 32, 0, 4, 3, 4, 'casement-house', 12, 12);

  // Authentic Zig-Zagging Black Wrought-Iron Fire Escape on Left Wing
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.4;
  for (let fl = 0; fl < 4; fl++) {
    const fy = groundY - wingH + 20 + (fl + 1) * ((wingH - 32) / 5);
    // Balcony platform & railing
    ctx.strokeRect(leftX + 12, fy - 14, wingW - 24, 14);
    for (let rx = leftX + 18; rx < leftX + wingW - 14; rx += 9) {
      ctx.beginPath();
      ctx.moveTo(rx, fy - 14);
      ctx.lineTo(rx, fy);
      ctx.stroke();
    }
    // Diagonal iron stairs to floor below
    if (fl < 3) {
      const nextFy = fy + (wingH - 32) / 5;
      ctx.beginPath();
      ctx.moveTo(leftX + (fl % 2 === 0 ? 22 : wingW - 22), fy);
      ctx.lineTo(leftX + (fl % 2 === 0 ? wingW - 26 : 26), nextFy - 14);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Recessed Stoop & Double Lobby Entrance Door
  const doorW = Math.min(104, midW * 0.56);
  const doorH = Math.min(104, lobbyH - 8);
  drawRealisticDoor(dc, cx - doorW * 0.5, groundY - doorH, doorW, doorH, 'double-swing');

  drawLandscaping(ctx, leftX - 20, groundY, 0.9, 'tree', nightFactor);

  return {
    signX: cx,
    signY: groundY - wingH - 58,
    signMaxW: bW * 0.85,
    rooftopLogoY: groundY - wingH - 114,
    facadeLogoY: groundY - midH + 38,
    aboveDoorLogoX: cx,
    aboveDoorLogoY: groundY - doorH - 42,
    signOnRoof: true,
  };
}

/** 7. Sky-Garden Residences: Staggered Cantilevered Luxury Condo with Green Sky Terraces & Cedar Soffits */
function renderLuxuryCondo(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const floorH = bH / 5.4;
  const podiumH = floorH * 1.4;

  // Ground Podium Base (Full Width)
  const podX = cx - bW * 0.5;
  draw3DVolume(ctx, podX, groundY - podiumH, bW, podiumH, 24, 14, shadeHex(config.roofColor, 1.15), 'concrete', nightFactor, config.trimColor);

  // Staggered / Terraced Upper Floors (wider bottom -> setback sky gardens -> cantilevered penthouse!)
  const floorSpecs = [
    { r: 3, xOff: -0.46, wFrac: 0.92, terrace: false },
    { r: 2, xOff: -0.42, wFrac: 0.88, terrace: true },
    { r: 1, xOff: -0.34, wFrac: 0.78, terrace: true },
    { r: 0, xOff: -0.38, wFrac: 0.72, terrace: false }, // Cantilevered penthouse!
  ];

  floorSpecs.forEach((fs, idx) => {
    const fy = groundY - podiumH - (idx + 1) * floorH;
    const fx = cx + bW * fs.xOff;
    const fw = bW * fs.wFrac;

    // Warm cedar wood soffit ceiling under overhanging slab
    ctx.save();
    ctx.fillStyle = '#92400E';
    ctx.fillRect(fx - 8, fy + floorH - 7, fw + 16, 7);
    ctx.restore();

    draw3DVolume(ctx, fx, fy, fw, floorH, 22, 13, config.facadeColor, 'concrete', nightFactor, config.trimColor);

    // Panoramic glass balcony windows on this floor
    drawWindowGridInRect(dc, fx + 8, fy + 10, fw - 16, floorH - 18, fs.r, fs.r, 0, 3, 'balcony-glass', 12, 6);

    // Lush green sky-garden shrubs on setback terrace edge!
    if (fs.terrace) {
      drawLandscaping(ctx, fx - 14, fy + floorH, 0.65, 'bush', nightFactor);
      drawLandscaping(ctx, fx + fw + 10, fy + floorH, 0.6, 'bush', nightFactor);
    }
  });

  // Ground Lobby Glass Showrooms (row 4, cols 0 & 3) + Glass Sliding Entrance
  const doorW = Math.min(120, bW * 0.28);
  const doorH = Math.min(104, podiumH - 14);
  drawRealisticWindow(dc, '4-0', podX + 18, groundY - podiumH + 22, bW * 0.24, podiumH - 36, 'showroom', 40);
  drawRealisticWindow(dc, '4-3', podX + bW - 18 - bW * 0.24, groundY - podiumH + 22, bW * 0.24, podiumH - 36, 'showroom', 43);
  drawRealisticDoor(dc, cx - doorW * 0.5, groundY - doorH, doorW, doorH, 'glass-slide');

  const topY = groundY - podiumH - 4 * floorH;
  drawLandscaping(ctx, podX - 24, groundY, 1.0, 'tree', nightFactor);
  drawLandscaping(ctx, podX + bW + 30, groundY, 0.9, 'cypress', nightFactor);

  return {
    signX: cx,
    signY: topY - 62,
    signMaxW: bW * 0.78,
    rooftopLogoY: topY - 118,
    facadeLogoY: topY + 26,
    aboveDoorLogoX: cx,
    aboveDoorLogoY: groundY - doorH - 40,
    signOnRoof: true,
  };
}

/** 8. Parisian Mansard Limestone Block: Steep Slate Mansard Roof + Ornate Dormers + Continuous Iron Balconies */
function renderClassicFlat(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const dim = 1 - nightFactor * 0.2;

  const mansardH = Math.min(115, bH * 0.24);
  const bodyH = bH - mansardH;
  const x = cx - bW * 0.5;
  const bodyY = groundY - bodyH;
  const roofTopY = bodyY - mansardH;

  // Main Limestone Body
  draw3DVolume(ctx, x, bodyY, bW, bodyH, 22, 14, config.facadeColor, 'stone', nightFactor, config.trimColor);

  // Steep Slate-Blue Parisian Mansard Roof with 3D Right Return
  ctx.save();
  const mansG = ctx.createLinearGradient(x, roofTopY, x, bodyY);
  mansG.addColorStop(0, shadeHex(config.roofColor, 1.15 * dim));
  mansG.addColorStop(1, shadeHex(config.roofColor, 0.72 * dim));
  ctx.fillStyle = mansG;
  ctx.beginPath();
  ctx.moveTo(x - 10, bodyY + 2);
  ctx.lineTo(x + 28, roofTopY);
  ctx.lineTo(x + bW - 28, roofTopY);
  ctx.lineTo(x + bW + 10, bodyY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(2,6,23,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Slate tile courses + ornamental gold/brass roof cresting
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  for (let sy = roofTopY + 18; sy < bodyY; sy += 16) {
    ctx.beginPath();
    ctx.moveTo(x + 12, sy);
    ctx.lineTo(x + bW - 12, sy);
    ctx.stroke();
  }
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 28, roofTopY - 6);
  ctx.lineTo(x + bW - 28, roofTopY - 6);
  ctx.stroke();
  ctx.restore();

  // Row 0: 5 Ornate Dormer Windows embedded inside the Mansard Roof!
  drawWindowGridInRect(dc, x + 36, roofTopY + 14, bW - 72, mansardH - 22, 0, 0, 0, 4, 'arched-classic', 12, 8);

  // Rows 1..2: Tall Haussmann French Windows across limestone body
  const lobbyH = Math.max(96, bodyH * 0.28);
  drawWindowGridInRect(dc, x + 14, bodyY + 16, bW - 28, bodyH - lobbyH - 22, 1, 2, 0, 4, 'arched-classic', 16, 14);

  // Continuous Ornate Wrought-Iron Parisian Balcony along 2nd Floor
  ctx.save();
  const balcY = bodyY + 16 + (bodyH - lobbyH - 22) * 0.46;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x - 6, balcY + 18, bW + 12, 5);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x - 4, balcY, bW + 8, 18);
  for (let bx = x + 4; bx < x + bW; bx += 12) {
    ctx.beginPath();
    ctx.moveTo(bx, balcY);
    ctx.lineTo(bx, balcY + 18);
    ctx.stroke();
  }
  ctx.restore();

  // Ground Arcade Windows (row 3, cols 0,1 & 3,4) + Grand Arched Carriage Entrance
  const doorW = Math.min(116, bW * 0.24);
  const doorH = Math.min(112, lobbyH - 12);
  drawRealisticWindow(dc, '3-0', x + 22, groundY - lobbyH + 18, bW * 0.14, lobbyH - 30, 'arched-classic', 30);
  drawRealisticWindow(dc, '3-1', x + 22 + bW * 0.17, groundY - lobbyH + 18, bW * 0.14, lobbyH - 30, 'arched-classic', 31);
  drawRealisticWindow(dc, '3-3', x + bW - 22 - bW * 0.31, groundY - lobbyH + 18, bW * 0.14, lobbyH - 30, 'arched-classic', 33);
  drawRealisticWindow(dc, '3-4', x + bW - 22 - bW * 0.14, groundY - lobbyH + 18, bW * 0.14, lobbyH - 30, 'arched-classic', 34);
  drawRealisticDoor(dc, cx - doorW * 0.5, groundY - doorH, doorW, doorH, 'double-swing', { arched: true, canopy: false });

  return {
    signX: cx,
    signY: roofTopY - 62,
    signMaxW: bW * 0.76,
    rooftopLogoY: roofTopY - 118,
    facadeLogoY: bodyY + 12,
    aboveDoorLogoX: cx,
    aboveDoorLogoY: groundY - doorH - 36,
    signOnRoof: true,
  };
}

/** 9. Grand Resort Hotel: Soaring Central Arched Tower + Symmetrical Side Wings + Porte-Cochère Drop-Off Canopy */
function renderHotelPlaza(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor } = dc;
  const dim = 1 - nightFactor * 0.22;

  const wingW = bW * 0.29;
  const towerW = bW * 0.46;
  const wingH = bH * 0.66;
  const towerH = bH;

  const leftX = cx - bW * 0.5;
  const towerX = cx - towerW * 0.5;
  const rightX = cx + bW * 0.5 - wingW;

  // Left & Right 3-Story Symmetrical Guestroom Wings
  draw3DVolume(ctx, leftX, groundY - wingH, wingW, wingH, 0, 0, shadeHex(config.facadeColor, 0.95), 'stone', nightFactor, config.trimColor);
  draw3DVolume(ctx, rightX, groundY - wingH, wingW, wingH, 22, 14, shadeHex(config.facadeColor, 0.95), 'stone', nightFactor, config.trimColor);

  // Majestic 5-Story Central Hotel Tower
  draw3DVolume(ctx, towerX, groundY - towerH, towerW, towerH, 24, 15, config.facadeColor, 'stone', nightFactor, config.trimColor);

  // Golden Crown Pediment & Illuminated Spire on Central Tower
  ctx.save();
  const topY = groundY - towerH;
  ctx.fillStyle = shadeHex(config.roofColor, dim);
  ctx.fillRect(towerX + towerW * 0.14, topY - 26, towerW * 0.72, 26);
  ctx.fillStyle = config.trimColor;
  ctx.fillRect(towerX + towerW * 0.28, topY - 42, towerW * 0.44, 16);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, topY - 42);
  ctx.lineTo(cx, topY - 82);
  ctx.stroke();
  ctx.restore();

  // Windows: Left Wing (rows 2..4, cols 0..1), Central Tower (rows 0..3, cols 2..3), Right Wing (rows 2..4, cols 4..5)
  const lobbyH = Math.max(108, towerH * 0.24);
  drawWindowGridInRect(dc, leftX + 8, groundY - wingH + 16, wingW - 18, wingH - 28, 2, 4, 0, 1, 'arched-classic', 12, 12);
  drawWindowGridInRect(dc, towerX + 14, topY + 20, towerW - 28, towerH - lobbyH - 24, 0, 3, 2, 3, 'arched-classic', 18, 12);
  drawWindowGridInRect(dc, rightX + 10, groundY - wingH + 16, wingW - 18, wingH - 28, 2, 4, 4, 5, 'arched-classic', 12, 12);

  // Grand Extending Porte-Cochère Entrance Canopy + Red Carpet Runner
  const canopyW = towerW * 0.86;
  const canopyH = 20;
  const canopyY = groundY - lobbyH + 10;
  ctx.save();
  // Red carpet runner
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.moveTo(cx - 42, groundY);
  ctx.lineTo(cx + 42, groundY);
  ctx.lineTo(cx + 58, groundY + 14);
  ctx.lineTo(cx - 58, groundY + 14);
  ctx.closePath();
  ctx.fill();
  // Golden canopy pillars
  ctx.fillStyle = config.trimColor;
  ctx.fillRect(cx - canopyW * 0.46, canopyY + canopyH, 10, lobbyH - canopyH - 10);
  ctx.fillRect(cx + canopyW * 0.46 - 10, canopyY + canopyH, 10, lobbyH - canopyH - 10);
  // Canopy fascia
  ctx.fillStyle = shadeHex(config.roofColor, 1.1 * dim);
  ctx.strokeStyle = config.trimColor;
  ctx.lineWidth = 2.5;
  ctx.fillRect(cx - canopyW * 0.5, canopyY, canopyW, canopyH);
  ctx.strokeRect(cx - canopyW * 0.5, canopyY, canopyW, canopyH);
  ctx.restore();

  // Grand Sliding Glass Hotel Lobby Door
  const doorW = Math.min(130, towerW * 0.42);
  const doorH = Math.min(98, lobbyH - canopyH - 14);
  drawRealisticDoor(dc, cx - doorW * 0.5, groundY - doorH, doorW, doorH, 'glass-slide', { canopy: false });

  drawLandscaping(ctx, leftX - 24, groundY, 1.05, 'cypress', nightFactor);
  drawLandscaping(ctx, rightX + wingW + 30, groundY, 1.05, 'cypress', nightFactor);

  return {
    signX: cx,
    signY: topY - 82,
    signMaxW: towerW * 1.12,
    rooftopLogoY: topY - 138,
    facadeLogoY: topY + 46,
    aboveDoorLogoX: cx,
    aboveDoorLogoY: canopyY - 34,
    signOnRoof: true,
  };
}

/** 10. Suburban Family House & Attached Garage: Pitched Shingled Roof + Attic Dormer + Veranda Porch + Side Garage */
function renderSuburbanHouse(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, evalState, nightFactor } = dc;
  const dim = 1 - nightFactor * 0.2;

  const mainW = bW * 0.62;
  const garageW = bW * 0.38;
  const mainH = bH * 0.72;
  const garageH = bH * 0.52;
  const roofH = Math.min(132, bH * 0.44);

  const mainX = cx - bW * 0.5;
  const garageX = mainX + mainW - 6;
  const mainTopY = groundY - mainH;
  const garageTopY = groundY - garageH;

  // Brick Chimney rising out of Main Roof
  ctx.save();
  ctx.fillStyle = shadeHex('#9A3412', dim);
  ctx.fillRect(mainX + mainW * 0.74, mainTopY - roofH * 0.92, 34, roofH * 0.92);
  ctx.fillStyle = shadeHex('#CBD5E1', dim);
  ctx.fillRect(mainX + mainW * 0.74 - 4, mainTopY - roofH * 0.92 - 6, 42, 8);
  ctx.restore();

  // Attached Right-Side Garage with Pitched Gable Roof
  draw3DVolume(ctx, garageX, garageTopY, garageW, garageH, 20, 12, shadeHex(config.facadeColor, 0.95), 'siding', nightFactor);
  ctx.save();
  ctx.fillStyle = shadeHex(config.roofColor, dim);
  ctx.beginPath();
  ctx.moveTo(garageX - 8, garageTopY + 4);
  ctx.lineTo(garageX + garageW * 0.5, garageTopY - 56);
  ctx.lineTo(garageX + garageW + 18, garageTopY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(2,6,23,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Animated Garage Door (opens smoothly along with doorProgress!)
  const gdW = garageW * 0.76;
  const gdH = garageH * 0.72;
  const gdX = garageX + (garageW - gdW) * 0.5;
  const gdY = groundY - gdH;
  // Warm lit garage interior
  ctx.fillStyle = rgbaHex(config.windowGlowColor, 0.85);
  ctx.fillRect(gdX, gdY, gdW, gdH);
  // Lifting sectional paneled garage door
  const liftedH = gdH * (1 - evalState.doorProgress * 0.72);
  ctx.fillStyle = shadeHex('#F8FAFC', dim);
  ctx.fillRect(gdX, gdY, gdW, liftedH);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.6;
  for (let py = gdY + 18; py < gdY + liftedH; py += 20) {
    ctx.beginPath();
    ctx.moveTo(gdX, py);
    ctx.lineTo(gdX + gdW, py);
    ctx.stroke();
  }
  ctx.strokeStyle = config.trimColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(gdX, gdY, gdW, gdH);
  ctx.restore();

  // Main 2-Story Clapboard Family Home
  draw3DVolume(ctx, mainX, mainTopY, mainW, mainH, 12, 8, config.facadeColor, 'siding', nightFactor);

  // Shingled Pitched Roof with Overhanging Eaves
  ctx.save();
  const roofG = ctx.createLinearGradient(mainX, mainTopY - roofH, mainX, mainTopY);
  roofG.addColorStop(0, shadeHex(config.roofColor, 1.15 * dim));
  roofG.addColorStop(1, shadeHex(config.roofColor, 0.72 * dim));
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.moveTo(mainX - 28, mainTopY + 8);
  ctx.lineTo(mainX + mainW * 0.5, mainTopY - roofH);
  ctx.lineTo(mainX + mainW + 24, mainTopY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(2,6,23,0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Subtle horizontal shingle rows on roof
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    const ry = mainTopY - roofH * (1 - t);
    const halfSpan = (mainW * 0.5 + 24) * t;
    ctx.beginPath();
    ctx.moveTo(mainX + mainW * 0.5 - halfSpan, ry);
    ctx.lineTo(mainX + mainW * 0.5 + halfSpan, ry);
    ctx.stroke();
  }

  // Cute Attic Dormer Window popping out of Roof!
  const dormW = 54;
  const dormH = 48;
  const dormX = mainX + mainW * 0.5 - dormW * 0.5;
  const dormY = mainTopY - roofH * 0.54;
  ctx.fillStyle = shadeHex(config.facadeColor, dim);
  ctx.fillRect(dormX, dormY, dormW, dormH);
  ctx.fillStyle = shadeHex(config.roofColor, 0.9 * dim);
  ctx.beginPath();
  ctx.moveTo(dormX - 10, dormY + 2);
  ctx.lineTo(dormX + dormW * 0.5, dormY - 22);
  ctx.lineTo(dormX + dormW + 10, dormY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Attic dormer window mapped to "0-3"
  drawRealisticWindow(dc, '0-3', dormX + 10, dormY + 8, dormW - 20, dormH - 14, 'casement-house', 3);

  // Upper Floor Bedroom Windows (row 0, cols 0..2)
  drawWindowGridInRect(dc, mainX + 18, mainTopY + 16, mainW - 36, mainH * 0.4, 0, 0, 0, 2, 'casement-house', 16, 10);

  // Ground Floor Living Windows (row 1, cols 0, 2) + Garage Upper Window (row 1, col 3)
  const porchH = mainH * 0.48;
  const porchY = groundY - porchH;
  const porchWinPadY = Math.min(20, porchH * 0.2);
  const porchWinH = Math.max(10, porchH - porchWinPadY * 2);
  drawRealisticWindow(dc, '1-0', mainX + 26, porchY + porchWinPadY, Math.max(10, mainW * 0.21), porchWinH, 'casement-house', 10);
  drawRealisticWindow(dc, '1-2', mainX + mainW - 26 - mainW * 0.21, porchY + porchWinPadY, Math.max(10, mainW * 0.21), porchWinH, 'casement-house', 12);
  drawRealisticWindow(dc, '1-1', garageX + garageW * 0.34, garageTopY - 36, Math.max(10, garageW * 0.32), 26, 'casement-house', 11);

  // Front Porch Veranda Roof, White Timber Columns & Front Oak Door
  const doorW = Math.min(72, mainW * 0.2);
  const doorH = Math.min(96, porchH - 18);
  drawRealisticDoor(dc, mainX + (mainW - doorW) * 0.5, groundY - doorH - 10, doorW, doorH, 'single-swing', { canopy: false });

  ctx.save();
  // Porch overhanging awning roof
  ctx.fillStyle = shadeHex(config.roofColor, 0.9 * dim);
  ctx.fillRect(mainX - 10, porchY - 8, mainW + 18, 12);
  // White porch columns & wooden railing
  ctx.fillStyle = shadeHex('#F8FAFC', dim);
  [mainX + 6, mainX + mainW * 0.33, mainX + mainW * 0.67, mainX + mainW - 14].forEach((px) => {
    ctx.fillRect(px, porchY + 4, 8, porchH - 14);
  });
  ctx.fillRect(mainX - 4, groundY - 12, mainW + 8, 12);
  ctx.restore();

  drawLandscaping(ctx, mainX - 28, groundY, 1.1, 'tree', nightFactor);
  drawLandscaping(ctx, garageX + garageW + 28, groundY, 0.9, 'bush', nightFactor);

  return {
    signX: mainX + mainW * 0.5,
    signY: porchY - 22,
    signMaxW: mainW * 0.72,
    rooftopLogoY: mainTopY - roofH - 44,
    facadeLogoY: mainTopY + 26,
    aboveDoorLogoX: mainX + mainW * 0.5,
    aboveDoorLogoY: porchY - 38,
    signOnRoof: false,
  };
}

/** 11. Cantilevered Luxury Glass Villa: Wide Horizontal Concrete Overhang + Teak Cladding + Reflecting Pool */
function renderModernVilla(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor, time } = dc;
  const dim = 1 - nightFactor * 0.2;

  const lowerW = bW * 0.78;
  const upperW = bW * 0.88;
  const lowerH = bH * 0.48;
  const upperH = bH * 0.46;

  const lowerX = cx - bW * 0.34;
  const upperX = cx - bW * 0.5;
  const lowerY = groundY - lowerH;
  const upperY = lowerY - upperH;

  // Ground Floor Warm Teak-Wood & Concrete Base (Right-Shifted so Upper Volume Cantilevers Left!)
  draw3DVolume(ctx, lowerX, lowerY, lowerW, lowerH, 24, 14, config.trimColor, 'timber', nightFactor);

  // Sleek steel support post under cantilevered left deck
  ctx.save();
  ctx.fillStyle = '#334155';
  ctx.fillRect(upperX + 24, lowerY, 10, lowerH);
  ctx.restore();

  // Cantilevered Upper Bright White Architectural Concrete Box
  draw3DVolume(ctx, upperX, upperY, upperW, upperH, 26, 15, config.facadeColor, 'concrete', nightFactor, config.roofColor);

  // Thick Architectural Overhanging Roof Fascia Slab + Recessed LED Strip
  ctx.save();
  ctx.fillStyle = shadeHex(config.facadeColor, 1.06 * dim);
  ctx.fillRect(upperX - 18, upperY - 14, upperW + 34, 16);
  ctx.fillStyle = rgbaHex(config.windowGlowColor, 0.75);
  ctx.fillRect(upperX - 12, upperY + 2, upperW + 22, 3);
  // Rooftop glass balustrade terrace
  ctx.fillStyle = 'rgba(186, 230, 253, 0.2)';
  ctx.fillRect(upperX + 18, upperY - 40, upperW - 36, 26);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(upperX + 18, upperY - 40, upperW - 36, 26);
  ctx.restore();

  // Upper Floor Panoramic Frameless Glass Walls (row 0, cols 0..3)
  drawWindowGridInRect(dc, upperX + 16, upperY + 14, upperW - 32, upperH - 26, 0, 0, 0, 3, 'modern-curtain', 12, 6);

  // Ground Floor Panoramic Living Windows (row 1, cols 0..1 & 3) + Frameless Glass Sliding Entrance
  const doorW = Math.min(138, lowerW * 0.28);
  const doorH = Math.min(116, lowerH - 14);
  const doorX = lowerX + lowerW * 0.44;
  drawWindowGridInRect(dc, lowerX + 16, lowerY + 16, doorX - lowerX - 28, lowerH - 28, 1, 1, 0, 1, 'modern-curtain', 6, 4);
  drawRealisticWindow(dc, '1-2', doorX + doorW + 14, lowerY + 16, lowerW * 0.14, lowerH - 28, 'modern-curtain', 12);
  drawRealisticWindow(dc, '1-3', doorX + doorW + 24 + lowerW * 0.14, lowerY + 16, lowerW * 0.14, lowerH - 28, 'modern-curtain', 13);
  drawRealisticDoor(dc, doorX, groundY - doorH, doorW, doorH, 'glass-slide', { canopy: false });

  // Shimmering Turquoise Infinity Reflecting Pool along Left Front Yard
  ctx.save();
  const poolW = bW * 0.46;
  const poolX = upperX - 10;
  const poolG = ctx.createLinearGradient(poolX, groundY - 4, poolX, groundY + 16);
  poolG.addColorStop(0, '#06B6D4');
  poolG.addColorStop(0.5, '#0EA5E9');
  poolG.addColorStop(1, '#0369A1');
  ctx.fillStyle = poolG;
  ctx.beginPath();
  ctx.roundRect(poolX, groundY - 2, poolW, 18, 4);
  ctx.fill();
  // Animated water shimmer ripples
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const sx = poolX + 24 + ((i * 78 + time * 18) % (poolW - 56));
    const sy = groundY + 4 + (i % 2) * 6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 26, sy);
    ctx.stroke();
  }
  ctx.restore();

  drawLandscaping(ctx, upperX - 24, groundY, 0.9, 'cypress', nightFactor);
  drawLandscaping(ctx, lowerX + lowerW + 30, groundY, 1.0, 'tree', nightFactor);

  return {
    signX: upperX + upperW * 0.5,
    signY: upperY - 76,
    signMaxW: upperW * 0.72,
    rooftopLogoY: upperY - 130,
    facadeLogoY: upperY + 24,
    aboveDoorLogoX: doorX + doorW * 0.5,
    aboveDoorLogoY: lowerY - 22,
    signOnRoof: true,
  };
}

/** 12. Stone Countryside Cottage: Cross-Gable Steep Roof + Cobblestone Masonry + Stone Chimney + Smoke + Picket Fence */
function renderCozyCottage(dc: DrawContext): StructureAnchors {
  const { ctx, cx, groundY, bW, bH, config, nightFactor, time } = dc;
  const dim = 1 - nightFactor * 0.2;

  const bodyW = bW * 0.78;
  const bodyH = bH * 0.62;
  const roofH = bH * 0.56;
  const x = cx - bodyW * 0.5;
  const topY = groundY - bodyH;

  // Tapered Fieldstone Chimney on Left + Animated Cozy Fireplace Smoke
  ctx.save();
  const chimX = x + bodyW * 0.14;
  ctx.fillStyle = shadeHex('#78716C', dim);
  ctx.beginPath();
  ctx.moveTo(chimX - 16, topY + 24);
  ctx.lineTo(chimX - 10, topY - roofH - 22);
  ctx.lineTo(chimX + 18, topY - roofH - 22);
  ctx.lineTo(chimX + 24, topY + 24);
  ctx.closePath();
  ctx.fill();
  for (let k = 0; k < 4; k++) {
    const phase = (time * 0.3 + k * 0.25) % 1;
    ctx.fillStyle = `rgba(241, 245, 249, ${(0.3 * (1 - phase)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(chimX + 4 + phase * 34, topY - roofH - 30 - phase * 58, 7 + phase * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Cobblestone Main Cottage Body
  draw3DVolume(ctx, x, topY, bodyW, bodyH, 18, 12, config.facadeColor, 'cobblestone', nightFactor);

  // Steep Storybook Cross-Gable Roof
  ctx.save();
  const rg = ctx.createLinearGradient(x, topY - roofH, x, topY);
  rg.addColorStop(0, shadeHex(config.roofColor, 1.2 * dim));
  rg.addColorStop(1, shadeHex(config.roofColor, 0.72 * dim));
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(x - 34, topY + 18);
  ctx.lineTo(cx, topY - roofH);
  ctx.lineTo(x + bodyW + 34, topY + 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(2,6,23,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Half-Timbered Tudor Center Gable Pop-Out
  const gabW = bodyW * 0.46;
  ctx.fillStyle = shadeHex('#FEF3C7', dim);
  ctx.beginPath();
  ctx.moveTo(cx - gabW * 0.5, topY + 6);
  ctx.lineTo(cx, topY - roofH * 0.72);
  ctx.lineTo(cx + gabW * 0.5, topY + 6);
  ctx.closePath();
  ctx.fill();
  // Dark oak Tudor beams across gable
  ctx.strokeStyle = shadeHex(config.trimColor, dim);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, topY - roofH * 0.7);
  ctx.lineTo(cx, topY + 6);
  ctx.moveTo(cx - gabW * 0.25, topY - roofH * 0.34);
  ctx.lineTo(cx + gabW * 0.25, topY - roofH * 0.34);
  ctx.stroke();
  ctx.restore();

  // Attic Tudor Gable Window (row 0, col 1) + Side Dormer Windows (row 0, cols 0 & 2)
  drawRealisticWindow(dc, '0-1', cx - 22, topY - roofH * 0.38, 44, 42, 'arched-classic', 1);
  drawRealisticWindow(dc, '0-0', x + 26, topY - 12, 42, 42, 'casement-house', 0);
  drawRealisticWindow(dc, '0-2', x + bodyW - 68, topY - 12, 42, 42, 'casement-house', 2);

  // Ground Floor Casement Windows with Flower Boxes (row 1, cols 0 & 2)
  const lwY = topY + bodyH * 0.26;
  const lwH = bodyH * 0.44;
  const lwW = bodyW * 0.2;
  drawRealisticWindow(dc, '1-0', x + 26, lwY, lwW, lwH, 'casement-house', 10);
  drawRealisticWindow(dc, '1-2', x + bodyW - 26 - lwW, lwY, lwW, lwH, 'casement-house', 12);

  // Wooden Flower Boxes beneath Ground Windows
  ctx.save();
  [x + 22, x + bodyW - 30 - lwW].forEach((fx) => {
    ctx.fillStyle = shadeHex('#78350F', dim);
    ctx.fillRect(fx, lwY + lwH + 3, lwW + 8, 10);
    ctx.fillStyle = '#15803D';
    ctx.fillRect(fx + 2, lwY + lwH - 3, lwW + 4, 6);
    ['#F43F5E', '#FACC15', '#FB7185'].forEach((flc, idx) => {
      ctx.fillStyle = flc;
      ctx.beginPath();
      ctx.arc(fx + 10 + idx * (lwW * 0.36), lwY + lwH - 4, 3.8, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  ctx.restore();

  // Arched Oak Storybook Front Door
  const doorW = Math.min(76, bodyW * 0.22);
  const doorH = Math.min(102, bodyH * 0.68);
  drawRealisticDoor(dc, cx - doorW * 0.5, groundY - doorH, doorW, doorH, 'single-swing', { arched: true, canopy: false });

  // Charming White Picket Fence flanking Cottage
  ctx.save();
  ctx.fillStyle = shadeHex('#F8FAFC', dim);
  const drawFence = (fx: number, fw: number) => {
    ctx.fillRect(fx, groundY - 26, fw, 4);
    ctx.fillRect(fx, groundY - 12, fw, 4);
    for (let px = fx; px < fx + fw; px += 12) {
      ctx.fillRect(px, groundY - 34, 6, 34);
    }
  };
  drawFence(x - 68, 62);
  drawFence(x + bodyW + 14, 62);
  ctx.restore();

  drawLandscaping(ctx, x - 54, groundY, 1.1, 'tree', nightFactor);
  drawLandscaping(ctx, x + bodyW + 64, groundY, 0.9, 'bush', nightFactor);

  return {
    signX: cx,
    signY: topY + 24,
    signMaxW: bodyW * 0.62,
    rooftopLogoY: topY - roofH - 42,
    facadeLogoY: topY - roofH * 0.14,
    aboveDoorLogoX: cx,
    aboveDoorLogoY: groundY - doorH - 34,
    signOnRoof: false,
  };
}

// ==================== REALISTIC SKY, ATMOSPHERE & BACKGROUND RENDERER ====================

function drawBuildingBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: BuildingStudioConfig,
  time: number,
  nightBlend: number,
  bgImage?: HTMLImageElement | null
) {
  // 100% Clean Alpha Transparency when Background Removed!
  if (config.bgMode === 'transparent') return;

  if (config.bgMode === 'image' && bgImage) {
    const sw = bgImage.naturalWidth || w;
    const sh = bgImage.naturalHeight || h;
    const sc = Math.max(w / sw, h / sh);
    const dw = sw * sc;
    const dh = sh * sc;
    ctx.drawImage(bgImage, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
    return;
  }

  if (config.bgMode === 'green') {
    ctx.fillStyle = '#00B140';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (config.bgMode === 'solid') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  const useDayToNight = config.mode === 'timeline' && config.timelinePreset === 'day-to-night';
  const effectiveNight = useDayToNight
    ? nightBlend
    : config.bgMode === 'night'
    ? 1
    : config.bgMode === 'day'
    ? 0
    : 0.45;

  if (!useDayToNight && config.bgMode === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1E1B4B');
    g.addColorStop(0.38, '#7C2D12');
    g.addColorStop(0.68, '#EA580C');
    g.addColorStop(0.88, '#FBBF24');
    g.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Warm setting sun glow near horizon
    const sunR0 = Math.max(1, Math.min(12, w * 0.04));
    const sunR1 = Math.max(sunR0 + 4, w * 0.28);
    const sunG = ctx.createRadialGradient(w * 0.22, h * 0.68, sunR0, w * 0.22, h * 0.68, sunR1);
    sunG.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
    sunG.addColorStop(0.3, 'rgba(251, 146, 60, 0.42)');
    sunG.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Rich realistic daylight sky
    const dayG = ctx.createLinearGradient(0, 0, 0, h);
    dayG.addColorStop(0, '#1D4ED8');
    dayG.addColorStop(0.45, '#60A5FA');
    dayG.addColorStop(0.82, '#BAE6FD');
    dayG.addColorStop(1, '#F0F9FF');
    ctx.fillStyle = dayG;
    ctx.fillRect(0, 0, w, h);

    // Blend realistic twilight/night sky smoothly
    if (effectiveNight > 0.01) {
      ctx.save();
      ctx.globalAlpha = effectiveNight;
      const nightG = ctx.createLinearGradient(0, 0, 0, h);
      nightG.addColorStop(0, '#020617');
      nightG.addColorStop(0.5, '#0F172A');
      nightG.addColorStop(0.82, '#1E293B');
      nightG.addColorStop(1, '#334155');
      ctx.fillStyle = nightG;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // Layered realistic clouds during day & sunset
  if (effectiveNight < 0.72) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.58 * (1 - effectiveNight)).toFixed(2)})`;
    for (let i = 0; i < 5; i++) {
      const cx = (((i * 440 + time * (10 + i * 2.5)) % (w + 360)) - 180);
      const cy = h * (0.12 + (i % 3) * 0.09);
      const r = 42 + (i % 2) * 20;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.65, cy - r * 0.25, r * 0.92, 0, Math.PI * 2);
      ctx.arc(cx + r * 1.45, cy - r * 0.1, r * 0.78, 0, Math.PI * 2);
      ctx.arc(cx + r * 2.05, cy + r * 0.08, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Twinkling stars + atmospheric glowing moon at night
  if (effectiveNight > 0.25) {
    ctx.save();
    for (let i = 0; i < 65; i++) {
      const sx = (((i * 193 + 37) % 980) / 980) * w;
      const sy = (((i * 89 + 23) % 520) / 1000) * h;
      const tw = (0.3 + 0.7 * Math.abs(Math.sin(time * 1.7 + i))) * effectiveNight;
      ctx.fillStyle = `rgba(248, 250, 252, ${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) * 0.65 + 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Moon atmospheric halo
    const mx = w * 0.85;
    const my = h * 0.18;
    const mr = Math.max(2, Math.min(w, h) * 0.038);
    const moonHalo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4.2);
    moonHalo.addColorStop(0, `rgba(254, 249, 195, ${(0.35 * effectiveNight).toFixed(2)})`);
    moonHalo.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = moonHalo;
    ctx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);

    ctx.globalAlpha = effectiveNight * 0.94;
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft distant atmospheric horizon skyline silhouette (adds realistic depth!)
  const horizonY = h * 0.875;
  ctx.save();
  ctx.fillStyle =
    effectiveNight > 0.5
      ? 'rgba(15, 23, 42, 0.58)'
      : config.bgMode === 'sunset'
      ? 'rgba(67, 20, 7, 0.34)'
      : 'rgba(59, 130, 246, 0.18)';
  const blocks = 18;
  const bw = w / blocks;
  for (let i = 0; i < blocks; i++) {
    const bh = 42 + ((i * 53 + 17) % 130);
    ctx.fillRect(i * bw, horizonY - bh, bw + 1, bh);
  }
  ctx.restore();
}

/**
 * Main Realistic Architectural Building Renderer — dispatches each of the 12 buildings
 * to its own bespoke multi-volume 2.5D structure renderer with interactive windows, doors,
 * editable company signboard, exterior uploaded logo, and removable/changeable background.
 */
export function renderBuildingStudioFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: BuildingStudioConfig,
  time: number,
  opts: BuildingRenderOptions = {}
): void {
  const hitRegions = opts.hitRegionsOut;
  if (hitRegions) hitRegions.length = 0;

  const meta = getBuildingModelMeta(config.modelId);
  const evalState = evaluateBuildingState(config, meta, time);

  const useDayToNight = config.mode === 'timeline' && config.timelinePreset === 'day-to-night';
  const nightFactor = useDayToNight
    ? evalState.skyNightBlend
    : config.bgMode === 'night'
    ? 0.88
    : config.bgMode === 'sunset'
    ? 0.45
    : 0.12;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Changeable / Removable Background
  drawBuildingBackdrop(ctx, width, height, config, time, evalState.skyNightBlend, opts.bgImage);

  // 2. Ground Sidewalk & Road (automatically omitted when Background is Transparent!)
  const groundY = height * 0.875;
  if (config.showGround && config.bgMode !== 'transparent') {
    const roadG = ctx.createLinearGradient(0, groundY, 0, height);
    roadG.addColorStop(0, nightFactor > 0.5 ? '#1E293B' : '#475569');
    roadG.addColorStop(0.22, nightFactor > 0.5 ? '#0F172A' : '#334155');
    roadG.addColorStop(1, '#090D16');
    ctx.fillStyle = roadG;
    ctx.fillRect(0, groundY, width, height - groundY);

    // Sidewalk stone curb
    ctx.fillStyle = nightFactor > 0.5 ? '#334155' : '#94A3B8';
    ctx.fillRect(0, groundY, width, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, groundY, width, 2);

    // Subtle sidewalk expansion joints
    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 1.5;
    for (let sx = 0; sx < width; sx += 90) {
      ctx.beginPath();
      ctx.moveTo(sx, groundY);
      ctx.lineTo(sx - 18, groundY + 16);
      ctx.stroke();
    }
  }

  // 3. Compute Building Master Bounding Dimensions
  const scale = clamp(config.buildingScale, 0.6, 1.35);
  const isVert = height > width;
  const refW = isVert ? width * 1.24 : width * 0.94;
  const refH = isVert ? height * 0.64 : height * 0.84;
  const bW = Math.min(width * 0.86, refW * meta.widthRatio * scale);
  const bH = Math.min(height * 0.64, refH * meta.heightRatio * scale);
  const cx = width * 0.5;

  // Ground contact shadow right beneath building footprint
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx + 12, groundY + 5, bW * 0.54, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const dc: DrawContext = {
    ctx,
    config,
    meta,
    evalState,
    time,
    hoveredKey: opts.hoveredKey ?? null,
    isRecording: Boolean(opts.isRecording),
    hitRegions,
    groundY,
    cx,
    bW,
    bH,
    nightFactor,
  };

  // 4. Dispatch to Bespoke Structure Renderer for Each of the 12 Distinct Buildings
  let anchors: StructureAnchors;
  switch (config.modelId) {
    case 'tech-hq':
      anchors = renderTechHQ(dc);
      break;
    case 'bank-tower':
      anchors = renderBankTower(dc);
      break;
    case 'startup-office':
      anchors = renderStartupOffice(dc);
      break;
    case 'factory-plant':
      anchors = renderFactoryPlant(dc);
      break;
    case 'retail-flagship':
      anchors = renderRetailFlagship(dc);
      break;
    case 'city-apartment':
      anchors = renderCityApartment(dc);
      break;
    case 'luxury-condo':
      anchors = renderLuxuryCondo(dc);
      break;
    case 'classic-flat':
      anchors = renderClassicFlat(dc);
      break;
    case 'hotel-plaza':
      anchors = renderHotelPlaza(dc);
      break;
    case 'suburban-house':
      anchors = renderSuburbanHouse(dc);
      break;
    case 'modern-villa':
      anchors = renderModernVilla(dc);
      break;
    case 'cozy-cottage':
      anchors = renderCozyCottage(dc);
      break;
    default:
      anchors = renderTechHQ(dc);
  }

  // 5. Editable Illuminated Company / Building Signboard
  if (config.showSignboard && config.companyName.trim()) {
    const signW = Math.min(anchors.signMaxW, Math.max(200, config.companyName.length * 22 + 52));
    const signH = Math.max(40, Math.min(56, bH * 0.095));
    const signX = anchors.signX - signW * 0.5;
    const signY = Math.max(22, anchors.signY);

    if (hitRegions) {
      hitRegions.push({ kind: 'sign', key: 'sign', x: signX, y: signY, w: signW, h: signH });
    }

    ctx.save();
    if (anchors.signOnRoof) {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(signX + signW * 0.2, signY + signH);
      ctx.lineTo(signX + signW * 0.2, signY + signH + 18);
      ctx.moveTo(signX + signW * 0.8, signY + signH);
      ctx.lineTo(signX + signW * 0.8, signY + signH + 18);
      ctx.stroke();
    }

    if (evalState.signGlow > 0.1) {
      ctx.shadowColor = config.trimColor;
      ctx.shadowBlur = 26 * evalState.signGlow;
    }
    ctx.fillStyle = config.signBgColor;
    ctx.strokeStyle =
      opts.hoveredKey === 'sign' && !opts.isRecording
        ? '#38BDF8'
        : evalState.signGlow > 0.2
        ? config.trimColor
        : '#475569';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(signX, signY, signW, signH, 9);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle =
      evalState.signGlow > 0.2 ? config.signTextColor : 'rgba(148, 163, 184, 0.55)';
    ctx.font = `800 ${Math.round(signH * 0.45)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.companyName.trim(), signX + signW * 0.5, signY + signH * 0.5 + 1, signW - 22);
    ctx.restore();
  }

  // 6. Uploaded Exterior Company Logo Mounted Cleanly on Building
  if (opts.logoImage) {
    const logoSize = Math.min(bW * 0.26, 124) * clamp(config.logoScale, 0.5, 1.8);
    let lx = anchors.signX;
    let ly = Math.max(logoSize * 0.6 + 16, anchors.rooftopLogoY);

    if (config.logoPlacement === 'facade-top') {
      ly = anchors.facadeLogoY;
    } else if (config.logoPlacement === 'above-door') {
      lx = anchors.aboveDoorLogoX;
      ly = anchors.aboveDoorLogoY;
    }

    ctx.save();
    if (config.logoBackplate) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = config.trimColor;
      ctx.lineWidth = 3;
      if (evalState.signGlow > 0.2) {
        ctx.shadowColor = config.trimColor;
        ctx.shadowBlur = 22 * evalState.signGlow;
      }
      ctx.beginPath();
      ctx.roundRect(lx - logoSize * 0.58, ly - logoSize * 0.58, logoSize * 1.16, logoSize * 1.16, 15);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    const iw = opts.logoImage.naturalWidth || 200;
    const ih = opts.logoImage.naturalHeight || 200;
    const fit = Math.min(logoSize / iw, logoSize / ih);
    const dw = iw * fit;
    const dh = ih * fit;
    ctx.drawImage(opts.logoImage, lx - dw * 0.5, ly - dh * 0.5, dw, dh);
    ctx.restore();
  }

  ctx.restore();
}

/** Records a 30fps Full-HD / Shorts WebM video of the Building Studio Timeline */
export async function recordBuildingStudioVideo(
  config: BuildingStudioConfig,
  opts: {
    logoImage?: HTMLImageElement | null;
    bgImage?: HTMLImageElement | null;
    onProgress?: (pct: number) => void;
  }
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getBuildingCanvasSize(config.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Unable to initialize export canvas.');

  const mimes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = mimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const stream = canvas.captureStream(30);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 10_000_000 });
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Building timeline recording error.'));
  });

  const exportCfg: BuildingStudioConfig = { ...config, mode: 'timeline' };
  const totalSec = Math.max(1, exportCfg.duration);
  recorder.start(200);
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      const t = Math.min(totalSec, elapsed);
      renderBuildingStudioFrame(ctx, width, height, exportCfg, t, {
        logoImage: opts.logoImage,
        bgImage: opts.bgImage,
        isRecording: true,
      });
      opts.onProgress?.(Math.min(99, Math.round((t / totalSec) * 100)));
      if (elapsed >= totalSec) {
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  if (recorder.state !== 'inactive') recorder.stop();
  const blob = await done;
  opts.onProgress?.(100);
  return {
    blob,
    filename: `building-${config.modelId}-${config.aspect === '9:16' ? 'shorts' : '1080p'}.webm`,
  };
}
