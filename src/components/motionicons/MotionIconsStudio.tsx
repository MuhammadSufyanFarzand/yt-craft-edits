import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  Film,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import { CopySet, Lang } from '../../lib/i18n';
import {
  exportMotionIconPng,
  getIconCanvasSize,
  MotionIconVideoExportResult,
  recordMotionIconVideo,
  renderMotionIconFrame,
} from '../../lib/motionIconsEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  ALL_MOTION_ICONS,
  createDefaultMotionIconConfig,
  getMotionIconById,
  hasAnySurroundingFx,
  ICON_3D_ANIMATIONS,
  ICON_3D_MATERIALS,
  ICON_3D_PLATES,
  ICON_BG_GRADIENTS,
  ICON_CATEGORIES,
  ICON_FX_PRESETS,
  IconBgMode,
  IconExitAnim,
  IconFxPatch,
  IconSvgNode,
  MotionIconCategory,
  MotionIconConfig,
  MotionIconSpec,
  NO_FX_PATCH,
} from '../../types/motionicons';

import { MasterClipDraft } from '../../types/masterStudio';

type LeftTab = 'icons' | 'motion' | 'style';

interface MotionIconsStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const DURATION_OPTIONS = [2, 3, 4, 5, 6, 8, 10];
const COLOR_SWATCHES = [
  { p: '#FACC15', s: '#DC2626', name: 'Hazard' },
  { p: '#DC2626', s: '#991B1B', name: 'Alert Red' },
  { p: '#2563EB', s: '#7C3AED', name: 'Cobalt' },
  { p: '#10B981', s: '#059669', name: 'Budget Green' },
  { p: '#9333EA', s: '#EC4899', name: 'Plot Twist' },
  { p: '#0EA5E9', s: '#2563EB', name: 'Zoom Cyan' },
  { p: '#F97316', s: '#EC4899', name: 'Ultra Fire' },
  { p: '#F59E0B', s: '#B45309', name: 'Gold' },
];

const QUICK_SEARCH_TOPICS = [
  { key: 'warning', en: 'Warning', ur: 'وارننگ' },
  { key: 'question', en: 'Question', ur: 'کویسچن' },
  { key: 'twist', en: 'Twist', ur: 'ٹویسٹ' },
  { key: 'budget', en: 'Budget', ur: 'بجٹ' },
  { key: 'zoom', en: 'Zoom', ur: 'زوم' },
  { key: 'ultra', en: 'Ultra', ur: 'الٹرا' },
];

/** Renders any IconSvgNode[] cleanly as a lightweight crisp 24x24 inline SVG */
const MiniVectorSvg = React.memo(function MiniVectorSvg({
  nodes,
  className = 'w-6 h-6',
}: {
  nodes: IconSvgNode[];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {nodes.map(([tag, attrs], idx) => {
        if (tag === 'path') return <path key={idx} {...attrs} />;
        if (tag === 'circle') return <circle key={idx} {...attrs} />;
        if (tag === 'rect') return <rect key={idx} {...attrs} />;
        if (tag === 'line') return <line key={idx} {...attrs} />;
        if (tag === 'polyline') return <polyline key={idx} {...attrs} />;
        if (tag === 'polygon') return <polygon key={idx} {...attrs} />;
        if (tag === 'ellipse') return <ellipse key={idx} {...attrs} />;
        return null;
      })}
    </svg>
  );
});

const PAGE_STEP = 96;

