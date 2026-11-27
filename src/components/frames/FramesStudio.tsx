import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  FlipHorizontal,
  FlipVertical,
  Hand,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  LayoutGrid,
  Loader2,
  Move,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  Type,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import { CopySet, Lang } from '../../lib/i18n';
import {
  exportFramesSnapshotPng,
  FrameLoadedMedia,
  FramesVideoExportResult,
  getFramesCanvasSize,
  recordFramesVideo,
  renderFramesScene,
  syncFrameVideosToTime,
} from '../../lib/framesEngine';
import { FRAME_SAMPLES } from '../../lib/framesSamples';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  createFrameTextLayer,
  createOverlayFrame,
  DEFAULT_FRAMES_CONFIG,
  FRAME_BG_SWATCHES,
  FRAME_GRADIENTS,
  FRAME_TEMPLATES,
  FrameAspect,
  FrameBgMode,
  FrameMediaFit,
  FramesProjectConfig,
  FrameStylePreset,
  FrameTemplateDef,
  FrameTextAnim,
  FrameTextLayer,
  FrameTransitionIn,
  FrameTransitionOut,
  FrameZoomMotion,
  OverlayFrameItem,
} from '../../types/frames';
import { TEXT3D_FONTS } from '../../types/text3d';
import { FramesTemplateModal } from './FramesTemplateModal';

