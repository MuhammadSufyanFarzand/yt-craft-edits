import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Download,
  Film,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Loader2,
  MousePointerClick,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Smartphone,
  Tv,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import {
  CalendarCanvasTarget,
  CalendarHitBox,
  CalendarVideoExportResult,
  clampDay,
  exportCalendarPng,
  formatCalendarDate,
  getCalendarCanvasSize,
  hitTestCalendarCanvas,
  MONTH_NAMES_SHORT,
  recordCalendarVideo,
  renderCalendarFrame,
} from '../../lib/calendarEngine';
import { CopySet, Lang } from '../../lib/i18n';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  CALENDAR_BG_GRADIENTS,
  CALENDAR_CATEGORIES,
  CALENDAR_TEMPLATES,
  CalendarBgMode,
  CalendarCategory,
  CalendarConfig,
  CalendarDateFormat,
  CalendarExitAnim,
  CalendarFontId,
  CalendarTemplateSpec,
  createDefaultCalendarConfig,
  getCalendarTemplate,
} from '../../types/calendar';

type LeftTab = 'templates' | 'date' | 'style';

import { MasterClipDraft } from '../../types/masterStudio';

interface CalendarStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const DURATION_OPTIONS = [3, 4, 5, 6, 8, 10];
const FONT_OPTIONS: CalendarFontId[] = [
  'Plus Jakarta Sans',
  'Montserrat',
  'Bebas Neue',
  'Oswald',
  'Playfair Display',
  'JetBrains Mono',
  'Syne',
];
const ACCENT_SWATCHES = [
  '#DC2626',
  '#2563EB',
  '#F59E0B',
  '#06B6D4',
  '#10B981',
  '#E11D48',
  '#6366F1',
  '#F97316',
];

// Global thumbnail cache so browsing all 120 templates stays instant
const THUMB_CACHE = new Map<string, string>();

function renderTemplateThumbDataUrl(
  tmpl: CalendarTemplateSpec,
  year: number,
  month: number,
  day: number
): string {
  const key = `${tmpl.id}-${year}-${month}-${day}`;
  const cached = THUMB_CACHE.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 180;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const previewCfg: CalendarConfig = {
    ...createDefaultCalendarConfig('16:9'),
    templateId: tmpl.id,
    targetYear: year,
    targetMonth: month,
    targetDay: day,
    headline: tmpl.defaultHeadline,
    subtitle: tmpl.defaultSubtitle,
    bgMode: 'template',
  };

  // Sample at 88% of reveal so circles, counters, flips & timelines look dynamic and vivid
  const sampleTime = previewCfg.revealStartSec + previewCfg.revealDurationSec * 0.92;
  renderCalendarFrame(ctx, 320, 180, previewCfg, sampleTime, {
    isRecording: true,
    isThumbnail: true,
  });

  const url = c.toDataURL('image/jpeg', 0.84);
  if (THUMB_CACHE.size > 360) {
    THUMB_CACHE.clear();
  }
  THUMB_CACHE.set(key, url);
  return url;
}

interface ThumbCardProps {
  tmpl: CalendarTemplateSpec;
  active: boolean;
  lang: Lang;
  year: number;
  month: number;
  day: number;
  onSelect: (tmpl: CalendarTemplateSpec) => void;
}

