import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import { CopySet, Lang } from '../../lib/i18n';
import {
  exportText3DImagePng,
  getMediaDimensions,
  MediaSourceElement,
  recordText3DVideo,
  renderText3DScene,
  Text3DVideoExportResult,
} from '../../lib/text3dEngine';
import { renderText3DSampleDataUrl, TEXT3D_SAMPLES } from '../../lib/text3dSamples';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  createDefaultText3DLayer,
  TEXT3D_COLOR_PRESETS,
  TEXT3D_FONTS,
  TEXT3D_PLACEMENT_PRESETS,
  Text3DAnimStyle,
  Text3DBlendMode,
  Text3DLayer,
  Text3DPlacementPresetId,
} from '../../types/text3d';

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

type LeftTab = '3d' | 'style' | 'motion';

import { MasterClipDraft } from '../../types/masterStudio';

interface Text3DStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const IMAGE_DURATION_OPTIONS = [4, 6, 8, 10, 12, 15];

export function Text3DStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: Text3DStudioProps) {
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');
  const [activeSampleId, setActiveSampleId] = useState<string | null>('winding-road');
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [loadedVideo, setLoadedVideo] = useState<HTMLVideoElement | null>(null);

  const [duration, setDuration] = useState<number>(8);
  const [currentTime, setCurrentTime] = useState<number>(2.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);

  const [layers, setLayers] = useState<Text3DLayer[]>(() => [
    createDefaultText3DLayer('t3d-1', 'road-curve', 8, 'NEXT TURN AHEAD'),
  ]);
  const [selectedId, setSelectedId] = useState<string | null>('t3d-1');
  const [leftTab, setLeftTab] = useState<LeftTab>('3d');

  // Export state
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<Text3DVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const vidInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const mediaObjectUrlRef = useRef<string | null>(null);

  // Dragging text directly on canvas
  const dragTextRef = useRef<{ id: string; offX: number; offY: number } | null>(null);
  // Timeline scrubbing / bar dragging
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [barDrag, setBarDrag] = useState<{
    id: string;
    mode: 'move' | 'start' | 'end';
    originX: number;
    origStart: number;
    origEnd: number;
    trackW: number;
  } | null>(null);

  const activeMedia: MediaSourceElement | null = mediaKind === 'video' ? loadedVideo : loadedImg;
  const selectedLayer = layers.find((l) => l.id === selectedId) ?? null;

  // Load initial Winding Road sample so user sees live 3D road-curved text right away
  useEffect(() => {
    let cancelled = false;
    const url = renderText3DSampleDataUrl('winding-road');
    loadImageElement(url)
      .then((img) => {
        if (!cancelled) setLoadedImg(img);
      })
      .catch(() => {});

    // Trigger redraw once web fonts finish loading
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        if (!cancelled) setLayers((prev) => [...prev]);
      });
    }

    return () => {
      cancelled = true;
      if (mediaObjectUrlRef.current) URL.revokeObjectURL(mediaObjectUrlRef.current);
    };
  }, []);

  // Playback loop (syncs with real HTMLVideoElement when mediaKind === 'video')
  useEffect(() => {
    if (!isPlaying) {
      if (loadedVideo && !loadedVideo.paused) loadedVideo.pause();
      return;
    }

    let rafId = 0;

    if (mediaKind === 'video' && loadedVideo) {
      loadedVideo.loop = loop;
      loadedVideo.play().catch(() => {});

      const tickVid = () => {
        const t = loadedVideo.currentTime;
        setCurrentTime(Number(t.toFixed(2)));
        if (loadedVideo.ended && !loop) {
          setIsPlaying(false);
          return;
        }
        rafId = requestAnimationFrame(tickVid);
      };
      rafId = requestAnimationFrame(tickVid);
      return () => {
        cancelAnimationFrame(rafId);
        loadedVideo.pause();
      };
    }

    let lastTs = performance.now();
    const tickImg = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= duration) {
          if (loop) return 0;
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tickImg);
    };
    rafId = requestAnimationFrame(tickImg);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, mediaKind, loadedVideo, duration, loop]);

  // Live Full-HD canvas render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeMedia) return;

    const { width: pw, height: ph } = getMediaDimensions(activeMedia);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderText3DScene(ctx, pw, ph, activeMedia, layers, currentTime, duration, {
      selectedId,
      isRecording: false,
    });
  }, [activeMedia, layers, currentTime, duration, selectedId]);

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(duration, Number(sec.toFixed(2))));
    setIsPlaying(false);
    setCurrentTime(clamped);
    if (mediaKind === 'video' && loadedVideo) {
      loadedVideo.currentTime = clamped;
    }
  };

  const handleUploadImage = (file: File | undefined) => {
    if (!file) return;
    if (mediaObjectUrlRef.current) URL.revokeObjectURL(mediaObjectUrlRef.current);
    const url = URL.createObjectURL(file);
    mediaObjectUrlRef.current = url;
    setIsPlaying(false);
    setActiveSampleId(null);
    loadImageElement(url).then((img) => {
      setLoadedVideo(null);
      setMediaKind('image');
      setLoadedImg(img);
      setCurrentTime(Math.min(duration, 2.2));
    });
  };

  const handleUploadVideo = (file: File | undefined) => {
    if (!file) return;
    if (mediaObjectUrlRef.current) URL.revokeObjectURL(mediaObjectUrlRef.current);
    const url = URL.createObjectURL(file);
    mediaObjectUrlRef.current = url;
    setIsPlaying(false);
    setActiveSampleId(null);

    const video = document.createElement('video');
    video.src = url;
    video.playsInline = true;
    video.muted = false;
    video.preload = 'auto';

    video.onloadedmetadata = () => {
      const vidDur = Number(Math.max(1, Math.min(60, video.duration || 8)).toFixed(2));
      setLoadedImg(null);
      setMediaKind('video');
      setLoadedVideo(video);
      setDuration(vidDur);
      setLayers((prev) =>
        prev.map((l) => ({
          ...l,
          startTime: Math.min(vidDur - 0.4, l.startTime),
          endTime: vidDur,
        }))
      );
      video.currentTime = Math.min(vidDur * 0.2, 1.5);
    };

    video.onseeked = () => {
      setCurrentTime(Number(video.currentTime.toFixed(2)));
    };
  };

  const handleSelectSample = (sampleId: string) => {
    const sample = TEXT3D_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;
    setIsPlaying(false);
    setActiveSampleId(sample.id);
    const url = renderText3DSampleDataUrl(sample.id);
    loadImageElement(url).then((img) => {
      setLoadedVideo(null);
      setMediaKind('image');
      setLoadedImg(img);
      setDuration(8);
      const freshLayer = createDefaultText3DLayer(
        uid(),
        sample.defaultPreset,
        8,
        sample.defaultText
      );
      setLayers([freshLayer]);
      setSelectedId(freshLayer.id);
      setCurrentTime(2.5);
    });
  };

  const updateSelected = (patch: Partial<Text3DLayer>) => {
    if (!selectedId) return;
    setLayers((prev) => prev.map((l) => (l.id === selectedId ? { ...l, ...patch } : l)));
  };

  const updateLayerById = (id: string, patch: Partial<Text3DLayer>) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const applyPlacementPreset = (presetId: Text3DPlacementPresetId) => {
    const p = TEXT3D_PLACEMENT_PRESETS.find((item) => item.id === presetId);
    if (!p || !selectedId) return;
    updateSelected({
      x: p.x,
      y: p.y,
      pitch: p.pitch,
      yaw: p.yaw,
      roll: p.roll,
      curveBend: p.curveBend,
      perspective: p.perspective,
      extrudeDepth: p.extrudeDepth,
      shadowIntensity: p.shadowIntensity,
      fontSize: p.fontSize,
      letterSpacing: p.letterSpacing,
    });
  };

  const handleAddLayer = () => {
    const nextStart = layers.length > 0 ? Math.min(duration - 1, layers.length * 1.2) : 0.2;
    const newL = createDefaultText3DLayer(
      uid(),
      'drone-topdown',
      duration,
      lang === 'ur' ? 'نیا 3D ٹیکسٹ' : 'NEW 3D TEXT'
    );
    newL.y = Math.max(0.2, Math.min(0.8, 0.38 + layers.length * 0.1));
    newL.startTime = Number(nextStart.toFixed(2));
    setLayers((prev) => [...prev, newL]);
    setSelectedId(newL.id);
    setLeftTab('3d');
    seekTo(Math.min(duration, newL.startTime + newL.animDuration));
  };

  const handleDeleteLayer = (id: string) => {
    setLayers((prev) => prev.filter((l) => l.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  // Interactive canvas pointer drag for 3D text anchor
  const pointerToNorm = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      nx: (e.clientX - rect.left) / Math.max(1, rect.width),
      ny: (e.clientY - rect.top) / Math.max(1, rect.height),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (recordingPct !== null) return;
    const pt = pointerToNorm(e);
    if (!pt) return;

    // Hit test nearest visible layer anchor
    let bestId: string | null = null;
    let bestDist = 0.22;
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (!l.visible) continue;
      const d = Math.hypot(pt.nx - l.x, pt.ny - l.y);
      if (d < bestDist) {
        bestDist = d;
        bestId = l.id;
      }
    }

    if (bestId) {
      const hitLayer = layers.find((l) => l.id === bestId);
      setSelectedId(bestId);
      if (hitLayer) {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragTextRef.current = {
          id: hitLayer.id,
          offX: pt.nx - hitLayer.x,
          offY: pt.ny - hitLayer.y,
        };
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragTextRef.current;
    if (!drag) return;
    const pt = pointerToNorm(e);
    if (!pt) return;
    const x = Math.max(0.05, Math.min(0.95, pt.nx - drag.offX));
    const y = Math.max(0.06, Math.min(0.94, pt.ny - drag.offY));
    updateLayerById(drag.id, { x, y });
  };

  const handleCanvasPointerUp = () => {
    dragTextRef.current = null;
  };

  // Timeline bar drag & scrub
  const scrubFromClientX = (clientX: number) => {
    if (!rulerRef.current) return;
    const rect = rulerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    seekTo(ratio * duration);
  };

  const handleTimelineMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isScrubbing) {
      scrubFromClientX(e.clientX);
      return;
    }
    if (!barDrag) return;
    const deltaSec = ((e.clientX - barDrag.originX) / Math.max(1, barDrag.trackW)) * duration;
    if (barDrag.mode === 'move') {
      const span = barDrag.origEnd - barDrag.origStart;
      const nextS = Math.max(0, Math.min(duration - 0.3, barDrag.origStart + deltaSec));
      const nextE = Math.min(duration, nextS + span);
      updateLayerById(barDrag.id, {
        startTime: Number(nextS.toFixed(2)),
        endTime: Number(Math.max(nextS + 0.25, nextE).toFixed(2)),
      });
    } else if (barDrag.mode === 'start') {
      const nextS = Math.max(0, Math.min(barDrag.origEnd - 0.25, barDrag.origStart + deltaSec));
      updateLayerById(barDrag.id, { startTime: Number(nextS.toFixed(2)) });
    } else {
      const nextE = Math.max(barDrag.origStart + 0.25, Math.min(duration, barDrag.origEnd + deltaSec));
      updateLayerById(barDrag.id, { endTime: Number(nextE.toFixed(2)) });
    }
  };

  const handleDownloadPng = async () => {
    if (!activeMedia) return;
    try {
      if (activeMedia instanceof HTMLImageElement) {
        const res = await exportText3DImagePng(activeMedia, layers, currentTime, duration);
        downloadBlob(res.blob, res.filename);
      } else {
        // Export crisp current video frame with 3D text as PNG
        const { width, height } = getMediaDimensions(activeMedia);
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        renderText3DScene(ctx, width, height, activeMedia, layers, currentTime, duration, {
          isRecording: true,
        });
        c.toBlob((b) => {
          if (b) downloadBlob(b, `text-3d-frame-${Date.now().toString(36)}.png`);
        }, 'image/png');
      }
    } catch {
      // ignore
    }
  };

  const handleExportVideo = async () => {
    if (!activeMedia || recordingPct !== null) return;
    setIsPlaying(false);
    setRecordError(null);
    setRecordedVideo(null);
    setRecordingPct(0);

    try {
      const result = await recordText3DVideo(activeMedia, layers, duration, (pct, sec) => {
        setRecordingPct(pct);
        setCurrentTime(sec);
      });
      setRecordingPct(null);
      setRecordedVideo(result);
      downloadBlob(result.blob, result.filename);
    } catch (err) {
      setRecordingPct(null);
      setRecordError(err instanceof Error ? err.message : 'Failed to export 3D text video');
    }
  };

  const playheadPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const ticks: number[] = [];
  const tickStep = duration <= 10 ? 1 : duration <= 24 ? 2 : 5;
  for (let t = 0; t <= Math.ceil(duration); t += tickStep) ticks.push(t);

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[750px] lg:h-[850px]">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadImage(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={vidInputRef}
        type="file"
        accept="video/*"
        onChange={(e) => {
          handleUploadVideo(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5 text-blue-600" />
            <span>{copy.t3dUploadImage}</span>
          </button>

          <button
            type="button"
            onClick={() => vidInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Video className="w-3.5 h-3.5 text-blue-600" />
            <span>{copy.t3dUploadVideo}</span>
          </button>

          <button
            type="button"
            onClick={handleAddLayer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{copy.t3dAddLayer}</span>
          </button>

          {/* Built-in Road & Drone Sample Switcher */}
          <div className="hidden xl:flex items-center gap-1 ps-2 border-s border-slate-200">
            {TEXT3D_SAMPLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSample(s.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeSampleId === s.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {lang === 'ur' ? s.titleUr : s.titleEn}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: layers[0]?.text.trim() || '3D Road Text',
                  toolId: 'text-3d',
                  duration,
                  defaultTransparentBg: true,
                  defaultScale: 1.0,
                  payload: {
                    kind: 'text-3d',
                    layers: layers.map((l) => ({ ...l })),
                    duration,
                    media: activeMedia,
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.msSendToTimeline}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!activeMedia || recordingPct !== null}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{copy.t3dExportPng}</span>
          </button>

          <button
            type="button"
            onClick={handleExportVideo}
            disabled={!activeMedia || recordingPct !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
          >
            {recordingPct !== null ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Film className="w-3.5 h-3.5" />
            )}
            <span>
              {recordingPct !== null ? copy.brollRecording(recordingPct) : copy.t3dExportVideo}
            </span>
          </button>
        </div>
      </div>

      {/* Main Workspace: Left 3D/Font/Color Inspector + Right Stage & Timeline */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Sidebar Rail */}
        <aside className="w-full lg:w-[316px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* 3 Clean Tabs */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['3d', copy.t3dTab3D],
                  ['style', copy.t3dTabFonts],
                  ['motion', copy.t3dTabMotion],
                ] as const
              ).map(([tid, label]) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setLeftTab(tid)}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                    leftTab === tid
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {!selectedLayer ? (
              <div className="text-xs text-slate-500 space-y-3">
                <p>{copy.t3dNoSelection}</p>
                <button
                  type="button"
                  onClick={handleAddLayer}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{copy.t3dAddLayer}</span>
                </button>
              </div>
            ) : (
              <>
                {/* TAB 1: TEXT & 3D PERSPECTIVE + ROAD CURVE */}
                {leftTab === '3d' && (
                  <section className="space-y-4">
                    {/* Text Content */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-900">
                        {copy.flowTextContent}
                      </label>
                      <input
                        type="text"
                        value={selectedLayer.text}
                        onChange={(e) => updateSelected({ text: e.target.value })}
                        placeholder="TURN AHEAD"
                        className="w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                      />
                    </div>

                    {/* 6 Instant 3D Scene Presets */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.t3dScenePresets}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {TEXT3D_PLACEMENT_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => applyPlacementPreset(p.id)}
                            className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 hover:bg-blue-50/40 transition-colors text-start truncate cursor-pointer"
                          >
                            {lang === 'ur' ? p.nameUr : p.nameEn}
                          </button>
                        ))}
                      </div>
                    </div>

                    <hr className="border-slate-200" />

                    {/* Road Curve Bend */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{copy.t3dCurveBend}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedLayer.curveBend}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        step={1}
                        value={selectedLayer.curveBend}
                        onChange={(e) => updateSelected({ curveBend: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    {/* 3D Pitch / Ground Layback */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{copy.t3dPitch}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedLayer.pitch}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-80}
                        max={82}
                        step={1}
                        value={selectedLayer.pitch}
                        onChange={(e) => updateSelected({ pitch: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    {/* 3D Yaw / Side Turn */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{copy.t3dYaw}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedLayer.yaw}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-75}
                        max={75}
                        step={1}
                        value={selectedLayer.yaw}
                        onChange={(e) => updateSelected({ yaw: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    {/* 3D Roll / Spin */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{copy.t3dRoll}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedLayer.roll}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={selectedLayer.roll}
                        onChange={(e) => updateSelected({ roll: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    {/* 3D Extrusion Depth */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{copy.t3dExtrude}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedLayer.extrudeDepth}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={40}
                        step={1}
                        value={selectedLayer.extrudeDepth}
                        onChange={(e) => updateSelected({ extrudeDepth: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    {/* Perspective Strength */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{copy.t3dPerspective}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedLayer.perspective}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        step={1}
                        value={selectedLayer.perspective}
                        onChange={(e) => updateSelected({ perspective: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    {/* Font Size & Letter Spacing */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">{copy.flowFontSize}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedLayer.fontSize}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={32}
                          max={200}
                          step={2}
                          value={selectedLayer.fontSize}
                          onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })}
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">{copy.t3dSpacing}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedLayer.letterSpacing}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-4}
                          max={40}
                          step={1}
                          value={selectedLayer.letterSpacing}
                          onChange={(e) =>
                            updateSelected({ letterSpacing: Number(e.target.value) })
                          }
                          className="studio-slider"
                        />
                      </div>
                    </div>

                    {/* Ground Shadow */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{copy.t3dShadow}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {Math.round(selectedLayer.shadowIntensity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={2}
                        value={Math.round(selectedLayer.shadowIntensity * 100)}
                        onChange={(e) =>
                          updateSelected({ shadowIntensity: Number(e.target.value) / 100 })
                        }
                        className="studio-slider"
                      />
                    </div>
                  </section>
                )}

                {/* TAB 2: FONTS & COLOR STYLES */}
                {leftTab === 'style' && (
                  <section className="space-y-5">
                    {/* 8 High-Impact Fonts */}
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.t3dFontFamily}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {TEXT3D_FONTS.map((f) => {
                          const active = selectedLayer.fontId === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => updateSelected({ fontId: f.id })}
                              className={`px-2.5 py-2 rounded-lg border text-start transition-colors cursor-pointer ${
                                active
                                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              <div
                                className="text-sm leading-tight truncate"
                                style={{ fontFamily: f.family, fontWeight: f.weight }}
                              >
                                {f.sample}
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                                {f.label}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <hr className="border-slate-200" />

                    {/* 10 Color & Material Presets */}
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.t3dColorStyles}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {TEXT3D_COLOR_PRESETS.map((cp) => (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={() =>
                              updateSelected({
                                fillColor: cp.fillColor,
                                fillColor2: cp.fillColor2,
                                useGradient: cp.useGradient,
                                extrudeColor: cp.extrudeColor,
                                strokeColor: cp.strokeColor,
                                strokeWidth: cp.strokeWidth,
                                glowColor: cp.glowColor,
                                glowBlur: cp.glowBlur,
                                blendMode: cp.blendMode,
                                opacity: cp.opacity,
                              })
                            }
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 bg-white text-start cursor-pointer"
                          >
                            <span
                              className="w-5 h-5 rounded-full shrink-0 border border-black/15"
                              style={{
                                background: cp.useGradient
                                  ? `linear-gradient(135deg, ${cp.fillColor}, ${cp.fillColor2})`
                                  : cp.fillColor,
                              }}
                            />
                            <span className="text-[11px] font-medium text-slate-700 truncate">
                              {lang === 'ur' ? cp.nameUr : cp.nameEn}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <hr className="border-slate-200" />

                    {/* Fine Color Pickers */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="color"
                            value={selectedLayer.fillColor}
                            onChange={(e) => updateSelected({ fillColor: e.target.value })}
                            className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                          />
                          <span>{copy.t3dFaceColor}</span>
                        </label>

                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedLayer.useGradient}
                            onChange={(e) => updateSelected({ useGradient: e.target.checked })}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                          />
                          <span>{copy.t3dGradient}</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {selectedLayer.useGradient && (
                          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="color"
                              value={selectedLayer.fillColor2}
                              onChange={(e) => updateSelected({ fillColor2: e.target.value })}
                              className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                            />
                            <span>{copy.t3dGradient2}</span>
                          </label>
                        )}

                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="color"
                            value={selectedLayer.extrudeColor}
                            onChange={(e) => updateSelected({ extrudeColor: e.target.value })}
                            className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                          />
                          <span>{copy.t3dSideColor}</span>
                        </label>

                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="color"
                            value={selectedLayer.strokeColor}
                            onChange={(e) => updateSelected({ strokeColor: e.target.value })}
                            className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                          />
                          <span>{copy.t3dOutlineColor}</span>
                        </label>

                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="color"
                            value={selectedLayer.glowColor}
                            onChange={(e) => updateSelected({ glowColor: e.target.value })}
                            className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                          />
                          <span>{copy.t3dGlowColor}</span>
                        </label>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollOutlineWidth}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedLayer.strokeWidth.toFixed(1)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={8}
                          step={0.5}
                          value={selectedLayer.strokeWidth}
                          onChange={(e) => updateSelected({ strokeWidth: Number(e.target.value) })}
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.t3dNeonGlow}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedLayer.glowBlur}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          step={1}
                          value={selectedLayer.glowBlur}
                          onChange={(e) => updateSelected({ glowBlur: Number(e.target.value) })}
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollOpacity}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {Math.round(selectedLayer.opacity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={100}
                          step={1}
                          value={Math.round(selectedLayer.opacity * 100)}
                          onChange={(e) =>
                            updateSelected({ opacity: Number(e.target.value) / 100 })
                          }
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-slate-600">
                          {copy.brollBlendMode}
                        </span>
                        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                          {(
                            [
                              ['source-over', 'Normal'],
                              ['overlay', 'Road Paint'],
                              ['screen', 'Glow'],
                            ] as [Text3DBlendMode, string][]
                          ).map(([bm, lbl]) => (
                            <button
                              key={bm}
                              type="button"
                              onClick={() => updateSelected({ blendMode: bm })}
                              className={`px-1.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                                selectedLayer.blendMode === bm
                                  ? 'bg-white text-slate-900 shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* TAB 3: TIMELINE ANIMATION & MOTION DRIFT */}
                {leftTab === 'motion' && (
                  <section className="space-y-4">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.flowTextAnimLabel}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            ['road-reveal', copy.t3dAnimRoad],
                            ['rise', copy.t3dAnimRise],
                            ['pop', '3D Pop'],
                            ['fade', 'Fade In'],
                            ['none', 'Static'],
                          ] as [Text3DAnimStyle, string][]
                        ).map(([an, lbl]) => (
                          <button
                            key={an}
                            type="button"
                            onClick={() => updateSelected({ anim: an })}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                              selectedLayer.anim === an
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.brollStartSec}</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {selectedLayer.startTime.toFixed(2)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0.2, duration - 0.3)}
                        step={0.05}
                        value={selectedLayer.startTime}
                        onChange={(e) =>
                          updateSelected({
                            startTime: Number(e.target.value),
                            endTime: Math.max(Number(e.target.value) + 0.3, selectedLayer.endTime),
                          })
                        }
                        className="studio-slider"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.brollAnimSec}</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {selectedLayer.animDuration.toFixed(2)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={3.0}
                        step={0.05}
                        value={selectedLayer.animDuration}
                        onChange={(e) => updateSelected({ animDuration: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    <hr className="border-slate-200" />

                    {/* Camera Motion Drift for moving road/drone videos */}
                    <div className="space-y-3">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.t3dMotionDrift}
                      </span>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {copy.t3dMotionDriftHint}
                      </p>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">Drift X</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {Math.round(selectedLayer.driftX * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          step={1}
                          value={Math.round(selectedLayer.driftX * 100)}
                          onChange={(e) =>
                            updateSelected({ driftX: Number(e.target.value) / 100 })
                          }
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">Drift Y</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {Math.round(selectedLayer.driftY * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          step={1}
                          value={Math.round(selectedLayer.driftY * 100)}
                          onChange={(e) =>
                            updateSelected({ driftY: Number(e.target.value) / 100 })
                          }
                          className="studio-slider"
                        />
                      </div>
                    </div>
                  </section>
                )}
              </>
            )}
          </div>

          {/* Language Switcher */}
          <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
            <span className="text-xs text-slate-500">Language / زبان</span>
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-md">
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  lang === 'en' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('ur')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  lang === 'ur' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                اردو
              </button>
            </div>
          </div>
        </aside>

        {/* Right Side: Interactive Full-HD Stage + Bottom Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[520px] bg-slate-100/80">
          <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className="max-w-full max-h-full rounded-xl shadow-sm border border-slate-300/80 touch-none cursor-grab active:cursor-grabbing bg-slate-900"
            />
          </div>

          {/* Bottom Timeline */}
          <section
            className="h-[208px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
            onPointerMove={handleTimelineMove}
            onPointerUp={() => {
              setIsScrubbing(false);
              setBarDrag(null);
            }}
            onPointerLeave={() => {
              setIsScrubbing(false);
              setBarDrag(null);
            }}
          >
            {/* Transport Bar */}
            <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && currentTime >= duration - 0.06) seekTo(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? copy.brollPause : copy.brollPlay}</span>
                </button>

                <button
                  type="button"
                  onClick={() => seekTo(0)}
                  className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-md hover:text-slate-900 cursor-pointer"
                  aria-label="Restart"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                    loop
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>{copy.brollLoop}</span>
                </button>

                <span className="px-2 text-xs font-mono tabular-nums text-slate-800 font-medium" dir="ltr">
                  {currentTime.toFixed(1)}s / {duration.toFixed(1)}s
                </span>
              </div>

              {mediaKind === 'image' ? (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="hidden sm:inline whitespace-nowrap">{copy.brollSceneDuration}:</span>
                  <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-md" dir="ltr">
                    {IMAGE_DURATION_OPTIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          setDuration(sec);
                          setCurrentTime((t) => Math.min(sec, t));
                          setLayers((prev) =>
                            prev.map((l) => ({
                              ...l,
                              startTime: Math.min(sec - 0.3, l.startTime),
                              endTime: sec,
                            }))
                          );
                        }}
                        className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded cursor-pointer ${
                          duration === sec
                            ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <span className="text-xs font-mono text-slate-500">
                  Video Mode · {duration.toFixed(1)}s
                </span>
              )}
            </div>

            {/* Ruler + 3D Text Tracks */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden" dir="ltr">
              <div className="flex border-b border-slate-200 bg-slate-50 shrink-0">
                <div className="w-[180px] shrink-0 px-3 py-1.5 border-r border-slate-200 text-[11px] font-medium text-slate-500 flex items-center justify-between">
                  <span>3D Text Layers</span>
                  <span className="font-mono tabular-nums">{layers.length}</span>
                </div>
                <div
                  ref={rulerRef}
                  onPointerDown={(e) => {
                    setIsScrubbing(true);
                    scrubFromClientX(e.clientX);
                  }}
                  className="flex-1 relative h-7 cursor-ew-resize"
                >
                  {ticks.map((sec) => (
                    <div
                      key={sec}
                      style={{ left: `${Math.min(100, (sec / Math.max(0.1, duration)) * 100)}%` }}
                      className="absolute top-0 bottom-0 border-l border-slate-300/70 pl-1 text-[10px] font-mono tabular-nums text-slate-500 flex items-center pointer-events-none"
                    >
                      {sec}s
                    </div>
                  ))}
                  <div
                    style={{ left: `${playheadPct}%` }}
                    className="absolute top-0 bottom-0 -translate-x-1/2 w-3 flex flex-col items-center pointer-events-none z-20"
                  >
                    <div className="w-2.5 h-2.5 bg-blue-600 rotate-45 -mt-1 rounded-[1px]" />
                    <div className="w-0.5 flex-1 bg-blue-600" />
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto relative">
                <div className="relative min-h-full">
                  <div
                    style={{ left: `calc(180px + (100% - 180px) * ${playheadPct / 100})` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-blue-600/80 pointer-events-none z-20"
                  />

                  {layers.map((layer) => {
                    const isSel = layer.id === selectedId;
                    const leftPct = (layer.startTime / Math.max(0.1, duration)) * 100;
                    const widthPct = Math.max(
                      2,
                      ((layer.endTime - layer.startTime) / Math.max(0.1, duration)) * 100
                    );
                    const animPct = Math.min(
                      100,
                      (layer.animDuration / Math.max(0.05, layer.endTime - layer.startTime)) * 100
                    );

                    return (
                      <div
                        key={layer.id}
                        className={`flex h-9 border-b border-slate-100 ${
                          isSel ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <div
                          onClick={() => setSelectedId(layer.id)}
                          className="w-[180px] shrink-0 px-2.5 border-r border-slate-200 flex items-center justify-between gap-1.5 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                              style={{ backgroundColor: layer.fillColor }}
                            />
                            <span
                              className={`text-xs truncate ${
                                isSel ? 'font-semibold text-slate-900' : 'text-slate-700'
                              }`}
                            >
                              {layer.text.trim() || '3D Text'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateLayerById(layer.id, { visible: !layer.visible });
                              }}
                              className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              {layer.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteLayer(layer.id);
                              }}
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 relative py-1.5">
                          <div
                            style={{
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                              backgroundColor: `${layer.fillColor}30`,
                              borderColor: isSel ? '#2563EB' : '#64748B',
                            }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              setSelectedId(layer.id);
                              const parent = e.currentTarget.parentElement;
                              if (!parent) return;
                              setBarDrag({
                                id: layer.id,
                                mode: 'move',
                                originX: e.clientX,
                                origStart: layer.startTime,
                                origEnd: layer.endTime,
                                trackW: parent.getBoundingClientRect().width,
                              });
                            }}
                            className={`absolute top-1.5 bottom-1.5 rounded-md border cursor-grab active:cursor-grabbing overflow-hidden flex items-center ${
                              !layer.visible ? 'opacity-40' : ''
                            }`}
                          >
                            <div
                              style={{ width: `${animPct}%`, backgroundColor: `${layer.fillColor}70` }}
                              className="h-full pointer-events-none"
                            />
                            <span className="absolute left-2 text-[10px] font-mono tabular-nums text-slate-900 font-medium pointer-events-none">
                              {layer.startTime.toFixed(1)}s
                            </span>
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                setSelectedId(layer.id);
                                const parent = e.currentTarget.parentElement?.parentElement;
                                if (!parent) return;
                                setBarDrag({
                                  id: layer.id,
                                  mode: 'start',
                                  originX: e.clientX,
                                  origStart: layer.startTime,
                                  origEnd: layer.endTime,
                                  trackW: parent.getBoundingClientRect().width,
                                });
                              }}
                              className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-black/15"
                            />
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                setSelectedId(layer.id);
                                const parent = e.currentTarget.parentElement?.parentElement;
                                if (!parent) return;
                                setBarDrag({
                                  id: layer.id,
                                  mode: 'end',
                                  originX: e.clientX,
                                  origStart: layer.startTime,
                                  origEnd: layer.endTime,
                                  trackW: parent.getBoundingClientRect().width,
                                });
                              }}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-black/15"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Video Recording Modal */}
      {(recordingPct !== null || recordedVideo || recordError) && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-lg p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {recordingPct !== null ? (
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                )}
                <h3 className="text-base font-semibold text-slate-900">
                  {recordingPct !== null
                    ? copy.brollRecording(recordingPct)
                    : copy.brollVideoReadyTitle}
                </h3>
              </div>
              {recordingPct === null && (
                <button
                  type="button"
                  onClick={() => {
                    setRecordedVideo(null);
                    setRecordError(null);
                  }}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {recordingPct !== null && (
              <div className="space-y-2.5">
                <div className="flex justify-between text-xs text-slate-600 font-mono tabular-nums" dir="ltr">
                  <span>
                    {currentTime.toFixed(1)}s / {duration.toFixed(1)}s
                  </span>
                  <span className="font-semibold text-slate-900">{recordingPct}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-transform duration-100 origin-left"
                    style={{ transform: `scaleX(${Math.max(0.02, recordingPct / 100)})` }}
                  />
                </div>
              </div>
            )}

            {recordedVideo && recordingPct === null && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {copy.brollVideoReadyDesc(
                    Number(duration.toFixed(1)),
                    formatBytes(recordedVideo.blob.size)
                  )}
                </p>
                <div className="text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 truncate" dir="ltr">
                  {recordedVideo.filename}
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRecordedVideo(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    {copy.close}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadBlob(recordedVideo.blob, recordedVideo.filename)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{copy.brollDownloadVideo}</span>
                  </button>
                </div>
              </div>
            )}

            {recordError && (
              <div className="space-y-4">
                <p className="text-sm text-red-600">{recordError}</p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setRecordError(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    {copy.close}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
