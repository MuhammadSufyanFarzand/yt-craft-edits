import {
  TEXT3D_FONTS,
  Text3DLayer,
} from '../types/text3d';
import { exportSmoothCanvasVideo, seekVideoExact } from './smoothVideoExporter';

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

interface Pt2 {
  x: number;
  y: number;
}

interface Pt3 {
  x: number;
  y: number;
  z: number;
}

/** Projects a local 3D point onto the 2D screen using Roll (Z), Yaw (Y), Pitch (X), and true perspective FOV */
function project3DPoint(
  pt: Pt3,
  cx: number,
  cy: number,
  cosR: number,
  sinR: number,
  cosY: number,
  sinY: number,
  cosP: number,
  sinP: number,
  focal: number
): { x: number; y: number; z: number; scale: number } {
  // 1. Roll around Z
  const x1 = pt.x * cosR - pt.y * sinR;
  const y1 = pt.x * sinR + pt.y * cosR;
  const z1 = pt.z;

  // 2. Yaw around Y
  const x2 = x1 * cosY + z1 * sinY;
  const y2 = y1;
  const z2 = -x1 * sinY + z1 * cosY;

  // 3. Pitch around X (positive pitch tilts top back into +Z horizon, laying flat on road)
  const x3 = x2;
  const y3 = y2 * cosP - z2 * sinP;
  const z3 = y2 * sinP + z2 * cosP;

  const denom = Math.max(90, focal + z3);
  const scale = focal / denom;
  return {
    x: cx + x3 * scale,
    y: cy + y3 * scale,
    z: z3,
    scale,
  };
}

/** Evaluates a point (u along width, v along height) on a curved 3D road ribbon */
function evalCurvedLocalPoint(
  u: number,
  v: number,
  halfW: number,
  bendStrength: number,
  zLift: number
): Pt3 {
  if (Math.abs(bendStrength) < 0.001 || halfW < 1) {
    return { x: u, y: v, z: zLift };
  }

  // Smooth circular-arc / parabolic road curve where letters stay perpendicular to the curve tangent
  const normU = u / Math.max(1, halfW); // -1 .. +1
  // Curve radius mapped smoothly from bendStrength (-1..+1)
  const k = bendStrength * 0.0022;
  const arcOffset = -k * u * u;
  // Tangent slope dy/du = -2 * k * u
  const slope = -2 * k * u;
  const invLen = 1 / Math.hypot(1, slope);
  // Normal pointing "down" along glyph height v
  const nx = -slope * invLen;
  const ny = 1 * invLen;

  // Slight subtle S-twist along extreme bends for natural highway perspective
  const gentleTwist = normU * bendStrength * 0.08 * halfW * 0;

  return {
    x: u + nx * v + gentleTwist,
    y: arcOffset + ny * v,
    z: zLift,
  };
}

/** Draw an offscreen texture strip mapped cleanly to 3 projected 2D corners (topLeft, topRight, bottomLeft) */
function drawAffineStrip(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  sx: number,
  sw: number,
  sh: number,
  pTL: Pt2,
  pTR: Pt2,
  pBL: Pt2
) {
  if (sw <= 0.1 || sh <= 0.1) return;
  const a = (pTR.x - pTL.x) / sw;
  const b = (pTR.y - pTL.y) / sw;
  const c = (pBL.x - pTL.x) / sh;
  const d = (pBL.y - pTL.y) / sh;
  const e = pTL.x;
  const f = pTL.y;

  // Guard against degenerate perspective inversions
  const det = a * d - b * c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-4) return;

  ctx.save();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(src, sx, 0, sw, sh, 0, 0, sw, sh);
  ctx.restore();
}

interface RenderedTextBuffers {
  face: HTMLCanvasElement;
  side: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
  logicalW: number;
  logicalH: number;
  padX: number;
  padY: number;
}

/**
 * Renders supersampled crisp front face, 3D extrusion side mask, and cast shadow buffers.
 * Preserves native shaping for Urdu, Arabic, Hindi, and all Latin display fonts.
 */
