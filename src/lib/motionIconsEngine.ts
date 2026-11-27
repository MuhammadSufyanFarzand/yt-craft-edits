import {
  getMotionIconById,
  ICON_BG_GRADIENTS,
  IconAspect,
  Icon3DPlateShape,
  IconSvgNode,
  MotionIconConfig,
} from '../types/motionicons';

export function getIconCanvasSize(aspect: IconAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeOutElastic(t: number): number {
  const c = clamp(t, 0, 1);
  if (c === 0 || c === 1) return c;
  return Math.pow(2, -10 * c) * Math.sin((c * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}

function easeOutBounce(t: number): number {
  let x = clamp(t, 0, 1);
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [37, 99, 235];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const k = clamp(t, 0, 1);
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return `rgb(${r}, ${g}, ${b})`;
}

function darkenHex(hex: string, amount: number): string {
  return mixHex(hex, '#050814', amount);
}

function lightenHex(hex: string, amount: number): string {
  return mixHex(hex, '#FFFFFF', amount);
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Cache compiled Path2D objects for every SVG icon node so 3D extrusion renders at 60 FPS */
const PATH_CACHE = new Map<string, Path2D[]>();

function buildPath2DList(iconId: string, nodes: IconSvgNode[]): Path2D[] {
  const cached = PATH_CACHE.get(iconId);
  if (cached) return cached;

  const list: Path2D[] = [];
  for (const [tag, attrs] of nodes) {
    const p = new Path2D();
    if (tag === 'path' && typeof attrs.d === 'string') {
      list.push(new Path2D(attrs.d));
      continue;
    }
    if (tag === 'circle') {
      const cx = Number(attrs.cx ?? 0);
      const cy = Number(attrs.cy ?? 0);
      const r = Number(attrs.r ?? 0);
      if (r > 0) {
        p.arc(cx, cy, r, 0, Math.PI * 2);
        list.push(p);
      }
      continue;
    }
    if (tag === 'ellipse') {
      const cx = Number(attrs.cx ?? 0);
      const cy = Number(attrs.cy ?? 0);
      const rx = Number(attrs.rx ?? 0);
      const ry = Number(attrs.ry ?? 0);
      if (rx > 0 && ry > 0) {
        p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        list.push(p);
      }
      continue;
    }
    if (tag === 'rect') {
      const x = Number(attrs.x ?? 0);
      const y = Number(attrs.y ?? 0);
      const w = Number(attrs.width ?? 0);
      const h = Number(attrs.height ?? 0);
      const rx = Number(attrs.rx ?? attrs.ry ?? 0);
      if (rx > 0) {
        const r = Math.min(rx, w / 2, h / 2);
        p.moveTo(x + r, y);
        p.lineTo(x + w - r, y);
        p.quadraticCurveTo(x + w, y, x + w, y + r);
        p.lineTo(x + w, y + h - r);
        p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        p.lineTo(x + r, y + h);
        p.quadraticCurveTo(x, y + h, x, y + h - r);
        p.lineTo(x, y + r);
        p.quadraticCurveTo(x, y, x + r, y);
        p.closePath();
      } else {
        p.rect(x, y, w, h);
      }
      list.push(p);
      continue;
    }
    if (tag === 'line') {
      const x1 = Number(attrs.x1 ?? 0);
      const y1 = Number(attrs.y1 ?? 0);
      const x2 = Number(attrs.x2 ?? 0);
      const y2 = Number(attrs.y2 ?? 0);
      p.moveTo(x1, y1);
      p.lineTo(x2, y2);
      list.push(p);
      continue;
    }
    if ((tag === 'polyline' || tag === 'polygon') && typeof attrs.points === 'string') {
      const nums = attrs.points
        .trim()
        .split(/[\s,]+/)
        .map(Number)
        .filter((n) => Number.isFinite(n));
      if (nums.length >= 4) {
        p.moveTo(nums[0], nums[1]);
        for (let i = 2; i < nums.length - 1; i += 2) {
          p.lineTo(nums[i], nums[i + 1]);
        }
        if (tag === 'polygon') p.closePath();
        list.push(p);
      }
    }
  }

  if (PATH_CACHE.size > 400) PATH_CACHE.clear();
  PATH_CACHE.set(iconId, list);
  return list;
}

/** Build a centered geometric 3D backing plate path of radius R around (0, 0) */
function tracePlatePath(ctx: CanvasRenderingContext2D, shape: Icon3DPlateShape, r: number) {
  ctx.beginPath();
  if (shape === 'circle-coin') {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === 'rounded-tile') {
    const s = r * 1.82;
    const x = -s / 2;
    const y = -s / 2;
    const rad = s * 0.24;
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + s - rad, y);
    ctx.quadraticCurveTo(x + s, y, x + s, y + rad);
    ctx.lineTo(x + s, y + s - rad);
    ctx.quadraticCurveTo(x + s, y + s, x + s - rad, y + s);
    ctx.lineTo(x + rad, y + s);
    ctx.quadraticCurveTo(x, y + s, x, y + s - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    return;
  }
  if (shape === 'warning-triangle') {
    const topY = -r * 1.06;
    const botY = r * 0.86;
    const halfW = r * 1.12;
    const pts: [number, number][] = [
      [0, topY],
      [halfW, botY],
      [-halfW, botY],
    ];
    drawRoundedPolygon(ctx, pts, r * 0.2);
    return;
  }
  if (shape === 'hexagon') {
    const pts: [number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      pts.push([Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05]);
    }
    drawRoundedPolygon(ctx, pts, r * 0.14);
    return;
  }
  if (shape === 'octagon-shield') {
    const pts: [number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 8 + (i * Math.PI) / 4;
      pts.push([Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04]);
    }
    drawRoundedPolygon(ctx, pts, r * 0.08);
    return;
  }
  if (shape === 'diamond') {
    const pts: [number, number][] = [
      [0, -r * 1.12],
      [r * 1.12, 0],
      [0, r * 1.12],
      [-r * 1.12, 0],
    ];
    drawRoundedPolygon(ctx, pts, r * 0.16);
  }
}

function drawRoundedPolygon(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  cornerR: number
) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const l2 = Math.hypot(v2x, v2y) || 1;
    const rad = Math.min(cornerR, l1 * 0.35, l2 * 0.35);
    const p1x = curr[0] + (v1x / l1) * rad;
    const p1y = curr[1] + (v1y / l1) * rad;
    const p2x = curr[0] + (v2x / l2) * rad;
    const p2y = curr[1] + (v2y / l2) * rad;
    if (i === 0) ctx.moveTo(p1x, p1y);
    else ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  ctx.closePath();
}

interface MaterialColors {
  faceTop: string;
  faceBottom: string;
  sideDark: string;
  sideLight: string;
  rimHighlight: string;
  glowColor: string;
  iconStroke: string;
  iconSide: string;
}

function resolveMaterialPalette(config: MotionIconConfig): MaterialColors {
  const p = config.primaryColor;
  const p2 = config.secondaryColor;
  const hasPlate = config.plateShape !== 'none';
  const autoContrastIcon =
    config.material === 'hazard'
      ? '#111827'
      : config.material === 'chrome' || config.material === 'glass'
      ? '#0F172A'
      : getRelativeLuminance(p) > 0.62
      ? '#0F172A'
      : '#FFFFFF';

  if (config.material === 'gold') {
    return {
      faceTop: '#FEF08A',
      faceBottom: '#CA8A04',
      sideDark: '#713F12',
      sideLight: '#EAB308',
      rimHighlight: '#FEF9C3',
      glowColor: '#FACC15',
      iconStroke: hasPlate ? '#422006' : '#FEF08A',
      iconSide: hasPlate ? '#A16207' : '#854D0E',
    };
  }
  if (config.material === 'chrome') {
    return {
      faceTop: '#FFFFFF',
      faceBottom: '#94A3B8',
      sideDark: '#334155',
      sideLight: '#CBD5E1',
      rimHighlight: '#FFFFFF',
      glowColor: '#94A3B8',
      iconStroke: hasPlate ? '#0F172A' : '#F8FAFC',
      iconSide: hasPlate ? '#64748B' : '#475569',
    };
  }
  if (config.material === 'neon') {
    return {
      faceTop: darkenHex(p, 0.72),
      faceBottom: '#070B18',
      sideDark: darkenHex(p2, 0.55),
      sideLight: p,
      rimHighlight: lightenHex(p, 0.35),
      glowColor: p,
      iconStroke: lightenHex(p, 0.25),
      iconSide: p2,
    };
  }
  if (config.material === 'clay') {
    return {
      faceTop: lightenHex(p, 0.16),
      faceBottom: darkenHex(p, 0.14),
      sideDark: darkenHex(p, 0.42),
      sideLight: darkenHex(p, 0.18),
      rimHighlight: lightenHex(p, 0.42),
      glowColor: p,
      iconStroke: hasPlate ? autoContrastIcon : lightenHex(p, 0.14),
      iconSide: darkenHex(p, 0.38),
    };
  }
  if (config.material === 'hazard') {
    return {
      faceTop: '#FEF08A',
      faceBottom: '#F59E0B',
      sideDark: '#7F1D1D',
      sideLight: '#DC2626',
      rimHighlight: '#FEF9C3',
      glowColor: '#EF4444',
      iconStroke: hasPlate ? '#111827' : '#FACC15',
      iconSide: '#991B1B',
    };
  }
  if (config.material === 'glass') {
    return {
      faceTop: 'rgba(240, 249, 255, 0.82)',
      faceBottom: mixHex(p, '#E0F2FE', 0.45),
      sideDark: darkenHex(p, 0.35),
      sideLight: lightenHex(p, 0.35),
      rimHighlight: '#FFFFFF',
      glowColor: p,
      iconStroke: hasPlate ? '#0F172A' : lightenHex(p, 0.2),
      iconSide: darkenHex(p, 0.35),
    };
  }
  if (config.material === 'ultra-gradient') {
    return {
      faceTop: p,
      faceBottom: p2,
      sideDark: darkenHex(p2, 0.52),
      sideLight: darkenHex(p, 0.24),
      rimHighlight: lightenHex(p, 0.52),
      glowColor: p2,
      iconStroke: hasPlate ? '#FFFFFF' : p,
      iconSide: darkenHex(p2, 0.48),
    };
  }
  // glossy default
  return {
    faceTop: lightenHex(p, 0.12),
    faceBottom: darkenHex(p, 0.22),
    sideDark: darkenHex(p, 0.56),
    sideLight: darkenHex(p, 0.28),
    rimHighlight: lightenHex(p, 0.55),
    glowColor: p,
    iconStroke: hasPlate ? autoContrastIcon : lightenHex(p, 0.08),
    iconSide: darkenHex(p, 0.5),
  };
}

interface Pose3D {
  tx: number;
  ty: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  rotXDeg: number;
  rotYDeg: number;
  rotZDeg: number;
  alpha: number;
  impactPulse: number; // 0..1 shockwave trigger
  glitchOffset: number;
  strobeBoost: number;
  magnifyWave: number;
}

function compute3DPose(config: MotionIconConfig, time: number, s: number): Pose3D {
  const dur = Math.max(1.5, config.duration);
  const t = clamp(time, 0, dur);
  const sp = config.speed;
  const enterDur = Math.min(0.75, dur * 0.24);
  const enterP = clamp(t / enterDur, 0, 1);

  let tx = 0;
  let ty = 0;
  let scale = 1;
  let scaleX = 1;
  let scaleY = 1;
  let rotXDeg = config.tiltX;
  let rotYDeg = config.tiltY;
  let rotZDeg = 0;
  let alpha = 1;
  let impactPulse = 0;
  let glitchOffset = 0;
  let strobeBoost = 0;
  let magnifyWave = 0;

  const w = t * sp * Math.PI * 2;

  switch (config.animation) {
    case 'pop-hover': {
      scale = easeOutElastic(enterP);
      ty = Math.sin(w * 0.45) * 18 * s;
      rotYDeg = config.tiltY + Math.sin(w * 0.45) * 20;
      rotXDeg = config.tiltX + Math.cos(w * 0.45) * 12;
      rotZDeg = Math.sin(w * 0.225) * 4;
      impactPulse = clamp(1 - t / 1.1, 0, 1);
      break;
    }
    case 'spin-3d': {
      scale = easeOutBack(enterP);
      rotYDeg = config.tiltY + t * sp * 180;
      rotXDeg = config.tiltX + Math.sin(w * 0.5) * 10;
      ty = Math.sin(w * 0.5) * 14 * s;
      impactPulse = Math.abs(Math.sin(w * 0.5));
      break;
    }
    case 'warning-shake': {
      scale = easeOutBack(enterP);
      const burst = Math.sin(t * sp * Math.PI * 2.0);
      const activeShake = Math.max(0, burst);
      const rattle = Math.sin(t * sp * 52) * activeShake;
      rotZDeg = rattle * 14;
      rotYDeg = config.tiltY + rattle * 26;
      rotXDeg = config.tiltX + Math.cos(t * sp * 32) * activeShake * 10;
      tx = rattle * 14 * s;
      scale *= 1 + activeShake * 0.08;
      strobeBoost = activeShake;
      impactPulse = activeShake;
      break;
    }
    case 'magnify-scan': {
      scale = easeOutBack(enterP) * (1 + 0.16 * (0.5 + 0.5 * Math.sin(w * 0.55)));
      tx = Math.sin(w * 0.45) * 58 * s;
      ty = Math.cos(w * 0.9) * 26 * s;
      rotYDeg = config.tiltY + Math.cos(w * 0.45) * 24;
      rotXDeg = config.tiltX + Math.sin(w * 0.9) * 14;
      rotZDeg = Math.sin(w * 0.45) * -10;
      magnifyWave = 0.5 + 0.5 * Math.sin(w * 0.55);
      impactPulse = magnifyWave;
      break;
    }
    case 'plot-twist': {
      const cycle = (t * sp * 0.55) % 1;
      const twistPhase = easeOutBack(clamp(cycle / 0.55, 0, 1));
      scale = easeOutBack(enterP) * (1 + Math.sin(twistPhase * Math.PI) * 0.14);
      rotYDeg = config.tiltY + twistPhase * 360;
      rotZDeg = Math.sin(twistPhase * Math.PI) * 22;
      rotXDeg = config.tiltX + Math.sin(twistPhase * Math.PI * 2) * 18;
      impactPulse = cycle > 0.48 && cycle < 0.88 ? 1 - (cycle - 0.48) / 0.4 : 0;
      break;
    }
    case 'bounce-drop': {
      const cycleT = (t * sp * 0.5) % 1;
      const b = easeOutBounce(clamp(cycleT / 0.72, 0, 1));
      ty = (-260 + 260 * b) * s;
      const squash = cycleT > 0.25 && cycleT < 0.55 ? Math.sin(((cycleT - 0.25) / 0.3) * Math.PI) * 0.12 : 0;
      scaleX = 1 + squash;
      scaleY = 1 - squash * 0.85;
      rotYDeg = config.tiltY + Math.sin(w * 0.5) * 18;
      rotXDeg = config.tiltX + (1 - b) * -22;
      impactPulse = b > 0.92 ? 1 - (cycleT - 0.55) * 2 : 0;
      break;
    }
    case 'pendulum-3d': {
      scale = easeOutBack(enterP);
      rotYDeg = config.tiltY + Math.sin(w * 0.4) * 44;
      rotXDeg = config.tiltX + Math.sin(w * 0.8) * 18;
      rotZDeg = Math.sin(w * 0.4) * 7;
      ty = Math.cos(w * 0.8) * 12 * s;
      break;
    }
    case 'heartbeat-pulse': {
      scale = easeOutCubic(enterP);
      const beatCycle = (t * sp * 0.85) % 1;
      const beat1 = Math.exp(-Math.pow((beatCycle - 0.18) / 0.08, 2));
      const beat2 = Math.exp(-Math.pow((beatCycle - 0.36) / 0.09, 2)) * 0.7;
      const thump = beat1 + beat2;
      scale *= 1 + thump * 0.22;
      rotXDeg = config.tiltX - thump * 14;
      rotYDeg = config.tiltY + Math.sin(w * 0.35) * 16;
      impactPulse = clamp(thump, 0, 1);
      break;
    }
    case 'coin-flip-x': {
      scale = easeOutBack(enterP);
      rotXDeg = config.tiltX + t * sp * 180;
      rotYDeg = config.tiltY + Math.sin(w * 0.5) * 14;
      ty = Math.sin(w * 0.5) * -24 * s;
      break;
    }
    case 'orbit-wobble': {
      scale = easeOutElastic(enterP);
      rotYDeg = config.tiltY + Math.cos(w * 0.65) * 32;
      rotXDeg = config.tiltX + Math.sin(w * 0.65) * 28;
      rotZDeg = Math.sin(w * 0.65) * 10;
      tx = Math.cos(w * 0.65) * 16 * s;
      ty = Math.sin(w * 0.65) * 16 * s;
      break;
    }
    case 'slam-impact': {
      const slamP = clamp(t / (0.36 / Math.max(0.5, sp)), 0, 1);
      if (slamP < 1) {
        scale = 2.6 - 1.6 * easeOutCubic(slamP);
        alpha = clamp(slamP * 2.5, 0, 1);
        rotXDeg = config.tiltX + (1 - slamP) * 35;
      } else {
        const after = t - 0.36 / Math.max(0.5, sp);
        const quake = Math.exp(-after * 7) * Math.sin(after * 55);
        tx = quake * 18 * s;
        ty = Math.abs(quake) * 10 * s;
        rotZDeg = quake * 8;
        rotYDeg = config.tiltY + Math.sin(w * 0.4) * 14;
        impactPulse = clamp(1 - after / 0.85, 0, 1);
      }
      break;
    }
    case 'glitch-jolt': {
      scale = easeOutBack(enterP);
      const step = Math.floor(t * sp * 14);
      const hash = Math.sin(step * 127.1) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const isJolt = frac > 0.74;
      glitchOffset = isJolt ? (frac - 0.85) * 90 * s : 0;
      tx = glitchOffset * 0.45;
      rotZDeg = isJolt ? (frac - 0.85) * 40 : Math.sin(w * 0.4) * 3;
      rotYDeg = config.tiltY + (isJolt ? 28 : Math.sin(w * 0.4) * 16);
      strobeBoost = isJolt ? 0.9 : 0;
      impactPulse = isJolt ? 0.85 : 0;
      break;
    }
    case 'ultra-levitate': {
      scale = easeOutBack(enterP);
      ty = -18 * s + Math.sin(w * 0.55) * 24 * s;
      rotYDeg = config.tiltY + Math.sin(w * 0.35) * 28;
      rotXDeg = config.tiltX + Math.cos(w * 0.55) * 14;
      impactPulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(w * 0.55));
      break;
    }
    case 'swing-in': {
      const spEnter = easeOutElastic(clamp(t / Math.max(0.45, 0.95 / sp), 0, 1));
      rotYDeg = -85 * (1 - spEnter) + config.tiltY + Math.sin(w * 0.4) * 16;
      rotXDeg = config.tiltX + Math.cos(w * 0.4) * 8;
      scale = 0.65 + 0.35 * easeOutCubic(enterP);
      break;
    }
  }

  // Exit behavior during final 0.55s
  const exitDur = 0.55;
  if (config.exitAnim !== 'none' && dur > 1.2 && t > dur - exitDur) {
    const ep = easeOutCubic((t - (dur - exitDur)) / exitDur);
    if (config.exitAnim === 'fade') {
      alpha *= 1 - ep;
    } else if (config.exitAnim === 'zoom-out') {
      alpha *= 1 - ep;
      scale *= 1 - ep * 0.55;
    } else if (config.exitAnim === 'spin-out') {
      alpha *= 1 - ep;
      rotYDeg += ep * 220;
      scale *= 1 - ep * 0.35;
    }
  }

  return {
    tx,
    ty,
    scale: Math.max(0.01, scale * config.scale),
    scaleX,
    scaleY,
    rotXDeg,
    rotYDeg,
    rotZDeg,
    alpha: clamp(alpha, 0, 1),
    impactPulse: clamp(impactPulse, 0, 1),
    glitchOffset,
    strobeBoost,
    magnifyWave,
  };
}

export interface MotionIconRenderOptions {
  isRecording?: boolean;
  bgImage?: HTMLImageElement | null;
  isThumbnail?: boolean;
}

export function renderMotionIconFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: MotionIconConfig,
  time: number,
  opts: MotionIconRenderOptions = {}
) {
  const iconSpec = getMotionIconById(config.iconId);
  const s = Math.min(width, height) / 1080;
  const cx = width * 0.5;
  const cy = height * (config.showLabel && config.labelText.trim() ? 0.45 : 0.49);

  const mat = resolveMaterialPalette(config);
  const pose = compute3DPose(config, time, s);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Background
  ctx.clearRect(0, 0, width, height);
  if (config.bgMode === 'chroma') {
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'dark') {
    const g = ctx.createRadialGradient(cx, cy, 40 * s, cx, cy, Math.max(width, height) * 0.72);
    g.addColorStop(0, '#1E293B');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'light') {
    const g = ctx.createRadialGradient(cx, cy, 40 * s, cx, cy, Math.max(width, height) * 0.75);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'solid') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'gradient') {
    const gp =
      ICON_BG_GRADIENTS.find((g) => g.id === config.bgGradientId) ?? ICON_BG_GRADIENTS[0];
    const g = ctx.createLinearGradient(0, 0, width * 0.4, height);
    g.addColorStop(0, gp.from);
    g.addColorStop(1, gp.to);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'image' && opts.bgImage) {
    const iw = opts.bgImage.naturalWidth || opts.bgImage.width;
    const ih = opts.bgImage.naturalHeight || opts.bgImage.height;
    const cover = Math.max(width / iw, height / ih);
    const dw = iw * cover;
    const dh = ih * cover;
    ctx.drawImage(opts.bgImage, (width - dw) / 2, (height - dh) / 2, dw, dh);
  }

  ctx.globalAlpha = pose.alpha;

  const baseRadius = 215 * s;
  const fxAmp = clamp(config.fxIntensity ?? 1, 0.3, 1.5);
  const fxCx = cx + pose.tx;
  const fxCy = cy + pose.ty;

  // 2. Ambient Radiant Glow behind 3D Object
  if (config.showGlow) {
    ctx.save();
    const glowR = baseRadius * (1.75 + pose.strobeBoost * 0.45) * pose.scale * (0.75 + 0.25 * fxAmp);
    const glow = ctx.createRadialGradient(
      fxCx,
      fxCy,
      baseRadius * 0.25 * pose.scale,
      fxCx,
      fxCy,
      glowR
    );
    glow.addColorStop(0, `${mat.glowColor}${pose.strobeBoost > 0.3 ? '6B' : '44'}`);
    glow.addColorStop(0.55, `${mat.glowColor}16`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pose.alpha * clamp(fxAmp, 0.3, 1.15);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fxCx, fxCy, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2B. Speed Action Sunburst Rays (rotating graphic speed lines behind icon)
  if (config.fxRays) {
    const rayCount = 18;
    const rot = time * config.speed * 0.45;
    const outerR = baseRadius * (2.35 * (0.75 + 0.25 * fxAmp)) * pose.scale;
    const innerR = baseRadius * 0.82 * pose.scale;
    ctx.save();
    ctx.translate(fxCx, fxCy);
    ctx.rotate(rot);
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2;
      const spread = (Math.PI / rayCount) * (i % 2 === 0 ? 0.42 : 0.24);
      const rg = ctx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
      rg.addColorStop(0, `${mat.glowColor}66`);
      rg.addColorStop(0.55, `${config.primaryColor}24`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = pose.alpha * clamp(0.65 * fxAmp, 0.2, 0.95);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - spread) * innerR, Math.sin(a - spread) * innerR);
      ctx.lineTo(Math.cos(a - spread * 1.45) * outerR, Math.sin(a - spread * 1.45) * outerR);
      ctx.lineTo(Math.cos(a + spread * 1.45) * outerR, Math.sin(a + spread * 1.45) * outerR);
      ctx.lineTo(Math.cos(a + spread) * innerR, Math.sin(a + spread) * innerR);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2C. Warning Radar Sweep & Tactical Target Dashes
  if (config.fxRadar) {
    const radR = baseRadius * 1.72 * pose.scale * (0.85 + 0.15 * fxAmp);
    const sweepAng = time * config.speed * 2.8;
    ctx.save();
    ctx.translate(fxCx, fxCy);

    // Concentric dashed radar circles
    ctx.strokeStyle = mat.glowColor;
    ctx.globalAlpha = pose.alpha * clamp(0.42 * fxAmp, 0.15, 0.72);
    ctx.lineWidth = 3 * s;
    ctx.setLineDash([14 * s, 12 * s]);
    ctx.beginPath();
    ctx.arc(0, 0, radR * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating radar sweep cone
    const coneSpan = 1.05;
    for (let k = 0; k < 8; k++) {
      const a0 = sweepAng - (k / 8) * coneSpan;
      const a1 = sweepAng - ((k + 1) / 8) * coneSpan;
      ctx.fillStyle = mat.glowColor;
      ctx.globalAlpha = pose.alpha * (1 - k / 8) * clamp(0.24 * fxAmp, 0.08, 0.42);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radR, a1, a0);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp leading radar beam
    ctx.strokeStyle = mat.rimHighlight;
    ctx.globalAlpha = pose.alpha * clamp(0.75 * fxAmp, 0.25, 0.95);
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sweepAng) * radR, Math.sin(sweepAng) * radR);
    ctx.stroke();
    ctx.restore();
  }

  // 2D. Cyber Tech HUD Brackets & Rotating Degree Ring
  if (config.fxHud) {
    const hudR = baseRadius * 1.66 * pose.scale * (0.85 + 0.15 * fxAmp);
    const rot1 = time * config.speed * 0.75;
    const rot2 = -time * config.speed * 1.1;
    ctx.save();
    ctx.translate(fxCx, fxCy);

    // Outer segmented arc ring
    ctx.save();
    ctx.rotate(rot1);
    ctx.strokeStyle = mat.glowColor;
    ctx.globalAlpha = pose.alpha * clamp(0.65 * fxAmp, 0.2, 0.9);
    ctx.lineWidth = 5 * s;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const base = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, hudR, base + 0.18, base + 1.15);
      ctx.stroke();
    }
    ctx.restore();

    // Inner precision tick marks
    ctx.save();
    ctx.rotate(rot2);
    ctx.strokeStyle = mat.rimHighlight;
    ctx.globalAlpha = pose.alpha * clamp(0.55 * fxAmp, 0.18, 0.85);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const major = i % 3 === 0;
      const r1 = hudR * (major ? 0.84 : 0.87);
      const r2 = hudR * 0.92;
      ctx.lineWidth = (major ? 3.2 : 1.6) * s;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // 4 Corner Lock-On Viewfinder Brackets
    const bDist = hudR * 0.95;
    const bLen = 42 * s * pose.scale;
    ctx.strokeStyle = config.primaryColor;
    ctx.globalAlpha = pose.alpha * clamp(0.8 * fxAmp, 0.25, 0.95);
    ctx.lineWidth = 5 * s;
    ctx.lineCap = 'square';
    const corners: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(sx * bDist, sy * (bDist - bLen));
      ctx.lineTo(sx * bDist, sy * bDist);
      ctx.lineTo(sx * (bDist - bLen), sy * bDist);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2E. Dual Tilted 3D Gyroscope Orbiting Halo Rings (back half drawn behind icon)
  if (config.fxOrbitRings) {
    const orbRx = baseRadius * 1.65 * pose.scale * (0.85 + 0.15 * fxAmp);
    const orbRy = orbRx * 0.36;
    const tilts = [0.42, -0.48];
    ctx.save();
    ctx.translate(fxCx, fxCy);
    tilts.forEach((tiltAng, idx) => {
      const spin = time * config.speed * (idx === 0 ? 1.8 : -1.45) + idx * 1.9;
      ctx.save();
      ctx.rotate(tiltAng + Math.sin(time * config.speed * 0.5 + idx) * 0.14);

      ctx.strokeStyle = idx === 0 ? mat.glowColor : config.primaryColor;
      ctx.globalAlpha = pose.alpha * clamp(0.62 * fxAmp, 0.2, 0.9);
      ctx.lineWidth = (idx === 0 ? 6 : 4) * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, orbRx, orbRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing orbiting energy orb riding the halo track
      const bx = Math.cos(spin) * orbRx;
      const by = Math.sin(spin) * orbRy;
      ctx.fillStyle = mat.rimHighlight;
      ctx.shadowColor = mat.glowColor;
      ctx.shadowBlur = 18 * s;
      ctx.globalAlpha = pose.alpha * clamp(0.9 * fxAmp, 0.3, 1);
      ctx.beginPath();
      ctx.arc(bx, by, (idx === 0 ? 11 : 8) * s * pose.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  // 3. Dynamic 3D Ground Contact Shadow (shrinks and softens as icon floats higher)
  if (config.showShadow) {
    const liftNorm = clamp(-pose.ty / (240 * s), -0.35, 1.1);
    const shadowW = baseRadius * 0.96 * pose.scale * (1 - liftNorm * 0.32);
    const shadowH = baseRadius * 0.21 * pose.scale * (1 - liftNorm * 0.25);
    const shadowY = cy + baseRadius * 1.32 * pose.scale;
    ctx.save();
    const shGrad = ctx.createRadialGradient(
      cx + pose.tx * 0.6,
      shadowY,
      2 * s,
      cx + pose.tx * 0.6,
      shadowY,
      Math.max(10, shadowW)
    );
    const shAlpha = clamp((0.36 - liftNorm * 0.22) * fxAmp, 0.08, 0.5);
    shGrad.addColorStop(0, `rgba(2, 6, 23, ${shAlpha.toFixed(3)})`);
    shGrad.addColorStop(0.65, `rgba(2, 6, 23, ${(shAlpha * 0.35).toFixed(3)})`);
    shGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(
      cx + pose.tx * 0.6,
      shadowY,
      Math.max(8, shadowW),
      Math.max(4, shadowH),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // 4. Expanding 3D Kinetic Shockwave Rings
  if (config.showRings) {
    const ringCycle = (time * config.speed * 0.72) % 1;
    for (let i = 0; i < 2; i++) {
      const rp = (ringCycle + i * 0.5) % 1;
      const eased = easeOutCubic(rp);
      const rx = baseRadius * (0.95 + eased * 1.15 * (0.8 + 0.2 * fxAmp)) * pose.scale;
      const ry = rx * (config.animation === 'ultra-levitate' ? 0.38 : 0.92);
      ctx.save();
      ctx.translate(fxCx, fxCy + (config.animation === 'ultra-levitate' ? 90 * s : 0));
      ctx.strokeStyle = mat.glowColor;
      ctx.globalAlpha = pose.alpha * (1 - rp) * clamp((0.55 + pose.impactPulse * 0.35) * fxAmp, 0.15, 0.95);
      ctx.lineWidth = (7 - eased * 4.5) * s * (0.75 + 0.25 * fxAmp);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4B. Electric Lightning Arcs crackling around the 3D Icon
  if (config.fxLightning) {
    const boltCount = Math.round(5 + fxAmp * 3);
    const frameSeed = Math.floor(time * config.speed * 16);
    ctx.save();
    ctx.translate(fxCx, fxCy);
    for (let b = 0; b < boltCount; b++) {
      const h1 = Math.sin((frameSeed * 19.3 + b * 73.1)) * 43758.5453;
      const randA = (h1 - Math.floor(h1)) * Math.PI * 2;
      const rStart = baseRadius * 0.92 * pose.scale;
      const rEnd = baseRadius * (1.42 + (b % 3) * 0.22 * fxAmp) * pose.scale;
      const segs = 6;

      ctx.save();
      ctx.strokeStyle = b % 2 === 0 ? mat.rimHighlight : mat.glowColor;
      ctx.shadowColor = mat.glowColor;
      ctx.shadowBlur = 16 * s;
      ctx.globalAlpha = pose.alpha * clamp(0.85 * fxAmp, 0.25, 1);
      ctx.lineWidth = (b % 2 === 0 ? 4.2 : 2.6) * s;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let k = 0; k <= segs; k++) {
        const u = k / segs;
        const jitterSeed = Math.sin(frameSeed * 31.7 + b * 41.3 + k * 17.9) * 10000;
        const jitter = ((jitterSeed - Math.floor(jitterSeed)) - 0.5) * 0.36 * (k === 0 || k === segs ? 0 : 1);
        const curR = rStart + (rEnd - rStart) * u;
        const curA = randA + jitter;
        const px = Math.cos(curA) * curR;
        const py = Math.sin(curA) * curR;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 4C. Rising Fire Embers & Hot Sparks
  if (config.fxFireEmbers) {
    const emberCount = Math.round(18 + fxAmp * 12);
    const emberColors = ['#FEF08A', '#FACC15', '#F97316', '#EF4444'];
    ctx.save();
    for (let i = 0; i < emberCount; i++) {
      const seed = (i * 0.6180339) % 1;
      const life = (time * config.speed * (0.45 + (i % 5) * 0.12) + seed) % 1;
      const spreadX = Math.sin(i * 12.9898) * baseRadius * 1.45 * pose.scale;
      const driftX = Math.sin(life * Math.PI * 3 + i) * 32 * s;
      const px = fxCx + spreadX + driftX;
      const py = fxCy + baseRadius * 1.15 * pose.scale - life * baseRadius * 2.75 * pose.scale;
      const er = (3.5 + (i % 4) * 2.4) * s * (1 - life * 0.65) * (0.75 + 0.25 * fxAmp);
      const fade = Math.sin(life * Math.PI);

      ctx.fillStyle = emberColors[i % emberColors.length];
      ctx.shadowColor = '#F97316';
      ctx.shadowBlur = 12 * s;
      ctx.globalAlpha = pose.alpha * fade * clamp(0.9 * fxAmp, 0.25, 1);
      ctx.beginPath();
      ctx.ellipse(px, py, er * 0.75, er * 1.45, Math.sin(life * 4 + i) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4D. Celebratory Confetti & 3D Ribbon Burst
  if (config.fxConfetti) {
    const pieces = Math.round(20 + fxAmp * 12);
    const confettiPalette = ['#FACC15', '#EC4899', '#38BDF8', '#22C55E', '#A855F7', '#F97316'];
    ctx.save();
    for (let i = 0; i < pieces; i++) {
      const ang = (i / pieces) * Math.PI * 2 + Math.sin(i * 4.3) * 0.25;
      const cycle = (time * config.speed * (0.48 + (i % 4) * 0.08) + (i * 0.17) % 1) % 1;
      const dist = baseRadius * (0.85 + easeOutCubic(cycle) * 1.55) * pose.scale;
      const px = fxCx + Math.cos(ang) * dist;
      const py = fxCy + Math.sin(ang) * dist * 0.85 + cycle * cycle * 70 * s;
      const spin = time * config.speed * 5 + i * 2.1;
      const cw = (12 + (i % 3) * 5) * s * (0.75 + 0.25 * fxAmp);
      const ch = cw * 0.45 * Math.max(0.25, Math.abs(Math.cos(spin)));

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang + spin * 0.45);
      ctx.globalAlpha = pose.alpha * (1 - cycle) * clamp(0.95 * fxAmp, 0.3, 1);
      ctx.fillStyle = confettiPalette[i % confettiPalette.length];
      ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    }
    ctx.restore();
  }

  // 5. Orbiting 3D Sparkles & Kinetic Particles
  if (config.showParticles) {
    const count = Math.round(10 + fxAmp * 8);
    for (let i = 0; i < count; i++) {
      const seed = i * 1.6180339;
      const ang = seed * Math.PI * 2 + time * config.speed * (i % 2 === 0 ? 1.15 : -0.85);
      const orbitR = baseRadius * (1.18 + (i % 4) * 0.16 + Math.sin(time * 3 + i) * 0.08) * pose.scale;
      const px = fxCx + Math.cos(ang) * orbitR;
      const py = fxCy + Math.sin(ang) * orbitR * 0.72;
      const depthFactor = 0.55 + 0.45 * Math.sin(ang);
      const pr = (4.5 + (i % 3) * 3.2) * s * depthFactor * pose.scale * (0.75 + 0.25 * fxAmp);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang * 1.5);
      ctx.globalAlpha = pose.alpha * clamp((0.35 + depthFactor * 0.55) * fxAmp, 0.15, 0.98);
      ctx.fillStyle = i % 3 === 0 ? mat.rimHighlight : i % 2 === 0 ? mat.glowColor : config.primaryColor;

      if (i % 2 === 0) {
        // 4-point crisp sparkle diamond
        ctx.beginPath();
        ctx.moveTo(0, -pr * 1.5);
        ctx.quadraticCurveTo(0, 0, pr * 1.5, 0);
        ctx.quadraticCurveTo(0, 0, 0, pr * 1.5);
        ctx.quadraticCurveTo(0, 0, -pr * 1.5, 0);
        ctx.quadraticCurveTo(0, 0, 0, -pr * 1.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pr * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 6. MAIN TRUE 3D EXTRUDED ICON & PLATE RENDERING
  const paths = buildPath2DList(iconSpec.id, iconSpec.nodes);
  const radX = (pose.rotXDeg * Math.PI) / 180;
  const radY = (pose.rotYDeg * Math.PI) / 180;
  const radZ = (pose.rotZDeg * Math.PI) / 180;

  // Perspective foreshortening for true 3D rotation on X & Y axes
  const cosY = Math.cos(radY);
  const sinY = Math.sin(radY);
  const cosX = Math.cos(radX);
  const sinX = Math.sin(radX);

  // Prevent edge-on 0-width disappearance so 3D thickness shines during 360° spins
  const perspX = Math.sign(cosY || 1) * Math.max(0.06, Math.abs(cosY));
  const perspY = Math.sign(cosX || 1) * Math.max(0.12, Math.abs(cosX));
  const facingFront = cosY * cosX >= 0;

  // 3D Extrusion direction projected into 2D screen space
  const depthPx = config.depth3D * 2.4 * s * pose.scale;
  // Always ensure visible 3D thickness even at neutral angles
  const exDirX = -sinY * 0.92 + 0.24 * cosY;
  const exDirY = sinX * 0.85 + 0.34 * cosX;
  const exLen = Math.hypot(exDirX, exDirY) || 1;
  const stepTotalX = (exDirX / exLen) * depthPx;
  const stepTotalY = (exDirY / exLen) * depthPx;

  const drawSinglePass = (offsetX: number, tintOverride?: string, alphaMul = 1) => {
    ctx.save();
    ctx.globalAlpha = pose.alpha * alphaMul;
    ctx.translate(cx + pose.tx + offsetX, cy + pose.ty);
    ctx.rotate(radZ);

    const hasPlate = config.plateShape !== 'none';
    const plateSlices = Math.max(8, Math.round(config.depth3D * 1.15));
    const iconSlices = hasPlate ? Math.max(5, Math.round(config.depth3D * 0.35)) : Math.max(12, Math.round(config.depth3D * 1.25));

    // ---- PART A: 3D EXTRUDED BACKING PLATE (if selected) ----
    if (hasPlate) {
      // Back-to-front solid 3D extrusion stack
      for (let i = plateSlices; i >= 1; i--) {
        const u = i / plateSlices; // 1 = far back, 0 = front face
        const lx = stepTotalX * u;
        const ly = stepTotalY * u;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(pose.scale * pose.scaleX * perspX, pose.scale * pose.scaleY * perspY);
        tracePlatePath(ctx, config.plateShape, baseRadius);

        // Metallic/bevel gradient shade along depth stack
        const shadeT = Math.sin(u * Math.PI * 0.85);
        ctx.fillStyle = tintOverride ?? mixHex(mat.sideDark, mat.sideLight, 0.15 + shadeT * 0.55);
        ctx.fill();

        if (i === plateSlices) {
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.35)';
          ctx.lineWidth = 4 * s;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Front Plate Face (with studio 3D gradient + bevel rim + animated specular sheen)
      ctx.save();
      ctx.scale(pose.scale * pose.scaleX * perspX, pose.scale * pose.scaleY * perspY);
      tracePlatePath(ctx, config.plateShape, baseRadius);

      const faceGrad = ctx.createLinearGradient(-baseRadius, -baseRadius, baseRadius, baseRadius);
      if (tintOverride) {
        faceGrad.addColorStop(0, tintOverride);
        faceGrad.addColorStop(1, tintOverride);
      } else if (facingFront) {
        faceGrad.addColorStop(0, mat.faceTop);
        faceGrad.addColorStop(1, mat.faceBottom);
      } else {
        faceGrad.addColorStop(0, mat.faceBottom);
        faceGrad.addColorStop(1, mat.sideDark);
      }
      ctx.fillStyle = faceGrad;
      ctx.fill();

      // Inner bevel groove for Hazard / Coin / Octagon / Tile realism
      if (!tintOverride) {
        ctx.save();
        ctx.clip();

        // Top-left studio dome light reflection
        const dome = ctx.createRadialGradient(
          -baseRadius * 0.35,
          -baseRadius * 0.42,
          baseRadius * 0.05,
          -baseRadius * 0.15,
          -baseRadius * 0.2,
          baseRadius * 1.1
        );
        dome.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
        dome.addColorStop(0.45, 'rgba(255, 255, 255, 0.06)');
        dome.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
        ctx.fillStyle = dome;
        ctx.fillRect(-baseRadius * 1.4, -baseRadius * 1.4, baseRadius * 2.8, baseRadius * 2.8);

        // Moving diagonal specular sheen sweep
        if (config.showSheen) {
          const sheenCycle = ((time * config.speed * 0.55) % 1.4) - 0.2;
          const sx = (-1.6 + sheenCycle * 3.2) * baseRadius;
          const shGrad = ctx.createLinearGradient(sx - 65 * s, -baseRadius, sx + 65 * s, baseRadius);
          shGrad.addColorStop(0, 'rgba(255,255,255,0)');
          shGrad.addColorStop(0.5, 'rgba(255,255,255,0.44)');
          shGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = shGrad;
          ctx.beginPath();
          ctx.moveTo(sx - 40 * s, -baseRadius * 1.4);
          ctx.lineTo(sx + 55 * s, -baseRadius * 1.4);
          ctx.lineTo(sx - 25 * s, baseRadius * 1.4);
          ctx.lineTo(sx - 120 * s, baseRadius * 1.4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Crisp bevel rim border
        ctx.strokeStyle =
          config.material === 'hazard'
            ? '#111827'
            : config.material === 'neon'
            ? mat.glowColor
            : mat.rimHighlight;
        ctx.lineWidth = (config.material === 'hazard' ? 14 : 6) * s;
        ctx.globalAlpha =
          pose.alpha * alphaMul * (config.material === 'hazard' ? 0.92 : 0.72);
        tracePlatePath(ctx, config.plateShape, baseRadius * (config.material === 'hazard' ? 0.91 : 0.97));
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---- PART B: 3D EXTRUDED VECTOR ICON ON FRONT (OR PURE FLOATING 3D ICON) ----
    const iconUnits = hasPlate ? baseRadius * 0.98 : baseRadius * 1.56;
    const iconScale = iconUnits / 24;
    const iconYShift = config.plateShape === 'warning-triangle' ? baseRadius * 0.14 : 0;
    const iconExtrudeX = hasPlate ? stepTotalX * 0.28 : stepTotalX;
    const iconExtrudeY = hasPlate ? stepTotalY * 0.28 : stepTotalY;
    // Slight forward pop off plate surface
    const popX = hasPlate ? -stepTotalX * 0.14 : 0;
    const popY = hasPlate ? -stepTotalY * 0.14 : 0;

    // Soft cast shadow of floating icon onto plate surface
    if (hasPlate && !tintOverride) {
      ctx.save();
      ctx.translate(iconExtrudeX * 0.55, iconExtrudeY * 0.55);
      ctx.scale(pose.scale * pose.scaleX * perspX, pose.scale * pose.scaleY * perspY);
      ctx.translate(0, iconYShift);
      ctx.scale(iconScale, iconScale);
      ctx.translate(-12, -12);
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.28)';
      ctx.lineWidth = config.strokeWidth + 0.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const p2d of paths) ctx.stroke(p2d);
      ctx.restore();
    }

    // Extrude icon layers back -> front
    for (let i = iconSlices; i >= 1; i--) {
      const u = i / iconSlices;
      const lx = popX + iconExtrudeX * u;
      const ly = popY + iconExtrudeY * u;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(pose.scale * pose.scaleX * perspX, pose.scale * pose.scaleY * perspY);
      ctx.translate(0, iconYShift);
      ctx.scale(iconScale, iconScale);
      ctx.translate(-12, -12);

      const sideShade = tintOverride ?? mixHex(mat.iconSide, mat.sideLight, (1 - u) * 0.55);
      ctx.strokeStyle = sideShade;
      ctx.lineWidth = config.strokeWidth + (hasPlate ? 0.2 : 0.45);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const p2d of paths) ctx.stroke(p2d);
      ctx.restore();
    }

    // Crisp Front Face of Vector Icon
    ctx.save();
    ctx.translate(popX, popY);
    ctx.scale(pose.scale * pose.scaleX * perspX, pose.scale * pose.scaleY * perspY);
    ctx.translate(0, iconYShift);
    ctx.scale(iconScale, iconScale);
    ctx.translate(-12, -12);

    if (!tintOverride && config.material === 'neon') {
      ctx.shadowColor = mat.glowColor;
      ctx.shadowBlur = 24 * s;
    }

    let frontStroke: string | CanvasGradient = tintOverride ?? mat.iconStroke;
    if (!tintOverride && !hasPlate) {
      const ig = ctx.createLinearGradient(0, 0, 24, 24);
      ig.addColorStop(0, mat.faceTop);
      ig.addColorStop(1, mat.faceBottom);
      frontStroke = ig;
    }

    ctx.strokeStyle = frontStroke;
    ctx.lineWidth = config.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const p2d of paths) ctx.stroke(p2d);

    // Subtle specular crisp highlight stroke on pure 3D floating icon
    if (!tintOverride && !hasPlate && config.showSheen) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = Math.max(0.55, config.strokeWidth * 0.34);
      ctx.translate(-0.22, -0.22);
      for (const p2d of paths) ctx.stroke(p2d);
    }
    ctx.restore();

    ctx.restore();
  };

  // RGB Chromatic Glitch Split during Glitch Jolt animation
  if (Math.abs(pose.glitchOffset) > 1.5) {
    drawSinglePass(-pose.glitchOffset * 0.65, '#EF4444', 0.48);
    drawSinglePass(pose.glitchOffset * 0.65, '#06B6D4', 0.48);
  }
  drawSinglePass(0);

  // 7. Optional Crisp Creator Label / Banner below 3D Icon
  if (config.showLabel && config.labelText.trim()) {
    const labelY = cy + baseRadius * 1.48 * Math.min(1.15, config.scale) + 28 * s;
    const labelP = easeOutBack(clamp(time / 0.55, 0, 1));
    ctx.save();
    ctx.translate(cx, labelY);
    ctx.scale(labelP, labelP);
    ctx.font = `900 ${Math.round(52 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const txt = config.labelText.trim();
    const tw = ctx.measureText(txt).width;
    const padX = 36 * s;
    const pillW = Math.min(width * 0.86, tw + padX * 2);
    const pillH = 80 * s;

    ctx.shadowColor = 'rgba(2, 6, 23, 0.38)';
    ctx.shadowBlur = 24 * s;
    ctx.shadowOffsetY = 8 * s;
    ctx.fillStyle = config.material === 'hazard' ? '#111827' : 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, 18 * s);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = mat.glowColor;
    ctx.lineWidth = 3 * s;
    ctx.stroke();

    ctx.fillStyle = config.labelColor || '#FFFFFF';
    ctx.fillText(txt, 0, 2 * s, pillW - 36 * s);
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// EXPORTS (TRANSPARENT PNG & 1080p 3D MOTION VIDEO WITH ALPHA SUPPORT)
// ============================================================================
export interface MotionIconVideoExportResult {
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

export async function exportMotionIconPng(
  config: MotionIconConfig,
  time: number,
  opts: MotionIconRenderOptions = {}
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getIconCanvasSize(config.aspect);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Could not initialize PNG canvas');

  renderMotionIconFrame(ctx, width, height, config, time, { ...opts, isRecording: true });

  return new Promise((resolve, reject) => {
    c.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG'));
        return;
      }
      resolve({
        blob,
        filename: `yt-3d-icon-${config.iconId}.png`,
      });
    }, 'image/png');
  });
}

export async function recordMotionIconVideo(
  config: MotionIconConfig,
  opts: MotionIconRenderOptions = {},
  onProgress?: (pct: number, currentSec: number) => void
): Promise<MotionIconVideoExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getIconCanvasSize(config.aspect);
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
  renderMotionIconFrame(ctx, width, height, config, 0, { ...opts, isRecording: true });

  const stream = canvas.captureStream(fps);
  const chunks: Blob[] = [];
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 16_000_000,
    });
  } catch {
    recorder = new MediaRecorder(stream, { videoBitsPerSecond: 12_000_000 });
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<MotionIconVideoExportResult>((resolve, reject) => {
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
      resolve({
        blob,
        filename: `yt-3d-icon-${config.iconId}-${config.animation}-${config.aspect.replace(':', 'x')}.${ext}`,
        mimeType,
      });
    };

    recorder.start(250);
    const startMs = performance.now();

    const step = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const clampedSec = Math.min(durationSec, elapsedSec);

      renderMotionIconFrame(ctx, width, height, config, clampedSec, {
        ...opts,
        isRecording: true,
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
