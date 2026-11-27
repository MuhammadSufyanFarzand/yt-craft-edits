import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Droplets,
  Film,
  Highlighter,
  ImagePlus,
  Layers,
  Loader2,
  MousePointer2,
  PenTool,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import {
  computeImageRect,
  DraftOverlay,
  getExportDimensions,
  RecordedVideoResult,
  recordTimelineVideo,
  renderBRollFrame,
} from '../../lib/brollEngine';
import { BROLL_SAMPLES, renderBRollSampleDataUrl } from '../../lib/brollSamples';
import { CopySet, Lang } from '../../lib/i18n';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  ALL_BLOTCH_VARIANTS,
  BlotchStyleMode,
  BlotchVariant,
  BRollAspect,
  BRollBlendMode,
  BRollItem,
  BRollProjectConfig,
  BRollTextAnim,
  BRollToolType,
  DEFAULT_BROLL_CONFIG,
  HIGHLIGHT_SWATCHES,
  NormPoint,
} from '../../types/broll';
import { BRollTimeline } from './BRollTimeline';

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Hit-test normalized point against existing blotches / regions for Select tool */
function hitTestItem(pt: NormPoint, items: BRollItem[], currentTime: number): string | null {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (!it.visible) continue;
    if (currentTime < it.startTime || currentTime > it.endTime) continue;

    if (it.type === 'blotch' && it.points[0]) {
      const dist = Math.hypot(pt.x - it.points[0].x, pt.y - it.points[0].y);
      if (dist <= Math.max(0.04, it.radius * 1.15)) return it.id;
    } else if (it.type === 'text' && it.points[0]) {
      if (Math.abs(pt.x - it.points[0].x) <= 0.14 && Math.abs(pt.y - it.points[0].y) <= 0.055) {
        return it.id;
      }
    } else if (it.points.length >= 2) {
      let minX = 1;
      let maxX = 0;
      let minY = 1;
      let maxY = 0;
      for (const p of it.points) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      if (pt.x >= minX - 0.02 && pt.x <= maxX + 0.02 && pt.y >= minY - 0.02 && pt.y <= maxY + 0.02) {
        return it.id;
      }
    }
  }
  return null;
}

import { MasterClipDraft } from '../../types/masterStudio';

interface BRollStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

