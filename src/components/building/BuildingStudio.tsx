import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  DoorClosed,
  DoorOpen,
  Eraser,
  Film,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  LightbulbOff,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Smartphone,
  Sparkles,
  Trash2,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  BuildingHitRegion,
  getBuildingCanvasSize,
  recordBuildingStudioVideo,
  renderBuildingStudioFrame,
} from '../../lib/buildingStudioEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import {
  BUILDING_MODEL_CATALOG,
  BuildingBgMode,
  BuildingCategory,
  BuildingLogoPlacement,
  BuildingModelId,
  BuildingStepCue,
  BuildingStudioConfig,
  BuildingTimelinePreset,
  buildDefaultCues,
  buildInitialLitMap,
  createDefaultBuildingConfig,
  getBuildingModelMeta,
} from '../../types/buildingStudio';
import { MasterClipDraft } from '../../types/masterStudio';

interface BuildingStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

type LeftTab = 'buildings' | 'identity' | 'lights-bg';
type CategoryFilter = 'all' | BuildingCategory;

const GLOW_PRESETS = [
  { label: 'Warm', color: '#FDE047' },
  { label: 'Cool', color: '#E0F2FE' },
  { label: 'Cyan', color: '#22D3EE' },
  { label: 'Amber', color: '#FB923C' },
  { label: 'Mint', color: '#6EE7B7' },
];

function formatSec(s: number): string {
  return `${Math.max(0, s).toFixed(1)}s`;
}