const CalendarTemplateThumb = React.memo(function CalendarTemplateThumb({
  tmpl,
  active,
  lang,
  year,
  month,
  day,
  onSelect,
}: ThumbCardProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const [src, setSrc] = useState<string>(() => THUMB_CACHE.get(`${tmpl.id}-${year}-${month}-${day}`) ?? '');

  useEffect(() => {
    const key = `${tmpl.id}-${year}-${month}-${day}`;
    const existing = THUMB_CACHE.get(key);
    if (existing) {
      setSrc(existing);
      return;
    }
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSrc(renderTemplateThumbDataUrl(tmpl, year, month, day));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSrc(renderTemplateThumbDataUrl(tmpl, year, month, day));
          io.disconnect();
        }
      },
      { rootMargin: '180px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [tmpl, year, month, day]);

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={() => onSelect(tmpl)}
      className={`group text-start rounded-xl border overflow-hidden transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
        active
          ? 'border-blue-600 ring-2 ring-blue-500/35 bg-blue-50/40'
          : 'border-slate-200 bg-white hover:border-blue-400'
      }`}
    >
      <div
        className="aspect-video w-full overflow-hidden relative"
        style={{ backgroundColor: tmpl.palette.bg }}
      >
        {src ? (
          <img
            src={src}
            alt={tmpl.nameEn}
            draggable={false}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span
              className="text-[11px] font-mono font-bold opacity-60"
              style={{ color: tmpl.palette.text }}
            >
              #{tmpl.index}
            </span>
          </div>
        )}
      </div>
      <div className="px-2 py-1.5 flex items-center justify-between gap-1.5 bg-white border-t border-slate-100">
        <span className="text-[11px] font-semibold text-slate-800 truncate">
          {lang === 'ur' ? tmpl.nameUr : tmpl.nameEn}
        </span>
        <span className="text-[10px] font-mono tabular-nums text-slate-400 shrink-0" dir="ltr">
          #{tmpl.index}
        </span>
      </div>
    </button>
  );
});

function toIsoDate(y: number, m: number, d: number): string {
  const safeY = String(Math.max(1000, Math.min(9999, Math.round(y)))).padStart(4, '0');
  const safeM = String(Math.max(1, Math.min(12, Math.round(m)))).padStart(2, '0');
  const safeD = String(clampDay(y, m, d)).padStart(2, '0');
  return `${safeY}-${safeM}-${safeD}`;
}

