import { ArrayBufferTarget as Mp4BufferTarget, Muxer as Mp4Muxer } from 'mp4-muxer';
import { ArrayBufferTarget as WebmBufferTarget, Muxer as WebmMuxer } from 'webm-muxer';

export interface SmoothVideoExportOptions {
  width: number;
  height: number;
  duration: number;
  /** Default 60 for clips <= 25s, 30 for longer timelines */
  fps?: number;
  /** Set true when the output requires true alpha transparency (uses VP9 WebM) */
  transparent?: boolean;
  /** Base filename without extension (extension .mp4 or .webm is appended automatically) */
  filenameBase: string;
  /** Optional video bitrate in bps (defaults to 14–18 Mbps for 1080p) */
  bitrate?: number;
  renderFrame: (
    ctx: CanvasRenderingContext2D,
    timeSec: number,
    frameIndex: number,
    totalFrames: number
  ) => void | Promise<void>;
  onProgress?: (pct: number) => void;
}

export interface SmoothVideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  ext: 'mp4' | 'webm';
  fps: number;
  encoderMode: 'webcodecs-mp4' | 'webcodecs-webm' | 'mediarecorder-webm';
}

interface CaptureStreamTrack extends MediaStreamTrack {
  requestFrame?: () => void;
}

/**
 * Waits for an HTMLVideoElement to finish seeking to the exact target timestamp
 * so frame-by-frame deterministic exports never draw stale/duplicate video frames.
 */
