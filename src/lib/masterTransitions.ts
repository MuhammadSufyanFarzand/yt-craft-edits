import { MasterTransitionType } from '../types/masterStudio';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 4);
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Draws an A -> B full-frame transition between an optional outgoing canvas (prevCanvas)
 * and the incoming canvas (nextCanvas) at normalized progress p in [0..1].
 */
export function renderFullFrameTransition(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  prevCanvas: HTMLCanvasElement | null,
  nextCanvas: HTMLCanvasElement,
  transition: MasterTransitionType,
  rawProgress: number
) {
  const p = clamp01(rawProgress);
  if (transition === 'none' || p >= 0.999) {
    ctx.drawImage(nextCanvas, 0, 0, width, height);
    return;
  }

  const e = easeInOutCubic(p);

  switch (transition) {
    case 'crossfade': {
      if (prevCanvas) {
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.drawImage(prevCanvas, 0, 0, width, height);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = e;
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      ctx.restore();
      return;
    }

    case 'dip-black': {
      ctx.save();
      if (p < 0.5) {
        const outP = easeOutCubic(1 - p * 2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
        if (prevCanvas) {
          ctx.globalAlpha = outP;
          ctx.drawImage(prevCanvas, 0, 0, width, height);
        }
      } else {
        const inP = easeOutCubic((p - 0.5) * 2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = inP;
        ctx.drawImage(nextCanvas, 0, 0, width, height);
      }
      ctx.restore();
      return;
    }

    case 'dip-white': {
      const flashPeak = Math.sin(p * Math.PI);
      ctx.save();
      if (p < 0.5) {
        if (prevCanvas) ctx.drawImage(prevCanvas, 0, 0, width, height);
      } else {
        ctx.drawImage(nextCanvas, 0, 0, width, height);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = Math.min(1, Math.pow(flashPeak, 0.72));
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      return;
    }

    case 'film-burn': {
      const glow = Math.sin(p * Math.PI);
      ctx.save();
      if (prevCanvas && p < 0.65) {
        ctx.globalAlpha = 1 - clamp01((p - 0.25) / 0.4);
        ctx.drawImage(prevCanvas, 0, 0, width, height);
      }
      if (p > 0.3) {
        ctx.globalAlpha = clamp01((p - 0.3) / 0.55);
        ctx.drawImage(nextCanvas, 0, 0, width, height);
      }
      // Warm cinematic light-leak burn sweeping across frame
      ctx.globalCompositeOperation = 'screen';
      const cx = width * (0.15 + 0.7 * p);
      const cy = height * (0.38 + 0.24 * Math.sin(p * Math.PI));
      const grad = ctx.createRadialGradient(cx, cy, width * 0.04, cx, cy, width * 0.85);
      grad.addColorStop(0, `rgba(255, 245, 200, ${0.95 * glow})`);
      grad.addColorStop(0.32, `rgba(255, 140, 32, ${0.82 * glow})`);
      grad.addColorStop(0.68, `rgba(220, 45, 18, ${0.52 * glow})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      return;
    }

    case 'slide-left': {
      const dx = e * width;
      ctx.save();
      if (prevCanvas) {
        ctx.drawImage(prevCanvas, -dx, 0, width, height);
      }
      ctx.drawImage(nextCanvas, width - dx, 0, width, height);
      ctx.restore();
      return;
    }

    case 'slide-right': {
      const dx = e * width;
      ctx.save();
      if (prevCanvas) {
        ctx.drawImage(prevCanvas, dx, 0, width, height);
      }
      ctx.drawImage(nextCanvas, -width + dx, 0, width, height);
      ctx.restore();
      return;
    }

    case 'slide-up': {
      const dy = e * height;
      ctx.save();
      if (prevCanvas) {
        ctx.drawImage(prevCanvas, 0, -dy, width, height);
      }
      ctx.drawImage(nextCanvas, 0, height - dy, width, height);
      ctx.restore();
      return;
    }

    case 'slide-down': {
      const dy = e * height;
      ctx.save();
      if (prevCanvas) {
        ctx.drawImage(prevCanvas, 0, dy, width, height);
      }
      ctx.drawImage(nextCanvas, 0, -height + dy, width, height);
      ctx.restore();
      return;
    }

    case 'zoom-in': {
      ctx.save();
      if (prevCanvas && p < 0.65) {
        const prevScale = 1 + easeInOutCubic(p / 0.65) * 0.45;
        ctx.save();
        ctx.globalAlpha = 1 - clamp01((p - 0.25) / 0.4);
        ctx.translate(width * 0.5, height * 0.5);
        ctx.scale(prevScale, prevScale);
        ctx.drawImage(prevCanvas, -width * 0.5, -height * 0.5, width, height);
        ctx.restore();
      }
      const nextScale = 0.62 + 0.38 * easeOutQuart(p);
      ctx.save();
      ctx.globalAlpha = clamp01(p * 1.45);
      ctx.translate(width * 0.5, height * 0.5);
      ctx.scale(nextScale, nextScale);
      ctx.drawImage(nextCanvas, -width * 0.5, -height * 0.5, width, height);
      ctx.restore();
      ctx.restore();
      return;
    }

    case 'zoom-out': {
      ctx.save();
      if (prevCanvas && p < 0.6) {
        const prevScale = 1 - easeInOutCubic(p / 0.6) * 0.28;
        ctx.save();
        ctx.globalAlpha = 1 - clamp01((p - 0.15) / 0.45);
        ctx.translate(width * 0.5, height * 0.5);
        ctx.scale(prevScale, prevScale);
        ctx.drawImage(prevCanvas, -width * 0.5, -height * 0.5, width, height);
        ctx.restore();
      }
      const nextScale = 1.48 - 0.48 * easeOutQuart(p);
      ctx.save();
      ctx.globalAlpha = clamp01(p * 1.4);
      ctx.translate(width * 0.5, height * 0.5);
      ctx.scale(nextScale, nextScale);
      ctx.drawImage(nextCanvas, -width * 0.5, -height * 0.5, width, height);
      ctx.restore();
      ctx.restore();
      return;
    }

    case 'spin-zoom': {
      const spinWave = Math.sin(p * Math.PI);
      ctx.save();
      if (p < 0.5) {
        const t1 = p * 2;
        const rot = easeInOutCubic(t1) * 0.42;
        const sc = 1 + easeInOutCubic(t1) * 0.42;
        if (prevCanvas) {
          ctx.translate(width * 0.5, height * 0.5);
          ctx.rotate(rot);
          ctx.scale(sc, sc);
          ctx.drawImage(prevCanvas, -width * 0.5, -height * 0.5, width, height);
        }
      } else {
        const t2 = (p - 0.5) * 2;
        const rot = -(1 - easeOutQuart(t2)) * 0.42;
        const sc = 1.42 - easeOutQuart(t2) * 0.42;
        ctx.translate(width * 0.5, height * 0.5);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        ctx.drawImage(nextCanvas, -width * 0.5, -height * 0.5, width, height);
      }
      ctx.restore();
      // Subtle whip motion highlight at apex
      if (spinWave > 0.25) {
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${(spinWave - 0.25) * 0.22})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      return;
    }

    case 'wipe-left': {
      if (prevCanvas) ctx.drawImage(prevCanvas, 0, 0, width, height);
      const cutX = width * (1 - e);
      ctx.save();
      ctx.beginPath();
      ctx.rect(cutX, 0, width - cutX, height);
      ctx.clip();
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      ctx.restore();
      // Subtle crisp edge gleam
      if (e > 0.02 && e < 0.98) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(cutX - 2, 0, 4, height);
        ctx.restore();
      }
      return;
    }

    case 'wipe-right': {
      if (prevCanvas) ctx.drawImage(prevCanvas, 0, 0, width, height);
      const revealW = width * e;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, revealW, height);
      ctx.clip();
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      ctx.restore();
      if (e > 0.02 && e < 0.98) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(revealW - 2, 0, 4, height);
        ctx.restore();
      }
      return;
    }

    case 'circle-iris': {
      if (prevCanvas) ctx.drawImage(prevCanvas, 0, 0, width, height);
      const maxR = Math.hypot(width * 0.5, height * 0.5) * 1.04;
      const r = maxR * easeOutCubic(p);
      ctx.save();
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, Math.max(1, r), 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      ctx.restore();
      return;
    }

    case 'split-curtain': {
      if (prevCanvas) ctx.drawImage(prevCanvas, 0, 0, width, height);
      const halfOpen = (width * 0.5) * e;
      ctx.save();
      ctx.beginPath();
      ctx.rect(width * 0.5 - halfOpen, 0, halfOpen * 2, height);
      ctx.clip();
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      ctx.restore();
      return;
    }

    case 'blur-dissolve': {
      const blurAmt = Math.sin(p * Math.PI) * Math.max(8, Math.round(Math.min(width, height) * 0.024));
      ctx.save();
      if (prevCanvas && p < 0.72) {
        ctx.save();
        ctx.globalAlpha = 1 - clamp01((p - 0.15) / 0.55);
        ctx.filter = `blur(${blurAmt.toFixed(1)}px)`;
        ctx.drawImage(prevCanvas, 0, 0, width, height);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = clamp01(e * 1.15);
      ctx.filter = `blur(${blurAmt.toFixed(1)}px)`;
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      ctx.restore();
      ctx.restore();
      return;
    }

    case 'glitch-cut': {
      const intensity = Math.sin(p * Math.PI);
      const baseImg = p < 0.48 && prevCanvas ? prevCanvas : nextCanvas;
      const altImg = p < 0.48 ? nextCanvas : prevCanvas ?? nextCanvas;
      ctx.drawImage(baseImg, 0, 0, width, height);

      // Horizontal RGB glitch slices
      const slices = 9;
      const sliceH = height / slices;
      for (let i = 0; i < slices; i++) {
        const wave = Math.sin(p * 37 + i * 2.17);
        if (Math.abs(wave) < 0.25) continue;
        const shift = wave * intensity * width * 0.12;
        const src = i % 2 === 0 ? altImg : baseImg;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, i * sliceH, width, sliceH * 0.92);
        ctx.clip();
        ctx.drawImage(src, shift, 0, width, height);
        ctx.fillStyle = i % 2 === 0 ? `rgba(239, 68, 68, ${0.18 * intensity})` : `rgba(34, 211, 238, ${0.18 * intensity})`;
        ctx.fillRect(0, i * sliceH, width, sliceH * 0.92);
        ctx.restore();
      }
      return;
    }

    default:
      ctx.drawImage(nextCanvas, 0, 0, width, height);
  }
}

export interface OverlayTransitionTransform {
  alphaMul: number;
  offsetX: number;
  offsetY: number;
  scaleMul: number;
  rotateDeg: number;
  blurPx: number;
  clipMode: 'none' | 'wipe-left' | 'wipe-right' | 'circle-iris' | 'split-curtain';
  clipProgress: number;
  flashColor: string | null;
  flashAlpha: number;
  glitchIntensity: number;
}

/**
 * Computes per-frame geometric, opacity, clip, and flash parameters for an Overlay / Linked-Tool clip's
 * entry or exit transition at normalized visibility progress p in [0..1] (0 = hidden, 1 = fully visible).
 */
export function computeOverlayTransition(
  transition: MasterTransitionType,
  rawProgress: number,
  width: number,
  height: number,
  isExit: boolean
): OverlayTransitionTransform {
  const p = clamp01(rawProgress);
  const res: OverlayTransitionTransform = {
    alphaMul: 1,
    offsetX: 0,
    offsetY: 0,
    scaleMul: 1,
    rotateDeg: 0,
    blurPx: 0,
    clipMode: 'none',
    clipProgress: 1,
    flashColor: null,
    flashAlpha: 0,
    glitchIntensity: 0,
  };

  if (transition === 'none' || p >= 0.999) return res;

  const e = easeOutCubic(p);
  const inv = 1 - e;
  const dirSign = isExit ? -1 : 1;

  switch (transition) {
    case 'crossfade':
      res.alphaMul = e;
      break;
    case 'dip-black':
      res.alphaMul = clamp01(p * 1.4);
      res.flashColor = '#000000';
      res.flashAlpha = Math.sin(p * Math.PI) * 0.85;
      break;
    case 'dip-white':
      res.alphaMul = clamp01(p * 1.6);
      res.flashColor = '#FFFFFF';
      res.flashAlpha = Math.sin(p * Math.PI) * 0.92;
      break;
    case 'film-burn':
      res.alphaMul = clamp01(p * 1.4);
      res.flashColor = '#FB923C';
      res.flashAlpha = Math.sin(p * Math.PI) * 0.72;
      break;
    case 'slide-left':
      res.offsetX = inv * width * 0.85 * dirSign;
      res.alphaMul = clamp01(p * 2.2);
      break;
    case 'slide-right':
      res.offsetX = -inv * width * 0.85 * dirSign;
      res.alphaMul = clamp01(p * 2.2);
      break;
    case 'slide-up':
      res.offsetY = inv * height * 0.78 * dirSign;
      res.alphaMul = clamp01(p * 2.2);
      break;
    case 'slide-down':
      res.offsetY = -inv * height * 0.78 * dirSign;
      res.alphaMul = clamp01(p * 2.2);
      break;
    case 'zoom-in':
      res.scaleMul = 0.55 + 0.45 * easeOutQuart(p);
      res.alphaMul = clamp01(p * 1.8);
      break;
    case 'zoom-out':
      res.scaleMul = 1.45 - 0.45 * easeOutQuart(p);
      res.alphaMul = clamp01(p * 1.8);
      break;
    case 'spin-zoom':
      res.scaleMul = 0.58 + 0.42 * easeOutQuart(p);
      res.rotateDeg = -inv * 26 * dirSign;
      res.alphaMul = clamp01(p * 1.9);
      break;
    case 'wipe-left':
      res.clipMode = 'wipe-left';
      res.clipProgress = e;
      break;
    case 'wipe-right':
      res.clipMode = 'wipe-right';
      res.clipProgress = e;
      break;
    case 'circle-iris':
      res.clipMode = 'circle-iris';
      res.clipProgress = e;
      break;
    case 'split-curtain':
      res.clipMode = 'split-curtain';
      res.clipProgress = e;
      break;
    case 'blur-dissolve':
      res.alphaMul = e;
      res.blurPx = inv * Math.max(8, Math.round(Math.min(width, height) * 0.022));
      break;
    case 'glitch-cut':
      res.alphaMul = clamp01(p * 1.7);
      res.glitchIntensity = Math.sin(p * Math.PI);
      res.offsetX = Math.sin(p * 42) * res.glitchIntensity * width * 0.04;
      break;
    default:
      res.alphaMul = e;
  }

  return res;
}
