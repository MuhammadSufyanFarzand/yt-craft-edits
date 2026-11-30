import {
  AVATAR_PERSONAS,
  AvatarPersona,
  computeReviewTotalDuration,
  getEffectiveStepCount,
  isScreenCoverDirection,
  ReviewAspect,
  ReviewCardTheme,
  ReviewCommentItem,
  ReviewCommentsConfig,
} from '../types/reviewComments';
import { exportSmoothCanvasVideo, seekVideoExact } from './smoothVideoExporter';

export type ReviewBgMediaSource = HTMLVideoElement | HTMLImageElement | null;

export interface ReviewRenderOptions {
  media?: ReviewBgMediaSource;
  isRecording?: boolean;
}

export function getReviewCanvasSize(aspect: ReviewAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function easeOutBack(t: number, overshoot = 1.15): number {
  const x = clamp(t, 0, 1) - 1;
  return 1 + (overshoot + 1) * x * x * x + overshoot * x * x;
}

function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Detect whether a string begins with / predominantly uses RTL Arabic/Urdu script */
function isRtlText(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

/** Detect whether a comment consists purely of emojis/symbols (no letters or digits) */
function isEmojiOnlyText(text: string): boolean {
  const trimmed = (text || '').trim();
  if (!trimmed) return false;
  return !/[\p{L}\p{N}]/u.test(trimmed);
}

/** Sync uploaded HTMLVideoElement during live playback */
export function syncReviewCommentsVideo(
  media: ReviewBgMediaSource | undefined,
  currentTime: number,
  isPlaying: boolean
) {
  if (!(media instanceof HTMLVideoElement) || media.readyState < 1) return;
  const dur = Number.isFinite(media.duration) && media.duration > 0.1 ? media.duration : 10;
  const targetTime = Math.max(0, Math.min(dur - 0.03, currentTime % dur));
  media.muted = true;
  media.loop = true;

  if (isPlaying) {
    if (Math.abs(media.currentTime - targetTime) > 0.35) {
      try {
        media.currentTime = targetTime;
      } catch {
        // ignore seek race
      }
    }
    if (media.paused) {
      media.play().catch(() => {});
    }
  } else {
    if (!media.paused) media.pause();
    if (Math.abs(media.currentTime - targetTime) > 0.05) {
      try {
        media.currentTime = targetTime;
      } catch {
        // ignore
      }
    }
  }
}

// ============================================================================
// CACHED PROCEDURAL PORTRAIT AVATARS (Unique DP per persona + smooth privacy blur)
// ============================================================================

const avatarCache = new Map<string, HTMLCanvasElement>();

function drawSharpPersonaPortrait(ctx: CanvasRenderingContext2D, persona: AvatarPersona, size: number) {
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.5;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Studio portrait radial gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, persona.bgA);
  bg.addColorStop(1, persona.bgB);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Soft studio rim halo
  const halo = ctx.createRadialGradient(cx * 0.85, cy * 0.6, r * 0.1, cx, cy, r * 1.15);
  halo.addColorStop(0, 'rgba(255,255,255,0.22)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Back hair layer for long / wavy / hijab styles
  if (persona.hairStyle === 'wavy' || persona.hairStyle === 'bob') {
    ctx.fillStyle = persona.hair;
    ctx.beginPath();
    ctx.ellipse(cx, cy * 0.96, r * 0.56, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (persona.hairStyle === 'hijab') {
    ctx.fillStyle = persona.shirt;
    ctx.beginPath();
    ctx.ellipse(cx, cy * 1.02, r * 0.62, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shoulders & shirt
  ctx.fillStyle = persona.shirt;
  ctx.beginPath();
  ctx.ellipse(cx, size * 1.02, r * 0.78, r * 0.52, 0, Math.PI, 0, false);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  // Subtle jacket/collar shading
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.24, size * 0.72);
  ctx.lineTo(cx, size * 0.92);
  ctx.lineTo(cx + r * 0.24, size * 0.72);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.fillStyle = persona.skin;
  ctx.fillRect(cx - r * 0.14, cy + r * 0.18, r * 0.28, r * 0.34);

  // Ears
  ctx.beginPath();
  ctx.arc(cx - r * 0.33, cy - r * 0.04, r * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.33, cy - r * 0.04, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Head oval
  ctx.fillStyle = persona.skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.08, r * 0.34, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle facial features (eyes + gentle smile so blurred photo reads as a real portrait)
  ctx.fillStyle = 'rgba(20,15,12,0.72)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.12, cy - r * 0.1, r * 0.04, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.12, cy - r * 0.1, r * 0.04, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(90,40,30,0.55)';
  ctx.lineWidth = Math.max(1.5, size * 0.025);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.04, r * 0.11, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  // Beard
  if (persona.beard) {
    ctx.fillStyle = persona.hair;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.02, r * 0.32, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Front hair / cap
  ctx.fillStyle = persona.hair;
  if (persona.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.52, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.35, Math.PI, 0);
    ctx.fill();
  } else if (persona.hairStyle === 'cap') {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.36, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - r * 0.38, cy - r * 0.22, r * 0.88, r * 0.1);
  } else if (persona.hairStyle === 'curly') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * r * 0.14, cy - r * 0.38 + Math.abs(i) * r * 0.05, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (persona.hairStyle === 'hijab') {
    // Inner face framing scarf arch
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = size * 0.04;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.06, r * 0.37, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.35, Math.PI * 1.04, -Math.PI * 0.04);
    ctx.quadraticCurveTo(cx, cy - r * 0.18, cx - r * 0.35, cy - r * 0.15);
    ctx.fill();
  }

  // Glasses
  if (persona.glasses) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1.8, size * 0.028);
    ctx.strokeRect(cx - r * 0.25, cy - r * 0.17, r * 0.2, r * 0.14);
    ctx.strokeRect(cx + r * 0.05, cy - r * 0.17, r * 0.2, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.05, cy - r * 0.11);
    ctx.lineTo(cx + r * 0.05, cy - r * 0.11);
    ctx.stroke();
  }

  ctx.restore();
}

function getPersonaAvatarCanvas(avatarId: string, blurPx: number): HTMLCanvasElement {
  const roundedBlur = Math.round(clamp(blurPx, 0, 22));
  const key = `${avatarId}:${roundedBlur}`;
  const existing = avatarCache.get(key);
  if (existing) return existing;

  const persona = AVATAR_PERSONAS.find((p) => p.id === avatarId) ?? AVATAR_PERSONAS[0];
  const size = 128;

  const sharp = document.createElement('canvas');
  sharp.width = size;
  sharp.height = size;
  const sCtx = sharp.getContext('2d');
  if (sCtx) {
    drawSharpPersonaPortrait(sCtx, persona, size);
  }

  if (roundedBlur <= 0) {
    avatarCache.set(key, sharp);
    return sharp;
  }

  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const oCtx = out.getContext('2d');
  if (oCtx) {
    oCtx.save();
    oCtx.beginPath();
    oCtx.arc(size * 0.5, size * 0.5, size * 0.5, 0, Math.PI * 2);
    oCtx.clip();

    // Multi-pass downsample + ctx.filter blur ensures genuine privacy blur in every browser
    const downFactor = Math.max(2, Math.round(roundedBlur * 0.65));
    const smallW = Math.max(10, Math.round(size / downFactor));
    const small = document.createElement('canvas');
    small.width = smallW;
    small.height = smallW;
    const smCtx = small.getContext('2d');
    if (smCtx) {
      smCtx.imageSmoothingEnabled = true;
      smCtx.imageSmoothingQuality = 'high';
      smCtx.drawImage(sharp, 0, 0, smallW, smallW);
    }

    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    if ('filter' in oCtx) {
      oCtx.filter = `blur(${Math.round(roundedBlur * 0.9)}px)`;
    }
    // Slight bleed zoom prevents darkened edge halo inside the avatar circle
    const pad = size * 0.12;
    oCtx.drawImage(small, -pad, -pad, size + pad * 2, size + pad * 2);
    oCtx.filter = 'none';
    oCtx.restore();
  }

  if (avatarCache.size > 120) {
    const firstKey = avatarCache.keys().next().value;
    if (firstKey) avatarCache.delete(firstKey);
  }
  avatarCache.set(key, out);
  return out;
}

// ============================================================================
// CACHED BLURRED USERNAME RENDERER (Reliable privacy blur on commenter names)
// ============================================================================

const nameBlurCache = new Map<string, HTMLCanvasElement>();

function getBlurredNameCanvas(
  text: string,
  font: string,
  color: string,
  blurPx: number
): HTMLCanvasElement {
  const b = Math.round(clamp(blurPx, 0, 18));
  const key = `${text}|${font}|${color}|${b}`;
  const cached = nameBlurCache.get(key);
  if (cached) return cached;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = font;
  const metrics = mCtx.measureText(text || '@user');
  const fontSizeMatch = font.match(/(\d+(?:\.\d+)?)px/);
  const fontPx = fontSizeMatch ? Number(fontSizeMatch[1]) : 24;

  const pad = Math.ceil(b * 2.2) + 8;
  const cw = Math.ceil(metrics.width) + pad * 2;
  const ch = Math.ceil(fontPx * 1.45) + pad * 2;

  const sharp = document.createElement('canvas');
  sharp.width = Math.max(16, cw);
  sharp.height = Math.max(16, ch);
  const sCtx = sharp.getContext('2d')!;
  sCtx.font = font;
  sCtx.fillStyle = color;
  sCtx.textAlign = 'left';
  sCtx.textBaseline = 'middle';
  sCtx.fillText(text || '@user', pad, ch * 0.5);

  if (b <= 0) {
    nameBlurCache.set(key, sharp);
    return sharp;
  }

  const out = document.createElement('canvas');
  out.width = sharp.width;
  out.height = sharp.height;
  const oCtx = out.getContext('2d')!;

  // Downscale + upscale + CSS filter blur = silky censored-name look everywhere
  const scale = clamp(1 / (1 + b * 0.24), 0.14, 0.75);
  const sm = document.createElement('canvas');
  sm.width = Math.max(8, Math.round(sharp.width * scale));
  sm.height = Math.max(6, Math.round(sharp.height * scale));
  const smCtx = sm.getContext('2d')!;
  smCtx.imageSmoothingEnabled = true;
  smCtx.imageSmoothingQuality = 'high';
  smCtx.drawImage(sharp, 0, 0, sm.width, sm.height);

  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  if ('filter' in oCtx) {
    oCtx.filter = `blur(${(b * 0.68).toFixed(1)}px)`;
  }
  oCtx.drawImage(sm, 0, 0, out.width, out.height);
  // Second faint pass increases legibility of the censored shape without revealing letters
  oCtx.globalAlpha = 0.65;
  oCtx.drawImage(sm, 0, 0, out.width, out.height);
  oCtx.filter = 'none';
  oCtx.globalAlpha = 1;

  if (nameBlurCache.size > 160) {
    const firstKey = nameBlurCache.keys().next().value;
    if (firstKey) nameBlurCache.delete(firstKey);
  }
  nameBlurCache.set(key, out);
  return out;
}

// ============================================================================
// BLURRED VIDEO / DEMO BACKDROP RENDERER (Fast offscreen blur with zero edge fringes)
// ============================================================================

let bgBlurCanvas: HTMLCanvasElement | null = null;
let bgTempCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(slot: 'blur' | 'temp', w: number, h: number): HTMLCanvasElement {
  let c = slot === 'blur' ? bgBlurCanvas : bgTempCanvas;
  if (!c) {
    c = document.createElement('canvas');
    if (slot === 'blur') bgBlurCanvas = c;
    else bgTempCanvas = c;
  }
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c;
}

/** Draws a rich animated studio video-like backdrop when no video is uploaded yet */
function drawDefaultDemoFootage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number
) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0B132B');
  g.addColorStop(0.45, '#1C2541');
  g.addColorStop(1, '#0F172A');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Moving cinematic studio lights / bokeh scene so blur slider responds immediately
  const orbs = [
    { x: 0.22 + Math.sin(timeSec * 0.42) * 0.08, y: 0.28 + Math.cos(timeSec * 0.35) * 0.07, r: 0.36, c: 'rgba(56, 189, 248, 0.32)' },
    { x: 0.78 + Math.cos(timeSec * 0.38) * 0.09, y: 0.36 + Math.sin(timeSec * 0.45) * 0.08, r: 0.34, c: 'rgba(245, 158, 11, 0.28)' },
    { x: 0.52 + Math.sin(timeSec * 0.3 + 1.4) * 0.1, y: 0.76 + Math.cos(timeSec * 0.32) * 0.06, r: 0.4, c: 'rgba(99, 102, 241, 0.30)' },
    { x: 0.35 + Math.cos(timeSec * 0.55) * 0.07, y: 0.62 + Math.sin(timeSec * 0.4) * 0.07, r: 0.24, c: 'rgba(236, 72, 153, 0.22)' },
  ];

  const baseR = Math.max(w, h);
  for (const orb of orbs) {
    const ox = orb.x * w;
    const oy = orb.y * h;
    const rad = orb.r * baseR;
    const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, rad);
    rg.addColorStop(0, orb.c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle animated architectural / desk video shapes so lowering blur shows real motion
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = Math.max(2, w * 0.0025);
  const shift = (timeSec * 36) % (w * 0.18);
  for (let i = -1; i < 8; i++) {
    const x = i * (w * 0.18) + shift;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - w * 0.12, h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlurredBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: ReviewCommentsConfig,
  timeSec: number,
  media: ReviewBgMediaSource | undefined
) {
  if (config.transparentBg) return;

  const hasVideo = media instanceof HTMLVideoElement && media.readyState >= 2 && media.videoWidth > 0;
  const hasImage = media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0;
  const blurPx = clamp(config.bgBlur, 0, 48);
  const zoom = clamp(config.bgZoom, 1, 1.5);

  // Automatic extra zoom bleed when blurred so Gaussian edges never pull in transparent/black borders
  const bleedScale = zoom + (blurPx > 0 ? clamp(blurPx / 260, 0.04, 0.18) : 0);

  if (blurPx <= 0.5) {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(bleedScale, bleedScale);
    ctx.translate(-w * 0.5, -h * 0.5);
    if (hasVideo || hasImage) {
      drawCoverMedia(ctx, media!, w, h);
    } else {
      drawDefaultDemoFootage(ctx, w, h, timeSec);
    }
    ctx.restore();
  } else {
    // Downscale into fast offscreen canvas + apply smooth Gaussian blur = super-fast 60fps smooth video blur!
    const downScale = blurPx > 14 ? 0.28 : 0.42;
    const bw = Math.max(64, Math.round(w * downScale));
    const bh = Math.max(64, Math.round(h * downScale));
    const temp = getScratchCanvas('temp', bw, bh);
    const tCtx = temp.getContext('2d')!;
    tCtx.clearRect(0, 0, bw, bh);
    tCtx.save();
    tCtx.translate(bw * 0.5, bh * 0.5);
    tCtx.scale(bleedScale, bleedScale);
    tCtx.translate(-bw * 0.5, -bh * 0.5);
    if (hasVideo || hasImage) {
      drawCoverMedia(tCtx, media!, bw, bh);
    } else {
      drawDefaultDemoFootage(tCtx, bw, bh, timeSec);
    }
    tCtx.restore();

    const blurred = getScratchCanvas('blur', bw, bh);
    const bCtx = blurred.getContext('2d')!;
    bCtx.clearRect(0, 0, bw, bh);
    bCtx.save();
    if ('filter' in bCtx) {
      bCtx.filter = `blur(${(blurPx * downScale).toFixed(1)}px)`;
    }
    bCtx.drawImage(temp, 0, 0, bw, bh);
    bCtx.filter = 'none';
    bCtx.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(blurred, 0, 0, w, h);
    ctx.restore();
  }

  // Soft contrast dim scrim so foreground comment text is effortlessly legible over any video
  if (config.bgDim > 0.005) {
    ctx.fillStyle = `rgba(4, 8, 18, ${clamp(config.bgDim, 0, 0.9)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Gentle cinematic vignette framing the center review feed
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.28,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2, 6, 16, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawCoverMedia(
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

  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(media, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
}

// ============================================================================
// COMMENT CARD THEME STYLING & MULTI-LINE TEXT LAYOUT
// ============================================================================

interface CardPalette {
  bg: string;
  bgActive: string;
  border: string;
  borderActive: string;
  nameColor: string;
  textColor: string;
  metaColor: string;
  badgeBg: string;
  badgeText: string;
  starFill: string;
  starEmpty: string;
  accentBar?: string;
}

function getCardPalette(theme: ReviewCardTheme): CardPalette {
  switch (theme) {
    case 'clean-light':
      return {
        bg: 'rgba(255, 255, 255, 0.93)',
        bgActive: 'rgba(255, 255, 255, 0.99)',
        border: 'rgba(226, 232, 240, 0.95)',
        borderActive: 'rgba(59, 130, 246, 0.45)',
        nameColor: '#334155',
        textColor: '#0F172A',
        metaColor: '#64748B',
        badgeBg: 'rgba(37, 99, 235, 0.12)',
        badgeText: '#1D4ED8',
        starFill: '#F59E0B',
        starEmpty: '#CBD5E1',
      };
    case 'five-star-gold':
      return {
        bg: 'rgba(255, 253, 248, 0.94)',
        bgActive: 'rgba(255, 255, 255, 0.99)',
        border: 'rgba(245, 158, 11, 0.36)',
        borderActive: 'rgba(245, 158, 11, 0.78)',
        nameColor: '#451A03',
        textColor: '#1C1917',
        metaColor: '#78716C',
        badgeBg: 'rgba(245, 158, 11, 0.16)',
        badgeText: '#B45309',
        starFill: '#F59E0B',
        starEmpty: '#E7E5E4',
      };
    case 'frosted-glass':
      return {
        bg: 'rgba(20, 28, 48, 0.56)',
        bgActive: 'rgba(24, 34, 58, 0.74)',
        border: 'rgba(255, 255, 255, 0.22)',
        borderActive: 'rgba(255, 255, 255, 0.46)',
        nameColor: '#E2E8F0',
        textColor: '#FFFFFF',
        metaColor: '#CBD5E1',
        badgeBg: 'rgba(255, 255, 255, 0.16)',
        badgeText: '#F8FAFC',
        starFill: '#FBBF24',
        starEmpty: 'rgba(255,255,255,0.22)',
      };
    case 'shorts-translucent':
      return {
        bg: 'rgba(15, 15, 24, 0.76)',
        bgActive: 'rgba(20, 20, 34, 0.92)',
        border: 'rgba(148, 163, 184, 0.24)',
        borderActive: 'rgba(167, 139, 250, 0.65)',
        nameColor: '#CBD5E1',
        textColor: '#F8FAFC',
        metaColor: '#94A3B8',
        badgeBg: 'rgba(139, 92, 246, 0.24)',
        badgeText: '#DDD6FE',
        starFill: '#FBBF24',
        starEmpty: 'rgba(255,255,255,0.18)',
      };
    case 'forum-thread':
      return {
        bg: 'rgba(20, 24, 31, 0.88)',
        bgActive: 'rgba(26, 32, 42, 0.97)',
        border: 'rgba(71, 85, 105, 0.45)',
        borderActive: 'rgba(249, 115, 22, 0.72)',
        nameColor: '#CBD5E1',
        textColor: '#F1F5F9',
        metaColor: '#94A3B8',
        badgeBg: 'rgba(249, 115, 22, 0.18)',
        badgeText: '#FDBA74',
        starFill: '#FB923C',
        starEmpty: '#334155',
        accentBar: '#F97316',
      };
    case 'youtube-dark':
    default:
      return {
        bg: 'rgba(20, 22, 28, 0.86)',
        bgActive: 'rgba(26, 29, 38, 0.96)',
        border: 'rgba(255, 255, 255, 0.14)',
        borderActive: 'rgba(96, 165, 250, 0.55)',
        nameColor: '#CBD5E1',
        textColor: '#F8FAFC',
        metaColor: '#94A3B8',
        badgeBg: 'rgba(59, 130, 246, 0.2)',
        badgeText: '#93C5FD',
        starFill: '#FBBF24',
        starEmpty: 'rgba(255,255,255,0.18)',
      };
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const clean = (text || '').trim();
  if (!clean) return [''];
  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
        if (lines.length >= maxLines) break;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    if (lines.length >= maxLines) break;
  }

  return lines.slice(0, maxLines);
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  fill: string
) {
  const innerR = outerR * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawThumbUpIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.35, -s * 0.08);
  ctx.lineTo(-s * 0.1, -s * 0.08);
  ctx.lineTo(s * 0.02, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.16, -s * 0.42, s * 0.14, -s * 0.18);
  ctx.lineTo(s * 0.1, -s * 0.08);
  ctx.lineTo(s * 0.36, -s * 0.08);
  ctx.quadraticCurveTo(s * 0.44, -s * 0.08, s * 0.4, s * 0.06);
  ctx.lineTo(s * 0.32, s * 0.34);
  ctx.quadraticCurveTo(s * 0.28, s * 0.42, s * 0.18, s * 0.42);
  ctx.lineTo(-s * 0.16, s * 0.42);
  ctx.lineTo(-s * 0.16, -s * 0.08);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(-s * 0.44, -s * 0.08, s * 0.18, s * 0.5);
  ctx.restore();
}

function drawReplyBubbleIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.11);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.38, -s * 0.3);
  ctx.lineTo(s * 0.38, -s * 0.3);
  ctx.lineTo(s * 0.38, s * 0.22);
  ctx.lineTo(-s * 0.06, s * 0.22);
  ctx.lineTo(-s * 0.3, s * 0.42);
  ctx.lineTo(-s * 0.28, s * 0.22);
  ctx.lineTo(-s * 0.38, s * 0.22);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

interface MeasuredCard {
  width: number;
  height: number;
  lines: string[];
  bodyFontPx: number;
  lineHeight: number;
  padX: number;
  padY: number;
  avatarSize: number;
  isRtl: boolean;
  isEmojiOnly: boolean;
}

function measureCommentCard(
  ctx: CanvasRenderingContext2D,
  item: ReviewCommentItem,
  config: ReviewCommentsConfig,
  canvasW: number,
  canvasH: number
): MeasuredCard {
  const isPortrait = canvasH > canvasW;
  const isHorizontalFlow =
    config.direction === 'left-to-right' || config.direction === 'right-to-left';
  const isCoverMode = isScreenCoverDirection(config.direction);

  const baseCardW = isCoverMode
    ? isPortrait
      ? canvasW * (config.direction === 'screen-grid-fill' ? 0.45 : 0.62)
      : canvasW * (config.direction === 'screen-grid-fill' ? 0.305 : 0.36)
    : isPortrait
      ? canvasW * (isHorizontalFlow ? 0.78 : 0.86)
      : canvasW * (isHorizontalFlow ? 0.44 : config.direction === 'alternating' ? 0.52 : 0.58);

  const width = clamp(baseCardW * config.cardScale, isCoverMode ? 280 : 360, canvasW * 0.92);
  const padX = Math.round(width * (isCoverMode ? 0.04 : 0.044));
  const padY = Math.round(width * (isCoverMode ? 0.032 : 0.036));
  const avatarSize = Math.round(clamp(width * (isCoverMode ? 0.095 : 0.088), isCoverMode ? 40 : 52, 90));
  const baseBodyFontPx = Math.round(clamp(width * (isCoverMode ? 0.035 : 0.031), isCoverMode ? 17 : 20, 36));
  const isEmojiOnly = isEmojiOnlyText(item.text);
  const bodyFontPx = isEmojiOnly ? Math.round(baseBodyFontPx * 1.55) : baseBodyFontPx;
  const isRtl = !isEmojiOnly && isRtlText(item.text);
  const fontStack = isRtl
    ? `"Noto Nastaliq Urdu", "${config.fontFamily}", sans-serif`
    : `"${config.fontFamily}", "Plus Jakarta Sans", sans-serif`;

  const lineHeight = Math.round(bodyFontPx * (isEmojiOnly ? 1.25 : isRtl ? 1.72 : 1.36));

  const forumRailW = config.cardTheme === 'forum-thread' ? Math.round(width * 0.075) : 0;
  const textAreaW = width - padX * 2 - avatarSize - Math.round(width * 0.03) - forumRailW;

  ctx.save();
  ctx.font = `500 ${bodyFontPx}px ${fontStack}`;
  const lines = isEmojiOnly
    ? [item.text.trim()]
    : wrapTextLines(ctx, item.text, Math.max(130, textAreaW), isCoverMode ? 3 : 4);
  ctx.restore();

  const headerH = Math.round(avatarSize * 0.52);
  const starsH = config.showStars && item.rating > 0 ? Math.round(baseBodyFontPx * 1.05) : 0;
  const bodyH = lines.length * lineHeight;
  const footerH = config.showReactions ? Math.round(baseBodyFontPx * 1.45) : 0;

  const contentH = headerH + starsH + bodyH + footerH + Math.round(padY * 0.55);
  const height = Math.max(avatarSize + padY * 2, contentH + padY * 2);

  return {
    width,
    height,
    lines,
    bodyFontPx,
    lineHeight,
    padX,
    padY,
    avatarSize,
    isRtl,
    isEmojiOnly,
  };
}

function drawCommentCard(
  ctx: CanvasRenderingContext2D,
  item: ReviewCommentItem,
  m: MeasuredCard,
  config: ReviewCommentsConfig,
  isActive: boolean,
  activeBoost: number
) {
  const pal = getCardPalette(config.cardTheme);
  const radius = Math.round(clamp(m.width * 0.028, 16, 30));
  const x = -m.width * 0.5;
  const y = -m.height * 0.5;

  ctx.save();

  // Drop shadow
  if (config.cardShadow) {
    ctx.shadowColor = isActive ? 'rgba(0, 0, 0, 0.42)' : 'rgba(0, 0, 0, 0.24)';
    ctx.shadowBlur = isActive ? 38 : 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = isActive ? 16 : 8;
  }

  // Card surface
  roundRectPath(ctx, x, y, m.width, m.height, radius);
  ctx.fillStyle = isActive && config.spotlightActive ? pal.bgActive : pal.bg;
  ctx.fill();

  // Reset shadow for crisp inner graphics
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Crisp hairline border
  ctx.lineWidth = isActive && config.spotlightActive ? 2.4 : 1.4;
  ctx.strokeStyle = isActive && config.spotlightActive ? pal.borderActive : pal.border;
  ctx.stroke();

  // Subtle top glass specular highlight for frosted themes
  if (config.cardTheme === 'frosted-glass' || config.cardTheme === 'shorts-translucent') {
    ctx.save();
    roundRectPath(ctx, x, y, m.width, m.height, radius);
    ctx.clip();
    const sheen = ctx.createLinearGradient(x, y, x, y + m.height * 0.42);
    sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, m.width, m.height * 0.42);
    ctx.restore();
  }

  // Optional Forum Upvote Rail on left
  let railOffset = 0;
  if (config.cardTheme === 'forum-thread') {
    const railW = Math.round(m.width * 0.075);
    railOffset = railW;
    const rx = x + m.padX * 0.55 + railW * 0.35;
    const ry = y + m.height * 0.5;

    // Upvote triangle
    ctx.fillStyle = isActive ? '#F97316' : '#64748B';
    ctx.beginPath();
    ctx.moveTo(rx, ry - 26);
    ctx.lineTo(rx - 11, ry - 11);
    ctx.lineTo(rx + 11, ry - 11);
    ctx.closePath();
    ctx.fill();

    // Upvote number
    ctx.font = `700 ${Math.round(m.bodyFontPx * 0.62)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = pal.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.likes || '99', rx, ry + 4);

    // Downvote triangle
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(rx, ry + 30);
    ctx.lineTo(rx - 9, ry + 18);
    ctx.lineTo(rx + 9, ry + 18);
    ctx.closePath();
    ctx.fill();
  }

  // Avatar DP (uniquely drawn per person + blurred by default!)
  const avatarGap = Math.round(m.width * 0.028);
  const avatarX = x + m.padX + railOffset;
  const avatarY = y + m.padY;
  const avatarBlur = config.blurAvatars ? config.privacyBlurPx : 0;
  const avatarCanvas = getPersonaAvatarCanvas(item.avatarId, avatarBlur);

  ctx.save();
  ctx.beginPath();
  ctx.arc(
    avatarX + m.avatarSize * 0.5,
    avatarY + m.avatarSize * 0.5,
    m.avatarSize * 0.5,
    0,
    Math.PI * 2
  );
  ctx.clip();
  ctx.drawImage(avatarCanvas, avatarX, avatarY, m.avatarSize, m.avatarSize);
  ctx.restore();

  // Subtle circular border around avatar DP
  ctx.beginPath();
  ctx.arc(
    avatarX + m.avatarSize * 0.5,
    avatarY + m.avatarSize * 0.5,
    m.avatarSize * 0.5,
    0,
    Math.PI * 2
  );
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = isActive && activeBoost > 0.5 ? pal.borderActive : pal.border;
  ctx.stroke();

  // Content column right of avatar
  const contentX = avatarX + m.avatarSize + avatarGap;
  const contentRight = x + m.width - m.padX;
  const contentW = Math.max(120, contentRight - contentX);
  let cursorY = y + m.padY;

  // Row 1: Blurred Author Name + Timestamp + Optional Badge
  const uiBasePx = m.isEmojiOnly ? Math.round(m.bodyFontPx / 1.55) : m.bodyFontPx;
  const nameFontPx = Math.round(uiBasePx * 0.84);
  const nameFont = `700 ${nameFontPx}px "Plus Jakarta Sans", sans-serif`;
  const nameCenterY = cursorY + nameFontPx * 0.62;

  const nameBlur = config.blurNames ? config.privacyBlurPx : 0;
  const nameImg = getBlurredNameCanvas(item.authorName, nameFont, pal.nameColor, nameBlur);
  const namePad = Math.ceil(Math.round(clamp(nameBlur, 0, 18)) * 2.2) + 8;
  const nameDrawW = nameImg.width - namePad * 2;

  // Draw blurred (or crisp) author name aligned flush with contentX
  ctx.drawImage(
    nameImg,
    contentX - namePad,
    nameCenterY - nameImg.height * 0.5
  );

  // Crisp Timestamp next to blurred name
  const metaFontPx = Math.round(uiBasePx * 0.68);
  ctx.font = `500 ${metaFontPx}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = pal.metaColor;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const timeX = contentX + Math.max(84, nameDrawW) + 14;
  if (item.timeAgo && timeX < contentRight - 80) {
    ctx.fillText(`·  ${item.timeAgo}`, timeX, nameCenterY);
  }

  // Optional Top Review / Critical badge aligned right
  const isNegative = (item.sentiment ?? config.sentimentMode) === 'negative';
  if (item.badge.trim()) {
    ctx.font = `700 ${Math.round(metaFontPx * 0.92)}px "Plus Jakarta Sans", sans-serif`;
    const bw = ctx.measureText(item.badge).width + 22;
    const bh = Math.round(metaFontPx * 1.55);
    const bx = contentRight - bw;
    const by = nameCenterY - bh * 0.5;
    roundRectPath(ctx, bx, by, bw, bh, bh * 0.5);
    ctx.fillStyle = isNegative ? 'rgba(220, 38, 38, 0.2)' : pal.badgeBg;
    ctx.fill();
    ctx.fillStyle = isNegative ? '#F87171' : pal.badgeText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.badge, bx + bw * 0.5, nameCenterY + 0.5);
  }

  cursorY += Math.round(m.avatarSize * 0.52);

  // Optional 5-Star Rating Row
  if (config.showStars && item.rating > 0) {
    const starR = Math.round(uiBasePx * 0.36);
    const starStep = starR * 2.35;
    const starCy = cursorY + starR + 2;
    const activeStarColor = isNegative && item.rating <= 2 ? '#EF4444' : pal.starFill;
    for (let s = 0; s < 5; s++) {
      drawStarShape(
        ctx,
        contentX + starR + s * starStep,
        starCy,
        starR,
        s < item.rating ? activeStarColor : pal.starEmpty
      );
    }
    cursorY += Math.round(uiBasePx * 1.05);
  }

  // Editable Comment Body Text (always 100% sharp & crisp!)
  const fontStack = m.isRtl
    ? `"Noto Nastaliq Urdu", "${config.fontFamily}", sans-serif`
    : `"${config.fontFamily}", "Plus Jakarta Sans", sans-serif`;
  ctx.font = `500 ${m.bodyFontPx}px ${fontStack}`;
  ctx.fillStyle = pal.textColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = m.isRtl ? 'right' : 'left';
  const textAnchorX = m.isRtl ? contentX + contentW : contentX;

  for (let li = 0; li < m.lines.length; li++) {
    ctx.fillText(m.lines[li], textAnchorX, cursorY + li * m.lineHeight);
  }
  cursorY += m.lines.length * m.lineHeight + Math.round(m.padY * 0.42);

  // Optional Reaction / Likes / Replies Row
  if (config.showReactions) {
    const iconS = Math.round(uiBasePx * 0.85);
    const rowCy = cursorY + iconS * 0.45;
    let rx = contentX + iconS * 0.45;

    if (item.likes.trim()) {
      drawThumbUpIcon(ctx, rx, rowCy, iconS, pal.metaColor);
      rx += iconS * 0.85;
      ctx.font = `600 ${metaFontPx}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = pal.metaColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.likes, rx, rowCy + 1);
      rx += ctx.measureText(item.likes).width + 28;
    }

    if (item.replies.trim()) {
      drawReplyBubbleIcon(ctx, rx, rowCy, iconS, pal.metaColor);
      rx += iconS * 0.85;
      ctx.font = `600 ${metaFontPx}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = pal.metaColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.replies, rx, rowCy + 1);
    }
  }

  ctx.restore();
}

// ============================================================================
// STEP-BY-STEP CHOREOGRAPHY ENGINE (7 Movement Directions)
// ============================================================================

interface CardPose {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  rotationRad: number;
  isActive: boolean;
  activeBoost: number;
  zOrder: number;
}

/**
 * Computes the continuous step-by-step slot index for a comment.
 * Each time a new comment enters at `k * stepInterval`, every already-visible
 * comment smoothly glides +1 step during `transitionSec` and then rests cleanly!
 */
function computeSteppedSlot(
  commentIndex: number,
  timeSec: number,
  stepInterval: number,
  transitionSec: number,
  totalComments: number
): { entered: boolean; enterProgress: number; steppedSlot: number } {
  const startT = commentIndex * stepInterval;
  if (timeSec < startT) {
    return { entered: false, enterProgress: 0, steppedSlot: -1 };
  }

  const trans = Math.max(0.12, Math.min(stepInterval * 0.92, transitionSec));
  const enterProgress = clamp((timeSec - startT) / trans, 0, 1);

  // Sum the smooth 0→1 step shifts caused by each subsequent comment arriving
  let steppedSlot = 0;
  for (let nextIdx = commentIndex + 1; nextIdx < totalComments; nextIdx++) {
    const nextStart = nextIdx * stepInterval;
    if (timeSec <= nextStart) break;
    const p = clamp((timeSec - nextStart) / trans, 0, 1);
    steppedSlot += easeInOutCubic(p);
  }

  return { entered: true, enterProgress, steppedSlot };
}

function computeCardPose(
  commentIndex: number,
  measured: MeasuredCard,
  avgCardH: number,
  config: ReviewCommentsConfig,
  timeSec: number,
  w: number,
  h: number
): CardPose | null {
  const total = config.comments.length;
  const { entered, enterProgress, steppedSlot } = computeSteppedSlot(
    commentIndex,
    timeSec,
    config.stepInterval,
    config.transitionSec,
    total
  );

  if (!entered) return null;

  const maxVis = clamp(Math.round(config.maxVisible), 1, 6);
  // Gracefully fade out cards once they step past maxVisible
  if (steppedSlot > maxVis + 0.35) return null;

  const exitProgress = steppedSlot > maxVis - 1 ? clamp(steppedSlot - (maxVis - 1), 0, 1) : 0;
  const enterEase = easeOutBack(enterProgress, 0.85);
  const enterSmooth = easeOutCubic(enterProgress);

  const isActive = steppedSlot < 0.45;
  const activeBoost = clamp(1 - steppedSlot * 1.4, 0, 1);

  // Focus scale: active comment sits proudly at 1.03x, older stepped comments recede subtly
  const baseScale = config.spotlightActive
    ? 1.03 - Math.min(steppedSlot, maxVis) * 0.055
    : 1.0;
  const baseOpacity = config.spotlightActive
    ? 1.0 - Math.min(steppedSlot, maxVis - 1) * 0.14
    : 1.0;

  const fadeOutAlpha = 1 - easeInOutCubic(exitProgress);
  const opacity = clamp(enterSmooth * baseOpacity * fadeOutAlpha, 0, 1);
  if (opacity <= 0.01) return null;

  const isPortrait = h > w;
  const stepPitchY = (avgCardH + Math.round(avgCardH * 0.15)) * config.cardGap;
  const stepPitchX = (measured.width + Math.round(measured.width * 0.1)) * config.cardGap;

  let x = w * 0.5;
  let y = h * 0.5;
  let scale = baseScale * (0.9 + 0.1 * enterEase);
  let rotationRad = 0;

  switch (config.direction) {
    case 'bottom-to-top': {
      // Newest comment anchors in the lower-center focus zone and steps upward
      const anchorY = isPortrait ? h * 0.72 : h * 0.72;
      const enterOffsetY = (1 - enterEase) * Math.min(h * 0.28, avgCardH * 1.35);
      x = w * 0.5;
      y = anchorY - steppedSlot * stepPitchY + enterOffsetY;
      break;
    }

    case 'top-to-bottom': {
      // Newest comment drops cleanly from the top and steps downward
      const anchorY = isPortrait ? h * 0.28 : h * 0.28;
      const enterOffsetY = -(1 - enterEase) * Math.min(h * 0.28, avgCardH * 1.35);
      x = w * 0.5;
      y = anchorY + steppedSlot * stepPitchY + enterOffsetY;
      break;
    }

    case 'right-to-left': {
      // Newest comment enters from right, settles in center-right spotlight, older step left
      const anchorX = isPortrait ? w * 0.5 : w * 0.62;
      const enterOffsetX = (1 - enterEase) * (w * 0.48);
      x = anchorX - steppedSlot * stepPitchX + enterOffsetX;
      y = h * 0.52;
      break;
    }

    case 'left-to-right': {
      // Newest comment enters from left, settles in center-left spotlight, older step right
      const anchorX = isPortrait ? w * 0.5 : w * 0.38;
      const enterOffsetX = -(1 - enterEase) * (w * 0.48);
      x = anchorX + steppedSlot * stepPitchX + enterOffsetX;
      y = h * 0.52;
      break;
    }

    case 'alternating': {
      // Zig-zag left & right stepping upward like a viral reaction debate
      const isLeft = commentIndex % 2 === 0;
      const lateralShift = isPortrait ? w * 0.045 : w * 0.14;
      const targetX = w * 0.5 + (isLeft ? -lateralShift : lateralShift);
      const slideInX = (1 - enterEase) * (isLeft ? -w * 0.22 : w * 0.22);
      const anchorY = h * 0.72;
      x = targetX + slideInX;
      y = anchorY - steppedSlot * stepPitchY + (1 - enterSmooth) * 44;
      rotationRad = ((isLeft ? -1.4 : 1.4) * Math.PI) / 180 * (0.4 + 0.6 * activeBoost);
      break;
    }

    case 'diagonal-up': {
      // Diagonal 3D rise from bottom-left toward top-right with perspective tilt
      const anchorX = isPortrait ? w * 0.44 : w * 0.36;
      const anchorY = h * 0.72;
      const dxPerStep = isPortrait ? w * 0.04 : w * 0.11;
      const enterDx = -(1 - enterEase) * (w * 0.18);
      const enterDy = (1 - enterEase) * (h * 0.24);
      x = anchorX + steppedSlot * dxPerStep + enterDx;
      y = anchorY - steppedSlot * (stepPitchY * 0.88) + enterDy;
      rotationRad = ((-2.6 + steppedSlot * 1.1) * Math.PI) / 180;
      break;
    }

    case 'pop-stack': {
      // Pop right into the center spotlight, stacking previous cards cleanly behind with organic tilt
      const tiltSeeds = [-2.4, 2.1, -1.6, 2.6, -2.0, 1.5];
      const seedDeg = tiltSeeds[commentIndex % tiltSeeds.length];
      x = w * 0.5 + Math.sin(commentIndex * 2.1) * steppedSlot * (isPortrait ? 14 : 26);
      y = h * 0.56 - steppedSlot * (avgCardH * 0.22 * config.cardGap) + (1 - enterEase) * 90;
      scale = (1.06 - steppedSlot * 0.065) * (0.72 + 0.28 * enterEase);
      rotationRad = ((seedDeg * Math.min(1, steppedSlot * 0.9 + 0.15)) * Math.PI) / 180;
      break;
    }
  }

  return {
    x,
    y,
    scale,
    opacity,
    rotationRad,
    isActive,
    activeBoost,
    zOrder: commentIndex,
  };
}

// ============================================================================
// MAIN FRAME RENDERER & SMOOTH 60FPS VIDEO EXPORTER
// ============================================================================

export function renderReviewCommentsFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: ReviewCommentsConfig,
  timeSec: number,
  opts: ReviewRenderOptions = {}
) {
  ctx.clearRect(0, 0, w, h);

  // 1. Blurred video / demo background
  drawBlurredBackground(ctx, w, h, config, timeSec, opts.media);

  // 2. Optional top header title (e.g. "VIEWER REVIEWS")
  if (config.headerTitle.trim()) {
    const isPortrait = h > w;
    const titleSize = Math.round((isPortrait ? w : h) * 0.042);
    ctx.save();
    ctx.font = `800 ${titleSize}px "${config.fontFamily}", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(config.headerTitle.trim(), w * 0.5, isPortrait ? h * 0.065 : h * 0.055);
    ctx.restore();
  }

  // 3. Measure comments and compute choreography
  if (config.comments.length === 0) return;

  // Full-Screen Rapid Flood & Rapid Grid Wall modes: pop multiple cards fast to cover the entire screen
  if (isScreenCoverDirection(config.direction)) {
    const totalSlots = getEffectiveStepCount(config);
    const isPortrait = h > w;
    const cols = config.direction === 'screen-grid-fill'
      ? (isPortrait ? 2 : 3)
      : (isPortrait ? 2 : 3);
    const rows = Math.max(2, Math.ceil(totalSlots / cols));

    // Deterministic pseudo-random helper so layout never jitters frame-to-frame
    const hash01 = (seed: number) => {
      const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };

    // Build stratified slot positions covering every corner & edge of the screen
    const slotIndices = Array.from({ length: totalSlots }, (_, i) => i);
    // Shuffle arrival order in a balanced spiral/burst so cards pop rapidly all over the screen
    const arrivalOrder = [...slotIndices].sort((a, b) => {
      if (config.direction === 'screen-flood') {
        // Keep last 3 slots for big center climax overlap!
        const aCenter = a >= totalSlots - 3 ? 1 : 0;
        const bCenter = b >= totalSlots - 3 ? 1 : 0;
        if (aCenter !== bCenter) return aCenter - bCenter;
      }
      return hash01(a + 19) - hash01(b + 19);
    });

    const headerOffset = config.headerTitle.trim() ? h * 0.095 : h * 0.035;
    const usableH = h - headerOffset - h * 0.035;
    const usableW = w * 0.94;
    const startX = w * 0.03;

    const coverQueue: Array<{
      item: ReviewCommentItem;
      measured: MeasuredCard;
      pose: CardPose;
    }> = [];

    for (let stepIdx = 0; stepIdx < totalSlots; stepIdx++) {
      const startT = stepIdx * config.stepInterval;
      if (timeSec < startT) continue;

      const trans = Math.max(0.1, Math.min(0.65, config.transitionSec));
      const p = clamp((timeSec - startT) / trans, 0, 1);
      const popEase = easeOutBack(p, config.direction === 'screen-flood' ? 1.45 : 0.95);
      const fadeEase = easeOutCubic(Math.min(1, p * 2.1));

      // Cycle editable comments + give overflow wave cards distinct personas so every card looks fresh
      const baseComment = config.comments[stepIdx % config.comments.length];
      const wave = Math.floor(stepIdx / config.comments.length);
      const personaOverride =
        wave > 0
          ? AVATAR_PERSONAS[(stepIdx * 3 + wave * 5) % AVATAR_PERSONAS.length]
          : null;

      const effectiveItem: ReviewCommentItem = personaOverride
        ? {
            ...baseComment,
            avatarId: personaOverride.id,
            authorName: personaOverride.defaultName,
          }
        : baseComment;

      const measured = measureCommentCard(ctx, effectiveItem, config, w, h);

      const slot = arrivalOrder[stepIdx];
      let x = w * 0.5;
      let y = h * 0.5;
      let rotationRad = 0;
      let targetScale = 1.0;

      if (config.direction === 'screen-grid-fill') {
        const col = slot % cols;
        const row = Math.floor(slot / cols);
        const cellW = usableW / cols;
        const cellH = usableH / rows;
        x = startX + (col + 0.5) * cellW;
        y = headerOffset + (row + 0.5) * cellH;
        // Fit cleanly inside each grid cell while filling the screen edge-to-edge
        const fitW = (cellW * 0.94) / Math.max(1, measured.width);
        const fitH = (cellH * 0.92) / Math.max(1, measured.height);
        targetScale = clamp(Math.min(fitW, fitH) * (1.02 + (1 - config.cardGap) * 0.12), 0.58, 1.18);
        rotationRad = ((hash01(slot + 7) - 0.5) * 1.4 * Math.PI) / 180;
      } else {
        // Viral Screen Flood: full-screen overlapping blanket + final hero cards landing near center
        const isClimaxCenter = stepIdx >= totalSlots - 3;
        if (isClimaxCenter) {
          const ci = stepIdx - (totalSlots - 3);
          const centerOffsets = [
            { dx: -0.14, dy: -0.11, deg: -3.2 },
            { dx: 0.14, dy: 0.1, deg: 2.8 },
            { dx: 0.0, dy: 0.0, deg: -0.8 },
          ];
          const co = centerOffsets[ci] ?? centerOffsets[2];
          x = w * (0.5 + co.dx * (isPortrait ? 0.65 : 1.0));
          y = h * (0.5 + co.dy);
          rotationRad = (co.deg * Math.PI) / 180;
          targetScale = ci === 2 ? 1.08 : 1.0;
        } else {
          const gridCols = isPortrait ? 2 : 3;
          const gridSlots = Math.max(1, totalSlots - 3);
          const gridRows = Math.max(2, Math.ceil(gridSlots / gridCols));
          const localSlot = slot % gridSlots;
          const col = localSlot % gridCols;
          const row = Math.floor(localSlot / gridCols);
          const cellW = w / gridCols;
          const cellH = (h - headerOffset) / gridRows;

          const jitterX = (hash01(stepIdx * 3 + 11) - 0.5) * cellW * 0.34;
          const jitterY = (hash01(stepIdx * 5 + 23) - 0.5) * cellH * 0.32;
          x = clamp((col + 0.5) * cellW + jitterX, measured.width * 0.36, w - measured.width * 0.36);
          y = clamp(
            headerOffset + (row + 0.5) * cellH + jitterY,
            headerOffset + measured.height * 0.38,
            h - measured.height * 0.38
          );
          rotationRad = ((hash01(stepIdx * 7 + 3) - 0.5) * 9.5 * Math.PI) / 180;
          targetScale = 0.88 + hash01(stepIdx * 11 + 5) * 0.16;
        }
      }

      // Snappy spring slam-in from slight directional burst offset
      const burstDirX = (hash01(stepIdx * 13 + 2) - 0.5) * 90;
      const burstDirY = (1 - popEase) * 65;
      const isNewest =
        timeSec >= startT &&
        timeSec < startT + Math.max(config.stepInterval * 1.4, 0.38);

      coverQueue.push({
        item: effectiveItem,
        measured,
        pose: {
          x: x + (1 - popEase) * burstDirX,
          y: y + burstDirY,
          scale: targetScale * (0.52 + 0.48 * popEase),
          opacity: clamp(fadeEase, 0, 1),
          rotationRad,
          isActive: isNewest || stepIdx === totalSlots - 1,
          activeBoost: isNewest ? 1 : 0.35,
          zOrder: stepIdx,
        },
      });
    }

    coverQueue.sort((a, b) => a.pose.zOrder - b.pose.zOrder);
    for (const entry of coverQueue) {
      const { item, measured, pose } = entry;
      ctx.save();
      ctx.globalAlpha = pose.opacity;
      ctx.translate(pose.x, pose.y);
      if (Math.abs(pose.rotationRad) > 0.0005) ctx.rotate(pose.rotationRad);
      ctx.scale(pose.scale, pose.scale);
      drawCommentCard(ctx, item, measured, config, pose.isActive, pose.activeBoost);
      ctx.restore();
    }
    return;
  }

  const measuredList = config.comments.map((c) => measureCommentCard(ctx, c, config, w, h));
  const avgCardH =
    measuredList.reduce((acc, m) => acc + m.height, 0) / Math.max(1, measuredList.length);

  const renderQueue: Array<{
    item: ReviewCommentItem;
    measured: MeasuredCard;
    pose: CardPose;
  }> = [];

  for (let i = 0; i < config.comments.length; i++) {
    const pose = computeCardPose(
      i,
      measuredList[i],
      avgCardH,
      config,
      timeSec,
      w,
      h
    );
    if (pose) {
      renderQueue.push({
        item: config.comments[i],
        measured: measuredList[i],
        pose,
      });
    }
  }

  // Draw oldest first so the newest active spotlight card always layers cleanly on top
  renderQueue.sort((a, b) => a.pose.zOrder - b.pose.zOrder);

  for (const entry of renderQueue) {
    const { item, measured, pose } = entry;
    ctx.save();
    ctx.globalAlpha = pose.opacity;
    ctx.translate(pose.x, pose.y);
    if (Math.abs(pose.rotationRad) > 0.0005) {
      ctx.rotate(pose.rotationRad);
    }
    ctx.scale(pose.scale, pose.scale);
    drawCommentCard(ctx, item, measured, config, pose.isActive, pose.activeBoost);
    ctx.restore();
  }
}

export async function recordReviewCommentsVideo(
  config: ReviewCommentsConfig,
  media: ReviewBgMediaSource,
  onProgress?: (pct: number) => void
) {
  const { width, height } = getReviewCanvasSize(config.aspect);
  const duration = computeReviewTotalDuration(config);
  const isVideo = media instanceof HTMLVideoElement;

  const result = await exportSmoothCanvasVideo({
    width,
    height,
    duration,
    fps: duration <= 25 ? 60 : 30,
    transparent: config.transparentBg,
    filenameBase: `review-comments-${config.templateId}`,
    onProgress,
    renderFrame: async (ctx, timeSec) => {
      if (isVideo) {
        await seekVideoExact(media, timeSec);
      }
      renderReviewCommentsFrame(ctx, width, height, config, timeSec, {
        media,
        isRecording: true,
      });
    },
  });

  return result;
}
