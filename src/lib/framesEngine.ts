import {
  FRAME_GRADIENTS,
  FrameAspect,
  FramesProjectConfig,
  FrameTextLayer,
  FrameTransitionIn,
  FrameTransitionOut,
  OverlayFrameItem,
} from '../types/frames';
import { TEXT3D_FONTS } from '../types/text3d';
import { getFrameSampleImage } from './framesSamples';

export type FrameLoadedMedia = HTMLImageElement | HTMLVideoElement;

function easeOutQuint(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 5);
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutBackSoft(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.1;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

export function getFramesCanvasSize(aspect: FrameAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  if (aspect === '1:1') return { width: 1080, height: 1080 };
  return { width: 1920, height: 1080 };
}

function getSourceDims(media: FrameLoadedMedia): { sw: number; sh: number } {
  if (media instanceof HTMLVideoElement) {
    return {
      sw: media.videoWidth || 1280,
      sh: media.videoHeight || 720,
    };
  }
  return {
    sw: media.naturalWidth || media.width || 1280,
    sh: media.naturalHeight || media.height || 720,
  };
}

function resolveOutDirection(
  tIn: FrameTransitionIn,
  tOut: FrameTransitionOut
): 'slide-left' | 'slide-right' | 'slide-top' | 'slide-bottom' | 'fade-out' | 'none' {
  if (tOut === 'reverse') {
    if (
      tIn === 'slide-left' ||
      tIn === 'slide-right' ||
      tIn === 'slide-top' ||
      tIn === 'slide-bottom'
    ) {
      return tIn;
    }
    if (tIn === 'none') return 'none';
    return 'fade-out';
  }
  return tOut;
}

export interface ComputedFrameTransform {
  cx: number;
  cy: number;
  fw: number;
  fh: number;
  alpha: number;
  scale: number;
  wipeRatio: number; // 0..1 for wipe-reveal
  active: boolean;
}

export function computeFrameState(
  frame: OverlayFrameItem,
  canvasW: number,
  canvasH: number,
  time: number
): ComputedFrameTransform {
  const fw = Math.max(60, frame.width * canvasW);
  const fh = Math.max(60, frame.height * canvasH);
  const baseCx = frame.x * canvasW;
  const baseCy = frame.y * canvasH;

  if (!frame.visible || time < frame.startTime || time > frame.endTime) {
    return { cx: baseCx, cy: baseCy, fw, fh, alpha: 0, scale: 1, wipeRatio: 1, active: false };
  }

  let dx = 0;
  let dy = 0;
  let alpha = frame.opacity;
  let scale = 1;
  let wipeRatio = 1;

  // --- Entry transition ---
  const inDur = Math.max(0.05, frame.animInDuration);
  const inRaw = Math.max(0, Math.min(1, (time - frame.startTime) / inDur));

  if (frame.transitionIn !== 'none' && inRaw < 1) {
    const e = easeOutQuint(inRaw);
    if (frame.transitionIn === 'slide-left') {
      const startX = -fw * 0.55;
      dx += (startX - baseCx) * (1 - e);
      alpha *= Math.min(1, inRaw * 3.2);
    } else if (frame.transitionIn === 'slide-right') {
      const startX = canvasW + fw * 0.55;
      dx += (startX - baseCx) * (1 - e);
      alpha *= Math.min(1, inRaw * 3.2);
    } else if (frame.transitionIn === 'slide-top') {
      const startY = -fh * 0.55;
      dy += (startY - baseCy) * (1 - e);
      alpha *= Math.min(1, inRaw * 3.2);
    } else if (frame.transitionIn === 'slide-bottom') {
      const startY = canvasH + fh * 0.55;
      dy += (startY - baseCy) * (1 - e);
      alpha *= Math.min(1, inRaw * 3.2);
    } else if (frame.transitionIn === 'fade-reveal') {
      const soft = easeInOutCubic(inRaw);
      alpha *= soft;
      scale *= 0.9 + 0.1 * soft;
      dy += 22 * (1 - soft);
    } else if (frame.transitionIn === 'wipe-reveal') {
      wipeRatio = easeInOutCubic(inRaw);
      alpha *= Math.min(1, inRaw * 2.5);
    } else if (frame.transitionIn === 'zoom-in') {
      scale *= 0.25 + 0.75 * easeOutBackSoft(inRaw);
      alpha *= Math.min(1, inRaw * 3);
    }
  }

  // --- Exit transition ---
  const outDur = Math.max(0.05, frame.animOutDuration);
  const timeLeft = frame.endTime - time;
  const outDir = resolveOutDirection(frame.transitionIn, frame.transitionOut);

  if (outDir !== 'none' && timeLeft < outDur && frame.endTime - frame.startTime > outDur * 1.1) {
    const outRaw = Math.max(0, Math.min(1, 1 - timeLeft / outDur)); // 0 -> 1 as exiting
    const eOut = easeInOutCubic(outRaw);
    if (outDir === 'slide-left') {
      dx += (-fw * 0.55 - baseCx) * eOut;
      alpha *= 1 - eOut * 0.85;
    } else if (outDir === 'slide-right') {
      dx += (canvasW + fw * 0.55 - baseCx) * eOut;
      alpha *= 1 - eOut * 0.85;
    } else if (outDir === 'slide-top') {
      dy += (-fh * 0.55 - baseCy) * eOut;
      alpha *= 1 - eOut * 0.85;
    } else if (outDir === 'slide-bottom') {
      dy += (canvasH + fh * 0.55 - baseCy) * eOut;
      alpha *= 1 - eOut * 0.85;
    } else if (outDir === 'fade-out') {
      alpha *= 1 - eOut;
      scale *= 1 - 0.06 * eOut;
    }
  }

  return {
    cx: baseCx + dx,
    cy: baseCy + dy,
    fw,
    fh,
    alpha: Math.max(0, Math.min(1, alpha)),
    scale,
    wipeRatio,
    active: true,
  };
}

function drawMediaInsideFrame(
  ctx: CanvasRenderingContext2D,
  media: FrameLoadedMedia,
  frame: OverlayFrameItem,
  fw: number,
  fh: number,
  time: number
) {
  const { sw, sh } = getSourceDims(media);
  if (sw <= 0 || sh <= 0) return;

  // Compute animated zoom multiplier
  const span = Math.max(0.1, frame.endTime - frame.startTime);
  const progress = Math.max(0, Math.min(1, (time - frame.startTime) / span));

  let motionZoom = 1;
  if (frame.zoomMotion === 'zoom-in') {
    motionZoom = 1 + 0.22 * progress;
  } else if (frame.zoomMotion === 'zoom-out') {
    motionZoom = 1.22 - 0.22 * progress;
  } else if (frame.zoomMotion === 'custom') {
    motionZoom = frame.zoomStart + (frame.zoomEnd - frame.zoomStart) * progress;
  }

  const totalZoom =
    frame.zoomMotion === 'custom'
      ? Math.max(0.4, Math.min(4.0, motionZoom))
      : Math.max(0.4, Math.min(4.0, frame.zoomLevel * motionZoom));

  let drawW = fw;
  let drawH = fh;

  if (frame.mediaFit === 'cover') {
    const scale = Math.max(fw / sw, fh / sh);
    drawW = sw * scale;
    drawH = sh * scale;
  } else if (frame.mediaFit === 'contain') {
    const scale = Math.min(fw / sw, fh / sh);
    drawW = sw * scale;
    drawH = sh * scale;
  } else {
    // stretch
    drawW = fw;
    drawH = fh;
  }

  drawW *= totalZoom;
  drawH *= totalZoom;

  // Focal pan offset lets the user select which area of the zoomed video/image shows
  const maxPanX = Math.max(fw * 0.45, Math.abs(drawW - fw) * 0.65);
  const maxPanY = Math.max(fh * 0.45, Math.abs(drawH - fh) * 0.65);
  const offX = frame.panX * maxPanX;
  const offY = frame.panY * maxPanY;

  ctx.save();
  if (frame.flipX || frame.flipY) {
    ctx.scale(frame.flipX ? -1 : 1, frame.flipY ? -1 : 1);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(media, -drawW / 2 + offX, -drawH / 2 + offY, drawW, drawH);
  ctx.restore();
}

export interface FramesRenderOptions {
  selectedId?: string | null;
  selectedTextId?: string | null;
  isRecording?: boolean;
  texts?: FrameTextLayer[];
}

function drawCustomTextLayers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  texts: FrameTextLayer[],
  time: number,
  s: number,
  selectedTextId?: string | null,
  isRecording?: boolean
) {
  for (const tl of texts) {
    if (!tl.visible || !tl.text.trim()) continue;
    if (time < tl.startTime || time > tl.endTime) continue;

    const rawT = Math.max(0, Math.min(1, (time - tl.startTime) / Math.max(0.05, tl.animDuration)));
    const fadeOutDur = 0.3;
    const timeLeft = tl.endTime - time;
    const outAlpha = timeLeft < fadeOutDur ? Math.max(0, timeLeft / fadeOutDur) : 1;

    let alpha = outAlpha;
    let scale = 1;
    let dy = 0;
    let dx = 0;
    let displayStr = tl.text;

    if (tl.anim === 'fade') {
      alpha *= easeInOutCubic(rawT);
    } else if (tl.anim === 'pop') {
      scale = 0.25 + 0.75 * easeOutBackSoft(rawT);
      alpha *= Math.min(1, rawT * 3);
    } else if (tl.anim === 'slide-up') {
      const e = easeOutQuint(rawT);
      dy = 48 * s * (1 - e);
      alpha *= Math.min(1, rawT * 2.5);
    } else if (tl.anim === 'slide-left') {
      const e = easeOutQuint(rawT);
      dx = -90 * s * (1 - e);
      alpha *= Math.min(1, rawT * 2.5);
    } else if (tl.anim === 'typewriter') {
      const chars = Math.max(1, Math.round(tl.text.length * rawT));
      displayStr = tl.text.slice(0, chars);
    }

    if (alpha <= 0.01) continue;

    const fontDef = TEXT3D_FONTS.find((f) => f.id === tl.fontId) ?? TEXT3D_FONTS[0];
    const pxFont = Math.max(14, Math.round(tl.fontSize * s));
    const lines = displayStr.split('\n');
    const lineH = pxFont * 1.22;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(tl.x * width + dx, tl.y * height + dy);
    if (tl.rotation !== 0) {
      ctx.rotate((tl.rotation * Math.PI) / 180);
    }
    if (scale !== 1) {
      ctx.scale(scale, scale);
    }

    ctx.font = `${fontDef.weight} ${pxFont}px ${fontDef.family}`;
    ctx.textAlign = tl.align;
    ctx.textBaseline = 'middle';

    let maxLineW = 0;
    for (const ln of lines) {
      maxLineW = Math.max(maxLineW, ctx.measureText(ln || ' ').width);
    }
    const padX = 24 * s;
    const padY = 14 * s;
    const boxW = maxLineW + padX * 2;
    const boxH = lines.length * lineH + padY * 2;

    const boxLeft =
      tl.align === 'left'
        ? -padX
        : tl.align === 'right'
        ? -maxLineW - padX
        : -boxW / 2;
    const boxTop = -boxH / 2;

    if (tl.bgEnabled) {
      ctx.save();
      ctx.globalAlpha = alpha * tl.bgOpacity;
      ctx.fillStyle = tl.bgColor;
      ctx.beginPath();
      ctx.roundRect(boxLeft, boxTop, boxW, boxH, Math.max(6, 14 * s));
      ctx.fill();
      ctx.restore();
    }

    if (tl.shadow) {
      ctx.shadowColor = 'rgba(2, 6, 23, 0.55)';
      ctx.shadowBlur = 14 * s;
      ctx.shadowOffsetY = 4 * s;
    }

    lines.forEach((ln, idx) => {
      const ly = -((lines.length - 1) * lineH) / 2 + idx * lineH;
      if (tl.strokeWidth > 0) {
        ctx.strokeStyle = tl.strokeColor;
        ctx.lineWidth = tl.strokeWidth * s * 2;
        ctx.lineJoin = 'round';
        ctx.strokeText(ln, 0, ly);
      }
      ctx.fillStyle = tl.color;
      ctx.fillText(ln, 0, ly);
    });

    // Editor selection box for active text layer
    if (!isRecording && selectedTextId === tl.id) {
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2.5 * s;
      ctx.setLineDash([8 * s, 5 * s]);
      ctx.strokeRect(boxLeft - 6 * s, boxTop - 6 * s, boxW + 12 * s, boxH + 12 * s);
      ctx.setLineDash([]);
    }

    ctx.restore();
  }
}

export function renderFramesScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frames: OverlayFrameItem[],
  config: FramesProjectConfig,
  time: number,
  mediaMap: Map<string, FrameLoadedMedia>,
  opts: FramesRenderOptions = {}
) {
  const s = Math.min(width, height) / 1080;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Background (Default = Transparent alpha!)
  ctx.clearRect(0, 0, width, height);
  if (config.bgMode === 'solid') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'chroma') {
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'gradient') {
    const gradPreset =
      FRAME_GRADIENTS.find((g) => g.id === config.bgGradientId) ?? FRAME_GRADIENTS[0];
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, gradPreset.from);
    g.addColorStop(1, gradPreset.to);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Render each frame in layer order
  for (const frame of frames) {
    const state = computeFrameState(frame, width, height, time);
    if (!state.active || state.alpha <= 0.005) continue;

    const { cx, cy, fw, fh, alpha, scale, wipeRatio } = state;
    const radius = Math.min(fw / 2, fh / 2, frame.cornerRadius * s);
    const borderPx = frame.borderWidth * s;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    if (frame.rotation !== 0) {
      ctx.rotate((frame.rotation * Math.PI) / 180);
    }
    if (scale !== 1) {
      ctx.scale(scale, scale);
    }

    // Optional curtain wipe mask
    if (wipeRatio < 0.999) {
      ctx.beginPath();
      const revealW = fw * wipeRatio + borderPx * 4;
      ctx.rect(-fw / 2 - borderPx * 2, -fh / 2 - borderPx * 2, revealW, fh + borderPx * 4);
      ctx.clip();
    }

    // Outer shadow behind frame
    if (frame.shadowIntensity > 0.01) {
      ctx.save();
      ctx.shadowColor =
        frame.stylePreset === 'neon'
          ? frame.borderColor
          : `rgba(2, 6, 23, ${0.55 * frame.shadowIntensity})`;
      ctx.shadowBlur = (frame.stylePreset === 'neon' ? 38 : 44) * frame.shadowIntensity * s;
      ctx.shadowOffsetY = (frame.stylePreset === 'neon' ? 0 : 18) * frame.shadowIntensity * s;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-fw / 2, -fh / 2, fw, fh, radius);
      ctx.fill();
      ctx.restore();
    }

    // Frame interior clipped media
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-fw / 2, -fh / 2, fw, fh, radius);
    ctx.clip();

    // Base fill inside frame (visible if mediaFit === 'contain' or while video loads)
    ctx.fillStyle = frame.stylePreset === 'cinema' ? '#020617' : '#0F172A';
    ctx.fillRect(-fw / 2, -fh / 2, fw, fh);

    const customMedia = mediaMap.get(frame.id);
    const mediaToDraw: FrameLoadedMedia | null =
      frame.mediaType === 'sample'
        ? getFrameSampleImage(frame.sampleId)
        : customMedia ?? getFrameSampleImage(frame.sampleId);

    if (mediaToDraw) {
      if (
        !(mediaToDraw instanceof HTMLImageElement) ||
        (mediaToDraw.complete && mediaToDraw.naturalWidth > 0)
      ) {
        drawMediaInsideFrame(ctx, mediaToDraw, frame, fw, fh, time);
      }
    }

    // Optional cinema subtle inner vignette
    if (frame.stylePreset === 'cinema') {
      const vig = ctx.createLinearGradient(0, fh * 0.1, 0, fh / 2);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = vig;
      ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
    }

    // Optional caption bar at bottom inside frame
    if (frame.showCaption && frame.caption.trim()) {
      const barH = Math.max(40 * s, fh * 0.13);
      const grad = ctx.createLinearGradient(0, fh / 2 - barH * 1.4, 0, fh / 2);
      grad.addColorStop(0, 'rgba(2,6,23,0)');
      grad.addColorStop(1, 'rgba(2,6,23,0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(-fw / 2, fh / 2 - barH * 1.4, fw, barH * 1.4);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(Math.max(18, 28 * s))}px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(frame.caption.trim(), 0, fh / 2 - barH * 0.48, fw - 36 * s);
    }

    // Device top speaker notch when stylePreset === 'device'
    if (frame.stylePreset === 'device') {
      const notchW = Math.min(fw * 0.34, 120 * s);
      const notchH = Math.max(12 * s, 18 * s);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-notchW / 2, -fh / 2 + 8 * s, notchW, notchH, notchH / 2);
      ctx.fill();
    }

    ctx.restore(); // end clip

    // Frame outer border stroke
    if (borderPx > 0.25 && frame.stylePreset !== 'minimal') {
      ctx.save();
      if (frame.stylePreset === 'neon') {
        ctx.shadowColor = frame.borderColor;
        ctx.shadowBlur = 18 * s;
      }
      ctx.strokeStyle = frame.borderColor;
      ctx.lineWidth = borderPx;
      ctx.beginPath();
      ctx.roundRect(
        -fw / 2 + borderPx / 2,
        -fh / 2 + borderPx / 2,
        fw - borderPx,
        fh - borderPx,
        Math.max(0, radius - borderPx / 2)
      );
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // 3. Render custom text overlays on top of frames
  if (opts.texts && opts.texts.length > 0) {
    drawCustomTextLayers(
      ctx,
      width,
      height,
      opts.texts,
      time,
      s,
      opts.selectedTextId,
      opts.isRecording
    );
  }

  // 4. Editor selection outline & 4 corner resize handles (never shown in exported video/PNG)
  if (!opts.isRecording && opts.selectedId) {
    const sel = frames.find((f) => f.id === opts.selectedId);
    if (sel) {
      const fx = sel.x * width;
      const fy = sel.y * height;
      const fw = Math.max(60, sel.width * width);
      const fh = Math.max(60, sel.height * height);

      ctx.save();
      ctx.translate(fx, fy);
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 3 * s;
      ctx.setLineDash([10 * s, 6 * s]);
      ctx.strokeRect(-fw / 2, -fh / 2, fw, fh);
      ctx.setLineDash([]);

      // 4 corner resize handles
      const hs = 14 * s;
      const corners = [
        [-fw / 2, -fh / 2],
        [fw / 2, -fh / 2],
        [-fw / 2, fh / 2],
        [fw / 2, fh / 2],
      ];
      for (const [hx, hy] of corners) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.roundRect(hx - hs / 2, hy - hs / 2, hs, hs, 3 * s);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export interface FramesVideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  hasAlpha: boolean;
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

/** Sync any uploaded <video> elements inside frames to the given timeline second */
export function syncFrameVideosToTime(
  frames: OverlayFrameItem[],
  mediaMap: Map<string, FrameLoadedMedia>,
  timelineSec: number,
  isPlaying: boolean
) {
  for (const fr of frames) {
    if (fr.mediaType !== 'video') continue;
    const el = mediaMap.get(fr.id);
    if (!(el instanceof HTMLVideoElement)) continue;

    const active = fr.visible && timelineSec >= fr.startTime && timelineSec <= fr.endTime;
    const speed = Math.max(0.25, Math.min(4, fr.videoSpeed || 1));
    el.playbackRate = speed;
    el.loop = fr.videoLoop;
    el.muted = true;

    const dur = el.duration && isFinite(el.duration) && el.duration > 0 ? el.duration : 10;
    const rawTarget = Math.max(0, (timelineSec - fr.startTime) * speed + (fr.videoOffset || 0));
    const targetTime = fr.videoLoop ? rawTarget % dur : Math.min(dur - 0.04, rawTarget);

    if (isPlaying && active) {
      if (Math.abs(el.currentTime - targetTime) > 0.35) {
        try {
          el.currentTime = targetTime;
        } catch {
          // ignore
        }
      }
      if (el.paused) {
        el.play().catch(() => {});
      }
    } else {
      if (!el.paused) el.pause();
      if (active && Math.abs(el.currentTime - targetTime) > 0.05) {
        try {
          el.currentTime = targetTime;
        } catch {
          // ignore
        }
      }
    }
  }
}

export async function exportFramesSnapshotPng(
  frames: OverlayFrameItem[],
  config: FramesProjectConfig,
  time: number,
  mediaMap: Map<string, FrameLoadedMedia>,
  texts: FrameTextLayer[] = []
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getFramesCanvasSize(config.aspect);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Could not initialize PNG canvas');

  renderFramesScene(ctx, width, height, frames, config, time, mediaMap, {
    isRecording: true,
    texts,
  });

  return new Promise((resolve, reject) => {
    c.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG'));
        return;
      }
      resolve({
        blob,
        filename: `screen-frames-${Date.now().toString(36)}.png`,
      });
    }, 'image/png');
  });
}