function buildTextBuffers(layer: Text3DLayer, s: number): RenderedTextBuffers | null {
  const raw = layer.text.trim();
  if (!raw) return null;

  const fontDef = TEXT3D_FONTS.find((f) => f.id === layer.fontId) ?? TEXT3D_FONTS[0];
  const fontPx = Math.max(18, Math.round(layer.fontSize * s));
  const strokePx = Math.max(0, layer.strokeWidth * 1.4 * s);
  const trackingPx = layer.letterSpacing * 0.65 * s;

  const fontStr = `${fontDef.weight} ${fontPx}px ${fontDef.family}`;

  // Measure string cleanly
  const probe = document.createElement('canvas');
  const pCtx = probe.getContext('2d');
  if (!pCtx) return null;
  pCtx.font = fontStr;

  const isComplexScript = /[\u0600-\u06FF\u0750-\u077F\u0900-\u097F]/.test(raw);
  const chars = Array.from(raw);

  let textW = 0;
  if (isComplexScript || Math.abs(trackingPx) < 0.25) {
    textW = pCtx.measureText(raw).width;
  } else {
    for (let i = 0; i < chars.length; i++) {
      textW += pCtx.measureText(chars[i]).width;
      if (i < chars.length - 1) textW += trackingPx;
    }
  }

  const padX = Math.ceil(fontPx * 0.35 + strokePx * 2);
  const padY = Math.ceil(fontPx * 0.42 + strokePx * 2);
  const logicalW = Math.max(40, Math.ceil(textW + padX * 2));
  const logicalH = Math.max(40, Math.ceil(fontPx * 1.35 + padY * 2));

  // Render buffers at crisp scale (1.5x up to safe canvas cap)
  const dpr = logicalW > 1800 ? 1 : 1.5;
  const bw = Math.min(3400, Math.ceil(logicalW * dpr));
  const bh = Math.min(1200, Math.ceil(logicalH * dpr));
  const scaleX = bw / logicalW;
  const scaleY = bh / logicalH;

  const drawTextRun = (
    c: CanvasRenderingContext2D,
    mode: 'face' | 'side' | 'shadow'
  ) => {
    c.save();
    c.scale(scaleX, scaleY);
    c.font = fontStr;
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineCap = 'round';

    const baselineY = logicalH * 0.52;

    if (mode === 'face') {
      if (layer.useGradient) {
        const g = c.createLinearGradient(0, baselineY - fontPx * 0.52, 0, baselineY + fontPx * 0.52);
        g.addColorStop(0, layer.fillColor);
        g.addColorStop(1, layer.fillColor2);
        c.fillStyle = g;
      } else {
        c.fillStyle = layer.fillColor;
      }
      c.strokeStyle = layer.strokeColor;
      c.lineWidth = strokePx * 2;
    } else if (mode === 'side') {
      c.fillStyle = layer.extrudeColor;
      c.strokeStyle = layer.extrudeColor;
      c.lineWidth = strokePx * 1.8;
    } else {
      c.fillStyle = 'rgba(0, 0, 0, 0.92)';
      c.strokeStyle = 'rgba(0, 0, 0, 0.92)';
      c.lineWidth = strokePx * 1.8;
    }

    const paintPiece = (str: string, xPos: number, align: CanvasTextAlign) => {
      c.textAlign = align;
      if (strokePx > 0.2) {
        c.strokeText(str, xPos, baselineY);
      }
      c.fillText(str, xPos, baselineY);
    };

    if (isComplexScript || Math.abs(trackingPx) < 0.25) {
      paintPiece(raw, logicalW / 2, 'center');
    } else {
      let curX = (logicalW - textW) / 2;
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const cw = c.measureText(ch).width;
        paintPiece(ch, curX + cw / 2, 'center');
        curX += cw + trackingPx;
      }
    }
    c.restore();
  };

  const makeBuf = (mode: 'face' | 'side' | 'shadow') => {
    const c = document.createElement('canvas');
    c.width = bw;
    c.height = bh;
    const ctx = c.getContext('2d');
    if (ctx) drawTextRun(ctx, mode);
    return c;
  };

  return {
    face: makeBuf('face'),
    side: makeBuf('side'),
    shadow: makeBuf('shadow'),
    logicalW,
    logicalH,
    padX,
    padY,
  };
}

