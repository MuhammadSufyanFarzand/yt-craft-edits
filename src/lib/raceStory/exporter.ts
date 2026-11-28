import {
  RaceEntityConfig,
  RaceStoryProjectFile,
  RaceStoryRow,
  RaceStorySettings,
  RaceTemplateId,
} from '../../types/raceStory';
import { RaceStoryAudioEngine } from './audio';
import { CompiledRaceTimeline, createRuntimeState, renderRaceStoryFrame } from './engine';

export interface VideoExportHandle {
  cancel: () => void;
}

/**
 * Records the complete RaceStory video from t = 0 through the final End Card
 * at full 1920x1080 (16:9) or 1080x1920 (9:16), 30 or 60 fps, including Web Audio SFX + music!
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
  const fps = settings.exportFps;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    onError('Unable to initialize export canvas context.');
    return { cancel: () => {} };
  }

  // Pick highest quality supported codec (prefer MP4 if browser supports native MP4 MediaRecorder, else VP9 WebM)
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const chosen =
    candidates.find((c) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) ||
    candidates[candidates.length - 1];

  const videoStream = canvas.captureStream(fps);
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  if (settings.soundEnabled) {
    audioEngine.setConfig(true, settings.soundVolume);
    const audioStream = audioEngine.getMediaStream();
    if (audioStream) {
      audioStream.getAudioTracks().forEach((t) => combinedTracks.push(t));
    }
    audioEngine.startMusic();
  }

  const combinedStream = new MediaStream(combinedTracks);
  const chunks: BlobPart[] = [];

  try {
    recorder = new MediaRecorder(combinedStream, {
      mimeType: MediaRecorder.isTypeSupported(chosen.mime) ? chosen.mime : undefined,
      videoBitsPerSecond: width === 1920 ? 10_000_000 : 8_000_000,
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
  const totalSec = timeline.totalDuration;
  const startWall = performance.now();

  recorder.start(250);

  const step = () => {
    if (cancelled) return;
    const elapsed = (performance.now() - startWall) / 1000;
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
      settings.soundEnabled
        ? {
            onOvertake: () => {
              audioEngine.playWhoosh();
              audioEngine.playDing(1.1);
            },
            onEventStart: () => audioEngine.playEventSting(),
            onEliminated: () => audioEngine.playCrash(),
            onCheer: () => audioEngine.playCheer(),
            onDuckMusic: (d) => audioEngine.setMusicDucked(d),
          }
        : undefined
    );

    const pct = Math.min(100, Math.round((t / Math.max(0.01, totalSec)) * 100));
    onProgress(pct, t);

    if (elapsed < totalSec + 0.12) {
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
