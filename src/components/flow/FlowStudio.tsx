import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Download,
  Film,
  ImagePlus,
  Layers,
  LayoutGrid,
  Loader2,
  Minus,
  MousePointer2,
  Plus,
  PlusSquare,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import {
  FlowRecordedVideo,
  getFlowCanvasSize,
  hitTestFlowArrow,
  recordFlowTimelineVideo,
  renderFlowFrame,
} from '../../lib/flowEngine';
import { buildProceduralLayout, FLOW_TEMPLATES } from '../../lib/flowTemplates';
import { CopySet, Lang } from '../../lib/i18n';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import { HIGHLIGHT_SWATCHES } from '../../types/broll';
import {
  DEFAULT_FLOW_CONFIG,
  FLOW_GRADIENTS,
  FlowArrowLink,
  FlowArrowStyle,
  FlowAspect,
  FlowBgConfig,
  FlowBgMode,
  FlowFrameNode,
  FlowFrameShape,
  FlowLayoutKind,
  FlowProjectConfig,
  FlowSelection,
  FlowTextAnim,
  FlowTextLayer,
  FlowToolMode,
  FlowVisualStyle,
} from '../../types/flow';
import { FlowTemplateModal } from './FlowTemplateModal';
import { FlowTimeline } from './FlowTimeline';

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

type SidebarTab = 'edit' | 'style' | 'background';

import { MasterClipDraft } from '../../types/masterStudio';

interface FlowStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

