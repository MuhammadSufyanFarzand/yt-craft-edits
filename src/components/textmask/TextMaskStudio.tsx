import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Crosshair,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  evaluateTextMaskProgress,
  getTextMaskCanvasSize,
  recordTextMaskVideo,
  renderTextMaskFrame,
  syncTextMaskVideo,
  TextMaskMediaSource,
} from '../../lib/textMaskEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { MasterClipDraft } from '../../types/masterStudio';
import {
  createDefaultTextMaskConfig,
  TEXT_MASK_DEMO_SCENES,
  TEXT_MASK_FONT_OPTIONS,
  TEXT_MASK_PRESETS,
  TextMaskAspect,
  TextMaskBgMode,
  TextMaskConfig,
  TextMaskEasing,
  TextMaskMode,
} from '../../types/textMask';

interface TextMaskStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

type LeftTab = 'content' | 'motion' | 'style';

const BG_SWATCHES = ['#05070E', '#0F172A', '#FFFFFF', '#18181B', '#1E1B4B', '#7C2D12'];

export function TextMaskStudio({ lang, copy, onSendToMaster }: TextMaskStudioProps) {
  const isUr = lang === 'ur';
  const [config, setConfig] = useState<TextMaskConfig>(() => createDefaultTextMaskConfig('16:9'));
  const [leftTab, setLeftTab] = useState<LeftTab>('content');

  // Uploaded image or video inside the text mask
  const [media, setMedia] = useState<TextMaskMediaSource>(null);
  const [mediaName, setMediaName] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<'image' | 'video' | null>(null);
  const mediaUrlRef = useRef<string | null>(null);

  // Playback & timeline state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loop, setLoop] = useState<boolean>(true);
  const [showCrosshair, setShowCrosshair] = useState<boolean>(false);
  const [exportPct, setExportPct] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [fontReadyTick, setFontReadyTick] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { width: canvasW, height: canvasH } = getTextMaskCanvasSize(config.aspect);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (mediaUrlRef.current) URL.revokeObjectURL(mediaUrlRef.current);
    };
  }, []);

  const updateConfig = useCallback((patch: Partial<TextMaskConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= config.duration) {
          if (loop) return 0;
          setIsPlaying(false);
          return config.duration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, config.duration, loop]);

  // Ensure Canvas2D repaints immediately as soon as selected Google Fonts finish loading
  useEffect(() => {
    let alive = true;
    const fontsApi = document.fonts;
    if (!fontsApi) return;

    const mainOpt = TEXT_MASK_FONT_OPTIONS.find((f) => f.id === config.fontFamily);
    const subOpt = TEXT_MASK_FONT_OPTIONS.find((f) => f.id === config.subtitleFontFamily);
    const loads: Array<Promise<FontFace[]>> = [];
    if (mainOpt) loads.push(fontsApi.load(`${mainOpt.weight} 48px "${mainOpt.loadFamily}"`));
    if (subOpt) loads.push(fontsApi.load(`${subOpt.weight} 28px "${subOpt.loadFamily}"`));

    Promise.allSettled([fontsApi.ready, ...loads]).then(() => {
      if (alive) setFontReadyTick((n) => n + 1);
    });
    return () => {
      alive = false;
    };
  }, [config.fontFamily, config.subtitleFontFamily]);

  // Paint live canvas frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    syncTextMaskVideo(media, currentTime, isPlaying);
    renderTextMaskFrame(ctx, canvasW, canvasH, config, currentTime, {
      media,
      isRecording: false,
      showFocusCrosshair: showCrosshair || !config.autoFocusInk,
    });
  }, [config, currentTime, canvasW, canvasH, media, isPlaying, showCrosshair, fontReadyTick]);

  const handleMediaUpload = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      const isVid = file.type.startsWith('video/');
      const isImg = file.type.startsWith('image/');
      if (!isImg && !isVid) {
        showToast(isUr ? 'صرف امیج یا ویڈیو فائل منتخب کریں' : 'Please select an image or video file');
        return;
      }

      if (mediaUrlRef.current) {
        URL.revokeObjectURL(mediaUrlRef.current);
        mediaUrlRef.current = null;
      }
      const url = URL.createObjectURL(file);
      mediaUrlRef.current = url;

      if (isImg) {
        const img = new Image();
        img.onload = () => {
          setMedia(img);
          setMediaName(file.name);
          setMediaKind('image');
          setCurrentTime(0);
          setIsPlaying(true);
          showToast(isUr ? 'امیج ٹیکسٹ کے اندر سیٹ ہو گئی!' : 'Image loaded inside text mask!');
        };
        img.src = url;
      } else {
        const video = document.createElement('video');
        video.src = url;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.onloadedmetadata = () => {
          setMedia(video);
          setMediaName(file.name);
          setMediaKind('video');
          setCurrentTime(0);
          setIsPlaying(true);
          showToast(isUr ? 'ویڈیو ٹیکسٹ کے اندر سیٹ ہو گئی!' : 'Video loaded inside text mask!');
        };
      }
    },
    [isUr, showToast]
  );

  const handleClearMedia = () => {
    if (media instanceof HTMLVideoElement) media.pause();
    if (mediaUrlRef.current) {
      URL.revokeObjectURL(mediaUrlRef.current);
      mediaUrlRef.current = null;
    }
    setMedia(null);
    setMediaName(null);
    setMediaKind(null);
  };

  // Click on canvas to set exact custom zoom focus point onto any letter
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0.15, Math.min(0.85, (e.clientY - rect.top) / Math.max(1, rect.height)));
    updateConfig({
      autoFocusInk: false,
      focusX: Number(nx.toFixed(3)),
      focusY: Number(ny.toFixed(3)),
    });
    setShowCrosshair(true);
    showToast(
      isUr
        ? 'زوم فوکس پوائنٹ سیٹ ہو گیا (اب اسی لیٹر کے اندر سے زوم ہوگا)'
        : 'Zoom target locked to clicked letter!'
    );
  };

  const handleExportPng = () => {
    const off = document.createElement('canvas');
    off.width = canvasW;
    off.height = canvasH;
    const ctx = off.getContext('2d', { alpha: true });
    if (!ctx) return;
    renderTextMaskFrame(ctx, canvasW, canvasH, config, currentTime, {
      media,
      isRecording: true,
      showFocusCrosshair: false,
    });
    off.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `text-zoom-${(config.text || 'frame').replace(/\s+/g, '-').toLowerCase()}.png`);
      showToast(isUr ? 'PNG فریم ڈاؤن لوڈ ہو گیا!' : 'PNG frame downloaded!');
    }, 'image/png');
  };

  const handleExportVideo = async () => {
    if (exportPct !== null) return;
    setIsPlaying(false);
    setExportPct(1);
    try {
      const { blob, filename } = await recordTextMaskVideo(config, {
        media,
        onProgress: (p) => setExportPct(p),
      });
      downloadBlob(blob, filename);
      showToast(isUr ? 'ویڈیو ایکسپورٹ مکمل ہو گئی!' : 'Video exported successfully!');
    } catch {
      showToast(isUr ? 'ویڈیو ایکسپورٹ میں خرابی آئی' : 'Failed to export video');
    } finally {
      setExportPct(null);
    }
  };

  const handleSendToMaster = () => {
    if (!onSendToMaster) return;
    const labelText = (config.text || '2023').replace(/\n/g, ' ').slice(0, 18);
    const modeTag =
      config.mode === 'text-out'
        ? 'Text → Img'
        : config.mode === 'text-in'
        ? 'Img → Text'
        : 'In & Out';

    onSendToMaster({
      name: `Text Zoom: ${labelText} (${modeTag})`,
      toolId: 'text-mask',
      duration: config.duration,
      defaultTransparentBg: config.bgMode === 'transparent',
      defaultScale: 1,
      defaultX: 0.5,
      defaultY: 0.5,
      payload: {
        kind: 'text-mask',
        config: { ...config },
        media: media ?? null,
      },
    });
  };

  const { zoomProgress, phaseLabel } = evaluateTextMaskProgress(config, currentTime);

  const modeCards: Array<{
    id: TextMaskMode;
    titleEn: string;
    titleUr: string;
    subEn: string;
    subUr: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'text-out',
      titleEn: 'Text Out (Text → Image)',
      titleUr: 'ٹیکسٹ آؤٹ (ٹیکسٹ ← امیج)',
      subEn: 'Zoom through text to full image',
      subUr: 'ٹیکسٹ کے اندر سے زوم ہو کر پوری امیج نکلے گی',
      icon: <ArrowUpFromLine className="w-4 h-4" />,
    },
    {
      id: 'text-in',
      titleEn: 'Text In (Image → Text)',
      titleUr: 'ٹیکسٹ ان (امیج ← ٹیکسٹ)',
      subEn: 'Full image pulls back into text',
      subUr: 'پوری امیج واپس ٹیکسٹ کے اندر چلی جائے گی',
      icon: <ArrowDownToLine className="w-4 h-4" />,
    },
    {
      id: 'out-then-in',
      titleEn: 'Text → Image → Text',
      titleUr: 'ٹیکسٹ ← امیج ← ٹیکسٹ',
      subEn: 'Zoom out to image, then back into text',
      subUr: 'پہلے امیج نکلے گی پھر واپس ٹیکسٹ بن جائے گا',
      icon: <Repeat className="w-4 h-4" />,
    },
    {
      id: 'in-then-out',
      titleEn: 'Image → Text → Image',
      titleUr: 'امیج ← ٹیکسٹ ← امیج',
      subEn: 'Shrink into text, then zoom back out',
      subUr: 'پہلے ٹیکسٹ میں بند ہو کر پھر زوم آؤٹ ہو گا',
      icon: <Repeat className="w-4 h-4 rotate-180" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Studio Action Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Type className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
              {isUr ? 'ٹیکسٹ زوم ریویل اسٹوڈیو (Text In / Out)' : 'Text-Through Zoom Reveal Studio'}
            </h1>
            <p className="text-xs text-slate-500 truncate">
              {isUr
                ? 'ٹیکسٹ (جیسے 2023) کے اندر سے امیج زوم ہو کر نکلے یا واپس ٹیکسٹ میں سما جائے'
                : 'Zoom smoothly through bold text like 2023 into full-screen media — or pull media back inside text'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Aspect Ratio Segmented Buttons */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            {(['16:9', '9:16', '1:1'] as TextMaskAspect[]).map((asp) => (
              <button
                key={asp}
                type="button"
                onClick={() => updateConfig({ aspect: asp })}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  config.aspect === asp
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {asp}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isUr ? 'PNG فریم' : 'PNG Frame'}</span>
          </button>

          <button
            type="button"
            disabled={exportPct !== null}
            onClick={handleExportVideo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Film className="w-3.5 h-3.5" />
            <span>
              {exportPct !== null
                ? `${isUr ? 'ایکسپورٹ' : 'Exporting'} ${exportPct}%`
                : isUr
                ? 'ویڈیو ایکسپورٹ'
                : 'Export Video'}
            </span>
          </button>

          {onSendToMaster && (
            <button
              type="button"
              onClick={handleSendToMaster}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isUr ? 'ماسٹر ٹائم لائن میں شامل کریں' : 'Add to Master Timeline'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Left Controls + Right Live Canvas & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT SIDEBAR CONTROLS */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
          {/* 3 Clean Functional Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70 p-1 gap-1">
            {(
              [
                ['content', isUr ? 'ٹیکسٹ و امیج' : 'Text & Media', <Type className="w-3.5 h-3.5" key="t" />],
                ['motion', isUr ? 'ان / آؤٹ موشن' : 'In / Out Motion', <Sparkles className="w-3.5 h-3.5" key="m" />],
                ['style', isUr ? 'اسٹائل و BG' : 'Style & BG', <SlidersHorizontal className="w-3.5 h-3.5" key="s" />],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLeftTab(id)}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  leftTab === id
                    ? 'bg-white text-blue-600 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {icon}
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          <div className="p-4 space-y-5 max-h-[700px] overflow-y-auto">
            {/* ==================== TAB 1: TEXT & MEDIA ==================== */}
            {leftTab === 'content' && (
              <>
                {/* Main Mask Text */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-900">
                      {isUr ? 'بڑا ٹیکسٹ (جیسے 2023)' : 'Main Mask Text'}
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {isUr ? 'ملٹی لائن سپورٹڈ' : 'Supports multi-line'}
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={config.text}
                    onChange={(e) => updateConfig({ text: e.target.value })}
                    placeholder="2023"
                    className="w-full px-3 py-2 text-lg font-extrabold tracking-wider bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 resize-none"
                  />
                  {/* Quick Text Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {['2023', '2026', 'STORY', 'TOKYO', 'EPIC', 'THE END'].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => {
                          updateConfig({ text: sample });
                          setCurrentTime(0);
                          setIsPlaying(true);
                        }}
                        className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                          config.text === sample
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                  {/* Quick Main Text Font Picker (18 Fonts) */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-700">
                        {isUr ? 'مین ٹیکسٹ فونٹ (18 فونٹس)' : 'Main Text Font (18 Fonts)'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {TEXT_MASK_FONT_OPTIONS.find((f) => f.id === config.fontFamily)?.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 max-h-[164px] overflow-y-auto pr-0.5">
                      {TEXT_MASK_FONT_OPTIONS.map((f) => {
                        const active = config.fontFamily === f.id;
                        const previewSample = (config.text.trim().split('\n')[0] || '2023').slice(0, 7);
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => updateConfig({ fontFamily: f.id })}
                            className={`px-2.5 py-1.5 rounded-lg border text-start flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                              active
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <span className="text-[10px] font-semibold truncate">{f.label}</span>
                            <span
                              style={{ fontFamily: f.cssFamily, fontWeight: f.weight }}
                              className="text-xs shrink-0 max-w-[54px] truncate"
                            >
                              {previewSample}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Fully Editable & Removable Subtitle Tagline ("The Year Everything Changed") */}
                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-900">
                      {isUr ? 'نیچے والا ٹیکسٹ (سب ٹائٹل)' : 'Bottom / Subtitle Text'}
                    </label>
                    <div className="flex items-center gap-1.5">
                      {config.showSubtitle && (
                        <button
                          type="button"
                          onClick={() => updateConfig({ showSubtitle: false, subtitle: '' })}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 cursor-pointer"
                          title={isUr ? 'نیچے والا ٹیکسٹ مکمل ہٹائیں' : 'Remove subtitle text completely'}
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{isUr ? 'ہٹائیں' : 'Remove'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!config.showSubtitle) {
                            updateConfig({
                              showSubtitle: true,
                              subtitle: config.subtitle.trim() || 'The Year Everything Changed',
                            });
                          } else {
                            updateConfig({ showSubtitle: false });
                          }
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                          config.showSubtitle
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {config.showSubtitle
                          ? isUr
                            ? 'آن'
                            : 'Shown'
                          : isUr
                          ? '+ شامل کریں'
                          : '+ Add'}
                      </button>
                    </div>
                  </div>

                  {config.showSubtitle && (
                    <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <input
                        type="text"
                        value={config.subtitle}
                        onChange={(e) => updateConfig({ subtitle: e.target.value })}
                        placeholder={
                          isUr ? 'یہاں اپنا کوئی بھی ٹیکسٹ لکھیں یا خالی چھوڑ دیں' : 'Type any subtitle or clear to remove...'
                        }
                        className="w-full px-2.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />

                      {/* Independent Subtitle Font Selector (All 18 Fonts!) */}
                      <div className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600">
                          {isUr ? 'سب ٹائٹل کا فونٹ' : 'Subtitle Font'}
                        </span>
                        <select
                          value={config.subtitleFontFamily}
                          onChange={(e) =>
                            updateConfig({
                              subtitleFontFamily: e.target.value as TextMaskConfig['subtitleFontFamily'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 cursor-pointer"
                        >
                          {TEXT_MASK_FONT_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label} ({f.tag})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Position (Below / Above) + Uppercase Toggle + Color */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => updateConfig({ subtitlePosition: 'below' })}
                            className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer ${
                              config.subtitlePosition === 'below'
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {isUr ? 'نیچے' : 'Below'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateConfig({ subtitlePosition: 'above' })}
                            className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer ${
                              config.subtitlePosition === 'above'
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {isUr ? 'اوپر' : 'Above'}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateConfig({ subtitleUppercase: !config.subtitleUppercase })
                          }
                          className={`px-2 py-1 text-[10px] font-mono font-bold rounded-md border cursor-pointer ${
                            config.subtitleUppercase
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                          title={isUr ? 'بڑے حروف (UPPERCASE)' : 'Toggle ALL CAPS'}
                        >
                          AA
                        </button>

                        <div className="flex items-center gap-1">
                          {['#E2E8F0', '#FFFFFF', '#FDE047', '#38BDF8', '#0F172A'].map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateConfig({ subtitleColor: col })}
                              className={`w-5 h-5 rounded border cursor-pointer ${
                                config.subtitleColor.toLowerCase() === col.toLowerCase()
                                  ? 'border-blue-600 ring-1 ring-blue-600'
                                  : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: col }}
                            />
                          ))}
                          <input
                            type="color"
                            value={config.subtitleColor || '#E2E8F0'}
                            onChange={(e) => updateConfig({ subtitleColor: e.target.value })}
                            className="w-6 h-5 rounded border border-slate-300 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Size & Spacing Sliders */}
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-600">
                            <span>{isUr ? 'سائز' : 'Size'}</span>
                            <span className="font-mono tabular-nums">
                              {config.subtitleSizePct.toFixed(1)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={1.6}
                            max={7}
                            step={0.2}
                            value={config.subtitleSizePct}
                            onChange={(e) =>
                              updateConfig({ subtitleSizePct: Number(e.target.value) })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-600">
                            <span>{isUr ? 'اسپیسنگ' : 'Spacing'}</span>
                            <span className="font-mono tabular-nums">
                              {config.subtitleLetterSpacing}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            step={1}
                            value={config.subtitleLetterSpacing}
                            onChange={(e) =>
                              updateConfig({ subtitleLetterSpacing: Number(e.target.value) })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Upload Image or Video Inside Text */}
                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {isUr ? 'ٹیکسٹ کے اندر امیج / ویڈیو' : 'Image or Video Inside Text'}
                    </span>
                    {media && (
                      <button
                        type="button"
                        onClick={handleClearMedia}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{isUr ? 'ہٹائیں' : 'Remove'}</span>
                      </button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => {
                      handleMediaUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleMediaUpload(e.dataTransfer.files?.[0]);
                    }}
                    className="w-full p-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/70 hover:bg-blue-50/40 transition-colors flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                      {media ? <ImageIcon className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-slate-900 truncate max-w-[260px]">
                        {mediaName
                          ? mediaName
                          : isUr
                          ? 'اپنی امیج یا ویڈیو اپ لوڈ کریں'
                          : 'Upload Your Image or Video'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {mediaName
                          ? mediaKind === 'video'
                            ? isUr
                              ? 'لائیو ویڈیو لوڈ ہے · بدلنے کے لیے کلک کریں'
                              : 'Video loaded · Click to replace'
                            : isUr
                            ? 'امیج لوڈ ہے · بدلنے کے لیے کلک کریں'
                            : 'Image loaded · Click to replace'
                          : isUr
                          ? 'JPG, PNG, WebP یا MP4 ڈراپ کریں'
                          : 'Drop or click · JPG, PNG, WebP, MP4'}
                      </p>
                    </div>
                  </button>

                  {/* Built-in Demo Scenes */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-slate-500">
                      {isUr
                        ? 'یا ریڈی میڈ سین منتخب کریں (ڈیمو):'
                        : 'Or try a built-in cinematic scene:'}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TEXT_MASK_DEMO_SCENES.map((sc) => {
                        const active = !media && config.demoScene === sc.id;
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => {
                              handleClearMedia();
                              updateConfig({ demoScene: sc.id });
                            }}
                            className={`p-1.5 rounded-lg border text-start transition-all cursor-pointer ${
                              active
                                ? 'border-blue-600 ring-1 ring-blue-600 bg-blue-50/40'
                                : 'border-slate-200 hover:border-slate-400 bg-white'
                            }`}
                          >
                            <div
                              className="h-7 w-full rounded-md mb-1"
                              style={{ background: sc.swatch }}
                            />
                            <span className="block text-[10px] font-semibold text-slate-700 truncate">
                              {isUr ? sc.labelUr : sc.labelEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* One-Click Presets */}
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <span className="block text-xs font-semibold text-slate-900">
                    {isUr ? 'کوئیک اسٹائل پری سیٹس' : 'One-Click Presets'}
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {TEXT_MASK_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          updateConfig(preset.patch);
                          setCurrentTime(0);
                          setIsPlaying(true);
                        }}
                        className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-start flex items-center justify-between cursor-pointer"
                      >
                        <span>{isUr ? preset.nameUr : preset.nameEn}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {preset.patch.text}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 2: TEXT IN / TEXT OUT MOTION ==================== */}
            {leftTab === 'motion' && (
              <>
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {isUr ? 'اینیمیشن ڈائریکشن (Text In / Out)' : 'Animation Direction (Text In / Out)'}
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {modeCards.map((m) => {
                      const active = config.mode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            updateConfig({ mode: m.id });
                            setCurrentTime(0);
                            setIsPlaying(true);
                          }}
                          className={`p-3 rounded-xl border text-start transition-all flex items-start gap-3 cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                              : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {m.icon}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold leading-snug">
                              {isUr ? m.titleUr : m.titleEn}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                              {isUr ? m.subUr : m.subEn}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Duration & Hold Controls */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {isUr ? 'ٹوٹل ڈوریشن' : 'Total Duration'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {config.duration.toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2.5}
                      max={15}
                      step={0.5}
                      value={config.duration}
                      onChange={(e) => updateConfig({ duration: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {isUr ? 'زوم گہرائی (Max Zoom)' : 'Max Zoom Depth'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {config.maxZoomScale}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={16}
                      max={58}
                      step={2}
                      value={config.maxZoomScale}
                      onChange={(e) => updateConfig({ maxZoomScale: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{isUr ? 'اسٹارٹ ہولڈ' : 'Start Hold'}</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {Math.round(config.holdStartRatio * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.04}
                        max={0.32}
                        step={0.02}
                        value={config.holdStartRatio}
                        onChange={(e) => updateConfig({ holdStartRatio: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{isUr ? 'اینڈ ہولڈ' : 'End Hold'}</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {Math.round(config.holdEndRatio * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.04}
                        max={0.32}
                        step={0.02}
                        value={config.holdEndRatio}
                        onChange={(e) => updateConfig({ holdEndRatio: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Easing Curve */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-slate-700">
                      {isUr ? 'اسپیڈ کرو (Easing)' : 'Zoom Speed Curve'}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['cinematic-exp', isUr ? 'سینمیٹک سموتھ' : 'Cinematic'],
                          ['smooth-cubic', isUr ? 'نرم (Smooth)' : 'Smooth'],
                          ['snappy-expo', isUr ? 'فاسٹ پنچ' : 'Fast Punch'],
                          ['elastic-pop', isUr ? 'پاپ باؤنس' : 'Elastic Pop'],
                        ] as Array<[TextMaskEasing, string]>
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateConfig({ easing: id })}
                          className={`py-1.5 px-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                            config.easing === id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Zoom Target Point (Auto Ink Lock vs Manual Click) */}
                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <Crosshair className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isUr ? 'زوم ٹارگٹ پوائنٹ' : 'Zoom Through Target'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => updateConfig({ autoFocusInk: !config.autoFocusInk })}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                        config.autoFocusInk
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {config.autoFocusInk
                        ? isUr
                          ? 'آٹو لیٹر لاک'
                          : 'Auto Letter Lock'
                        : isUr
                        ? 'مینوئل'
                        : 'Manual'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {isUr
                      ? 'آٹو موڈ خودکار طور پر سب سے موٹے حرف کے اندر سے زوم کرتا ہے۔ آپ کینوس پر کسی بھی حرف پر کلک کر کے بھی ٹارگٹ سیٹ کر سکتے ہیں۔'
                      : 'Auto mode locks onto the thickest center letter stroke so zoom never hits an empty gap. Click any letter on the canvas to aim manually.'}
                  </p>
                  {!config.autoFocusInk && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">Focus X</span>
                          <span className="font-mono tabular-nums">
                            {Math.round(config.focusX * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.12}
                          max={0.88}
                          step={0.01}
                          value={config.focusX}
                          onChange={(e) => updateConfig({ focusX: Number(e.target.value) })}
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">Focus Y</span>
                          <span className="font-mono tabular-nums">
                            {Math.round(config.focusY * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.2}
                          max={0.8}
                          step={0.01}
                          value={config.focusY}
                          onChange={(e) => updateConfig({ focusY: Number(e.target.value) })}
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Extra Cinema FX */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {isUr ? 'امیج پیرا لیکس زوم' : 'Image Parallax Push'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold">
                        +{Math.round(config.imageZoomAmount * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.45}
                      step={0.02}
                      value={config.imageZoomAmount}
                      onChange={(e) => updateConfig({ imageZoomAmount: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
                    <span>{isUr ? 'پاس تھرو لائٹ فلیش' : 'Pass-Through Light Flash'}</span>
                    <input
                      type="checkbox"
                      checked={config.speedFlash}
                      onChange={(e) => updateConfig({ speedFlash: e.target.checked })}
                      className="w-4 h-4 accent-blue-600 cursor-pointer"
                    />
                  </label>
                </div>
              </>
            )}

            {/* ==================== TAB 3: TYPOGRAPHY, BACKDROP & STYLE ==================== */}
            {leftTab === 'style' && (
              <>
                {/* Backdrop Mode: Solid / Gradient / Transparent */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {isUr ? 'بیک گراؤنڈ ماسک اسٹائل' : 'Mask Backdrop Style'}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['solid', isUr ? 'سولڈ کلر' : 'Solid'],
                        ['gradient', isUr ? 'گریڈینٹ' : 'Gradient'],
                        ['transparent', isUr ? 'ٹرانسپیرنٹ' : 'Transparent'],
                      ] as Array<[TextMaskBgMode, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateConfig({ bgMode: id })}
                        className={`py-2 px-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                          config.bgMode === id
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {config.bgMode !== 'transparent' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {BG_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateConfig({ bgColor: hex })}
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer ${
                              config.bgColor.toLowerCase() === hex.toLowerCase()
                                ? 'border-blue-600 scale-105'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                        <input
                          type="color"
                          value={config.bgColor}
                          onChange={(e) => updateConfig({ bgColor: e.target.value })}
                          className="w-8 h-7 rounded border border-slate-300 cursor-pointer"
                        />
                        {config.bgMode === 'gradient' && (
                          <input
                            type="color"
                            value={config.bgColor2}
                            onChange={(e) => updateConfig({ bgColor2: e.target.value })}
                            className="w-8 h-7 rounded border border-slate-300 cursor-pointer"
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {config.bgMode === 'transparent' && (
                    <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-2.5 leading-relaxed">
                      {isUr
                        ? 'ٹرانسپیرنٹ موڈ میں صرف ٹیکسٹ کے اندر امیج نظر آئے گی اور ارد گرد شفاف (Alpha) ہوگا — ماسٹر ویڈیو اسٹوڈیو پر لگانے کے لیے بہترین!'
                        : 'Transparent alpha mode clips the image cleanly inside floating letters so you can overlay it directly on top of any video in Master Video Studio.'}
                    </p>
                  )}
                </div>

                {/* Typography */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="block text-xs font-semibold text-slate-900">
                      {isUr ? 'مین ٹیکسٹ فونٹس (18 اسٹائلز)' : 'Main Text Fonts (18 Styles)'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {TEXT_MASK_FONT_OPTIONS.length} fonts
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-[240px] overflow-y-auto pr-0.5">
                    {TEXT_MASK_FONT_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateConfig({ fontFamily: f.id })}
                        className={`px-2.5 py-2 rounded-lg border text-start flex flex-col gap-0.5 cursor-pointer transition-colors ${
                          config.fontFamily === f.id
                            ? 'border-blue-600 bg-blue-50/60 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-semibold truncate">{f.label}</span>
                          <span className="text-[9px] text-slate-400 shrink-0">{f.tag}</span>
                        </div>
                        <span
                          style={{ fontFamily: f.cssFamily, fontWeight: f.weight }}
                          className="text-sm leading-tight truncate"
                        >
                          {(config.text.trim().split('\n')[0] || '2023').slice(0, 10)}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700">{isUr ? 'ٹیکسٹ سائز' : 'Text Size'}</span>
                      <span className="font-mono tabular-nums font-semibold">
                        {config.fontSizePct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={58}
                      step={1}
                      value={config.fontSizePct}
                      onChange={(e) => updateConfig({ fontSizePct: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700">{isUr ? 'لیٹر اسپیسنگ' : 'Letter Spacing'}</span>
                      <span className="font-mono tabular-nums font-semibold">
                        {config.letterSpacing}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-16}
                      max={36}
                      step={1}
                      value={config.letterSpacing}
                      onChange={(e) => updateConfig({ letterSpacing: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Outline & Image Grade */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-900">
                      {isUr ? 'ٹیکسٹ آؤٹ لائن' : 'Text Outline Border'}
                    </label>
                    <input
                      type="checkbox"
                      checked={config.showOutline}
                      onChange={(e) => updateConfig({ showOutline: e.target.checked })}
                      className="w-4 h-4 accent-blue-600 cursor-pointer"
                    />
                  </div>

                  {config.showOutline && (
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={config.outlineColor}
                        onChange={(e) => updateConfig({ outlineColor: e.target.value })}
                        className="w-8 h-7 rounded border border-slate-300 cursor-pointer shrink-0"
                      />
                      <input
                        type="range"
                        min={1}
                        max={12}
                        step={0.5}
                        value={config.outlineWidth}
                        onChange={(e) => updateConfig({ outlineWidth: Number(e.target.value) })}
                        className="flex-1 accent-blue-600 cursor-pointer"
                      />
                      <span className="text-[11px] font-mono tabular-nums w-8 text-right">
                        {config.outlineWidth}px
                      </span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700">{isUr ? 'سنیما وگنیٹ' : 'Cinema Vignette'}</span>
                      <span className="font-mono tabular-nums font-semibold">
                        {Math.round(config.cinemaVignette * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={config.cinemaVignette}
                      onChange={(e) => updateConfig({ cinemaVignette: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* RIGHT STAGE: LIVE CANVAS PREVIEW & SCRUB TIMELINE */}
        <section className="lg:col-span-8 space-y-3">
          {/* Quick Mode Switch Bar above stage for instant 1-click Text Out / Text In / Both */}
          <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['text-out', isUr ? 'ٹیکسٹ ← امیج (Out)' : 'Text → Image'],
                  ['text-in', isUr ? 'امیج ← ٹیکسٹ (In)' : 'Image → Text'],
                  ['out-then-in', isUr ? 'ٹیکسٹ ← امیج ← ٹیکسٹ' : 'Text → Image → Text'],
                  ['in-then-out', isUr ? 'امیج ← ٹیکسٹ ← امیج' : 'Image → Text → Image'],
                ] as Array<[TextMaskMode, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    updateConfig({ mode: id });
                    setCurrentTime(0);
                    setIsPlaying(true);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    config.mode === id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowCrosshair((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                showCrosshair || !config.autoFocusInk
                  ? 'border-blue-300 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
              title={isUr ? 'کینوس پر کلک کر کے زوم ٹارگٹ بدلیں' : 'Toggle zoom focus target crosshair'}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{isUr ? 'ٹارگٹ پوائنٹ' : 'Target Point'}</span>
            </button>
          </div>

          {/* Canvas Viewport */}
          <div className="bg-slate-950 rounded-2xl border border-slate-200 p-4 flex items-center justify-center min-h-[380px] sm:min-h-[460px] relative overflow-hidden">
            <div
              className="relative rounded-xl overflow-hidden shadow-lg border border-slate-800"
              style={{
                aspectRatio: `${canvasW} / ${canvasH}`,
                width: config.aspect === '9:16' ? 'auto' : '100%',
                height: config.aspect === '9:16' ? '480px' : 'auto',
                maxHeight: '520px',
                backgroundImage:
                  config.bgMode === 'transparent'
                    ? 'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)'
                    : undefined,
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            >
              <canvas
                ref={canvasRef}
                width={canvasW}
                height={canvasH}
                onClick={handleCanvasClick}
                className="w-full h-full block cursor-crosshair"
              />
            </div>

            {toastMsg && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3.5 py-2 rounded-lg bg-slate-900/95 text-white text-xs font-semibold border border-slate-700 shadow-lg">
                {toastMsg}
              </div>
            )}
          </div>

          {/* Transport & Scrub Timeline Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && currentTime >= config.duration - 0.05) {
                      setCurrentTime(0);
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? copy.brollPause : copy.brollPlay}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentTime(0);
                    setIsPlaying(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isUr ? 'دوبارہ چلائیں' : 'Replay'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLoop((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    loop
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>{copy.brollLoop}</span>
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="font-medium">
                  {phaseLabel === 'text'
                    ? isUr
                      ? 'ٹیکسٹ ماسک'
                      : 'Text Mask'
                    : phaseLabel === 'image'
                    ? isUr
                      ? 'فل امیج'
                      : 'Full Image'
                    : phaseLabel === 'zooming-out'
                    ? isUr
                      ? 'زوم آؤٹ (امیج نکل رہی ہے)'
                      : 'Zooming Through → Image'
                    : isUr
                    ? 'زوم ان (ٹیکسٹ میں جا رہی ہے)'
                    : 'Zooming Back → Text'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                  {currentTime.toFixed(2)}s / {config.duration.toFixed(1)}s
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-500" dir="ltr">
                  {Math.round(zoomProgress * 100)}%
                </span>
              </div>
            </div>

            {/* Scrubber */}
            <input
              type="range"
              min={0}
              max={config.duration}
              step={0.02}
              value={currentTime}
              onChange={(e) => {
                setIsPlaying(false);
                setCurrentTime(Number(e.target.value));
              }}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
