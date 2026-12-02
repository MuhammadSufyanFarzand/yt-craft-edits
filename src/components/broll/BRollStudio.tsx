import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Cloud,
  Crosshair,
  Download,
  Droplets,
  Film,
  Highlighter,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Loader2,
  MousePointer2,
  PenTool,
  Play,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import {
  computeBRollCameraTransform,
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
  BRollCloudStyle,
  BRollCloudTarget,
  BRollFillImageFit,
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

function pointInPolygon(pt: NormPoint, poly: NormPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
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
    } else if (it.type === 'region' && it.points.length >= 3) {
      if (pointInPolygon(pt, it.points)) return it.id;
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
  const [color, setColor] = useState<string>('#16A34A');
  const [opacity, setOpacity] = useState<number>(0.44);
  const [noColorFill, setNoColorFill] = useState<boolean>(false);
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

  /** Loaded HTMLImageElement map for custom images clipped inside specific regions/blotches */
  const [regionImages, setRegionImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const regionImgUrlsRef = useRef<Map<string, string>>(new Map());

  const [draft, setDraft] = useState<DraftOverlay | null>(null);
  const isDrawingRef = useRef(false);
  const draftPtsRef = useRef<NormPoint[]>([]);
  const draggingItemIdRef = useRef<string | null>(null);

  // Video Recording / Export state
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<RecordedVideoResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const regionImgInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const countersRef = useRef({ region: 0, blotch: 0, brush: 0, text: 0 });

  const selectedItem = items.find((it) => it.id === selectedId) ?? null;

  // Cleanup object URLs if uploaded
  const prevObjectUrlRef = useRef<string | null>(null);
  useEffect(() => {
    const urlsMap = regionImgUrlsRef.current;
    return () => {
      if (prevObjectUrlRef.current) URL.revokeObjectURL(prevObjectUrlRef.current);
      urlsMap.forEach((url) => URL.revokeObjectURL(url));
      urlsMap.clear();
    };
  }, []);

  // Sync sidebar swatches/controls when user selects an existing layer
  useEffect(() => {
    if (!selectedItem) return;
    setColor(selectedItem.color);
    setOpacity(selectedItem.opacity);
    setNoColorFill(Boolean(selectedItem.noColorFill || selectedItem.opacity <= 0.005));
    setShowOutline(selectedItem.showOutline);
    setBlendMode(selectedItem.blendMode);
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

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
      regionImages,
    });
  }, [loadedImg, items, config, currentTime, draft, selectedId, regionImages]);

  const clearAllRegionImages = () => {
    regionImgUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    regionImgUrlsRef.current.clear();
    setRegionImages(new Map());
  };

  const handleUploadFile = (file: File | undefined) => {
    if (!file) return;
    if (prevObjectUrlRef.current) URL.revokeObjectURL(prevObjectUrlRef.current);
    const url = URL.createObjectURL(file);
    prevObjectUrlRef.current = url;
    clearAllRegionImages();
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
    clearAllRegionImages();
    setImageUrl(dataUrl);
    setItems([]);
    setSelectedId(null);
    setCurrentTime(0);
    setIsPlaying(false);
    countersRef.current = { region: 0, blotch: 0, brush: 0, text: 0 };
  };

  const handleUploadRegionImage = async (itemId: string, file: File | undefined) => {
    if (!file) return;
    const prevUrl = regionImgUrlsRef.current.get(itemId);
    if (prevUrl) URL.revokeObjectURL(prevUrl);
    const url = URL.createObjectURL(file);
    regionImgUrlsRef.current.set(itemId, url);

    try {
      const img = await loadImageElement(url);
      setRegionImages((prev) => {
        const next = new Map(prev);
        next.set(itemId, img);
        return next;
      });
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? {
                ...it,
                fillImageUrl: url,
                fillImageName: file.name,
                fillImageOpacity: it.fillImageOpacity ?? 1,
                fillImageFit: it.fillImageFit ?? 'cover',
                fillImageScale: it.fillImageScale ?? 1,
                fillImageOffsetX: it.fillImageOffsetX ?? 0,
                fillImageOffsetY: it.fillImageOffsetY ?? 0,
                fillImageBlend: it.fillImageBlend ?? 'source-over',
              }
            : it
        )
      );
    } catch {
      URL.revokeObjectURL(url);
      regionImgUrlsRef.current.delete(itemId);
    }
  };

  const handleRemoveRegionImage = (itemId: string) => {
    const prevUrl = regionImgUrlsRef.current.get(itemId);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      regionImgUrlsRef.current.delete(itemId);
    }
    setRegionImages((prev) => {
      if (!prev.has(itemId)) return prev;
      const next = new Map(prev);
      next.delete(itemId);
      return next;
    });
    handleUpdateItem(itemId, {
      fillImageUrl: undefined,
      fillImageName: undefined,
    });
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
  // Applies the exact inverse of the active camera transform (Aerial Cloud Zoom / Ken Burns) so drawing stays 100% accurate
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

    const cam = computeBRollCameraTransform(
      canvas.width,
      canvas.height,
      imgRect,
      items,
      config,
      currentTime,
      { isRecording: false }
    );

    const ix = (cx - cam.destX) / Math.max(0.0001, cam.scale) + cam.pivotX;
    const iy = (cy - cam.destY) / Math.max(0.0001, cam.scale) + cam.pivotY;

    const nx = (ix - imgRect.x) / Math.max(1, imgRect.w);
    const ny = (iy - imgRect.y) / Math.max(1, imgRect.h);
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
        opacity: noColorFill ? 0 : opacity,
        noColorFill,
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
      noColorFill,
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
      opacity: isRegion && noColorFill ? 0 : opacity,
      noColorFill: isRegion ? noColorFill : false,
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
    const prevUrl = regionImgUrlsRef.current.get(id);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      regionImgUrlsRef.current.delete(id);
    }
    setRegionImages((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (selectedId === id) setSelectedId(null);
    if (config.cloudTargetItemId === id) {
      setConfig((prev) => ({ ...prev, cloudTargetItemId: null }));
    }
  };

  const handleToggleCloudZoom = (enabled: boolean) => {
    setConfig((prev) => ({
      ...prev,
      cloudZoom: enabled,
      cloudStyle: prev.cloudStyle ?? 'soft-white',
      cloudDensity: prev.cloudDensity ?? 0.72,
      cloudZoomLevel: prev.cloudZoomLevel ?? 1.85,
      cloudDuration: prev.cloudDuration ?? 3.2,
      cloudTarget: prev.cloudTarget ?? 'highlight',
    }));
    if (enabled && loadedImg) {
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const handlePreviewCloudZoom = () => {
    if (!loadedImg) return;
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleColorPick = (nextHex: string) => {
    setColor(nextHex);
    setNoColorFill(false);
    const nextOp = opacity <= 0.01 ? 0.44 : opacity;
    if (opacity <= 0.01) setOpacity(nextOp);
    if (selectedId) {
      handleUpdateItem(selectedId, { color: nextHex, noColorFill: false, opacity: nextOp });
    }
  };

  const handleToggleTransparentFill = (nextNoColor: boolean) => {
    setNoColorFill(nextNoColor);
    const nextOp = nextNoColor ? 0 : opacity <= 0.01 ? 0.44 : opacity;
    setOpacity(nextOp);
    if (selectedId) {
      handleUpdateItem(selectedId, { noColorFill: nextNoColor, opacity: nextOp });
    }
  };

  const handleOpacityChange = (nextOp: number) => {
    setOpacity(nextOp);
    const isZero = nextOp <= 0.005;
    setNoColorFill(isZero);
    if (selectedId) {
      handleUpdateItem(selectedId, { opacity: nextOp, noColorFill: isZero });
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
      const result = await recordTimelineVideo(
        loadedImg,
        items,
        config,
        (pct, sec) => {
          setRecordingPct(pct);
          setCurrentTime(sec);
        },
        regionImages
      );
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
      <input
        ref={regionImgInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          if (selectedId) {
            void handleUploadRegionImage(selectedId, e.target.files?.[0]);
          }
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
                    regionImages: new Map(regionImages),
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.msSendToTimeline}</span>
            </button>
          )}

          {selectedItem && (selectedItem.type === 'region' || selectedItem.type === 'blotch') && (
            <button
              type="button"
              onClick={() => regionImgInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>
                {selectedItem.fillImageUrl
                  ? lang === 'ur'
                    ? 'ایریا امیج تبدیل کریں'
                    : 'Change Area Image'
                  : lang === 'ur'
                    ? 'سلیکٹڈ ایریے میں امیج لگائیں'
                    : 'Image Inside Area'}
              </span>
            </button>
          )}

          {loadedImg && (
            <button
              type="button"
              onClick={() => handleToggleCloudZoom(!config.cloudZoom)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.cloudZoom
                  ? 'text-sky-900 bg-sky-100 border-sky-300 hover:bg-sky-200/80'
                  : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Cloud className="w-3.5 h-3.5 text-sky-600" />
              <span>
                {lang === 'ur' ? 'بادلوں سے اوپر زوم' : 'Aerial Cloud Zoom'}
              </span>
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
                    {noColorFill ? (lang === 'ur' ? 'کوئی رنگ نہیں' : 'TRANSPARENT') : color}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* One-click Transparent / No Color Fill swatch */}
                  <button
                    type="button"
                    onClick={() => handleToggleTransparentFill(!noColorFill)}
                    title={lang === 'ur' ? 'ٹرانسپیرنٹ (کوئی رنگ نہیں)' : 'Transparent (No Color Fill)'}
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#ffffff_0%_50%)] bg-[length:8px_8px] ${
                      noColorFill
                        ? 'border-slate-900 scale-110 ring-1 ring-blue-500'
                        : 'border-white ring-1 ring-slate-300 hover:scale-105'
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5 text-slate-600" />
                  </button>

                  {HIGHLIGHT_SWATCHES.map((sw) => {
                    const isPicked = !noColorFill && color.toUpperCase() === sw.hex.toUpperCase();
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

              {/* Opacity (0% = Transparent, up to 95%) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="broll-opacity" className="font-medium text-slate-700">
                    {copy.brollOpacity}
                  </label>
                  <span className="font-mono tabular-nums text-slate-900 font-medium">
                    {noColorFill ? '0%' : `${Math.round(opacity * 100)}%`}
                  </span>
                </div>
                <input
                  id="broll-opacity"
                  type="range"
                  min={0}
                  max={95}
                  step={1}
                  value={noColorFill ? 0 : Math.round(opacity * 100)}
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

                  {/* Clipped Image Fill inside Selected Area (e.g., Flag inside Map Region) */}
                  {(selectedItem.type === 'region' || selectedItem.type === 'blotch') && (
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                          <ImageIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>
                            {lang === 'ur' ? 'سلیکٹڈ ایریے میں امیج' : 'Area Image Fill'}
                          </span>
                        </span>
                        {selectedItem.fillImageUrl && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRegionImage(selectedItem.id)}
                            className="text-[11px] font-medium text-red-600 hover:text-red-700 cursor-pointer whitespace-nowrap"
                          >
                            {lang === 'ur' ? 'ہٹائیں' : 'Remove'}
                          </button>
                        )}
                      </div>

                      {selectedItem.fillImageUrl ? (
                        <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200">
                          <img
                            src={selectedItem.fillImageUrl}
                            alt={selectedItem.fillImageName ?? 'Area fill'}
                            className="w-10 h-10 rounded object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-slate-800 truncate">
                              {selectedItem.fillImageName ?? 'Image'}
                            </p>
                            <button
                              type="button"
                              onClick={() => regionImgInputRef.current?.click()}
                              className="text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                            >
                              {lang === 'ur' ? 'امیج تبدیل کریں' : 'Replace image'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => regionImgInputRef.current?.click()}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 hover:border-blue-400 transition-colors cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {lang === 'ur'
                              ? 'اس ایریے میں امیج / پرچم لگائیں'
                              : 'Apply Image / Flag Inside Area'}
                          </span>
                        </button>
                      )}

                      {/* Transparent Color Fill Toggle (Pure Image vs Tinted Overlay) */}
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="text-[11px] font-medium text-slate-700">
                          {lang === 'ur'
                            ? 'ٹرانسپیرنٹ رنگ (صرف امیج دکھائیں)'
                            : 'Transparent Color (No Tint)'}
                        </span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedItem.noColorFill || selectedItem.opacity <= 0.005)}
                          onChange={(e) => handleToggleTransparentFill(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                        />
                      </label>

                      {selectedItem.fillImageUrl && (
                        <div className="space-y-2.5 pt-1 border-t border-slate-200/80">
                          {/* Fit Mode */}
                          <div className="space-y-1">
                            <span className="block text-[11px] font-medium text-slate-600">
                              {lang === 'ur' ? 'امیج فٹ' : 'Image Fit'}
                            </span>
                            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-200/70 rounded-md">
                              {(
                                [
                                  ['cover', lang === 'ur' ? 'فل کور' : 'Cover'],
                                  ['contain', lang === 'ur' ? 'مکمل فٹ' : 'Contain'],
                                  ['stretch', lang === 'ur' ? 'اسٹریچ' : 'Stretch'],
                                ] as [BRollFillImageFit, string][]
                              ).map(([fitMode, label]) => (
                                <button
                                  key={fitMode}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateItem(selectedItem.id, { fillImageFit: fitMode })
                                  }
                                  className={`px-1.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                    (selectedItem.fillImageFit ?? 'cover') === fitMode
                                      ? 'bg-white text-slate-900 shadow-2xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Image Opacity */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">
                                {lang === 'ur' ? 'امیج کی شفافیت' : 'Image Opacity'}
                              </span>
                              <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                                {Math.round((selectedItem.fillImageOpacity ?? 1) * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={10}
                              max={100}
                              step={1}
                              value={Math.round((selectedItem.fillImageOpacity ?? 1) * 100)}
                              onChange={(e) =>
                                handleUpdateItem(selectedItem.id, {
                                  fillImageOpacity: Number(e.target.value) / 100,
                                })
                              }
                              className="studio-slider"
                            />
                          </div>

                          {/* Image Blend */}
                          <div className="space-y-1">
                            <span className="block text-[11px] font-medium text-slate-600">
                              {lang === 'ur' ? 'امیج بلینڈ' : 'Image Blend'}
                            </span>
                            <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/70 rounded-md">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateItem(selectedItem.id, {
                                    fillImageBlend: 'source-over',
                                  })
                                }
                                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                  (selectedItem.fillImageBlend ?? 'source-over') === 'source-over'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {lang === 'ur' ? 'اصل رنگ' : 'Normal'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateItem(selectedItem.id, { fillImageBlend: 'multiply' })
                                }
                                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                  selectedItem.fillImageBlend === 'multiply'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {lang === 'ur' ? 'میپ کے ساتھ مکس' : 'Multiply'}
                              </button>
                            </div>
                          </div>

                          {/* Zoom & Position inside Area */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-600">
                                {lang === 'ur' ? 'امیج زوم' : 'Image Zoom'}
                              </span>
                              <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                                {Math.round((selectedItem.fillImageScale ?? 1) * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={50}
                              max={250}
                              step={5}
                              value={Math.round((selectedItem.fillImageScale ?? 1) * 100)}
                              onChange={(e) =>
                                handleUpdateItem(selectedItem.id, {
                                  fillImageScale: Number(e.target.value) / 100,
                                })
                              }
                              className="studio-slider"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-slate-600">X</span>
                                <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                                  {Math.round((selectedItem.fillImageOffsetX ?? 0) * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-50}
                                max={50}
                                step={1}
                                value={Math.round((selectedItem.fillImageOffsetX ?? 0) * 100)}
                                onChange={(e) =>
                                  handleUpdateItem(selectedItem.id, {
                                    fillImageOffsetX: Number(e.target.value) / 100,
                                  })
                                }
                                className="studio-slider"
                              />
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-slate-600">Y</span>
                                <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                                  {Math.round((selectedItem.fillImageOffsetY ?? 0) * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-50}
                                max={50}
                                step={1}
                                value={Math.round((selectedItem.fillImageOffsetY ?? 0) * 100)}
                                onChange={(e) =>
                                  handleUpdateItem(selectedItem.id, {
                                    fillImageOffsetY: Number(e.target.value) / 100,
                                  })
                                }
                                className="studio-slider"
                              />
                            </div>
                          </div>

                          {((selectedItem.fillImageScale ?? 1) !== 1 ||
                            (selectedItem.fillImageOffsetX ?? 0) !== 0 ||
                            (selectedItem.fillImageOffsetY ?? 0) !== 0) && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateItem(selectedItem.id, {
                                  fillImageScale: 1,
                                  fillImageOffsetX: 0,
                                  fillImageOffsetY: 0,
                                })
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{lang === 'ur' ? 'پوزیشن ری سیٹ کریں' : 'Reset Position'}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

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

              {/* Aerial Top-Down Cloud-Parting Zoom Controls */}
              <div className="p-3 rounded-xl border border-sky-200/80 bg-sky-50/50 space-y-3">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Cloud className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>
                      {lang === 'ur' ? 'بادلوں سے اوپر زوم' : 'Aerial Cloud Zoom'}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(config.cloudZoom)}
                    onChange={(e) => handleToggleCloudZoom(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer"
                  />
                </label>

                <p className="text-[11px] leading-relaxed text-slate-600">
                  {lang === 'ur'
                    ? 'اوپر سے ہلکے ریئلسٹک بادل سائیڈ پہ ہٹیں گے اور کیمرہ سموتھ زوم ہو کر آپ کے سلیکٹڈ ایریے پر جائے گا۔'
                    : 'Realistic soft clouds part smoothly to the sides as the camera dives down and zooms onto your focus area.'}
                </p>

                {config.cloudZoom && (
                  <div className="space-y-3 pt-2 border-t border-sky-200/70">
                    {/* Replay Preview Button */}
                    {loadedImg && (
                      <button
                        type="button"
                        onClick={handlePreviewCloudZoom}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-800 bg-white border border-sky-200 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>
                          {lang === 'ur' ? 'کلاؤڈ زوم پریویو چلائیں' : 'Replay Cloud Zoom'}
                        </span>
                      </button>
                    )}

                    {/* Cloud Style Preset */}
                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-slate-700">
                        {lang === 'ur' ? 'بادلوں کا انداز' : 'Cloud Atmosphere'}
                      </span>
                      <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-200/70 rounded-md">
                        {(
                          [
                            ['soft-white', lang === 'ur' ? 'ہلکے سفید' : 'Soft'],
                            ['golden-mist', lang === 'ur' ? 'سنہری دھند' : 'Golden'],
                            ['dramatic', lang === 'ur' ? 'گہرے بادل' : 'Dramatic'],
                          ] as [BRollCloudStyle, string][]
                        ).map(([styleId, label]) => (
                          <button
                            key={styleId}
                            type="button"
                            onClick={() => setConfig({ ...config, cloudStyle: styleId })}
                            className={`px-1.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                              (config.cloudStyle ?? 'soft-white') === styleId
                                ? 'bg-white text-slate-900 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Zoom Target */}
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-medium text-slate-700">
                        {lang === 'ur' ? 'زوم کہاں جائے' : 'Zoom Focus Target'}
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/70 rounded-md">
                        {(
                          [
                            ['highlight', lang === 'ur' ? 'ہائی لائٹ ایریا' : 'Highlight Area'],
                            ['center', lang === 'ur' ? 'امیج کا مرکز' : 'Image Center'],
                          ] as [BRollCloudTarget, string][]
                        ).map(([tgt, label]) => (
                          <button
                            key={tgt}
                            type="button"
                            onClick={() =>
                              setConfig({
                                ...config,
                                cloudTarget: tgt,
                                cloudTargetItemId: tgt === 'center' ? null : config.cloudTargetItemId,
                              })
                            }
                            className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                              (config.cloudTarget ?? 'highlight') === tgt
                                ? 'bg-white text-slate-900 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {selectedItem && (config.cloudTarget ?? 'highlight') === 'highlight' && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfig({
                              ...config,
                              cloudTarget: 'highlight',
                              cloudTargetItemId: selectedItem.id,
                            });
                            handlePreviewCloudZoom();
                          }}
                          className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                            config.cloudTargetItemId === selectedItem.id
                              ? 'border-sky-500 bg-sky-100/80 text-sky-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Crosshair className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {lang === 'ur'
                              ? `اس پر زوم کریں: ${selectedItem.label}`
                              : `Focus on: ${selectedItem.label}`}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Zoom Magnification */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">
                          {lang === 'ur' ? 'زوم کی گہرائی' : 'Zoom Depth'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {(config.cloudZoomLevel ?? 1.85).toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={120}
                        max={280}
                        step={5}
                        value={Math.round((config.cloudZoomLevel ?? 1.85) * 100)}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            cloudZoomLevel: Number(e.target.value) / 100,
                          })
                        }
                        className="studio-slider"
                      />
                    </div>

                    {/* Cloud Density / Softness */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">
                          {lang === 'ur' ? 'بادلوں کی شدت' : 'Cloud Density'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {Math.round((config.cloudDensity ?? 0.72) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={100}
                        step={2}
                        value={Math.round((config.cloudDensity ?? 0.72) * 100)}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            cloudDensity: Number(e.target.value) / 100,
                          })
                        }
                        className="studio-slider"
                      />
                    </div>

                    {/* Fly-Through Duration */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">
                          {lang === 'ur' ? 'بادل ہٹنے کا دورانیہ' : 'Cloud Dive Duration'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {(config.cloudDuration ?? 3.2).toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={Math.round(Math.min(60, config.duration * 10))}
                        step={1}
                        value={Math.round(
                          Math.min(config.duration, config.cloudDuration ?? 3.2) * 10
                        )}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            cloudDuration: Number(e.target.value) / 10,
                          })
                        }
                        className="studio-slider"
                      />
                    </div>
                  </div>
                )}
              </div>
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
                onUndoLast={() => {
                  setItems((prev) => {
                    const removed = prev[prev.length - 1];
                    if (removed) {
                      const prevUrl = regionImgUrlsRef.current.get(removed.id);
                      if (prevUrl) {
                        URL.revokeObjectURL(prevUrl);
                        regionImgUrlsRef.current.delete(removed.id);
                      }
                      setRegionImages((imgMap) => {
                        if (!imgMap.has(removed.id)) return imgMap;
                        const next = new Map(imgMap);
                        next.delete(removed.id);
                        return next;
                      });
                    }
                    return prev.slice(0, -1);
                  });
                }}
                onClearAll={() => {
                  clearAllRegionImages();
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
