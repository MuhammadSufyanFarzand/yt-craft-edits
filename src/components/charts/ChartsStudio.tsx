import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart2,
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Loader2,
  Minus,
  MousePointerClick,
  Pause,
  PieChart,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingUp,
  Tv,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import {
  ChartCanvasTarget,
  ChartHitBox,
  ChartVideoExportResult,
  evaluateChartStateAtTime,
  exportChartSnapshotPng,
  formatChartNumber,
  getChartCanvasSize,
  getSortedKeyframes,
  hitTestChartCanvas,
  isSameChartTarget,
  recordChartVideo,
  renderChartFrame,
} from '../../lib/chartsEngine';
import { CopySet, Lang } from '../../lib/i18n';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  CHART_BADGE_ICONS,
  CHART_COLOR_SWATCHES,
  CHART_GRADIENTS,
  CHART_TEMPLATES,
  ChartBgMode,
  ChartConfig,
  ChartEasing,
  ChartFontId,
  ChartImagePlacement,
  ChartImageShape,
  ChartKeyframe,
  ChartNumberFormat,
  ChartScaleMode,
  ChartSeriesItem,
  ChartType,
  createDefaultChartConfig,
} from '../../types/charts';

type LeftTab = 'data' | 'style' | 'motion';

import { MasterClipDraft } from '../../types/masterStudio';

interface ChartsStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const DURATION_OPTIONS = [4, 6, 8, 10, 12, 16];
const FONT_OPTIONS: ChartFontId[] = [
  'Plus Jakarta Sans',
  'Montserrat',
  'Bebas Neue',
  'Oswald',
  'Syne',
  'JetBrains Mono',
];