export function FlowStudio({ lang, onChangeLang, copy, onSendToMaster }: FlowStudioProps) {
  const initialTemplate = FLOW_TEMPLATES[0];
  const initialData = initialTemplate.build();

  const [activeTemplateId, setActiveTemplateId] = useState<string>(initialTemplate.id);
  const [layoutKind, setLayoutKind] = useState<FlowLayoutKind>(initialTemplate.layoutKind);
  const [templateModalOpen, setTemplateModalOpen] = useState<boolean>(false);
  const [frames, setFrames] = useState<FlowFrameNode[]>(initialData.frames);
  const [arrows, setArrows] = useState<FlowArrowLink[]>(initialData.arrows);
  const [texts, setTexts] = useState<FlowTextLayer[]>(initialData.texts);
  const [config, setConfig] = useState<FlowProjectConfig>(DEFAULT_FLOW_CONFIG);

  const [toolMode, setToolMode] = useState<FlowToolMode>('select');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('edit');
  const [selection, setSelection] = useState<FlowSelection>({ kind: 'frame', id: 'f1' });
  const [pendingArrowFromId, setPendingArrowFromId] = useState<string | null>(null);

  const [currentTime, setCurrentTime] = useState<number>(8.2);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);

  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<FlowRecordedVideo | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  // Image cache for uploaded frame images & custom background images
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [cacheVersion, setCacheVersion] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameImgInputRef = useRef<HTMLInputElement | null>(null);
  const bgImgInputRef = useRef<HTMLInputElement | null>(null);

  // Dragging frame/text directly on canvas
  const dragNodeRef = useRef<{
    kind: 'frame' | 'text';
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const selectedFrame =
    selection?.kind === 'frame' ? frames.find((f) => f.id === selection.id) ?? null : null;
  const selectedArrow =
    selection?.kind === 'arrow' ? arrows.find((a) => a.id === selection.id) ?? null : null;
  const selectedText =
    selection?.kind === 'text' ? texts.find((t) => t.id === selection.id) ?? null : null;

  // Ensure any imageUrl in frames or background is loaded into imageCacheRef
  useEffect(() => {
    const urls = new Set<string>();
    for (const f of frames) {
      if (f.imageUrl) urls.add(f.imageUrl);
    }
    if (config.bg.imageUrl) urls.add(config.bg.imageUrl);

    let cancelled = false;
    for (const url of urls) {
      if (!imageCacheRef.current.has(url)) {
        loadImageElement(url)
          .then((img) => {
            if (!cancelled) {
              imageCacheRef.current.set(url, img);
              setCacheVersion((v) => v + 1);
            }
          })
          .catch(() => {
            // ignore broken upload
          });
      }
    }
    return () => {
      cancelled = true;
    };
  }, [frames, config.bg.imageUrl]);

  // Playback loop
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

  // Live canvas redraw at EXACT Full-HD 1080p dimensions so preview matches download 100%
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { width: pw, height: ph } = getFlowCanvasSize(config.aspect);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    renderFlowFrame(ctx, pw, ph, frames, arrows, texts, config, currentTime, imageCacheRef.current, {
      selection,
      pendingArrowFromId,
      isRecording: false,
    });
  }, [frames, arrows, texts, config, currentTime, selection, pendingArrowFromId, cacheVersion]);

  const applyTemplate = (templateId: string) => {
    const tmpl = FLOW_TEMPLATES.find((t) => t.id === templateId);
    if (!tmpl) return;
    const built = tmpl.build();
    setActiveTemplateId(tmpl.id);
    setLayoutKind(tmpl.layoutKind);
    setFrames(built.frames);
    setArrows(built.arrows);
    setTexts(built.texts);
    setConfig((prev) => ({
      ...prev,
      duration: tmpl.recommendedDuration,
      defaultShape: tmpl.recommendedShape,
      defaultArrowStyle: tmpl.recommendedArrow,
    }));
    setSelection(built.frames[0] ? { kind: 'frame', id: built.frames[0].id } : null);
    setPendingArrowFromId(null);
    setIsPlaying(false);
    setCurrentTime(built.frames.length > 0 ? Number((tmpl.recommendedDuration * 0.86).toFixed(2)) : 0);
    if (tmpl.id === 'blank-custom') {
      setToolMode('add-frame');
    } else {
      setToolMode('select');
    }
  };

  /** Dynamically increase or decrease number of images while keeping uploaded photos & captions */
  const handleResizeFrameCount = (delta: number) => {
    const nextCount = Math.max(1, Math.min(12, frames.length + delta));
    if (nextCount === frames.length) return;

    if (layoutKind === 'custom' || frames.length === 0) {
      if (delta > 0) {
        const angle = frames.length * 0.85;
        const nx = Math.max(0.14, Math.min(0.86, 0.5 + Math.cos(angle) * 0.28));
        const ny = Math.max(0.18, Math.min(0.82, 0.5 + Math.sin(angle) * 0.25));
        addNewFrameAt(nx, ny);
      } else if (frames.length > 0) {
        const removed = frames[frames.length - 1];
        handleDeleteTrack('frame', removed.id);
      }
      return;
    }

    const nextDur = Math.max(config.duration, nextCount >= 7 ? 14 : nextCount >= 5 ? 11 : config.duration);
    const rebuilt = buildProceduralLayout({
      count: nextCount,
      layoutKind,
      shape: config.defaultShape,
      arrowStyle: config.defaultArrowStyle,
      duration: nextDur,
      existingFrames: frames,
    });
    setFrames(rebuilt.frames);
    setArrows(rebuilt.arrows);
    if (nextDur !== config.duration) {
      setConfig((p) => ({ ...p, duration: nextDur }));
      setTexts((prev) => prev.map((t) => ({ ...t, endTime: nextDur })));
    }
    const lastFrame = rebuilt.frames[rebuilt.frames.length - 1];
    if (lastFrame) setSelection({ kind: 'frame', id: lastFrame.id });
    setCurrentTime(Number((nextDur * 0.88).toFixed(2)));
  };

  const nextScheduleTime = (): number => {
    const allStarts = [
      ...frames.map((f) => f.startTime),
      ...arrows.map((a) => a.startTime),
      ...texts.map((t) => t.startTime),
    ];
    if (allStarts.length === 0) return 0.25;
    const maxS = Math.max(...allStarts);
    return Number(Math.min(config.duration - 0.6, maxS + 0.7).toFixed(2));
  };

  const addNewFrameAt = (nx: number, ny: number) => {
    const startTime = nextScheduleTime();
    const idx = frames.length + 1;
    const accent = HIGHLIGHT_SWATCHES[(idx - 1) % HIGHLIGHT_SWATCHES.length].hex;
    const newFrame: FlowFrameNode = {
      id: uid(),
      label: `Frame ${idx}`,
      x: Math.max(0.08, Math.min(0.92, nx)),
      y: Math.max(0.1, Math.min(0.88, ny)),
      size: 0.22,
      shape: config.defaultShape,
      accentColor: accent,
      borderWidth: 3,
      imageUrl: null,
      placeholderIcon: (['idea', 'build', 'launch', 'grow', 'seed', 'sprout'] as const)[
        (idx - 1) % 6
      ],
      caption: `Step ${idx}`,
      startTime,
      animDuration: 0.55,
      endTime: config.duration,
      visible: true,
    };
    setFrames((prev) => [...prev, newFrame]);
    setSelection({ kind: 'frame', id: newFrame.id });
    setSidebarTab('edit');
    setCurrentTime(Math.min(config.duration, Number((startTime + 0.6).toFixed(2))));
  };

  const addNewTextAt = (nx: number, ny: number) => {
    const startTime = nextScheduleTime();
    const isDark =
      config.visualStyle === 'cinema' ||
      config.visualStyle === 'neon' ||
      (config.bg.mode === 'gradient' && config.bg.gradientId === 'slate');
    const newText: FlowTextLayer = {
      id: uid(),
      text: lang === 'ur' ? 'نیا ٹیکسٹ' : 'KEY POINT',
      x: Math.max(0.1, Math.min(0.9, nx)),
      y: Math.max(0.08, Math.min(0.92, ny)),
      fontSize: 32,
      color: isDark ? '#F8FAFC' : '#0F172A',
      bgColor: isDark ? '#1E293B' : '#FFFFFF',
      useBgBox: true,
      anim: 'typewriter',
      startTime,
      animDuration: 0.85,
      endTime: config.duration,
      visible: true,
    };
    setTexts((prev) => [...prev, newText]);
    setSelection({ kind: 'text', id: newText.id });
    setSidebarTab('edit');
    setCurrentTime(Math.min(config.duration, Number((startTime + 0.9).toFixed(2))));
  };

  const pointerToNorm = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    return { nx, ny, canvasW: canvas.width, canvasH: canvas.height };
  };

  const hitTestCanvas = (nx: number, ny: number, canvasW: number, canvasH: number): FlowSelection => {
    const px = nx * canvasW;
    const py = ny * canvasH;
    const minDim = Math.min(canvasW, canvasH);
    const s = minDim / 1080;

    // 1. Check text boxes first (topmost layer)
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      if (!t.visible) continue;
      if (Math.abs(px - t.x * canvasW) < 170 * s && Math.abs(py - t.y * canvasH) < 46 * s) {
        return { kind: 'text', id: t.id };
      }
    }

    // 2. Check frames
    for (let i = frames.length - 1; i >= 0; i--) {
      const f = frames[i];
      if (!f.visible) continue;
      const r = (f.size * minDim) / 2 + 14 * s;
      if (Math.hypot(px - f.x * canvasW, py - f.y * canvasH) <= r) {
        return { kind: 'frame', id: f.id };
      }
    }

    // 3. Check arrows directly on the canvas so every arrow is clickable & editable!
    const arrowHitId = hitTestFlowArrow(px, py, canvasW, canvasH, frames, arrows);
    if (arrowHitId) {
      return { kind: 'arrow', id: arrowHitId };
    }

    return null;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (recordingPct !== null) return;
    const pt = pointerToNorm(e);
    if (!pt) return;

    setIsPlaying(false);

    if (toolMode === 'add-frame') {
      addNewFrameAt(pt.nx, pt.ny);
      return;
    }

    if (toolMode === 'add-text') {
      addNewTextAt(pt.nx, pt.ny);
      setToolMode('select');
      return;
    }

    const hit = hitTestCanvas(pt.nx, pt.ny, pt.canvasW, pt.canvasH);

    if (toolMode === 'connect-arrow') {
      if (hit?.kind === 'frame') {
        if (!pendingArrowFromId) {
          setPendingArrowFromId(hit.id);
          setSelection(hit);
        } else if (pendingArrowFromId !== hit.id) {
          const fromFrame = frames.find((f) => f.id === pendingArrowFromId);
          const toFrame = frames.find((f) => f.id === hit.id);
          const startTime = nextScheduleTime();
          const newArrow: FlowArrowLink = {
            id: uid(),
            label: `${fromFrame?.label ?? 'F'}→${toFrame?.label ?? 'F'}`,
            fromId: pendingArrowFromId,
            toId: hit.id,
            style: config.defaultArrowStyle,
            color: fromFrame?.accentColor ?? '#2563EB',
            curvature: 0.22,
            thickness: 4,
            startTime,
            animDuration: 0.7,
            endTime: config.duration,
            visible: true,
          };
          setArrows((prev) => [...prev, newArrow]);
          setSelection({ kind: 'arrow', id: newArrow.id });
          setPendingArrowFromId(null);
          setCurrentTime(Math.min(config.duration, Number((startTime + 0.75).toFixed(2))));
        } else {
          setPendingArrowFromId(null);
        }
      } else {
        setPendingArrowFromId(null);
      }
      return;
    }

    // Select & Drag mode (Frames, Arrows, and Text all directly selectable on canvas!)
    setSelection(hit);
    if (hit) {
      setSidebarTab('edit');
    }
    if (hit && (hit.kind === 'frame' || hit.kind === 'text')) {
      const node =
        hit.kind === 'frame'
          ? frames.find((f) => f.id === hit.id)
          : texts.find((t) => t.id === hit.id);
      if (node) {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragNodeRef.current = {
          kind: hit.kind,
          id: hit.id,
          offsetX: pt.nx - node.x,
          offsetY: pt.ny - node.y,
        };
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragNodeRef.current;
    if (!drag) return;
    const pt = pointerToNorm(e);
    if (!pt) return;
    const x = Math.max(0.05, Math.min(0.95, pt.nx - drag.offsetX));
    const y = Math.max(0.06, Math.min(0.94, pt.ny - drag.offsetY));

    if (drag.kind === 'frame') {
      setFrames((prev) => prev.map((f) => (f.id === drag.id ? { ...f, x, y } : f)));
    } else {
      setTexts((prev) => prev.map((t) => (t.id === drag.id ? { ...t, x, y } : t)));
    }
  };

  const handleCanvasPointerUp = () => {
    dragNodeRef.current = null;
  };

  const handleUpdateTiming = (
    kind: 'frame' | 'arrow' | 'text',
    id: string,
    patch: { startTime?: number; endTime?: number; visible?: boolean }
  ) => {
    if (kind === 'frame') {
      setFrames((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    } else if (kind === 'arrow') {
      setArrows((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    } else {
      setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    }
  };

  const handleDeleteTrack = (kind: 'frame' | 'arrow' | 'text', id: string) => {
    if (kind === 'frame') {
      setFrames((prev) => prev.filter((f) => f.id !== id));
      setArrows((prev) => prev.filter((a) => a.fromId !== id && a.toId !== id));
    } else if (kind === 'arrow') {
      setArrows((prev) => prev.filter((a) => a.id !== id));
    } else {
      setTexts((prev) => prev.filter((t) => t.id !== id));
    }
    if (selection?.kind === kind && selection.id === id) setSelection(null);
  };

  const handleUploadFrameImage = (file: File | undefined) => {
    if (!file || !selectedFrame) return;
    const url = URL.createObjectURL(file);
    setFrames((prev) =>
      prev.map((f) => (f.id === selectedFrame.id ? { ...f, imageUrl: url } : f))
    );
  };

  const handleUploadBgImage = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setConfig((prev) => ({
      ...prev,
      bg: { ...prev.bg, mode: 'image', imageUrl: url },
    }));
  };

  const applyVisualStyle = (style: FlowVisualStyle) => {
    setConfig((prev) => {
      let nextBg = { ...prev.bg };
      if (prev.bg.mode !== 'transparent' && prev.bg.mode !== 'chroma-green' && prev.bg.mode !== 'image') {
        if (style === 'cinema') nextBg = { ...nextBg, mode: 'gradient', gradientId: 'slate' };
        else if (style === 'neon') nextBg = { ...nextBg, mode: 'solid', solidColor: '#090D16' };
        else if (style === 'sketch') nextBg = { ...nextBg, mode: 'solid', solidColor: '#FAF6EB' };
        else nextBg = { ...nextBg, mode: 'solid', solidColor: '#F8F7F2' };
      }
      return { ...prev, visualStyle: style, bg: nextBg };
    });

    const isDark = style === 'cinema' || style === 'neon';
    setTexts((prev) =>
      prev.map((t) => ({
        ...t,
        color: isDark ? '#F8FAFC' : '#0F172A',
        bgColor: isDark ? '#1E293B' : '#FFFFFF',
      }))
    );
  };

  const handleChangeDuration = (sec: number) => {
    const prevDur = config.duration;
    setConfig((prev) => ({ ...prev, duration: sec }));
    setCurrentTime((t) => Math.min(sec, t));
    const adjust = <T extends { startTime: number; endTime: number }>(arr: T[]): T[] =>
      arr.map((it) => ({
        ...it,
        startTime: Math.min(sec - 0.3, it.startTime),
        endTime: Math.abs(it.endTime - prevDur) < 0.2 ? sec : Math.min(sec, it.endTime),
      }));
    setFrames(adjust);
    setArrows(adjust);
    setTexts(adjust);
  };

  const handleExportVideo = async () => {
    if (recordingPct !== null) return;
    setIsPlaying(false);
    setRecordError(null);
    setRecordedVideo(null);
    setRecordingPct(0);

    try {
      const result = await recordFlowTimelineVideo(
        frames,
        arrows,
        texts,
        config,
        imageCacheRef.current,
        (pct, sec) => {
          setRecordingPct(pct);
          setCurrentTime(sec);
        }
      );
      setRecordingPct(null);
      setRecordedVideo(result);
      downloadBlob(result.blob, result.filename);
    } catch (err) {
      setRecordingPct(null);
      setRecordError(err instanceof Error ? err.message : 'Failed to record diagram B-roll');
    }
  };

  const bgPreviewClass = config.bg.mode === 'transparent' ? 'checker-light' : 'bg-slate-900';

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[740px] lg:h-[840px]">
      <input
        ref={frameImgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadFrameImage(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={bgImgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadBgImage(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Bar: Templates Gallery + Image Count Stepper + Draw Tools + Record B-Roll CTA */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {/* Templates Gallery Trigger */}
          <button
            type="button"
            onClick={() => setTemplateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>
              {copy.flowTemplatesBtn}:{' '}
              {(() => {
                const cur = FLOW_TEMPLATES.find((t) => t.id === activeTemplateId);
                return cur ? (lang === 'ur' ? cur.nameUr : cur.nameEn) : '';
              })()}
            </span>
          </button>

          {/* Dynamic Image / Frame Count Stepper (2..12) */}
          <div className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-lg shrink-0">
            <span className="text-[11px] font-medium text-slate-500 px-1 whitespace-nowrap">
              {copy.flowFrameCountLabel}
            </span>
            <button
              type="button"
              onClick={() => handleResizeFrameCount(-1)}
              disabled={frames.length <= 1}
              className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
              aria-label="Decrease images"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span
              className="w-6 text-center text-xs font-mono tabular-nums font-bold text-slate-900"
              dir="ltr"
            >
              {frames.length}
            </span>
            <button
              type="button"
              onClick={() => handleResizeFrameCount(1)}
              disabled={frames.length >= 12}
              className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
              aria-label="Increase images"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {/* Interactive Drawing Tools */}
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-lg">
            {(
              [
                ['select', copy.flowToolSelect, MousePointer2],
                ['add-frame', copy.flowToolAddFrame, PlusSquare],
                ['connect-arrow', copy.flowToolConnect, ArrowRight],
                ['add-text', copy.flowToolAddText, Type],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = toolMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setToolMode(id);
                    setPendingArrowFromId(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: frames[0]?.caption.trim() || 'Diagram B-Roll',
                  toolId: 'flow-diagram',
                  duration: config.duration,
                  defaultTransparentBg: true,
                  defaultScale: 0.9,
                  payload: {
                    kind: 'flow-diagram',
                    frames: frames.map((f) => ({ ...f })),
                    arrows: arrows.map((a) => ({ ...a })),
                    texts: texts.map((t) => ({ ...t })),
                    config: { ...config, bg: { ...config.bg } },
                    imageCache: new Map(imageCacheRef.current),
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
            onClick={handleExportVideo}
            disabled={recordingPct !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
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

      {/* Contextual Helper Bar when Connect Arrow or Add Frame is active */}
      {(toolMode === 'connect-arrow' || toolMode === 'add-frame' || toolMode === 'add-text') && (
        <div className="px-5 py-1.5 bg-blue-50 border-b border-blue-100 text-xs text-blue-900 shrink-0">
          {toolMode === 'connect-arrow'
            ? pendingArrowFromId
              ? copy.flowConnectStep2
              : copy.flowConnectStep1
            : toolMode === 'add-frame'
              ? copy.flowAddFrameHint
              : copy.flowAddTextHint}
        </div>
      )}

      {/* Main Studio Interior */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Sidebar with 3 Clean Tabs (Edit | Style | Background) */}
        <aside className="w-full lg:w-[298px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* Sidebar Tab Bar */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['edit', copy.flowTabEdit],
                  ['style', copy.flowTabStyle],
                  ['background', copy.flowTabBg],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setSidebarTab(tabId)}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                    sidebarTab === tabId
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
            {/* TAB 1: EDIT SELECTED ELEMENT */}
            {sidebarTab === 'edit' && (
              <>
                {selectedFrame && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-slate-900">
                        {selectedFrame.label}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleDeleteTrack('frame', selectedFrame.id)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{copy.brollDeleteLayer}</span>
                      </button>
                    </div>

                    {/* Upload Image into Frame */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => frameImgInputRef.current?.click()}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>
                          {selectedFrame.imageUrl
                            ? copy.flowChangeFrameImg
                            : copy.flowUploadFrameImg}
                        </span>
                      </button>
                      {selectedFrame.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setFrames((prev) =>
                              prev.map((f) =>
                                f.id === selectedFrame.id ? { ...f, imageUrl: null } : f
                              )
                            )
                          }
                          className="w-full text-[11px] text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          {copy.flowRemoveFrameImg}
                        </button>
                      )}
                    </div>

                    {/* Caption Text */}
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">
                        {copy.flowFrameCaption}
                      </label>
                      <input
                        type="text"
                        value={selectedFrame.caption}
                        onChange={(e) =>
                          setFrames((prev) =>
                            prev.map((f) =>
                              f.id === selectedFrame.id ? { ...f, caption: e.target.value } : f
                            )
                          )
                        }
                        className="w-full px-3 py-1.5 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                      />
                    </div>

                    {/* Frame Shape */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-slate-600">
                        {copy.flowFrameShape}
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {(['circle', 'rounded', 'polaroid', 'hexagon'] as FlowFrameShape[]).map(
                          (sh) => (
                            <button
                              key={sh}
                              type="button"
                              onClick={() =>
                                setFrames((prev) =>
                                  prev.map((f) =>
                                    f.id === selectedFrame.id ? { ...f, shape: sh } : f
                                  )
                                )
                              }
                              className={`px-2 py-1 text-xs capitalize rounded-md border cursor-pointer ${
                                selectedFrame.shape === sh
                                  ? 'border-blue-600 bg-blue-50 text-blue-800 font-medium'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {sh}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Frame Size */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.flowFrameSize}</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {Math.round(selectedFrame.size * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={11}
                        max={36}
                        step={1}
                        value={Math.round(selectedFrame.size * 100)}
                        onChange={(e) =>
                          setFrames((prev) =>
                            prev.map((f) =>
                              f.id === selectedFrame.id
                                ? { ...f, size: Number(e.target.value) / 100 }
                                : f
                            )
                          )
                        }
                        className="studio-slider"
                      />
                    </div>

                    {/* Frame Border Width */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.flowBorderWidth}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {(selectedFrame.borderWidth ?? 3).toFixed(1)} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={8}
                        step={0.5}
                        value={selectedFrame.borderWidth ?? 3}
                        onChange={(e) =>
                          setFrames((prev) =>
                            prev.map((f) =>
                              f.id === selectedFrame.id
                                ? { ...f, borderWidth: Number(e.target.value) }
                                : f
                            )
                          )
                        }
                        className="studio-slider"
                      />
                    </div>

                    {/* Accent Color + Custom Color Picker */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-slate-600">
                        {copy.brollColorLabel}
                      </span>
                      <div className="flex items-center gap-2">
                        {HIGHLIGHT_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() =>
                              setFrames((prev) =>
                                prev.map((f) =>
                                  f.id === selectedFrame.id
                                    ? { ...f, accentColor: sw.hex }
                                    : f
                                )
                              )
                            }
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              selectedFrame.accentColor.toUpperCase() === sw.hex
                                ? 'border-slate-900 scale-110'
                                : 'border-white ring-1 ring-slate-300'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                        <input
                          type="color"
                          value={selectedFrame.accentColor}
                          onChange={(e) =>
                            setFrames((prev) =>
                              prev.map((f) =>
                                f.id === selectedFrame.id
                                  ? { ...f, accentColor: e.target.value }
                                  : f
                              )
                            )
                          }
                          className="w-6 h-6 rounded-full border border-slate-300 p-0 bg-transparent cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Timing: Start & Anim Speed */}
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollStartSec}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedFrame.startTime.toFixed(2)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0.2, config.duration - 0.3)}
                          step={0.05}
                          value={selectedFrame.startTime}
                          onChange={(e) =>
                            handleUpdateTiming('frame', selectedFrame.id, {
                              startTime: Number(e.target.value),
                            })
                          }
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollAnimSec}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedFrame.animDuration.toFixed(2)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.15}
                          max={2.0}
                          step={0.05}
                          value={selectedFrame.animDuration}
                          onChange={(e) =>
                            setFrames((prev) =>
                              prev.map((f) =>
                                f.id === selectedFrame.id
                                  ? { ...f, animDuration: Number(e.target.value) }
                                  : f
                              )
                            )
                          }
                          className="studio-slider"
                        />
                      </div>
                    </div>
                  </section>
                )}

                {selectedArrow && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-slate-900">
                        {selectedArrow.label}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleDeleteTrack('arrow', selectedArrow.id)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{copy.brollDeleteLayer}</span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-slate-600">
                        {copy.flowArrowStyleLabel}
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {(['curved', 'dashed', 'dotted', 'sketch', 'straight'] as FlowArrowStyle[]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setArrows((prev) =>
                                  prev.map((a) =>
                                    a.id === selectedArrow.id ? { ...a, style: st } : a
                                  )
                                )
                              }
                              className={`px-2 py-1 text-xs capitalize rounded-md border cursor-pointer ${
                                selectedArrow.style === st
                                  ? 'border-blue-600 bg-blue-50 text-blue-800 font-medium'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.flowCurveBend}</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {selectedArrow.curvature.toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.5}
                        max={0.5}
                        step={0.02}
                        value={selectedArrow.curvature}
                        onChange={(e) =>
                          setArrows((prev) =>
                            prev.map((a) =>
                              a.id === selectedArrow.id
                                ? { ...a, curvature: Number(e.target.value) }
                                : a
                            )
                          )
                        }
                        className="studio-slider"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.flowArrowThickness}</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {selectedArrow.thickness.toFixed(1)} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1.5}
                        max={9}
                        step={0.5}
                        value={selectedArrow.thickness}
                        onChange={(e) =>
                          setArrows((prev) =>
                            prev.map((a) =>
                              a.id === selectedArrow.id
                                ? { ...a, thickness: Number(e.target.value) }
                                : a
                            )
                          )
                        }
                        className="studio-slider"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setArrows((prev) =>
                          prev.map((a) =>
                            a.id === selectedArrow.id
                              ? {
                                  ...a,
                                  fromId: a.toId,
                                  toId: a.fromId,
                                  curvature: -a.curvature,
                                }
                              : a
                          )
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>{copy.flowArrowReverse}</span>
                    </button>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-slate-600">
                        {copy.brollColorLabel}
                      </span>
                      <div className="flex items-center gap-2">
                        {HIGHLIGHT_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() =>
                              setArrows((prev) =>
                                prev.map((a) =>
                                  a.id === selectedArrow.id ? { ...a, color: sw.hex } : a
                                )
                              )
                            }
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              selectedArrow.color.toUpperCase() === sw.hex
                                ? 'border-slate-900 scale-110'
                                : 'border-white ring-1 ring-slate-300'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                        <input
                          type="color"
                          value={selectedArrow.color}
                          onChange={(e) =>
                            setArrows((prev) =>
                              prev.map((a) =>
                                a.id === selectedArrow.id ? { ...a, color: e.target.value } : a
                              )
                            )
                          }
                          className="w-6 h-6 rounded-full border border-slate-300 p-0 bg-transparent cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollStartSec}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedArrow.startTime.toFixed(2)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0.2, config.duration - 0.3)}
                          step={0.05}
                          value={selectedArrow.startTime}
                          onChange={(e) =>
                            handleUpdateTiming('arrow', selectedArrow.id, {
                              startTime: Number(e.target.value),
                            })
                          }
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollAnimSec}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedArrow.animDuration.toFixed(2)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.15}
                          max={2.4}
                          step={0.05}
                          value={selectedArrow.animDuration}
                          onChange={(e) =>
                            setArrows((prev) =>
                              prev.map((a) =>
                                a.id === selectedArrow.id
                                  ? { ...a, animDuration: Number(e.target.value) }
                                  : a
                              )
                            )
                          }
                          className="studio-slider"
                        />
                      </div>
                    </div>
                  </section>
                )}

                {selectedText && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-slate-900">
                        {copy.flowTextLayerTitle}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleDeleteTrack('text', selectedText.id)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{copy.brollDeleteLayer}</span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">
                        {copy.flowTextContent}
                      </label>
                      <input
                        type="text"
                        value={selectedText.text}
                        onChange={(e) =>
                          setTexts((prev) =>
                            prev.map((t) =>
                              t.id === selectedText.id ? { ...t, text: e.target.value } : t
                            )
                          )
                        }
                        className="w-full px-3 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-slate-600">
                        {copy.flowTextAnimLabel}
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {(['typewriter', 'slide-up', 'pop', 'fade'] as FlowTextAnim[]).map((an) => (
                          <button
                            key={an}
                            type="button"
                            onClick={() =>
                              setTexts((prev) =>
                                prev.map((t) =>
                                  t.id === selectedText.id ? { ...t, anim: an } : t
                                )
                              )
                            }
                            className={`px-2 py-1 text-xs capitalize rounded-md border cursor-pointer ${
                              selectedText.anim === an
                                ? 'border-blue-600 bg-blue-50 text-blue-800 font-medium'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {an}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.flowFontSize}</span>
                        <span className="font-mono tabular-nums">{selectedText.fontSize} px</span>
                      </div>
                      <input
                        type="range"
                        min={18}
                        max={64}
                        step={2}
                        value={selectedText.fontSize}
                        onChange={(e) =>
                          setTexts((prev) =>
                            prev.map((t) =>
                              t.id === selectedText.id
                                ? { ...t, fontSize: Number(e.target.value) }
                                : t
                            )
                          )
                        }
                        className="studio-slider"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="color"
                          value={selectedText.color}
                          onChange={(e) =>
                            setTexts((prev) =>
                              prev.map((t) =>
                                t.id === selectedText.id ? { ...t, color: e.target.value } : t
                              )
                            )
                          }
                          className="w-6 h-6 rounded border border-slate-200 p-0 bg-transparent cursor-pointer"
                        />
                        <span>{copy.flowTextColor}</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedText.useBgBox}
                          onChange={(e) =>
                            setTexts((prev) =>
                              prev.map((t) =>
                                t.id === selectedText.id
                                  ? { ...t, useBgBox: e.target.checked }
                                  : t
                              )
                            )
                          }
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                        />
                        <span>{copy.flowTextBgBox}</span>
                      </label>
                    </div>

                    {selectedText.useBgBox && (
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="color"
                          value={selectedText.bgColor}
                          onChange={(e) =>
                            setTexts((prev) =>
                              prev.map((t) =>
                                t.id === selectedText.id ? { ...t, bgColor: e.target.value } : t
                              )
                            )
                          }
                          className="w-6 h-6 rounded border border-slate-200 p-0 bg-transparent cursor-pointer"
                        />
                        <span>{copy.flowTextBgColor}</span>
                      </label>
                    )}

                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollStartSec}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedText.startTime.toFixed(2)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0.2, config.duration - 0.3)}
                          step={0.05}
                          value={selectedText.startTime}
                          onChange={(e) =>
                            handleUpdateTiming('text', selectedText.id, {
                              startTime: Number(e.target.value),
                            })
                          }
                          className="studio-slider"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{copy.brollAnimSec}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedText.animDuration.toFixed(2)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.15}
                          max={2.4}
                          step={0.05}
                          value={selectedText.animDuration}
                          onChange={(e) =>
                            setTexts((prev) =>
                              prev.map((t) =>
                                t.id === selectedText.id
                                  ? { ...t, animDuration: Number(e.target.value) }
                                  : t
                              )
                            )
                          }
                          className="studio-slider"
                        />
                      </div>
                    </div>
                  </section>
                )}

                {!selectedFrame && !selectedArrow && !selectedText && (
                  <div className="space-y-3 text-xs text-slate-500">
                    <p className="leading-relaxed">{copy.flowEmptyInspect}</p>
                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => addNewFrameAt(0.5, 0.5)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <PlusSquare className="w-3.5 h-3.5" />
                        <span>{copy.flowToolAddFrame}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addNewTextAt(0.5, 0.16)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <Type className="w-3.5 h-3.5" />
                        <span>{copy.flowToolAddText}</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: GLOBAL STYLE & LINE PRESETS */}
            {sidebarTab === 'style' && (
              <section className="space-y-5">
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowVisualTheme}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['editorial', 'Editorial'],
                        ['cinema', 'Dark Cinema'],
                        ['sketch', 'Hand-Drawn'],
                        ['neon', 'Neon Tech'],
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => applyVisualStyle(st)}
                        className={`px-2.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                          config.visualStyle === st
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowAllShapes}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['circle', 'rounded', 'polaroid', 'hexagon'] as FlowFrameShape[]).map((sh) => (
                      <button
                        key={sh}
                        type="button"
                        onClick={() => {
                          setConfig((p) => ({ ...p, defaultShape: sh }));
                          setFrames((prev) => prev.map((f) => ({ ...f, shape: sh })));
                        }}
                        className={`px-2.5 py-1.5 text-xs capitalize rounded-lg border cursor-pointer ${
                          config.defaultShape === sh
                            ? 'border-blue-600 bg-blue-50 text-blue-800 font-medium'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {sh}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowAllArrows}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['curved', 'dashed', 'dotted', 'sketch', 'straight'] as FlowArrowStyle[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setConfig((p) => ({ ...p, defaultArrowStyle: st }));
                            setArrows((prev) => prev.map((a) => ({ ...a, style: st })));
                          }}
                          className={`px-2.5 py-1.5 text-xs capitalize rounded-lg border cursor-pointer ${
                            config.defaultArrowStyle === st
                              ? 'border-blue-600 bg-blue-50 text-blue-800 font-medium'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.brollAspectLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg" dir="ltr">
                    {(['16:9', '9:16', '1:1'] as FlowAspect[]).map((asp) => (
                      <button
                        key={asp}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, aspect: asp }))}
                        className={`px-2 py-1.5 text-xs font-mono rounded-md cursor-pointer ${
                          config.aspect === asp
                            ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {asp}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* TAB 3: BACKGROUND (REMOVE / TRANSPARENT / CHROMA GREEN / SOLID / GRADIENT / IMAGE) */}
            {sidebarTab === 'background' && (
              <section className="space-y-4">
                <span className="block text-xs font-semibold text-slate-900">
                  {copy.flowBgModeTitle}
                </span>

                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      ['transparent', copy.flowBgTransparent],
                      ['chroma-green', copy.flowBgChroma],
                      ['solid', copy.flowBgSolid],
                      ['gradient', copy.flowBgGradient],
                      ['image', copy.flowBgImage],
                    ] as [FlowBgMode, string][]
                  ).map(([modeId, label]) => (
                    <button
                      key={modeId}
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({ ...p, bg: { ...p.bg, mode: modeId } }))
                      }
                      className={`px-3 py-2 text-xs font-medium rounded-lg border text-start transition-colors cursor-pointer ${
                        config.bg.mode === modeId
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {config.bg.mode === 'transparent' && (
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    {copy.flowBgTransparentNote}
                  </p>
                )}

                {config.bg.mode === 'solid' && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-2">
                      {['#F8F7F2', '#FFFFFF', '#0F172A', '#1E1B4B', '#FEF3C7'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            setConfig((p) => ({
                              ...p,
                              bg: { ...p.bg, solidColor: hex },
                            }))
                          }
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            config.bg.solidColor.toUpperCase() === hex
                              ? 'border-blue-600 scale-110'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <input
                        type="color"
                        value={config.bg.solidColor}
                        onChange={(e) =>
                          setConfig((p) => ({
                            ...p,
                            bg: { ...p.bg, solidColor: e.target.value },
                          }))
                        }
                        className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {config.bg.mode === 'gradient' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {(Object.keys(FLOW_GRADIENTS) as FlowBgConfig['gradientId'][]).map((gid) => {
                      const [c0, c1] = FLOW_GRADIENTS[gid];
                      return (
                        <button
                          key={gid}
                          type="button"
                          onClick={() =>
                            setConfig((p) => ({
                              ...p,
                              bg: { ...p.bg, gradientId: gid },
                            }))
                          }
                          className={`h-10 rounded-lg border-2 capitalize text-xs font-semibold cursor-pointer ${
                            config.bg.gradientId === gid
                              ? 'border-blue-600'
                              : 'border-slate-200'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${c0}, ${c1})`,
                            color: gid === 'slate' ? '#F8FAFC' : '#0F172A',
                          }}
                        >
                          {gid}
                        </button>
                      );
                    })}
                  </div>
                )}

                {config.bg.mode === 'image' && (
                  <button
                    type="button"
                    onClick={() => bgImgInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{copy.flowUploadBgImg}</span>
                  </button>
                )}
              </section>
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

        {/* Right Side: Interactive Diagram Stage + Bottom Multi-Track Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[520px] bg-slate-100/80">
          <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className={`max-w-full max-h-full rounded-xl shadow-sm border border-slate-300/80 touch-none ${bgPreviewClass} ${
                toolMode === 'select' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
              }`}
            />
          </div>

          <FlowTimeline
            frames={frames}
            arrows={arrows}
            texts={texts}
            selection={selection}
            currentTime={currentTime}
            duration={config.duration}
            isPlaying={isPlaying}
            loop={loop}
            onSelect={(sel) => {
              setSelection(sel);
              if (sel) setSidebarTab('edit');
            }}
            onSeek={(sec) => {
              setIsPlaying(false);
              setCurrentTime(sec);
            }}
            onTogglePlay={() => {
              if (!isPlaying && currentTime >= config.duration - 0.05) setCurrentTime(0);
              setIsPlaying((p) => !p);
            }}
            onRestart={() => {
              setIsPlaying(false);
              setCurrentTime(0);
            }}
            onToggleLoop={() => setLoop((l) => !l)}
            onChangeDuration={handleChangeDuration}
            onUpdateTiming={handleUpdateTiming}
            onDeleteTrack={handleDeleteTrack}
            copy={copy}
          />
        </div>
      </div>

      {/* Recording / Export Modal */}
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
                <div
                  className="flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums"
                  dir="ltr"
                >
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
      {/* Visual Templates Gallery Modal */}
      <FlowTemplateModal
        open={templateModalOpen}
        activeTemplateId={activeTemplateId}
        lang={lang}
        copy={copy}
        onSelectTemplate={applyTemplate}
        onClose={() => setTemplateModalOpen(false)}
      />
    </div>
  );
}
