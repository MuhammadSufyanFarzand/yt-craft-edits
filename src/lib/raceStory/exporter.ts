import {
  RaceEntityConfig,
  RaceStoryProjectFile,
  RaceStoryRow,
  RaceStorySettings,
  RaceTemplateId,
} from '../../types/raceStory';
import { exportSmoothCanvasVideo } from '../smoothVideoExporter';
import { RaceStoryAudioEngine } from './audio';
import { CompiledRaceTimeline, createRuntimeState, renderRaceStoryFrame } from './engine';

export interface VideoExportHandle {
  cancel: () => void;
}

/**
 * Records the complete RaceStory video from t = 0 through the final End Card
 * at full 1920x1080 (16:9) or 1080x1920 (9:16), 30 or 60 fps, with zero stutter.
 */
export function startRaceStoryVideoExport(params: {
  templateId: RaceTemplateId;
  timeline: CompiledRaceTimeline;
  entityConfigs: Record<string, RaceEntityConfig>;
  settings: RaceStorySettings;
  logoImages: Record<string, HTMLImageElement>;
  audioEngine: RaceStoryAudioEngine;
  onProgress: (pct: number, elapsedSec: number) => void;
  onComplete: (blob: Blob, extension: string) => void;
  onError: (message: string) => void;
}): VideoExportHandle {
  const {
    templateId,
    timeline,
    entityConfigs,
    settings,
    logoImages,
    audioEngine,
    onProgress,
    onComplete,
    onError,
  } = params;

  let cancelled = false;
  let rafId = 0;
  let recorder: MediaRecorder | null = null;

  const width = settings.aspectRatio === '9:16' ? 1080 : 1920;
  const height = settings.aspectRatio === '9:16' ? 1920 : 1080;
  const fps = settings.exportFps || 60;
  const totalSec = Math.max(1, timeline.totalDuration);

  // Silent RaceStory exports use deterministic WebCodecs MP4/WebM (0 dropped frames)
  if (!settings.soundEnabled) {
    const runtime = createRuntimeState();
    void (async () => {
      try {
        const result = await exportSmoothCanvasVideo({
          width,
          height,
          duration: totalSec,
          fps: Math.min(60, fps),
          transparent: false,
          filenameBase: 'racestory-export',
          renderFrame: (ctx, tSec) => {
            if (cancelled) throw new Error('CANCELLED');
            renderRaceStoryFrame(
              ctx,
              width,
              height,
              templateId,
              timeline,
              entityConfigs,
              settings,
              logoImages,
              runtime,
              tSec,
              undefined
            );
            onProgress(Math.min(99, Math.round((tSec / totalSec) * 100)), tSec);
          },
          onProgress: (pct) => {
            if (!cancelled) onProgress(pct, (pct / 100) * totalSec);
          },
        });
        if (!cancelled) {
          onProgress(100, totalSec);
          onComplete(result.blob, result.ext);
        }
      } catch (err) {
        if (!cancelled && (err as Error)?.message !== 'CANCELLED') {
          onError(err instanceof Error ? err.message : 'Video export failed.');
        }
      }
    })();

    return {
      cancel: () => {
        cancelled = true;
      },
    };
  }

  // Sound-enabled RaceStory exports use vsync-locked captureStream(0) + requestFrame() without 250ms timeslice stalls
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    onError('Unable to initialize export canvas context.');
    return { cancel: () => {} };
  }

  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const chosen =
    candidates.find((c) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) ||
    candidates[candidates.length - 1];

  const videoStream = canvas.captureStream(0);
  const videoTrack = videoStream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  audioEngine.setConfig(true, settings.soundVolume);
  const audioStream = audioEngine.getMediaStream();
  if (audioStream) {
    audioStream.getAudioTracks().forEach((t) => combinedTracks.push(t));
  }
  audioEngine.startMusic();

  const combinedStream = new MediaStream(combinedTracks);
  const chunks: BlobPart[] = [];

  try {
    recorder = new MediaRecorder(combinedStream, {
      mimeType: MediaRecorder.isTypeSupported(chosen.mime) ? chosen.mime : undefined,
      videoBitsPerSecond: width === 1920 ? 14_000_000 : 12_000_000,
    });
  } catch (err) {
    audioEngine.stopMusic();
    onError(err instanceof Error ? err.message : 'MediaRecorder failed to start.');
    return { cancel: () => {} };
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  recorder.onstop = () => {
    audioEngine.stopMusic();
    videoStream.getTracks().forEach((t) => t.stop());
    if (cancelled) return;
    const blob = new Blob(chunks, { type: chosen.mime });
    onComplete(blob, chosen.ext);
  };

  recorder.onerror = () => {
    audioEngine.stopMusic();
    if (!cancelled) onError('Video recording encountered an encoder error.');
  };

  const runtime = createRuntimeState();
  // Pre-draw frame 0 so the first keyframe is crisp
  renderRaceStoryFrame(
    ctx,
    width,
    height,
    templateId,
    timeline,
    entityConfigs,
    settings,
    logoImages,
    runtime,
    0,
    undefined
  );

  // Avoid 250ms timeslice flushes that cause rhythmic stutter
  if (totalSec > 60) {
    recorder.start(4000);
  } else {
    recorder.start();
  }
  videoTrack?.requestFrame?.();

  const startWall = performance.now();

  const step = (now: number) => {
    if (cancelled) return;
    const elapsed = (now - startWall) / 1000;
    const t = Math.min(totalSec, elapsed);

    renderRaceStoryFrame(
      ctx,
      width,
      height,
      templateId,
      timeline,
      entityConfigs,
      settings,
      logoImages,
      runtime,
      t,
      {
        onOvertake: () => {
          audioEngine.playWhoosh();
          audioEngine.playDing(1.1);
        },
        onEventStart: () => audioEngine.playEventSting(),
        onEliminated: () => audioEngine.playCrash(),
        onCheer: () => audioEngine.playCheer(),
        onDuckMusic: (d) => audioEngine.setMusicDucked(d),
      }
    );
    videoTrack?.requestFrame?.();

    const pct = Math.min(100, Math.round((t / Math.max(0.01, totalSec)) * 100));
    onProgress(pct, t);

    if (elapsed < totalSec + 0.05) {
      rafId = requestAnimationFrame(step);
    } else if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  };

  rafId = requestAnimationFrame(step);

  return {
    cancel: () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      audioEngine.stopMusic();
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
    },
  };
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadProjectJson(project: RaceStoryProjectFile): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const slug = project.settings.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  triggerFileDownload(blob, `${slug || 'racestory-project'}.racestory.json`);
}

export function parseProjectJson(text: string): RaceStoryProjectFile | null {
  try {
    const parsed = JSON.parse(text) as Partial<RaceStoryProjectFile>;
    if (
      parsed &&
      Array.isArray(parsed.rows) &&
      parsed.settings &&
      parsed.templateId &&
      parsed.entities
    ) {
      return parsed as RaceStoryProjectFile;
    }
    return null;
  } catch {
    return null;
  }
}

export function exportCanvasFramePng(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (blob) triggerFileDownload(blob, filename);
  }, 'image/png');
}

export function sanitizeRows(rows: RaceStoryRow[]): RaceStoryRow[] {
  return rows.map((r) => ({ ...r }));
}
