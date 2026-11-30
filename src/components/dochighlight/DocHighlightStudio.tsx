import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  Film,
  Highlighter,
  Image as ImageIcon,
  Layers,
  Loader2,
  Minus,
  Palette,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Smartphone,
  Square,
  Trash2,
  Tv,
  Underline,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  DocImageRect,
  getDocCanvasSize,
  recordDocHighlightVideo,
  renderDocHighlightFrame,
} from '../../lib/docHighlightEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  computeDocTimeline,
  createDefaultDocHighlightConfig,
  createSampleMarks,
  DOC_HIGHLIGHT_COLORS,
  DocAspect,
  DocBackdropStyle,
  DocHighlightConfig,
  DocHighlightMark,
  DocMarkStyle,
  DocSampleId,
  DocTravelMode,
  getNextDistinctHighlightColor,
} from '../../types/docHighlight';
import { MasterClipDraft } from '../../types/masterStudio';

interface DocHighlightStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

type LeftTab = 'marks' | 'camera' | 'style';

const MARK_STYLES: Array<{
  id: DocMarkStyle;
  en: string;
  ur: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'highlight', en: 'Highlight', ur: 'ہائی لائٹ', Icon: Highlighter },
  { id: 'underline', en: 'Underline', ur: 'انڈر لائن', Icon: Underline },
  { id: 'double-underline', en: 'Double Line', ur: 'ڈبل لائن', Icon: Minus },
  { id: 'box', en: 'Box', ur: 'باکس', Icon: Square },
  { id: 'circle', en: 'Circle', ur: 'دائرہ', Icon: Circle },
];