function uid(prefix = 'fr'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

type LeftTab = 'size' | 'media' | 'motion';
type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se';
type CanvasInteractMode = 'frame' | 'media';

import { MasterClipDraft } from '../../types/masterStudio';

interface FramesStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const DURATION_OPTIONS = [4, 6, 8, 10, 12, 15, 20];
const VIDEO_SPEEDS = [0.5, 1, 1.5, 2];

export function FramesStudio({ lang, onChangeLang, copy, onSendToMaster }: FramesStudioProps) {
  const [config, setConfig] = useState<FramesProjectConfig>(DEFAULT_FRAMES_CONFIG);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(FRAME_TEMPLATES[1].id);
  const [frames, setFrames] = useState<OverlayFrameItem[]>(() => FRAME_TEMPLATES[1].build());
  const [texts, setTexts] = useState<FrameTextLayer[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(
    () => FRAME_TEMPLATES[1].build()[0]?.id ?? null
  );
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);

  const [leftTab, setLeftTab] = useState<LeftTab>('media');
  const [interactMode, setInteractMode] = useState<CanvasInteractMode>('frame');
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [isFileDragging, setIsFileDragging] = useState(false);

  // Playback state
  const [currentTime, setCurrentTime] = useState<number>(2.4);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);
  const [renderTick, setRenderTick] = useState<number>(0);

  // Export state
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<FramesVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  // Media cache (HTMLImageElement or HTMLVideoElement per frame.id)
  const mediaMapRef = useRef<Map<string, FrameLoadedMedia>>(new Map());
  const objectUrlsRef = useRef<Map<string, string>>(new Map());

  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const vidInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetFrameIdRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);

  // Canvas drag / resize / media pan / text drag ref
  const canvasDragRef = useRef<
    | { kind: 'move-frame'; id: string; offX: number; offY: number }
    | { kind: 'move-text'; id: string; offX: number; offY: number }
    | { kind: 'pan-media'; id: string; startNx: number; startNy: number; origPanX: number; origPanY: number }
    | {
        kind: 'resize';
        id: string;
        handle: ResizeHandle;
        origW: number;
        origH: number;
        startNx: number;
        startNy: number;
      }
    | null
  >(null);

  // Timeline scrub / clip drag (works for both frames and texts)
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [barDrag, setBarDrag] = useState<{
    kind: 'frame' | 'text';
    id: string;
    mode: 'move' | 'start' | 'end';
    originX: number;
    origStart: number;
    origEnd: number;
    trackW: number;
  } | null>(null);

  const selectedFrame = frames.find((f) => f.id === selectedId) ?? null;
  const selectedText = texts.find((t) => t.id === selectedTextId) ?? null;
  const { width: canvasW, height: canvasH } = getFramesCanvasSize(config.aspect);

  const selectFrame = (id: string | null) => {
    setSelectedId(id);
    if (id) setSelectedTextId(null);
  };

  const selectText = (id: string | null) => {
    setSelectedTextId(id);
    if (id) setSelectedId(null);
  };

  // Cleanup object URLs & video elements on unmount
  useEffect(() => {
    const timer = setTimeout(() => setRenderTick((t) => t + 1), 120);
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => setRenderTick((t) => t + 1));
    }
    return () => {
      clearTimeout(timer);
      mediaMapRef.current.forEach((m) => {
        if (m instanceof HTMLVideoElement) m.pause();
      });
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) {
      syncFrameVideosToTime(frames, mediaMapRef.current, currentTime, false);
      return;
    }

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
    return () => {
      cancelAnimationFrame(rafId);
      syncFrameVideosToTime(frames, mediaMapRef.current, currentTime, false);
    };
  }, [isPlaying, config.duration, loop]);

  // Live Full-HD Canvas render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    syncFrameVideosToTime(frames, mediaMapRef.current, currentTime, isPlaying);
    renderFramesScene(ctx, canvasW, canvasH, frames, config, currentTime, mediaMapRef.current, {
      selectedId,
      selectedTextId,
      isRecording: false,
      texts,
    });
  }, [
    frames,
    texts,
    config,
    currentTime,
    selectedId,
    selectedTextId,
    canvasW,
    canvasH,
    isPlaying,
    renderTick,
  ]);

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(config.duration, Number(sec.toFixed(2))));
    setIsPlaying(false);
    setCurrentTime(clamped);
  };

  const updateFrame = (id: string, patch: Partial<OverlayFrameItem>) => {
    setFrames((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const updateSelected = (patch: Partial<OverlayFrameItem>) => {
    if (!selectedId) return;
    updateFrame(selectedId, patch);
  };

  const updateText = (id: string, patch: Partial<FrameTextLayer>) => {
    setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const updateSelectedText = (patch: Partial<FrameTextLayer>) => {
    if (!selectedTextId) return;
    updateText(selectedTextId, patch);
  };

  const clearMediaForFrame = (frameId: string) => {
    const existing = mediaMapRef.current.get(frameId);
    if (existing instanceof HTMLVideoElement) existing.pause();
    mediaMapRef.current.delete(frameId);
    const prevUrl = objectUrlsRef.current.get(frameId);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      objectUrlsRef.current.delete(frameId);
    }
  };

  const handleApplyTemplate = (tmpl: FrameTemplateDef) => {
    setIsPlaying(false);
    mediaMapRef.current.forEach((m) => {
      if (m instanceof HTMLVideoElement) m.pause();
    });
    mediaMapRef.current.clear();
    objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    objectUrlsRef.current.clear();

    const nextFrames = tmpl.build();
    setActiveTemplateId(tmpl.id);
    setConfig((c) => ({ ...c, duration: tmpl.recommendedDuration }));
    setFrames(nextFrames);
    selectFrame(nextFrames[0]?.id ?? null);
    setCurrentTime(Math.min(tmpl.recommendedDuration * 0.4, 2.6));
  };

  const handleSelectBlank = () => {
    setIsPlaying(false);
    mediaMapRef.current.clear();
    const first = createOverlayFrame(uid('fr'), {
      label: lang === 'ur' ? 'فریم 1' : 'Frame 1',
      x: 0.5,
      y: 0.5,
      width: 0.5,
      height: 0.56,
      transitionIn: 'fade-reveal',
      animInDuration: 1.2,
      startTime: 0.25,
      endTime: 7.4,
    });
    setActiveTemplateId('blank');
    setConfig((c) => ({ ...c, duration: 8 }));
    setFrames([first]);
    selectFrame(first.id);
    setCurrentTime(2.2);
  };

  const handleAddFrame = () => {
    const idx = frames.length + 1;
    const dirs: FrameTransitionIn[] = [
      'slide-right',
      'slide-left',
      'slide-bottom',
      'slide-top',
      'fade-reveal',
    ];
    const sample = FRAME_SAMPLES[(idx - 1) % FRAME_SAMPLES.length];
    const startT = Math.min(config.duration - 1.5, Number(((idx - 1) * 0.6).toFixed(2)));
    const newFr = createOverlayFrame(uid('fr'), {
      label: lang === 'ur' ? `فریم ${idx}` : `Frame ${idx}`,
      x: Math.max(0.22, Math.min(0.78, 0.34 + ((idx - 1) % 3) * 0.16)),
      y: Math.max(0.24, Math.min(0.76, 0.42 + ((idx - 1) % 2) * 0.14)),
      width: 0.38,
      height: 0.48,
      transitionIn: dirs[(idx - 1) % dirs.length],
      animInDuration: 0.9,
      startTime: startT,
      endTime: Number(Math.max(startT + 1.2, config.duration - 0.3).toFixed(2)),
      sampleId: sample.id,
    });
    setFrames((prev) => [...prev, newFr]);
    selectFrame(newFr.id);
    setLeftTab('media');
    setCurrentTime(Math.min(config.duration, newFr.startTime + newFr.animInDuration + 0.1));
  };

  const handleAddTextLayer = () => {
    const idx = texts.length + 1;
    const newTxt = createFrameTextLayer(
      uid('txt'),
      config.duration,
      lang === 'ur' ? 'اپنا ٹیکسٹ لکھیں' : 'CUSTOM TITLE TEXT'
    );
    // If a frame is selected, place text nicely near the top/bottom of that frame
    if (selectedFrame) {
      newTxt.x = selectedFrame.x;
      newTxt.y = Math.max(0.1, Math.min(0.9, selectedFrame.y - selectedFrame.height * 0.34));
      newTxt.startTime = selectedFrame.startTime;
      newTxt.endTime = selectedFrame.endTime;
    } else {
      newTxt.y = Math.min(0.86, 0.16 + (idx - 1) * 0.14);
    }
    setTexts((prev) => [...prev, newTxt]);
    selectText(newTxt.id);
    setCurrentTime(Math.min(config.duration, newTxt.startTime + newTxt.animDuration + 0.1));
  };

  const handleDuplicateFrame = (fr: OverlayFrameItem) => {
    const copyFr: OverlayFrameItem = {
      ...fr,
      id: uid('fr'),
      label: `${fr.label} Copy`,
      x: Math.min(0.84, fr.x + 0.06),
      y: Math.min(0.84, fr.y + 0.06),
    };
    const existingMedia = mediaMapRef.current.get(fr.id);
    if (existingMedia && fr.mediaType === 'image') {
      mediaMapRef.current.set(copyFr.id, existingMedia);
    } else if (fr.mediaType === 'video' && fr.mediaUrl) {
      const vid = document.createElement('video');
      vid.src = fr.mediaUrl;
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'auto';
      mediaMapRef.current.set(copyFr.id, vid);
    }
    setFrames((prev) => [...prev, copyFr]);
    selectFrame(copyFr.id);
  };

  const handleDeleteFrame = (id: string) => {
    clearMediaForFrame(id);
    setFrames((prev) => prev.filter((f) => f.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleDeleteText = (id: string) => {
    setTexts((prev) => prev.filter((t) => t.id !== id));
    if (selectedTextId === id) setSelectedTextId(null);
  };

  /** Ensure a frame is selected before opening image/video picker */
  const triggerUploadForSelected = (kind: 'image' | 'video', explicitFrameId?: string) => {
    let targetId = explicitFrameId ?? selectedId ?? frames[0]?.id ?? null;
    if (!targetId) {
      const created = createOverlayFrame(uid('fr'), {
        label: lang === 'ur' ? 'فریم 1' : 'Frame 1',
      });
      setFrames([created]);
      selectFrame(created.id);
      targetId = created.id;
    } else {
      selectFrame(targetId);
    }
    uploadTargetFrameIdRef.current = targetId;
    if (kind === 'image') imgInputRef.current?.click();
    else vidInputRef.current?.click();
  };

  const loadImageFileIntoFrame = (targetId: string, file: File) => {
    clearMediaForFrame(targetId);
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.set(targetId, url);
    loadImageElement(url).then((img) => {
      mediaMapRef.current.set(targetId, img);
      updateFrame(targetId, {
        mediaType: 'image',
        mediaUrl: url,
        mediaName: file.name,
        panX: 0,
        panY: 0,
      });
      setLeftTab('media');
      setRenderTick((t) => t + 1);
    });
  };

  const loadVideoFileIntoFrame = (targetId: string, file: File) => {
    clearMediaForFrame(targetId);
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.set(targetId, url);

    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = 'auto';

    video.onloadeddata = () => {
      mediaMapRef.current.set(targetId, video);
      updateFrame(targetId, {
        mediaType: 'video',
        mediaUrl: url,
        mediaName: file.name,
        videoOffset: 0,
        panX: 0,
        panY: 0,
      });
      setLeftTab('media');
      setRenderTick((t) => t + 1);
    };

    video.onseeked = () => {
      setRenderTick((t) => t + 1);
    };
  };

  const handleUploadFrameImage = (file: File | undefined) => {
    if (!file) return;
    const targetId = uploadTargetFrameIdRef.current ?? selectedId ?? frames[0]?.id;
    if (!targetId) return;
    loadImageFileIntoFrame(targetId, file);
  };

  const handleUploadFrameVideo = (file: File | undefined) => {
    if (!file) return;
    const targetId = uploadTargetFrameIdRef.current ?? selectedId ?? frames[0]?.id;
    if (!targetId) return;
    loadVideoFileIntoFrame(targetId, file);
  };

  // Drag & drop image or video file directly onto a frame on canvas
  const handleStageDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsFileDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    // Determine which frame is under drop point (or fallback to selectedFrame)
    let targetId = selectedId ?? frames[0]?.id ?? null;
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
      for (let i = frames.length - 1; i >= 0; i--) {
        const f = frames[i];
        if (Math.abs(nx - f.x) <= f.width / 2 && Math.abs(ny - f.y) <= f.height / 2) {
          targetId = f.id;
          selectFrame(f.id);
          break;
        }
      }
    }
    if (!targetId) return;

    if (file.type.startsWith('video/')) {
      loadVideoFileIntoFrame(targetId, file);
    } else if (file.type.startsWith('image/')) {
      loadImageFileIntoFrame(targetId, file);
    }
  };

  // Interactive Canvas Drag (Text layers, Frame Resize, Frame Move, OR Media Pan Inside Frame)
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

    // 1. Check Custom Text layers first (since they render on top of frames)
    for (let i = texts.length - 1; i >= 0; i--) {
      const tl = texts[i];
      if (!tl.visible) continue;
      const hitW = Math.max(0.14, (tl.text.length * tl.fontSize * 0.45) / canvasW);
      const hitH = Math.max(0.06, (tl.fontSize * 1.4) / canvasH);
      if (Math.abs(pt.nx - tl.x) <= hitW / 2 && Math.abs(pt.ny - tl.y) <= hitH / 2) {
        selectText(tl.id);
        e.currentTarget.setPointerCapture(e.pointerId);
        canvasDragRef.current = {
          kind: 'move-text',
          id: tl.id,
          offX: pt.nx - tl.x,
          offY: pt.ny - tl.y,
        };
        return;
      }
    }

    // 2. Check 4 corner resize handles of selected frame (when in frame mode)
    if (selectedFrame && interactMode === 'frame') {
      const halfW = selectedFrame.width / 2;
      const halfH = selectedFrame.height / 2;
      const corners: [ResizeHandle, number, number][] = [
        ['nw', selectedFrame.x - halfW, selectedFrame.y - halfH],
        ['ne', selectedFrame.x + halfW, selectedFrame.y - halfH],
        ['sw', selectedFrame.x - halfW, selectedFrame.y + halfH],
        ['se', selectedFrame.x + halfW, selectedFrame.y + halfH],
      ];
      for (const [handle, cx, cy] of corners) {
        if (Math.hypot(pt.nx - cx, pt.ny - cy) < 0.032) {
          e.currentTarget.setPointerCapture(e.pointerId);
          canvasDragRef.current = {
            kind: 'resize',
            id: selectedFrame.id,
            handle,
            origW: selectedFrame.width,
            origH: selectedFrame.height,
            startNx: pt.nx,
            startNy: pt.ny,
          };
          return;
        }
      }
    }

    // 3. Hit-test frame bodies (top-most first)
    for (let i = frames.length - 1; i >= 0; i--) {
      const f = frames[i];
      if (!f.visible) continue;
      const inside =
        Math.abs(pt.nx - f.x) <= f.width / 2 && Math.abs(pt.ny - f.y) <= f.height / 2;
      if (inside) {
        selectFrame(f.id);
        e.currentTarget.setPointerCapture(e.pointerId);
        if (interactMode === 'media') {
          canvasDragRef.current = {
            kind: 'pan-media',
            id: f.id,
            startNx: pt.nx,
            startNy: pt.ny,
            origPanX: f.panX,
            origPanY: f.panY,
          };
        } else {
          canvasDragRef.current = {
            kind: 'move-frame',
            id: f.id,
            offX: pt.nx - f.x,
            offY: pt.ny - f.y,
          };
        }
        return;
      }
    }

    selectFrame(null);
    selectText(null);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = canvasDragRef.current;
    if (!drag) return;
    const pt = pointerToNorm(e);
    if (!pt) return;

    if (drag.kind === 'move-text') {
      const nx = Math.max(0.04, Math.min(0.96, pt.nx - drag.offX));
      const ny = Math.max(0.05, Math.min(0.95, pt.ny - drag.offY));
      updateText(drag.id, { x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3)) });
    } else if (drag.kind === 'move-frame') {
      const nx = Math.max(0.05, Math.min(0.95, pt.nx - drag.offX));
      const ny = Math.max(0.05, Math.min(0.95, pt.ny - drag.offY));
      updateFrame(drag.id, { x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3)) });
    } else if (drag.kind === 'pan-media') {
      const dx = (pt.nx - drag.startNx) * 2.4;
      const dy = (pt.ny - drag.startNy) * 2.4;
      const nextPanX = Math.max(-1, Math.min(1, drag.origPanX + dx));
      const nextPanY = Math.max(-1, Math.min(1, drag.origPanY + dy));
      updateFrame(drag.id, {
        panX: Number(nextPanX.toFixed(3)),
        panY: Number(nextPanY.toFixed(3)),
      });
    } else {
      const dx = pt.nx - drag.startNx;
      const dy = pt.ny - drag.startNy;
      const signX = drag.handle === 'ne' || drag.handle === 'se' ? 1 : -1;
      const signY = drag.handle === 'sw' || drag.handle === 'se' ? 1 : -1;
      const nextW = Math.max(0.12, Math.min(1.0, drag.origW + signX * dx * 2));
      const nextH = Math.max(0.12, Math.min(1.0, drag.origH + signY * dy * 2));
      updateFrame(drag.id, {
        width: Number(nextW.toFixed(3)),
        height: Number(nextH.toFixed(3)),
      });
    }
  };

  const handleCanvasPointerUp = () => {
    canvasDragRef.current = null;
  };

  // Mouse wheel zooms the media inside the selected frame when in Pan/Zoom Media mode
  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (interactMode !== 'media' || !selectedFrame) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    const nextZoom = Math.max(0.5, Math.min(3.0, Number((selectedFrame.zoomLevel + delta).toFixed(2))));
    updateSelected({ zoomLevel: nextZoom });
  };

  // Timeline scrub & drag
  const scrubFromClientX = (clientX: number) => {
    if (!rulerRef.current) return;
    const rect = rulerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    seekTo(ratio * config.duration);
  };

  const handleTimelineMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isScrubbing) {
      scrubFromClientX(e.clientX);
      return;
    }
    if (!barDrag) return;
    const deltaSec =
      ((e.clientX - barDrag.originX) / Math.max(1, barDrag.trackW)) * config.duration;

    const applyPatch = (patch: { startTime?: number; endTime?: number }) => {
      if (barDrag.kind === 'frame') updateFrame(barDrag.id, patch);
      else updateText(barDrag.id, patch);
    };

    if (barDrag.mode === 'move') {
      const span = barDrag.origEnd - barDrag.origStart;
      const nextS = Math.max(0, Math.min(config.duration - 0.4, barDrag.origStart + deltaSec));
      const nextE = Math.min(config.duration, nextS + span);
      applyPatch({
        startTime: Number(nextS.toFixed(2)),
        endTime: Number(Math.max(nextS + 0.4, nextE).toFixed(2)),
      });
    } else if (barDrag.mode === 'start') {
      const nextS = Math.max(0, Math.min(barDrag.origEnd - 0.4, barDrag.origStart + deltaSec));
      applyPatch({ startTime: Number(nextS.toFixed(2)) });
    } else {
      const nextE = Math.max(
        barDrag.origStart + 0.4,
        Math.min(config.duration, barDrag.origEnd + deltaSec)
      );
      applyPatch({ endTime: Number(nextE.toFixed(2)) });
    }
  };

  const handleDownloadPng = async () => {
    try {
      const res = await exportFramesSnapshotPng(
        frames,
        config,
        currentTime,
        mediaMapRef.current,
        texts
      );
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
      const res = await recordFramesVideo(
        frames,
        config,
        mediaMapRef.current,
        (pct, sec) => {
          setRecordingPct(pct);
          setCurrentTime(sec);
        },
        texts
      );
      setRecordingPct(null);
      setRecordedVideo(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setRecordingPct(null);
      setRecordError(err instanceof Error ? err.message : 'Failed to record frames video');
    }
  };

  const playheadPct =
    config.duration > 0 ? Math.min(100, Math.max(0, (currentTime / config.duration) * 100)) : 0;
  const ticks: number[] = [];
  const tickStep = config.duration <= 10 ? 1 : 2;
  for (let t = 0; t <= Math.ceil(config.duration); t += tickStep) ticks.push(t);

  const selectedLengthSec = selectedFrame
    ? Math.max(0.4, Number((selectedFrame.endTime - selectedFrame.startTime).toFixed(2)))
    : 0;

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[780px] lg:h-[880px]">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadFrameImage(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={vidInputRef}
        type="file"
        accept="video/*"
        onChange={(e) => {
          handleUploadFrameVideo(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
            <span>{copy.frTemplatesBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleAddFrame}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{copy.frAddFrame}</span>
          </button>

          {/* Direct Import Image / Video into Selected Frame */}
          <button
            type="button"
            onClick={() => triggerUploadForSelected('image')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5 text-emerald-600" />
            <span>{copy.t3dUploadImage}</span>
          </button>

          <button
            type="button"
            onClick={() => triggerUploadForSelected('video')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Video className="w-3.5 h-3.5 text-indigo-600" />
            <span>{copy.t3dUploadVideo}</span>
          </button>

          {/* Add Custom Animated Text Overlay */}
          <button
            type="button"
            onClick={handleAddTextLayer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Type className="w-3.5 h-3.5 text-amber-600" />
            <span>{copy.frAddText}</span>
          </button>

          {/* Quick Background Toggle (Transparent Default vs Color / Green) */}
          <div className="hidden xl:flex items-center gap-1 ps-2 border-s border-slate-200">
            {(
              [
                ['transparent', copy.frBgTransparentShort],
                ['solid', copy.frBgColorShort],
                ['chroma', 'Green'],
              ] as [FrameBgMode, string][]
            ).map(([mode, lbl]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setConfig((c) => ({ ...c, bgMode: mode }))}
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  config.bgMode === mode
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {lbl}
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
                  name: frames[0]?.label.trim() || 'Screen Frames',
                  toolId: 'screen-frames',
                  duration: config.duration,
                  defaultTransparentBg: true,
                  defaultScale: 1.0,
                  payload: {
                    kind: 'screen-frames',
                    frames: frames.map((f) => ({ ...f })),
                    texts: texts.map((t) => ({ ...t })),
                    config: { ...config },
                    mediaMap: new Map(mediaMapRef.current),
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
              {recordingPct !== null ? copy.brollRecording(recordingPct) : copy.frExportVideo}
            </span>
          </button>
        </div>
      </div>

      {/* Main Workspace: Left Inspector Rail + Right Full-Screen Stage & Timeline */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Sidebar Inspector */}
        <aside className="w-full lg:w-[328px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* Show Dedicated Text Inspector when a Text Layer is selected; else Frame 3-Tab Inspector */}
          {selectedText ? (
            <>
              <div className="px-4 py-3 border-b border-slate-200 bg-amber-50/60 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Type className="w-4 h-4 text-amber-600" />
                  <span>{copy.frTextInspectorTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteText(selectedText.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{copy.brollDeleteLayer}</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {/* Text Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-900">
                    {copy.flowTextContent}
                  </label>
                  <textarea
                    rows={2}
                    value={selectedText.text}
                    onChange={(e) => updateSelectedText({ text: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 resize-none"
                  />
                </div>

                {/* Font Family */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.t3dFontFamily}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TEXT3D_FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateSelectedText({ fontId: f.id })}
                        className={`px-2 py-1.5 rounded-lg border text-start cursor-pointer truncate ${
                          selectedText.fontId === f.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-slate-200 text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <div
                          className="text-xs truncate"
                          style={{ fontFamily: f.family, fontWeight: f.weight }}
                        >
                          {f.sample}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{f.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Size */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">{copy.flowFontSize}</span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      {selectedText.fontSize}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={150}
                    step={2}
                    value={selectedText.fontSize}
                    onChange={(e) => updateSelectedText({ fontSize: Number(e.target.value) })}
                    className="studio-slider"
                  />
                </div>

                {/* Text Color, Outline & Box */}
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="color"
                      value={selectedText.color}
                      onChange={(e) => updateSelectedText({ color: e.target.value })}
                      className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                    />
                    <span>{copy.flowTextColor}</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="color"
                      value={selectedText.strokeColor}
                      onChange={(e) => updateSelectedText({ strokeColor: e.target.value })}
                      className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                    />
                    <span>{copy.t3dOutlineColor}</span>
                  </label>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">{copy.brollOutlineWidth}</span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      {selectedText.strokeWidth}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={1}
                    value={selectedText.strokeWidth}
                    onChange={(e) => updateSelectedText({ strokeWidth: Number(e.target.value) })}
                    className="studio-slider"
                  />
                </div>

                {/* Background Box behind Text */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedText.bgEnabled}
                        onChange={(e) => updateSelectedText({ bgEnabled: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>{copy.flowTextBgBox}</span>
                    </label>
                    {selectedText.bgEnabled && (
                      <input
                        type="color"
                        value={selectedText.bgColor}
                        onChange={(e) => updateSelectedText({ bgColor: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                      />
                    )}
                  </div>
                  {selectedText.bgEnabled && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.frTextBgOpacity}</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {Math.round(selectedText.bgOpacity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        step={5}
                        value={Math.round(selectedText.bgOpacity * 100)}
                        onChange={(e) =>
                          updateSelectedText({ bgOpacity: Number(e.target.value) / 100 })
                        }
                        className="studio-slider"
                      />
                    </div>
                  )}
                </div>

                {/* Animation Style */}
                <div className="space-y-1.5 pt-1 border-t border-slate-100">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowTextAnimLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['slide-up', 'Slide Up'],
                        ['slide-left', 'Slide In'],
                        ['fade', 'Fade'],
                        ['pop', 'Pop'],
                        ['typewriter', 'Typing'],
                        ['none', 'Static'],
                      ] as [FrameTextAnim, string][]
                    ).map(([an, lbl]) => (
                      <button
                        key={an}
                        type="button"
                        onClick={() => updateSelectedText({ anim: an })}
                        className={`px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                          selectedText.anim === an
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Alignment & Rotation */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="block text-[11px] text-slate-600">Align</span>
                    <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-md">
                      {(['left', 'center', 'right'] as const).map((al) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() => updateSelectedText({ align: al })}
                          className={`py-1 text-[10px] font-medium rounded capitalize cursor-pointer ${
                            selectedText.align === al
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600'
                          }`}
                        >
                          {al[0].toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.frRotation}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {selectedText.rotation}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={1}
                      value={selectedText.rotation}
                      onChange={(e) => updateSelectedText({ rotation: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="p-2.5 border-b border-slate-200 shrink-0">
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
                  {(
                    [
                      ['media', copy.frTabMedia],
                      ['size', copy.frTabSize],
                      ['motion', copy.frTabMotion],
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
                {!selectedFrame && leftTab !== 'motion' ? (
                  <div className="text-xs text-slate-500 space-y-3">
                    <p>{copy.frNoSelection}</p>
                    <button
                      type="button"
                      onClick={handleAddFrame}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{copy.frAddFrame}</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* TAB 1: MEDIA INSIDE FRAME (IMAGE / VIDEO + AUTO-FILL + ZOOM IN/OUT + PAN + FLIP) */}
                    {leftTab === 'media' && selectedFrame && (
                      <section className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {copy.frMediaSource}
                            </span>
                            <span className="text-[11px] font-mono text-blue-700 font-semibold truncate">
                              {selectedFrame.label}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => triggerUploadForSelected('image', selectedFrame.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                            >
                              <ImagePlus className="w-3.5 h-3.5" />
                              <span>{copy.t3dUploadImage}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerUploadForSelected('video', selectedFrame.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5 text-indigo-600" />
                              <span>{copy.t3dUploadVideo}</span>
                            </button>
                          </div>

                          {selectedFrame.mediaName ? (
                            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] bg-blue-50/70 border border-blue-200 rounded-lg text-blue-900">
                              <span className="truncate font-medium">
                                {selectedFrame.mediaType === 'video' ? 'Video: ' : 'Image: '}
                                {selectedFrame.mediaName}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  clearMediaForFrame(selectedFrame.id);
                                  updateSelected({
                                    mediaType: 'sample',
                                    mediaUrl: undefined,
                                    mediaName: undefined,
                                  });
                                }}
                                className="text-blue-700 hover:text-red-600 shrink-0 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {FRAME_SAMPLES.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => updateSelected({ sampleId: s.id })}
                                  className={`px-2 py-1 text-[11px] rounded-md border cursor-pointer ${
                                    selectedFrame.sampleId === s.id
                                      ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {lang === 'ur' ? s.labelUr : s.labelEn}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <hr className="border-slate-200" />

                        {/* Auto-Fill / Fit Inside / Stretch */}
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-900">
                            {copy.frMediaFit}
                          </span>
                          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                            {(
                              [
                                ['cover', copy.frFitAutoFill],
                                ['contain', copy.frFitInside],
                                ['stretch', copy.frFitStretch],
                              ] as [FrameMediaFit, string][]
                            ).map(([fit, lbl]) => (
                              <button
                                key={fit}
                                type="button"
                                onClick={() => updateSelected({ mediaFit: fit })}
                                className={`px-2 py-1.5 text-[11px] font-medium rounded-md cursor-pointer truncate ${
                                  selectedFrame.mediaFit === fit
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Manual Zoom In / Zoom Out Controls */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-900">{copy.frZoomLevel}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {Math.round(selectedFrame.zoomLevel * 100)}%
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSelected({
                                  zoomLevel: Math.max(
                                    0.5,
                                    Number((selectedFrame.zoomLevel - 0.15).toFixed(2))
                                  ),
                                })
                              }
                              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                              <ZoomOut className="w-3.5 h-3.5" />
                              <span>{copy.frZoomOutBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelected({
                                  zoomLevel: 1.0,
                                  panX: 0,
                                  panY: 0,
                                  flipX: false,
                                  flipY: false,
                                })
                              }
                              className="px-2 py-1.5 text-xs font-mono font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                              100%
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelected({
                                  zoomLevel: Math.min(
                                    3.0,
                                    Number((selectedFrame.zoomLevel + 0.15).toFixed(2))
                                  ),
                                })
                              }
                              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              <span>{copy.frZoomInBtn}</span>
                            </button>
                          </div>

                          <input
                            type="range"
                            min={50}
                            max={300}
                            step={2}
                            value={Math.round(selectedFrame.zoomLevel * 100)}
                            onChange={(e) =>
                              updateSelected({ zoomLevel: Number(e.target.value) / 100 })
                            }
                            className="studio-slider"
                          />
                        </div>

                        {/* Pan / Focal Area Selection + Flip H/V */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-900">
                              {copy.frFocalPan}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateSelected({ panX: 0, panY: 0 })}
                              className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer"
                            >
                              Center
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-slate-600">Pan X</span>
                                <span className="font-mono tabular-nums" dir="ltr">
                                  {Math.round(selectedFrame.panX * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-100}
                                max={100}
                                step={2}
                                value={Math.round(selectedFrame.panX * 100)}
                                onChange={(e) =>
                                  updateSelected({ panX: Number(e.target.value) / 100 })
                                }
                                className="studio-slider"
                              />
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-slate-600">Pan Y</span>
                                <span className="font-mono tabular-nums" dir="ltr">
                                  {Math.round(selectedFrame.panY * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-100}
                                max={100}
                                step={2}
                                value={Math.round(selectedFrame.panY * 100)}
                                onChange={(e) =>
                                  updateSelected({ panY: Number(e.target.value) / 100 })
                                }
                                className="studio-slider"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => updateSelected({ flipX: !selectedFrame.flipX })}
                              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                                selectedFrame.flipX
                                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <FlipHorizontal className="w-3.5 h-3.5" />
                              <span>{copy.frFlipH}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSelected({ flipY: !selectedFrame.flipY })}
                              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                                selectedFrame.flipY
                                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <FlipVertical className="w-3.5 h-3.5" />
                              <span>{copy.frFlipV}</span>
                            </button>
                          </div>
                        </div>

                        {/* Animated Zoom Motion Inside Frame */}
                        <div className="space-y-2 pt-1 border-t border-slate-100">
                          <span className="block text-xs font-semibold text-slate-900">
                            {copy.frZoomMotion}
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(
                              [
                                ['static', copy.frMotionStatic],
                                ['zoom-in', copy.frMotionZoomIn],
                                ['zoom-out', copy.frMotionZoomOut],
                                ['custom', copy.frMotionCustom],
                              ] as [FrameZoomMotion, string][]
                            ).map(([zm, lbl]) => (
                              <button
                                key={zm}
                                type="button"
                                onClick={() => updateSelected({ zoomMotion: zm })}
                                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                                  selectedFrame.zoomMotion === zm
                                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>

                          {selectedFrame.zoomMotion === 'custom' && (
                            <div className="grid grid-cols-2 gap-3 pt-1">
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px]">
                                  <span className="text-slate-600">Start</span>
                                  <span className="font-mono tabular-nums" dir="ltr">
                                    {Math.round(selectedFrame.zoomStart * 100)}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={60}
                                  max={260}
                                  step={5}
                                  value={Math.round(selectedFrame.zoomStart * 100)}
                                  onChange={(e) =>
                                    updateSelected({ zoomStart: Number(e.target.value) / 100 })
                                  }
                                  className="studio-slider"
                                />
                              </div>
                              <div className="space-y-1">
                                <div className="flex justify-between text-[11px]">
                                  <span className="text-slate-600">End</span>
                                  <span className="font-mono tabular-nums" dir="ltr">
                                    {Math.round(selectedFrame.zoomEnd * 100)}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={60}
                                  max={260}
                                  step={5}
                                  value={Math.round(selectedFrame.zoomEnd * 100)}
                                  onChange={(e) =>
                                    updateSelected({ zoomEnd: Number(e.target.value) / 100 })
                                  }
                                  className="studio-slider"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Video-specific controls */}
                        {selectedFrame.mediaType === 'video' && (
                          <div className="space-y-3 pt-2 border-t border-slate-200">
                            <span className="block text-xs font-semibold text-slate-900">
                              {copy.frVideoControls}
                            </span>
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-slate-600">{copy.frVideoOffset}</span>
                                <span className="font-mono tabular-nums" dir="ltr">
                                  {selectedFrame.videoOffset.toFixed(1)}s
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={30}
                                step={0.2}
                                value={selectedFrame.videoOffset}
                                onChange={(e) =>
                                  updateSelected({ videoOffset: Number(e.target.value) })
                                }
                                className="studio-slider"
                              />
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-slate-600">{copy.frVideoSpeed}</span>
                              <div className="inline-flex gap-1" dir="ltr">
                                {VIDEO_SPEEDS.map((sp) => (
                                  <button
                                    key={sp}
                                    type="button"
                                    onClick={() => updateSelected({ videoSpeed: sp })}
                                    className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                                      selectedFrame.videoSpeed === sp
                                        ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                                        : 'border-slate-200 text-slate-600'
                                    }`}
                                  >
                                    {sp}x
                                  </button>
                                ))}
                              </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedFrame.videoLoop}
                                onChange={(e) => updateSelected({ videoLoop: e.target.checked })}
                                className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                              />
                              <span>{copy.frVideoLoop}</span>
                            </label>
                          </div>
                        )}
                      </section>
                    )}

                    {/* TAB 2: FRAME WIDTH, HEIGHT, LENGTH & STYLE */}
                    {leftTab === 'size' && selectedFrame && (
                      <section className="space-y-4">
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-900">
                            {copy.frQuickSizes}
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                ['PiP', 0.34, 0.38, 0.77, 0.72],
                                ['Half Side', 0.44, 0.76, 0.74, 0.5],
                                ['Wide 75%', 0.75, 0.68, 0.5, 0.5],
                                ['Vertical', 0.28, 0.78, 0.5, 0.5],
                                ['Square', 0.46, 0.82, 0.5, 0.5],
                                ['Full 94%', 0.94, 0.9, 0.5, 0.5],
                              ] as [string, number, number, number, number][]
                            ).map(([lbl, w, h, x, y]) => (
                              <button
                                key={lbl}
                                type="button"
                                onClick={() => updateSelected({ width: w, height: h, x, y })}
                                className="px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:border-blue-500 hover:text-blue-700 cursor-pointer truncate"
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-700">{copy.frWidth}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {Math.round(selectedFrame.width * canvasW)}px (
                              {Math.round(selectedFrame.width * 100)}%)
                            </span>
                          </div>
                          <input
                            type="range"
                            min={12}
                            max={100}
                            step={1}
                            value={Math.round(selectedFrame.width * 100)}
                            onChange={(e) =>
                              updateSelected({ width: Number(e.target.value) / 100 })
                            }
                            className="studio-slider"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-700">{copy.frHeight}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {Math.round(selectedFrame.height * canvasH)}px (
                              {Math.round(selectedFrame.height * 100)}%)
                            </span>
                          </div>
                          <input
                            type="range"
                            min={12}
                            max={100}
                            step={1}
                            value={Math.round(selectedFrame.height * 100)}
                            onChange={(e) =>
                              updateSelected({ height: Number(e.target.value) / 100 })
                            }
                            className="studio-slider"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-700">{copy.frLength}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {selectedLengthSec.toFixed(1)}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={Math.max(
                              0.6,
                              Number((config.duration - selectedFrame.startTime).toFixed(1))
                            )}
                            step={0.1}
                            value={selectedLengthSec}
                            onChange={(e) => {
                              const nextLen = Number(e.target.value);
                              updateSelected({
                                endTime: Math.min(
                                  config.duration,
                                  Number((selectedFrame.startTime + nextLen).toFixed(2))
                                ),
                              });
                            }}
                            className="studio-slider"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">Pos X</span>
                              <span className="font-mono tabular-nums" dir="ltr">
                                {Math.round(selectedFrame.x * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={5}
                              max={95}
                              step={1}
                              value={Math.round(selectedFrame.x * 100)}
                              onChange={(e) => updateSelected({ x: Number(e.target.value) / 100 })}
                              className="studio-slider"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">Pos Y</span>
                              <span className="font-mono tabular-nums" dir="ltr">
                                {Math.round(selectedFrame.y * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={5}
                              max={95}
                              step={1}
                              value={Math.round(selectedFrame.y * 100)}
                              onChange={(e) => updateSelected({ y: Number(e.target.value) / 100 })}
                              className="studio-slider"
                            />
                          </div>
                        </div>

                        <hr className="border-slate-200" />

                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-900">
                            {copy.frFrameStyle}
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                ['clean', 'Clean'],
                                ['cinema', 'Cinema'],
                                ['neon', 'Neon Glow'],
                                ['device', 'Phone'],
                                ['minimal', 'Borderless'],
                              ] as [FrameStylePreset, string][]
                            ).map(([st, lbl]) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => updateSelected({ stylePreset: st })}
                                className={`px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                                  selectedFrame.stylePreset === st
                                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">{copy.frRadius}</span>
                              <span className="font-mono tabular-nums" dir="ltr">
                                {selectedFrame.cornerRadius}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={120}
                              step={2}
                              value={selectedFrame.cornerRadius}
                              onChange={(e) =>
                                updateSelected({ cornerRadius: Number(e.target.value) })
                              }
                              className="studio-slider"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">{copy.frBorder}</span>
                              <span className="font-mono tabular-nums" dir="ltr">
                                {selectedFrame.borderWidth}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={24}
                              step={1}
                              value={selectedFrame.borderWidth}
                              onChange={(e) =>
                                updateSelected({ borderWidth: Number(e.target.value) })
                              }
                              className="studio-slider"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="color"
                              value={selectedFrame.borderColor}
                              onChange={(e) => updateSelected({ borderColor: e.target.value })}
                              className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                            />
                            <span>{copy.frBorderColor}</span>
                          </label>

                          <div className="flex-1 space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">{copy.frShadow}</span>
                              <span className="font-mono tabular-nums" dir="ltr">
                                {Math.round(selectedFrame.shadowIntensity * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={Math.round(selectedFrame.shadowIntensity * 100)}
                              onChange={(e) =>
                                updateSelected({ shadowIntensity: Number(e.target.value) / 100 })
                              }
                              className="studio-slider"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">{copy.frRotation}</span>
                              <span className="font-mono tabular-nums" dir="ltr">
                                {selectedFrame.rotation}°
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-30}
                              max={30}
                              step={1}
                              value={selectedFrame.rotation}
                              onChange={(e) =>
                                updateSelected({ rotation: Number(e.target.value) })
                              }
                              className="studio-slider"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">{copy.brollOpacity}</span>
                              <span className="font-mono tabular-nums" dir="ltr">
                                {Math.round(selectedFrame.opacity * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={20}
                              max={100}
                              step={2}
                              value={Math.round(selectedFrame.opacity * 100)}
                              onChange={(e) =>
                                updateSelected({ opacity: Number(e.target.value) / 100 })
                              }
                              className="studio-slider"
                            />
                          </div>
                        </div>

                        {/* Optional built-in caption bar inside frame */}
                        <div className="space-y-1.5 pt-1">
                          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedFrame.showCaption}
                              onChange={(e) => updateSelected({ showCaption: e.target.checked })}
                              className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                            />
                            <span>{copy.frCaptionToggle}</span>
                          </label>
                          {selectedFrame.showCaption && (
                            <input
                              type="text"
                              value={selectedFrame.caption}
                              onChange={(e) => updateSelected({ caption: e.target.value })}
                              placeholder="Frame Title..."
                              className="w-full px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                            />
                          )}
                        </div>
                      </section>
                    )}

                    {/* TAB 3: TRANSITIONS & TRANSPARENT/COLOR BACKGROUND */}
                    {leftTab === 'motion' && (
                      <section className="space-y-5">
                        {selectedFrame && (
                          <>
                            <div className="space-y-2">
                              <span className="block text-xs font-semibold text-slate-900">
                                {copy.frTransitionIn}
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                {(
                                  [
                                    ['slide-left', copy.frTransLeft],
                                    ['slide-right', copy.frTransRight],
                                    ['slide-top', copy.frTransTop],
                                    ['slide-bottom', copy.frTransBottom],
                                    ['fade-reveal', copy.frTransSlowFade],
                                    ['wipe-reveal', copy.frTransSlowWipe],
                                    ['zoom-in', copy.frTransZoom],
                                    ['none', 'None'],
                                  ] as [FrameTransitionIn, string][]
                                ).map(([tr, lbl]) => (
                                  <button
                                    key={tr}
                                    type="button"
                                    onClick={() => {
                                      updateSelected({ transitionIn: tr });
                                      seekTo(selectedFrame.startTime);
                                      setIsPlaying(true);
                                    }}
                                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer ${
                                      selectedFrame.transitionIn === tr
                                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    {lbl}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="font-medium text-slate-700">
                                  {copy.frAnimInDur}
                                </span>
                                <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                                  {selectedFrame.animInDuration.toFixed(2)}s
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0.2}
                                max={3.0}
                                step={0.05}
                                value={selectedFrame.animInDuration}
                                onChange={(e) =>
                                  updateSelected({ animInDuration: Number(e.target.value) })
                                }
                                className="studio-slider"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <span className="block text-xs font-semibold text-slate-900">
                                {copy.frTransitionOut}
                              </span>
                              <div className="grid grid-cols-3 gap-1">
                                {(
                                  [
                                    ['reverse', 'Reverse'],
                                    ['fade-out', 'Fade'],
                                    ['slide-left', 'Left'],
                                    ['slide-right', 'Right'],
                                    ['slide-bottom', 'Bottom'],
                                    ['none', 'Stay'],
                                  ] as [FrameTransitionOut, string][]
                                ).map(([tr, lbl]) => (
                                  <button
                                    key={tr}
                                    type="button"
                                    onClick={() => updateSelected({ transitionOut: tr })}
                                    className={`px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                                      selectedFrame.transitionOut === tr
                                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    {lbl}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <hr className="border-slate-200" />
                          </>
                        )}

                        {/* Canvas Aspect & Background Mode */}
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {copy.flowBgModeTitle}
                            </span>
                            <div className="inline-flex items-center gap-0.5" dir="ltr">
                              {(['16:9', '9:16', '1:1'] as FrameAspect[]).map((asp) => (
                                <button
                                  key={asp}
                                  type="button"
                                  onClick={() => setConfig((c) => ({ ...c, aspect: asp }))}
                                  className={`px-1.5 py-0.5 text-[10px] font-mono rounded cursor-pointer ${
                                    config.aspect === asp
                                      ? 'bg-slate-900 text-white font-semibold'
                                      : 'text-slate-500 hover:bg-slate-100'
                                  }`}
                                >
                                  {asp}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {(
                              [
                                ['transparent', copy.flowBgTransparent],
                                ['solid', copy.flowBgSolid],
                                ['chroma', copy.flowBgChroma],
                                ['gradient', copy.flowBgGradient],
                              ] as [FrameBgMode, string][]
                            ).map(([mode, lbl]) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => setConfig((c) => ({ ...c, bgMode: mode }))}
                                className={`w-full px-3 py-2 text-xs font-medium rounded-lg border text-start cursor-pointer transition-colors ${
                                  config.bgMode === mode
                                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>

                          {config.bgMode === 'transparent' && (
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              {copy.flowBgTransparentNote}
                            </p>
                          )}

                          {config.bgMode === 'solid' && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {FRAME_BG_SWATCHES.map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  onClick={() => setConfig((c) => ({ ...c, bgColor: hex }))}
                                  className={`w-6 h-6 rounded-full border cursor-pointer ${
                                    config.bgColor === hex
                                      ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                                      : 'border-slate-300'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                              <input
                                type="color"
                                value={config.bgColor}
                                onChange={(e) =>
                                  setConfig((c) => ({ ...c, bgColor: e.target.value }))
                                }
                                className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                              />
                            </div>
                          )}

                          {config.bgMode === 'gradient' && (
                            <div className="grid grid-cols-2 gap-1.5 pt-1">
                              {FRAME_GRADIENTS.map((g) => (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() =>
                                    setConfig((c) => ({ ...c, bgGradientId: g.id }))
                                  }
                                  className={`flex items-center gap-2 px-2 py-1.5 text-[11px] rounded-lg border cursor-pointer ${
                                    config.bgGradientId === g.id
                                      ? 'border-blue-600 bg-blue-50 font-semibold text-blue-900'
                                      : 'border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <span
                                    className="w-4 h-4 rounded-full shrink-0"
                                    style={{
                                      background: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                                    }}
                                  />
                                  <span className="truncate">{g.label}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          {/* Language Toggle */}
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

        {/* Right Side: Frame Switcher Bar + Interactive Stage + Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[540px] bg-slate-100/80">
          {/* Quick Frame Switcher & Direct Canvas Mode Strip */}
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0">
                {copy.frSelectFrameBarHint}
              </span>
              {frames.map((fr, idx) => {
                const active = fr.id === selectedId;
                return (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => {
                      selectFrame(fr.id);
                      setLeftTab('media');
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{fr.label || `Frame ${idx + 1}`}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {fr.mediaType === 'video' ? 'VID' : fr.mediaType === 'image' ? 'IMG' : '·'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Canvas Drag Mode Toggle: Move/Resize Frame vs Pan/Zoom Media Inside */}
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setInteractMode('frame')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  interactMode === 'frame'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Move className="w-3 h-3" />
                <span>{copy.frModeMoveFrame}</span>
              </button>
              <button
                type="button"
                onClick={() => setInteractMode('media')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  interactMode === 'media'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Hand className="w-3 h-3" />
                <span>{copy.frModeAdjustMedia}</span>
              </button>
            </div>
          </div>

          {/* Interactive Full-HD Stage (Supports Drag & Drop of Image/Video files directly!) */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsFileDragging(true);
            }}
            onDragLeave={() => setIsFileDragging(false)}
            onDrop={handleStageDrop}
            className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              onWheel={handleCanvasWheel}
              className={`max-w-full max-h-full rounded-xl shadow-sm border touch-none ${
                interactMode === 'media'
                  ? 'cursor-move border-blue-500 ring-2 ring-blue-500/20'
                  : 'cursor-grab active:cursor-grabbing border-slate-300/80'
              } ${config.bgMode === 'transparent' ? 'checker-light' : 'bg-slate-900'}`}
            />

            {isFileDragging && (
              <div className="absolute inset-4 rounded-xl bg-blue-600/15 border-2 border-dashed border-blue-600 flex items-center justify-center pointer-events-none">
                <div className="px-4 py-2 rounded-lg bg-white shadow-md text-xs font-semibold text-blue-700">
                  {copy.frDropMediaHint}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Multi-Track Timeline (Frames + Text Layers) */}
          <section
            className="h-[220px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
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
                    if (!isPlaying && currentTime >= config.duration - 0.06) seekTo(0);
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

                <span
                  className="px-2 text-xs font-mono tabular-nums text-slate-800 font-medium"
                  dir="ltr"
                >
                  {currentTime.toFixed(1)}s / {config.duration.toFixed(1)}s
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="hidden sm:inline whitespace-nowrap">
                  {copy.brollSceneDuration}:
                </span>
                <div
                  className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-md"
                  dir="ltr"
                >
                  {DURATION_OPTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setConfig((c) => ({ ...c, duration: sec }));
                        setCurrentTime((t) => Math.min(sec, t));
                        setFrames((prev) =>
                          prev.map((f) => ({
                            ...f,
                            startTime: Math.min(sec - 0.5, f.startTime),
                            endTime: Math.min(sec, Math.max(f.startTime + 0.5, f.endTime)),
                          }))
                        );
                        setTexts((prev) =>
                          prev.map((tl) => ({
                            ...tl,
                            startTime: Math.min(sec - 0.4, tl.startTime),
                            endTime: Math.min(sec, Math.max(tl.startTime + 0.4, tl.endTime)),
                          }))
                        );
                      }}
                      className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded cursor-pointer ${
                        config.duration === sec
                          ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Ruler & Layer Tracks */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden" dir="ltr">
              <div className="flex border-b border-slate-200 bg-slate-50 shrink-0">
                <div className="w-[206px] shrink-0 px-3 py-1.5 border-r border-slate-200 text-[11px] font-medium text-slate-500 flex items-center justify-between">
                  <span>Frames &amp; Text</span>
                  <span className="font-mono tabular-nums">{frames.length + texts.length}</span>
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
                      style={{
                        left: `${Math.min(100, (sec / Math.max(0.1, config.duration)) * 100)}%`,
                      }}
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
                    style={{ left: `calc(206px + (100% - 206px) * ${playheadPct / 100})` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-blue-600/80 pointer-events-none z-20"
                  />

                  {/* Custom Text Tracks */}
                  {texts.map((tl) => {
                    const isSel = tl.id === selectedTextId;
                    const leftPct = (tl.startTime / Math.max(0.1, config.duration)) * 100;
                    const widthPct = Math.max(
                      3,
                      ((tl.endTime - tl.startTime) / Math.max(0.1, config.duration)) * 100
                    );
                    return (
                      <div
                        key={tl.id}
                        className={`flex h-9 border-b border-slate-100 ${
                          isSel ? 'bg-amber-50/60' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <div
                          onClick={() => selectText(tl.id)}
                          className="w-[206px] shrink-0 px-2.5 border-r border-slate-200 flex items-center justify-between gap-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Type className="w-3 h-3 text-amber-600 shrink-0" />
                            <span
                              className={`text-xs truncate ${
                                isSel ? 'font-semibold text-slate-900' : 'text-slate-700'
                              }`}
                            >
                              {tl.text.trim() || 'Text'}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateText(tl.id, { visible: !tl.visible });
                              }}
                              className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              {tl.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteText(tl.id);
                              }}
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 relative py-1.5">
                          <div
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              selectText(tl.id);
                              const parent = e.currentTarget.parentElement;
                              if (!parent) return;
                              setBarDrag({
                                kind: 'text',
                                id: tl.id,
                                mode: 'move',
                                originX: e.clientX,
                                origStart: tl.startTime,
                                origEnd: tl.endTime,
                                trackW: parent.getBoundingClientRect().width,
                              });
                            }}
                            className={`absolute top-1.5 bottom-1.5 rounded-md border cursor-grab active:cursor-grabbing overflow-hidden flex items-center ${
                              isSel
                                ? 'border-amber-600 bg-amber-100'
                                : 'border-amber-400/80 bg-amber-50'
                            } ${!tl.visible ? 'opacity-40' : ''}`}
                          >
                            <span className="px-2 text-[10px] font-mono tabular-nums text-amber-950 font-medium pointer-events-none truncate">
                              T · {tl.startTime.toFixed(1)}s–{tl.endTime.toFixed(1)}s
                            </span>
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                selectText(tl.id);
                                const parent = e.currentTarget.parentElement?.parentElement;
                                if (!parent) return;
                                setBarDrag({
                                  kind: 'text',
                                  id: tl.id,
                                  mode: 'start',
                                  originX: e.clientX,
                                  origStart: tl.startTime,
                                  origEnd: tl.endTime,
                                  trackW: parent.getBoundingClientRect().width,
                                });
                              }}
                              className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-amber-600/30"
                            />
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                selectText(tl.id);
                                const parent = e.currentTarget.parentElement?.parentElement;
                                if (!parent) return;
                                setBarDrag({
                                  kind: 'text',
                                  id: tl.id,
                                  mode: 'end',
                                  originX: e.clientX,
                                  origStart: tl.startTime,
                                  origEnd: tl.endTime,
                                  trackW: parent.getBoundingClientRect().width,
                                });
                              }}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-amber-600/30"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Screen Frame Tracks */}
                  {frames.map((frame) => {
                    const isSel = frame.id === selectedId;
                    const leftPct = (frame.startTime / Math.max(0.1, config.duration)) * 100;
                    const widthPct = Math.max(
                      3,
                      ((frame.endTime - frame.startTime) / Math.max(0.1, config.duration)) * 100
                    );
                    const span = Math.max(0.1, frame.endTime - frame.startTime);
                    const inPct = Math.min(45, (frame.animInDuration / span) * 100);
                    const outPct = Math.min(45, (frame.animOutDuration / span) * 100);

                    return (
                      <div
                        key={frame.id}
                        className={`flex h-9 border-b border-slate-100 ${
                          isSel ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <div
                          onClick={() => selectFrame(frame.id)}
                          className="w-[206px] shrink-0 px-2.5 border-r border-slate-200 flex items-center justify-between gap-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0 border border-slate-400"
                              style={{ backgroundColor: frame.borderColor }}
                            />
                            <span
                              className={`text-xs truncate ${
                                isSel ? 'font-semibold text-slate-900' : 'text-slate-700'
                              }`}
                            >
                              {frame.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerUploadForSelected('image', frame.id);
                              }}
                              className="p-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer"
                              title="Set Image"
                            >
                              <ImagePlus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerUploadForSelected('video', frame.id);
                              }}
                              className="p-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
                              title="Set Video"
                            >
                              <Video className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateFrame(frame.id, { visible: !frame.visible });
                              }}
                              className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                              title="Toggle visibility"
                            >
                              {frame.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDuplicateFrame(frame);
                              }}
                              className="p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                              title="Duplicate frame"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteFrame(frame.id);
                              }}
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="Delete frame"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 relative py-1.5">
                          <div
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              selectFrame(frame.id);
                              const parent = e.currentTarget.parentElement;
                              if (!parent) return;
                              setBarDrag({
                                kind: 'frame',
                                id: frame.id,
                                mode: 'move',
                                originX: e.clientX,
                                origStart: frame.startTime,
                                origEnd: frame.endTime,
                                trackW: parent.getBoundingClientRect().width,
                              });
                            }}
                            className={`absolute top-1.5 bottom-1.5 rounded-md border cursor-grab active:cursor-grabbing overflow-hidden flex items-center ${
                              isSel
                                ? 'border-blue-600 bg-blue-100/80'
                                : 'border-slate-400/80 bg-slate-200/70'
                            } ${!frame.visible ? 'opacity-40' : ''}`}
                          >
                            <div
                              style={{ width: `${inPct}%` }}
                              className="h-full bg-blue-500/45 pointer-events-none"
                            />
                            <div className="flex-1" />
                            {frame.transitionOut !== 'none' && (
                              <div
                                style={{ width: `${outPct}%` }}
                                className="h-full bg-indigo-500/35 pointer-events-none"
                              />
                            )}
                            <span className="absolute left-2 text-[10px] font-mono tabular-nums text-slate-900 font-medium pointer-events-none">
                              {frame.startTime.toFixed(1)}s · {(frame.endTime - frame.startTime).toFixed(1)}s
                            </span>

                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                selectFrame(frame.id);
                                const parent = e.currentTarget.parentElement?.parentElement;
                                if (!parent) return;
                                setBarDrag({
                                  kind: 'frame',
                                  id: frame.id,
                                  mode: 'start',
                                  originX: e.clientX,
                                  origStart: frame.startTime,
                                  origEnd: frame.endTime,
                                  trackW: parent.getBoundingClientRect().width,
                                });
                              }}
                              className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-600/30"
                            />
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                selectFrame(frame.id);
                                const parent = e.currentTarget.parentElement?.parentElement;
                                if (!parent) return;
                                setBarDrag({
                                  kind: 'frame',
                                  id: frame.id,
                                  mode: 'end',
                                  originX: e.clientX,
                                  origStart: frame.startTime,
                                  origEnd: frame.endTime,
                                  trackW: parent.getBoundingClientRect().width,
                                });
                              }}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-600/30"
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

      {/* Templates Modal */}
      {showTemplatesModal && (
        <FramesTemplateModal
          lang={lang}
          copy={copy}
          activeTemplateId={activeTemplateId}
          onSelectTemplate={handleApplyTemplate}
          onSelectBlank={handleSelectBlank}
          onClose={() => setShowTemplatesModal(false)}
        />
      )}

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
                <div
                  className="flex justify-between text-xs text-slate-600 font-mono tabular-nums"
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
                  {copy.brollVideoReadyDesc(
                    Number(config.duration.toFixed(1)),
                    formatBytes(recordedVideo.blob.size)
                  )}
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