export function BRollStudio({ lang, onChangeLang, copy, onSendToMaster }: BRollStudioProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<BRollToolType>('region');
  const [color, setColor] = useState<string>('#EF4444');
  const [opacity, setOpacity] = useState<number>(0.44);
  const [blotchRadius, setBlotchRadius] = useState<number>(0.068);
  const [blotchStyleMode, setBlotchStyleMode] = useState<BlotchStyleMode>('random');
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [showOutline, setShowOutline] = useState<boolean>(true);
  const [blendMode, setBlendMode] = useState<BRollBlendMode>('multiply');
  const lastBlotchVariantRef = useRef<BlotchVariant | null>(null);

  const [config, setConfig] = useState<BRollProjectConfig>(DEFAULT_BROLL_CONFIG);
  const [items, setItems] = useState<BRollItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);

  const [draft, setDraft] = useState<DraftOverlay | null>(null);
  const isDrawingRef = useRef(false);
  const draftPtsRef = useRef<NormPoint[]>([]);
  const draggingItemIdRef = useRef<string | null>(null);

  // Video Recording / Export state
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<RecordedVideoResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const countersRef = useRef({ region: 0, blotch: 0, brush: 0, text: 0 });

  const selectedItem = items.find((it) => it.id === selectedId) ?? null;

  // Cleanup object URL if uploaded
  const prevObjectUrlRef = useRef<string | null>(null);
  useEffect(() => {
    return () => {
      if (prevObjectUrlRef.current) URL.revokeObjectURL(prevObjectUrlRef.current);
    };
  }, []);

  // Load image element whenever imageUrl changes
  useEffect(() => {
    if (!imageUrl) {
      setLoadedImg(null);
      return;
    }
    let cancelled = false;
    loadImageElement(imageUrl)
      .then((img) => {
        if (!cancelled) setLoadedImg(img);
      })
      .catch(() => {
        if (!cancelled) setLoadedImg(null);
      });
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  // Real-time timeline playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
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

  // Draw live preview frame whenever image, items, time, draft, or config updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImg) return;

    const dims = getExportDimensions(loadedImg, config.aspect);
    // Render preview at exact Full-HD resolution (capped at 1920) for 100% WYSIWYG match with export
    const previewScale = Math.min(1, 1920 / Math.max(dims.width, dims.height));
    const pw = Math.max(2, Math.round(dims.width * previewScale));
    const ph = Math.max(2, Math.round(dims.height * previewScale));

    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderBRollFrame(ctx, pw, ph, loadedImg, items, config, currentTime, {
      draft,
      selectedId,
      isRecording: false,
    });
  }, [loadedImg, items, config, currentTime, draft, selectedId]);

  const handleUploadFile = (file: File | undefined) => {
    if (!file) return;
    if (prevObjectUrlRef.current) URL.revokeObjectURL(prevObjectUrlRef.current);
    const url = URL.createObjectURL(file);
    prevObjectUrlRef.current = url;
    setImageUrl(url);
    setItems([]);
    setSelectedId(null);
    setCurrentTime(0);
    setIsPlaying(false);
    countersRef.current = { region: 0, blotch: 0, brush: 0, text: 0 };
  };

  const handleLoadSample = (sampleId: string) => {
    const dataUrl = renderBRollSampleDataUrl(sampleId);
    if (!dataUrl) return;
    setImageUrl(dataUrl);
    setItems([]);
    setSelectedId(null);
    setCurrentTime(0);
    setIsPlaying(false);
    countersRef.current = { region: 0, blotch: 0, brush: 0, text: 0 };
  };

  // Compute where the next newly drawn region/blotch should appear on the timeline
  const computeNextStartTime = (): number => {
    if (!config.autoStagger) {
      return Number(Math.min(config.duration - 0.5, currentTime).toFixed(2));
    }
    if (items.length === 0) return 0.3;
    const latestStart = items.reduce((max, it) => Math.max(max, it.startTime), 0);
    const next = latestStart + config.staggerStep;
    return Number(Math.min(config.duration - 0.45, next).toFixed(2));
  };

  // Convert pointer coordinates on the preview canvas to normalized 0..1 image coordinates
  const pointerToNormImagePoint = (e: React.PointerEvent<HTMLCanvasElement>): NormPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImg) return null;
    const rectDom = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rectDom.left) / Math.max(1, rectDom.width)) * canvas.width;
    const cy = ((e.clientY - rectDom.top) / Math.max(1, rectDom.height)) * canvas.height;

    const imgRect = computeImageRect(
      canvas.width,
      canvas.height,
      loadedImg.naturalWidth || loadedImg.width,
      loadedImg.naturalHeight || loadedImg.height,
      config.aspect
    );

    const nx = (cx - imgRect.x) / Math.max(1, imgRect.w);
    const ny = (cy - imgRect.y) / Math.max(1, imgRect.h);
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
    return { x: nx, y: ny };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loadedImg || recordingPct !== null) return;
    const pt = pointerToNormImagePoint(e);
    if (!pt) return;

    setIsPlaying(false);

    if (tool === 'select') {
      const hitId = hitTestItem(pt, items, currentTime);
      setSelectedId(hitId);
      const hitItem = items.find((it) => it.id === hitId);
      if (hitItem && (hitItem.type === 'text' || hitItem.type === 'blotch')) {
        e.currentTarget.setPointerCapture(e.pointerId);
        draggingItemIdRef.current = hitItem.id;
      }
      return;
    }

    if (tool === 'text') {
      countersRef.current.text += 1;
      const startTime = computeNextStartTime();
      const animDuration = 0.75;
      const defaultLabel = lang === 'ur' ? 'اہم نکتہ' : 'KEY LABEL';
      const newItem: BRollItem = {
        id: uid(),
        type: 'text',
        label: defaultLabel,
        points: [pt],
        color,
        opacity: 1,
        strokeWidth,
        showOutline: false,
        radius: blotchRadius,
        text: defaultLabel,
        fontSize: 32,
        textBgBox: true,
        textAnim: 'typewriter',
        seed: Math.floor(Math.random() * 999999) + 17,
        blendMode: 'source-over',
        startTime,
        animDuration,
        endTime: config.duration,
        visible: true,
      };
      setItems((prev) => [...prev, newItem]);
      setSelectedId(newItem.id);
      setTool('select');
      setCurrentTime(Math.min(config.duration, Number((startTime + animDuration).toFixed(2))));
      return;
    }

    if (tool === 'blotch') {
      countersRef.current.blotch += 1;
      const startTime = computeNextStartTime();
      const animDuration = 0.56;

      // Pick randomly across the 4 realistic designs (never repeating the exact same one twice in a row)
      let chosenVariant: BlotchVariant;
      if (blotchStyleMode === 'random') {
        const pool = ALL_BLOTCH_VARIANTS.filter((v) => v !== lastBlotchVariantRef.current);
        chosenVariant = pool[Math.floor(Math.random() * pool.length)];
      } else {
        chosenVariant = blotchStyleMode;
      }
      lastBlotchVariantRef.current = chosenVariant;

      const variantTag =
        chosenVariant === 'watercolor'
          ? 'Watercolor'
          : chosenVariant === 'splatter'
            ? 'Splatter'
            : chosenVariant === 'dab'
              ? 'Brush Dab'
              : 'Ink Bleed';

      const newItem: BRollItem = {
        id: uid(),
        type: 'blotch',
        label: `${variantTag} ${countersRef.current.blotch}`,
        points: [pt],
        color,
        opacity,
        strokeWidth,
        showOutline: false,
        radius: blotchRadius,
        blotchVariant: chosenVariant,
        seed: Math.floor(Math.random() * 999999) + 17,
        blendMode,
        startTime,
        animDuration,
        endTime: config.duration,
        visible: true,
      };
      setItems((prev) => [...prev, newItem]);
      setSelectedId(newItem.id);
      setCurrentTime(Math.min(config.duration, Number((startTime + animDuration).toFixed(2))));
      return;
    }

    // Freehand Region Outline or Highlighter Brush
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    draftPtsRef.current = [pt];
    setDraft({
      type: tool === 'region' ? 'region' : 'brush',
      points: [pt],
      color,
      opacity,
      strokeWidth,
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingItemIdRef.current) {
      const pt = pointerToNormImagePoint(e);
      if (!pt) return;
      const dragId = draggingItemIdRef.current;
      setItems((prev) =>
        prev.map((it) => (it.id === dragId ? { ...it, points: [pt] } : it))
      );
      return;
    }
    if (!isDrawingRef.current) return;
    const pt = pointerToNormImagePoint(e);
    if (!pt) return;

    const pts = draftPtsRef.current;
    const last = pts[pts.length - 1];
    // Thin out dense pointer points smoothly so curves stay crisp
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.006) {
      const nextPts = [...pts, pt];
      draftPtsRef.current = nextPts;
      setDraft((prev) => (prev ? { ...prev, points: nextPts } : null));
    }
  };

  const finishDrawing = () => {
    if (draggingItemIdRef.current) {
      draggingItemIdRef.current = null;
      return;
    }
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const pts = draftPtsRef.current;
    draftPtsRef.current = [];
    setDraft(null);

    const minPts = tool === 'region' ? 4 : 2;
    if (pts.length < minPts) return;

    const startTime = computeNextStartTime();
    const isRegion = tool === 'region';
    const animDuration = isRegion ? 1.05 : 0.75;

    if (isRegion) countersRef.current.region += 1;
    else countersRef.current.brush += 1;

    const newItem: BRollItem = {
      id: uid(),
      type: isRegion ? 'region' : 'brush',
      label: isRegion
        ? `Region ${countersRef.current.region}`
        : `Marker ${countersRef.current.brush}`,
      points: pts,
      color,
      opacity,
      strokeWidth,
      showOutline,
      radius: blotchRadius,
      seed: Math.floor(Math.random() * 999999) + 17,
      blendMode,
      startTime,
      animDuration,
      endTime: config.duration,
      visible: true,
    };

    setItems((prev) => [...prev, newItem]);
    setSelectedId(newItem.id);
    setCurrentTime(Math.min(config.duration, Number((startTime + animDuration).toFixed(2))));
  };

  const handleUpdateItem = (id: string, patch: Partial<BRollItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleColorPick = (nextHex: string) => {
    setColor(nextHex);
    if (selectedId) {
      handleUpdateItem(selectedId, { color: nextHex });
    }
  };

  const handleOpacityChange = (nextOp: number) => {
    setOpacity(nextOp);
    if (selectedId) {
      handleUpdateItem(selectedId, { opacity: nextOp });
    }
  };

  const handleChangeDuration = (sec: number) => {
    const prevDur = config.duration;
    setConfig((prev) => ({ ...prev, duration: sec }));
    setCurrentTime((t) => Math.min(sec, t));
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        startTime: Math.min(sec - 0.3, it.startTime),
        endTime: Math.abs(it.endTime - prevDur) < 0.15 ? sec : Math.min(sec, it.endTime),
      }))
    );
  };

  const handleExportVideo = async () => {
    if (!loadedImg || recordingPct !== null) return;
    setIsPlaying(false);
    setRecordError(null);
    setRecordedVideo(null);
    setRecordingPct(0);

    try {
      const result = await recordTimelineVideo(loadedImg, items, config, (pct, sec) => {
        setRecordingPct(pct);
        setCurrentTime(sec);
      });
      setRecordingPct(null);
      setRecordedVideo(result);
      downloadBlob(result.blob, result.filename);
    } catch (err) {
      setRecordingPct(null);
      setRecordError(err instanceof Error ? err.message : 'Failed to record B-Roll video');
    }
  };

  const toolHint =
    tool === 'region'
      ? copy.brollHintRegion
      : tool === 'blotch'
        ? copy.brollHintBlotch
        : tool === 'brush'
          ? copy.brollHintBrush
          : tool === 'text'
            ? copy.brollHintText
            : copy.brollHintSelect;

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[720px] lg:h-[820px]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadFile(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Toolbar */}
      <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            {copy.brollStudioTitle}
          </h2>
          {items.length > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                {items.length} cues · {config.duration}s
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onSendToMaster && loadedImg && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: 'B-Roll Blotches',
                  toolId: 'broll-animator',
                  duration: config.duration,
                  defaultTransparentBg: false,
                  defaultScale: 0.92,
                  payload: {
                    kind: 'broll-animator',
                    img: loadedImg,
                    items: items.map((it) => ({ ...it })),
                    config: { ...config },
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.msSendToTimeline}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>{copy.brollUploadImage}</span>
          </button>

          <button
            type="button"
            onClick={handleExportVideo}
            disabled={!loadedImg || recordingPct !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {recordingPct !== null ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Film className="w-3.5 h-3.5" />
            )}
            <span>
              {recordingPct !== null ? copy.brollRecording(recordingPct) : copy.brollExportVideo}
            </span>
          </button>
        </div>
      </div>

      {/* Main Studio Interior: Left Controls + Right Canvas & Timeline */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Control Rail */}
        <aside className="w-full lg:w-[292px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {/* Drawing Tool Selector */}
            <section className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['region', copy.brollToolRegion, PenTool],
                    ['blotch', copy.brollToolBlotch, Droplets],
                    ['brush', copy.brollToolBrush, Highlighter],
                    ['text', copy.brollToolText, Type],
                    ['select', copy.brollToolSelect, MousePointer2],
                  ] as const
                ).map(([id, label, Icon]) => {
                  const active = tool === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTool(id)}
                      className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        id === 'select' ? 'col-span-2' : ''
                      } ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">{toolHint}</p>
            </section>

            <hr className="border-slate-200" />

            {/* Highlight Color & Opacity */}
            <section className="space-y-3.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{copy.brollColorLabel}</span>
                  <span className="font-mono text-slate-500 uppercase" dir="ltr">
                    {color}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {HIGHLIGHT_SWATCHES.map((sw) => {
                    const isPicked = color.toUpperCase() === sw.hex.toUpperCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => handleColorPick(sw.hex)}
                        title={sw.name}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          isPicked
                            ? 'border-slate-900 scale-110'
                            : 'border-white ring-1 ring-slate-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}

                  <label
                    className="w-7 h-7 rounded-full border border-slate-300 bg-slate-50 flex items-center justify-center cursor-pointer overflow-hidden shrink-0"
                    title={copy.colorCustom}
                  >
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => handleColorPick(e.target.value.toUpperCase())}
                      className="w-9 h-9 border-0 p-0 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Opacity */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="broll-opacity" className="font-medium text-slate-700">
                    {copy.brollOpacity}
                  </label>
                  <span className="font-mono tabular-nums text-slate-900 font-medium">
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
                <input
                  id="broll-opacity"
                  type="range"
                  min={15}
                  max={90}
                  step={1}
                  value={Math.round(opacity * 100)}
                  onChange={(e) => handleOpacityChange(Number(e.target.value) / 100)}
                  className="studio-slider"
                />
              </div>

              {/* Contextual Size Slider + Realistic Blotch Design Selector */}
              {tool === 'blotch' ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="broll-radius" className="font-medium text-slate-700">
                        {copy.brollBlotchSize}
                      </label>
                      <span className="font-mono tabular-nums text-slate-900 font-medium">
                        {Math.round(blotchRadius * 1000)}
                      </span>
                    </div>
                    <input
                      id="broll-radius"
                      type="range"
                      min={24}
                      max={165}
                      step={2}
                      value={Math.round(blotchRadius * 1000)}
                      onChange={(e) => {
                        const r = Number(e.target.value) / 1000;
                        setBlotchRadius(r);
                        if (selectedItem && selectedItem.type === 'blotch') {
                          handleUpdateItem(selectedItem.id, { radius: r });
                        }
                      }}
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-slate-700">
                      {copy.brollBlotchDesign}
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          ['random', copy.brollStyleRandom],
                          ['watercolor', copy.brollStyleWatercolor],
                          ['splatter', copy.brollStyleSplatter],
                          ['dab', copy.brollStyleDab],
                          ['bleed', copy.brollStyleBleed],
                        ] as const
                      ).map(([modeId, label]) => {
                        const isActive = blotchStyleMode === modeId;
                        return (
                          <button
                            key={modeId}
                            type="button"
                            onClick={() => {
                              setBlotchStyleMode(modeId);
                              if (
                                modeId !== 'random' &&
                                selectedItem &&
                                selectedItem.type === 'blotch'
                              ) {
                                handleUpdateItem(selectedItem.id, { blotchVariant: modeId });
                              }
                            }}
                            className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap truncate cursor-pointer ${
                              modeId === 'random' ? 'col-span-2' : ''
                            } ${
                              isActive
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="broll-stroke" className="font-medium text-slate-700">
                        {copy.brollOutlineWidth}
                      </label>
                      <span className="font-mono tabular-nums text-slate-900 font-medium">
                        {strokeWidth} px
                      </span>
                    </div>
                    <input
                      id="broll-stroke"
                      type="range"
                      min={2}
                      max={12}
                      step={1}
                      value={strokeWidth}
                      onChange={(e) => {
                        const w = Number(e.target.value);
                        setStrokeWidth(w);
                        if (selectedItem) handleUpdateItem(selectedItem.id, { strokeWidth: w });
                      }}
                      className="studio-slider"
                    />
                  </div>

                  {tool === 'region' && (
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="text-xs font-medium text-slate-700">
                        {copy.brollShowOutline}
                      </span>
                      <input
                        type="checkbox"
                        checked={showOutline}
                        onChange={(e) => {
                          setShowOutline(e.target.checked);
                          if (selectedItem && selectedItem.type === 'region') {
                            handleUpdateItem(selectedItem.id, { showOutline: e.target.checked });
                          }
                        }}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* Blend Mode */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700">
                  {copy.brollBlendMode}
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setBlendMode('multiply');
                      if (selectedId) handleUpdateItem(selectedId, { blendMode: 'multiply' });
                    }}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                      blendMode === 'multiply'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {copy.brollBlendMultiply}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBlendMode('source-over');
                      if (selectedId) handleUpdateItem(selectedId, { blendMode: 'source-over' });
                    }}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                      blendMode === 'source-over'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {copy.brollBlendNormal}
                  </button>
                </div>
              </div>
            </section>

            {/* Selected Layer Timing Inspector */}
            {selectedItem && (
              <>
                <hr className="border-slate-200" />
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {copy.brollSelectedLayer}: {selectedItem.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(selectedItem.id)}
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{copy.brollDeleteLayer}</span>
                    </button>
                  </div>

                  {selectedItem.type === 'text' && (
                    <div className="space-y-3 pb-1">
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-600">
                          {copy.flowTextContent}
                        </label>
                        <input
                          type="text"
                          value={selectedItem.text ?? ''}
                          onChange={(e) =>
                            handleUpdateItem(selectedItem.id, {
                              text: e.target.value,
                              label: e.target.value.trim() || 'Text',
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-slate-600">
                          {copy.flowTextAnimLabel}
                        </span>
                        <div className="grid grid-cols-2 gap-1">
                          {(['typewriter', 'slide-up', 'pop', 'fade'] as BRollTextAnim[]).map(
                            (an) => (
                              <button
                                key={an}
                                type="button"
                                onClick={() =>
                                  handleUpdateItem(selectedItem.id, { textAnim: an })
                                }
                                className={`px-2 py-1 text-xs capitalize rounded-md border cursor-pointer ${
                                  (selectedItem.textAnim ?? 'typewriter') === an
                                    ? 'border-blue-600 bg-blue-50 text-blue-800 font-medium'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {an}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.flowFontSize}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedItem.fontSize ?? 32} px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={18}
                          max={64}
                          step={2}
                          value={selectedItem.fontSize ?? 32}
                          onChange={(e) =>
                            handleUpdateItem(selectedItem.id, {
                              fontSize: Number(e.target.value),
                            })
                          }
                          className="studio-slider"
                        />
                      </div>

                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="text-xs font-medium text-slate-700">
                          {copy.flowTextBgBox}
                        </span>
                        <input
                          type="checkbox"
                          checked={selectedItem.textBgBox !== false}
                          onChange={(e) =>
                            handleUpdateItem(selectedItem.id, { textBgBox: e.target.checked })
                          }
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                        />
                      </label>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">{copy.brollStartSec}</span>
                      <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                        {selectedItem.startTime.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0.2, config.duration - 0.3)}
                      step={0.05}
                      value={selectedItem.startTime}
                      onChange={(e) => {
                        const st = Number(e.target.value);
                        handleUpdateItem(selectedItem.id, {
                          startTime: st,
                          endTime: Math.max(st + 0.3, selectedItem.endTime),
                        });
                      }}
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">{copy.brollAnimSec}</span>
                      <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                        {selectedItem.animDuration.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={2.4}
                      step={0.05}
                      value={selectedItem.animDuration}
                      onChange={(e) =>
                        handleUpdateItem(selectedItem.id, { animDuration: Number(e.target.value) })
                      }
                      className="studio-slider"
                    />
                  </div>
                </section>
              </>
            )}

            <hr className="border-slate-200" />

            {/* Timeline Placement & Camera Export Options */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-900">{copy.brollTimelineSection}</h3>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-medium text-slate-700">{copy.brollAutoStagger}</span>
                <input
                  type="checkbox"
                  checked={config.autoStagger}
                  onChange={(e) => setConfig({ ...config, autoStagger: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                />
              </label>

              {config.autoStagger && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">{copy.brollStaggerGap}</span>
                    <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                      +{config.staggerStep.toFixed(2)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={1.6}
                    step={0.05}
                    value={config.staggerStep}
                    onChange={(e) => setConfig({ ...config, staggerStep: Number(e.target.value) })}
                    className="studio-slider"
                  />
                </div>
              )}

              {/* Aspect Ratio Frame */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700">
                  {copy.brollAspectLabel}
                </span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg" dir="ltr">
                  {(['image', '16:9', '9:16', '1:1'] as BRollAspect[]).map((asp) => (
                    <button
                      key={asp}
                      type="button"
                      onClick={() => setConfig({ ...config, aspect: asp })}
                      className={`px-1.5 py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer ${
                        config.aspect === asp
                          ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {asp === 'image' ? 'Orig' : asp}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-medium text-slate-700">{copy.brollKenBurns}</span>
                <input
                  type="checkbox"
                  checked={config.kenBurns}
                  onChange={(e) => setConfig({ ...config, kenBurns: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                />
              </label>
            </section>
          </div>

          {/* Sidebar Footer Language Toggle */}
          <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
            <span className="text-xs text-slate-500">Language / زبان</span>
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-md">
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('ur')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'ur'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                اردو
              </button>
            </div>
          </div>
        </aside>

        {/* Right Side: Interactive Canvas Stage + Bottom Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[520px] bg-slate-100/80">
          {!loadedImg ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="w-full max-w-xl text-center space-y-5">
                <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                  <Upload className="w-5 h-5" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-bold tracking-tight text-slate-900 text-balance">
                    {copy.brollEmptyTitle}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {copy.brollEmptySubtitle}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>{copy.brollUploadImage}</span>
                  </button>
                </div>

                <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
                  <p className="text-xs text-slate-500">{copy.brollTrySample}</p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {BROLL_SAMPLES.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handleLoadSample(sample.id)}
                        className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        {lang === 'ur' ? sample.titleUr : sample.titleEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Live Interactive Drawing & Playback Stage */}
              <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0">
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={finishDrawing}
                  onPointerCancel={finishDrawing}
                  className={`max-w-full max-h-full rounded-xl shadow-sm border border-slate-300/80 touch-none ${
                    tool === 'select' ? 'cursor-pointer' : 'cursor-crosshair'
                  }`}
                />
              </div>

              {/* Bottom Interactive Timeline */}
              <BRollTimeline
                items={items}
                selectedId={selectedId}
                currentTime={currentTime}
                duration={config.duration}
                isPlaying={isPlaying}
                loop={loop}
                onSelect={setSelectedId}
                onSeek={(t) => {
                  setIsPlaying(false);
                  setCurrentTime(t);
                }}
                onTogglePlay={() => {
                  if (!isPlaying && currentTime >= config.duration - 0.05) {
                    setCurrentTime(0);
                  }
                  setIsPlaying((p) => !p);
                }}
                onRestart={() => {
                  setIsPlaying(false);
                  setCurrentTime(0);
                }}
                onToggleLoop={() => setLoop((l) => !l)}
                onChangeDuration={handleChangeDuration}
                onUpdateItem={handleUpdateItem}
                onDeleteItem={handleDeleteItem}
                onUndoLast={() => setItems((prev) => prev.slice(0, -1))}
                onClearAll={() => {
                  setItems([]);
                  setSelectedId(null);
                  setCurrentTime(0);
                  setIsPlaying(false);
                }}
                copy={copy}
              />
            </>
          )}
        </div>
      </div>

      {/* Recording / Export Complete Modal */}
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
                  aria-label={copy.close}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {recordingPct !== null && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums" dir="ltr">
                  <span>
                    {currentTime.toFixed(1)}s / {config.duration.toFixed(1)}s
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
                  {copy.brollVideoReadyDesc(config.duration, formatBytes(recordedVideo.blob.size))}
                </p>
                <div
                  className="text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 truncate"
                  dir="ltr"
                >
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