export async function recordFramesVideo(
  frames: OverlayFrameItem[],
  config: FramesProjectConfig,
  mediaMap: Map<string, FrameLoadedMedia>,
  onProgress?: (pct: number, currentSec: number) => void,
  texts: FrameTextLayer[] = []
): Promise<FramesVideoExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getFramesCanvasSize(config.aspect);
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
    throw new Error('Could not initialize export canvas');
  }

  const fps = config.fps || 30;
  const durationSec = Math.max(1, config.duration);

  // Prepare any video layers at t=0
  syncFrameVideosToTime(frames, mediaMap, 0, false);

  renderFramesScene(ctx, width, height, frames, config, 0, mediaMap, {
    isRecording: true,
    texts,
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

  return new Promise<FramesVideoExportResult>((resolve, reject) => {
    recorder.onerror = () => {
      try {
        document.body.removeChild(canvas);
      } catch {
        // ignore
      }
      reject(new Error('MediaRecorder failed during frame export.'));
    };

    recorder.onstop = () => {
      syncFrameVideosToTime(frames, mediaMap, 0, false);
      stream.getTracks().forEach((t) => t.stop());
      try {
        document.body.removeChild(canvas);
      } catch {
        // ignore
      }
      const blob = new Blob(chunks, { type: mimeType });
      resolve({
        blob,
        filename: `screen-frames-${needsAlpha ? 'transparent-' : ''}${Date.now().toString(36)}.${ext}`,
        mimeType,
        hasAlpha: needsAlpha,
      });
    };

    recorder.start(250);
    const startMs = performance.now();

    const step = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const clampedSec = Math.min(durationSec, elapsedSec);

      syncFrameVideosToTime(frames, mediaMap, clampedSec, true);
      renderFramesScene(ctx, width, height, frames, config, clampedSec, mediaMap, {
        isRecording: true,
        texts,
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