export async function seekVideoExact(
  video: HTMLVideoElement | null | undefined,
  targetTimeSec: number,
  timeoutMs = 160
): Promise<void> {
  if (!video || video.readyState < 1) return;
  const dur = Number.isFinite(video.duration) && video.duration > 0.05 ? video.duration : 10;
  const clamped = Math.max(0, Math.min(dur - 0.02, targetTimeSec % dur));
  if (!video.paused) video.pause();
  if (Math.abs(video.currentTime - clamped) < 0.012 && video.readyState >= 2) {
    return;
  }

  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      video.removeEventListener('seeked', finish);
      clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    video.addEventListener('seeked', finish, { once: true });
    try {
      video.currentTime = clamped;
    } catch {
      finish();
    }
  });
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function tryWebCodecsExport(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  opts: SmoothVideoExportOptions,
  fps: number,
  width: number,
  height: number
): Promise<SmoothVideoExportResult | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }

  const bitrate = opts.bitrate ?? (fps >= 50 ? 16_000_000 : 12_000_000);

  // Probe codecs: prefer H.264 MP4 (universally smooth 60fps everywhere), then VP9/VP8 WebM
  const candidates: Array<{
    container: 'mp4' | 'webm';
    webCodecsCodec: string;
    muxerCodec: string;
    mimeType: string;
  }> = [
    { container: 'mp4', webCodecsCodec: 'avc1.640033', muxerCodec: 'avc', mimeType: 'video/mp4' },
    { container: 'mp4', webCodecsCodec: 'avc1.64002a', muxerCodec: 'avc', mimeType: 'video/mp4' },
    { container: 'mp4', webCodecsCodec: 'avc1.4d002a', muxerCodec: 'avc', mimeType: 'video/mp4' },
    { container: 'mp4', webCodecsCodec: 'avc1.42002a', muxerCodec: 'avc', mimeType: 'video/mp4' },
    { container: 'webm', webCodecsCodec: 'vp09.00.41.08', muxerCodec: 'V_VP9', mimeType: 'video/webm' },
    { container: 'webm', webCodecsCodec: 'vp09.00.10.08', muxerCodec: 'V_VP9', mimeType: 'video/webm' },
    { container: 'webm', webCodecsCodec: 'vp8', muxerCodec: 'V_VP8', mimeType: 'video/webm' },
  ];

  let selected: (typeof candidates)[number] | null = null;
  let encoderConfig: VideoEncoderConfig | null = null;

  for (const cand of candidates) {
    const baseCfg: VideoEncoderConfig = {
      codec: cand.webCodecsCodec,
      width,
      height,
      bitrate,
      framerate: fps,
      latencyMode: 'quality',
      ...(cand.container === 'mp4' ? { avc: { format: 'avc' as const } } : {}),
    };
    try {
      const support = await VideoEncoder.isConfigSupported(baseCfg);
      if (support.supported) {
        selected = cand;
        encoderConfig = support.config ?? baseCfg;
        break;
      }
    } catch {
      // Try next candidate
    }
  }

  if (!selected || !encoderConfig) return null;

  const duration = Math.max(0.5, opts.duration);
  const totalFrames = Math.max(2, Math.round(duration * fps));
  const frameDurationUs = Math.round(1_000_000 / fps);
  const keyFrameInterval = Math.max(15, fps * 2);

  let encodeError: Error | null = null;

  if (selected.container === 'mp4') {
    const target = new Mp4BufferTarget();
    const muxer = new Mp4Muxer({
      target,
      video: {
        codec: 'avc',
        width,
        height,
      },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        muxer.addVideoChunk(chunk, meta);
      },
      error: (err) => {
        encodeError = err instanceof Error ? err : new Error(String(err));
      },
    });

    encoder.configure(encoderConfig);

    for (let i = 0; i < totalFrames; i++) {
      if (encodeError) {
        try {
          encoder.close();
        } catch {
          // ignore
        }
        return null;
      }

      const t = totalFrames > 1 ? (i / (totalFrames - 1)) * duration : 0;
      await opts.renderFrame(ctx, t, i, totalFrames);

      // Clean backpressure so encoder queue never overflows or drops frames
      while (encoder.encodeQueueSize > 8 && !encodeError) {
        await new Promise((r) => setTimeout(r, 6));
      }

      const timestampUs = Math.round((i * 1_000_000) / fps);
      const frame = new VideoFrame(canvas, {
        timestamp: timestampUs,
        duration: frameDurationUs,
      });

      encoder.encode(frame, { keyFrame: i % keyFrameInterval === 0 });
      frame.close();

      opts.onProgress?.(Math.min(98, Math.round(((i + 1) / totalFrames) * 98)));
      if (i % 4 === 0) await yieldToBrowser();
    }

    await encoder.flush();
    encoder.close();
    if (encodeError) return null;

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    opts.onProgress?.(100);
    return {
      blob,
      filename: `${opts.filenameBase}.mp4`,
      mimeType: 'video/mp4',
      ext: 'mp4',
      fps,
      encoderMode: 'webcodecs-mp4',
    };
  }

  // WebM deterministic muxing via webm-muxer (VP9 / VP8)
  const target = new WebmBufferTarget();
  const muxer = new WebmMuxer({
    target,
    video: {
      codec: selected.muxerCodec as 'V_VP9' | 'V_VP8',
      width,
      height,
      frameRate: fps,
    },
    firstTimestampBehavior: 'offset',
  });

  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure(encoderConfig);

  for (let i = 0; i < totalFrames; i++) {
    if (encodeError) {
      try {
        encoder.close();
      } catch {
        // ignore
      }
      return null;
    }

    const t = totalFrames > 1 ? (i / (totalFrames - 1)) * duration : 0;
    await opts.renderFrame(ctx, t, i, totalFrames);

    while (encoder.encodeQueueSize > 8 && !encodeError) {
      await new Promise((r) => setTimeout(r, 6));
    }

    const timestampUs = Math.round((i * 1_000_000) / fps);
    const frame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: frameDurationUs,
    });

    encoder.encode(frame, { keyFrame: i % keyFrameInterval === 0 });
    frame.close();

    opts.onProgress?.(Math.min(98, Math.round(((i + 1) / totalFrames) * 98)));
    if (i % 4 === 0) await yieldToBrowser();
  }

  await encoder.flush();
  encoder.close();
  if (encodeError) return null;

  muxer.finalize();
  const blob = new Blob([target.buffer], { type: 'video/webm' });
  opts.onProgress?.(100);
  return {
    blob,
    filename: `${opts.filenameBase}.webm`,
    mimeType: 'video/webm',
    ext: 'webm',
    fps,
    encoderMode: 'webcodecs-webm',
  };
}

