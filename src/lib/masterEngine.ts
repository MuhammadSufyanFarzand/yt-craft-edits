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
import {
  renderMinimalFullProjectFrame,
  renderMinimalTemplateFrame,
} from './minimalTemplatesEngine';
import { exportSmoothCanvasVideo, seekVideoExact } from './smoothVideoExporter';
import {
  computeOverlayTransition,
  renderFullFrameTransition,
} from './masterTransitions';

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
let sharedBasePrev: HTMLCanvasElement | null = null;
let sharedBaseNext: HTMLCanvasElement | null = null;

function ensureScratchCanvas(
  slot: 'overlay' | 'basePrev' | 'baseNext',
  w: number,
  h: number
): HTMLCanvasElement {
  let c =
    slot === 'overlay'
      ? sharedOffscreen
      : slot === 'basePrev'
        ? sharedBasePrev
        : sharedBaseNext;
  if (!c) {
    c = document.createElement('canvas');
    if (slot === 'overlay') sharedOffscreen = c;
    else if (slot === 'basePrev') sharedBasePrev = c;
    else sharedBaseNext = c;
  }
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c;
}

function getOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  return ensureScratchCanvas('overlay', w, h);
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

  if (p.kind === 'minimal-template') {
    if (p.project) {
      const proj = {
        ...p.project,
        aspect,
        transparentBg: clip.transparentBg ? true : p.project.transparentBg,
      };
      renderMinimalFullProjectFrame(offCtx, w, h, proj, localTime, {
        customImages: p.customImages,
        isRecording: true,
      });
    } else if (p.config) {
      const cfg = {
        ...p.config,
        aspect,
        transparentBg: clip.transparentBg ? true : p.config.transparentBg,
      };
      renderMinimalTemplateFrame(offCtx, w, h, cfg, localTime, {
        customImages: p.customImages,
        isRecording: true,
      });
    }
    return { drawW: w, drawH: h };
  }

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
      Math.max(0.5, p.duration || clip.duration),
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

  // 2. Main Base Video Layer(s) with True A->B Full-Frame Transitions
  const sortedBaseVideos = [...project.baseVideos].sort((a, b) => a.startTime - b.startTime);
  let activeBaseIdx = -1;
  for (let i = 0; i < sortedBaseVideos.length; i++) {
    const bv = sortedBaseVideos[i];
    if (currentTime >= bv.startTime && currentTime <= bv.startTime + bv.duration) {
      activeBaseIdx = i;
    }
  }

  if (activeBaseIdx >= 0) {
    const curr = sortedBaseVideos[activeBaseIdx];
    const prev = activeBaseIdx > 0 ? sortedBaseVideos[activeBaseIdx - 1] : null;
    const localBaseT = Math.max(0, currentTime - curr.startTime);
    const transType = curr.transitionIn ?? 'none';
    const transDur = Math.min(curr.transitionDuration ?? 0.65, curr.duration * 0.48);

    if (
      transType !== 'none' &&
      transDur > 0.02 &&
      localBaseT < transDur &&
      curr.videoEl.readyState >= 2
    ) {
      const nextCanvas = ensureScratchCanvas('baseNext', width, height);
      const nextCtx = nextCanvas.getContext('2d', { alpha: true });
      let prevCanvas: HTMLCanvasElement | null = null;

      if (nextCtx) {
        nextCtx.clearRect(0, 0, width, height);
        nextCtx.save();
        nextCtx.globalAlpha = clamp(curr.opacity, 0, 1);
        drawFittedMedia(nextCtx, curr.videoEl, width, height, curr.fit);
        nextCtx.restore();

        if (prev && prev.videoEl.readyState >= 2) {
          prevCanvas = ensureScratchCanvas('basePrev', width, height);
          const prevCtx = prevCanvas.getContext('2d', { alpha: true });
          if (prevCtx) {
            prevCtx.clearRect(0, 0, width, height);
            prevCtx.save();
            prevCtx.globalAlpha = clamp(prev.opacity, 0, 1);
            drawFittedMedia(prevCtx, prev.videoEl, width, height, prev.fit);
            prevCtx.restore();
          }
        }

        renderFullFrameTransition(
          ctx,
          width,
          height,
          prevCanvas,
          nextCanvas,
          transType,
          localBaseT / transDur
        );
      }
    } else if (curr.videoEl.readyState >= 2) {
      ctx.save();
      ctx.globalAlpha = clamp(curr.opacity, 0, 1);
      drawFittedMedia(ctx, curr.videoEl, width, height, curr.fit);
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
      const clipSpeed = clamp(clip.playbackRate ?? 1, 0.25, 4);
      const mediaLocalTime = Math.max(0, (clip.trimStart ?? 0) + localTime * clipSpeed);

      const cx = clip.x * width;
      const cy = clip.y * height;
      const drawW = width * clip.scale;
      const drawH = height * clip.scale;

      // Compute visual entry & exit transition transforms
      const tDur = Math.min(clip.transitionDuration ?? 0.55, clip.duration * 0.45);
      const tIn = clip.transitionIn ?? 'none';
      const tOut = clip.transitionOut ?? 'none';

      let activeTx = computeOverlayTransition('none', 1, drawW, drawH, false);
      if (tIn !== 'none' && tDur > 0.02 && localTime < tDur) {
        activeTx = computeOverlayTransition(tIn, localTime / tDur, drawW, drawH, false);
      } else if (tOut !== 'none' && tDur > 0.02 && localTime > clip.duration - tDur) {
        activeTx = computeOverlayTransition(
          tOut,
          (clip.duration - localTime) / tDur,
          drawW,
          drawH,
          true
        );
      }

      const finalAlpha = clamp(clip.opacity * activeTx.alphaMul, 0, 1);
      if (finalAlpha <= 0.004) continue;

      renderOverlayToOffscreen(offCtx, width, height, clip, mediaLocalTime, project.aspect);

      ctx.save();
      ctx.globalAlpha = finalAlpha;
      ctx.translate(cx + activeTx.offsetX, cy + activeTx.offsetY);
      const totalRot = clip.rotation + activeTx.rotateDeg;
      if (Math.abs(totalRot) > 0.01) {
        ctx.rotate((totalRot * Math.PI) / 180);
      }
      if (Math.abs(activeTx.scaleMul - 1) > 0.002) {
        ctx.scale(activeTx.scaleMul, activeTx.scaleMul);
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
      if (activeTx.clipMode !== 'none') {
        const cp = clamp(activeTx.clipProgress, 0, 1);
        ctx.beginPath();
        if (activeTx.clipMode === 'wipe-left') {
          const cutX = -drawW * 0.5 + drawW * (1 - cp);
          ctx.rect(cutX, -drawH * 0.5, drawW * cp, drawH);
        } else if (activeTx.clipMode === 'wipe-right') {
          ctx.rect(-drawW * 0.5, -drawH * 0.5, drawW * cp, drawH);
        } else if (activeTx.clipMode === 'circle-iris') {
          const maxR = Math.hypot(drawW * 0.5, drawH * 0.5) * 1.04;
          ctx.arc(0, 0, Math.max(1, maxR * cp), 0, Math.PI * 2);
        } else if (activeTx.clipMode === 'split-curtain') {
          const halfOpen = drawW * 0.5 * cp;
          ctx.rect(-halfOpen, -drawH * 0.5, halfOpen * 2, drawH);
        }
        ctx.clip();
      }
      if (activeTx.blurPx > 0.4) {
        ctx.filter = `blur(${activeTx.blurPx.toFixed(1)}px)`;
      }

      if (activeTx.glitchIntensity > 0.04) {
        // Horizontal glitch slices on overlay entry/exit
        ctx.drawImage(offscreen, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        const slices = 7;
        const sh = drawH / slices;
        for (let gi = 0; gi < slices; gi++) {
          const wave = Math.sin(localTime * 48 + gi * 2.1);
          if (Math.abs(wave) < 0.3) continue;
          const shift = wave * activeTx.glitchIntensity * drawW * 0.08;
          ctx.save();
          ctx.beginPath();
          ctx.rect(-drawW * 0.5, -drawH * 0.5 + gi * sh, drawW, sh * 0.9);
          ctx.clip();
          ctx.drawImage(offscreen, -drawW * 0.5 + shift, -drawH * 0.5, drawW, drawH);
          ctx.restore();
        }
      } else {
        ctx.drawImage(offscreen, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      }

      ctx.filter = 'none';
      if (activeTx.flashColor && activeTx.flashAlpha > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation =
          activeTx.flashColor === '#000000' ? 'source-atop' : 'lighter';
        ctx.globalAlpha = clamp(activeTx.flashAlpha, 0, 1);
        ctx.fillStyle = activeTx.flashColor;
        ctx.fillRect(-drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      }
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
  // Base videos (sorted so outgoing clips stay parked at their end frame during A->B transitions)
  const sortedBase = [...project.baseVideos].sort((a, b) => a.startTime - b.startTime);
  for (let i = 0; i < sortedBase.length; i++) {
    const bv = sortedBase[i];
    const nextBv = sortedBase[i + 1];
    const active = currentTime >= bv.startTime && currentTime < bv.startTime + bv.duration;
    const neededForNextTransition =
      !active &&
      Boolean(nextBv) &&
      nextBv.transitionIn !== 'none' &&
      currentTime >= nextBv.startTime &&
      currentTime < nextBv.startTime + (nextBv.transitionDuration ?? 0.65);

    const clampedLocal = clamp(currentTime - bv.startTime, 0, bv.duration);
    const targetMediaTime = clamp(
      bv.trimStart + clampedLocal * bv.playbackRate,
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
      if ((active || neededForNextTransition) && Math.abs(bv.videoEl.currentTime - targetMediaTime) > 0.08) {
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
    const rate = clamp(ac.playbackRate ?? 1, 0.25, 4);
    const rawPos = ac.trimStart + Math.max(0, currentTime - ac.startTime) * rate;
    const nat = Math.max(0.1, ac.naturalDuration);
    const targetAudioTime = ac.loop ? rawPos % nat : clamp(rawPos, 0, Math.max(0.05, nat - 0.04));

    ac.audioEl.muted = ac.muted;
    ac.audioEl.volume = clamp(ac.volume, 0, 1);
    ac.audioEl.loop = ac.loop;
    ac.audioEl.playbackRate = rate;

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
    const speed = clamp(clip.playbackRate ?? 1, 0.25, 4);
    const localTime = Math.max(0, (clip.trimStart ?? 0) + Math.max(0, currentTime - clip.startTime) * speed);

    if (clip.payload.kind === 'bw-converter') {
      if (clip.payload.media instanceof HTMLVideoElement) {
        clip.payload.media.playbackRate = speed;
      }
      syncBwVideoElement(clip.payload.media ?? null, localTime, active && isPlaying);
      continue;
    }

    if (clip.payload.kind === 'review-comments') {
      if (clip.payload.media instanceof HTMLVideoElement) {
        clip.payload.media.playbackRate = speed;
      }
      syncReviewCommentsVideo(clip.payload.media ?? null, localTime, active && isPlaying);
      continue;
    }

    if (clip.payload.kind === 'text-mask') {
      if (clip.payload.media instanceof HTMLVideoElement) {
        clip.payload.media.playbackRate = speed;
      }
      syncTextMaskVideo(clip.payload.media ?? null, localTime, active && isPlaying);
      continue;
    }

    if (clip.payload.kind === 'keyframe-fx') {
      if (clip.payload.mainMedia instanceof HTMLVideoElement) {
        clip.payload.mainMedia.playbackRate = speed;
      }
      if (clip.payload.overlayMedia instanceof HTMLVideoElement) {
        clip.payload.overlayMedia.playbackRate = speed;
      }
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
        clip.payload.primaryMedia.playbackRate = speed;
        syncObjectRevealVideo(
          clip.payload.primaryMedia,
          clip.payload.config,
          localTime,
          active && isPlaying
        );
      }
      if (clip.payload.secondaryMedia instanceof HTMLVideoElement) {
        clip.payload.secondaryMedia.playbackRate = speed;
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
      clip.payload.trimStart + localTime,
      0,
      Math.max(0.05, clip.payload.naturalDuration - 0.04)
    );
    vid.muted = clip.payload.muted;
    vid.volume = clamp(clip.payload.volume, 0, 1);
    vid.playbackRate = speed;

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
        const sortedBase = [...project.baseVideos].sort((a, b) => a.startTime - b.startTime);
        for (let bi = 0; bi < sortedBase.length; bi++) {
          const bv = sortedBase[bi];
          const nextBv = sortedBase[bi + 1];
          const neededForNextTransition =
            nextBv &&
            nextBv.transitionIn !== 'none' &&
            t >= nextBv.startTime &&
            t < nextBv.startTime + (nextBv.transitionDuration || 0.65);

          if ((t >= bv.startTime && t <= bv.startTime + bv.duration) || neededForNextTransition) {
            const clampedLocal = clamp(t - bv.startTime, 0, bv.duration);
            const targetT = clamp(
              bv.trimStart + clampedLocal * bv.playbackRate,
              0,
              Math.max(0.05, bv.naturalDuration - 0.04)
            );
            await seekVideoExact(bv.videoEl, targetT);
          }
        }
        for (const clip of project.overlayClips) {
          if (!clip.visible || t < clip.startTime || t >= clip.startTime + clip.duration) continue;
          const speed = clamp(clip.playbackRate ?? 1, 0.25, 4);
          const localT = Math.max(0, (clip.trimStart ?? 0) + (t - clip.startTime) * speed);
          if (clip.payload.kind === 'video') {
            await seekVideoExact(
              clip.payload.videoEl,
              clamp(clip.payload.trimStart + localT, 0, Math.max(0.05, clip.payload.naturalDuration - 0.04))
            );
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

        // Decode & schedule every unmuted music track cleanly at exact startTime/trimStart/duration/speed
        for (const ac of project.audioClips) {
          if (ac.muted || ac.volume <= 0) continue;
          try {
            const resp = await fetch(ac.url);
            const arr = await resp.arrayBuffer();
            const decoded = await audioCtx.decodeAudioData(arr);
            const src = audioCtx.createBufferSource();
            src.buffer = decoded;
            src.loop = ac.loop;
            src.playbackRate.value = clamp(ac.playbackRate ?? 1, 0.25, 4);
            const gain = audioCtx.createGain();
            gain.gain.value = clamp(ac.volume, 0, 1.5);
            src.connect(gain);
            gain.connect(dest);
            const dur = Math.min(ac.duration, totalDur - ac.startTime);
            if (dur > 0.02) {
              src.start(now + ac.startTime, ac.trimStart);
              src.stop(now + ac.startTime + dur);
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
            src.playbackRate.value = clamp(bv.playbackRate || 1, 0.25, 4);
            const gain = audioCtx.createGain();
            gain.gain.value = clamp(bv.volume, 0, 1.5);
            src.connect(gain);
            gain.connect(dest);
            const dur = Math.min(bv.duration, totalDur - bv.startTime);
            if (dur > 0.02) {
              src.start(now + bv.startTime, bv.trimStart);
              src.stop(now + bv.startTime + dur);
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
        const active = clip.visible && t >= clip.startTime && t < clip.startTime + clip.duration;
        const speed = clamp(clip.playbackRate ?? 1, 0.25, 4);
        const mediaT = Math.max(0, (clip.trimStart ?? 0) + Math.max(0, t - clip.startTime) * speed);
        if (clip.payload.kind === 'bw-converter') {
          if (clip.payload.media instanceof HTMLVideoElement) {
            clip.payload.media.playbackRate = speed;
          }
          syncBwVideoElement(clip.payload.media ?? null, mediaT, active);
          continue;
        }
        if (clip.payload.kind === 'review-comments') {
          if (clip.payload.media instanceof HTMLVideoElement) {
            clip.payload.media.playbackRate = speed;
          }
          syncReviewCommentsVideo(clip.payload.media ?? null, mediaT, active);
          continue;
        }
        if (clip.payload.kind === 'text-mask') {
          if (clip.payload.media instanceof HTMLVideoElement) {
            clip.payload.media.playbackRate = speed;
          }
          syncTextMaskVideo(clip.payload.media ?? null, mediaT, active);
          continue;
        }
        if (clip.payload.kind !== 'video') continue;
        const vid = clip.payload.videoEl;
        vid.muted = true;
        vid.playbackRate = speed;
        const targetT = clamp(
          clip.payload.trimStart + mediaT,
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
