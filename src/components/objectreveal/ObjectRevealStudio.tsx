import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Clapperboard,
  Crosshair,
  Download,
  Film,
  Image as ImageIcon,
  Laptop,
  Layers,
  MailOpen,
  Maximize2,
  Monitor,
  Newspaper,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Tv,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  computeOpenProgress,
  getObjectRevealCanvasSize,
  ObjectRevealExportResult,
  ObjectRevealHitBox,
  ObjectRevealMediaElement,
  recordObjectRevealVideo,
  renderObjectRevealFrame,
  syncObjectRevealVideo,
} from '../../lib/objectRevealEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import { MasterClipDraft } from '../../types/masterStudio';
import {
  DEFAULT_OBJECT_REVEAL_CONFIG,
  getObjectRevealMeta,
  isNewspaperObject,
  OBJECT_FINISH_PALETTES,
  OBJECT_REVEAL_CATALOG,
  ObjectMediaFit,
  ObjectPaperBgMode,
  ObjectRevealBgMode,
  ObjectRevealCamera,
  ObjectRevealCategory,
  ObjectRevealConfig,
  ObjectRevealEasing,
  ObjectRevealFinish,
  ObjectRevealId,
} from '../../types/objectReveal';

type LeftTab = 'objects' | 'media' | 'motion';

interface ObjectRevealStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const OBJECT_ICON_MAP: Record<ObjectRevealId, React.ComponentType<{ className?: string }>> = {
  laptop: Laptop,
  desktop: Monitor,
  book: BookOpen,
  phone: Smartphone,
  tablet: Tablet,
  foldable: Smartphone,
  tv: Tv,
  envelope: MailOpen,
  newspaper: Newspaper,
  'newspaper-tabloid': Newspaper,
  'newspaper-vintage': Newspaper,
  'newspaper-spread': Newspaper,
  'newspaper-financial': Newspaper,
  'newspaper-modern': Newspaper,
  clapper: Clapperboard,
  billboard: Monitor,
  polaroid: Camera,
};

const ACCENT_SWATCHES = [
  '#3B82F6',
  '#DC2626',
  '#6366F1',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#F8FAFC',
];

const SCENE_BG_SWATCHES = [
  '#0F172A',
  '#FFFFFF',
  '#1E3A8A',
  '#7F1D1D',
  '#065F46',
  '#F5E9D3',
  '#00FF00',
  '#18181B',
];

const PAPER_BG_SWATCHES = [
  '#F6F1E6',
  '#FFFFFF',
  '#E9D9B8',
  '#F5D6C3',
  '#DBEAFE',
  '#FEE2E2',
  '#DCFCE7',
  '#1E293B',
];

function loadImageFile(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = url;
  });
}

function loadVideoFile(file: File): Promise<{ video: HTMLVideoElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onloadedmetadata = () => resolve({ video, url });
    video.onerror = () => reject(new Error('Failed to load video'));
    video.load();
  });
}