export function BuildingStudio({ lang, copy, onSendToMaster }: BuildingStudioProps) {
  const isUr = lang === 'ur';
  const [config, setConfig] = useState<BuildingStudioConfig>(() =>
    createDefaultBuildingConfig('tech-hq', '16:9')
  );
  const [leftTab, setLeftTab] = useState<LeftTab>('buildings');
  const [catFilter, setCatFilter] = useState<CategoryFilter>('all');

  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);

  const [currentTime, setCurrentTime] = useState<number>(2.4);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [activeCueId, setActiveCueId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [exportPct, setExportPct] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitRegionsRef = useRef<BuildingHitRegion[]>([]);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  // Render crisp architectural preview thumbnails for all 12 distinct building structures once on mount
  useEffect(() => {
    const off = document.createElement('canvas');
    off.width = 480;
    off.height = 270;
    const octx = off.getContext('2d', { alpha: true });
    if (!octx) return;
    const map: Record<string, string> = {};
    for (const b of BUILDING_MODEL_CATALOG) {
      const sampleCfg = createDefaultBuildingConfig(b.id, '16:9');
      sampleCfg.mode = 'image';
      sampleCfg.doorOpen = true;
      sampleCfg.bgMode = b.category === 'house' ? 'day' : 'night';
      sampleCfg.showSignboard = false;
      octx.save();
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, off.width, off.height);
      octx.scale(off.width / 1280, off.height / 720);
      renderBuildingStudioFrame(octx, 1280, 720, sampleCfg, 0, {
        isRecording: true,
      });
      octx.restore();
      map[b.id] = off.toDataURL('image/png');
    }
    setThumbs(map);
  }, []);

  const meta = useMemo(() => getBuildingModelMeta(config.modelId), [config.modelId]);
  const { width: canvasW, height: canvasH } = getBuildingCanvasSize(config.aspect);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Smooth RAF timeline playback
  useEffect(() => {
    if (!isPlaying || config.mode !== 'timeline') return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        return next >= config.duration ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, config.mode, config.duration]);

  // Live Canvas Render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    renderBuildingStudioFrame(ctx, canvasW, canvasH, config, currentTime, {
      logoImage: logoImg,
      bgImage: bgImg,
      isRecording: isPlaying,
      hitRegionsOut: hitRegionsRef.current,
      hoveredKey,
    });
  }, [config, currentTime, canvasW, canvasH, logoImg, bgImg, isPlaying, hoveredKey]);

  // Switch building model cleanly
  const handleSelectModel = (modelId: BuildingModelId) => {
    const nextMeta = getBuildingModelMeta(modelId);
    setConfig((prev) => ({
      ...prev,
      modelId,
      companyName: nextMeta.defaultCompanyName,
      facadeColor: nextMeta.defaultFacade,
      trimColor: nextMeta.defaultTrim,
      roofColor: nextMeta.defaultRoof,
      signBgColor: nextMeta.defaultSignBg,
      litWindows: buildInitialLitMap(nextMeta),
      cues: buildDefaultCues(nextMeta, prev.duration),
    }));
    setActiveCueId(null);
  };

  // Helper: sync current manual state into active cue if editing manual timeline cues
  const applyManualEdit = useCallback(
    (
      updater: (prev: BuildingStudioConfig) => {
        litWindows: Record<string, boolean>;
        doorOpen: boolean;
        signLit: boolean;
      }
    ) => {
      setIsPlaying(false);
      setConfig((prev) => {
        const nextVals = updater(prev);
        const litKeys = Object.entries(nextVals.litWindows)
          .filter(([, on]) => on)
          .map(([k]) => k);

        // If user is on manual-cues timeline and editing an active cue, update that cue live too
        if (prev.mode === 'timeline' && prev.timelinePreset === 'manual-cues' && activeCueId) {
          return {
            ...prev,
            litWindows: nextVals.litWindows,
            doorOpen: nextVals.doorOpen,
            signLit: nextVals.signLit,
            cues: prev.cues.map((c) =>
              c.id === activeCueId
                ? {
                    ...c,
                    litWindows: litKeys,
                    doorOpen: nextVals.doorOpen,
                    signLit: nextVals.signLit,
                  }
                : c
            ),
          };
        }

        // If user was watching an auto-preset, switch to Image Edit so their click is immediately visible
        const switchedToImage = prev.mode === 'timeline' && prev.timelinePreset !== 'manual-cues';
        if (switchedToImage) {
          showToast(
            isUr
              ? 'ڈائریکٹ ایڈٹ موڈ آن — ٹائم لائن میں محفوظ کرنے کے لیے "+ اسٹیپ شامل کریں" دبائیں'
              : 'Direct Edit active — click "+ Add Step" to record into your custom timeline'
          );
        }

        return {
          ...prev,
          mode: switchedToImage ? 'image' : prev.mode,
          litWindows: nextVals.litWindows,
          doorOpen: nextVals.doorOpen,
          signLit: nextVals.signLit,
        };
      });
    },
    [activeCueId, isUr, showToast]
  );

  // Canvas pointer helpers for direct window/door/sign clicking
  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvasW,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvasH,
    };
  };

  const findHitAt = (x: number, y: number): BuildingHitRegion | null => {
    const list = hitRegionsRef.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const r = list[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return r;
      }
    }
    return null;
  };

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    const hit = findHitAt(pt.x, pt.y);
    setHoveredKey(hit ? hit.key : null);
  };

  const handleCanvasPointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    const hit = findHitAt(pt.x, pt.y);
    if (!hit) return;

    if (hit.kind === 'window') {
      applyManualEdit((prev) => ({
        litWindows: {
          ...prev.litWindows,
          [hit.key]: !prev.litWindows[hit.key],
        },
        doorOpen: prev.doorOpen,
        signLit: prev.signLit,
      }));
    } else if (hit.kind === 'door') {
      applyManualEdit((prev) => ({
        litWindows: prev.litWindows,
        doorOpen: !prev.doorOpen,
        signLit: prev.signLit,
      }));
    } else if (hit.kind === 'sign') {
      setLeftTab('identity');
      window.setTimeout(() => nameInputRef.current?.focus(), 40);
    }
  };

  // Quick light portion controls
  const toggleAllLights = (on: boolean) => {
    applyManualEdit((prev) => {
      const next: Record<string, boolean> = {};
      for (let r = 0; r < meta.floors; r++) {
        for (let c = 0; c < meta.cols; c++) {
          next[`${r}-${c}`] = on;
        }
      }
      return { litWindows: next, doorOpen: prev.doorOpen, signLit: prev.signLit };
    });
  };

  const randomizeLights = () => {
    applyManualEdit((prev) => {
      const next: Record<string, boolean> = {};
      for (let r = 0; r < meta.floors; r++) {
        for (let c = 0; c < meta.cols; c++) {
          next[`${r}-${c}`] = Math.random() > 0.42;
        }
      }
      return { litWindows: next, doorOpen: prev.doorOpen, signLit: prev.signLit };
    });
  };

  const toggleFloorLights = (rowIndex: number) => {
    applyManualEdit((prev) => {
      let litCount = 0;
      for (let c = 0; c < meta.cols; c++) {
        if (prev.litWindows[`${rowIndex}-${c}`]) litCount++;
      }
      const turnOn = litCount < meta.cols;
      const next = { ...prev.litWindows };
      for (let c = 0; c < meta.cols; c++) {
        next[`${rowIndex}-${c}`] = turnOn;
      }
      return { litWindows: next, doorOpen: prev.doorOpen, signLit: prev.signLit };
    });
  };

  const toggleDoor = () => {
    applyManualEdit((prev) => ({
      litWindows: prev.litWindows,
      doorOpen: !prev.doorOpen,
      signLit: prev.signLit,
    }));
  };

  // Upload Company Logo
  const handleLogoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        setLogoImg(img);
        setConfig((prev) => ({ ...prev, logoDataUrl: url }));
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  // Upload Custom Background Image
  const handleBgUpload = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setBgImg(img);
      setConfig((prev) => ({ ...prev, bgMode: 'image' }));
    };
    img.src = url;
  };

  // Capture Current Lights & Door into Manual Timeline Cues
  const handleCaptureStepCue = () => {
    const litKeys = Object.entries(config.litWindows)
      .filter(([, on]) => on)
      .map(([k]) => k);
    const stepTime = Number(Math.min(config.duration, Math.max(0, currentTime)).toFixed(1));
    const newCue: BuildingStepCue = {
      id: `cue_${Date.now()}`,
      time: stepTime,
      label: isUr
        ? `اسٹیپ ${stepTime.toFixed(1)}s (${litKeys.length} لائٹس)`
        : `Step ${stepTime.toFixed(1)}s (${litKeys.length} lit)`,
      litWindows: litKeys,
      doorOpen: config.doorOpen,
      signLit: config.signLit,
      skyNightAmount: config.bgMode === 'day' ? 0 : 1,
    };

    setConfig((prev) => ({
      ...prev,
      mode: 'timeline',
      timelinePreset: 'manual-cues',
      cues: [...prev.cues, newCue].sort((a, b) => a.time - b.time),
    }));
    setActiveCueId(newCue.id);
    showToast(
      isUr
        ? `${stepTime.toFixed(1)}s پر ٹائم لائن اسٹیپ محفوظ ہو گیا`
        : `Timeline step saved at ${stepTime.toFixed(1)}s`
    );
  };

  const handleSelectCue = (cue: BuildingStepCue) => {
    setIsPlaying(false);
    setCurrentTime(cue.time);
    setActiveCueId(cue.id);
    const map: Record<string, boolean> = {};
    const set = new Set(cue.litWindows);
    for (let r = 0; r < meta.floors; r++) {
      for (let c = 0; c < meta.cols; c++) {
        const k = `${r}-${c}`;
        map[k] = set.has(k);
      }
    }
    setConfig((prev) => ({
      ...prev,
      mode: 'timeline',
      timelinePreset: 'manual-cues',
      litWindows: map,
      doorOpen: cue.doorOpen,
      signLit: cue.signLit,
    }));
  };

  const handleDeleteCue = (cueId: string) => {
    setConfig((prev) => ({
      ...prev,
      cues: prev.cues.filter((c) => c.id !== cueId),
    }));
    if (activeCueId === cueId) setActiveCueId(null);
  };

  // Export Static PNG Image (Supports Transparent Alpha!)
  const handleExportPng = () => {
    const out = document.createElement('canvas');
    out.width = canvasW;
    out.height = canvasH;
    const ctx = out.getContext('2d', { alpha: true });
    if (!ctx) return;
    renderBuildingStudioFrame(ctx, canvasW, canvasH, config, currentTime, {
      logoImage: logoImg,
      bgImage: bgImg,
      isRecording: true,
    });
    out.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `building-${config.modelId}.png`);
      showToast(isUr ? 'PNG امیج ڈاؤن لوڈ ہو گئی' : 'Building PNG image exported');
    }, 'image/png');
  };

  // Export Animated Timeline WebM Video
  const handleExportVideo = async () => {
    if (exportPct !== null) return;
    setIsPlaying(false);
    setExportPct(0);
    try {
      const res = await recordBuildingStudioVideo(config, {
        logoImage: logoImg,
        bgImage: bgImg,
        onProgress: (p) => setExportPct(p),
      });
      downloadBlob(res.blob, res.filename);
      showToast(isUr ? 'ٹائم لائن ویڈیو ڈاؤن لوڈ ہو گئی' : 'Building timeline video exported');
    } catch {
      showToast(isUr ? 'ویڈیو ایکسپورٹ میں مسئلہ آیا' : 'Video export failed');
    } finally {
      setExportPct(null);
    }
  };

  // Send directly to Master Video Studio timeline
  const handleAddToMaster = () => {
    if (!onSendToMaster) return;
    onSendToMaster({
      name: `${config.companyName.trim() || meta.nameEn} (${config.mode === 'image' ? 'Image' : 'Timeline'})`,
      toolId: 'building-studio',
      duration: config.duration,
      defaultTransparentBg: config.bgMode === 'transparent',
      defaultScale: 0.9,
      payload: {
        kind: 'building-studio',
        config: {
          ...config,
          litWindows: { ...config.litWindows },
          cues: config.cues.map((c) => ({ ...c, litWindows: [...c.litWindows] })),
        },
        logoImage: logoImg,
        bgImage: bgImg,
      },
    });
  };

  const filteredModels = useMemo(
    () =>
      catFilter === 'all'
        ? BUILDING_MODEL_CATALOG
        : BUILDING_MODEL_CATALOG.filter((m) => m.category === catFilter),
    [catFilter]
  );

  const litWindowCount = useMemo(() => {
    let n = 0;
    for (let r = 0; r < meta.floors; r++) {
      for (let c = 0; c < meta.cols; c++) {
        if (config.litWindows[`${r}-${c}`]) n++;
      }
    }
    return n;
  }, [config.litWindows, meta.floors, meta.cols]);

  const totalWindows = meta.floors * meta.cols;
  const sortedCues = useMemo(
    () => [...config.cues].sort((a, b) => a.time - b.time),
    [config.cues]
  );

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#090D16] text-slate-100 shadow-lg overflow-hidden flex flex-col min-h-[820px] lg:h-[880px]">
      {/* Hidden File Inputs */}
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleLogoUpload(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={bgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleBgUpload(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* ==================== TOP STUDIO HEADER BAR ==================== */}
      <div className="px-4 py-2.5 bg-[#0F1624] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-bold tracking-tight text-white whitespace-nowrap">
              {isUr ? 'ایڈیٹیبل بلڈنگز اسٹوڈیو' : 'Editable Buildings Studio'}
            </span>
          </div>

          <span className="h-4 w-px bg-slate-700 hidden sm:inline-block" />

          {/* Dual Mode Switch: Direct Image Edit vs Animated Timeline */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-700/80">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setConfig((p) => ({ ...p, mode: 'image' }));
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.mode === 'image'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isUr ? 'امیج موڈ' : 'Image Edit'}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfig((p) => ({ ...p, mode: 'timeline' }))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.mode === 'timeline'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>{isUr ? 'ٹائم لائن موڈ' : 'Timeline Mode'}</span>
            </button>
          </div>

          {/* Aspect Switch 16:9 / 9:16 */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-700/80">
            <button
              type="button"
              onClick={() => setConfig((p) => ({ ...p, aspect: '16:9' }))}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                config.aspect === '16:9' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Tv className="w-3 h-3" />
              <span>16:9</span>
            </button>
            <button
              type="button"
              onClick={() => setConfig((p) => ({ ...p, aspect: '9:16' }))}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                config.aspect === '9:16' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>9:16</span>
            </button>
          </div>

          {/* 1-Click Remove Background (Transparent Alpha) Toggle */}
          <button
            type="button"
            onClick={() =>
              setConfig((p) => ({
                ...p,
                bgMode: p.bgMode === 'transparent' ? 'night' : 'transparent',
              }))
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              config.bgMode === 'transparent'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>
              {config.bgMode === 'transparent'
                ? isUr
                  ? 'بیک گراؤنڈ ریمووڈ (ٹرانسپیرنٹ)'
                  : 'BG Removed (Transparent)'
                : isUr
                ? 'بیک گراؤنڈ ریموو کریں'
                : 'Remove BG'}
            </span>
          </button>
        </div>

        {/* Right Primary Actions: PNG Image, Timeline Video, Add to Master */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-100 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
            <span>{isUr ? 'PNG امیج' : 'Export PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportVideo}
            disabled={exportPct !== null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {exportPct !== null ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Film className="w-3.5 h-3.5" />
            )}
            <span>
              {exportPct !== null
                ? `${exportPct}%`
                : isUr
                ? 'ویڈیو ایکسپورٹ'
                : 'Export Video'}
            </span>
          </button>

          {onSendToMaster && (
            <button
              type="button"
              onClick={handleAddToMaster}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 rounded-lg hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.msSendToTimeline}</span>
            </button>
          )}
        </div>
      </div>

      {/* ==================== MAIN SPLIT WORKSPACE ==================== */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* LEFT CONTROL RAIL */}
        <aside className="w-full lg:w-[356px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-800 bg-[#0D1320] flex flex-col min-h-0">
          {/* 3 Clean Workspace Tabs */}
          <div className="p-2.5 border-b border-slate-800 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-900 rounded-lg border border-slate-800">
              {(
                [
                  ['buildings', isUr ? 'بلڈنگز (12)' : 'Buildings (12)'],
                  ['identity', isUr ? 'نام و لوگو' : 'Name & Logo'],
                  ['lights-bg', isUr ? 'لائٹس و BG' : 'Lights & BG'],
                ] as [LeftTab, string][]
              ).map(([tid, label]) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setLeftTab(tid)}
                  className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                    leftTab === tid
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {/* ==================== TAB 1: 12 EDITABLE BUILDINGS ==================== */}
            {leftTab === 'buildings' && (
              <section className="space-y-3">
                {/* Category Filter Row */}
                <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                  {(
                    [
                      ['all', isUr ? 'سب' : 'All'],
                      ['company', isUr ? 'کمپنی' : 'Company'],
                      ['apartment', isUr ? 'اپارٹمنٹ' : 'Apartments'],
                      ['house', isUr ? 'ہاؤس' : 'Houses'],
                    ] as [CategoryFilter, string][]
                  ).map(([cid, label]) => (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setCatFilter(cid)}
                      className={`px-1.5 py-1 text-[10px] font-semibold rounded-md truncate cursor-pointer ${
                        catFilter === cid
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* 12 Distinct Architectural Structure Cards with Live Previews */}
                <div className="grid grid-cols-2 gap-2.5">
                  {filteredModels.map((b) => {
                    const active = config.modelId === b.id;
                    const thumbUrl = thumbs[b.id];
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleSelectModel(b.id)}
                        className={`group flex flex-col overflow-hidden rounded-xl border text-start transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-500 bg-blue-600/15 text-white ring-1 ring-blue-500/40'
                            : 'border-slate-800 bg-slate-900/80 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="w-full aspect-video bg-slate-950 border-b border-slate-800/90 overflow-hidden relative">
                          {thumbUrl && (
                            <img
                              src={thumbUrl}
                              alt={b.nameEn}
                              draggable={false}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="p-2 space-y-0.5 w-full">
                          <span className="block text-[11px] font-bold leading-tight line-clamp-1">
                            {isUr ? b.nameUr : b.nameEn}
                          </span>
                          <span className="block text-[10px] text-slate-400 truncate">
                            {isUr ? b.structureUr : b.structureEn}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <hr className="border-slate-800" />

                {/* Quick Building Size & Street Base */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">
                        {isUr ? 'بلڈنگ کا سائز' : 'Building Scale'}
                      </span>
                      <span className="font-mono tabular-nums text-amber-400" dir="ltr">
                        {Math.round(config.buildingScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1.3}
                      step={0.05}
                      value={config.buildingScale}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, buildingScale: Number(e.target.value) }))
                      }
                      className="w-full accent-blue-500 cursor-pointer"
                    />
                  </div>

                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>{isUr ? 'نیچے سڑک / فٹ پاتھ دکھائیں' : 'Show Sidewalk & Ground'}</span>
                    <input
                      type="checkbox"
                      checked={config.showGround}
                      onChange={(e) => setConfig((p) => ({ ...p, showGround: e.target.checked }))}
                      className="w-4 h-4 accent-blue-500 rounded cursor-pointer"
                    />
                  </label>
                </div>
              </section>
            )}

            {/* ==================== TAB 2: COMPANY NAME, EXTERIOR LOGO & COLORS ==================== */}
            {leftTab === 'identity' && (
              <section className="space-y-4">
                {/* Editable Company Signboard */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      {isUr ? 'کمپنی / بلڈنگ کا نام' : 'Company / Building Name'}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showSignboard}
                        onChange={(e) =>
                          setConfig((p) => ({ ...p, showSignboard: e.target.checked }))
                        }
                        className="w-3.5 h-3.5 accent-blue-500"
                      />
                      <span>{isUr ? 'دکھائیں' : 'Show'}</span>
                    </label>
                  </div>

                  <input
                    ref={nameInputRef}
                    type="text"
                    value={config.companyName}
                    onChange={(e) => setConfig((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder={isUr ? 'کمپنی کا نام لکھیں...' : 'Enter company or house name...'}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.signLit}
                        onChange={(e) =>
                          applyManualEdit((p) => ({
                            litWindows: p.litWindows,
                            doorOpen: p.doorOpen,
                            signLit: e.target.checked,
                          }))
                        }
                        className="w-3.5 h-3.5 accent-amber-400"
                      />
                      <span>{isUr ? 'سائن بورڈ لائٹ آن' : 'Illuminated Sign'}</span>
                    </label>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <span>BG</span>
                        <input
                          type="color"
                          value={config.signBgColor}
                          onChange={(e) =>
                            setConfig((p) => ({ ...p, signBgColor: e.target.value }))
                          }
                          className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <span>Text</span>
                        <input
                          type="color"
                          value={config.signTextColor}
                          onChange={(e) =>
                            setConfig((p) => ({ ...p, signTextColor: e.target.value }))
                          }
                          className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <hr className="border-slate-800" />

                {/* Exterior Company Logo Upload & Placement */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      {isUr ? 'باہر کمپنی کا لوگو لگائیں' : 'Exterior Company Logo'}
                    </span>
                    {logoImg && (
                      <button
                        type="button"
                        onClick={() => {
                          setLogoImg(null);
                          setConfig((p) => ({ ...p, logoDataUrl: null }));
                        }}
                        className="text-[11px] text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        {isUr ? 'ہٹائیں' : 'Remove'}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-slate-900 border border-dashed border-slate-600 rounded-lg hover:border-blue-500 hover:bg-slate-800/80 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-400" />
                    <span>
                      {logoImg
                        ? isUr
                          ? 'لوگو تبدیل کریں'
                          : 'Replace Company Logo'
                        : isUr
                        ? 'کمپنی کا لوگو اپ لوڈ کریں (PNG/JPG)'
                        : 'Upload Company Logo (PNG/JPG)'}
                    </span>
                  </button>

                  {logoImg && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['rooftop', isUr ? 'چھت پر' : 'Rooftop'],
                            ['facade-top', isUr ? 'سامنے اوپر' : 'Top Wall'],
                            ['above-door', isUr ? 'دروازے اوپر' : 'Above Door'],
                          ] as [BuildingLogoPlacement, string][]
                        ).map(([place, label]) => (
                          <button
                            key={place}
                            type="button"
                            onClick={() => setConfig((p) => ({ ...p, logoPlacement: place }))}
                            className={`px-2 py-1.5 text-[10px] font-semibold rounded-md border truncate cursor-pointer ${
                              config.logoPlacement === place
                                ? 'border-blue-500 bg-blue-600/20 text-white'
                                : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-400">
                            {isUr ? 'لوگو کا سائز' : 'Logo Size'}
                          </span>
                          <span className="font-mono tabular-nums text-slate-200" dir="ltr">
                            {Math.round(config.logoScale * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.5}
                          max={1.8}
                          step={0.05}
                          value={config.logoScale}
                          onChange={(e) =>
                            setConfig((p) => ({ ...p, logoScale: Number(e.target.value) }))
                          }
                          className="w-full accent-blue-500 cursor-pointer"
                        />
                      </div>

                      <label className="flex items-center justify-between text-[11px] text-slate-300 cursor-pointer">
                        <span>{isUr ? 'لوگو کے پیچھے روشن بیک پلیٹ' : 'Glowing Logo Backplate'}</span>
                        <input
                          type="checkbox"
                          checked={config.logoBackplate}
                          onChange={(e) =>
                            setConfig((p) => ({ ...p, logoBackplate: e.target.checked }))
                          }
                          className="w-3.5 h-3.5 accent-blue-500"
                        />
                      </label>
                    </div>
                  )}
                </div>

                <hr className="border-slate-800" />

                {/* Building Architecture Colors */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-white">
                    {isUr ? 'بلڈنگ کے رنگ' : 'Building Colors'}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col gap-1 p-2 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-400 cursor-pointer">
                      <span>{isUr ? 'دیوار' : 'Facade'}</span>
                      <input
                        type="color"
                        value={config.facadeColor}
                        onChange={(e) => setConfig((p) => ({ ...p, facadeColor: e.target.value }))}
                        className="w-full h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                    <label className="flex flex-col gap-1 p-2 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-400 cursor-pointer">
                      <span>{isUr ? 'بارڈر' : 'Trim'}</span>
                      <input
                        type="color"
                        value={config.trimColor}
                        onChange={(e) => setConfig((p) => ({ ...p, trimColor: e.target.value }))}
                        className="w-full h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                    <label className="flex flex-col gap-1 p-2 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-400 cursor-pointer">
                      <span>{isUr ? 'چھت' : 'Roof'}</span>
                      <input
                        type="color"
                        value={config.roofColor}
                        onChange={(e) => setConfig((p) => ({ ...p, roofColor: e.target.value }))}
                        className="w-full h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Window Glow Color */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">
                        {isUr ? 'ونڈو لائٹ کا رنگ' : 'Window Light Color'}
                      </span>
                      <input
                        type="color"
                        value={config.windowGlowColor}
                        onChange={(e) =>
                          setConfig((p) => ({ ...p, windowGlowColor: e.target.value }))
                        }
                        className="w-6 h-5 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {GLOW_PRESETS.map((gp) => (
                        <button
                          key={gp.color}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, windowGlowColor: gp.color }))}
                          className={`py-1 px-1 text-[10px] font-semibold rounded-md border flex items-center justify-center gap-1 cursor-pointer ${
                            config.windowGlowColor.toLowerCase() === gp.color.toLowerCase()
                              ? 'border-white bg-slate-800 text-white'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: gp.color }}
                          />
                          <span className="truncate">{gp.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 3: BACKGROUND + WINDOW PORTIONS & DOOR ==================== */}
            {leftTab === 'lights-bg' && (
              <section className="space-y-4">
                {/* Door Open / Close Direct Action */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-white">
                    {isUr ? 'مین دروازہ اور ونڈو لائٹس' : 'Main Door & Window Lights'}
                  </span>
                  <button
                    type="button"
                    onClick={toggleDoor}
                    className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      config.doorOpen
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {config.doorOpen ? (
                      <DoorOpen className="w-4 h-4 text-amber-400" />
                    ) : (
                      <DoorClosed className="w-4 h-4 text-slate-400" />
                    )}
                    <span>
                      {config.doorOpen
                        ? isUr
                          ? 'دروازہ کھلا ہے — بند کریں'
                          : 'Main Door OPEN — Click to Close'
                        : isUr
                        ? 'دروازہ بند ہے — کھولیں'
                        : 'Main Door CLOSED — Click to Open'}
                    </span>
                  </button>

                  {/* All ON / All OFF / Random */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleAllLights(true)}
                      className="inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>{isUr ? 'سب آن' : 'All ON'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAllLights(false)}
                      className="inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      <LightbulbOff className="w-3.5 h-3.5" />
                      <span>{isUr ? 'سب آف' : 'All OFF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={randomizeLights}
                      className="inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>{isUr ? 'رینڈم' : 'Random'}</span>
                    </button>
                  </div>
                </div>

                {/* Per-Floor Portion Light Controls */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-medium">
                      {isUr ? 'ہر فلور / پورشن کی لائٹس' : 'Toggle by Floor Portion'}
                    </span>
                    <span className="font-mono tabular-nums text-amber-400">
                      {litWindowCount}/{totalWindows} ON
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {Array.from({ length: meta.floors }, (_, r) => {
                      const floorNum = meta.floors - r;
                      let onCount = 0;
                      for (let c = 0; c < meta.cols; c++) {
                        if (config.litWindows[`${r}-${c}`]) onCount++;
                      }
                      const allOn = onCount === meta.cols;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => toggleFloorLights(r)}
                          className={`flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                            allOn
                              ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                              : onCount > 0
                              ? 'border-blue-500/50 bg-blue-500/10 text-blue-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>{isUr ? `فلور ${floorNum}` : `Floor ${floorNum}`}</span>
                          <span className="font-mono tabular-nums text-[10px]">
                            {onCount}/{meta.cols}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <hr className="border-slate-800" />

                {/* Changeable Scene Background */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-white">
                    {isUr ? 'بیک گراؤنڈ تبدیل کریں' : 'Change Scene Background'}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['night', isUr ? 'رات' : 'Night'],
                        ['day', isUr ? 'دن' : 'Day Sky'],
                        ['sunset', isUr ? 'غروب' : 'Sunset'],
                        ['transparent', isUr ? 'ٹرانسپیرنٹ' : 'Transparent'],
                        ['solid', isUr ? 'رنگ' : 'Solid Color'],
                        ['green', isUr ? 'گرین اسکرین' : 'Green'],
                      ] as [BuildingBgMode, string][]
                    ).map(([bm, label]) => (
                      <button
                        key={bm}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, bgMode: bm }))}
                        className={`px-2 py-1.5 text-[11px] font-semibold rounded-lg border truncate cursor-pointer ${
                          config.bgMode === bm
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {config.bgMode === 'solid' && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-300">
                        {isUr ? 'بیک گراؤنڈ رنگ' : 'Solid Background Color'}
                      </span>
                      <input
                        type="color"
                        value={config.bgColor}
                        onChange={(e) => setConfig((p) => ({ ...p, bgColor: e.target.value }))}
                        className="w-8 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => bgInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-lg hover:border-blue-500 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-400" />
                    <span>
                      {bgImg
                        ? isUr
                          ? 'کسٹم بیک گراؤنڈ فوٹو بدلیں'
                          : 'Change Custom Photo BG'
                        : isUr
                        ? 'اپنی بیک گراؤنڈ فوٹو لگائیں'
                        : 'Upload Custom Background Photo'}
                    </span>
                  </button>
                </div>
              </section>
            )}
          </div>
        </aside>

        {/* ==================== CENTER INTERACTIVE CANVAS + TIMELINE DOCK ==================== */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#070B13]">
          {/* Interactive Live Canvas Viewport */}
          <div className="flex-1 relative flex items-center justify-center p-4 sm:p-5 overflow-hidden">
            <div
              className={`relative rounded-xl border border-slate-800 overflow-hidden shadow-2xl ${
                config.bgMode === 'transparent' ? 'checker-dark' : 'bg-slate-950'
              }`}
              style={{
                aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9',
                maxHeight: '100%',
                maxWidth: '100%',
                height: config.aspect === '9:16' ? '100%' : 'auto',
                width: config.aspect === '9:16' ? 'auto' : '100%',
              }}
            >
              <canvas
                ref={canvasRef}
                onMouseMove={handleCanvasPointerMove}
                onMouseLeave={() => setHoveredKey(null)}
                onMouseDown={handleCanvasPointerDown}
                className={`w-full h-full block ${hoveredKey ? 'cursor-pointer' : 'cursor-default'}`}
              />

              {/* Subtle Interactive Guide Hint */}
              <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/75 border border-slate-700/80 text-[11px] text-slate-200">
                {hoveredKey === 'door'
                  ? isUr
                    ? 'کلک کریں: دروازہ کھولیں / بند کریں'
                    : 'Click to Open / Close Door'
                  : hoveredKey === 'sign'
                  ? isUr
                    ? 'کلک کریں: کمپنی کا نام بدلیں'
                    : 'Click to Edit Company Name'
                  : hoveredKey
                  ? isUr
                    ? 'کلک کریں: ونڈو لائٹ آن / آف کریں'
                    : 'Click to Toggle Window Light'
                  : isUr
                  ? 'کسی بھی ونڈو یا دروازے پر براہِ راست کلک کریں'
                  : 'Click any window or entrance door directly on the building'}
              </div>

              {/* Toast Feedback */}
              {toastMsg && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-slate-900/95 border border-blue-500/60 text-xs font-medium text-white shadow-lg flex items-center gap-2 whitespace-nowrap">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{toastMsg}</span>
                </div>
              )}
            </div>
          </div>

          {/* ==================== TIMELINE & ANIMATION DOCK ==================== */}
          <div className="border-t border-slate-800 bg-[#0F1624] px-4 py-3 space-y-2.5 shrink-0">
            {/* Row 1: Playback Controls + Scrubber + Duration */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (config.mode !== 'timeline') {
                      setConfig((p) => ({ ...p, mode: 'timeline' }));
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                  title={isPlaying ? 'Pause' : 'Play Timeline'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentTime(0);
                    setConfig((p) => ({ ...p, mode: 'timeline' }));
                    setIsPlaying(true);
                  }}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                  title="Replay"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Scrubber Slider */}
              <div className="flex-1 min-w-[180px] flex items-center gap-2.5" dir="ltr">
                <span className="text-[11px] font-mono tabular-nums text-slate-300 w-10 text-right">
                  {formatSec(currentTime)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={config.duration}
                  step={0.05}
                  value={Math.min(config.duration, currentTime)}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setConfig((p) => ({ ...p, mode: 'timeline' }));
                    setCurrentTime(Number(e.target.value));
                  }}
                  className="flex-1 accent-amber-400 cursor-pointer"
                />
                <span className="text-[11px] font-mono tabular-nums text-slate-400 w-10">
                  {formatSec(config.duration)}
                </span>
              </div>

              {/* Duration Control */}
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400" dir="ltr">
                <span>{isUr ? 'دورانیہ' : 'Len'}</span>
                <select
                  value={config.duration}
                  onChange={(e) => {
                    const dur = Number(e.target.value);
                    setConfig((p) => ({ ...p, duration: dur }));
                    setCurrentTime((t) => Math.min(t, dur));
                  }}
                  className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono text-white cursor-pointer"
                >
                  {[4, 6, 8, 10, 12].map((d) => (
                    <option key={d} value={d}>
                      {d}s
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Timeline Animation Presets + Capture Manual Step Button */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['floor-by-floor', isUr ? 'فلور بائی فلور آن' : 'Floor-by-Floor'],
                    ['day-to-night', isUr ? 'دن سے رات' : 'Day → Night'],
                    ['company-reveal', isUr ? 'کمپنی ریویل' : 'Company Reveal'],
                    ['power-outage', isUr ? 'لائٹس آف' : 'Power Outage'],
                    ['manual-cues', isUr ? 'کسٹم ٹائم لائن' : 'Custom Steps'],
                  ] as [BuildingTimelinePreset, string][]
                ).map(([pid, label]) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setConfig((p) => ({ ...p, mode: 'timeline', timelinePreset: pid }));
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      config.mode === 'timeline' && config.timelinePreset === pid
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCaptureStepCue}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {isUr
                    ? `${formatSec(currentTime)} پر اسٹیپ محفوظ کریں`
                    : `Save Lights/Door Step at ${formatSec(currentTime)}`}
                </span>
              </button>
            </div>

            {/* Row 3: Custom Timeline Step Track (Visible when using Custom Steps) */}
            {config.timelinePreset === 'manual-cues' && (
              <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-0.5">
                {sortedCues.length === 0 ? (
                  <span className="text-[11px] text-slate-400">
                    {isUr
                      ? 'ونڈوز اور دروازہ سیٹ کریں پھر "اسٹیپ محفوظ کریں" پر کلک کریں۔'
                      : 'Toggle windows/door on the building, move scrubber, and click "Save Lights/Door Step".'}
                  </span>
                ) : (
                  sortedCues.map((cue) => {
                    const isActive = activeCueId === cue.id;
                    return (
                      <div
                        key={cue.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] shrink-0 ${
                          isActive
                            ? 'border-blue-500 bg-blue-600/25 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectCue(cue)}
                          className="inline-flex items-center gap-1.5 font-medium cursor-pointer"
                        >
                          <span className="font-mono tabular-nums text-amber-400" dir="ltr">
                            {cue.time.toFixed(1)}s
                          </span>
                          <span>{cue.label}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCue(cue.id)}
                          className="text-slate-500 hover:text-red-400 cursor-pointer"
                          title="Delete step"
                        >
                          {sortedCues.length > 1 ? (
                            <Trash2 className="w-3 h-3" />
                          ) : (
                            <X className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
