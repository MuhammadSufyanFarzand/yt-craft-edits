import {
  MasterAspect,
  MasterAudioClip,
  MasterBaseVideo,
  MasterOverlayClip,
  MasterProjectState,
} from '../types/masterStudio';
import { renderBRollFrame } from './brollEngine';
import { renderBuildingStudioFrame } from './buildingStudioEngine';
import { renderCalendarFrame } from './calendarEngine';
import { renderChartFrame } from './chartsEngine';
import { renderFlowFrame } from './flowEngine';
import { renderFramesScene } from './framesEngine';
import { renderMapNetworkFrame } from './mapNetworkEngine';
import { renderMotionIconFrame } from './motionIconsEngine';
import { renderObjectRevealFrame, syncObjectRevealVideo } from './objectRevealEngine';
import { renderKeyframeFxFrame, syncKeyframeFxVideos } from './keyframeFxEngine';
import { renderSliceRiseFrame } from './sliceriseEngine';
import { renderText3DScene } from './text3dEngine';
import { renderTextMaskFrame, syncTextMaskVideo } from './textMaskEngine';
import { renderReviewCommentsFrame, syncReviewCommentsVideo } from './reviewCommentsEngine';
import { renderDocHighlightFrame } from './docHighlightEngine';
import { renderBwConverterFrame, syncBwVideoElement } from './bwConverterEngine';
import { exportSmoothCanvasVideo, seekVideoExact } from './smoothVideoExporter';

export interface MasterCanvasHitBox {
  clipId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  handleX: number;
  handleY: number;
  handleR: number;
}

export interface MasterRenderOptions {
  selectedClipId?: string | null;
  isRecording?: boolean;
  hitBoxesOut?: MasterCanvasHitBox[];
}

export interface MasterVideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  durationSec: number;
}

export function getMasterCanvasSize(aspect: MasterAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1920, height: 1080 };
}

let sharedOffscreen: HTMLCanvasElement | null = null;
function getOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  if (!sharedOffscreen) {
    sharedOffscreen = document.createElement('canvas');
  }
  if (sharedOffscreen.width !== w || sharedOffscreen.height !== h) {
    sharedOffscreen.width = w;
    sharedOffscreen.height = h;
  }
  return sharedOffscreen;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function drawRoundedClipPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawFittedMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLVideoElement | HTMLImageElement,
  canvasW: number,
  canvasH: number,
  fit: 'cover' | 'contain'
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

  const scale =
    fit === 'cover'
      ? Math.max(canvasW / sw, canvasH / sh)
      : Math.min(canvasW / sw, canvasH / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (canvasW - dw) * 0.5;
  const dy = (canvasH - dh) * 0.5;

  ctx.drawImage(media, dx, dy, dw, dh);
}

