import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Diamond,
  Download,
  Film,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  evaluateKeyframesAt,
  getKeyframeFxCanvasSize,
  KeyframeMediaSource,
  recordKeyframeFxVideo,
  renderKeyframeFxFrame,
  syncKeyframeFxVideos,
} from '../../lib/keyframeFxEngine';
import { loadVideoElement } from '../../lib/masterEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import {
  createDefaultKeyframeFxConfig,
  generatePresetKeyframes,
  KEYFRAME_FX_PRESETS,
  KeyframeAspect,
  KeyframeBgMode,
  KeyframeEasing,
  KeyframeFxConfig,
  KeyframeFxPresetId,
  makeKeyframeId,
} from '../../types/keyframeFx';
import { MasterClipDraft } from '../../types/masterStudio';

interface KeyframeFxStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

function loadMediaFile(file: File): Promise<{ media: HTMLVideoElement | HTMLImageElement; label: string }> {
  const url = URL.createObjectURL(file);
  if (file.type.startsWith('video/')) {
    return loadVideoElement(url).then((v) => {
      v.muted = true;
      v.loop = true;
      return { media: v, label: file.name };
    });
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ media: img, label: file.name });
    img.onerror = () => reject(new Error('Failed to load image file.'));
    img.src = url;
  });
}