export function MotionIconsStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: MotionIconsStudioProps) {
  const [config, setConfig] = useState<MotionIconConfig>(() =>
    createDefaultMotionIconConfig('16:9')
  );
  const [leftTab, setLeftTab] = useState<LeftTab>('icons');
  const [categoryFilter, setCategoryFilter] = useState<MotionIconCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [autoApplyStyle, setAutoApplyStyle] = useState<boolean>(true);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_STEP);
  const [galleryOpen, setGalleryOpen] = useState<boolean>(false);
  const [galleryLimit, setGalleryLimit] = useState<number>(160);

  // Playback
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loop, setLoop] = useState<boolean>(true);

  // Background image upload
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const createdUrlsRef = useRef<string[]>([]);

  // Timeline scrub & canvas ref
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Export
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<MotionIconVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const activeIcon = useMemo(() => getMotionIconById(config.iconId), [config.iconId]);
  const { width: canvasW, height: canvasH } = getIconCanvasSize(config.aspect);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: ALL_MOTION_ICONS.length };
    for (const ic of ALL_MOTION_ICONS) {
      map[ic.category] = (map[ic.category] || 0) + 1;
    }
    return map;
  }, []);

  const filteredIcons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_MOTION_ICONS.filter((ic) => {
      if (categoryFilter !== 'all' && ic.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ic.name.toLowerCase().includes(q) ||
        (ic.nameUr ? ic.nameUr.toLowerCase().includes(q) : false) ||
        ic.keywords.toLowerCase().includes(q) ||
        ic.id.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  // Reset pagination when filter or search changes
  useEffect(() => {
    setVisibleLimit(PAGE_STEP);
    setGalleryLimit(160);
  }, [categoryFilter, searchQuery]);

  // Cleanup URLs
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Playback 60 FPS RAF loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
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

  // Render Live Full-HD 3D Motion Frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    renderMotionIconFrame(ctx, canvasW, canvasH, config, currentTime, {
      isRecording: isPlaying,
      bgImage,
    });
  }, [config, currentTime, canvasW, canvasH, isPlaying, bgImage]);

  const updateConfig = (patch: Partial<MotionIconConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectIcon = (ic: MotionIconSpec) => {
    setConfig((prev) => {
      if (!autoApplyStyle) {
        return { ...prev, iconId: ic.id };
      }
      return {
        ...prev,
        iconId: ic.id,
        animation: ic.recommendedAnim ?? prev.animation,
        material: ic.recommendedMaterial ?? prev.material,
        plateShape: ic.recommendedPlate ?? prev.plateShape,
        primaryColor: ic.recommendedColor ?? prev.primaryColor,
        secondaryColor: ic.recommendedColor2 ?? prev.secondaryColor,
        labelText: ic.recommendedLabel ?? ic.name.toUpperCase(),
      };
    });
    setGalleryOpen(false);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleUploadBg = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.push(url);
    loadImageElement(url).then((img) => {
      setBgImage(img);
      updateConfig({ bgMode: 'image' });
    });
  };

  const timeFromClientX = (clientX: number): number => {
    const el = rulerRef.current;
    if (!el) return currentTime;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * config.duration).toFixed(2));
  };

  const seekTo = (sec: number) => {
    setIsPlaying(false);
    setCurrentTime(Math.max(0, Math.min(config.duration, sec)));
  };

  const handleExportPng = async () => {
    try {
      const { blob, filename } = await exportMotionIconPng(config, currentTime, { bgImage });
      downloadBlob(blob, filename);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'PNG export failed');
    }
  };

  const handleExportVideo = async () => {
    setIsPlaying(false);
    setRecordError(null);
    setRecordedVideo(null);
    setRecordingPct(0);
    try {
      const res = await recordMotionIconVideo(config, { bgImage }, (pct, sec) => {
        setRecordingPct(pct);
        setCurrentTime(sec);
      });
      setRecordedVideo(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Video export failed');
    } finally {
      setRecordingPct(null);
    }
  };

  const activeAnimMeta =
    ICON_3D_ANIMATIONS.find((a) => a.id === config.animation) ?? ICON_3D_ANIMATIONS[0];
  const playheadPct = (currentTime / Math.max(0.1, config.duration)) * 100;
  const hasAnyFx = hasAnySurroundingFx(config);

  const isPresetActive = (patch: IconFxPatch): boolean =>
    (Object.keys(patch) as (keyof IconFxPatch)[]).every((k) => Boolean(config[k]) === Boolean(patch[k]));

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[820px] lg:h-[900px]">
      <input
        ref={bgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadBg(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* 2 Video Formats: YouTube 16:9 & YouTube Shorts 9:16 */}
          <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg">
            <button
              type="button"
              onClick={() => updateConfig({ aspect: '16:9' })}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.aspect === '16:9'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>{copy.srStyleYtVideo}</span>
            </button>
            <button
              type="button"
              onClick={() => updateConfig({ aspect: '9:16' })}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.aspect === '9:16'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{copy.srStyleYtShorts}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>
              {copy.icoBrowseAll} ({ALL_MOTION_ICONS.length.toLocaleString()})
            </span>
          </button>

          {/* Quick Transparent vs Dark Preview Toggle */}
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-lg">
            <button
              type="button"
              onClick={() => updateConfig({ bgMode: 'transparent' })}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.bgMode === 'transparent'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.frBgTransparentShort}
            </button>
            <button
              type="button"
              onClick={() => updateConfig({ bgMode: 'dark' })}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.bgMode === 'dark'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.chBgDark}
            </button>
            <button
              type="button"
              onClick={() => updateConfig({ bgMode: 'chroma' })}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.bgMode === 'chroma'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.colorGreen}
            </button>
          </div>

          {/* 1-Click Solo Icon (No Effects) Toggle */}
          <button
            type="button"
            onClick={() => {
              if (hasAnyFx) {
                updateConfig(NO_FX_PATCH);
              } else {
                updateConfig(ICON_FX_PRESETS[1].patch);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              !hasAnyFx
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            {!hasAnyFx ? <Ban className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5 text-blue-600" />}
            <span>{copy.icoNoFxBtn}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: lang === 'ur' && activeIcon.nameUr ? activeIcon.nameUr : activeIcon.name,
                  toolId: 'motion-icons',
                  duration: config.duration,
                  defaultTransparentBg: true,
                  defaultScale: 0.62,
                  payload: {
                    kind: 'motion-icons',
                    config: { ...config },
                    bgImage,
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
            onClick={handleExportPng}
            disabled={recordingPct !== null}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{copy.t3dExportPng}</span>
          </button>

          <button
            type="button"
            onClick={handleExportVideo}
            disabled={recordingPct !== null}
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

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Control Rail */}
        <aside className="w-full lg:w-[376px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* 3 Focused Tabs */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['icons', `${copy.icoTabIcons} (${ALL_MOTION_ICONS.length})`],
                  ['motion', copy.icoTabMotion],
                  ['style', copy.icoTabMaterial],
                ] as [LeftTab, string][]
              ).map(([tid, label]) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setLeftTab(tid)}
                  className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                    leftTab === tid
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {/* ==================== TAB 1: 1,673 ICONS LIBRARY ==================== */}
            {leftTab === 'icons' && (
              <section className="space-y-3">
                {/* Live Search Input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.icoSearchPlaceholder}
                    className="w-full pl-8 pr-7 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Quick 1-Click Creator Topics (Warning, Question, Twist, Budget, Zoom, Ultra) */}
                <div className="flex flex-wrap gap-1">
                  {QUICK_SEARCH_TOPICS.map((topic) => {
                    const active = searchQuery.trim().toLowerCase() === topic.key;
                    return (
                      <button
                        key={topic.key}
                        type="button"
                        onClick={() => {
                          setCategoryFilter('all');
                          setSearchQuery(active ? '' : topic.key);
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:text-blue-700'
                        }`}
                      >
                        {lang === 'ur' ? topic.ur : topic.en}
                      </button>
                    );
                  })}
                </div>

                {/* Category Filter Bar */}
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {copy.calCatAll} ({ALL_MOTION_ICONS.length})
                  </button>
                  {ICON_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                        categoryFilter === cat.id
                          ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {lang === 'ur' ? cat.nameUr : cat.nameEn} ({categoryCounts[cat.id] ?? 0})
                    </button>
                  ))}
                </div>

                {/* Auto-Style toggle + match count */}
                <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500">
                  <span className="font-mono tabular-nums">
                    {filteredIcons.length.toLocaleString()} {copy.icoFoundLabel}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoApplyStyle}
                      onChange={(e) => setAutoApplyStyle(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-blue-600"
                    />
                    <span>{copy.icoAutoStyleToggle}</span>
                  </label>
                </div>

                {/* Crisp 4-Column Vector Icon Grid */}
                <div className="grid grid-cols-4 gap-1.5">
                  {filteredIcons.slice(0, visibleLimit).map((ic) => {
                    const selected = config.iconId === ic.id;
                    return (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => handleSelectIcon(ic)}
                        title={lang === 'ur' && ic.nameUr ? ic.nameUr : ic.name}
                        className={`group flex flex-col items-center justify-center gap-1 p-2 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/25'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-slate-50'
                        }`}
                      >
                        <MiniVectorSvg nodes={ic.nodes} className="w-5 h-5 shrink-0" />
                        <span className="text-[9px] font-medium leading-tight text-center w-full truncate">
                          {lang === 'ur' && ic.nameUr ? ic.nameUr : ic.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {filteredIcons.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-8">{copy.icoNoMatches}</p>
                )}

                {visibleLimit < filteredIcons.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + PAGE_STEP)}
                    className="w-full py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    {copy.icoLoadMore} ({(filteredIcons.length - visibleLimit).toLocaleString()})
                  </button>
                )}
              </section>
            )}

            {/* ==================== TAB 2: 3D MOTION & FX ==================== */}
            {leftTab === 'motion' && (
              <section className="space-y-4">
                {/* 14 True 3D Motion Animations */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.icoMotionStyleLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ICON_3D_ANIMATIONS.map((anim) => (
                      <button
                        key={anim.id}
                        type="button"
                        onClick={() => {
                          updateConfig({ animation: anim.id });
                          setCurrentTime(0);
                          setIsPlaying(true);
                        }}
                        className={`px-2.5 py-2 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer transition-colors ${
                          config.animation === anim.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'ur' ? anim.nameUr : anim.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* 3D Depth, Tilt X, Tilt Y, Size & Speed */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.ico3DGeometryLabel}
                  </span>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.icoDepth3D}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {config.depth3D}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={36}
                      step={1}
                      value={config.depth3D}
                      onChange={(e) => updateConfig({ depth3D: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoTiltX}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {config.tiltX}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-35}
                        max={35}
                        step={1}
                        value={config.tiltX}
                        onChange={(e) => updateConfig({ tiltX: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoTiltY}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {config.tiltY}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-35}
                        max={35}
                        step={1}
                        value={config.tiltY}
                        onChange={(e) => updateConfig({ tiltY: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoSizeLabel}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {Math.round(config.scale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.45}
                        max={1.5}
                        step={0.05}
                        value={config.scale}
                        onChange={(e) => updateConfig({ scale: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoSpeedLabel}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {config.speed.toFixed(1)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={2.4}
                        step={0.1}
                        value={config.speed}
                        onChange={(e) => updateConfig({ speed: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Surrounding 3D Motion FX Presets + Solo Clean Mode + Combinable Multi-FX */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.icoFxTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateConfig(NO_FX_PATCH)}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        !hasAnyFx
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <Ban className="w-3 h-3" />
                      <span>{copy.icoNoFxBtn}</span>
                    </button>
                  </div>

                  {/* 9 Quick 1-Click FX Presets (None / Icon Only + 8 Rich Surrounding Combos) */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-slate-500">
                      {copy.icoFxPresetsLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ICON_FX_PRESETS.map((preset) => {
                        const isNone = preset.id === 'none';
                        const active = isNone ? !hasAnyFx : isPresetActive(preset.patch);
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => updateConfig(preset.patch)}
                            className={`px-2.5 py-2 text-[11px] font-semibold rounded-lg border text-start truncate transition-colors cursor-pointer ${
                              isNone ? 'col-span-2 flex items-center justify-center gap-1.5' : ''
                            } ${
                              active
                                ? isNone
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-blue-600 bg-blue-50 text-blue-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {isNone && <Ban className="w-3.5 h-3.5 shrink-0" />}
                            <span className="truncate">
                              {lang === 'ur' ? preset.nameUr : preset.nameEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* FX Intensity Slider (active when at least 1 surrounding FX is ON) */}
                  {hasAnyFx && (
                    <div className="space-y-1 pt-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoFxIntensity}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                          {Math.round((config.fxIntensity ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.3}
                        max={1.5}
                        step={0.05}
                        value={config.fxIntensity ?? 1}
                        onChange={(e) => updateConfig({ fxIntensity: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  )}

                  {/* Combine Multiple Effects Checkboxes (12 Individually Mixable Layers) */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-slate-500">
                      {copy.icoFxCustomMixLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['showGlow', copy.icoFxGlow],
                          ['showRings', copy.icoFxRings],
                          ['showParticles', copy.icoFxParticles],
                          ['fxLightning', copy.icoFxLightning],
                          ['fxOrbitRings', copy.icoFxOrbitRings],
                          ['fxRays', copy.icoFxRays],
                          ['fxFireEmbers', copy.icoFxFireEmbers],
                          ['fxRadar', copy.icoFxRadar],
                          ['fxConfetti', copy.icoFxConfetti],
                          ['fxHud', copy.icoFxHud],
                          ['showShadow', copy.icoFxShadow],
                          ['showSheen', copy.icoFxSheen],
                        ] as [keyof MotionIconConfig, string][]
                      ).map(([key, label]) => {
                        const checked = Boolean(config[key]);
                        return (
                          <label
                            key={key}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                              checked
                                ? 'border-blue-300 bg-blue-50/70 text-blue-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                updateConfig({ [key]: e.target.checked } as Partial<MotionIconConfig>)
                              }
                              className="w-3.5 h-3.5 rounded text-blue-600 shrink-0"
                            />
                            <span className="truncate">{label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Optional Text Banner underneath 3D Icon */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.icoCaptionTitle}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showLabel}
                        onChange={(e) => updateConfig({ showLabel: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span>{copy.calShowToggle}</span>
                    </label>
                  </div>
                  {config.showLabel && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={config.labelText}
                        onChange={(e) => updateConfig({ labelText: e.target.value })}
                        placeholder="WARNING! / PLOT TWIST"
                        className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="color"
                        value={config.labelColor}
                        onChange={(e) => updateConfig({ labelColor: e.target.value })}
                        className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                {/* Duration & Exit */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.calTimelineTiming}
                  </span>
                  <div className="flex flex-wrap gap-1" dir="ltr">
                    {DURATION_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateConfig({ duration: d })}
                        className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md border cursor-pointer ${
                          config.duration === d
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 text-slate-700 bg-white'
                        }`}
                      >
                        {d}s
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['none', 'Hold'],
                        ['fade', 'Fade'],
                        ['zoom-out', 'Zoom'],
                        ['spin-out', 'Spin'],
                      ] as [IconExitAnim, string][]
                    ).map(([ex, lbl]) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => updateConfig({ exitAnim: ex })}
                        className={`py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                          config.exitAnim === ex
                            ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                            : 'border-slate-200 text-slate-600 bg-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 3: 3D MATERIAL, PLATE & BG ==================== */}
            {leftTab === 'style' && (
              <section className="space-y-4">
                {/* 8 3D Materials */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.icoMaterialLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ICON_3D_MATERIALS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateConfig({ material: m.id })}
                        className={`flex items-center gap-2 px-2.5 py-2 text-[11px] rounded-lg border cursor-pointer ${
                          config.material === m.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                          style={{ background: m.swatch }}
                        />
                        <span className="truncate">{lang === 'ur' ? m.nameUr : m.nameEn}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* 7 3D Backing Plate Shapes */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.icoPlateLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ICON_3D_PLATES.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => updateConfig({ plateShape: pl.id })}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer ${
                          config.plateShape === pl.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'ur' ? pl.nameUr : pl.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Colors & Line Weight */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.icoColorLabel}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.name}
                        type="button"
                        title={sw.name}
                        onClick={() =>
                          updateConfig({ primaryColor: sw.p, secondaryColor: sw.s })
                        }
                        style={{ background: `linear-gradient(135deg, ${sw.p}, ${sw.s})` }}
                        className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                          config.primaryColor === sw.p
                            ? 'border-slate-900 scale-110 ring-2 ring-blue-500/35'
                            : 'border-black/15'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <label className="flex items-center gap-2 text-[11px] text-slate-600">
                      <input
                        type="color"
                        value={config.primaryColor}
                        onChange={(e) => updateConfig({ primaryColor: e.target.value })}
                        className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="truncate">{copy.t3dFaceColor}</span>
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-slate-600">
                      <input
                        type="color"
                        value={config.secondaryColor}
                        onChange={(e) => updateConfig({ secondaryColor: e.target.value })}
                        className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="truncate">{copy.t3dGradient2}</span>
                    </label>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.icoStrokeLabel}</span>
                      <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                        {config.strokeWidth.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.4}
                      max={3.6}
                      step={0.1}
                      value={config.strokeWidth}
                      onChange={(e) => updateConfig({ strokeWidth: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Background Mode */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowBgModeTitle}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['transparent', copy.frBgTransparentShort],
                        ['dark', copy.chBgDark],
                        ['light', copy.chBgLight],
                        ['chroma', copy.colorGreen],
                        ['gradient', copy.flowBgGradient],
                        ['solid', copy.flowBgSolid],
                        ['image', copy.flowBgImage],
                      ] as [IconBgMode, string][]
                    ).map(([bm, lbl]) => (
                      <button
                        key={bm}
                        type="button"
                        onClick={() => {
                          if (bm === 'image' && !bgImage) bgInputRef.current?.click();
                          else updateConfig({ bgMode: bm });
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer ${
                          config.bgMode === bm
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  {config.bgMode === 'gradient' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {ICON_BG_GRADIENTS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => updateConfig({ bgGradientId: g.id })}
                          className={`flex items-center gap-2 px-2 py-1.5 text-[11px] rounded-lg border cursor-pointer ${
                            config.bgGradientId === g.id
                              ? 'border-blue-600 bg-blue-50 font-semibold text-blue-900'
                              : 'border-slate-200 text-slate-700'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                            style={{ background: `linear-gradient(180deg, ${g.from}, ${g.to})` }}
                          />
                          <span className="truncate">{g.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {config.bgMode === 'solid' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.bgColor}
                        onChange={(e) => updateConfig({ bgColor: e.target.value })}
                        className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-600">{config.bgColor}</span>
                    </div>
                  )}

                  {config.bgMode === 'image' && (
                    <button
                      type="button"
                      onClick={() => bgInputRef.current?.click()}
                      className="w-full px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
                    >
                      {copy.flowUploadBgImg}
                    </button>
                  )}

                  {config.bgMode === 'transparent' && (
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {copy.flowBgTransparentNote}
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Language Switch Footer inside Rail */}
          <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/90 flex items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] text-slate-500">Language / زبان</span>
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-md">
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                  lang === 'en' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('ur')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                  lang === 'ur' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                اردو
              </button>
            </div>
          </div>
        </aside>

        {/* Right Side: Live Full-HD 3D Motion Stage + Interactive Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[540px] bg-slate-100/80">
          {/* Context Strip */}
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <MiniVectorSvg nodes={activeIcon.nodes} className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="font-semibold text-slate-900 truncate">
                {lang === 'ur' && activeIcon.nameUr ? activeIcon.nameUr : activeIcon.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate text-slate-500">
                {lang === 'ur' ? activeAnimMeta.nameUr : activeAnimMeta.nameEn}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setCurrentTime(0);
                setIsPlaying(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3 h-3" />
              <span>{copy.brollPlay}</span>
            </button>
          </div>

          {/* Live 3D Stage */}
          <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0">
            <canvas
              ref={canvasRef}
              style={{ aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9' }}
              className={`max-w-full max-h-full w-auto h-auto rounded-xl shadow-sm border border-slate-300/80 ${
                config.bgMode === 'transparent' ? 'checker-light' : 'bg-slate-950'
              }`}
            />
          </div>

          {/* Bottom Interactive Timeline */}
          <section
            className="h-[146px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
            onPointerMove={(e) => {
              if (isScrubbing) seekTo(timeFromClientX(e.clientX));
            }}
            onPointerUp={() => setIsScrubbing(false)}
            onPointerLeave={() => setIsScrubbing(false)}
          >
            <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && currentTime >= config.duration - 0.05) setCurrentTime(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? copy.brollPause : copy.brollPlay}</span>
                </button>

                <button
                  type="button"
                  onClick={() => seekTo(0)}
                  className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                  title="Restart"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    loop
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 bg-white'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>{copy.brollLoop}</span>
                </button>

                <span
                  className="text-xs font-mono tabular-nums font-semibold text-slate-800 ps-1"
                  dir="ltr"
                >
                  {currentTime.toFixed(2)}s / {config.duration.toFixed(1)}s
                </span>
              </div>

              <span className="text-[11px] font-mono tabular-nums text-slate-500" dir="ltr">
                3D Depth {config.depth3D} · {config.aspect} ·{' '}
                {config.bgMode === 'transparent' ? 'Alpha WebM' : '1080p'}
              </span>
            </div>

            <div className="flex-1 flex flex-col px-4 py-2.5 gap-2.5 overflow-hidden" dir="ltr">
              {/* Scrubbable Time Ruler */}
              <div
                ref={rulerRef}
                onPointerDown={(e) => {
                  setIsScrubbing(true);
                  seekTo(timeFromClientX(e.clientX));
                }}
                className="relative h-6 bg-slate-100 rounded-md border border-slate-200 cursor-ew-resize flex items-center justify-between px-2 text-[10px] font-mono tabular-nums text-slate-500"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
                  <span key={frac}>{(config.duration * frac).toFixed(1)}s</span>
                ))}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-blue-600 pointer-events-none"
                  style={{ left: `${playheadPct}%` }}
                >
                  <div className="w-2.5 h-2.5 -ml-[4px] -mt-0.5 rounded-full bg-blue-600 border border-white shadow-2xs" />
                </div>
              </div>

              {/* 3D Motion Track Strip */}
              <div className="relative h-9 bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
                <div
                  className="absolute inset-y-1.5 left-1 right-1 rounded-md flex items-center justify-between px-3 text-[11px] font-semibold text-white"
                  style={{
                    background: `linear-gradient(90deg, ${config.primaryColor}, ${config.secondaryColor})`,
                  }}
                >
                  <span className="truncate drop-shadow-2xs">
                    {activeIcon.name} — {activeAnimMeta.nameEn}
                  </span>
                  <span className="font-mono text-[10px] opacity-90 shrink-0">
                    {config.speed.toFixed(1)}x
                  </span>
                </div>
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 pointer-events-none"
                  style={{ left: `${playheadPct}%` }}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Full-Screen 1,673-Icon Gallery Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-6xl h-[86vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {copy.icoGalleryTitle} ({ALL_MOTION_ICONS.length.toLocaleString()})
                </h3>
                <p className="text-xs text-slate-500">{copy.icoGallerySubtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.icoSearchPlaceholder}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 bg-slate-100 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-5 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {copy.calCatAll} ({ALL_MOTION_ICONS.length})
              </button>
              {ICON_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'ur' ? cat.nameUr : cat.nameEn} ({categoryCounts[cat.id] ?? 0})
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8 gap-2.5">
                {filteredIcons.slice(0, galleryLimit).map((ic) => {
                  const selected = config.iconId === ic.id;
                  return (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => handleSelectIcon(ic)}
                      className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/30'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-slate-50'
                      }`}
                    >
                      <MiniVectorSvg nodes={ic.nodes} className="w-6 h-6 shrink-0" />
                      <span className="text-[10px] font-medium text-center w-full truncate">
                        {lang === 'ur' && ic.nameUr ? ic.nameUr : ic.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {galleryLimit < filteredIcons.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setGalleryLimit((n) => n + 160)}
                    className="px-5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
                  >
                    {copy.icoLoadMore} ({(filteredIcons.length - galleryLimit).toLocaleString()})
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Video Export Complete Modal */}
      {(recordedVideo || recordError) && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">
                  {recordError ? 'Export Error' : copy.brollVideoReadyTitle}
                </h3>
              </div>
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
            </div>

            {recordError ? (
              <p className="text-xs text-red-600">{recordError}</p>
            ) : (
              recordedVideo && (
                <>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {copy.brollVideoReadyDesc(
                      config.duration,
                      formatBytes(recordedVideo.blob.size)
                    )}
                  </p>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRecordedVideo(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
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
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