const BACKDROPS: Array<{ id: DocBackdropStyle; en: string; ur: string; swatch: string }> = [
  { id: 'dark-desk', en: 'Dark Desk', ur: 'ڈارک ڈیسک', swatch: '#181512' },
  { id: 'editorial-slate', en: 'Editorial Slate', ur: 'سلیٹ اسٹوڈیو', swatch: '#1E293B' },
  { id: 'warm-paper', en: 'Warm Paper', ur: 'وارم پیپر', swatch: '#E4D8C4' },
  { id: 'transparent', en: 'Transparent', ur: 'ٹرانسپیرنٹ', swatch: 'transparent' },
];

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function DocHighlightStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: DocHighlightStudioProps) {
  const isUr = lang === 'ur';

  const [config, setConfig] = useState<DocHighlightConfig>(() =>
    createDefaultDocHighlightConfig('16:9')
  );
  const [uploadedImage, setUploadedImage] = useState<HTMLImageElement | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<LeftTab>('marks');

  /** true = Full Page Draw mode (drag to highlight), false = Smooth Sequential Zoom Preview */
  const [editMode, setEditMode] = useState<boolean>(true);
  const [selectedMarkId, setSelectedMarkId] = useState<string | null>('dm-1');
  const [draftMark, setDraftMark] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null
  );

  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);

  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<{
    blob: Blob;
    filename: string;
    durationSec: number;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastDocRectRef = useRef<DocImageRect>({ dx: 0, dy: 0, dw: 1920, dh: 1080 });
  const dragStartRef = useRef<{ normX: number; normY: number } | null>(null);

  const timeline = useMemo(() => computeDocTimeline(config), [config]);
  const { width: canvasW, height: canvasH } = getDocCanvasSize(config.aspect);

  const selectedMark = useMemo(
    () => config.marks.find((m) => m.id === selectedMarkId) ?? null,
    [config.marks, selectedMarkId]
  );

  // Keep currentTime within bounds if marks or timings change
  useEffect(() => {
    setCurrentTime((prev) => clamp(prev, 0, timeline.totalDuration));
  }, [timeline.totalDuration]);

  // Smooth 60fps RAF playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= timeline.totalDuration) {
          if (loop) return 0;
          setIsPlaying(false);
          return timeline.totalDuration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, timeline.totalDuration, loop]);

  // Live canvas render pass
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const rect = renderDocHighlightFrame(ctx, canvasW, canvasH, config, currentTime, {
      image: uploadedImage,
      editMode,
      selectedMarkId,
      draftMark,
      isRecording: false,
    });
    lastDocRectRef.current = rect;
  }, [config, currentTime, canvasW, canvasH, uploadedImage, editMode, selectedMarkId, draftMark]);

  const handleUploadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setUploadedImage(img);
      setUploadedFileName(file.name);
      // Clear sample marks so user immediately starts highlighting their own newspaper/image cleanly
      setConfig((prev) => ({
        ...prev,
        marks: [],
        activeColor: DOC_HIGHLIGHT_COLORS[0].hex,
      }));
      setSelectedMarkId(null);
      setIsPlaying(false);
      setCurrentTime(0);
      setEditMode(true);
    };
    img.src = url;
  }, []);

  const handleSwitchSample = useCallback((sampleId: DocSampleId) => {
    setUploadedImage(null);
    setUploadedFileName(null);
    const marks = createSampleMarks(sampleId);
    setConfig((prev) => ({
      ...prev,
      sampleId,
      marks,
      activeColor: getNextDistinctHighlightColor(marks),
    }));
    setSelectedMarkId(marks[0]?.id ?? null);
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const updateMark = useCallback(
    (id: string, patch: Partial<DocHighlightMark>) => {
      setConfig((prev) => ({
        ...prev,
        marks: prev.marks.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    []
  );

  const deleteMark = useCallback((id: string) => {
    setConfig((prev) => {
      const nextMarks = prev.marks.filter((m) => m.id !== id);
      return {
        ...prev,
        marks: nextMarks,
        activeColor: prev.autoCycleColors
          ? getNextDistinctHighlightColor(nextMarks)
          : prev.activeColor,
      };
    });
    setSelectedMarkId((curr) => (curr === id ? null : curr));
  }, []);

  const moveMark = useCallback((index: number, delta: -1 | 1) => {
    setConfig((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.marks.length) return prev;
      const arr = [...prev.marks];
      const [item] = arr.splice(index, 1);
      arr.splice(target, 0, item);
      return { ...prev, marks: arr };
    });
  }, []);

  const duplicateMark = useCallback((mark: DocHighlightMark) => {
    const newId = `dm-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setConfig((prev) => {
      const nextColor = prev.autoCycleColors
        ? getNextDistinctHighlightColor(prev.marks)
        : mark.color;
      const clone: DocHighlightMark = {
        ...mark,
        id: newId,
        y: clamp(mark.y + Math.max(0.05, mark.h + 0.02), 0.02, 0.94),
        color: nextColor,
        label: `${isUr ? 'پوائنٹ' : 'Point'} #${prev.marks.length + 1}`,
      };
      const nextMarks = [...prev.marks, clone];
      return {
        ...prev,
        marks: nextMarks,
        activeColor: prev.autoCycleColors
          ? getNextDistinctHighlightColor(nextMarks)
          : prev.activeColor,
      };
    });
    setSelectedMarkId(newId);
  }, [isUr]);

  const undoLastMark = useCallback(() => {
    setConfig((prev) => {
      if (prev.marks.length === 0) return prev;
      const nextMarks = prev.marks.slice(0, -1);
      return {
        ...prev,
        marks: nextMarks,
        activeColor: prev.autoCycleColors
          ? getNextDistinctHighlightColor(nextMarks)
          : prev.activeColor,
      };
    });
  }, []);

  const clearAllMarks = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      marks: [],
      activeColor: DOC_HIGHLIGHT_COLORS[0].hex,
    }));
    setSelectedMarkId(null);
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  // Convert pointer event on canvas to normalized document coordinates (0..1)
  const clientToDocNorm = useCallback(
    (clientX: number, clientY: number): { nx: number; ny: number; inside: boolean } => {
      const canvas = canvasRef.current;
      if (!canvas) return { nx: 0.5, ny: 0.5, inside: false };
      const bounds = canvas.getBoundingClientRect();
      const px = ((clientX - bounds.left) / Math.max(1, bounds.width)) * canvasW;
      const py = ((clientY - bounds.top) / Math.max(1, bounds.height)) * canvasH;
      const r = lastDocRectRef.current;
      const inside = px >= r.dx && px <= r.dx + r.dw && py >= r.dy && py <= r.dy + r.dh;
      const nx = clamp((px - r.dx) / Math.max(1, r.dw), 0, 1);
      const ny = clamp((py - r.dy) / Math.max(1, r.dh), 0, 1);
      return { nx, ny, inside };
    },
    [canvasW, canvasH]
  );

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editMode) return;
    const { nx, ny, inside } = clientToDocNorm(e.clientX, e.clientY);
    if (!inside) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { normX: nx, normY: ny };
    setDraftMark({ x: nx, y: ny, w: 0, h: 0 });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editMode || !dragStartRef.current) return;
    const { nx, ny } = clientToDocNorm(e.clientX, e.clientY);
    const start = dragStartRef.current;
    const x = Math.min(start.normX, nx);
    const y = Math.min(start.normY, ny);
    const w = Math.abs(nx - start.normX);
    const h = Math.abs(ny - start.normY);
    setDraftMark({ x, y, w, h });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editMode || !dragStartRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    const start = dragStartRef.current;
    const { nx, ny } = clientToDocNorm(e.clientX, e.clientY);
    dragStartRef.current = null;
    setDraftMark(null);

    const rawW = Math.abs(nx - start.normX);
    const rawH = Math.abs(ny - start.normY);

    // Small click -> select existing mark under cursor (if any)
    if (rawW < 0.012 && rawH < 0.008) {
      const hit = [...config.marks]
        .reverse()
        .find(
          (m) =>
            nx >= m.x - 0.01 &&
            nx <= m.x + m.w + 0.01 &&
            ny >= m.y - 0.015 &&
            ny <= m.y + m.h + 0.015
        );
      if (hit) {
        setSelectedMarkId(hit.id);
        setLeftTab('marks');
      }
      return;
    }

    // Horizontal single-line swipe helper: if user drew a wide flat line (like underlining text), give it clean line height
    const finalW = Math.max(0.03, rawW);
    const finalH = Math.max(0.026, rawH);
    const x = clamp(Math.min(start.normX, nx), 0, 1 - finalW);
    const y = clamp(
      rawH < 0.026 ? (start.normY + ny) * 0.5 - finalH * 0.5 : Math.min(start.normY, ny),
      0,
      1 - finalH
    );

    const newId = `dm-${Date.now()}`;
    setConfig((prev) => {
      const stepNum = prev.marks.length + 1;
      const markColor = prev.activeColor;
      const newMark: DocHighlightMark = {
        id: newId,
        x,
        y,
        w: finalW,
        h: finalH,
        style: prev.activeToolStyle,
        color: markColor,
        opacity: prev.activeToolStyle === 'highlight' ? 0.54 : 0.94,
        thickness: 1.0,
        label: isUr ? `پوائنٹ #${stepNum}` : `Point #${stepNum}`,
        customZoom: null,
        holdSec: 1.25,
      };
      const nextMarks = [...prev.marks, newMark];
      return {
        ...prev,
        marks: nextMarks,
        activeColor: prev.autoCycleColors
          ? getNextDistinctHighlightColor(nextMarks)
          : prev.activeColor,
      };
    });
    setSelectedMarkId(newId);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      setEditMode(false);
      if (currentTime >= timeline.totalDuration - 0.08) {
        setCurrentTime(0);
      }
      setIsPlaying(true);
    }
  };

  const jumpToMarkIndex = (idx: number) => {
    const seg = timeline.segments[idx];
    if (!seg) return;
    setEditMode(false);
    setIsPlaying(false);
    setSelectedMarkId(seg.markId);
    // Land right after highlight finishes sweeping so user inspects the crisp zoomed line
    setCurrentTime(Math.min(seg.holdEndTime - 0.1, seg.drawEndTime + 0.05));
  };

  const stepMark = (dir: -1 | 1) => {
    if (timeline.segments.length === 0) return;
    const activeIdx = timeline.segments.findIndex(
      (s) => currentTime >= s.glideStart && currentTime < s.holdEndTime
    );
    const nextIdx =
      activeIdx === -1
        ? dir > 0
          ? 0
          : timeline.segments.length - 1
        : clamp(activeIdx + dir, 0, timeline.segments.length - 1);
    jumpToMarkIndex(nextIdx);
  };

  const handleExportPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    renderDocHighlightFrame(ctx, canvasW, canvasH, config, currentTime, {
      image: uploadedImage,
      editMode: false,
      isRecording: true,
    });
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `newspaper-highlight-frame.png`);
    }, 'image/png');
  };

  const handleExportVideo = async () => {
    if (recordingPct !== null) return;
    setExportError(null);
    setRecordedBlob(null);
    setIsPlaying(false);
    setEditMode(false);
    setRecordingPct(1);

    try {
      const res = await recordDocHighlightVideo(config, uploadedImage, (pct) => {
        setRecordingPct(pct);
      });
      setRecordedBlob({
        blob: res.blob,
        filename: res.filename,
        durationSec: timeline.totalDuration,
      });
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Video export failed.');
    } finally {
      setRecordingPct(null);
    }
  };

  const handleSendToMaster = () => {
    if (!onSendToMaster) return;
    onSendToMaster({
      name: uploadedFileName
        ? `${isUr ? 'ہائی لائٹ زوم' : 'Highlight Zoom'} · ${uploadedFileName.slice(0, 18)}`
        : isUr
          ? 'نیوز پیپر ہائی لائٹ زوم'
          : 'Newspaper Highlight Zoom',
      toolId: 'doc-highlight',
      duration: timeline.totalDuration,
      defaultTransparentBg: config.backdrop === 'transparent',
      defaultScale: 1,
      defaultX: 0.5,
      defaultY: 0.5,
      payload: {
        kind: 'doc-highlight',
        config: {
          ...config,
          marks: config.marks.map((m) => ({ ...m })),
        },
        image: uploadedImage,
      },
    });
  };

  // Find which mark is active right now during playback
  const playingSegmentIndex = useMemo(() => {
    return timeline.segments.findIndex(
      (s) => currentTime >= s.glideStart && currentTime < s.holdEndTime
    );
  }, [timeline.segments, currentTime]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* ==================== TOP STUDIO HEADER BAR ==================== */}
      <div className="px-4 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Highlighter className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-tight">
              {isUr
                ? 'نیوز پیپر اور ڈاکومنٹ سیکوینس ہائی لائٹ زوم اسٹوڈیو'
                : 'Newspaper & Image Sequential Highlight Zoom Studio'}
            </h1>
            <p className="text-[11px] text-slate-500 leading-tight">
              {isUr
                ? 'کسی بھی اخبار یا امیج پر الگ رنگوں میں ہائی لائٹ / انڈر لائن لگائیں — کیمرہ اسی ترتیب سے سمود زوم کرے گا'
                : 'Draw multi-color highlights or underlines on any newspaper or image — camera smoothly zooms in your exact sequence'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Upload Any Newspaper / Image */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUploadImage(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isUr ? 'نیوز پیپر / امیج اپ لوڈ' : 'Upload Newspaper / Image'}</span>
          </button>

          {/* Aspect Ratio Switcher */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 shrink-0">
            {(['16:9', '9:16'] as DocAspect[]).map((asp) => (
              <button
                key={asp}
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, aspect: asp }))}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.aspect === asp
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {asp === '16:9' ? <Tv className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
                <span>{asp}</span>
              </button>
            ))}
          </div>

          {/* Language toggle */}
          <button
            type="button"
            onClick={() => onChangeLang(lang === 'en' ? 'ur' : 'en')}
            className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'en' ? 'اردو' : 'EN'}
          </button>

          {/* Send to Master Studio Timeline */}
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

          {/* Export PNG */}
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          {/* Export Smooth 60fps Video */}
          <button
            type="button"
            disabled={recordingPct !== null}
            onClick={handleExportVideo}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {recordingPct !== null ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="tabular-nums">{recordingPct}%</span>
              </>
            ) : (
              <>
                <Film className="w-3.5 h-3.5" />
                <span>{isUr ? 'ویڈیو ایکسپورٹ' : 'Export Video'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ==================== MAIN 2-COLUMN WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* LEFT CONTROL SIDEBAR */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-e border-slate-200 bg-slate-50/70 flex flex-col">
          {/* Sidebar Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 bg-white">
            {(
              [
                { id: 'marks', en: 'Highlights', ur: 'ہائی لائٹس', Icon: Highlighter },
                { id: 'camera', en: 'Zoom Flow', ur: 'زوم فلو', Icon: Camera },
                { id: 'style', en: 'Document', ur: 'صفحہ و رنگ', Icon: Palette },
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

          <div className="p-4 space-y-5 overflow-y-auto max-h-[720px]">
            {/* ---------------- TAB 1: HIGHLIGHTS & SEQUENCE ---------------- */}
            {leftTab === 'marks' && (
              <>
                {/* Draw Tool Style Picker */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {isUr ? 'مارکر اسٹائل (ڈرا کرنے کے لیے)' : 'Draw Marker Style'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditMode(true);
                        setIsPlaying(false);
                      }}
                      className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      {isUr ? 'ڈرا موڈ کھولیں' : 'Draw Mode'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {MARK_STYLES.map(({ id, en, ur, Icon }) => {
                      const active = config.activeToolStyle === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setConfig((prev) => ({ ...prev, activeToolStyle: id }));
                            setEditMode(true);
                            setIsPlaying(false);
                          }}
                          className={`px-2 py-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{isUr ? ur : en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Multi-Color Palette + Auto-Different Color Toggle */}
                <div className="space-y-2.5 p-3 rounded-xl bg-white border border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {isUr ? 'اگلے ہائی لائٹ کا رنگ' : 'Next Highlight Color'}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.autoCycleColors}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, autoCycleColors: e.target.checked }))
                        }
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>{isUr ? 'آٹو الگ رنگ' : 'Auto Different'}</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {DOC_HIGHLIGHT_COLORS.map((c) => {
                      const selected =
                        config.activeColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          type="button"
                          title={isUr ? c.nameUr : c.nameEn}
                          onClick={() => setConfig((prev) => ({ ...prev, activeColor: c.hex }))}
                          className={`w-7 h-7 rounded-lg border-2 transition-transform cursor-pointer ${
                            selected
                              ? 'border-slate-900 scale-110 shadow-xs'
                              : 'border-white ring-1 ring-slate-200 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                    <label
                      title={isUr ? 'کسٹم رنگ چنیں' : 'Pick custom color'}
                      className="w-7 h-7 rounded-lg border border-slate-300 bg-slate-100 flex items-center justify-center cursor-pointer overflow-hidden"
                    >
                      <input
                        type="color"
                        value={config.activeColor}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, activeColor: e.target.value }))
                        }
                        className="w-10 h-10 cursor-pointer border-0 p-0"
                      />
                    </label>
                  </div>
                </div>

                {/* Selected Mark Live Inspector */}
                {selectedMark && (
                  <div className="space-y-3 p-3 rounded-xl bg-white border border-blue-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0 border border-slate-900/15"
                          style={{ backgroundColor: selectedMark.color }}
                        />
                        <span>
                          {isUr ? 'منتخب ہائی لائٹ ایڈٹ کریں' : 'Edit Selected Highlight'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteMark(selectedMark.id)}
                        className="text-red-600 hover:text-red-700 p-1 rounded cursor-pointer"
                        title={isUr ? 'ڈیلیٹ' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Label input */}
                    <input
                      type="text"
                      value={selectedMark.label}
                      onChange={(e) => updateMark(selectedMark.id, { label: e.target.value })}
                      placeholder={isUr ? 'لائن کا نام لکھیں...' : 'Point label...'}
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    />

                    {/* Style quick switcher for selected mark */}
                    <div className="grid grid-cols-5 gap-1">
                      {MARK_STYLES.map(({ id, en, ur, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          title={isUr ? ur : en}
                          onClick={() =>
                            updateMark(selectedMark.id, {
                              style: id,
                              opacity: id === 'highlight' ? 0.54 : 0.94,
                            })
                          }
                          className={`py-1.5 rounded-md border flex items-center justify-center cursor-pointer ${
                            selectedMark.style === id
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>

                    {/* Color swatches for selected mark */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {DOC_HIGHLIGHT_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => updateMark(selectedMark.id, { color: c.hex })}
                          className={`w-6 h-6 rounded-md border-2 cursor-pointer ${
                            selectedMark.color.toLowerCase() === c.hex.toLowerCase()
                              ? 'border-slate-900 scale-105'
                              : 'border-white ring-1 ring-slate-200'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                      <input
                        type="color"
                        value={selectedMark.color}
                        onChange={(e) => updateMark(selectedMark.id, { color: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                      />
                    </div>

                    {/* Hold Duration + Zoom Override + Opacity */}
                    <div className="space-y-2 pt-1">
                      <div>
                        <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-1">
                          <span>{isUr ? 'رکنے کا وقت (Hold)' : 'Reading Hold Time'}</span>
                          <span className="tabular-nums font-semibold text-slate-900">
                            {selectedMark.holdSec.toFixed(1)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.4}
                          max={4.0}
                          step={0.1}
                          value={selectedMark.holdSec}
                          onChange={(e) =>
                            updateMark(selectedMark.id, { holdSec: Number(e.target.value) })
                          }
                          className="w-full accent-blue-600"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-1">
                          <span>{isUr ? 'رنگ کی گہرائی' : 'Color Opacity'}</span>
                          <span className="tabular-nums font-semibold text-slate-900">
                            {Math.round(selectedMark.opacity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.25}
                          max={0.95}
                          step={0.05}
                          value={selectedMark.opacity}
                          onChange={(e) =>
                            updateMark(selectedMark.id, { opacity: Number(e.target.value) })
                          }
                          className="w-full accent-blue-600"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-1">
                          <span>{isUr ? 'کسٹم زوم لیول' : 'Point Zoom Level'}</span>
                          <span className="tabular-nums font-semibold text-slate-900">
                            {selectedMark.customZoom === null
                              ? isUr
                                ? 'آٹو'
                                : 'Auto'
                              : `${selectedMark.customZoom.toFixed(1)}x`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={1.3}
                            max={5.0}
                            step={0.1}
                            value={selectedMark.customZoom ?? 2.4}
                            onChange={(e) =>
                              updateMark(selectedMark.id, { customZoom: Number(e.target.value) })
                            }
                            className="flex-1 accent-blue-600"
                          />
                          {selectedMark.customZoom !== null && (
                            <button
                              type="button"
                              onClick={() => updateMark(selectedMark.id, { customZoom: null })}
                              className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                            >
                              Auto
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Ordered Zoom Sequence List (#1 -> #2 -> #3) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {isUr
                        ? `زوم سیکوینس (${config.marks.length})`
                        : `Zoom Sequence (${config.marks.length})`}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={config.marks.length === 0}
                        onClick={undoLastMark}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 rounded-md cursor-pointer"
                      >
                        <Undo2 className="w-3 h-3" />
                        <span>{isUr ? 'انڈو' : 'Undo'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={config.marks.length === 0}
                        onClick={clearAllMarks}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-red-600 bg-white border border-slate-200 hover:bg-red-50 disabled:opacity-40 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{isUr ? 'سب صاف' : 'Clear'}</span>
                      </button>
                    </div>
                  </div>

                  {config.marks.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-white text-center space-y-1.5">
                      <p className="text-xs font-semibold text-slate-800">
                        {isUr ? 'ابھی کوئی ہائی لائٹ نہیں' : 'No highlights drawn yet'}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {isUr
                          ? 'دائیں جانب اخبار یا امیج کی پہلی لائن پر کلک کر کے کھینچیں، پھر دسویں لائن پر کھینچیں — کیمرہ اسی ترتیب سے زوم کرے گا۔'
                          : 'Click and drag across Line 1 on the image, then drag across Line 10 — the camera will zoom in that exact order.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {config.marks.map((m, idx) => {
                        const isSel = m.id === selectedMarkId;
                        const isPlayingNow = !editMode && playingSegmentIndex === idx;
                        return (
                          <div
                            key={m.id}
                            onClick={() => {
                              setSelectedMarkId(m.id);
                              if (!editMode) jumpToMarkIndex(idx);
                            }}
                            className={`p-2 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isPlayingNow
                                ? 'bg-blue-50 border-blue-500'
                                : isSel
                                  ? 'bg-white border-blue-500 shadow-2xs'
                                  : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-6 h-6 rounded-md text-[11px] font-extrabold text-slate-950 flex items-center justify-center shrink-0 tabular-nums border border-black/10"
                                style={{ backgroundColor: m.color }}
                              >
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {m.label || `Point #${idx + 1}`}
                                </div>
                                <div className="text-[10px] text-slate-500 tabular-nums">
                                  {m.style} · {m.holdSec.toFixed(1)}s
                                </div>
                              </div>
                            </div>

                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveMark(idx, -1)}
                                title={isUr ? 'اوپر لے جائیں' : 'Move earlier'}
                                className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === config.marks.length - 1}
                                onClick={() => moveMark(idx, 1)}
                                title={isUr ? 'نیچے لے جائیں' : 'Move later'}
                                className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateMark(m)}
                                title={isUr ? 'کاپی' : 'Duplicate'}
                                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteMark(m.id)}
                                title={isUr ? 'حذف کریں' : 'Delete'}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ---------------- TAB 2: CAMERA & SMOOTH ZOOM FLOW ---------------- */}
            {leftTab === 'camera' && (
              <div className="space-y-4">
                {/* Travel Mode: Direct Smooth Glide vs Pull-Out Dip */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {isUr ? 'زوم ٹریول اسٹائل (ایک لائن سے دوسری)' : 'Line-to-Line Zoom Motion'}
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        {
                          id: 'direct-glide' as DocTravelMode,
                          titleEn: 'Direct Smooth Glide',
                          titleUr: 'ڈائریکٹ سمود زوم گلائیڈ',
                          descEn: 'Glides directly from Line 1 to Line 10 in one silky smooth move.',
                          descUr: 'پہلی لائن سے سیدھا سمود زوم کرتے ہوئے دسویں لائن تک جائے گا۔',
                        },
                        {
                          id: 'pull-out-dip' as DocTravelMode,
                          titleEn: 'Pull-Out & Zoom In',
                          titleUr: 'تھوڑا زوم آؤٹ کر کے اگلی لائن پر زوم',
                          descEn: 'Breathes out slightly to show page context, then zooms sharply into next line.',
                          descUr: 'پہلے ہلکا سا صفحہ دکھا کر اگلی ہائی لائٹ پر فوکس زوم کرے گا۔',
                        },
                      ] as const
                    ).map((mode) => {
                      const active = config.travelMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, travelMode: mode.id }))}
                          className={`p-3 rounded-xl border text-start transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold">
                            {isUr ? mode.titleUr : mode.titleEn}
                          </div>
                          <div
                            className={`text-[11px] mt-0.5 leading-snug ${
                              active ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {isUr ? mode.descUr : mode.descEn}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Zoom Intensity & Timing Sliders */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3.5">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'زوم کی شدت' : 'Zoom Intensity'}</span>
                      <span className="tabular-nums text-blue-600">
                        {Math.round(config.zoomIntensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={1.6}
                      step={0.05}
                      value={config.zoomIntensity}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          zoomIntensity: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'سمود گلائیڈ اسپیڈ' : 'Camera Glide Speed'}</span>
                      <span className="tabular-nums text-blue-600">
                        {config.glideSec.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.35}
                      max={2.4}
                      step={0.05}
                      value={config.glideSec}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, glideSec: Number(e.target.value) }))
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'ہائی لائٹ کھنچنے کی رفتار' : 'Highlight Sweep Speed'}</span>
                      <span className="tabular-nums text-blue-600">
                        {config.drawSec.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1.6}
                      step={0.05}
                      value={config.drawSec}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, drawSec: Number(e.target.value) }))
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'باقی صفحہ مدھم (اسپاٹ لائٹ)' : 'Spotlight Focus Dim'}</span>
                      <span className="tabular-nums text-blue-600">
                        {Math.round(config.spotlightDim * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.62}
                      step={0.02}
                      value={config.spotlightDim}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          spotlightDim: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>{isUr ? 'شروع کا مکمل صفحہ شاٹ' : 'Opening Full Page Hold'}</span>
                      <span className="tabular-nums text-blue-600">
                        {config.introHoldSec.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={2.0}
                      step={0.1}
                      value={config.introHoldSec}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          introHoldSec: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>

                {/* Documentary Behavior Toggles */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                  <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-700 cursor-pointer">
                    <span>
                      {isUr
                        ? 'پچھلے ہائی لائٹس صفحے پر برقرار رکھیں'
                        : 'Keep previous highlights visible'}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.keepPreviousMarks}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, keepPreviousMarks: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-700 cursor-pointer">
                    <span>
                      {isUr
                        ? 'آخر میں مکمل صفحے پر زوم آؤٹ کریں'
                        : 'Zoom out to full page at end'}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.outroPullOut}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, outroPullOut: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-700 cursor-pointer">
                    <span>
                      {isUr
                        ? 'ہلکا سینیماٹک کیمرہ جھکاؤ (Tilt)'
                        : 'Subtle documentary camera tilt'}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.subtleTilt}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, subtleTilt: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* ---------------- TAB 3: DOCUMENT SOURCE & BACKDROP ---------------- */}
            {leftTab === 'style' && (
              <div className="space-y-4">
                {/* Upload or Switch Built-in Sample Newspaper */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {isUr ? 'نیوز پیپر / ڈاکومنٹ امیج' : 'Newspaper / Image Source'}
                  </span>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-lg border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/40 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    <span className="truncate">
                      {uploadedFileName
                        ? uploadedFileName
                        : isUr
                          ? 'اپنا اخبار یا کوئی بھی تصویر چنیں'
                          : 'Choose Your Newspaper or Image'}
                    </span>
                  </button>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {isUr ? 'یا بلٹ اِن سیمپل آزمائیں:' : 'Or try a built-in sample:'}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSwitchSample('vintage-gazette')}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          !uploadedImage && config.sampleId === 'vintage-gazette'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {isUr ? 'اخبار صفحہ' : 'Newspaper Page'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchSample('financial-report')}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          !uploadedImage && config.sampleId === 'financial-report'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {isUr ? 'رپورٹ دستاویز' : 'Executive Report'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Studio Desk Backdrop */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    {isUr ? 'بیک گراؤنڈ ڈیسک اسٹائل' : 'Studio Desk Backdrop'}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {BACKDROPS.map((b) => {
                      const active = config.backdrop === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, backdrop: b.id }))}
                          className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50/50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-xs border border-slate-300 shrink-0"
                            style={{
                              background:
                                b.id === 'transparent'
                                  ? 'repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%) 50% / 8px 8px'
                                  : b.swatch,
                            }}
                          />
                          <span className="truncate">{isUr ? b.ur : b.en}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="pt-2 flex items-center justify-between gap-3 text-xs font-medium text-slate-700 cursor-pointer">
                    <span>{isUr ? 'کاغذ کا سایہ اور سنیما وِنییٹ' : 'Paper shadow & vignette'}</span>
                    <input
                      type="checkbox"
                      checked={config.paperShadow}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, paperShadow: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ==================== RIGHT INTERACTIVE STAGE & TRANSPORT ==================== */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col bg-slate-950">
          {/* Stage Mode Switch Bar */}
          <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setEditMode(true);
                  setIsPlaying(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  editMode
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Highlighter className="w-3.5 h-3.5" />
                <span>{isUr ? '1. ہائی لائٹ ڈرا کریں (فل پیج)' : '1. Draw Highlights (Full Page)'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditMode(false);
                  setCurrentTime(0);
                  setIsPlaying(true);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  !editMode
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isUr ? '2. سمود زوم پلے کریں' : '2. Play Smooth Zoom'}</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-300">
              {editMode
                ? isUr
                  ? 'ماؤس دبا کر کسی بھی لائن یا پوائنٹ پر کھینچیں — ہر ہائی لائٹ ترتیب سے زوم ہوگا'
                  : 'Click and drag over any line or text point — camera zooms in the exact order drawn'
                : isUr
                  ? `کل دورانیہ: ${timeline.totalDuration.toFixed(1)}s · ${config.marks.length} پوائنٹس`
                  : `Total: ${timeline.totalDuration.toFixed(1)}s · ${config.marks.length} zoom stops`}
            </div>
          </div>

          {/* Canvas Viewport */}
          <div className="flex-1 p-4 sm:p-6 flex items-center justify-center overflow-hidden min-h-[440px]">
            <div
              className="relative w-full flex items-center justify-center"
              style={{
                maxWidth: config.aspect === '9:16' ? '360px' : '960px',
              }}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                className={`w-full h-auto rounded-xl border border-slate-800 shadow-2xl touch-none select-none ${
                  editMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
                style={{
                  aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9',
                  background:
                    config.backdrop === 'transparent'
                      ? 'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%) 50% / 18px 18px'
                      : '#090807',
                }}
              />
            </div>
          </div>

          {/* Export Status / Ready Banner */}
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

          {recordedBlob && (
            <div className="mx-4 mb-2 px-3.5 py-2.5 rounded-lg bg-emerald-950/80 border border-emerald-700 text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {isUr
                    ? `سمود زوم ویڈیو تیار ہے (${recordedBlob.durationSec.toFixed(1)}s · ${formatBytes(recordedBlob.blob.size)})`
                    : `Smooth zoom video exported (${recordedBlob.durationSec.toFixed(1)}s · ${formatBytes(recordedBlob.blob.size)})`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadBlob(recordedBlob.blob, recordedBlob.filename)}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-md cursor-pointer"
                >
                  {isUr ? 'دوبارہ ڈاؤن لوڈ' : 'Download Again'}
                </button>
                <button
                  type="button"
                  onClick={() => setRecordedBlob(null)}
                  className="text-emerald-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ==================== BOTTOM TRANSPORT & SEQUENCE BAR ==================== */}
          <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'پلے' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={() => stepMark(-1)}
                title={isUr ? 'پچھلا ہائی لائٹ' : 'Previous highlight'}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => stepMark(1)}
                title={isUr ? 'اگلا ہائی لائٹ' : 'Next highlight'}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditMode(false);
                  setCurrentTime(0);
                }}
                title={isUr ? 'شروع سے' : 'Restart'}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLoop((v) => !v)}
                title={isUr ? 'لوپ' : 'Loop'}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  loop
                    ? 'bg-blue-600/25 text-blue-400 border border-blue-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>

              {/* Scrubber */}
              <input
                type="range"
                min={0}
                max={timeline.totalDuration}
                step={0.02}
                value={currentTime}
                onChange={(e) => {
                  setEditMode(false);
                  setIsPlaying(false);
                  setCurrentTime(Number(e.target.value));
                }}
                className="flex-1 min-w-[140px] accent-blue-500"
              />

              <span className="text-xs font-mono tabular-nums text-slate-300 shrink-0">
                {formatTime(currentTime)} / {formatTime(timeline.totalDuration)}
              </span>
            </div>

            {/* Color-Coded Clickable Sequence Step Strip (#1 -> #2 -> #3) */}
            {config.marks.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0 me-1">
                  {isUr ? 'زوم ترتیب:' : 'Zoom Order:'}
                </span>
                {config.marks.map((m, idx) => {
                  const active = !editMode && playingSegmentIndex === idx;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => jumpToMarkIndex(idx)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-950 border-white'
                          : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="tabular-nums">#{idx + 1}</span>
                      <span className="max-w-[120px] truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