export const KeyframeFxStudio: React.FC<KeyframeFxStudioProps> = ({
  onSendToMaster,
}) => {
  const [config, setConfig] = useState<KeyframeFxConfig>(() =>
    createDefaultKeyframeFxConfig('smooth-zoom', '16:9')
  );
  const [mainMedia, setMainMedia] = useState<KeyframeMediaSource>(null);
  const [mainLabel, setMainLabel] = useState<string>('Demo Clip A (Sunset Highway)');
  const [overlayMedia, setOverlayMedia] = useState<KeyframeMediaSource>(null);
  const [overlayLabel, setOverlayLabel] = useState<string>('Demo Clip B (Emerald Coast)');

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [selectedKfId, setSelectedKfId] = useState<string | null>(null);
  const [exportPct, setExportPct] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainInputRef = useRef<HTMLInputElement | null>(null);
  const overlayInputRef = useRef<HTMLInputElement | null>(null);
  const timeRef = useRef<number>(0);
  const playingRef = useRef<boolean>(true);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  const activePreset = useMemo(
    () => KEYFRAME_FX_PRESETS.find((p) => p.id === config.presetId) || KEYFRAME_FX_PRESETS[0],
    [config.presetId]
  );

  const sortedKeyframes = useMemo(
    () => [...config.keyframes].sort((a, b) => a.time - b.time),
    [config.keyframes]
  );

  const selectedKf = useMemo(
    () => sortedKeyframes.find((k) => k.id === selectedKfId) || sortedKeyframes[0] || null,
    [sortedKeyframes, selectedKfId]
  );

  const liveEval = useMemo(
    () => evaluateKeyframesAt(config.keyframes, currentTime, config.easing),
    [config.keyframes, currentTime, config.easing]
  );

  const showNotice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3000);
  };

  // Switch Preset cleanly and auto-generate exact VN-style keyframes for that effect
  const handleSelectPreset = (presetId: KeyframeFxPresetId) => {
    const fresh = createDefaultKeyframeFxConfig(presetId, config.aspect);
    setConfig((prev) => ({
      ...fresh,
      duration: prev.duration,
      bgMode: presetId === 'fade-in-out' ? prev.bgMode : 'black',
      keyframes: generatePresetKeyframes(presetId, prev.duration, {
        zoomPeak: fresh.zoomPeak,
        fadeInSec: fresh.fadeInSec,
        fadeOutSec: fresh.fadeOutSec,
        overlayStartTime: fresh.overlayStartTime,
        ghostPulses: fresh.ghostPulses,
      }),
    }));
    setSelectedKfId(null);
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
    playingRef.current = true;
  };

  // Regenerate keyframes when high-level sliders change
  const updateConfigAndRegen = (patch: Partial<KeyframeFxConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      next.keyframes = generatePresetKeyframes(next.presetId, next.duration, {
        zoomPeak: next.zoomPeak,
        fadeInSec: next.fadeInSec,
        fadeOutSec: next.fadeOutSec,
        overlayStartTime: next.overlayStartTime,
        ghostPulses: next.ghostPulses,
      });
      return next;
    });
  };

  // Direct Keyframe Editing
  const handleAddKeyframeAtPlayhead = () => {
    const t = Number(timeRef.current.toFixed(2));
    const ev = evaluateKeyframesAt(config.keyframes, t, config.easing);
    const newKf = {
      id: makeKeyframeId(),
      time: t,
      zoom: Number(ev.zoom.toFixed(2)),
      opacity: Number(ev.opacity.toFixed(2)),
      maskPos: Number(ev.maskPos.toFixed(2)),
    };
    setConfig((prev) => ({ ...prev, keyframes: [...prev.keyframes, newKf] }));
    setSelectedKfId(newKf.id);
    showNotice(`Keyframe added at ${t.toFixed(2)}s`);
  };

  const handleUpdateKeyframe = (
    id: string,
    patch: Partial<{ time: number; zoom: number; opacity: number; maskPos: number }>
  ) => {
    setConfig((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((k) => (k.id === id ? { ...k, ...patch } : k)),
    }));
  };

  const handleDeleteKeyframe = (id: string) => {
    if (config.keyframes.length <= 2) {
      showNotice('Keep at least 2 keyframes for smooth animation.');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      keyframes: prev.keyframes.filter((k) => k.id !== id),
    }));
    setSelectedKfId(null);
  };

  // File uploads for Main Track (Clip A) & Overlay Track (Clip B)
  const handleUploadMedia = async (slot: 'main' | 'overlay', file: File) => {
    try {
      const { media, label } = await loadMediaFile(file);
      if (slot === 'main') {
        setMainMedia(media);
        setMainLabel(label);
      } else {
        setOverlayMedia(media);
        setOverlayLabel(label);
      }
      showNotice(`Loaded ${slot === 'main' ? 'Main Clip A' : 'Overlay Clip B'}: ${label}`);
    } catch {
      showNotice('Could not read selected media file.');
    }
  };

  // 60 FPS Live Render Loop
  useEffect(() => {
    let raf = 0;
    let lastTs = performance.now();
    let uiAccum = 0;
    const { width, height } = getKeyframeFxCanvasSize(config.aspect);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (playingRef.current) {
        timeRef.current += dt;
        if (timeRef.current >= config.duration) {
          timeRef.current = 0;
        }
        uiAccum += dt;
        if (uiAccum >= 0.05) {
          uiAccum = 0;
          setCurrentTime(timeRef.current);
        }
      }

      syncKeyframeFxVideos(mainMedia, overlayMedia, config, timeRef.current, playingRef.current);

      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        const ctx = canvas.getContext('2d', { alpha: true });
        if (ctx) {
          renderKeyframeFxFrame(ctx, width, height, config, timeRef.current, {
            mainMedia,
            overlayMedia,
            isRecording: false,
          });
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [config, mainMedia, overlayMedia]);

  // Send directly to Master Video Studio Timeline!
  const handleSendToMaster = () => {
    if (!onSendToMaster) return;
    onSendToMaster({
      name: `${activePreset.number} · ${activePreset.titleEn}`,
      toolId: 'keyframe-fx',
      duration: config.duration,
      defaultTransparentBg: config.bgMode === 'transparent',
      defaultScale: 1,
      defaultX: 0.5,
      defaultY: 0.5,
      payload: {
        kind: 'keyframe-fx',
        config: {
          ...config,
          keyframes: config.keyframes.map((k) => ({ ...k })),
        },
        mainMedia,
        overlayMedia,
      },
    });
  };

  // Export WebM Video
  const handleExportVideo = async () => {
    if (exportPct !== null) return;
    setIsPlaying(false);
    playingRef.current = false;
    setExportPct(0);
    try {
      const res = await recordKeyframeFxVideo(config, {
        mainMedia,
        overlayMedia,
        onProgress: (p) => setExportPct(p),
      });
      downloadBlob(res.blob, res.filename);
      showNotice(`Exported ${res.filename}`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExportPct(null);
    }
  };

  // Export PNG Frame
  const handleExportPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    const { width, height } = getKeyframeFxCanvasSize(config.aspect);
    const snap = document.createElement('canvas');
    snap.width = width;
    snap.height = height;
    const sctx = snap.getContext('2d', { alpha: true });
    if (!sctx) return;
    renderKeyframeFxFrame(sctx, width, height, config, timeRef.current, {
      mainMedia,
      overlayMedia,
      isRecording: true,
    });
    snap.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `keyframe-${config.presetId}-frame.png`);
        showNotice('PNG frame exported.');
      }
    }, 'image/png');
  };

  return (
    <div
      dir="ltr"
      className="rounded-2xl bg-[#090D16] text-slate-100 border border-slate-800 overflow-hidden shadow-xl"
    >
      {/* Top Studio Bar */}
      <div className="px-4 sm:px-5 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sliders className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
            Keyframe Transitions & Video FX Studio
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-xs text-slate-400 hidden md:inline">
            5 Keyframe Effects · Linear Mask · Ghost Flicker · Linked with Master Studio
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Aspect Ratio Toggle */}
          <div className="inline-flex p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            {(['16:9', '9:16'] as KeyframeAspect[]).map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => setConfig((c) => ({ ...c, aspect: ar }))}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer whitespace-nowrap ${
                  config.aspect === ar
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {ar}
              </button>
            ))}
          </div>

          {onSendToMaster && (
            <button
              type="button"
              onClick={handleSendToMaster}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Add to Master Timeline</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: 5 Presets + Clips + Effect Controls */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/90 p-3.5 space-y-4 overflow-y-auto max-h-[760px]">
          {/* 5 Preset Cards */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-400">
              Select Keyframe Effect (1–5)
            </p>
            <div className="space-y-1.5">
              {KEYFRAME_FX_PRESETS.map((preset) => {
                const active = preset.id === config.presetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-600/15 border-blue-500 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">
                        {preset.number}. {preset.titleEn}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.accent }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                      {preset.titleSub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Media Clips Upload Section */}
          <div className="space-y-2 pt-3 border-t border-slate-800">
            <p className="text-xs font-semibold text-slate-300">
              Video / Image Clips
            </p>

            {/* Clip A (Main Track) */}
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-300 truncate">
                  Main Track · Clip A
                </span>
                <div className="flex items-center gap-1">
                  {mainMedia && (
                    <button
                      type="button"
                      onClick={() => {
                        setMainMedia(null);
                        setMainLabel('Demo Clip A (Sunset Highway)');
                      }}
                      className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
                    >
                      Demo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => mainInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Import</span>
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 truncate">{mainLabel}</p>
              <input
                ref={mainInputRef}
                type="file"
                accept="video/*,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadMedia('main', f);
                  e.target.value = '';
                }}
              />
            </div>

            {/* Clip B (Overlay Track — shown for 2-clip transitions) */}
            {activePreset.usesTwoClips && (
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-emerald-300 truncate">
                    Overlay Track · Clip B
                  </span>
                  <div className="flex items-center gap-1">
                    {overlayMedia && (
                      <button
                        type="button"
                        onClick={() => {
                          setOverlayMedia(null);
                          setOverlayLabel('Demo Clip B (Emerald Coast)');
                        }}
                        className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
                      >
                        Demo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => overlayInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Import</span>
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 truncate">{overlayLabel}</p>
                <input
                  ref={overlayInputRef}
                  type="file"
                  accept="video/*,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadMedia('overlay', f);
                    e.target.value = '';
                  }}
                />
              </div>
            )}
          </div>

          {/* Effect Parameters */}
          <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
            <p className="font-semibold text-slate-300">Effect Parameters</p>

            {/* Total Duration */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400">Clip Duration</span>
                <span className="font-mono tabular-nums">{config.duration.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min={3}
                max={12}
                step={0.5}
                value={config.duration}
                onChange={(e) => updateConfigAndRegen({ duration: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            {/* Easing Curve */}
            <label className="block space-y-1">
              <span className="text-slate-400">Keyframe Easing</span>
              <select
                value={config.easing}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, easing: e.target.value as KeyframeEasing }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="smooth">Smooth Ease In-Out</option>
                <option value="linear">Linear</option>
                <option value="ease-in">Ease In</option>
                <option value="ease-out">Ease Out</option>
              </select>
            </label>

            {/* 01. Smooth Zoom Controls */}
            {config.presetId === 'smooth-zoom' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Zoom Depth</span>
                    <span className="font-mono tabular-nums">{Math.round(config.zoomPeak * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={1.1}
                    max={2.4}
                    step={0.05}
                    value={config.zoomPeak}
                    onChange={(e) => updateConfigAndRegen({ zoomPeak: Number(e.target.value) })}
                    className="w-full accent-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="text-slate-400 block">Focus X ({Math.round(config.zoomFocusX * 100)}%)</span>
                    <input
                      type="range"
                      min={0.15}
                      max={0.85}
                      step={0.05}
                      value={config.zoomFocusX}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, zoomFocusX: Number(e.target.value) }))
                      }
                      className="w-full accent-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 block">Focus Y ({Math.round(config.zoomFocusY * 100)}%)</span>
                    <input
                      type="range"
                      min={0.15}
                      max={0.85}
                      step={0.05}
                      value={config.zoomFocusY}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, zoomFocusY: Number(e.target.value) }))
                      }
                      className="w-full accent-blue-500"
                    />
                  </div>
                </div>
              </>
            )}

            {/* 02. Fade In / Out Controls */}
            {config.presetId === 'fade-in-out' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="text-slate-400 block">Fade In ({config.fadeInSec.toFixed(1)}s)</span>
                    <input
                      type="range"
                      min={0.2}
                      max={2.5}
                      step={0.1}
                      value={config.fadeInSec}
                      onChange={(e) => updateConfigAndRegen({ fadeInSec: Number(e.target.value) })}
                      className="w-full accent-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 block">Fade Out ({config.fadeOutSec.toFixed(1)}s)</span>
                    <input
                      type="range"
                      min={0.2}
                      max={2.5}
                      step={0.1}
                      value={config.fadeOutSec}
                      onChange={(e) => updateConfigAndRegen({ fadeOutSec: Number(e.target.value) })}
                      className="w-full accent-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 block">Fade Backdrop</span>
                  <div className="grid grid-cols-4 gap-1">
                    {(['black', 'transparent', 'white', 'custom'] as KeyframeBgMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setConfig((c) => ({ ...c, bgMode: m }))}
                        className={`py-1 rounded text-[11px] font-semibold capitalize border cursor-pointer ${
                          config.bgMode === m
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m === 'transparent' ? 'Alpha' : m}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 03, 04, 05 Two-Clip Overlay Timing */}
            {activePreset.usesTwoClips && (
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Overlay Start Position</span>
                  <span className="font-mono tabular-nums">{config.overlayStartTime.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, config.duration - 2.2)}
                  step={0.1}
                  value={config.overlayStartTime}
                  onChange={(e) =>
                    updateConfigAndRegen({ overlayStartTime: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500"
                />
              </div>
            )}

            {/* 04. Linear Mask Controls */}
            {config.presetId === 'mask-transition' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Overlay Start Crop (Trim)</span>
                    <span className="font-mono tabular-nums text-amber-300">
                      {config.overlayTrimStart.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={0.1}
                    value={config.overlayTrimStart}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, overlayTrimStart: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Linear Mask Angle</span>
                    <span className="font-mono tabular-nums">{config.maskAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={5}
                    value={config.maskAngle}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, maskAngle: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                  <div className="grid grid-cols-4 gap-1 pt-0.5">
                    {[
                      { label: 'Corner ↘', deg: -45 },
                      { label: 'Corner ↙', deg: 45 },
                      { label: 'Top ↓', deg: 0 },
                      { label: 'Left →', deg: -90 },
                    ].map((a) => (
                      <button
                        key={a.label}
                        type="button"
                        onClick={() => setConfig((c) => ({ ...c, maskAngle: a.deg }))}
                        className={`py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                          config.maskAngle === a.deg
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mask Feather Softness</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(config.maskFeather * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.02}
                    max={0.85}
                    step={0.02}
                    value={config.maskFeather}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, maskFeather: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                <label className="flex items-center justify-between cursor-pointer pt-0.5">
                  <span className="text-slate-300">Show Mask Line Guide</span>
                  <input
                    type="checkbox"
                    checked={config.showMaskGuide}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, showMaskGuide: e.target.checked }))
                    }
                    className="accent-amber-500"
                  />
                </label>
              </>
            )}

            {/* 05. Ghost Flicker Transition Controls */}
            {config.presetId === 'ghost-transition' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Opacity Flicker Pulses</span>
                    <span className="font-mono tabular-nums">{config.ghostPulses}×</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={10}
                    step={1}
                    value={config.ghostPulses}
                    onChange={(e) => updateConfigAndRegen({ ghostPulses: Number(e.target.value) })}
                    className="w-full accent-purple-500"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ghost Echo Drift</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(config.ghostDrift * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.14}
                    step={0.01}
                    value={config.ghostDrift}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, ghostDrift: Number(e.target.value) }))
                    }
                    className="w-full accent-purple-500"
                  />
                </div>
              </>
            )}
          </div>
        </aside>

        {/* CENTER STAGE: Live Canvas + VN Keyframe Diamond Timeline + Inspector */}
        <section className="lg:col-span-8 xl:col-span-9 p-4 sm:p-5 flex flex-col gap-4 bg-[#070A12]">
          {/* Header Meta Line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-white">
                {activePreset.number}. {activePreset.titleEn}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-300">
                Zoom {Math.round(liveEval.zoom * 100)}%
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-300">
                Opacity {Math.round(liveEval.opacity * 100)}%
              </span>
              {config.presetId === 'mask-transition' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-amber-300">
                    Mask {Math.round(liveEval.maskPos * 100)}%
                  </span>
                </>
              )}
            </div>
            {toast && <span className="text-emerald-300 font-medium">{toast}</span>}
          </div>

          {/* Canvas Viewport */}
          <div
            className={`relative flex items-center justify-center rounded-xl border border-slate-800 overflow-hidden min-h-[300px] max-h-[450px] p-2 ${
              config.bgMode === 'transparent' ? 'checker-dark' : 'bg-slate-950'
            }`}
          >
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[420px] rounded-lg shadow-2xl object-contain"
              style={{
                aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9',
              }}
            />
          </div>

          {/* INTERACTIVE VN-STYLE MULTI-TRACK KEYFRAME TIMELINE */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            {/* Playhead Scrubber */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>{currentTime.toFixed(2)}s</span>
                <span>{config.keyframes.length} Keyframes</span>
                <span>{config.duration.toFixed(2)}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={config.duration}
                step={0.02}
                value={currentTime}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  timeRef.current = v;
                  setCurrentTime(v);
                }}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            {/* Track Bars + Diamond Keyframe Markers */}
            <div className="relative space-y-2 py-1">
              {/* Vertical Playhead Needle */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-red-500 z-20"
                style={{
                  left: `${(currentTime / Math.max(0.1, config.duration)) * 100}%`,
                }}
              />

              {/* Overlay Track B (when 2-clip transition active) */}
              {activePreset.usesTwoClips && (
                <div className="relative h-9 rounded-lg bg-slate-900 border border-slate-800 overflow-visible">
                  <div
                    className="absolute inset-y-1 rounded-md bg-emerald-600/35 border border-emerald-500/60 px-2 flex items-center text-[11px] font-semibold text-emerald-200 truncate"
                    style={{
                      left: `${(config.overlayStartTime / Math.max(0.1, config.duration)) * 100}%`,
                      right: '2px',
                    }}
                  >
                    <Film className="w-3 h-3 mr-1.5 shrink-0" />
                    <span className="truncate">
                      Overlay Clip B {config.overlayTrimStart > 0 ? `(Trim +${config.overlayTrimStart.toFixed(1)}s)` : ''}
                    </span>
                  </div>

                  {/* Keyframe Diamonds on Overlay Track */}
                  {sortedKeyframes.map((kf) => {
                    const leftPct = (kf.time / Math.max(0.1, config.duration)) * 100;
                    const isSel = selectedKf?.id === kf.id;
                    return (
                      <button
                        key={kf.id}
                        type="button"
                        onClick={() => {
                          setSelectedKfId(kf.id);
                          timeRef.current = kf.time;
                          setCurrentTime(kf.time);
                        }}
                        title={`Keyframe @ ${kf.time.toFixed(2)}s`}
                        style={{ left: `${leftPct}%` }}
                        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 p-0.5 transition-transform cursor-pointer ${
                          isSel ? 'scale-125 text-amber-300' : 'text-amber-400/90 hover:scale-110'
                        }`}
                      >
                        <Diamond className="w-4 h-4 fill-current" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Main Track A */}
              <div className="relative h-9 rounded-lg bg-slate-900 border border-slate-800 overflow-visible">
                <div className="absolute inset-1 rounded-md bg-blue-600/30 border border-blue-500/50 px-2 flex items-center text-[11px] font-semibold text-blue-200 truncate">
                  <Film className="w-3 h-3 mr-1.5 shrink-0" />
                  <span className="truncate">Main Track · Clip A</span>
                </div>

                {/* Keyframe Diamonds on Main Track for single-clip presets */}
                {!activePreset.usesTwoClips &&
                  sortedKeyframes.map((kf) => {
                    const leftPct = (kf.time / Math.max(0.1, config.duration)) * 100;
                    const isSel = selectedKf?.id === kf.id;
                    return (
                      <button
                        key={kf.id}
                        type="button"
                        onClick={() => {
                          setSelectedKfId(kf.id);
                          timeRef.current = kf.time;
                          setCurrentTime(kf.time);
                        }}
                        title={`Keyframe @ ${kf.time.toFixed(2)}s`}
                        style={{ left: `${leftPct}%` }}
                        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 p-0.5 transition-transform cursor-pointer ${
                          isSel ? 'scale-125 text-amber-300' : 'text-amber-400/90 hover:scale-110'
                        }`}
                      >
                        <Diamond className="w-4 h-4 fill-current" />
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Selected Keyframe Inspector Strip */}
            {selectedKf && (
              <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                    <Diamond className="w-3.5 h-3.5 fill-current" />
                    <span>Selected Keyframe</span>
                  </span>

                  <label className="inline-flex items-center gap-1.5">
                    <span className="text-slate-400">Time</span>
                    <input
                      type="number"
                      min={0}
                      max={config.duration}
                      step={0.1}
                      value={selectedKf.time}
                      onChange={(e) =>
                        handleUpdateKeyframe(selectedKf.id, {
                          time: Math.max(0, Math.min(config.duration, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100"
                    />
                  </label>

                  {config.presetId === 'smooth-zoom' && (
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-slate-400">Zoom %</span>
                      <input
                        type="number"
                        min={100}
                        max={260}
                        step={5}
                        value={Math.round(selectedKf.zoom * 100)}
                        onChange={(e) =>
                          handleUpdateKeyframe(selectedKf.id, {
                            zoom: Math.max(1, Math.min(2.6, (Number(e.target.value) || 100) / 100)),
                          })
                        }
                        className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100"
                      />
                    </label>
                  )}

                  {(config.presetId === 'fade-in-out' ||
                    config.presetId === 'seamless-transition' ||
                    config.presetId === 'ghost-transition') && (
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-slate-400">Opacity %</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(selectedKf.opacity * 100)}
                        onChange={(e) =>
                          handleUpdateKeyframe(selectedKf.id, {
                            opacity: Math.max(0, Math.min(1, (Number(e.target.value) || 0) / 100)),
                          })
                        }
                        className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100"
                      />
                    </label>
                  )}

                  {config.presetId === 'mask-transition' && (
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-slate-400">Mask Pos %</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(selectedKf.maskPos * 100)}
                        onChange={(e) =>
                          handleUpdateKeyframe(selectedKf.id, {
                            maskPos: Math.max(0, Math.min(1, (Number(e.target.value) || 0) / 100)),
                          })
                        }
                        className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100"
                      />
                    </label>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAddKeyframeAtPlayhead}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Keyframe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteKeyframe(selectedKf.id)}
                    className="p-1.5 rounded-md bg-slate-900 hover:bg-red-950/80 border border-slate-800 text-slate-400 hover:text-red-300 cursor-pointer"
                    title="Delete selected keyframe"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Transport & Export Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  timeRef.current = 0;
                  setCurrentTime(0);
                  setIsPlaying(true);
                  playingRef.current = true;
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPng}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Export PNG</span>
              </button>

              <button
                type="button"
                onClick={handleExportVideo}
                disabled={exportPct !== null}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {exportPct !== null ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Recording {exportPct}%</span>
                  </>
                ) : (
                  <>
                    <Video className="w-3.5 h-3.5" />
                    <span>Export Video</span>
                    <Download className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              {onSendToMaster && (
                <button
                  type="button"
                  onClick={handleSendToMaster}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Add to Master Timeline</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
