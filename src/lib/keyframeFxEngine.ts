import {
  KeyframeAspect,
  KeyframeEasing,
  KeyframeFxConfig,
  KeyframePoint,
} from '../types/keyframeFx';

export type KeyframeMediaSource = HTMLVideoElement | HTMLImageElement | null;

export interface KeyframeFxRenderOptions {
  mainMedia?: KeyframeMediaSource;
  overlayMedia?: KeyframeMediaSource;
  isRecording?: boolean;
}

export interface EvaluatedKeyframes {
  zoom: number;
  opacity: number;
  maskPos: number;
}

export function getKeyframeFxCanvasSize(aspect: KeyframeAspect): { width: number; height: number } {
  return aspect === '9:16' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function applyEasing(t: number, easing: KeyframeEasing): number {
  const x = clamp(t, 0, 1);
  if (easing === 'linear') return x;
  if (easing === 'ease-in') return x * x * x;
  if (easing === 'ease-out') return 1 - Math.pow(1 - x, 3);
  // smooth cubic ease-in-out
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Evaluates smoothly interpolated zoom, opacity, and linear mask sweep position at any timestamp */
export function evaluateKeyframesAt(
  keyframes: KeyframePoint[],
  time: number,
  easing: KeyframeEasing
): EvaluatedKeyframes {
  if (!keyframes || keyframes.length === 0) {
    return { zoom: 1, opacity: 1, maskPos: 1 };
  }
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  if (time <= sorted[0].time) {
    return { zoom: sorted[0].zoom, opacity: sorted[0].opacity, maskPos: sorted[0].maskPos };
  }
  const last = sorted[sorted.length - 1];
  if (time >= last.time) {
    return { zoom: last.zoom, opacity: last.opacity, maskPos: last.maskPos };
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      const p = applyEasing((time - a.time) / span, easing);
      return {
        zoom: a.zoom + (b.zoom - a.zoom) * p,
        opacity: a.opacity + (b.opacity - a.opacity) * p,
        maskPos: a.maskPos + (b.maskPos - a.maskPos) * p,
      };
    }
  }
  return { zoom: last.zoom, opacity: last.opacity, maskPos: last.maskPos };
}

/** Draws a user Image or Video cleanly cover-fitted inside (w, h) */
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

/**
 * Built-in cinematic animated Demo Clip A (Golden Sunset Mountain Highway)
 * so every effect & transition is instantly impressive before uploading user footage.
 */
function drawDemoClipA(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1E1B4B');
  g.addColorStop(0.42, '#9D174D');
  g.addColorStop(0.72, '#F59E0B');
  g.addColorStop(1, '#1E293B');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Glowing sunset sun
  const sunX = w * 0.5 + Math.sin(time * 0.35) * w * 0.03;
  const sunY = h * 0.48;
  ctx.save();
  ctx.fillStyle = '#FEF08A';
  ctx.shadowColor = '#F97316';
  ctx.shadowBlur = 70;
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(w, h) * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Parallax mountain silhouettes
  const horY = h * 0.62;
  ctx.fillStyle = '#312E81';
  ctx.beginPath();
  ctx.moveTo(0, horY);
  ctx.lineTo(w * 0.16, horY - h * 0.18);
  ctx.lineTo(w * 0.34, horY - h * 0.06);
  ctx.lineTo(w * 0.54, horY - h * 0.22);
  ctx.lineTo(w * 0.74, horY - h * 0.09);
  ctx.lineTo(w * 0.9, horY - h * 0.19);
  ctx.lineTo(w, horY);
  ctx.closePath();
  ctx.fill();

  // Perspective highway floor
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, horY, w, h - horY);

  // Highway perspective road + animated dashes
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(w * 0.47, horY);
  ctx.lineTo(w * 0.53, horY);
  ctx.lineTo(w * 0.88, h);
  ctx.lineTo(w * 0.12, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = Math.max(4, w * 0.004);
  const speed = (time * 0.85) % 1;
  for (let i = 0; i < 6; i++) {
    const p0 = ((i + speed) / 6);
    const p1 = Math.min(1, p0 + 0.08);
    const y0 = horY + Math.pow(p0, 2.2) * (h - horY);
    const y1 = horY + Math.pow(p1, 2.2) * (h - horY);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y0);
    ctx.lineTo(w * 0.5, y1);
    ctx.stroke();
  }

  // Subtle corner clip indicator
  ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
  ctx.beginPath();
  ctx.roundRect(w * 0.03, h * 0.04, 210, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CLIP A · SUNSET', w * 0.03 + 16, h * 0.04 + 21);
}

/**
 * Built-in cinematic animated Demo Clip B (Ocean Emerald Coast & Modern Skyline)
 * clearly contrasting with Clip A so Transitions (Seamless, Linear Mask, Ghost) pop immediately!
 */
function drawDemoClipB(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#022C22');
  g.addColorStop(0.45, '#0F766E');
  g.addColorStop(0.75, '#0284C7');
  g.addColorStop(1, '#0F172A');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Animated aurora wave ribbons
  ctx.save();
  for (let r = 0; r < 3; r++) {
    ctx.strokeStyle = r === 0 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = Math.min(w, h) * 0.045;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 48) {
      const y = h * (0.26 + r * 0.09) + Math.sin(x * 0.004 + time * 1.4 + r * 1.3) * h * 0.05;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Modern cyan-lit city towers
  const baseY = h * 0.78;
  const towers = 13;
  const tw = w / towers;
  for (let i = 0; i < towers; i++) {
    const th = h * (0.14 + ((i * 37 + 17) % 10) * 0.036);
    const tx = i * tw;
    ctx.fillStyle = i % 2 === 0 ? '#0F172A' : '#1E293B';
    ctx.fillRect(tx + 4, baseY - th, tw - 8, th);

    // Glowing tower windows
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    for (let wy = baseY - th + 16; wy < baseY - 18; wy += 24) {
      for (let wx = tx + 14; wx < tx + tw - 22; wx += 22) {
        if (((wx + wy + i) % 3) !== 0) {
          ctx.fillRect(wx, wy, 10, 12);
        }
      }
    }
  }

  // Reflecting water
  ctx.fillStyle = '#082F49';
  ctx.fillRect(0, baseY, w, h - baseY);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const ry = baseY + 20 + i * 26;
    const rx = ((time * 40 + i * 160) % (w * 0.7)) + w * 0.1;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 140, ry);
    ctx.stroke();
  }

  // Subtle corner clip indicator
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.beginPath();
  ctx.roundRect(w - 245 - w * 0.03, h * 0.04, 245, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#6EE7B7';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CLIP B · OVERLAY', w - 245 - w * 0.03 + 16, h * 0.04 + 21);
}

// Reusable offscreen buffer for pixel-smooth Linear Mask compositing
let maskBufferCanvas: HTMLCanvasElement | null = null;
function getMaskBuffer(w: number, h: number): HTMLCanvasElement {
  if (!maskBufferCanvas) {
    maskBufferCanvas = document.createElement('canvas');
  }
  if (maskBufferCanvas.width !== w || maskBufferCanvas.height !== h) {
    maskBufferCanvas.width = w;
    maskBufferCanvas.height = h;
  }
  return maskBufferCanvas;
}

/**
 * Renders a single frame of any of the 5 VN-style Keyframe FX & Transitions:
 * 1. Smooth Zoom In/Out
 * 2. Fade In/Out (supports Transparent Alpha for Master Video Studio!)
 * 3. Smooth Seamless Crossfade Transition
 * 4. Linear Mask Wipe Transition (with Overlay 1.5s crop + corner-to-corner feathered mask!)
 * 5. Ghost Flicker Transition (pulsing opacity keyframes + subtle double-exposure drift)
 */
export function renderKeyframeFxFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: KeyframeFxConfig,
  time: number,
  opts: KeyframeFxRenderOptions = {}
): EvaluatedKeyframes {
  const t = clamp(time, 0, Math.max(0.1, config.duration));
  const ev = evaluateKeyframesAt(config.keyframes, t, config.easing);

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Backdrop
  if (config.bgMode === 'black') {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'white') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  } else if (config.bgMode === 'custom') {
    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, width, height);
  }

  const drawClipA = (targetCtx: CanvasRenderingContext2D) => {
    if (opts.mainMedia) {
      if (opts.mainMedia instanceof HTMLVideoElement && opts.mainMedia.readyState < 2) {
        drawDemoClipA(targetCtx, width, height, t);
      } else {
        drawCoverMedia(targetCtx, opts.mainMedia, width, height);
      }
    } else {
      drawDemoClipA(targetCtx, width, height, t);
    }
  };

  const drawClipB = (targetCtx: CanvasRenderingContext2D) => {
    const bTime = Math.max(0, t - config.overlayStartTime) + config.overlayTrimStart;
    if (opts.overlayMedia) {
      if (opts.overlayMedia instanceof HTMLVideoElement && opts.overlayMedia.readyState < 2) {
        drawDemoClipB(targetCtx, width, height, bTime);
      } else {
        drawCoverMedia(targetCtx, opts.overlayMedia, width, height);
      }
    } else {
      drawDemoClipB(targetCtx, width, height, bTime);
    }
  };

  // =========================================================================
  // PRESET 1: SMOOTH ZOOM IN / ZOOM OUT
  // =========================================================================
  if (config.presetId === 'smooth-zoom') {
    const fx = width * clamp(config.zoomFocusX, 0.1, 0.9);
    const fy = height * clamp(config.zoomFocusY, 0.1, 0.9);
    ctx.save();
    ctx.globalAlpha = clamp(ev.opacity, 0, 1);
    ctx.translate(fx, fy);
    ctx.scale(ev.zoom, ev.zoom);
    ctx.translate(-fx, -fy);
    drawClipA(ctx);
    ctx.restore();
    ctx.restore();
    return ev;
  }

  // =========================================================================
  // PRESET 2: FADE IN / FADE OUT
  // =========================================================================
  if (config.presetId === 'fade-in-out') {
    ctx.save();
    ctx.globalAlpha = clamp(ev.opacity, 0, 1);
    drawClipA(ctx);
    ctx.restore();
    ctx.restore();
    return ev;
  }

  // =========================================================================
  // PRESET 3: SMOOTH SEAMLESS CROSSFADE TRANSITION
  // =========================================================================
  if (config.presetId === 'seamless-transition') {
    drawClipA(ctx);
    const ovAlpha = t < config.overlayStartTime ? 0 : clamp(ev.opacity, 0, 1);
    if (ovAlpha > 0.004) {
      ctx.save();
      ctx.globalAlpha = ovAlpha;
      const microZoom = 1 + (1 - ovAlpha) * 0.03;
      ctx.translate(width * 0.5, height * 0.5);
      ctx.scale(microZoom, microZoom);
      ctx.translate(-width * 0.5, -height * 0.5);
      drawClipB(ctx);
      ctx.restore();
    }
    ctx.restore();
    return ev;
  }

  // =========================================================================
  // PRESET 4: LINEAR MASK WIPE TRANSITION (Corner-to-corner + Soft Feather)
  // =========================================================================
  if (config.presetId === 'mask-transition') {
    drawClipA(ctx);

    if (t >= config.overlayStartTime) {
      const mPos = clamp(ev.maskPos, 0, 1);
      const buf = getMaskBuffer(width, height);
      const bctx = buf.getContext('2d', { alpha: true });

      if (bctx) {
        bctx.clearRect(0, 0, width, height);
        bctx.save();
        bctx.globalAlpha = clamp(ev.opacity, 0, 1);
        drawClipB(bctx);
        bctx.restore();

        // Compute directional Linear Mask sweep vector (top corner -> bottom corner)
        const rad = ((config.maskAngle + 90) * Math.PI) / 180;
        const dx = Math.cos(rad);
        const dy = Math.sin(rad);
        const diag = Math.hypot(width, height);
        const featherPx = Math.max(6, config.maskFeather * diag * 0.28);

        // Sweep line position along direction vector from -0.55*diag to +0.55*diag
        const sweepDist = (mPos - 0.5) * (diag + featherPx * 2);
        const cx = width * 0.5 + dx * sweepDist;
        const cy = height * 0.5 + dy * sweepDist;

        const g = bctx.createLinearGradient(
          cx - dx * featherPx,
          cy - dy * featherPx,
          cx + dx * featherPx,
          cy + dy * featherPx
        );
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');

        bctx.save();
        bctx.globalCompositeOperation = 'destination-in';
        bctx.fillStyle = g;
        bctx.fillRect(0, 0, width, height);
        bctx.restore();

        ctx.drawImage(buf, 0, 0);

        // Optional dashed Linear Mask line guide during editing (hidden when recording!)
        if (!opts.isRecording && config.showMaskGuide && mPos > 0.01 && mPos < 0.99) {
          const px = -dy;
          const py = dx;
          ctx.save();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = Math.max(3, Math.min(width, height) * 0.003);
          ctx.setLineDash([14, 10]);
          ctx.beginPath();
          ctx.moveTo(cx - px * diag, cy - py * diag);
          ctx.lineTo(cx + px * diag, cy + py * diag);
          ctx.stroke();
          ctx.setLineDash([]);

          // Center drag icon dot
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    ctx.restore();
    return ev;
  }

  // =========================================================================
  // PRESET 5: GHOST FLICKER TRANSITION (Rapid pulsing opacity + double-exposure drift)
  // =========================================================================
  drawClipA(ctx);
  if (t >= config.overlayStartTime) {
    const ovAlpha = clamp(ev.opacity, 0, 1);
    if (ovAlpha > 0.004) {
      const ghostZoom = 1 + (1 - ovAlpha) * config.ghostDrift;
      ctx.save();
      ctx.globalAlpha = ovAlpha;
      ctx.translate(width * 0.5, height * 0.5);
      ctx.scale(ghostZoom, ghostZoom);
      ctx.translate(-width * 0.5, -height * 0.5);
      drawClipB(ctx);
      ctx.restore();

      // Subtle trailing ghost echo during mid-flicker
      if (ovAlpha > 0.12 && ovAlpha < 0.88 && config.ghostDrift > 0.005) {
        ctx.save();
        ctx.globalAlpha = ovAlpha * 0.28;
        const echoScale = 1 + config.ghostDrift * 1.8;
        ctx.translate(width * 0.5, height * 0.5);
        ctx.scale(echoScale, echoScale);
        ctx.translate(-width * 0.5, -height * 0.5);
        drawClipB(ctx);
        ctx.restore();
      }
    }
  }

  ctx.restore();
  return ev;
}

/** Keeps uploaded HTMLVideoElement Clip A and Clip B synchronized with playback/scrubbing */
export function syncKeyframeFxVideos(
  mainMedia: KeyframeMediaSource | undefined,
  overlayMedia: KeyframeMediaSource | undefined,
  config: KeyframeFxConfig,
  localTime: number,
  isPlaying: boolean
) {
  if (mainMedia instanceof HTMLVideoElement) {
    const dur = Math.max(0.1, mainMedia.duration || 10);
    const target = clamp(localTime % dur, 0, Math.max(0.05, dur - 0.04));
    mainMedia.muted = true;
    if (isPlaying) {
      if (Math.abs(mainMedia.currentTime - target) > 0.28) {
        try {
          mainMedia.currentTime = target;
        } catch {
          // ignore
        }
      }
      if (mainMedia.paused) mainMedia.play().catch(() => {});
    } else {
      if (!mainMedia.paused) mainMedia.pause();
      if (Math.abs(mainMedia.currentTime - target) > 0.08) {
        try {
          mainMedia.currentTime = target;
        } catch {
          // ignore
        }
      }
    }
  }

  if (overlayMedia instanceof HTMLVideoElement) {
    const active = localTime >= config.overlayStartTime;
    const dur = Math.max(0.1, overlayMedia.duration || 10);
    const raw = Math.max(0, localTime - config.overlayStartTime) + config.overlayTrimStart;
    const target = clamp(raw % dur, 0, Math.max(0.05, dur - 0.04));
    overlayMedia.muted = true;
    if (active && isPlaying) {
      if (Math.abs(overlayMedia.currentTime - target) > 0.28) {
        try {
          overlayMedia.currentTime = target;
        } catch {
          // ignore
        }
      }
      if (overlayMedia.paused) overlayMedia.play().catch(() => {});
    } else {
      if (!overlayMedia.paused) overlayMedia.pause();
      if (active && Math.abs(overlayMedia.currentTime - target) > 0.08) {
        try {
          overlayMedia.currentTime = target;
        } catch {
          // ignore
        }
      }
    }
  }
}

/** Records a clean 30fps Full-HD / Shorts WebM video of the configured Keyframe FX clip */
export async function recordKeyframeFxVideo(
  config: KeyframeFxConfig,
  opts: {
    mainMedia?: KeyframeMediaSource;
    overlayMedia?: KeyframeMediaSource;
    onProgress?: (pct: number) => void;
  }
): Promise<{ blob: Blob; filename: string }> {
  const { width, height } = getKeyframeFxCanvasSize(config.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Unable to initialize recording canvas.');

  const mimes = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = mimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const stream = canvas.captureStream(30);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 10_000_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Keyframe FX recording error.'));
  });

  recorder.start(200);
  const startWall = performance.now();
  const totalSec = Math.max(1, config.duration);

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      const t = Math.min(totalSec, elapsed);
      syncKeyframeFxVideos(opts.mainMedia, opts.overlayMedia, config, t, true);
      renderKeyframeFxFrame(ctx, width, height, config, t, {
        mainMedia: opts.mainMedia,
        overlayMedia: opts.overlayMedia,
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
  syncKeyframeFxVideos(opts.mainMedia, opts.overlayMedia, config, 0, false);
  const blob = await done;
  opts.onProgress?.(100);
  return {
    blob,
    filename: `keyframe-${config.presetId}-${config.aspect === '9:16' ? 'shorts' : '1080p'}.webm`,
  };
}