/** Projects a single 3D text layer with true perspective, road curvature, 3D extrusion, and cast shadow */
function drawText3DLayer(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  layer: Text3DLayer,
  currentTime: number,
  duration: number,
  isSelected: boolean,
  isRecording: boolean
) {
  if (!layer.visible || !layer.text.trim()) return;
  if (currentTime < layer.startTime || currentTime > layer.endTime) return;

  const minDim = Math.min(canvasW, canvasH);
  const s = minDim / 1080;

  const animP =
    layer.anim === 'none' || layer.animDuration <= 0.02
      ? 1
      : Math.min(1, (currentTime - layer.startTime) / layer.animDuration);

  let exitAlpha = 1;
  if (layer.endTime < duration - 0.05 && layer.endTime - currentTime < 0.25) {
    exitAlpha = Math.max(0, (layer.endTime - currentTime) / 0.25);
  }

  let revealRatio = 1;
  let animScale = 1;
  let animZOffset = 0;
  let animAlpha = layer.opacity * exitAlpha;

  if (layer.anim === 'road-reveal') {
    revealRatio = Math.max(0.02, easeOutCubic(animP));
    animAlpha *= Math.min(1, animP * 2.5);
  } else if (layer.anim === 'rise') {
    const ep = easeOutCubic(animP);
    animZOffset = -(1 - ep) * 140 * s;
    animAlpha *= ep;
  } else if (layer.anim === 'pop') {
    animScale = Math.max(0.05, easeOutBack(animP));
    animAlpha *= Math.min(1, animP * 2.5);
  } else if (layer.anim === 'fade') {
    animAlpha *= easeOutCubic(animP);
  }

  const buffers = buildTextBuffers(layer, s);
  if (!buffers) return;

  const clipProgress =
    layer.endTime > layer.startTime
      ? Math.max(0, Math.min(1, (currentTime - layer.startTime) / (layer.endTime - layer.startTime)))
      : 0;

  const cx = (layer.x + layer.driftX * clipProgress) * canvasW;
  const cy = (layer.y + layer.driftY * clipProgress) * canvasH;

  const radP = (layer.pitch * Math.PI) / 180;
  const radY = (layer.yaw * Math.PI) / 180;
  const radR = (layer.roll * Math.PI) / 180;

  const cosP = Math.cos(radP);
  const sinP = Math.sin(radP);
  const cosY = Math.cos(radY);
  const sinY = Math.sin(radY);
  const cosR = Math.cos(radR);
  const sinR = Math.sin(radR);

  // Stronger perspective = shorter camera focal length for dramatic road vanishing depth
  const perspNorm = Math.max(0.1, Math.min(1, layer.perspective / 100));
  const focal = minDim * (2.65 - 1.92 * perspNorm);

  const halfW = (buffers.logicalW * 0.5) * animScale;
  const halfH = (buffers.logicalH * 0.5) * animScale;
  const bendNorm = layer.curveBend / 100;

  const stripCount = Math.abs(layer.curveBend) > 2 ? 44 : 24;
  const visibleStrips = Math.max(1, Math.ceil(stripCount * revealRatio));
  const srcW = buffers.face.width;
  const srcH = buffers.face.height;

  const drawProjectedSurface = (
    srcCanvas: HTMLCanvasElement,
    zPlane: number,
    xyOffset: Pt2 = { x: 0, y: 0 }
  ) => {
    for (let i = 0; i < visibleStrips; i++) {
      const t0 = i / stripCount;
      const t1 = (i + 1) / stripCount;

      const u0 = -halfW + t0 * (halfW * 2);
      const u1 = -halfW + t1 * (halfW * 2);

      // Evaluate local 3D curved strip corners
      const lTL = evalCurvedLocalPoint(u0, -halfH, halfW, bendNorm, zPlane + animZOffset);
      const lTR = evalCurvedLocalPoint(u1, -halfH, halfW, bendNorm, zPlane + animZOffset);
      const lBL = evalCurvedLocalPoint(u0, halfH, halfW, bendNorm, zPlane + animZOffset);

      const pTL = project3DPoint(lTL, cx + xyOffset.x, cy + xyOffset.y, cosR, sinR, cosY, sinY, cosP, sinP, focal);
      const pTR = project3DPoint(lTR, cx + xyOffset.x, cy + xyOffset.y, cosR, sinR, cosY, sinY, cosP, sinP, focal);
      const pBL = project3DPoint(lBL, cx + xyOffset.x, cy + xyOffset.y, cosR, sinR, cosY, sinY, cosP, sinP, focal);

      const sx = t0 * srcW;
      // Add tiny sub-pixel overlap (0.9px) so strips stitch invisibly with zero vertical cracks
      const sw = Math.min(srcW - sx, (t1 - t0) * srcW + 1.1);
      drawAffineStrip(ctx, srcCanvas, sx, sw, srcH, pTL, pTR, pBL);
    }
  };

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const depthPx = layer.extrudeDepth * 2.2 * s;

  // 1. Soft 3D Ground Cast Shadow (projected slightly behind/below the extruded base)
  if (layer.shadowIntensity > 0.02) {
    ctx.save();
    ctx.globalAlpha = animAlpha * layer.shadowIntensity * 0.52;
    ctx.filter = `blur(${Math.max(2, 10 * s)}px)`;
    drawProjectedSurface(buffers.shadow, -depthPx - 10 * s, {
      x: 6 * s,
      y: (14 + layer.extrudeDepth * 0.45) * s,
    });
    ctx.filter = 'none';
    ctx.restore();
  }

  // 2. True Multi-Slice 3D Extrusion Body (drawn back-to-front along Z axis)
  if (depthPx > 0.8) {
    const slices = Math.min(28, Math.max(5, Math.round(layer.extrudeDepth * 0.85)));
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (let k = 0; k < slices; k++) {
      const frac = k / slices; // 0 = deepest back, 1 = nearest to front face
      const zSlice = -depthPx * (1 - frac);
      ctx.globalAlpha = animAlpha * (0.72 + 0.25 * frac);
      drawProjectedSurface(buffers.side, zSlice);
    }
    ctx.restore();
  }

  // 3. Crisp Front Face (with optional neon glow & blend mode)
  ctx.save();
  ctx.globalAlpha = animAlpha;
  ctx.globalCompositeOperation = layer.blendMode;
  if (layer.glowBlur > 0.5) {
    ctx.shadowColor = layer.glowColor;
    ctx.shadowBlur = layer.glowBlur * 1.4 * s;
  }
  drawProjectedSurface(buffers.face, 0);
  ctx.restore();

  // 4. Interactive Editor Guides (Anchor dot + Curve Bend Handle — NEVER shown in export!)
  if (!isRecording && isSelected) {
    const cCenter = project3DPoint(
      evalCurvedLocalPoint(0, 0, halfW, bendNorm, 0),
      cx,
      cy,
      cosR,
      sinR,
      cosY,
      sinY,
      cosP,
      sinP,
      focal
    );
    const cLeft = project3DPoint(
      evalCurvedLocalPoint(-halfW * 0.9, 0, halfW, bendNorm, 0),
      cx,
      cy,
      cosR,
      sinR,
      cosY,
      sinY,
      cosP,
      sinP,
      focal
    );
    const cRight = project3DPoint(
      evalCurvedLocalPoint(halfW * 0.9, 0, halfW, bendNorm, 0),
      cx,
      cy,
      cosR,
      sinR,
      cosY,
      sinY,
      cosP,
      sinP,
      focal
    );

    ctx.save();
    // Draw projected road spine line
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.78)';
    ctx.lineWidth = Math.max(1.5, 2.5 * s);
    ctx.setLineDash([8 * s, 6 * s]);
    ctx.beginPath();
    ctx.moveTo(cLeft.x, cLeft.y);
    ctx.quadraticCurveTo(cCenter.x, cCenter.y, cRight.x, cRight.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center drag handle dot
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.beginPath();
    ctx.arc(cCenter.x, cCenter.y, Math.max(7, 10 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export type MediaSourceElement = HTMLImageElement | HTMLVideoElement;

export function getMediaDimensions(source: MediaSourceElement): { width: number; height: number } {
  if (source instanceof HTMLVideoElement) {
    const vw = source.videoWidth || 1920;
    const vh = source.videoHeight || 1080;
    const scale = Math.min(1, 1920 / Math.max(vw, vh));
    return {
      width: Math.max(2, Math.round((vw * scale) / 2) * 2),
      height: Math.max(2, Math.round((vh * scale) / 2) * 2),
    };
  }
  const iw = source.naturalWidth || source.width || 1920;
  const ih = source.naturalHeight || source.height || 1080;
  const scale = Math.min(1, 1920 / Math.max(iw, ih));
  return {
    width: Math.max(2, Math.round((iw * scale) / 2) * 2),
    height: Math.max(2, Math.round((ih * scale) / 2) * 2),
  };
}

export function renderText3DScene(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  media: MediaSourceElement | null,
  layers: Text3DLayer[],
  currentTime: number,
  duration: number,
  options?: {
    selectedId?: string | null;
    isRecording?: boolean;
  }
) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.clearRect(0, 0, canvasW, canvasH);
  if (media) {
    ctx.drawImage(media, 0, 0, canvasW, canvasH);
  }

  for (const layer of layers) {
    drawText3DLayer(
      ctx,
      canvasW,
      canvasH,
      layer,
      currentTime,
      duration,
      !options?.isRecording && options?.selectedId === layer.id,
      Boolean(options?.isRecording)
    );
  }
}

/** Exports full-resolution PNG of the image + 3D text layers */
export async function exportText3DImagePng(
  img: HTMLImageElement,
  layers: Text3DLayer[],
  currentTime: number,
  duration: number
): Promise<{ blob: Blob; filename: string }> {
  const iw = img.naturalWidth || img.width || 1920;
  const ih = img.naturalHeight || img.height || 1080;
  const maxDim = 2560;
  const scale = Math.min(1, maxDim / Math.max(iw, ih));
  const w = Math.max(2, Math.round(iw * scale));
  const h = Math.max(2, Math.round(ih * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  renderText3DScene(ctx, w, h, img, layers, currentTime, duration, { isRecording: true });

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
  });
  const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');
  return { blob, filename: `text-3d-image-${stamp}.png` };
}

function pickCrispVideoMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') return { mimeType: 'video/webm', ext: 'webm' };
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

export interface Text3DVideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

/**
 * Records either a real uploaded Video with 3D perspective text burned in (preserving audio if present)
 * OR a silky-smooth deterministic Full-HD B-roll video from a still Image!
 */
export async function recordText3DVideo(
  media: MediaSourceElement,
  layers: Text3DLayer[],
  duration: number,
  onProgress: (pct: number, sec: number) => void
): Promise<Text3DVideoExportResult> {
  const { width, height } = getMediaDimensions(media);
  const safeDuration = Math.max(1, duration);
  const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');

  // Check whether an uploaded video actually carries an audio track we need to preserve
  let audioTracks: MediaStreamTrack[] = [];
  if (media instanceof HTMLVideoElement) {
    const vidAny = media as HTMLVideoElement & {
      captureStream?: () => MediaStream;
      mozCaptureStream?: () => MediaStream;
    };
    try {
      const vidStream = vidAny.captureStream?.() ?? vidAny.mozCaptureStream?.();
      if (vidStream) {
        audioTracks = vidStream.getAudioTracks();
      }
    } catch {
      // Ignore cross-origin or browser-restricted audio capture
    }
  }

  // Deterministic WebCodecs path for images and silent videos (zero dropped frames, butter smooth)
  if (audioTracks.length === 0) {
    const isVideo = media instanceof HTMLVideoElement;
    if (isVideo) {
      media.muted = true;
      if (!media.paused) media.pause();
    }
    try {
      const result = await exportSmoothCanvasVideo({
        width,
        height,
        duration: safeDuration,
        fps: safeDuration <= 25 ? 60 : 30,
        transparent: false,
        filenameBase: `text-3d-video-1080p-${stamp}`,
        renderFrame: async (ctx, tSec) => {
          if (isVideo) {
            await seekVideoExact(media, tSec);
          }
          renderText3DScene(ctx, width, height, media, layers, tSec, safeDuration, {
            isRecording: true,
          });
        },
        onProgress: (pct) => {
          onProgress(pct, Number(((pct / 100) * safeDuration).toFixed(2)));
        },
      });
      onProgress(100, safeDuration);
      return {
        blob: result.blob,
        filename: result.filename,
        mimeType: result.mimeType,
      };
    } finally {
      if (isVideo && !media.paused) media.pause();
    }
  }

  // Audio-preserving video path: vsync-locked captureStream(0) + requestFrame() with no 250ms timeslice stutter
  return new Promise((resolve, reject) => {
    const recCanvas = document.createElement('canvas');
    recCanvas.width = width;
    recCanvas.height = height;
    recCanvas.style.position = 'fixed';
    recCanvas.style.left = '-99999px';
    recCanvas.style.top = '0';
    recCanvas.style.pointerEvents = 'none';
    document.body.appendChild(recCanvas);

    const cleanup = () => {
      if (recCanvas.parentNode) recCanvas.parentNode.removeChild(recCanvas);
    };

    const ctx = recCanvas.getContext('2d', { alpha: false });
    if (!ctx || typeof recCanvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      cleanup();
      reject(new Error('Video recording is not supported in this browser.'));
      return;
    }

    const canvasStream = recCanvas.captureStream(0);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks(), ...audioTracks];
    const combinedStream = new MediaStream(tracks);
    const videoTrack = canvasStream.getVideoTracks()[0] as MediaStreamTrack & {
      requestFrame?: () => void;
    };

    const { mimeType, ext } = pickCrispVideoMime();

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(combinedStream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 18_000_000,
      });
    } catch (err) {
      canvasStream.getTracks().forEach((t) => t.stop());
      cleanup();
      reject(err instanceof Error ? err : new Error('Failed to initialize video recorder'));
      return;
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      canvasStream.getTracks().forEach((t) => t.stop());
      cleanup();
      reject(new Error('Video recording failed'));
    };
    recorder.onstop = () => {
      canvasStream.getTracks().forEach((t) => t.stop());
      cleanup();
      const finalType = mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: finalType });
      resolve({
        blob,
        filename: `text-3d-video-1080p-${stamp}.${ext}`,
        mimeType: finalType,
      });
    };

    const startRecordingLoop = () => {
      renderText3DScene(ctx, width, height, media, layers, 0, safeDuration, { isRecording: true });

      if (safeDuration > 60) {
        recorder.start(4000);
      } else {
        recorder.start();
      }
      videoTrack?.requestFrame?.();

      if (media instanceof HTMLVideoElement) {
        media.play().catch(() => {
          // fallback muted autoplay
        });
      }
      const startPerf = performance.now();
      const durationMs = safeDuration * 1000;

      const step = (now: number) => {
        const elapsedSec =
          media instanceof HTMLVideoElement
            ? Math.min(safeDuration, media.currentTime)
            : Math.min(safeDuration, (now - startPerf) / 1000);

        renderText3DScene(ctx, width, height, media, layers, elapsedSec, safeDuration, {
          isRecording: true,
        });
        videoTrack?.requestFrame?.();

        const pct = Math.min(100, Math.round((elapsedSec / safeDuration) * 100));
        onProgress(pct, elapsedSec);

        const finished =
          media instanceof HTMLVideoElement
            ? media.ended || media.currentTime >= safeDuration - 0.04
            : now - startPerf >= durationMs;

        if (!finished) {
          requestAnimationFrame(step);
        } else {
          if (media instanceof HTMLVideoElement) media.pause();
          setTimeout(() => {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 80);
        }
      };

      requestAnimationFrame(step);
    };

    if (media instanceof HTMLVideoElement) {
      media.pause();
      const onSeeked = () => {
        media.removeEventListener('seeked', onSeeked);
        startRecordingLoop();
      };
      if (Math.abs(media.currentTime) < 0.03) {
        startRecordingLoop();
      } else {
        media.addEventListener('seeked', onSeeked);
        media.currentTime = 0;
      }
    } else {
      startRecordingLoop();
    }
  });
}