/**
 * Smooth vsync-locked MediaRecorder fallback (used when true Alpha transparency is requested
 * or in browsers without WebCodecs). Uses captureStream(0) + requestFrame() and omits short
 * timeslices to eliminate rhythmic chunk-flush stutters.
 */
async function fallbackMediaRecorderExport(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  opts: SmoothVideoExportOptions,
  fps: number
): Promise<SmoothVideoExportResult> {
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const mimes = opts.transparent
    ? ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=h264', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = mimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  // Manual frame-push stream (0 fps) avoids asynchronous duplicate/half-drawn frame captures
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as CaptureStreamTrack | undefined;

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: opts.bitrate ?? 14_000_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('MediaRecorder encoding failed.'));
  });

  const duration = Math.max(0.5, opts.duration);
  const totalFrames = Math.max(2, Math.round(duration * fps));

  // Paint frame 0 before starting recorder so there is never an initial blank/frozen frame
  await opts.renderFrame(ctx, 0, 0, totalFrames);
  // Start WITHOUT short 200ms timeslice so the encoder never causes periodic micro-pauses!
  recorder.start();
  track?.requestFrame?.();

  await new Promise<void>((resolve) => {
    const startPerf = performance.now();
    let frameIndex = 1;

    const step = async (now: number) => {
      const elapsedSec = (now - startPerf) / 1000;
      const t = Math.min(duration, elapsedSec);

      await opts.renderFrame(ctx, t, frameIndex++, totalFrames);
      track?.requestFrame?.();
      opts.onProgress?.(Math.min(99, Math.round((t / duration) * 99)));

      if (elapsedSec >= duration) {
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  });

  // Allow final frame to flush cleanly
  await new Promise((r) => setTimeout(r, 80));
  if (recorder.state !== 'inactive') {
    recorder.stop();
  }
  const blob = await done;
  stream.getTracks().forEach((tr) => tr.stop());
  opts.onProgress?.(100);

  return {
    blob,
    filename: `${opts.filenameBase}.webm`,
    mimeType,
    ext: 'webm',
    fps,
    encoderMode: 'mediarecorder-webm',
  };
}

/**
 * Universal zero-stutter video exporter for all studio tools.
 * - Opaque exports: Uses deterministic WebCodecs (60fps exact-PTS MP4/WebM) -> ZERO stutter, ZERO dropped frames!
 * - Transparent alpha exports: Uses vsync-locked captureStream(0) + requestFrame() VP9 WebM without timeslice stalls.
 */
export async function exportSmoothCanvasVideo(
  opts: SmoothVideoExportOptions
): Promise<SmoothVideoExportResult> {
  // Ensure even dimensions required by H.264 / VP9 encoders
  const width = Math.max(2, Math.round(opts.width) & ~1);
  const height = Math.max(2, Math.round(opts.height) & ~1);
  const fps = opts.fps ?? (opts.duration <= 25 ? 60 : 30);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: Boolean(opts.transparent) });
  if (!ctx) throw new Error('Unable to initialize export canvas.');

  // Wait for loaded webfonts so frame 0 never flickers with fallback font
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  // Deterministic WebCodecs path for all non-transparent exports (butter-smooth exact timestamps!)
  if (!opts.transparent) {
    try {
      const result = await tryWebCodecsExport(canvas, ctx, opts, fps, width, height);
      if (result) return result;
    } catch {
      // Gracefully fall back to vsync MediaRecorder
    }
  }

  return fallbackMediaRecorderExport(canvas, ctx, opts, Math.min(fps, 60));
}