export function ChartsStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: ChartsStudioProps) {
  const [config, setConfig] = useState<ChartConfig>(() => createDefaultChartConfig('16:9'));
  const [activeTemplateId, setActiveTemplateId] = useState<string>('10k-vs-90k');
  const [leftTab, setLeftTab] = useState<LeftTab>('data');
  const [activeKfId, setActiveKfId] = useState<string>('kf-target');

  // Playback
  const [currentTime, setCurrentTime] = useState<number>(4.2);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);
  const [renderTick, setRenderTick] = useState<number>(0);

  // Loaded media maps
  const [seriesImages, setSeriesImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const imageUploadSeriesIdRef = useRef<string | null>(null);
  const seriesImgInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const createdUrlsRef = useRef<string[]>([]);

  // Timeline drag / scrub
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [draggingKfId, setDraggingKfId] = useState<string | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Direct Canvas Click-to-Edit state & sidebar auto-focus refs
  const [selectedTarget, setSelectedTarget] = useState<ChartCanvasTarget | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<ChartCanvasTarget | null>(null);
  const hitBoxesRef = useRef<ChartHitBox[]>([]);
  const titleSectionRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);
  const stageSectionRef = useRef<HTMLDivElement | null>(null);
  const stageInputRef = useRef<HTMLInputElement | null>(null);
  const seriesCardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const seriesNameRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const seriesValueRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const seriesImageBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Export
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<ChartVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const { width: canvasW, height: canvasH } = getChartCanvasSize(config.aspect);
  const sortedKeyframes = useMemo(() => getSortedKeyframes(config.keyframes), [config.keyframes]);
  const activeKf: ChartKeyframe =
    sortedKeyframes.find((k) => k.id === activeKfId) ??
    sortedKeyframes[sortedKeyframes.length - 1] ??
    sortedKeyframes[0];

  const liveEval = useMemo(
    () => evaluateChartStateAtTime(config, currentTime),
    [config, currentTime]
  );

  // Cleanup created object URLs on unmount
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Playback RAF loop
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

    const boxes: ChartHitBox[] = [];
    renderChartFrame(ctx, canvasW, canvasH, config, currentTime, {
      isRecording: isPlaying,
      bgImage,
      seriesImages,
      hitBoxesOut: boxes,
      selectedTarget: isPlaying ? null : selectedTarget,
      hoveredTarget: isPlaying ? null : hoveredTarget,
    });
    hitBoxesRef.current = boxes;
  }, [
    config,
    currentTime,
    canvasW,
    canvasH,
    isPlaying,
    bgImage,
    seriesImages,
    renderTick,
    selectedTarget,
    hoveredTarget,
  ]);

  const updateConfig = (patch: Partial<ChartConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const applyTemplate = (tmplId: string) => {
    const tmpl = CHART_TEMPLATES.find((t) => t.id === tmplId);
    if (!tmpl) return;
    const nextCfg = tmpl.build(config.aspect);
    setConfig(nextCfg);
    setActiveTemplateId(tmplId);
    setSelectedTarget(null);
    setHoveredTarget(null);
    const lastKf = nextCfg.keyframes[nextCfg.keyframes.length - 1];
    if (lastKf) setActiveKfId(lastKf.id);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const updateSeries = (seriesId: string, patch: Partial<ChartSeriesItem>) => {
    setConfig((prev) => ({
      ...prev,
      series: prev.series.map((s) => (s.id === seriesId ? { ...s, ...patch } : s)),
    }));
  };

  const setComparisonCount = (rawCount: number) => {
    const targetCount = Math.max(1, Math.min(12, Math.round(rawCount)));
    setConfig((prev) => {
      const currentCount = prev.series.length;
      if (targetCount === currentCount) return prev;

      if (targetCount < currentCount) {
        const kept = prev.series.slice(0, targetCount);
        const keptIds = new Set(kept.map((s) => s.id));
        return {
          ...prev,
          series: kept,
          keyframes: prev.keyframes.map((kf) => {
            const nextVals: Record<string, number> = {};
            for (const [k, v] of Object.entries(kf.values)) {
              if (keptIds.has(k)) nextVals[k] = v;
            }
            return { ...kf, values: nextVals };
          }),
        };
      }

      // Grow comparison board cleanly up to targetCount
      const usedColors = new Set(prev.series.map((s) => s.color.toLowerCase()));
      const availableColors = CHART_COLOR_SWATCHES.filter((c) => !usedColors.has(c.toLowerCase()));

      // Compute clean proportional scale from existing keyframes
      const sorted = getSortedKeyframes(prev.keyframes);
      const firstKfId = sorted[0]?.id;
      const firstIsAllZero =
        sorted[0] != null && Object.values(sorted[0].values).every((v) => !v || v <= 0);
      let existingPeak = 0;
      for (const kf of sorted) {
        for (const v of Object.values(kf.values)) {
          if (v > existingPeak) existingPeak = v;
        }
      }
      if (existingPeak <= 0) existingPeak = 90000;

      const addedSeries: ChartSeriesItem[] = [];
      const toAdd = targetCount - currentCount;
      for (let i = 0; i < toAdd; i++) {
        const idx = currentCount + i;
        const id = `s-${Date.now().toString(36)}-${idx}`;
        const color =
          availableColors[i] ?? CHART_COLOR_SWATCHES[idx % CHART_COLOR_SWATCHES.length];
        const iconPreset = CHART_BADGE_ICONS[(idx % (CHART_BADGE_ICONS.length - 1)) + 1];
        addedSeries.push({
          id,
          name: `${lang === 'ur' ? 'آئٹم' : 'Item'} ${idx + 1}`,
          color,
          badgeIconId: iconPreset.id,
          visible: true,
        });
      }

      const kfCount = Math.max(1, sorted.length - 1);
      const kfOrderMap = new Map<string, number>();
      sorted.forEach((k, idx) => kfOrderMap.set(k.id, idx));

      const nextKeyframes = prev.keyframes.map((kf) => {
        const kPos = kfOrderMap.get(kf.id) ?? 0;
        const stageFrac = kPos / kfCount;
        const nextVals = { ...kf.values };
        addedSeries.forEach((ser, addIdx) => {
          if (kf.id === firstKfId && firstIsAllZero) {
            nextVals[ser.id] = 0;
          } else {
            // Varied balanced heights so custom board immediately looks vivid & comparable
            const tierFactor = 0.35 + ((currentCount + addIdx) % 5) * 0.14;
            const raw = existingPeak * tierFactor * (0.28 + 0.72 * stageFrac);
            const roundUnit =
              existingPeak >= 10000 ? 1000 : existingPeak >= 1000 ? 100 : existingPeak >= 100 ? 10 : 1;
            nextVals[ser.id] = Math.max(roundUnit, Math.round(raw / roundUnit) * roundUnit);
          }
        });
        return { ...kf, values: nextVals };
      });

      return {
        ...prev,
        series: [...prev.series, ...addedSeries],
        keyframes: nextKeyframes,
      };
    });

    if (
      selectedTarget?.kind === 'series' &&
      !config.series.slice(0, targetCount).some((s) => s.id === selectedTarget.seriesId)
    ) {
      setSelectedTarget(null);
    }
  };

  const addSeriesItem = () => {
    setComparisonCount(config.series.length + 1);
  };

  const deleteSeriesItem = (seriesId: string) => {
    if (config.series.length <= 1) return;
    setConfig((prev) => ({
      ...prev,
      series: prev.series.filter((s) => s.id !== seriesId),
      keyframes: prev.keyframes.map((kf) => {
        const copyVals = { ...kf.values };
        delete copyVals[seriesId];
        return { ...kf, values: copyVals };
      }),
    }));
    if (selectedTarget?.kind === 'series' && selectedTarget.seriesId === seriesId) {
      setSelectedTarget(null);
    }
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

  const focusAndHighlightTarget = (target: ChartCanvasTarget) => {
    setSelectedTarget(target);
    if (target.kind === 'title' || target.kind === 'subtitle') {
      setLeftTab('style');
      window.setTimeout(() => {
        titleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        const input = target.kind === 'title' ? titleInputRef.current : subtitleInputRef.current;
        input?.focus();
        input?.select();
      }, 40);
      return;
    }

    if (target.kind === 'stage') {
      setLeftTab('data');
      if (target.keyframeId) {
        const found = config.keyframes.find((k) => k.id === target.keyframeId);
        if (found) {
          setActiveKfId(found.id);
          seekTo(found.time);
        }
      }
      window.setTimeout(() => {
        stageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        stageInputRef.current?.focus();
        stageInputRef.current?.select();
      }, 40);
      return;
    }

    if (target.kind === 'series') {
      setLeftTab('data');
      window.setTimeout(() => {
        const card = seriesCardRefs.current.get(target.seriesId);
        card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        if (target.part === 'label') {
          const nameInput = seriesNameRefs.current.get(target.seriesId);
          nameInput?.focus();
          nameInput?.select();
        } else if (target.part === 'value') {
          const valInput = seriesValueRefs.current.get(target.seriesId);
          valInput?.focus();
          valInput?.select();
        } else if (target.part === 'image') {
          const imgBtn = seriesImageBtnRefs.current.get(target.seriesId);
          imgBtn?.focus();
        }
      }, 40);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPlaying) {
      if (hoveredTarget !== null) setHoveredTarget(null);
      return;
    }
    const pt = getCanvasPoint(e);
    if (!pt) return;
    const hit = hitTestChartCanvas(pt.x, pt.y, hitBoxesRef.current);
    if (!isSameChartTarget(hit, hoveredTarget)) {
      setHoveredTarget(hit);
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (!pt) return;
    if (isPlaying) {
      setIsPlaying(false);
    }
    const hit = hitTestChartCanvas(pt.x, pt.y, hitBoxesRef.current);
    if (!hit) {
      setSelectedTarget(null);
      return;
    }
    focusAndHighlightTarget(hit);
  };

  const updateKeyframeValue = (kfId: string, seriesId: string, numVal: number) => {
    const safe = Number.isFinite(numVal) ? Math.max(0, numVal) : 0;
    setConfig((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf) =>
        kf.id === kfId ? { ...kf, values: { ...kf.values, [seriesId]: safe } } : kf
      ),
    }));
  };

  const updateKeyframeMeta = (kfId: string, patch: Partial<Pick<ChartKeyframe, 'label' | 'time'>>) => {
    setConfig((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf) => (kf.id === kfId ? { ...kf, ...patch } : kf)),
    }));
  };

  const addKeyframeStage = (atTime?: number) => {
    const targetT =
      atTime !== undefined
        ? Math.max(0.1, Math.min(config.duration - 0.1, Number(atTime.toFixed(2))))
        : Number(
            Math.min(
              config.duration - 0.2,
              (sortedKeyframes[sortedKeyframes.length - 1]?.time ?? 2) + 1.4
            ).toFixed(2)
          );

    // Seed new stage with current interpolated values (or slightly varied so rise/fall is instant to tweak)
    const snapshot = evaluateChartStateAtTime(config, targetT);
    const values: Record<string, number> = {};
    config.series.forEach((s) => {
      values[s.id] = Math.round(snapshot.values[s.id] ?? 0);
    });

    const id = `kf-${Date.now().toString(36)}`;
    const newKf: ChartKeyframe = {
      id,
      time: targetT,
      label: `Stage ${config.keyframes.length + 1}`,
      values,
    };

    setConfig((prev) => ({
      ...prev,
      keyframes: [...prev.keyframes, newKf],
    }));
    setActiveKfId(id);
    setIsPlaying(false);
    setCurrentTime(targetT);
  };

  const deleteKeyframeStage = (kfId: string) => {
    if (config.keyframes.length <= 2) return;
    const remaining = config.keyframes.filter((k) => k.id !== kfId);
    setConfig((prev) => ({ ...prev, keyframes: remaining }));
    if (activeKfId === kfId && remaining.length > 0) {
      setActiveKfId(remaining[remaining.length - 1].id);
    }
  };

  const triggerBarImageUpload = (seriesId: string) => {
    imageUploadSeriesIdRef.current = seriesId;
    seriesImgInputRef.current?.click();
  };

  const handleBarImageSelected = (file: File | undefined) => {
    const seriesId = imageUploadSeriesIdRef.current;
    if (!file || !seriesId) return;
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.push(url);
    loadImageElement(url).then((img) => {
      setSeriesImages((prev) => {
        const next = new Map(prev);
        next.set(seriesId, img);
        return next;
      });
      updateSeries(seriesId, { imageUrl: url });
      setRenderTick((n) => n + 1);
    });
  };

  const handleRemoveBarImage = (seriesId: string) => {
    setSeriesImages((prev) => {
      const next = new Map(prev);
      next.delete(seriesId);
      return next;
    });
    updateSeries(seriesId, { imageUrl: undefined });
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

  const handleTimelinePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingKfId) {
      const t = timeFromClientX(e.clientX);
      updateKeyframeMeta(draggingKfId, { time: t });
      setCurrentTime(t);
      return;
    }
    if (isScrubbing) {
      seekTo(timeFromClientX(e.clientX));
    }
  };

  const handleExportPng = async () => {
    try {
      const res = await exportChartSnapshotPng(config, currentTime, {
        bgImage,
        seriesImages,
      });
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
      const res = await recordChartVideo(
        config,
        { bgImage, seriesImages },
        (pct, sec) => {
          setRecordingPct(pct);
          setCurrentTime(sec);
        }
      );
      setRecordingPct(null);
      setRecordedVideo(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setRecordingPct(null);
      setRecordError(err instanceof Error ? err.message : 'Failed to export graph video');
    }
  };

  const playheadPct =
    config.duration > 0 ? Math.min(100, Math.max(0, (currentTime / config.duration) * 100)) : 0;
  const ticks: number[] = [];
  const tickStep = config.duration > 10 ? 2 : 1;
  for (let t = 0; t <= Math.ceil(config.duration); t += tickStep) ticks.push(t);

  const isSimpleTwoStage = sortedKeyframes.length === 2;
  const firstKf = sortedKeyframes[0];
  const lastKf = sortedKeyframes[sortedKeyframes.length - 1];

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[820px] lg:h-[900px]">
      <input
        ref={seriesImgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleBarImageSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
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

      {/* Top Studio Bar: Templates + YouTube Video (16:9) / Shorts (9:16) + Export */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* 2 Video Frames: YouTube Full Video (16:9) & YouTube Shorts (9:16) */}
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

          {/* Built-in Ready Chart Templates */}
          <div className="hidden lg:flex items-center gap-1 ps-2 border-s border-slate-200">
            {CHART_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTemplate(t.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTemplateId === t.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {lang === 'ur' ? t.nameUr : t.nameEn}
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
                  name: config.title.trim() || 'Animated Graph',
                  toolId: 'animated-charts',
                  duration: config.duration,
                  defaultTransparentBg: config.bgMode === 'transparent',
                  defaultScale: 0.88,
                  payload: {
                    kind: 'animated-charts',
                    config: {
                      ...config,
                      series: config.series.map((s) => ({ ...s })),
                      keyframes: config.keyframes.map((k) => ({ ...k, values: { ...k.values } })),
                    },
                    seriesImages: new Map(seriesImages),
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

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Control Rail */}
        <aside className="w-full lg:w-[368px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* 3 Focused Tabs */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['data', copy.chTabData],
                  ['style', copy.chTabStyle],
                  ['motion', copy.chTabMotion],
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

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {/* ==================== TAB 1: DATA, BARS & IMAGES ==================== */}
            {leftTab === 'data' && (
              <section className="space-y-4">
                {/* Mobile Template Picker */}
                <div className="lg:hidden space-y-1.5">
                  <select
                    value={activeTemplateId}
                    onChange={(e) => applyTemplate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    {CHART_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {lang === 'ur' ? t.nameUr : t.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Graph Type Selector (6 Chart Types) */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.chGraphType}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['bar-vertical', copy.chTypeBarV, BarChart3],
                        ['bar-horizontal', copy.chTypeBarH, BarChart2],
                        ['line', copy.chTypeLine, TrendingUp],
                        ['area', copy.chTypeArea, Activity],
                        ['donut', copy.chTypeDonut, PieChart],
                        ['versus', copy.chTypeVersus, SlidersHorizontal],
                      ] as [ChartType, string, React.FC<{ className?: string }>][]
                    ).map(([ct, lbl, Icon]) => (
                      <button
                        key={ct}
                        type="button"
                        onClick={() => updateConfig({ chartType: ct })}
                        className={`inline-flex flex-col items-center justify-center gap-1 px-2 py-2 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                          config.chartType === ct
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="truncate max-w-full">{lbl}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Number of Comparisons Selector (2, 3, 4, 5, 6, 8 or 1–12) */}
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.chComparisonCount}
                    </span>
                    <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5" dir="ltr">
                      <button
                        type="button"
                        disabled={config.series.length <= 1}
                        onClick={() => setComparisonCount(config.series.length - 1)}
                        className="w-6 h-6 inline-flex items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                        aria-label="Decrease comparisons"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono font-bold tabular-nums text-slate-900">
                        {config.series.length}
                      </span>
                      <button
                        type="button"
                        disabled={config.series.length >= 12}
                        onClick={() => setComparisonCount(config.series.length + 1)}
                        className="w-6 h-6 inline-flex items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                        aria-label="Increase comparisons"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 gap-1" dir="ltr">
                    {[2, 3, 4, 5, 6, 8].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setComparisonCount(cnt)}
                        className={`py-1.5 text-xs font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                          config.series.length === cnt
                            ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Timeline Stages / Keyframes (Rise & Fall Editor) */}
                <div
                  ref={stageSectionRef}
                  className={`space-y-2.5 rounded-xl transition-all ${
                    selectedTarget?.kind === 'stage'
                      ? 'p-2.5 -mx-1 bg-blue-50/70 ring-2 ring-blue-600 border border-blue-200'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {selectedTarget?.kind === 'stage'
                        ? copy.chEditingStageBanner
                        : copy.chStagesTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => addKeyframeStage()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{copy.chAddStage.replace(/^\+\s*/, '')}</span>
                    </button>
                  </div>

                  {/* Stage Selector Buttons */}
                  <div className="flex flex-wrap gap-1.5">
                    {sortedKeyframes.map((kf) => {
                      const isSel = activeKf?.id === kf.id;
                      return (
                        <button
                          key={kf.id}
                          type="button"
                          onClick={() => {
                            setActiveKfId(kf.id);
                            seekTo(kf.time);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                            isSel
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="truncate max-w-[76px]">{kf.label}</span>
                          <span className="font-mono tabular-nums opacity-80" dir="ltr">
                            {kf.time.toFixed(1)}s
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Stage Label & Time */}
                  {activeKf && (
                    <div className="grid grid-cols-12 gap-2 items-end pt-1">
                      <div className="col-span-6 space-y-1">
                        <label className="block text-[11px] text-slate-500">
                          {copy.chStageName}
                        </label>
                        <input
                          ref={stageInputRef}
                          type="text"
                          value={activeKf.label}
                          onChange={(e) => updateKeyframeMeta(activeKf.id, { label: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div className="col-span-4 space-y-1">
                        <label className="block text-[11px] text-slate-500">
                          {copy.chStageTime}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={config.duration}
                          step={0.1}
                          value={activeKf.time}
                          onChange={(e) => {
                            const val = Math.max(
                              0,
                              Math.min(config.duration, Number(e.target.value) || 0)
                            );
                            updateKeyframeMeta(activeKf.id, { time: val });
                            seekTo(val);
                          }}
                          dir="ltr"
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <button
                          type="button"
                          disabled={config.keyframes.length <= 2}
                          onClick={() => deleteKeyframeStage(activeKf.id)}
                          title="Delete stage"
                          className="p-2 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                {/* Categories / Bars Full Editor */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.chCategoriesTitle} ({config.series.length})
                    </span>
                    <button
                      type="button"
                      onClick={addSeriesItem}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{copy.chAddCategory.replace(/^\+\s*/, '')}</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {config.series.map((ser) => {
                      const hasImg = Boolean(ser.imageUrl);
                      const isSelectedSeries =
                        selectedTarget?.kind === 'series' && selectedTarget.seriesId === ser.id;
                      const isImageFocused =
                        isSelectedSeries && selectedTarget?.kind === 'series' && selectedTarget.part === 'image';
                      return (
                        <div
                          key={ser.id}
                          ref={(el) => {
                            if (el) seriesCardRefs.current.set(ser.id, el);
                            else seriesCardRefs.current.delete(ser.id);
                          }}
                          onClick={() =>
                            setSelectedTarget({ kind: 'series', seriesId: ser.id, part: 'bar' })
                          }
                          className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                            isSelectedSeries
                              ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/40 shadow-2xs'
                              : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          {/* Row 1: Color + Name + Visibility + Delete */}
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={ser.color}
                              onChange={(e) => updateSeries(ser.id, { color: e.target.value })}
                              title={copy.chBarColor}
                              className="w-7 h-7 rounded-md border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                            />
                            <input
                              ref={(el) => {
                                if (el) seriesNameRefs.current.set(ser.id, el);
                                else seriesNameRefs.current.delete(ser.id);
                              }}
                              type="text"
                              value={ser.name}
                              onChange={(e) => updateSeries(ser.id, { name: e.target.value })}
                              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateSeries(ser.id, { visible: !ser.visible });
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              {ser.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={config.series.length <= 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteSeriesItem(ser.id);
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Row 2: Start & Target Numbers (2-Stage) OR Active Stage Number (Multi-Stage) */}
                          {isSimpleTwoStage && firstKf && lastKf ? (
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-0.5">
                                <label className="block text-[10px] font-medium text-slate-500">
                                  {copy.chStartVal} ({firstKf.label})
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={firstKf.values[ser.id] ?? 0}
                                  onChange={(e) =>
                                    updateKeyframeValue(
                                      firstKf.id,
                                      ser.id,
                                      Number(e.target.value)
                                    )
                                  }
                                  dir="ltr"
                                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <label className="block text-[10px] font-semibold text-blue-700">
                                  {copy.chTargetVal} ({lastKf.label})
                                </label>
                                <input
                                  ref={(el) => {
                                    if (el) seriesValueRefs.current.set(ser.id, el);
                                    else seriesValueRefs.current.delete(ser.id);
                                  }}
                                  type="number"
                                  min={0}
                                  value={lastKf.values[ser.id] ?? 0}
                                  onChange={(e) =>
                                    updateKeyframeValue(
                                      lastKf.id,
                                      ser.id,
                                      Number(e.target.value)
                                    )
                                  }
                                  dir="ltr"
                                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums font-bold bg-white border border-blue-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                                />
                              </div>
                            </div>
                          ) : (
                            activeKf && (
                              <div className="space-y-0.5">
                                <label className="block text-[10px] font-semibold text-blue-700">
                                  {copy.chStageVal} · {activeKf.label} ({activeKf.time.toFixed(1)}s)
                                </label>
                                <input
                                  ref={(el) => {
                                    if (el) seriesValueRefs.current.set(ser.id, el);
                                    else seriesValueRefs.current.delete(ser.id);
                                  }}
                                  type="number"
                                  min={0}
                                  value={activeKf.values[ser.id] ?? 0}
                                  onChange={(e) =>
                                    updateKeyframeValue(
                                      activeKf.id,
                                      ser.id,
                                      Number(e.target.value)
                                    )
                                  }
                                  dir="ltr"
                                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums font-bold bg-white border border-blue-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                                />
                              </div>
                            )
                          )}

                          {/* Row 3: Quick Color Swatches */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {CHART_COLOR_SWATCHES.slice(0, 8).map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSeries(ser.id, { color: hex });
                                }}
                                className={`w-4 h-4 rounded-full cursor-pointer border ${
                                  ser.color.toLowerCase() === hex.toLowerCase()
                                    ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                                    : 'border-black/10'
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>

                          {/* Row 4: Bar Small Image Upload + Quick Badge Icon Picker */}
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {hasImg ? (
                                <img
                                  src={ser.imageUrl}
                                  alt={ser.name}
                                  className="w-6 h-6 rounded-full object-cover border border-slate-300 shrink-0"
                                />
                              ) : null}
                              <button
                                ref={(el) => {
                                  if (el) seriesImageBtnRefs.current.set(ser.id, el);
                                  else seriesImageBtnRefs.current.delete(ser.id);
                                }}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  triggerBarImageUpload(ser.id);
                                }}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer whitespace-nowrap ${
                                  isImageFocused
                                    ? 'text-white bg-blue-600 border-blue-700 ring-2 ring-blue-400'
                                    : 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100'
                                }`}
                              >
                                <ImagePlus className="w-3 h-3" />
                                <span>{hasImg ? copy.chChangeBarImg : copy.chUploadBarImg}</span>
                              </button>
                              {hasImg && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveBarImage(ser.id);
                                  }}
                                  className="text-[11px] text-slate-500 hover:text-red-600 cursor-pointer"
                                >
                                  {copy.chRemoveBarImg}
                                </button>
                              )}
                            </div>

                            {!hasImg && (
                              <select
                                value={ser.badgeIconId ?? 'none'}
                                onChange={(e) =>
                                  updateSeries(ser.id, { badgeIconId: e.target.value })
                                }
                                onClick={(e) => e.stopPropagation()}
                                className="px-1.5 py-1 text-[11px] bg-white border border-slate-200 rounded-md text-slate-700"
                              >
                                {CHART_BADGE_ICONS.map((ic) => (
                                  <option key={ic.id} value={ic.id}>
                                    {ic.glyph ? `${ic.glyph} ${ic.label}` : ic.label}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 2: NUMBERS, IMAGES & STYLE ==================== */}
            {leftTab === 'style' && (
              <section className="space-y-4">
                {/* Title & Subtitle */}
                <div
                  ref={titleSectionRef}
                  className={`space-y-2.5 rounded-xl transition-all ${
                    selectedTarget?.kind === 'title' || selectedTarget?.kind === 'subtitle'
                      ? 'p-2.5 -mx-1 bg-blue-50/70 ring-2 ring-blue-600 border border-blue-200'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {selectedTarget?.kind === 'title' || selectedTarget?.kind === 'subtitle'
                        ? copy.chEditingTitleBanner
                        : copy.chChartTitle}
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showTitle}
                          onChange={(e) => updateConfig({ showTitle: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span>{copy.chShowTitle}</span>
                      </label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showStageBadge}
                          onChange={(e) => updateConfig({ showStageBadge: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span>{copy.chShowStageBadge}</span>
                      </label>
                    </div>
                  </div>
                  <input
                    ref={titleInputRef}
                    type="text"
                    value={config.title}
                    onChange={(e) => updateConfig({ title: e.target.value })}
                    placeholder="Chart Title"
                    className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 ${
                      selectedTarget?.kind === 'title'
                        ? 'border-blue-600 ring-2 ring-blue-500/25'
                        : 'border-slate-200'
                    }`}
                  />
                  <input
                    ref={subtitleInputRef}
                    type="text"
                    value={config.subtitle}
                    onChange={(e) => updateConfig({ subtitle: e.target.value })}
                    placeholder={copy.chChartSubtitle}
                    className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg text-slate-700 focus:outline-none focus:border-blue-600 ${
                      selectedTarget?.kind === 'subtitle'
                        ? 'border-blue-600 ring-2 ring-blue-500/25'
                        : 'border-slate-200'
                    }`}
                  />
                </div>

                <hr className="border-slate-200" />

                {/* Number Formatting & Scale */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.chNumberFormat}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['comma', '90,000'],
                        ['compact', '90K'],
                        ['decimal', '90.0'],
                      ] as [ChartNumberFormat, string][]
                    ).map(([fmt, lbl]) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => updateConfig({ numberFormat: fmt })}
                        className={`py-1.5 text-xs font-mono rounded-lg border cursor-pointer ${
                          config.numberFormat === fmt
                            ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-500">{copy.chPrefix}</label>
                      <input
                        type="text"
                        value={config.valuePrefix}
                        onChange={(e) => updateConfig({ valuePrefix: e.target.value })}
                        placeholder="$ / Rs "
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-500">{copy.chSuffix}</label>
                      <input
                        type="text"
                        value={config.valueSuffix}
                        onChange={(e) => updateConfig({ valueSuffix: e.target.value })}
                        placeholder="% / subs"
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      />
                    </div>
                  </div>

                  {/* Scale Mode */}
                  <div className="space-y-1.5 pt-1">
                    <span className="block text-[11px] font-medium text-slate-600">
                      {copy.chScaleMode}
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['overall-max', copy.chScaleOverall],
                          ['dynamic', copy.chScaleDynamic],
                          ['custom', copy.chScaleCustom],
                        ] as [ChartScaleMode, string][]
                      ).map(([sm, lbl]) => (
                        <button
                          key={sm}
                          type="button"
                          onClick={() => updateConfig({ scaleMode: sm })}
                          className={`px-1.5 py-1.5 text-[11px] font-medium rounded-md border truncate cursor-pointer ${
                            config.scaleMode === sm
                              ? 'border-blue-600 bg-blue-50 text-blue-800'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    {config.scaleMode === 'custom' && (
                      <input
                        type="number"
                        min={10}
                        value={config.customMax}
                        onChange={(e) =>
                          updateConfig({ customMax: Math.max(10, Number(e.target.value) || 100) })
                        }
                        dir="ltr"
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      />
                    )}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Per-Bar Image Placement & Sizing */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.chImageSettings}
                  </span>

                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['tip', copy.chImgPlaceTip],
                        ['inside', copy.chImgPlaceInside],
                        ['axis', copy.chImgPlaceAxis],
                      ] as [ChartImagePlacement, string][]
                    ).map(([pl, lbl]) => (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => updateConfig({ imagePlacement: pl })}
                        className={`px-2 py-1.5 text-[11px] font-medium rounded-md border truncate cursor-pointer ${
                          config.imagePlacement === pl
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['circle', copy.chImgShapeCircle],
                        ['rounded', copy.chImgShapeRounded],
                        ['square', copy.chImgShapeSquare],
                      ] as [ChartImageShape, string][]
                    ).map(([sh, lbl]) => (
                      <button
                        key={sh}
                        type="button"
                        onClick={() => updateConfig({ imageShape: sh })}
                        className={`px-2 py-1.5 text-[11px] font-medium rounded-md border truncate cursor-pointer ${
                          config.imageShape === sh
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.chImgSize}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {config.imageSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={36}
                      max={120}
                      step={2}
                      value={config.imageSize}
                      onChange={(e) => updateConfig({ imageSize: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Geometry, Font & Visual Toggles */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-900">
                      {copy.t3dFontFamily}
                    </label>
                    <select
                      value={config.fontFamily}
                      onChange={(e) => updateConfig({ fontFamily: e.target.value as ChartFontId })}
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
                      <span className="text-slate-600">{copy.chValueSize}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {config.valueFontSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={24}
                      max={72}
                      step={2}
                      value={config.valueFontSize}
                      onChange={(e) => updateConfig({ valueFontSize: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </div>

                  {config.chartType === 'line' || config.chartType === 'area' ? (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.chLineWidth}</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {config.lineWidth}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={3}
                        max={16}
                        step={1}
                        value={config.lineWidth}
                        onChange={(e) => updateConfig({ lineWidth: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.chBarWidth}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {Math.round(config.barThickness * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={35}
                          max={86}
                          step={2}
                          value={Math.round(config.barThickness * 100)}
                          onChange={(e) =>
                            updateConfig({ barThickness: Number(e.target.value) / 100 })
                          }
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.chBarRadius}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {config.barRadius}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={36}
                          step={2}
                          value={config.barRadius}
                          onChange={(e) => updateConfig({ barRadius: Number(e.target.value) })}
                          className="studio-slider"
                        />
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {(
                      [
                        ['showValues', copy.chShowNumbers],
                        ['showGrid', copy.chShowGrid],
                        ['showAxes', copy.chShowAxes],
                        ['showLegend', copy.chShowLegend],
                        ['showBarGradient', copy.chBarGradient],
                        ['showShadow', copy.chBarShadow],
                        ['autoSortBars', copy.chAutoSortRace],
                      ] as const
                    ).map(([k, lbl]) => (
                      <label
                        key={k}
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={config[k]}
                          onChange={(e) => updateConfig({ [k]: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-blue-600 shrink-0"
                        />
                        <span className="truncate">{lbl}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 3: MOTION, FRAME & BACKGROUND ==================== */}
            {leftTab === 'motion' && (
              <section className="space-y-4">
                {/* 2 Video Frames */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.srAutoFitLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateConfig({ aspect: '16:9' })}
                      className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                        config.aspect === '16:9'
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Tv className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{copy.srStyleYtVideo}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateConfig({ aspect: '9:16' })}
                      className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                        config.aspect === '9:16'
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{copy.srStyleYtShorts}</span>
                    </button>
                  </div>
                </div>

                {/* Motion Easing & Stagger */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.chEasingLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['smooth', 'Smooth Cubic'],
                        ['snappy', 'Fast Snappy'],
                        ['linear', 'Steady Linear'],
                        ['bounce', 'Pop Overshoot'],
                      ] as [ChartEasing, string][]
                    ).map(([ea, lbl]) => (
                      <button
                        key={ea}
                        type="button"
                        onClick={() => {
                          updateConfig({ easing: ea });
                          setCurrentTime(0);
                          setIsPlaying(true);
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                          config.easing === ea
                            ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.chStaggerDelay}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {config.staggerSec.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.8}
                      step={0.05}
                      value={config.staggerSec}
                      onChange={(e) => updateConfig({ staggerSec: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs text-slate-600">{copy.brollSceneDuration}</span>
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
                        ['dark', copy.chBgDark],
                        ['light', copy.chBgLight],
                        ['gradient', copy.flowBgGradient],
                        ['transparent', copy.frBgTransparentShort],
                        ['chroma', copy.colorGreen],
                        ['solid', copy.flowBgSolid],
                        ['image', copy.flowBgImage],
                      ] as [ChartBgMode, string][]
                    ).map(([bm, lbl]) => (
                      <button
                        key={bm}
                        type="button"
                        onClick={() => {
                          if (bm === 'image' && !bgImage) {
                            bgInputRef.current?.click();
                          } else {
                            updateConfig({ bgMode: bm });
                          }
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
                      {CHART_GRADIENTS.map((g) => (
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

          {/* Bottom Language Switch Footer inside Rail */}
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

        {/* Right Side: Full-HD Preview Stage + Interactive Multi-Keyframe Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[540px] bg-slate-100/80">
          {/* Top Context Strip */}
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0" dir="ltr">
                {canvasW}×{canvasH}
              </span>
              <span aria-hidden="true">·</span>
              <MousePointerClick className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">{copy.chClickToEditHint}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedTarget && (
                <button
                  type="button"
                  onClick={() => setSelectedTarget(null)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {selectedTarget.kind === 'title' || selectedTarget.kind === 'subtitle'
                      ? copy.chEditingTitleBanner
                      : selectedTarget.kind === 'stage'
                      ? copy.chEditingStageBanner
                      : config.series.find((s) => s.id === selectedTarget.seriesId)?.name ?? ''}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}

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
          </div>

          {/* Full-HD Interactive Stage (Click any text, bar, value, image, or stage to edit) */}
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

          {/* Bottom Interactive Multi-Keyframe Timeline */}
          <section
            className="h-[206px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
            onPointerMove={handleTimelinePointerMove}
            onPointerUp={() => {
              setIsScrubbing(false);
              setDraggingKfId(null);
            }}
            onPointerLeave={() => {
              setIsScrubbing(false);
              setDraggingKfId(null);
            }}
          >
            {/* Transport Bar */}
            <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && currentTime >= config.duration - 0.05) {
                      setCurrentTime(0);
                    }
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

              <button
                type="button"
                onClick={() => addKeyframeStage(currentTime)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{copy.chAddKeyframeHere}</span>
              </button>
            </div>

            {/* Ruler + Draggable Keyframe Track + Live Value Lanes */}
            <div className="flex-1 flex flex-col px-4 py-2 gap-2 overflow-hidden" dir="ltr">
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

                {/* Playhead Needle */}
                <div
                  style={{ left: `${playheadPct}%` }}
                  className="absolute top-0 bottom-[-130px] w-0.5 bg-blue-600 pointer-events-none z-20"
                >
                  <div className="w-2.5 h-2.5 -ml-[4px] -mt-0.5 rounded-full bg-blue-600 border-2 border-white shadow-xs" />
                </div>
              </div>

              {/* Draggable Keyframes Lane */}
              <div className="relative h-9 rounded-lg bg-slate-50 border border-slate-200/80 shrink-0">
                {/* Connecting span bar between first and last keyframe */}
                {firstKf && lastKf && (
                  <div
                    style={{
                      left: `${(firstKf.time / Math.max(0.1, config.duration)) * 100}%`,
                      width: `${Math.max(
                        1,
                        ((lastKf.time - firstKf.time) / Math.max(0.1, config.duration)) * 100
                      )}%`,
                    }}
                    className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-blue-200"
                  />
                )}

                {sortedKeyframes.map((kf) => {
                  const pct = Math.min(
                    98,
                    Math.max(2, (kf.time / Math.max(0.1, config.duration)) * 100)
                  );
                  const isSel = activeKf?.id === kf.id;
                  return (
                    <button
                      key={kf.id}
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setActiveKfId(kf.id);
                        setDraggingKfId(kf.id);
                        setIsPlaying(false);
                        setCurrentTime(kf.time);
                      }}
                      style={{ left: `${pct}%` }}
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-semibold rounded-md border cursor-grab active:cursor-grabbing z-10 whitespace-nowrap ${
                        isSel
                          ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                          : 'bg-white text-slate-800 border-slate-300 hover:border-blue-500'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rotate-45 ${
                          isSel ? 'bg-amber-300' : 'bg-blue-500'
                        }`}
                      />
                      <span>{kf.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Live Counting Series Mini Lanes (click any lane to jump to its editor) */}
              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {config.series
                  .filter((s) => s.visible)
                  .map((ser) => {
                    const liveVal = liveEval.values[ser.id] ?? 0;
                    const fillPct = Math.min(
                      100,
                      Math.max(2, (liveVal / Math.max(1e-5, liveEval.axisMax)) * 100)
                    );
                    const isSelLane =
                      selectedTarget?.kind === 'series' && selectedTarget.seriesId === ser.id;
                    return (
                      <button
                        key={ser.id}
                        type="button"
                        onClick={() =>
                          focusAndHighlightTarget({
                            kind: 'series',
                            seriesId: ser.id,
                            part: 'value',
                          })
                        }
                        className={`w-full flex items-center gap-2 text-[11px] px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                          isSelLane ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className="w-20 truncate text-left font-medium text-slate-700 shrink-0">
                          {ser.name}
                        </span>
                        <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${fillPct}%`, backgroundColor: ser.color }}
                          />
                        </div>
                        <span className="w-24 text-right font-mono tabular-nums font-semibold text-slate-800 shrink-0">
                          {formatChartNumber(liveVal, config)}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          </section>
        </div>
      </div>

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