function renderOverlayToOffscreen(
  offCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clip: MasterOverlayClip,
  localTime: number,
  aspect: MasterAspect
): { drawW: number; drawH: number } {
  offCtx.clearRect(0, 0, w, h);
  const p = clip.payload;

  if (p.kind === 'bw-converter') {
    renderBwConverterFrame(offCtx, w, h, p.config, localTime, {
      media: p.media ?? null,
      compareSplit: false,
      isRecording: true,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'doc-highlight') {
    const cfg = {
      ...p.config,
      aspect,
      backdrop: clip.transparentBg ? ('transparent' as const) : p.config.backdrop,
    };
    renderDocHighlightFrame(offCtx, w, h, cfg, localTime, {
      image: p.image ?? null,
      editMode: false,
      isRecording: true,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'review-comments') {
    const cfg = {
      ...p.config,
      aspect,
      transparentBg: clip.transparentBg ? true : p.config.transparentBg,
    };
    renderReviewCommentsFrame(offCtx, w, h, cfg, localTime, {
      media: p.media ?? null,
      isRecording: true,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'text-mask') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderTextMaskFrame(offCtx, w, h, cfg, localTime, {
      media: p.media ?? null,
      isRecording: true,
      showFocusCrosshair: false,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'building-studio') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderBuildingStudioFrame(offCtx, w, h, cfg, localTime, {
      isRecording: true,
      logoImage: p.logoImage ?? null,
      bgImage: clip.transparentBg ? null : p.bgImage ?? null,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'keyframe-fx') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderKeyframeFxFrame(offCtx, w, h, cfg, localTime, {
      isRecording: true,
      mainMedia: p.mainMedia ?? null,
      overlayMedia: p.overlayMedia ?? null,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'object-reveal') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderObjectRevealFrame(offCtx, w, h, cfg, localTime, {
      isRecording: true,
      primaryMedia: p.primaryMedia ?? null,
      secondaryMedia: p.secondaryMedia ?? null,
      bgImage: clip.transparentBg ? null : p.bgImage ?? null,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'motion-icons') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderMotionIconFrame(offCtx, w, h, cfg, localTime, {
      isRecording: true,
      bgImage: clip.transparentBg ? null : p.bgImage ?? null,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'animated-calendar') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderCalendarFrame(offCtx, w, h, cfg, localTime, {
      isRecording: true,
      bgImage: clip.transparentBg ? null : p.bgImage ?? null,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'animated-charts') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderChartFrame(offCtx, w, h, cfg, localTime, {
      isRecording: true,
      seriesImages: p.seriesImages,
      bgImage: clip.transparentBg ? null : p.bgImage ?? null,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'map-network') {
    const cfg = { ...p.config, aspect };
    renderMapNetworkFrame(offCtx, w, h, cfg, localTime, {
      isRecording: true,
      customMapImage: p.customMapImage ?? null,
      markerImages: p.markerImages,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'text-3d') {
    renderText3DScene(
      offCtx,
      w,
      h,
      clip.transparentBg ? null : (p.media ?? null),
      p.layers,
      localTime,
      Math.max(0.5, clip.duration),
      { isRecording: true }
    );
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'flow-diagram') {
    const cfg = {
      ...p.config,
      bg: {
        ...p.config.bg,
        mode: clip.transparentBg ? ('transparent' as const) : p.config.bg.mode,
      },
    };
    renderFlowFrame(offCtx, w, h, p.frames, p.arrows, p.texts, cfg, localTime, p.imageCache, {
      isRecording: true,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'screen-frames') {
    const cfg = {
      ...p.config,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderFramesScene(offCtx, w, h, p.frames, cfg, localTime, p.mediaMap, {
      isRecording: true,
      texts: p.texts,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'slice-rise') {
    const cfg = {
      ...p.config,
      aspect,
      bgMode: clip.transparentBg ? ('transparent' as const) : p.config.bgMode,
    };
    renderSliceRiseFrame(offCtx, w, h, p.sourceImg, cfg, localTime, {
      isRecording: true,
      bgImage: clip.transparentBg ? null : p.bgImage ?? null,
      isolatedLayers: p.isolatedLayers ?? null,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'broll-animator') {
    renderBRollFrame(offCtx, w, h, p.img, p.items, p.config, localTime, {
      isRecording: true,
      regionImages: p.regionImages,
    });
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'image') {
    const iw = p.img.naturalWidth || p.img.width || 600;
    const ih = p.img.naturalHeight || p.img.height || 600;
    const fitScale = Math.min((w * 0.72) / iw, (h * 0.72) / ih);
    const dw = iw * fitScale;
    const dh = ih * fitScale;
    offCtx.drawImage(p.img, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
    return { drawW: w, drawH: h };
  }

  if (p.kind === 'video') {
    if (p.videoEl.readyState >= 2) {
      drawFittedMedia(offCtx, p.videoEl, w, h, 'contain');
    }
    return { drawW: w, drawH: h };
  }

  // quick-text
  const s = Math.min(w, h) / 1080;
  const fs = Math.round(p.fontSize * s);
  offCtx.save();
  offCtx.font = `${p.bold ? 800 : 600} ${fs}px "Plus Jakarta Sans", sans-serif`;
  offCtx.textAlign = 'center';
  offCtx.textBaseline = 'middle';
  const lines = (p.text || 'TEXT').split('\n');
  const lineH = fs * 1.24;
  let maxW = 0;
  for (const line of lines) {
    maxW = Math.max(maxW, offCtx.measureText(line).width);
  }
  const totalH = lines.length * lineH;
  if (p.showBg) {
    const padX = 36 * s;
    const padY = 20 * s;
    offCtx.fillStyle = p.bgColor;
    drawRoundedClipPath(
      offCtx,
      w * 0.5 - maxW * 0.5 - padX,
      h * 0.5 - totalH * 0.5 - padY,
      maxW + padX * 2,
      totalH + padY * 2,
      18 * s
    );
    offCtx.fill();
  }
  offCtx.shadowColor = 'rgba(0,0,0,0.45)';
  offCtx.shadowBlur = 14 * s;
  offCtx.shadowOffsetY = 4 * s;
  offCtx.fillStyle = p.color;
  lines.forEach((line, idx) => {
    const y = h * 0.5 - totalH * 0.5 + (idx + 0.5) * lineH;
    offCtx.fillText(line, w * 0.5, y);
  });
  offCtx.restore();
  return { drawW: w, drawH: h };
}

export function renderMasterFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  project: MasterProjectState,
  currentTime: number,
  opts: MasterRenderOptions = {}
) {
  const hitBoxes = opts.hitBoxesOut;
  if (hitBoxes) hitBoxes.length = 0;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Master Canvas Backdrop
  ctx.clearRect(0, 0, width, height);
  if (project.bgMode === 'dark') {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#0F172A');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (project.bgMode === 'light') {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (project.bgMode === 'solid') {
    ctx.fillStyle = project.bgColor;
    ctx.fillRect(0, 0, width, height);
  } else if (project.bgMode === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#0F172A');
    g.addColorStop(0.55, '#1E293B');
    g.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Main Base Video Layer(s)
  for (const bv of project.baseVideos) {
    if (currentTime < bv.startTime || currentTime > bv.startTime + bv.duration) continue;
    if (bv.videoEl.readyState >= 2) {
      ctx.save();
      ctx.globalAlpha = clamp(bv.opacity, 0, 1);
      drawFittedMedia(ctx, bv.videoEl, width, height, bv.fit);
      ctx.restore();
    }
  }

  // 3. Stacked Overlay & Linked Tool Layers (bottom track -> top track)
  const sortedClips = [...project.overlayClips].sort((a, b) => a.trackIndex - b.trackIndex);
  const offscreen = getOffscreenCanvas(width, height);
  const offCtx = offscreen.getContext('2d', { alpha: true });

  const s = Math.min(width, height) / 1080;

  if (offCtx) {
    for (const clip of sortedClips) {
      if (!clip.visible) continue;
      if (currentTime < clip.startTime || currentTime > clip.startTime + clip.duration) continue;

      const localTime = Math.max(0, currentTime - clip.startTime);

      // Compute smooth fade in & fade out envelope
      let envAlpha = 1;
      if (clip.fadeIn > 0.01 && localTime < clip.fadeIn) {
        envAlpha = Math.min(envAlpha, clamp(localTime / clip.fadeIn, 0, 1));
      }
      if (clip.fadeOut > 0.01 && localTime > clip.duration - clip.fadeOut) {
        envAlpha = Math.min(
          envAlpha,
          clamp((clip.duration - localTime) / clip.fadeOut, 0, 1)
        );
      }

      const finalAlpha = clamp(clip.opacity * envAlpha, 0, 1);
      if (finalAlpha <= 0.004) continue;

      renderOverlayToOffscreen(offCtx, width, height, clip, localTime, project.aspect);

      const cx = clip.x * width;
      const cy = clip.y * height;
      const drawW = width * clip.scale;
      const drawH = height * clip.scale;

      ctx.save();
      ctx.globalAlpha = finalAlpha;
      ctx.translate(cx, cy);
      if (Math.abs(clip.rotation) > 0.01) {
        ctx.rotate((clip.rotation * Math.PI) / 180);
      }
      if (clip.roundedCorners > 0) {
        drawRoundedClipPath(
          ctx,
          -drawW * 0.5,
          -drawH * 0.5,
          drawW,
          drawH,
          clip.roundedCorners * s
        );
        ctx.clip();
      }
      ctx.drawImage(offscreen, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();

      // Register interactive hitbox (in canvas pixels)
      const boxW = Math.max(120 * s, drawW * 0.72);
      const boxH = Math.max(120 * s, drawH * 0.72);
      const bx = cx - boxW * 0.5;
      const by = cy - boxH * 0.5;
      const handleX = bx + boxW;
      const handleY = by + boxH;
      const handleR = 16 * s;

      if (hitBoxes) {
        hitBoxes.push({
          clipId: clip.id,
          x: bx,
          y: by,
          w: boxW,
          h: boxH,
          handleX,
          handleY,
          handleR,
        });
      }

      // Selection bounding frame & corner resize handle when paused/editing
      if (!opts.isRecording && opts.selectedClipId === clip.id) {
        ctx.save();
        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 3 * s;
        ctx.setLineDash([12 * s, 8 * s]);
        ctx.strokeRect(bx, by, boxW, boxH);
        ctx.setLineDash([]);

        // Resize corner handle
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.arc(handleX, handleY, 12 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Compact label tag at top-left
        const label = clip.name;
        ctx.font = `600 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(37, 99, 235, 0.92)';
        drawRoundedClipPath(ctx, bx, by - 36 * s, tw + 24 * s, 30 * s, 8 * s);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + 12 * s, by - 21 * s);
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

/** Sync HTMLVideoElement & HTMLAudioElement playback/seeking with Master Timeline */
export function syncMediaElements(
  project: MasterProjectState,
  currentTime: number,
  isPlaying: boolean
) {
  // Base videos
  for (const bv of project.baseVideos) {
    const active = currentTime >= bv.startTime && currentTime < bv.startTime + bv.duration;
    const targetMediaTime = clamp(
      bv.trimStart + (currentTime - bv.startTime) * bv.playbackRate,
      0,
      Math.max(0.05, bv.naturalDuration - 0.04)
    );
    bv.videoEl.muted = bv.muted;
    bv.videoEl.volume = clamp(bv.volume, 0, 1);
    bv.videoEl.playbackRate = bv.playbackRate;

    if (active && isPlaying) {
      if (Math.abs(bv.videoEl.currentTime - targetMediaTime) > 0.25) {
        try {
          bv.videoEl.currentTime = targetMediaTime;
        } catch {
          // ignore seek race
        }
      }
      if (bv.videoEl.paused) {
        bv.videoEl.play().catch(() => {});
      }
    } else {
      if (!bv.videoEl.paused) bv.videoEl.pause();
      if (active && Math.abs(bv.videoEl.currentTime - targetMediaTime) > 0.08) {
        try {
          bv.videoEl.currentTime = targetMediaTime;
        } catch {
          // ignore
        }
      }
    }
  }

  // Audio / Music tracks
  for (const ac of project.audioClips) {
    const active = currentTime >= ac.startTime && currentTime < ac.startTime + ac.duration;
    const rawPos = ac.trimStart + (currentTime - ac.startTime);
    const nat = Math.max(0.1, ac.naturalDuration);
    const targetAudioTime = ac.loop ? rawPos % nat : clamp(rawPos, 0, Math.max(0.05, nat - 0.04));

    ac.audioEl.muted = ac.muted;
    ac.audioEl.volume = clamp(ac.volume, 0, 1);
    ac.audioEl.loop = ac.loop;

    if (active && isPlaying && (ac.loop || rawPos < nat)) {
      if (Math.abs(ac.audioEl.currentTime - targetAudioTime) > 0.28) {
        try {
          ac.audioEl.currentTime = targetAudioTime;
        } catch {
          // ignore
        }
      }
      if (ac.audioEl.paused) {
        ac.audioEl.play().catch(() => {});
      }
    } else {
      if (!ac.audioEl.paused) ac.audioEl.pause();
      if (active && Math.abs(ac.audioEl.currentTime - targetAudioTime) > 0.1) {
        try {
          ac.audioEl.currentTime = targetAudioTime;
        } catch {
          // ignore
        }
      }
    }
  }

  // Video overlays & video-inside-opening-objects
  for (const clip of project.overlayClips) {
    const active =
      clip.visible && currentTime >= clip.startTime && currentTime < clip.startTime + clip.duration;
    const localTime = Math.max(0, currentTime - clip.startTime);

    if (clip.payload.kind === 'bw-converter') {
      syncBwVideoElement(clip.payload.media ?? null, localTime, active && isPlaying);
      continue;
    }

    if (clip.payload.kind === 'review-comments') {
      syncReviewCommentsVideo(clip.payload.media ?? null, localTime, active && isPlaying);
      continue;
    }

    if (clip.payload.kind === 'text-mask') {
      syncTextMaskVideo(clip.payload.media ?? null, localTime, active && isPlaying);
      continue;
    }

    if (clip.payload.kind === 'keyframe-fx') {
      syncKeyframeFxVideos(
        clip.payload.mainMedia,
        clip.payload.overlayMedia,
        clip.payload.config,
        localTime,
        active && isPlaying
      );
      continue;
    }

    if (clip.payload.kind === 'object-reveal') {
      if (clip.payload.primaryMedia instanceof HTMLVideoElement) {
        syncObjectRevealVideo(
          clip.payload.primaryMedia,
          clip.payload.config,
          localTime,
          active && isPlaying
        );
      }
      if (clip.payload.secondaryMedia instanceof HTMLVideoElement) {
        syncObjectRevealVideo(
          clip.payload.secondaryMedia,
          clip.payload.config,
          localTime,
          active && isPlaying
        );
      }
      continue;
    }

    if (clip.payload.kind !== 'video') continue;
    const vid = clip.payload.videoEl;
    const target = clamp(
      clip.payload.trimStart + (currentTime - clip.startTime),
      0,
      Math.max(0.05, clip.payload.naturalDuration - 0.04)
    );
    vid.muted = clip.payload.muted;
    vid.volume = clamp(clip.payload.volume, 0, 1);

    if (active && isPlaying) {
      if (Math.abs(vid.currentTime - target) > 0.25) {
        try {
          vid.currentTime = target;
        } catch {
          // ignore
        }
      }
      if (vid.paused) vid.play().catch(() => {});
    } else {
      if (!vid.paused) vid.pause();
      if (active && Math.abs(vid.currentTime - target) > 0.08) {
        try {
          vid.currentTime = target;
        } catch {
          // ignore
        }
      }
    }
  }
}

export function pauseAllMasterMedia(project: MasterProjectState) {
  for (const bv of project.baseVideos) {
    if (!bv.videoEl.paused) bv.videoEl.pause();
  }
  for (const ac of project.audioClips) {
    if (!ac.audioEl.paused) ac.audioEl.pause();
  }
  for (const clip of project.overlayClips) {
    if (clip.payload.kind === 'video' && !clip.payload.videoEl.paused) {
      clip.payload.videoEl.pause();
    }
    if (clip.payload.kind === 'keyframe-fx') {
      if (
        clip.payload.mainMedia instanceof HTMLVideoElement &&
        !clip.payload.mainMedia.paused
      ) {
        clip.payload.mainMedia.pause();
      }
      if (
        clip.payload.overlayMedia instanceof HTMLVideoElement &&
        !clip.payload.overlayMedia.paused
      ) {
        clip.payload.overlayMedia.pause();
      }
    }
    if (clip.payload.kind === 'object-reveal') {
      if (
        clip.payload.primaryMedia instanceof HTMLVideoElement &&
        !clip.payload.primaryMedia.paused
      ) {
        clip.payload.primaryMedia.pause();
      }
      if (
        clip.payload.secondaryMedia instanceof HTMLVideoElement &&
        !clip.payload.secondaryMedia.paused
      ) {
        clip.payload.secondaryMedia.pause();
      }
    }
    if (
      clip.payload.kind === 'bw-converter' &&
      clip.payload.media instanceof HTMLVideoElement &&
      !clip.payload.media.paused
    ) {
      clip.payload.media.pause();
    }
    if (
      clip.payload.kind === 'review-comments' &&
      clip.payload.media instanceof HTMLVideoElement &&
      !clip.payload.media.paused
    ) {
      clip.payload.media.pause();
    }
  }
}

/** Extracts 64 normalized audio waveform bars from an uploaded audio file */
export async function decodeAudioWaveform(file: File, bars = 64): Promise<number[]> {
  try {
    const arr = await file.arrayBuffer();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return Array.from({ length: bars }, (_, i) => 0.25 + 0.55 * Math.abs(Math.sin(i * 0.5)));
    const ctx = new AudioCtx();
    const buf = await ctx.decodeAudioData(arr.slice(0));
    const data = buf.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(data.length / bars));
    const peaks: number[] = [];
    let maxPeak = 0.001;
    for (let i = 0; i < bars; i++) {
      const start = i * blockSize;
      let sum = 0;
      const step = Math.max(1, Math.floor(blockSize / 64));
      let count = 0;
      for (let j = start; j < start + blockSize && j < data.length; j += step) {
        sum += Math.abs(data[j]);
        count++;
      }
      const avg = count > 0 ? sum / count : 0;
      peaks.push(avg);
      if (avg > maxPeak) maxPeak = avg;
    }
    ctx.close().catch(() => {});
    return peaks.map((p) => clamp(p / maxPeak, 0.08, 1));
  } catch {
    return Array.from({ length: bars }, (_, i) => 0.25 + 0.6 * Math.abs(Math.sin(i * 0.65)));
  }
}

/** Loads an HTMLVideoElement from an object URL and resolves once metadata is ready */
export function loadVideoElement(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.src = url;
    v.playsInline = true;
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    const onLoaded = () => {
      cleanup();
      resolve(v);
    };
    const onErr = () => {
      cleanup();
      reject(new Error('Failed to load video file.'));
    };
    const cleanup = () => {
      v.removeEventListener('loadeddata', onLoaded);
      v.removeEventListener('error', onErr);
    };
    v.addEventListener('loadeddata', onLoaded);
    v.addEventListener('error', onErr);
    v.load();
  });
}

/** Loads an HTMLAudioElement from an object URL and resolves once metadata is ready */
export function loadAudioElement(url: string): Promise<HTMLAudioElement> {
  return new Promise((resolve, reject) => {
    const a = document.createElement('audio');
    a.src = url;
    a.preload = 'auto';
    a.crossOrigin = 'anonymous';
    const onLoaded = () => {
      cleanup();
      resolve(a);
    };
    const onErr = () => {
      cleanup();
      reject(new Error('Failed to load audio file.'));
    };
    const cleanup = () => {
      a.removeEventListener('loadedmetadata', onLoaded);
      a.removeEventListener('error', onErr);
    };
    a.addEventListener('loadedmetadata', onLoaded);
    a.addEventListener('error', onErr);
    a.load();
  });
}

function pickRecorderMime(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return 'video/webm';
}

/**
 * Real-time Master Video Exporter with mixed Web Audio (Base Video Audio + Imported Music Tracks)
 * and Full-HD Multi-Track Canvas Compositing!
 */
export async function recordMasterVideo(
  project: MasterProjectState,
  onProgress?: (pct: number, sec: number) => void
): Promise<MasterVideoExportResult> {
  const { width, height } = getMasterCanvasSize(project.aspect);
  const totalDur = Math.max(1, project.duration);

  const hasAudioToMix =
    project.audioClips.some((a) => !a.muted && a.volume > 0) ||
    project.baseVideos.some((v) => !v.muted && v.volume > 0);

  // Fast Path: When no live audio tracks need real-time Web Audio mixing, use deterministic
  // WebCodecs frame-by-frame encoding (exact timestamps, zero dropped frames, zero stutter!)
  if (!hasAudioToMix && project.bgMode !== 'transparent') {
    pauseAllMasterMedia(project);
    const result = await exportSmoothCanvasVideo({
      width,
      height,
      duration: totalDur,
      fps: totalDur <= 25 ? 60 : 30,
      transparent: false,
      filenameBase: `master-video-${project.aspect === '9:16' ? 'shorts' : '1080p'}`,
      renderFrame: async (frameCtx, t) => {
        for (const bv of project.baseVideos) {
          if (t >= bv.startTime && t < bv.startTime + bv.duration) {
            const targetT = clamp(
              bv.trimStart + (t - bv.startTime) * bv.playbackRate,
              0,
              Math.max(0.05, bv.naturalDuration - 0.04)
            );
            await seekVideoExact(bv.videoEl, targetT);
          }
        }
        for (const clip of project.overlayClips) {
          if (!clip.visible || t < clip.startTime || t >= clip.startTime + clip.duration) continue;
          const localT = Math.max(0, t - clip.startTime);
          if (clip.payload.kind === 'video') {
            await seekVideoExact(clip.payload.videoEl, clip.payload.trimStart + localT);
          } else if (clip.payload.kind === 'bw-converter' && clip.payload.media instanceof HTMLVideoElement) {
            await seekVideoExact(clip.payload.media, localT);
          } else if (clip.payload.kind === 'review-comments' && clip.payload.media instanceof HTMLVideoElement) {
            await seekVideoExact(clip.payload.media, localT);
          } else if (clip.payload.kind === 'text-mask' && clip.payload.media instanceof HTMLVideoElement) {
            await seekVideoExact(clip.payload.media, localT);
          } else if (clip.payload.kind === 'object-reveal') {
            if (clip.payload.primaryMedia instanceof HTMLVideoElement) {
              await seekVideoExact(clip.payload.primaryMedia, clip.payload.config.videoTrimStart + localT);
            }
          } else if (clip.payload.kind === 'keyframe-fx') {
            if (clip.payload.mainMedia instanceof HTMLVideoElement) {
              await seekVideoExact(clip.payload.mainMedia, localT);
            }
            if (clip.payload.overlayMedia instanceof HTMLVideoElement) {
              await seekVideoExact(
                clip.payload.overlayMedia,
                Math.max(0, localT - clip.payload.config.overlayStartTime)
              );
            }
          }
        }
        renderMasterFrame(frameCtx, width, height, project, t, { isRecording: true });
      },
      onProgress: (pct) => onProgress?.(pct, (pct / 100) * totalDur),
    });

    return {
      blob: result.blob,
      filename: result.filename,
      mimeType: result.mimeType,
      durationSec: Number(totalDur.toFixed(1)),
    };
  }

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Could not initialize video export canvas.');

  // Use manual frame-push captureStream(0) + requestFrame() for vsync-clean frames with zero mid-draw tearing
  const canvasStream = canvas.captureStream(0);
  const videoTrack = canvasStream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };

  // Set up real Web Audio mixer for unmuted music tracks + base videos
  let audioCtx: AudioContext | null = null;
  const scheduledSources: AudioBufferSourceNode[] = [];
  const tempMediaEls: HTMLVideoElement[] = [];

  let combinedStream: MediaStream = canvasStream;

  if (hasAudioToMix) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }
        const dest = audioCtx.createMediaStreamDestination();
        const now = audioCtx.currentTime + 0.08;

        // Decode & schedule every unmuted music track cleanly at exact startTime/trimStart/duration
        for (const ac of project.audioClips) {
          if (ac.muted || ac.volume <= 0) continue;
          try {
            const resp = await fetch(ac.url);
            const arr = await resp.arrayBuffer();
            const decoded = await audioCtx.decodeAudioData(arr);
            const src = audioCtx.createBufferSource();
            src.buffer = decoded;
            src.loop = ac.loop;
            const gain = audioCtx.createGain();
            gain.gain.value = clamp(ac.volume, 0, 1.5);
            src.connect(gain);
            gain.connect(dest);
            const dur = Math.min(ac.duration, totalDur - ac.startTime);
            if (dur > 0.02) {
              src.start(now + ac.startTime, ac.trimStart, dur);
              scheduledSources.push(src);
            }
          } catch {
            // Skip audio decode error cleanly
          }
        }

        // Decode & schedule unmuted base video audio tracks too
        for (const bv of project.baseVideos) {
          if (bv.muted || bv.volume <= 0) continue;
          try {
            const resp = await fetch(bv.url);
            const arr = await resp.arrayBuffer();
            const decoded = await audioCtx.decodeAudioData(arr);
            const src = audioCtx.createBufferSource();
            src.buffer = decoded;
            src.playbackRate.value = bv.playbackRate;
            const gain = audioCtx.createGain();
            gain.gain.value = clamp(bv.volume, 0, 1.5);
            src.connect(gain);
            gain.connect(dest);
            const dur = Math.min(bv.duration, totalDur - bv.startTime);
            if (dur > 0.02) {
              src.start(now + bv.startTime, bv.trimStart, dur);
              scheduledSources.push(src);
            }
          } catch {
            // Video may have no audio track — continue cleanly
          }
        }

        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0 && scheduledSources.length > 0) {
          combinedStream = new MediaStream([
            ...canvasStream.getVideoTracks(),
            ...audioTracks,
          ]);
        }
      }
    } catch {
      // Fall back to video-only stream gracefully
    }
  }

  // Mute live HTML elements during export so user doesn't hear double playback while Web Audio records
  const origBaseStates = project.baseVideos.map((v) => ({
    el: v.videoEl,
    muted: v.videoEl.muted,
    time: v.videoEl.currentTime,
  }));
  const origAudioStates = project.audioClips.map((a) => ({
    el: a.audioEl,
    muted: a.audioEl.muted,
  }));

  pauseAllMasterMedia(project);
  project.baseVideos.forEach((v) => {
    v.videoEl.muted = true;
  });
  project.audioClips.forEach((a) => {
    a.audioEl.muted = true;
  });

  const mimeType = pickRecorderMime();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 14_000_000,
    audioBitsPerSecond: 192_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Master video recording failed.'));
  });

  // Paint frame 0 before starting so the first frame is crisp and instant
  renderMasterFrame(ctx, width, height, project, 0, { isRecording: true });
  // Avoid short 200ms timeslice stalls; use large 4s slices only for long >60s exports
  if (totalDur > 60) {
    recorder.start(4000);
  } else {
    recorder.start();
  }
  videoTrack?.requestFrame?.();

  // Real-time RAF render pass synchronized to wall clock so video + Web Audio stay frame-accurate!
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      const t = Math.min(totalDur, elapsed);

      // Sync visual video elements (muted) with wider drift tolerance so playback never micro-seeks
      for (const bv of project.baseVideos) {
        const active = t >= bv.startTime && t < bv.startTime + bv.duration;
        const targetT = clamp(
          bv.trimStart + (t - bv.startTime) * bv.playbackRate,
          0,
          Math.max(0.05, bv.naturalDuration - 0.04)
        );
        if (active) {
          if (Math.abs(bv.videoEl.currentTime - targetT) > 0.4) {
            try {
              bv.videoEl.currentTime = targetT;
            } catch {
              // ignore
            }
          }
          if (bv.videoEl.paused) bv.videoEl.play().catch(() => {});
        } else if (!bv.videoEl.paused) {
          bv.videoEl.pause();
        }
      }

      for (const clip of project.overlayClips) {
        if (clip.payload.kind === 'bw-converter') {
          const active = clip.visible && t >= clip.startTime && t < clip.startTime + clip.duration;
          syncBwVideoElement(clip.payload.media ?? null, Math.max(0, t - clip.startTime), active);
          continue;
        }
        if (clip.payload.kind === 'review-comments') {
          const active = clip.visible && t >= clip.startTime && t < clip.startTime + clip.duration;
          syncReviewCommentsVideo(clip.payload.media ?? null, Math.max(0, t - clip.startTime), active);
          continue;
        }
        if (clip.payload.kind === 'text-mask') {
          const active = clip.visible && t >= clip.startTime && t < clip.startTime + clip.duration;
          syncTextMaskVideo(clip.payload.media ?? null, Math.max(0, t - clip.startTime), active);
          continue;
        }
        if (clip.payload.kind !== 'video') continue;
        const vid = clip.payload.videoEl;
        vid.muted = true;
        const active = clip.visible && t >= clip.startTime && t < clip.startTime + clip.duration;
        const targetT = clamp(
          clip.payload.trimStart + (t - clip.startTime),
          0,
          Math.max(0.05, clip.payload.naturalDuration - 0.04)
        );
        if (active) {
          if (Math.abs(vid.currentTime - targetT) > 0.4) {
            try {
              vid.currentTime = targetT;
            } catch {
              // ignore
            }
          }
          if (vid.paused) vid.play().catch(() => {});
        } else if (!vid.paused) {
          vid.pause();
        }
      }

      renderMasterFrame(ctx, width, height, project, t, { isRecording: true });
      videoTrack?.requestFrame?.();

      const pct = Math.min(99, Math.round((t / totalDur) * 100));
      onProgress?.(pct, t);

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

  // Cleanup Web Audio & restore HTML media states
  scheduledSources.forEach((s) => {
    try {
      s.stop();
    } catch {
      // ignore
    }
  });
  tempMediaEls.forEach((v) => v.pause());
  if (audioCtx) {
    audioCtx.close().catch(() => {});
  }
  pauseAllMasterMedia(project);
  origBaseStates.forEach(({ el, muted }) => {
    el.muted = muted;
  });
  origAudioStates.forEach(({ el, muted }) => {
    el.muted = muted;
  });

  onProgress?.(100, totalDur);

  const aspectTag = project.aspect === '9:16' ? 'shorts' : '16x9';
  return {
    blob,
    filename: `yt-craft-master-${aspectTag}-${Math.round(totalDur)}s.webm`,
    mimeType,
    durationSec: Number(totalDur.toFixed(1)),
  };
}
