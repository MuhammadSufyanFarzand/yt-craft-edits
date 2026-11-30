import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  Contrast,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BwMediaSource,
  BwVideoExportResult,
  exportBwConvertedVideo,
  exportBwImageBlob,
  renderBwConverterFrame,
  syncBwVideoElement,
} from '../../lib/bwConverterEngine';
import { CopySet, Lang } from '../../lib/i18n';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  BW_PRESETS,
  BwConverterConfig,
  BwImageExportFormat,
  BwPreset,
  BwToneMode,
  createDefaultBwConverterConfig,
} from '../../types/bwConverter';
import { MasterClipDraft } from '../../types/masterStudio';

interface BwConverterStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

type LeftTab = 'presets' | 'tone' | 'channels';
type LoadedMediaKind = 'demo' | 'video' | 'image';

const DEMO_DURATION_SEC = 10;

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function BwConverterStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: BwConverterStudioProps) {
  const isUr = lang === 'ur';

  const [config, setConfig] = useState<BwConverterConfig>(() => createDefaultBwConverterConfig());
  const [leftTab, setLeftTab] = useState<LeftTab>('presets');

  const [mediaKind, setMediaKind] = useState<LoadedMediaKind>('demo');
  const [mediaEl, setMediaEl] = useState<BwMediaSource>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });
  const [durationSec, setDurationSec] = useState<number>(DEMO_DURATION_SEC);

  const [compareSplit, setCompareSplit] = useState<boolean>(true);
  const [splitRatio, setSplitRatio] = useState<number>(0.42);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [isDropActive, setIsDropActive] = useState<boolean>(false);

  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);

  const [exportingPct, setExportingPct] = useState<number | null>(null);
  const [exportingImage, setExportingImage] = useState<boolean>(false);
  const [videoResult, setVideoResult] = useState<BwVideoExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // Preview canvas dimensions (capped to 960px on longest side for ultra-responsive 60fps pixel grading)
  const previewDims = useMemo(() => {
    const maxPreview = 960;
    const scale = Math.min(1, maxPreview / Math.max(naturalDims.w, naturalDims.h));
    return {
      w: Math.max(2, Math.round(naturalDims.w * scale) & ~1),
      h: Math.max(2, Math.round(naturalDims.h * scale) & ~1),
    };
  }, [naturalDims]);

  // Clean up previous video element on unmount or media swap
  useEffect(() => {
    return () => {
      if (mediaEl instanceof HTMLVideoElement) {
        mediaEl.pause();
      }
    };
  }, [mediaEl]);

  // Keep HTMLVideoElement audio mute state synced
  useEffect(() => {
    if (mediaEl instanceof HTMLVideoElement) {
      mediaEl.muted = muted;
    }
  }, [mediaEl, muted]);

  // Playback loop for Video or Demo scene
  useEffect(() => {
    if (mediaKind === 'image') return;
    if (!isPlaying) {
      syncBwVideoElement(mediaEl, currentTime, false);
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= durationSec) {
          if (loop) return 0;
          setIsPlaying(false);
          return durationSec;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, mediaKind, durationSec, loop, mediaEl]);

  // Live pixel conversion canvas render pass
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== previewDims.w || canvas.height !== previewDims.h) {
      canvas.width = previewDims.w;
      canvas.height = previewDims.h;
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    if (mediaKind === 'video') {
      syncBwVideoElement(mediaEl, currentTime, isPlaying);
    }

    renderBwConverterFrame(ctx, previewDims.w, previewDims.h, config, currentTime, {
      media: mediaEl,
      compareSplit,
      splitRatio,
      isRecording: false,
    });
  }, [config, currentTime, previewDims, mediaEl, mediaKind, compareSplit, splitRatio, isPlaying]);

  const loadFile = useCallback((file: File) => {
    setExportError(null);
    setVideoResult(null);

    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        setMediaEl(img);
        setMediaUrl(url);
        setFileName(file.name);
        setMediaKind('image');
        setNaturalDims({ w: img.naturalWidth || 1280, h: img.naturalHeight || 720 });
        setDurationSec(6);
        setCurrentTime(0);
        setIsPlaying(false);
      };
      img.onerror = () => {
        setExportError('Failed to load this image file.');
      };
      img.src = url;
      return;
    }

    if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.src = url;
      vid.playsInline = true;
      vid.preload = 'auto';
      vid.crossOrigin = 'anonymous';
      vid.onloadeddata = () => {
        const dur =
          Number.isFinite(vid.duration) && vid.duration > 0.2 ? vid.duration : 10;
        setMediaEl(vid);
        setMediaUrl(url);
        setFileName(file.name);
        setMediaKind('video');
        setNaturalDims({ w: vid.videoWidth || 1280, h: vid.videoHeight || 720 });
        setDurationSec(dur);
        setCurrentTime(0);
        setIsPlaying(true);
      };
      vid.onerror = () => {
        setExportError('Failed to load this video file. Please try MP4, WebM, or MOV.');
      };
      vid.load();
    }
  }, []);

  const resetToDemo = useCallback(() => {
    if (mediaEl instanceof HTMLVideoElement) mediaEl.pause();
    setMediaEl(null);
    setMediaUrl(null);
    setFileName(null);
    setMediaKind('demo');
    setNaturalDims({ w: 1280, h: 720 });
    setDurationSec(DEMO_DURATION_SEC);
    setCurrentTime(0);
    setIsPlaying(true);
    setVideoResult(null);
    setExportError(null);
  }, [mediaEl]);

  const applyPreset = (preset: BwPreset) => {
    setConfig((prev) => ({
      ...prev,
      filmGateBorder: false,
      softFocus: 0,
      scratches: 0,
      projectorFlicker: 0,
      presetId: preset.id,
      ...preset.patch,
    }));
  };

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0.05, 0.95);
    setSplitRatio(ratio);
  }, []);

  const handleExportImage = async () => {
    if (exportingImage) return;
    setExportError(null);
    setExportingImage(true);
    try {
      const res = await exportBwImageBlob(config, mediaEl, currentTime);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Image conversion failed.');
    } finally {
      setExportingImage(false);
    }
  };

  const handleExportVideo = async () => {
    if (exportingPct !== null) return;
    setExportError(null);
    setVideoResult(null);
    setIsPlaying(false);
    setExportingPct(1);

    try {
      const exportDur = mediaKind === 'image' ? 5 : durationSec;
      const result = await exportBwConvertedVideo(
        config,
        mediaEl,
        mediaUrl,
        exportDur,
        (pct) => setExportingPct(pct)
      );
      setVideoResult(result);
      downloadBlob(result.blob, result.filename);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Video conversion failed.');
    } finally {
      setExportingPct(null);
    }
  };

  const handleSendToMaster = () => {
    if (!onSendToMaster) return;
    onSendToMaster({
      name: fileName
        ? `${isUr ? 'بلیک اینڈ وائٹ' : 'B&W'} · ${fileName.slice(0, 18)}`
        : isUr
          ? 'بلیک، وائٹ اور گرے کلپ'
          : 'Black, White & Gray Clip',
      toolId: 'bw-converter',
      duration: mediaKind === 'image' ? 6 : Math.min(300, Math.max(2, durationSec)),
      defaultTransparentBg: false,
      defaultScale: 1,
      defaultX: 0.5,
      defaultY: 0.5,
      payload: {
        kind: 'bw-converter',
        config: { ...config },
        media: mediaEl,
      },
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* ==================== TOP HEADER BAR ==================== */}
      <div className="px-4 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Contrast className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
              {isUr
                ? 'بلیک، وائٹ اور گرے ویڈیو و امیج کنورٹر اسٹوڈیو'
                : 'Black, White & Gray Video & Image Converter'}
            </h1>
            <p className="text-[11px] text-slate-500 leading-tight truncate">
              {isUr
                ? 'کسی بھی ویڈیو یا تصویر کو بلیک، وائٹ اور گرے فارمیٹ میں تبدیل کریں — لائیو موازنہ اور فوری ڈاؤن لوڈ'
                : 'Convert any video or image into black, white, and gray monochrome with live split comparison'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Hidden file inputs */}
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadFile(f);
              e.target.value = '';
            }}
          />
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadFile(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>{isUr ? 'ویڈیو اپ لوڈ' : 'Upload Video'}</span>
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{isUr ? 'امیج اپ لوڈ' : 'Upload Image'}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeLang(lang === 'en' ? 'ur' : 'en')}
            className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'en' ? 'اردو' : 'EN'}
          </button>

          {onSendToMaster && (
            <button
              type="button"
              onClick={handleSendToMaster}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.msSendToTimeline}</span>
            </button>
          )}

          {/* Export Full-Res B&W Image */}
          <button
            type="button"
            disabled={exportingImage}
            onClick={handleExportImage}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mediaKind === 'image'
                ? 'text-white bg-blue-600 hover:bg-blue-700'
                : 'text-slate-800 bg-white border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {exportingImage ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>
              {mediaKind === 'image'
                ? isUr
                  ? `B&W امیج ڈاؤن لوڈ (${config.imageFormat.toUpperCase()})`
                  : `Download B&W ${config.imageFormat.toUpperCase()}`
                : isUr
                  ? 'فریم امیج'
                  : 'Save Frame'}
            </span>
          </button>

          {/* Convert & Export B&W Video */}
          {mediaKind !== 'image' && (
            <button
              type="button"
              disabled={exportingPct !== null}
              onClick={handleExportVideo}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportingPct !== null ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="tabular-nums">{exportingPct}%</span>
                </>
              ) : (
                <>
                  <Film className="w-3.5 h-3.5" />
                  <span>{isUr ? 'B&W ویڈیو ڈاؤن لوڈ' : 'Export B&W Video'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* ==================== MAIN 2-COLUMN WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[660px]">
        {/* LEFT SIDEBAR: PRESETS, TONE & CHANNELS */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-e border-slate-200 bg-slate-50/70 flex flex-col">
          <div className="grid grid-cols-3 border-b border-slate-200 bg-white">
            {(
              [
                { id: 'presets', en: 'Styles', ur: 'اسٹائلز', Icon: Sparkles },
                { id: 'tone', en: 'Tone & Gray', ur: 'بلیک و گرے', Icon: Sliders },
                { id: 'channels', en: 'Channels', ur: 'چینلز و آؤٹ پٹ', Icon: Contrast },
              ] as const
            ).map(({ id, en, ur, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLeftTab(id)}
                className={`py-2.5 px-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  leftTab === id
                    ? 'border-blue-600 text-blue-600 bg-blue-50/40'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isUr ? ur : en}</span>
              </button>
            ))}
          </div>

          <div className="p-4 space-y-5 overflow-y-auto max-h-[700px]">
            {/* ---------------- TAB 1: MONOCHROME STYLES & PRESETS ---------------- */}
            {leftTab === 'presets' && (
              <>
                {/* Core Format Selector: Grayscale vs 3-Tone Black/White/Gray vs Pure 2-Tone B&W */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {isUr ? 'بلیک، وائٹ اور گرے موڈ' : 'Monochrome Format'}
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-200/75">
                    {(
                      [
                        { id: 'grayscale' as BwToneMode, en: 'Grayscale', ur: 'گرے اسکیل' },
                        { id: 'tritone-bwg' as BwToneMode, en: '3-Tone B/W/G', ur: '3-ٹون B/W/G' },
                        { id: 'pure-bw' as BwToneMode, en: 'Pure B&W', ur: 'خالص B&W' },
                      ] as const
                    ).map((m) => {
                      const active = config.toneMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, toneMode: m.id }))}
                          className={`py-1.5 px-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white shadow-2xs'
                              : 'text-slate-700 hover:text-slate-950'
                          }`}
                        >
                          {isUr ? m.ur : m.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 9 Monochrome Presets */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {isUr ? '9 بلیک، وائٹ اور گرے پری سیٹس' : '9 Monochrome Presets'}
                  </span>

                  <div className="space-y-2">
                    {BW_PRESETS.map((preset) => {
                      const active = config.presetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className={`w-full p-2.5 rounded-xl border text-start transition-colors flex items-start gap-3 cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {/* 3-tone swatch bar: Black / Gray / White */}
                          <div className="flex flex-col w-5 h-10 rounded-md overflow-hidden border border-slate-400/40 shrink-0 mt-0.5">
                            <span className="flex-1" style={{ backgroundColor: preset.swatches[0] }} />
                            <span className="flex-1" style={{ backgroundColor: preset.swatches[1] }} />
                            <span className="flex-1" style={{ backgroundColor: preset.swatches[2] }} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold leading-snug">
                              {isUr ? preset.nameUr : preset.nameEn}
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 leading-snug ${
                                active ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              {isUr ? preset.descUr : preset.descEn}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* ---------------- TAB 2: TONE, BLACKS, GRAYS & WHITES ---------------- */}
            {leftTab === 'tone' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {isUr ? 'بلیک، وائٹ اور گرے بیلنس' : 'Black, White & Gray Levels'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfig(createDefaultBwConverterConfig())}
                      className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      {isUr ? 'ری سیٹ' : 'Reset'}
                    </button>
                  </div>

                  {/* B&W Intensity */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'بلیک اینڈ وائٹ شدت' : 'B&W Strength'}</span>
                      <span className="tabular-nums text-blue-600">{config.intensity}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={config.intensity}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, intensity: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  {/* Brightness */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'برائٹنس (روشنی)' : 'Brightness'}</span>
                      <span className="tabular-nums text-slate-900">{config.brightness}</span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      step={1}
                      value={config.brightness}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  {/* Contrast */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'کنٹراسٹ' : 'Contrast'}</span>
                      <span className="tabular-nums text-slate-900">{config.contrast}</span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={100}
                      step={1}
                      value={config.contrast}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  {/* Pure Blacks */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'بلیک پوائنٹ (سیاہی)' : 'Blacks / Shadows'}</span>
                      <span className="tabular-nums text-slate-900">{config.blacks}</span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={config.blacks}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, blacks: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  {/* Mid-Gray Gamma */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'مڈ گرے ٹون (Gray)' : 'Midtone Gray'}</span>
                      <span className="tabular-nums text-slate-900">
                        {config.midGrayGamma.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.8}
                      step={0.02}
                      value={config.midGrayGamma}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, midGrayGamma: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  {/* Pure Whites */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'وائٹ پوائنٹ (سفیدی)' : 'Whites / Highlights'}</span>
                      <span className="tabular-nums text-slate-900">{config.whites}</span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={config.whites}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, whites: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>
                </div>

                {/* Dedicated Threshold Controls for 3-Tone (Black/White/Gray) & 2-Tone Pure B&W */}
                {config.toneMode !== 'grayscale' && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      {config.toneMode === 'tritone-bwg'
                        ? isUr
                          ? '3-ٹون کٹ آف (بلیک / گرے / وائٹ)'
                          : '3-Tone Black / Gray / White Cutoffs'
                        : isUr
                          ? 'خالص بلیک اینڈ وائٹ تھریش ہولڈ'
                          : 'Pure Black & White Threshold'}
                    </span>

                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                        <span>{isUr ? 'بلیک کٹ آف' : 'Black Cutoff'}</span>
                        <span className="tabular-nums">{config.blackThreshold}</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={220}
                        step={1}
                        value={config.blackThreshold}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            blackThreshold: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-slate-900"
                      />
                    </div>

                    {config.toneMode === 'tritone-bwg' && (
                      <>
                        <div>
                          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                            <span>{isUr ? 'وائٹ کٹ آف' : 'White Cutoff'}</span>
                            <span className="tabular-nums">{config.whiteThreshold}</span>
                          </div>
                          <input
                            type="range"
                            min={60}
                            max={245}
                            step={1}
                            value={config.whiteThreshold}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                whiteThreshold: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-slate-900"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                            <span>{isUr ? 'گرے شیڈ لیول' : 'Gray Shade Brightness'}</span>
                            <span className="tabular-nums">{config.midGrayLevel}</span>
                          </div>
                          <input
                            type="range"
                            min={60}
                            max={200}
                            step={1}
                            value={config.midGrayLevel}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                midGrayLevel: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-slate-900"
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                        <span>{isUr ? 'کناروں کی نرمی' : 'Edge Softness'}</span>
                        <span className="tabular-nums">{config.thresholdSoftness}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={40}
                        step={1}
                        value={config.thresholdSoftness}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            thresholdSoftness: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-slate-900"
                      />
                    </div>
                  </div>
                )}

                {/* Film Grain, Vignette & Vintage Film Gate Frame */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {isUr ? 'آرکائیو فلم فریم اور ٹیکسچر' : 'Archival Film Frame & Texture'}
                  </span>

                  <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <span>
                      {isUr ? 'پرانی فلم کا راؤنڈڈ بلیک فریم' : 'Rounded 16mm Black Film Frame'}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.filmGateBorder}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, filmGateBorder: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-slate-900"
                    />
                  </label>

                  {config.filmGateBorder && (
                    <>
                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                          <span>{isUr ? 'فریم بارڈر چوڑائی' : 'Frame Border Width'}</span>
                          <span className="tabular-nums">{config.filmGateWidth}%</span>
                        </div>
                        <input
                          type="range"
                          min={3}
                          max={18}
                          step={1}
                          value={config.filmGateWidth}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              filmGateWidth: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-slate-900"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                          <span>{isUr ? 'کونوں کی گولائی' : 'Corner Roundness'}</span>
                          <span className="tabular-nums">{config.filmGateRadius}px</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={90}
                          step={2}
                          value={config.filmGateRadius}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              filmGateRadius: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-slate-900"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'پرانے لینس کی نرمی (Soft Focus)' : 'Vintage Lens Softness'}</span>
                      <span className="tabular-nums">{config.softFocus.toFixed(1)}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={3.0}
                      step={0.1}
                      value={config.softFocus}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, softFocus: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'فلم اسکریچز اور ڈسٹ' : 'Film Scratches & Dust'}</span>
                      <span className="tabular-nums">{config.scratches}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={config.scratches}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, scratches: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'پروجیکٹر فلکر اور ہلکا شیک' : 'Projector Flicker & Weave'}</span>
                      <span className="tabular-nums">{config.projectorFlicker}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={config.projectorFlicker}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          projectorFlicker: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'فلم گرین' : 'Analog Film Grain'}</span>
                      <span className="tabular-nums">{config.grain}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={45}
                      step={1}
                      value={config.grain}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, grain: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'سائیڈ وِنییٹ' : 'Darkroom Vignette'}</span>
                      <span className="tabular-nums">{config.vignette}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={70}
                      step={1}
                      value={config.vignette}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, vignette: Number(e.target.value) }))
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- TAB 3: RGB CHANNEL MIXER & EXPORT SETTINGS ---------------- */}
            {leftTab === 'channels' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {isUr ? 'کلر چینل مکس (بلیک اینڈ وائٹ وزن)' : 'Color Channel Luminance Mix'}
                  </span>

                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: 'Rec.709', r: 22, g: 71, b: 7 },
                      { label: 'Red Filter', r: 78, g: 20, b: 2 },
                      { label: 'Green Filter', r: 15, g: 78, b: 7 },
                      { label: 'Blue Filter', r: 10, g: 25, b: 65 },
                    ].map((mix) => (
                      <button
                        key={mix.label}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            redWeight: mix.r,
                            greenWeight: mix.g,
                            blueWeight: mix.b,
                          }))
                        }
                        className="px-2 py-1.5 text-[11px] font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md text-slate-700 cursor-pointer"
                      >
                        {mix.label}
                      </button>
                    ))}
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-red-700 mb-1">
                      <span>{isUr ? 'ریڈ چینل (Red)' : 'Red Channel'}</span>
                      <span className="tabular-nums">{config.redWeight}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={config.redWeight}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, redWeight: Number(e.target.value) }))
                      }
                      className="w-full accent-red-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-emerald-700 mb-1">
                      <span>{isUr ? 'گرین چینل (Green)' : 'Green Channel'}</span>
                      <span className="tabular-nums">{config.greenWeight}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={config.greenWeight}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, greenWeight: Number(e.target.value) }))
                      }
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-blue-700 mb-1">
                      <span>{isUr ? 'بلو چینل (Blue)' : 'Blue Channel'}</span>
                      <span className="tabular-nums">{config.blueWeight}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={config.blueWeight}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, blueWeight: Number(e.target.value) }))
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>

                {/* Output Settings */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {isUr ? 'ایکسپورٹ سیٹنگز' : 'Export Options'}
                  </span>

                  <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <span>
                      {isUr ? 'ویڈیو کا اوریجنل آڈیو برقرار رکھیں' : 'Keep original video audio'}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.keepVideoAudio}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, keepVideoAudio: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      {isUr ? 'ویڈیو ایکسپورٹ کوالٹی' : 'Video Export Quality'}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'hd', en: 'HD (Up to 1280p)', ur: 'ایچ ڈی (HD)' },
                          { id: 'balanced', en: 'Fast (960p)', ur: 'فاسٹ (960p)' },
                        ] as const
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, videoExportQuality: q.id }))
                          }
                          className={`py-1.5 px-2 rounded-md border text-[11px] font-semibold cursor-pointer ${
                            config.videoExportQuality === q.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {isUr ? q.ur : q.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      {isUr ? 'امیج ڈاؤن لوڈ فارمیٹ' : 'Image Download Format'}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['png', 'jpg', 'webp'] as BwImageExportFormat[]).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, imageFormat: fmt }))}
                          className={`py-1.5 rounded-md border text-[11px] font-bold uppercase cursor-pointer ${
                            config.imageFormat === fmt
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ==================== RIGHT DARKROOM STAGE ==================== */}
        <div
          className={`lg:col-span-8 xl:col-span-9 flex flex-col bg-[#09090B] transition-colors ${
            isDropActive ? 'ring-2 ring-inset ring-blue-500 bg-slate-900' : ''
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDropActive(true);
          }}
          onDragLeave={() => setIsDropActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDropActive(false);
            const f = e.dataTransfer.files?.[0];
            if (f) loadFile(f);
          }}
        >
          {/* Stage Top Bar: Split Compare Toggle & Loaded File Metadata */}
          <div className="px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareSplit((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  compareSplit
                    ? 'bg-white text-zinc-950 border-white'
                    : 'bg-zinc-800 text-zinc-200 border-zinc-700 hover:border-zinc-500'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>
                  {compareSplit
                    ? isUr
                      ? 'اوریجنل بمقابلہ B&W (آن)'
                      : 'Before / After Split (On)'
                    : isUr
                      ? 'فل بلیک اینڈ وائٹ ویو'
                      : 'Full B&W View'}
                </span>
              </button>

              {mediaKind !== 'demo' && (
                <button
                  type="button"
                  onClick={resetToDemo}
                  className="px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isUr ? 'ڈیمو پر واپس جائیں' : 'Reset to Demo'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-mono tabular-nums">
              <span className="truncate max-w-[200px] text-zinc-200 font-sans font-medium">
                {fileName ?? (isUr ? 'رنگین ڈیمو سین (ویڈیو یا امیج ڈراپ کریں)' : 'Color Demo Scene (Drop Video or Image)')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {naturalDims.w}×{naturalDims.h}
              </span>
              <span aria-hidden="true">·</span>
              <span className="uppercase">{mediaKind}</span>
            </div>
          </div>

          {/* Interactive Preview Canvas */}
          <div className="flex-1 p-4 sm:p-6 flex flex-col items-center justify-center relative min-h-[420px]">
            <div className="relative max-w-full max-h-[540px] flex items-center justify-center">
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  if (!compareSplit) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setIsDraggingSplit(true);
                  updateSplitFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (!compareSplit || !isDraggingSplit) return;
                  updateSplitFromClientX(e.clientX);
                }}
                onPointerUp={(e) => {
                  if (!isDraggingSplit) return;
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  setIsDraggingSplit(false);
                }}
                className={`max-w-full max-h-[520px] w-auto h-auto rounded-xl border border-zinc-800 shadow-2xl touch-none select-none ${
                  compareSplit ? 'cursor-ew-resize' : 'cursor-default'
                }`}
              />

              {/* Subtle Top Corner Labels during Split Compare */}
              {compareSplit && (
                <>
                  <div className="pointer-events-none absolute top-3 start-3 px-2 py-0.5 rounded bg-black/70 text-[10px] font-semibold text-white tracking-wide">
                    {isUr ? 'اوریجنل رنگ' : 'Original'}
                  </div>
                  <div className="pointer-events-none absolute top-3 end-3 px-2 py-0.5 rounded bg-black/70 text-[10px] font-semibold text-white tracking-wide">
                    {isUr ? 'بلیک، وائٹ اور گرے' : 'Black, White & Gray'}
                  </div>
                </>
              )}
            </div>

            {mediaKind === 'demo' && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400">
                <Upload className="w-3.5 h-3.5 text-zinc-300" />
                <span>
                  {isUr
                    ? 'کوئی بھی ویڈیو یا تصویر یہاں ڈراپ کریں یا اوپر سے اپ لوڈ کریں'
                    : 'Drag and drop any Video or Image here, or use the Upload buttons above'}
                </span>
              </div>
            )}
          </div>

          {/* Export Status Banners */}
          {exportError && (
            <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-red-950/80 border border-red-700 text-xs text-red-200 flex items-center justify-between gap-2">
              <span>{exportError}</span>
              <button
                type="button"
                onClick={() => setExportError(null)}
                className="text-red-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {videoResult && (
            <div className="mx-4 mb-2 px-3.5 py-2.5 rounded-lg bg-emerald-950/80 border border-emerald-700 text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {isUr
                    ? `بلیک، وائٹ اور گرے ویڈیو تیار ہے (${videoResult.durationSec}s · ${formatBytes(videoResult.blob.size)})`
                    : `Black, White & Gray video ready (${videoResult.durationSec}s · ${formatBytes(videoResult.blob.size)}${videoResult.hasAudio ? ' · Audio preserved' : ''})`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadBlob(videoResult.blob, videoResult.filename)}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-md cursor-pointer"
                >
                  {isUr ? 'دوبارہ ڈاؤن لوڈ' : 'Download Again'}
                </button>
                <button
                  type="button"
                  onClick={() => setVideoResult(null)}
                  className="text-emerald-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ==================== BOTTOM TRANSPORT / IMAGE ACTION BAR ==================== */}
          <div className="px-4 py-3 bg-zinc-900 border-t border-zinc-800">
            {mediaKind === 'image' ? (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-300">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-zinc-400" />
                  <span>
                    {isUr
                      ? `مکمل ریزولیوشن امیج کنورژن: ${naturalDims.w}×${naturalDims.h} px`
                      : `Full-resolution image ready: ${naturalDims.w}×${naturalDims.h} px`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(['png', 'jpg', 'webp'] as BwImageExportFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, imageFormat: fmt }))}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase cursor-pointer ${
                        config.imageFormat === fmt
                          ? 'bg-white text-zinc-950'
                          : 'bg-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleExportImage}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isUr ? 'امیج محفوظ کریں' : 'Download Image'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && currentTime >= durationSec - 0.08) {
                      setCurrentTime(0);
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'پلے' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentTime(0)}
                  title={isUr ? 'شروع سے' : 'Restart'}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                {mediaKind === 'video' && (
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    title={muted ? 'Unmute' : 'Mute'}
                    className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setLoop((v) => !v)}
                  title={isUr ? 'لوپ' : 'Loop'}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    loop
                      ? 'bg-blue-600/25 text-blue-400 border border-blue-500/40'
                      : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                </button>

                <input
                  type="range"
                  min={0}
                  max={durationSec}
                  step={0.02}
                  value={currentTime}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setCurrentTime(Number(e.target.value));
                  }}
                  className="flex-1 min-w-[140px] accent-white"
                />

                <span className="text-xs font-mono tabular-nums text-zinc-300 shrink-0">
                  {formatTime(currentTime)} / {formatTime(durationSec)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