export function CalendarStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: CalendarStudioProps) {
  const [config, setConfig] = useState<CalendarConfig>(() => createDefaultCalendarConfig('16:9'));
  const [leftTab, setLeftTab] = useState<LeftTab>('templates');
  const [categoryFilter, setCategoryFilter] = useState<CalendarCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [galleryOpen, setGalleryOpen] = useState<boolean>(false);

  // Playback
  const [currentTime, setCurrentTime] = useState<number>(2.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);

  // Background image upload
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const createdUrlsRef = useRef<string[]>([]);

  // Timeline scrub & canvas click-to-edit
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<CalendarHitBox[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<CalendarCanvasTarget | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<CalendarCanvasTarget | null>(null);

  // Auto-focus refs when clicking canvas
  const dateSectionRef = useRef<HTMLDivElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const headlineInputRef = useRef<HTMLInputElement | null>(null);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);

  // Export
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<CalendarVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const activeTemplate = useMemo(() => getCalendarTemplate(config.templateId), [config.templateId]);
  const { width: canvasW, height: canvasH } = getCalendarCanvasSize(config.aspect);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CALENDAR_TEMPLATES.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.nameEn.toLowerCase().includes(q) ||
        t.nameUr.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.motion.toLowerCase().includes(q) ||
        String(t.index) === q
      );
    });
  }, [categoryFilter, searchQuery]);

  // Cleanup URLs on unmount
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Playback RAF Loop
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

  // Live Full-HD Canvas Render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const boxes: CalendarHitBox[] = [];
    renderCalendarFrame(ctx, canvasW, canvasH, config, currentTime, {
      isRecording: isPlaying,
      bgImage,
      hitBoxesOut: boxes,
      selectedTarget: isPlaying ? null : selectedTarget,
      hoveredTarget: isPlaying ? null : hoveredTarget,
    });
    hitBoxesRef.current = boxes;
  }, [config, currentTime, canvasW, canvasH, isPlaying, bgImage, selectedTarget, hoveredTarget]);

  const updateConfig = (patch: Partial<CalendarConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const applyTemplate = (tmpl: CalendarTemplateSpec) => {
    setConfig((prev) => ({
      ...prev,
      templateId: tmpl.id,
      accentColor: prev.useCustomAccent ? prev.accentColor : tmpl.palette.accent,
      fontFamily: prev.useCustomFont ? prev.fontFamily : tmpl.fontFamily,
    }));
    setGalleryOpen(false);
    setSelectedTarget(null);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleTargetDateString = (iso: string) => {
    const parts = iso.split('-').map((n) => Number(n));
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return;
    const [y, m, d] = parts;
    updateConfig({
      targetYear: y,
      targetMonth: Math.max(1, Math.min(12, m)),
      targetDay: clampDay(y, m, d),
    });
  };

  const handleStartDateString = (iso: string) => {
    const parts = iso.split('-').map((n) => Number(n));
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return;
    const [y, m, d] = parts;
    updateConfig({
      startMode: 'custom',
      startYear: y,
      startMonth: Math.max(1, Math.min(12, m)),
      startDay: clampDay(y, m, d),
    });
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

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(config.duration, Number(sec.toFixed(2))));
    setIsPlaying(false);
    setCurrentTime(clamped);
  };

  const timeFromClientX = (clientX: number): number => {
    if (!rulerRef.current) return 0;
    const rect = rulerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * config.duration).toFixed(2));
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvasW,
      y: ((e.clientY - rect.top) / rect.height) * canvasH,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPlaying) {
      if (hoveredTarget !== null) setHoveredTarget(null);
      return;
    }
    const pt = getCanvasPoint(e);
    if (!pt) return;
    const hit = hitTestCalendarCanvas(pt.x, pt.y, hitBoxesRef.current);
    if (hit !== hoveredTarget) setHoveredTarget(hit);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (!pt) return;
    if (isPlaying) setIsPlaying(false);
    const hit = hitTestCalendarCanvas(pt.x, pt.y, hitBoxesRef.current);
    setSelectedTarget(hit);
    if (!hit) return;

    setLeftTab('date');
    window.setTimeout(() => {
      if (hit === 'headline') {
        headlineInputRef.current?.focus();
        headlineInputRef.current?.select();
      } else if (hit === 'subtitle') {
        subtitleInputRef.current?.focus();
        subtitleInputRef.current?.select();
      } else if (hit === 'date') {
        dateSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        dateInputRef.current?.focus();
      }
    }, 40);
  };

  const handleExportPng = async () => {
    try {
      const res = await exportCalendarPng(config, currentTime, { bgImage });
      downloadBlob(res.blob, res.filename);
    } catch {
      // ignore
    }
  };

  const handleExportVideo = async () => {
    if (recordingPct !== null) return;
    setIsPlaying(false);
    setRecordError(null);
    setRecordedVideo(null);
    setRecordingPct(0);

    try {
      const res = await recordCalendarVideo(config, { bgImage }, (pct, sec) => {
        setRecordingPct(pct);
        setCurrentTime(sec);
      });
      setRecordingPct(null);
      setRecordedVideo(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setRecordingPct(null);
      setRecordError(err instanceof Error ? err.message : 'Failed to export calendar video');
    }
  };

  const playheadPct =
    config.duration > 0 ? Math.min(100, Math.max(0, (currentTime / config.duration) * 100)) : 0;
  const revealStartPct = Math.min(100, (config.revealStartSec / Math.max(0.1, config.duration)) * 100);
  const revealWidthPct = Math.min(
    100 - revealStartPct,
    (config.revealDurationSec / Math.max(0.1, config.duration)) * 100
  );
  const ticks: number[] = [];
  for (let t = 0; t <= Math.ceil(config.duration); t += 1) ticks.push(t);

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
              {copy.calBrowseAll} ({CALENDAR_TEMPLATES.length})
            </span>
          </button>

          {/* Quick Inline Starting Date -> Target Date Pickers right in top bar */}
          <div className="flex flex-wrap items-center gap-1.5 ps-2 border-s border-slate-200">
            <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
              <CalendarIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="whitespace-nowrap">{copy.calStartShort}</span>
              <input
                type="date"
                value={toIsoDate(config.startYear, config.startMonth, config.startDay)}
                onChange={(e) => handleStartDateString(e.target.value)}
                dir="ltr"
                className="px-2 py-1 text-xs font-mono font-semibold bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
              />
            </label>
            <span className="text-xs font-bold text-slate-400" aria-hidden="true">
              →
            </span>
            <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
              <span className="whitespace-nowrap">{copy.calTargetShort}</span>
              <input
                type="date"
                value={toIsoDate(config.targetYear, config.targetMonth, config.targetDay)}
                onChange={(e) => handleTargetDateString(e.target.value)}
                dir="ltr"
                className="px-2 py-1 text-xs font-mono font-semibold bg-white border border-blue-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: config.headline.trim() || `${config.targetDay}/${config.targetMonth}/${config.targetYear}`,
                  toolId: 'animated-calendar',
                  duration: config.duration,
                  defaultTransparentBg: true,
                  defaultScale: 0.72,
                  payload: {
                    kind: 'animated-calendar',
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
                  ['templates', `${copy.calTabTemplates} (${CALENDAR_TEMPLATES.length})`],
                  ['date', copy.calTabDateText],
                  ['style', copy.calTabStyleBg],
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
            {/* ==================== TAB 1: 120 TEMPLATES BROWSER ==================== */}
            {leftTab === 'templates' && (
              <section className="space-y-3">
                {/* Search Input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.calSearchPlaceholder}
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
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

                {/* Category Filter Buttons */}
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {copy.calCatAll} ({CALENDAR_TEMPLATES.length})
                  </button>
                  {CALENDAR_CATEGORIES.map((cat) => {
                    const cnt = CALENDAR_TEMPLATES.filter((t) => t.category === cat.id).length;
                    return (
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
                        {lang === 'ur' ? cat.nameUr : cat.nameEn} ({cnt})
                      </button>
                    );
                  })}
                </div>

                {/* Live 2-Column Visual Templates Grid */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {filteredTemplates.map((tmpl) => (
                    <CalendarTemplateThumb
                      key={tmpl.id}
                      tmpl={tmpl}
                      active={config.templateId === tmpl.id}
                      lang={lang}
                      year={config.targetYear}
                      month={config.targetMonth}
                      day={config.targetDay}
                      onSelect={applyTemplate}
                    />
                  ))}
                </div>

                {filteredTemplates.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6">
                    {copy.calNoMatches}
                  </p>
                )}
              </section>
            )}

            {/* ==================== TAB 2: CUSTOM DATE & TEXT ==================== */}
            {leftTab === 'date' && (
              <section className="space-y-4">
                {/* Starting Date & Target Date Controls (Both Always Visible) */}
                <div
                  ref={dateSectionRef}
                  className={`space-y-3 rounded-xl transition-all ${
                    selectedTarget === 'date'
                      ? 'p-2.5 -mx-1 bg-blue-50/70 ring-2 ring-blue-600 border border-blue-200'
                      : ''
                  }`}
                >
                  {/* 1. Starting Date Card */}
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {copy.calStartDateLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date(
                            config.targetYear,
                            config.targetMonth - 1,
                            clampDay(config.targetYear, config.targetMonth, config.targetDay)
                          );
                          d.setDate(d.getDate() - 12);
                          updateConfig({
                            startMode: 'custom',
                            startYear: d.getFullYear(),
                            startMonth: d.getMonth() + 1,
                            startDay: d.getDate(),
                          });
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copy.calAutoStartHelper}
                      </button>
                    </div>

                    <input
                      type="date"
                      value={toIsoDate(config.startYear, config.startMonth, config.startDay)}
                      onChange={(e) => handleStartDateString(e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    />

                    <div className="grid grid-cols-3 gap-2" dir="ltr">
                      <div className="space-y-0.5">
                        <label className="block text-[10px] font-medium text-slate-500">
                          {copy.calDayLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={config.startDay}
                          onChange={(e) =>
                            updateConfig({
                              startMode: 'custom',
                              startDay: clampDay(
                                config.startYear,
                                config.startMonth,
                                Number(e.target.value) || 1
                              ),
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums font-semibold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="block text-[10px] font-medium text-slate-500">
                          {copy.calMonthLabel}
                        </label>
                        <select
                          value={config.startMonth}
                          onChange={(e) => {
                            const m = Number(e.target.value);
                            updateConfig({
                              startMode: 'custom',
                              startMonth: m,
                              startDay: clampDay(config.startYear, m, config.startDay),
                            });
                          }}
                          className="w-full px-1.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900"
                        >
                          {MONTH_NAMES_SHORT.map((mn, idx) => (
                            <option key={mn} value={idx + 1}>
                              {idx + 1} · {mn}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-0.5">
                        <label className="block text-[10px] font-medium text-slate-500">
                          {copy.calYearLabel}
                        </label>
                        <input
                          type="number"
                          min={1000}
                          max={2999}
                          value={config.startYear}
                          onChange={(e) => {
                            const y = Math.max(1000, Math.min(2999, Number(e.target.value) || 2026));
                            updateConfig({
                              startMode: 'custom',
                              startYear: y,
                              startDay: clampDay(y, config.startMonth, config.startDay),
                            });
                          }}
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums font-semibold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2. Target Date Card */}
                  <div className="p-3 rounded-xl border border-blue-200/80 bg-blue-50/40 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {copy.calTargetDate}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          updateConfig({
                            targetYear: now.getFullYear(),
                            targetMonth: now.getMonth() + 1,
                            targetDay: now.getDate(),
                          });
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copy.calTodayBtn}
                      </button>
                    </div>

                    <input
                      ref={dateInputRef}
                      type="date"
                      value={toIsoDate(config.targetYear, config.targetMonth, config.targetDay)}
                      onChange={(e) => handleTargetDateString(e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-blue-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    />

                    {/* Explicit Day / Month / Year numeric inputs for any historical or future year */}
                    <div className="grid grid-cols-3 gap-2" dir="ltr">
                      <div className="space-y-0.5">
                        <label className="block text-[10px] font-medium text-slate-500">
                          {copy.calDayLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={config.targetDay}
                          onChange={(e) =>
                            updateConfig({
                              targetDay: clampDay(
                                config.targetYear,
                                config.targetMonth,
                                Number(e.target.value) || 1
                              ),
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums font-semibold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="block text-[10px] font-medium text-slate-500">
                          {copy.calMonthLabel}
                        </label>
                        <select
                          value={config.targetMonth}
                          onChange={(e) => {
                            const m = Number(e.target.value);
                            updateConfig({
                              targetMonth: m,
                              targetDay: clampDay(config.targetYear, m, config.targetDay),
                            });
                          }}
                          className="w-full px-1.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900"
                        >
                          {MONTH_NAMES_SHORT.map((mn, idx) => (
                            <option key={mn} value={idx + 1}>
                              {idx + 1} · {mn}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-0.5">
                        <label className="block text-[10px] font-medium text-slate-500">
                          {copy.calYearLabel}
                        </label>
                        <input
                          type="number"
                          min={1000}
                          max={2999}
                          value={config.targetYear}
                          onChange={(e) => {
                            const y = Math.max(1000, Math.min(2999, Number(e.target.value) || 2026));
                            updateConfig({
                              targetYear: y,
                              targetDay: clampDay(y, config.targetMonth, config.targetDay),
                            });
                          }}
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums font-semibold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed px-0.5">
                    {copy.calStartDateHint}
                  </p>
                </div>

                <hr className="border-slate-200" />

                {/* Custom Text (Headline, Subtitle & Format) */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.calCustomTextTitle}
                  </span>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium text-slate-600">
                        {copy.calHeadlineLabel}
                      </label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showHeadline}
                          onChange={(e) => updateConfig({ showHeadline: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span>{copy.calShowToggle}</span>
                      </label>
                    </div>
                    <input
                      ref={headlineInputRef}
                      type="text"
                      value={config.headline}
                      onChange={(e) => updateConfig({ headline: e.target.value })}
                      className={`w-full px-2.5 py-1.5 text-xs font-semibold bg-white border rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 ${
                        selectedTarget === 'headline'
                          ? 'border-blue-600 ring-2 ring-blue-500/30'
                          : 'border-slate-200'
                      }`}
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium text-slate-600">
                        {copy.calSubtitleLabel}
                      </label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showSubtitle}
                          onChange={(e) => updateConfig({ showSubtitle: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span>{copy.calShowToggle}</span>
                      </label>
                    </div>
                    <input
                      ref={subtitleInputRef}
                      type="text"
                      value={config.subtitle}
                      onChange={(e) => updateConfig({ subtitle: e.target.value })}
                      className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg text-slate-800 focus:outline-none focus:border-blue-600 ${
                        selectedTarget === 'subtitle'
                          ? 'border-blue-600 ring-2 ring-blue-500/30'
                          : 'border-slate-200'
                      }`}
                    />
                  </div>

                  {/* Date Format & Toggles */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-slate-600">
                      {copy.calDateFormatLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5" dir="ltr">
                      {(
                        [
                          'MMM DD, YYYY',
                          'DD MMM YYYY',
                          'DD / MM / YYYY',
                          'MMMM DD',
                        ] as CalendarDateFormat[]
                      ).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => updateConfig({ dateFormat: fmt })}
                          className={`px-2 py-1.5 text-[11px] font-mono rounded-lg border cursor-pointer truncate ${
                            config.dateFormat === fmt
                              ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {formatCalendarDate(
                            config.targetYear,
                            config.targetMonth,
                            config.targetDay,
                            fmt,
                            config.showYear
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showWeekday}
                        onChange={(e) => updateConfig({ showWeekday: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span>{copy.calShowWeekday}</span>
                    </label>
                    <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showYear}
                        onChange={(e) => updateConfig({ showYear: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span>{copy.calShowYear}</span>
                    </label>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 3: STYLE, TIMELINE & BG ==================== */}
            {leftTab === 'style' && (
              <section className="space-y-4">
                {/* Accent Color Override */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.calAccentColor}
                    </span>
                    {config.useCustomAccent && (
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig({
                            useCustomAccent: false,
                            accentColor: activeTemplate.palette.accent,
                          })
                        }
                        className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                      >
                        {copy.resetSettings}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <input
                      type="color"
                      value={config.useCustomAccent ? config.accentColor : activeTemplate.palette.accent}
                      onChange={(e) =>
                        updateConfig({ useCustomAccent: true, accentColor: e.target.value })
                      }
                      className="w-7 h-7 rounded-md border border-slate-300 p-0 bg-transparent cursor-pointer"
                    />
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateConfig({ useCustomAccent: true, accentColor: hex })}
                        className={`w-5 h-5 rounded-full border cursor-pointer ${
                          config.useCustomAccent && config.accentColor.toLowerCase() === hex.toLowerCase()
                            ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Font & Scale */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-900">
                      {copy.t3dFontFamily}
                    </label>
                    <select
                      value={config.useCustomFont ? config.fontFamily : activeTemplate.fontFamily}
                      onChange={(e) =>
                        updateConfig({
                          useCustomFont: true,
                          fontFamily: e.target.value as CalendarFontId,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.calScaleSize}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {Math.round(config.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={65}
                      max={135}
                      step={5}
                      value={Math.round(config.scale * 100)}
                      onChange={(e) => updateConfig({ scale: Number(e.target.value) / 100 })}
                      className="studio-slider"
                    />
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Timeline Timing Controls */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.calTimelineTiming}
                  </span>

                  <div className="space-y-1">
                    <span className="block text-[11px] text-slate-600">{copy.brollSceneDuration}</span>
                    <div className="grid grid-cols-6 gap-1" dir="ltr">
                      {DURATION_OPTIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => updateConfig({ duration: sec })}
                          className={`py-1.5 text-xs font-mono rounded-md border cursor-pointer ${
                            config.duration === sec
                              ? 'border-blue-600 bg-blue-50 text-blue-800 font-bold'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.calRevealSpeed}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {config.revealDurationSec.toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={Math.max(1.5, config.duration - 0.5)}
                      step={0.1}
                      value={config.revealDurationSec}
                      onChange={(e) => updateConfig({ revealDurationSec: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] text-slate-600">{copy.calExitAnim}</span>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ['none', 'Hold'],
                          ['fade', 'Fade'],
                          ['slide-down', 'Slide'],
                          ['zoom-out', 'Zoom'],
                        ] as [CalendarExitAnim, string][]
                      ).map(([ex, lbl]) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => updateConfig({ exitAnim: ex })}
                          className={`py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                            config.exitAnim === ex
                              ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Background Modes */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowBgModeTitle}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['template', copy.calBgTemplate],
                        ['transparent', copy.frBgTransparentShort],
                        ['chroma', copy.colorGreen],
                        ['dark', copy.chBgDark],
                        ['light', copy.chBgLight],
                        ['gradient', copy.flowBgGradient],
                        ['solid', copy.flowBgSolid],
                        ['image', copy.flowBgImage],
                      ] as [CalendarBgMode, string][]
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
                      {CALENDAR_BG_GRADIENTS.map((g) => (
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

        {/* Right Side: Live Full-HD Calendar Stage + Interactive Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[540px] bg-slate-100/80">
          {/* Context Strip */}
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0" dir="ltr">
                #{activeTemplate.index}
              </span>
              <span className="font-semibold text-slate-800 truncate">
                {lang === 'ur' ? activeTemplate.nameUr : activeTemplate.nameEn}
              </span>
              <span aria-hidden="true">·</span>
              <MousePointerClick className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate hidden sm:inline">{copy.calClickHint}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedTarget(null);
                setCurrentTime(0);
                setIsPlaying(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3 h-3" />
              <span>{copy.brollPlay}</span>
            </button>
          </div>

          {/* Interactive Stage */}
          <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0">
            <canvas
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerLeave={() => setHoveredTarget(null)}
              onPointerDown={handleCanvasPointerDown}
              style={{ aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9' }}
              className={`max-w-full max-h-full w-auto h-auto rounded-xl shadow-sm border border-slate-300/80 ${
                hoveredTarget && !isPlaying ? 'cursor-pointer' : 'cursor-default'
              } ${config.bgMode === 'transparent' ? 'checker-light' : 'bg-slate-950'}`}
            />
          </div>

          {/* Bottom Interactive Timeline */}
          <section
            className="h-[158px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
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

              <span className="text-[11px] font-mono tabular-nums font-medium text-slate-600" dir="ltr">
                {formatCalendarDate(
                  config.startYear,
                  config.startMonth,
                  config.startDay,
                  config.dateFormat,
                  config.showYear
                )}{' '}
                →{' '}
                <strong className="text-slate-900">
                  {formatCalendarDate(
                    config.targetYear,
                    config.targetMonth,
                    config.targetDay,
                    config.dateFormat,
                    config.showYear
                  )}
                </strong>
              </span>
            </div>

            <div className="flex-1 flex flex-col px-4 py-2 gap-2.5 overflow-hidden" dir="ltr">
              {/* Scrubbable Time Ruler */}
              <div
                ref={rulerRef}
                onPointerDown={(e) => {
                  setIsScrubbing(true);
                  seekTo(timeFromClientX(e.clientX));
                }}
                className="relative h-6 border-b border-slate-200 cursor-ew-resize shrink-0"
              >
                {ticks.map((t) => {
                  const pct = (t / Math.max(0.1, config.duration)) * 100;
                  return (
                    <div
                      key={t}
                      style={{ left: `${pct}%` }}
                      className="absolute top-0 bottom-0 flex flex-col justify-between"
                    >
                      <span className="text-[10px] font-mono tabular-nums text-slate-400 -translate-x-1/2">
                        {t}s
                      </span>
                      <span className="w-px h-1.5 bg-slate-300" />
                    </div>
                  );
                })}

                <div
                  style={{ left: `${playheadPct}%` }}
                  className="absolute top-0 bottom-[-70px] w-0.5 bg-blue-600 pointer-events-none z-20"
                >
                  <div className="w-2.5 h-2.5 -ml-[4px] -mt-0.5 rounded-full bg-blue-600 border-2 border-white shadow-xs" />
                </div>
              </div>

              {/* Animation Phase Track (Reveal Motion + Locked Hold) */}
              <div
                onPointerDown={(e) => {
                  setIsScrubbing(true);
                  seekTo(timeFromClientX(e.clientX));
                }}
                className="relative h-9 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden cursor-ew-resize"
              >
                <div
                  style={{ left: `${revealStartPct}%`, width: `${revealWidthPct}%` }}
                  className="absolute inset-y-1 rounded-md bg-blue-600/90 flex items-center justify-center px-2"
                >
                  <span className="text-[10px] font-semibold text-white truncate">
                    {lang === 'ur' ? activeTemplate.nameUr : activeTemplate.nameEn}
                  </span>
                </div>
                <div
                  style={{
                    left: `${revealStartPct + revealWidthPct}%`,
                    width: `${Math.max(0, 100 - (revealStartPct + revealWidthPct))}%`,
                  }}
                  className="absolute inset-y-1 rounded-r-md bg-emerald-500/20 border-l border-emerald-500/50 flex items-center px-2"
                >
                  <span className="text-[10px] font-mono font-semibold text-emerald-800 truncate">
                    LOCKED · {String(config.targetDay).padStart(2, '0')} {MONTH_NAMES_SHORT[config.targetMonth - 1]} {config.targetYear}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Full-Screen 120-Template Gallery Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-6xl h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {copy.calGalleryTitle} ({CALENDAR_TEMPLATES.length})
                </h2>
                <p className="text-xs text-slate-500">{copy.calGallerySubtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.calSearchPlaceholder}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category Bar */}
            <div className="px-5 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {copy.calCatAll} ({CALENDAR_TEMPLATES.length})
              </button>
              {CALENDAR_CATEGORIES.map((cat) => {
                const cnt = CALENDAR_TEMPLATES.filter((t) => t.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      categoryFilter === cat.id
                        ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'ur' ? cat.nameUr : cat.nameEn} ({cnt})
                  </button>
                );
              })}
            </div>

            {/* 4-Column Responsive Gallery Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {filteredTemplates.map((tmpl) => (
                  <CalendarTemplateThumb
                    key={tmpl.id}
                    tmpl={tmpl}
                    active={config.templateId === tmpl.id}
                    lang={lang}
                    year={config.targetYear}
                    month={config.targetMonth}
                    day={config.targetDay}
                    onSelect={applyTemplate}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Result Banner */}
      {recordedVideo && (
        <div className="absolute bottom-5 right-5 z-40 max-w-sm p-4 rounded-xl bg-white border border-slate-200 shadow-lg flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5 flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-900">{copy.brollVideoReadyTitle}</p>
            <p className="text-[11px] text-slate-600">
              {copy.brollVideoReadyDesc(config.duration, formatBytes(recordedVideo.blob.size))}
            </p>
            <button
              type="button"
              onClick={() => downloadBlob(recordedVideo.blob, recordedVideo.filename)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{copy.brollDownloadVideo}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setRecordedVideo(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {recordError && (
        <div className="absolute bottom-5 right-5 z-40 max-w-sm p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-2">
          <span>{recordError}</span>
          <button
            type="button"
            onClick={() => setRecordError(null)}
            className="text-red-500 hover:text-red-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