export function ObjectRevealStudio({
  lang,
  copy,
  onSendToMaster,
}: ObjectRevealStudioProps) {
  const [config, setConfig] = useState<ObjectRevealConfig>(DEFAULT_OBJECT_REVEAL_CONFIG);
  const [leftTab, setLeftTab] = useState<LeftTab>('objects');
  const [category, setCategory] = useState<ObjectRevealCategory>('all');

  // Primary screen/page media
  const [primaryMedia, setPrimaryMedia] = useState<ObjectRevealMediaElement>(null);
  const [primaryMediaName, setPrimaryMediaName] = useState<string>('');
  const [primaryMediaKind, setPrimaryMediaKind] = useState<'demo' | 'image' | 'video'>('demo');

  // Secondary left-page media (for Hardcover Book & Double-Page Newspaper Spread)
  const [secondaryMedia, setSecondaryMedia] = useState<ObjectRevealMediaElement>(null);
  const [secondaryMediaName, setSecondaryMediaName] = useState<string>('');

  // Custom background photo
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);

  // Playback state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loop, setLoop] = useState<boolean>(true);

  // Interactive canvas drag / resize state
  const [isHoveringCanvas, setIsHoveringCanvas] = useState<boolean>(false);
  const [dragMode, setDragMode] = useState<'none' | 'move' | 'resize'>('none');
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startOffsetX: number;
    startOffsetY: number;
    startScale: number;
    startDist: number;
  } | null>(null);
  const hitBoxRef = useRef<ObjectRevealHitBox | null>(null);

  // Export state
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [exportResult, setExportResult] = useState<ObjectRevealExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const primaryUploadRef = useRef<HTMLInputElement | null>(null);
  const secondaryUploadRef = useRef<HTMLInputElement | null>(null);
  const bgUploadRef = useRef<HTMLInputElement | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);

  const activeMeta = useMemo(() => getObjectRevealMeta(config.objectId), [config.objectId]);
  const canvasSize = useMemo(() => getObjectRevealCanvasSize(config.aspect), [config.aspect]);
  const isNewspaper = useMemo(() => isNewspaperObject(config.objectId), [config.objectId]);

  const filteredObjects = useMemo(() => {
    if (category === 'all') return OBJECT_REVEAL_CATALOG;
    return OBJECT_REVEAL_CATALOG.filter((o) => o.category === category);
  }, [category]);

  const updateConfig = useCallback((patch: Partial<ObjectRevealConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectObject = (id: ObjectRevealId) => {
    const meta = getObjectRevealMeta(id);
    setConfig((prev) => ({
      ...prev,
      objectId: id,
      finish: meta.defaultFinish,
      titleText: meta.defaultTitle,
      subtitleText: meta.defaultSubtitle,
    }));
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleToggleFullScreen = () => {
    setConfig((prev) => ({
      ...prev,
      fullScreenFill: !prev.fullScreenFill,
      offsetX: !prev.fullScreenFill ? 0 : prev.offsetX,
      offsetY: !prev.fullScreenFill ? 0 : prev.offsetY,
    }));
  };

  const handleResetCenter = () => {
    updateConfig({
      fullScreenFill: false,
      objectScale: 0.96,
      offsetX: 0,
      offsetY: 0,
    });
  };

  const handleUploadPrimaryMedia = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    try {
      if (file.type.startsWith('video/')) {
        const { video } = await loadVideoFile(file);
        setPrimaryMedia(video);
        setPrimaryMediaKind('video');
        setPrimaryMediaName(file.name);
      } else if (file.type.startsWith('image/')) {
        const { img } = await loadImageFile(file);
        setPrimaryMedia(img);
        setPrimaryMediaKind('image');
        setPrimaryMediaName(file.name);
      }
      timeRef.current = 0;
      setCurrentTime(0);
      setIsPlaying(true);
    } catch {
      setExportError('Could not load that media file.');
    }
  };

  const handleUploadSecondaryMedia = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    try {
      if (file.type.startsWith('video/')) {
        const { video } = await loadVideoFile(file);
        setSecondaryMedia(video);
        setSecondaryMediaName(file.name);
      } else if (file.type.startsWith('image/')) {
        const { img } = await loadImageFile(file);
        setSecondaryMedia(img);
        setSecondaryMediaName(file.name);
      }
    } catch {
      setExportError('Could not load secondary page media.');
    }
  };

  const handleUploadBgImage = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;
    try {
      const { img } = await loadImageFile(file);
      setBgImage(img);
      updateConfig({ bgMode: 'image' });
    } catch {
      setExportError('Could not load background photo.');
    }
  };

  const clearPrimaryMedia = () => {
    if (primaryMedia instanceof HTMLVideoElement) {
      primaryMedia.pause();
    }
    setPrimaryMedia(null);
    setPrimaryMediaKind('demo');
    setPrimaryMediaName('');
  };

  const clearSecondaryMedia = () => {
    if (secondaryMedia instanceof HTMLVideoElement) {
      secondaryMedia.pause();
    }
    setSecondaryMedia(null);
    setSecondaryMediaName('');
  };

  // Convert pointer coordinates to canvas internal pixel coordinates
  const getCanvasPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const hb = hitBoxRef.current;
    if (!pt || !hb) return;

    e.currentTarget.setPointerCapture(e.pointerId);

    // Compute current effective scale (in case fullScreenFill was active)
    const baseUnit = Math.min(canvasSize.width, canvasSize.height) * 0.88;
    const autoFillScale = Math.max(
      canvasSize.width / Math.max(1, baseUnit * activeMeta.baseRatioW),
      canvasSize.height / Math.max(1, baseUnit * activeMeta.baseRatioH)
    );
    const effectiveScale = config.fullScreenFill ? autoFillScale : config.objectScale;

    const distToHandle = Math.hypot(pt.x - hb.handleX, pt.y - hb.handleY);
    if (distToHandle <= hb.handleR * 1.45) {
      setDragMode('resize');
      dragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        startOffsetX: config.offsetX,
        startOffsetY: config.offsetY,
        startScale: effectiveScale,
        startDist: Math.max(20, Math.hypot(pt.x - hb.cx, pt.y - hb.cy)),
      };
      return;
    }

    // Drag anywhere on the canvas to reposition the object/newspaper freely
    setDragMode('move');
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startOffsetX: config.offsetX,
      startOffsetY: config.offsetY,
      startScale: effectiveScale,
      startDist: 1,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragMode === 'none' || !dragStartRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    if (dragMode === 'move') {
      const dx = (e.clientX - dragStartRef.current.clientX) / rect.width;
      const dy = (e.clientY - dragStartRef.current.clientY) / rect.height;
      updateConfig({
        offsetX: Math.max(-0.55, Math.min(0.55, dragStartRef.current.startOffsetX + dx)),
        offsetY: Math.max(-0.55, Math.min(0.55, dragStartRef.current.startOffsetY + dy)),
      });
    } else if (dragMode === 'resize') {
      const pt = getCanvasPoint(e.clientX, e.clientY);
      const hb = hitBoxRef.current;
      if (!pt || !hb) return;
      const curDist = Math.max(20, Math.hypot(pt.x - hb.cx, pt.y - hb.cy));
      const ratio = curDist / dragStartRef.current.startDist;
      const nextScale = Math.max(0.25, Math.min(2.2, dragStartRef.current.startScale * ratio));
      updateConfig({
        fullScreenFill: false,
        objectScale: Number(nextScale.toFixed(2)),
      });
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragMode !== 'none') {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    setDragMode('none');
    dragStartRef.current = null;
  };

  // Sync HTMLVideoElement(s) & 60fps requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;
    const tick = (now: number) => {
      if (isPlaying && recordingPct === null) {
        if (lastFrameRef.current !== null) {
          const dt = Math.min(0.08, (now - lastFrameRef.current) / 1000);
          let next = timeRef.current + dt;
          if (next >= config.duration) {
            if (loop) {
              next = 0;
            } else {
              next = config.duration;
              setIsPlaying(false);
            }
          }
          timeRef.current = next;
          setCurrentTime(next);
        }
        lastFrameRef.current = now;
      } else {
        lastFrameRef.current = null;
      }

      if (primaryMedia instanceof HTMLVideoElement) {
        syncObjectRevealVideo(primaryMedia, config, timeRef.current, isPlaying && recordingPct === null);
      }
      if (secondaryMedia instanceof HTMLVideoElement) {
        syncObjectRevealVideo(
          secondaryMedia,
          config,
          timeRef.current,
          isPlaying && recordingPct === null
        );
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderObjectRevealFrame(ctx, canvas.width, canvas.height, config, timeRef.current, {
            primaryMedia,
            secondaryMedia,
            bgImage,
            hitBoxOut: hitBoxRef,
            showManipulator: isHoveringCanvas || dragMode !== 'none' || !isPlaying,
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    loop,
    config,
    primaryMedia,
    secondaryMedia,
    bgImage,
    recordingPct,
    isHoveringCanvas,
    dragMode,
  ]);

  useEffect(() => {
    return () => {
      if (primaryMedia instanceof HTMLVideoElement) primaryMedia.pause();
      if (secondaryMedia instanceof HTMLVideoElement) secondaryMedia.pause();
    };
  }, [primaryMedia, secondaryMedia]);

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(config.duration, sec));
    timeRef.current = clamped;
    setCurrentTime(clamped);
  };

  const handleReplay = () => {
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleExportPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderObjectRevealFrame(ctx, canvas.width, canvas.height, config, timeRef.current, {
      isRecording: true,
      primaryMedia,
      secondaryMedia,
      bgImage,
    });
    canvas.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `object-reveal-${config.objectId}.png`);
    }, 'image/png');
  };

  const handleExportVideo = async () => {
    if (recordingPct !== null) return;
    setIsPlaying(false);
    setExportError(null);
    setRecordingPct(0);
    try {
      const res = await recordObjectRevealVideo(
        config,
        { primaryMedia, secondaryMedia, bgImage },
        (pct) => setRecordingPct(pct)
      );
      setExportResult(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setRecordingPct(null);
    }
  };

  const phaseInfo = computeOpenProgress(config, currentTime);
  const phaseLabel =
    phaseInfo.phase === 'closed'
      ? copy.orPhaseClosed
      : phaseInfo.phase === 'opening'
        ? copy.orPhaseOpening
        : phaseInfo.phase === 'closing'
          ? copy.orPhaseClosing
          : copy.orPhasePlaying;

  const closedPct = Math.min(100, (config.startDelay / Math.max(0.5, config.duration)) * 100);
  const openPct = Math.min(
    100 - closedPct,
    (config.openDuration / Math.max(0.5, config.duration)) * 100
  );
  const closePct = config.closeAtEnd
    ? Math.min(
        100 - closedPct - openPct,
        (config.closeDuration / Math.max(0.5, config.duration)) * 100
      )
    : 0;
  const playPct = Math.max(0, 100 - closedPct - openPct - closePct);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
      {/* Hidden File Inputs */}
      <input
        ref={primaryUploadRef}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadPrimaryMedia(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={secondaryUploadRef}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadSecondaryMedia(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={bgUploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadBgImage(e.target.files);
          e.target.value = '';
        }}
      />

      {/* ==================== TOP STUDIO ACTION BAR ==================== */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Aspect Ratio Switcher */}
          <div className="inline-flex items-center p-1 bg-slate-200/75 rounded-lg">
            {(['16:9', '9:16'] as const).map((asp) => (
              <button
                key={asp}
                type="button"
                onClick={() => updateConfig({ aspect: asp })}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  config.aspect === asp
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {asp === '16:9' ? 'YouTube 16:9' : 'Shorts 9:16'}
              </button>
            ))}
          </div>

          {/* Primary Screen Video/Image Upload CTA */}
          <button
            type="button"
            onClick={() => primaryUploadRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{copy.orUploadScreenMedia}</span>
          </button>

          {/* 1-Click Auto-Fill Full Screen Button */}
          <button
            type="button"
            onClick={handleToggleFullScreen}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              config.fullScreenFill
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{copy.orFullScreenBtn}</span>
          </button>

          {/* Transparent BG Quick Toggle */}
          <button
            type="button"
            onClick={() =>
              updateConfig({
                bgMode: config.bgMode === 'transparent' ? 'dark' : 'transparent',
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              config.bgMode === 'transparent'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>{copy.frBgTransparentShort}</span>
          </button>
        </div>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: lang === 'ur' ? activeMeta.nameUr : activeMeta.nameEn,
                  toolId: 'object-reveal',
                  duration: config.duration,
                  defaultTransparentBg: true,
                  defaultScale: config.fullScreenFill ? 1.0 : 0.9,
                  payload: {
                    kind: 'object-reveal',
                    config: { ...config },
                    primaryMedia,
                    secondaryMedia,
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
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Video className="w-3.5 h-3.5" />
            <span>
              {recordingPct !== null ? copy.brollRecording(recordingPct) : copy.frExportVideo}
            </span>
          </button>
        </div>
      </div>

      {/* ==================== MAIN 2-COLUMN WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* LEFT CONTROL PANEL */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-e border-slate-200 bg-white flex flex-col">
          {/* 3 Clean Studio Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70 p-1.5 gap-1">
            {(
              [
                ['objects', copy.orTabObjects, Laptop],
                ['media', copy.orTabMedia, Film],
                ['motion', copy.orTabMotion, Sliders],
              ] as [LeftTab, string, React.ComponentType<{ className?: string }>][]
            ).map(([tab, label, Icon]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLeftTab(tab)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  leftTab === tab
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Inspector Body */}
          <div className="p-4 space-y-5 overflow-y-auto max-h-[640px] flex-1">
            {/* ==================== TAB 1: OBJECTS & 6 NEWSPAPERS PICKER ==================== */}
            {leftTab === 'objects' && (
              <div className="space-y-4">
                {/* Category Filter Pills (Segmented Buttons) */}
                <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      ['all', copy.orCatAll],
                      ['newspapers', copy.orCatNewspapers],
                      ['tech', copy.orCatTech],
                      ['print', copy.orCatPrint],
                      ['cinema', copy.orCatCinema],
                    ] as [ObjectRevealCategory, string][]
                  ).map(([cat, label]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`flex-1 min-w-[78px] py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors truncate cursor-pointer ${
                        category === cat
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* 17 Opening Objects Grid */}
                <div className="grid grid-cols-2 gap-2">
                  {filteredObjects.map((item) => {
                    const Icon = OBJECT_ICON_MAP[item.id];
                    const selected = config.objectId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectObject(item.id)}
                        className={`text-start p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              selected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {item.isNewspaper ? 'NEWS' : item.category.toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 leading-snug">
                            {lang === 'ur' ? item.nameUr : item.nameEn}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-tight mt-0.5 line-clamp-2">
                            {lang === 'ur' ? item.actionUr : item.actionEn}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Newspaper Paper Color / Transparent Sheet Controls (when any Newspaper is selected) */}
                {isNewspaper && (
                  <>
                    <hr className="border-slate-200" />
                    <div className="space-y-2.5">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.orPaperBgTitle}
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['preset', copy.orPaperPreset],
                            ['color', copy.orPaperCustomColor],
                            ['transparent', copy.orPaperTransparent],
                          ] as [ObjectPaperBgMode, string][]
                        ).map(([pm, label]) => (
                          <button
                            key={pm}
                            type="button"
                            onClick={() => updateConfig({ paperBgMode: pm })}
                            className={`py-1.5 px-1.5 text-[10px] font-semibold rounded-lg border truncate cursor-pointer ${
                              config.paperBgMode === pm
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {config.paperBgMode === 'color' && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          {PAPER_BG_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() =>
                                updateConfig({ paperBgMode: 'color', paperBgColor: hex })
                              }
                              className={`w-6 h-6 rounded-md border cursor-pointer ${
                                config.paperBgColor.toLowerCase() === hex.toLowerCase()
                                  ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                                  : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: hex }}
                              aria-label={hex}
                            />
                          ))}
                          <input
                            type="color"
                            value={config.paperBgColor}
                            onChange={(e) =>
                              updateConfig({ paperBgMode: 'color', paperBgColor: e.target.value })
                            }
                            className="w-7 h-7 rounded-md border border-slate-300 cursor-pointer"
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Device / Object Finish Palette (for non-newspaper objects) */}
                {!isNewspaper && (
                  <>
                    <hr className="border-slate-200" />
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.orFinishLabel}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(Object.keys(OBJECT_FINISH_PALETTES) as ObjectRevealFinish[]).map((fin) => {
                          const pal = OBJECT_FINISH_PALETTES[fin];
                          const active = config.finish === fin;
                          return (
                            <button
                              key={fin}
                              type="button"
                              onClick={() => updateConfig({ finish: fin })}
                              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-start cursor-pointer transition-colors ${
                                active
                                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                                style={{
                                  background: `linear-gradient(135deg, ${pal.bodyLight}, ${pal.bodyDark})`,
                                }}
                              />
                              <span className="text-[11px] font-semibold truncate">
                                {lang === 'ur' ? pal.labelUr : pal.labelEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* Accent & Banner Color */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orAccentLabel}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateConfig({ accentColor: hex })}
                        className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                          config.accentColor.toLowerCase() === hex.toLowerCase()
                            ? 'scale-110 ring-2 ring-blue-600 ring-offset-1 border-white'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={hex}
                      />
                    ))}
                    <input
                      type="color"
                      value={config.accentColor}
                      onChange={(e) => updateConfig({ accentColor: e.target.value })}
                      className="w-7 h-7 rounded-md border border-slate-300 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 2: SCREEN / PAGE MEDIA & FRAMING ==================== */}
            {leftTab === 'media' && (
              <div className="space-y-4">
                {/* Primary Media Slot */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orPrimaryMediaTitle}
                  </span>

                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                    {primaryMediaKind === 'demo' ? (
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {copy.orUsingBuiltInDemo}
                      </p>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {primaryMediaKind === 'video' ? (
                            <Film className="w-4 h-4 text-blue-600 shrink-0" />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {primaryMediaName}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={clearPrimaryMedia}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title={copy.orResetToDemo}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => primaryUploadRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{copy.orUploadScreenMedia}</span>
                      </button>
                      {primaryMediaKind !== 'demo' && (
                        <button
                          type="button"
                          onClick={clearPrimaryMedia}
                          className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          {copy.orResetToDemo}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Secondary Left Page Media (Hardcover Book & Double-Page Newspaper Spread) */}
                {activeMeta.supportsSecondaryMedia && (
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-slate-900">
                      {copy.orSecondaryMediaTitle}
                    </span>
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                      {secondaryMediaName && (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 truncate">
                            {secondaryMediaName}
                          </span>
                          <button
                            type="button"
                            onClick={clearSecondaryMedia}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => secondaryUploadRef.current?.click()}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{copy.orUploadLeftPageMedia}</span>
                      </button>
                    </div>
                  </div>
                )}

                <hr className="border-slate-200" />

                {/* Media Fit, Zoom & Pan */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orMediaFitLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['cover', copy.frFitAutoFill],
                        ['contain', copy.frFitInside],
                      ] as [ObjectMediaFit, string][]
                    ).map(([fit, label]) => (
                      <button
                        key={fit}
                        type="button"
                        onClick={() => updateConfig({ mediaFit: fit })}
                        className={`py-2 px-2.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                          config.mediaFit === fit
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.orMediaZoomLabel}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {Math.round(config.mediaZoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={2.2}
                      step={0.05}
                      value={config.mediaZoom}
                      onChange={(e) => updateConfig({ mediaZoom: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600">{copy.orMediaPanX}</span>
                        <span className="font-mono tabular-nums text-slate-800" dir="ltr">
                          {Math.round(config.mediaPanX * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.5}
                        max={0.5}
                        step={0.02}
                        value={config.mediaPanX}
                        onChange={(e) => updateConfig({ mediaPanX: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600">{copy.orMediaPanY}</span>
                        <span className="font-mono tabular-nums text-slate-800" dir="ltr">
                          {Math.round(config.mediaPanY * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.5}
                        max={0.5}
                        step={0.02}
                        value={config.mediaPanY}
                        onChange={(e) => updateConfig({ mediaPanY: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Video Playback Controls */}
                {primaryMediaKind === 'video' && (
                  <>
                    <hr className="border-slate-200" />
                    <div className="space-y-3">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.frVideoControls}
                      </span>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">{copy.frVideoOffset}</span>
                          <span className="font-mono tabular-nums font-semibold" dir="ltr">
                            {config.videoTrimStart.toFixed(1)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(
                            0,
                            primaryMedia instanceof HTMLVideoElement && primaryMedia.duration
                              ? Math.floor(primaryMedia.duration - 0.5)
                              : 30
                          )}
                          step={0.1}
                          value={config.videoTrimStart}
                          onChange={(e) =>
                            updateConfig({ videoTrimStart: Number(e.target.value) })
                          }
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">{copy.frVideoSpeed}</span>
                          <span className="font-mono tabular-nums font-semibold" dir="ltr">
                            {config.videoSpeed.toFixed(2)}x
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.5}
                          max={2}
                          step={0.05}
                          value={config.videoSpeed}
                          onChange={(e) => updateConfig({ videoSpeed: Number(e.target.value) })}
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.videoLoop}
                          onChange={(e) => updateConfig({ videoLoop: e.target.checked })}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                        <span>{copy.frVideoLoop}</span>
                      </label>
                    </div>
                  </>
                )}

                <hr className="border-slate-200" />

                {/* Cover / Masthead / Caption Text */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orLabelTextSection}
                  </span>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTextLabel}
                      onChange={(e) => updateConfig({ showTextLabel: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                    <span>{copy.orShowCoverLabel}</span>
                  </label>
                  <input
                    type="text"
                    value={config.titleText}
                    onChange={(e) => updateConfig({ titleText: e.target.value })}
                    placeholder={copy.orTitlePlaceholder}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="text"
                    value={config.subtitleText}
                    onChange={(e) => updateConfig({ subtitleText: e.target.value })}
                    placeholder={copy.orSubtitlePlaceholder}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB 3: SIZE, POSITION, TIMING & BACKGROUND ==================== */}
            {leftTab === 'motion' && (
              <div className="space-y-4">
                {/* Object / Newspaper Size, Auto-Fill Full Screen & Free Position */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orRealismLabel}
                  </span>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleFullScreen}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[11px] font-semibold rounded-lg border cursor-pointer truncate ${
                        config.fullScreenFill
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{copy.orFullScreenBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetCenter}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Crosshair className="w-3.5 h-3.5 shrink-0" />
                      <span>{copy.orResetPositionBtn}</span>
                    </button>
                  </div>

                  {/* Manual Size Slider (25% .. 220%) */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.orObjectSize}</span>
                      <span className="font-mono tabular-nums font-semibold" dir="ltr">
                        {config.fullScreenFill ? 'AUTO FULL' : `${Math.round(config.objectScale * 100)}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={2.2}
                      step={0.02}
                      value={config.objectScale}
                      onChange={(e) =>
                        updateConfig({
                          fullScreenFill: false,
                          objectScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  {/* Position X & Y Sliders */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600">{copy.orPositionX}</span>
                        <span className="font-mono tabular-nums text-slate-800" dir="ltr">
                          {Math.round(config.offsetX * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.55}
                        max={0.55}
                        step={0.01}
                        value={config.offsetX}
                        onChange={(e) => updateConfig({ offsetX: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600">{copy.orVerticalPos}</span>
                        <span className="font-mono tabular-nums text-slate-800" dir="ltr">
                          {Math.round(config.offsetY * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.55}
                        max={0.55}
                        step={0.01}
                        value={config.offsetY}
                        onChange={(e) => updateConfig({ offsetY: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Scene Background Modes & Direct Color Swatches */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowBgModeTitle}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['transparent', copy.frBgTransparentShort],
                        ['solid', copy.flowBgSolid],
                        ['dark', copy.chBgDark],
                        ['light', copy.chBgLight],
                        ['gradient', 'Gradient'],
                        ['chroma', 'Green Screen'],
                      ] as [ObjectRevealBgMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateConfig({ bgMode: mode })}
                        className={`py-1.5 px-2 text-[11px] font-semibold rounded-lg border truncate cursor-pointer ${
                          config.bgMode === mode
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Always-reachable Quick Scene Background Color Swatches + Picker */}
                  <div className="space-y-1.5 pt-1">
                    <span className="block text-[11px] text-slate-600">
                      {copy.orSceneBgQuickLabel}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {SCENE_BG_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateConfig({ bgMode: 'solid', bgColor: hex })}
                          className={`w-6 h-6 rounded-md border cursor-pointer ${
                            config.bgMode === 'solid' &&
                            config.bgColor.toLowerCase() === hex.toLowerCase()
                              ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={hex}
                        />
                      ))}
                      <input
                        type="color"
                        value={config.bgColor}
                        onChange={(e) =>
                          updateConfig({ bgMode: 'solid', bgColor: e.target.value })
                        }
                        className="w-7 h-7 rounded-md border border-slate-300 cursor-pointer"
                      />
                    </div>
                  </div>

                  {config.bgMode === 'gradient' && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <input
                        type="color"
                        value={config.bgGradientA}
                        onChange={(e) => updateConfig({ bgGradientA: e.target.value })}
                        className="w-10 h-7 rounded border border-slate-300 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-400">→</span>
                      <input
                        type="color"
                        value={config.bgGradientB}
                        onChange={(e) => updateConfig({ bgGradientB: e.target.value })}
                        className="w-10 h-7 rounded border border-slate-300 cursor-pointer"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => bgUploadRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{copy.flowUploadBgImg}</span>
                  </button>
                </div>

                <hr className="border-slate-200" />

                {/* Opening & Closing Timeline Controls */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orTimingSection}
                  </span>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.orClosedDelay}</span>
                      <span className="font-mono tabular-nums font-semibold" dir="ltr">
                        {config.startDelay.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={0.05}
                      value={config.startDelay}
                      onChange={(e) => updateConfig({ startDelay: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.orOpenSpeed}</span>
                      <span className="font-mono tabular-nums font-semibold" dir="ltr">
                        {config.openDuration.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4.5}
                      step={0.1}
                      value={config.openDuration}
                      onChange={(e) => updateConfig({ openDuration: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.closeAtEnd}
                      onChange={(e) => updateConfig({ closeAtEnd: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                    <span>{copy.orCloseAtEnd}</span>
                  </label>
                </div>

                {/* Easing & Camera Motion */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orEasingLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['smooth', copy.orEaseSmooth],
                        ['spring', copy.orEaseSpring],
                        ['dramatic', copy.orEaseDramatic],
                        ['snappy', copy.orEaseSnappy],
                      ] as [ObjectRevealEasing, string][]
                    ).map(([ease, label]) => (
                      <button
                        key={ease}
                        type="button"
                        onClick={() => updateConfig({ easing: ease })}
                        className={`py-1.5 px-2.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                          config.easing === ease
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.orCameraLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['static', copy.orCamStatic],
                        ['push-in', copy.orCamPushIn],
                        ['orbit-3d', copy.orCamOrbit],
                        ['zoom-into-screen', copy.orCamZoomScreen],
                      ] as [ObjectRevealCamera, string][]
                    ).map(([cam, label]) => (
                      <button
                        key={cam}
                        type="button"
                        onClick={() => updateConfig({ cameraMotion: cam })}
                        className={`py-1.5 px-2.5 text-xs font-semibold rounded-lg border cursor-pointer truncate ${
                          config.cameraMotion === cam
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Glare, Glow & Floor Shadow */}
                <div className="space-y-2.5 pt-1">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.orScreenGlare}</span>
                      <span className="font-mono tabular-nums font-semibold" dir="ltr">
                        {Math.round(config.screenGlare * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.screenGlare}
                      onChange={(e) => updateConfig({ screenGlare: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.orScreenGlow}</span>
                      <span className="font-mono tabular-nums font-semibold" dir="ltr">
                        {Math.round(config.screenGlow * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.screenGlow}
                      onChange={(e) => updateConfig({ screenGlow: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.orDropShadow}</span>
                      <span className="font-mono tabular-nums font-semibold" dir="ltr">
                        {Math.round(config.dropShadow * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.dropShadow}
                      onChange={(e) => updateConfig({ dropShadow: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT STAGE & TIMELINE */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col bg-slate-100/80">
          {/* Live Interactive Canvas Viewport */}
          <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 gap-3">
            {/* Compact Status Line above Viewport */}
            <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="font-semibold text-slate-900">
                  {lang === 'ur' ? activeMeta.nameUr : activeMeta.nameEn}
                </span>
                <span aria-hidden="true">·</span>
                <span>{phaseLabel}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums text-[11px] text-slate-500" dir="ltr">
                  {config.fullScreenFill
                    ? 'FULL SCREEN'
                    : `${Math.round(config.objectScale * 100)}%`}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500" dir="ltr">
                  {canvasSize.width}×{canvasSize.height} · {currentTime.toFixed(2)}s /{' '}
                  {config.duration.toFixed(1)}s
                </span>
              </div>
            </div>

            {/* Interactive Drag & Resize Canvas Container */}
            <div
              onMouseEnter={() => setIsHoveringCanvas(true)}
              onMouseLeave={() => setIsHoveringCanvas(false)}
              className="relative rounded-xl overflow-hidden border border-slate-300/90 shadow-md select-none"
              style={{
                width: config.aspect === '9:16' ? 'min(340px, 84vw)' : 'min(860px, 100%)',
                aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9',
                backgroundImage:
                  config.bgMode === 'transparent'
                    ? 'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)'
                    : undefined,
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                backgroundColor: config.bgMode === 'transparent' ? '#f8fafc' : '#0b1120',
              }}
            >
              <canvas
                ref={canvasRef}
                width={canvasSize.width}
                height={canvasSize.height}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className={`w-full h-full block touch-none ${
                  dragMode === 'resize'
                    ? 'cursor-nwse-resize'
                    : dragMode === 'move'
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                }`}
              />
            </div>

            <p className="text-[11px] text-slate-500 text-center max-w-2xl">
              {copy.orDragPanHint}
            </p>
          </div>

          {/* ==================== TIMELINE SCRUBBER & TRANSPORT BAR ==================== */}
          <div className="border-t border-slate-200 bg-white px-4 py-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? copy.brollPause : copy.brollPlay}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                  title="Restart"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    loop
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>{copy.brollLoop}</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <span>{copy.brollSceneDuration}</span>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    step={1}
                    value={config.duration}
                    onChange={(e) => updateConfig({ duration: Number(e.target.value) })}
                    className="w-24 accent-blue-600 cursor-pointer"
                  />
                  <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                    {config.duration}s
                  </span>
                </label>
              </div>
            </div>

            {/* Visual Multi-Phase Opening Bar + Range Scrubber */}
            <div className="space-y-1.5" dir="ltr">
              <div className="h-6 w-full rounded-lg overflow-hidden border border-slate-200 flex relative text-[10px] font-mono font-semibold">
                {closedPct > 2 && (
                  <div
                    style={{ width: `${closedPct}%` }}
                    className="bg-slate-200 text-slate-700 flex items-center justify-center truncate px-1"
                  >
                    {copy.orPhaseClosed}
                  </div>
                )}
                {openPct > 2 && (
                  <div
                    style={{ width: `${openPct}%` }}
                    className="bg-indigo-600 text-white flex items-center justify-center truncate px-1"
                  >
                    {copy.orPhaseOpening}
                  </div>
                )}
                {playPct > 2 && (
                  <div
                    style={{ width: `${playPct}%` }}
                    className="bg-blue-600 text-white flex items-center justify-center truncate px-1"
                  >
                    {copy.orPhasePlaying}
                  </div>
                )}
                {closePct > 2 && (
                  <div
                    style={{ width: `${closePct}%` }}
                    className="bg-slate-700 text-slate-100 flex items-center justify-center truncate px-1"
                  >
                    {copy.orPhaseClosing}
                  </div>
                )}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-500 pointer-events-none"
                  style={{ left: `${(currentTime / Math.max(0.1, config.duration)) * 100}%` }}
                />
              </div>

              <input
                type="range"
                min={0}
                max={config.duration}
                step={0.02}
                value={currentTime}
                onChange={(e) => {
                  setIsPlaying(false);
                  handleSeek(Number(e.target.value));
                }}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Export Ready Modal */}
      {exportResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">{copy.brollVideoReadyTitle}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {copy.brollVideoReadyDesc(
                      exportResult.durationSec,
                      formatBytes(exportResult.blob.size)
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportResult(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => downloadBlob(exportResult.blob, exportResult.filename)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{copy.brollDownloadVideo}</span>
              </button>
              <button
                type="button"
                onClick={() => setExportResult(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                {copy.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Toast */}
      {exportError && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl bg-red-600 text-white px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3">
          <span>{exportError}</span>
          <button
            type="button"
            onClick={() => setExportError(null)}
            className="text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
