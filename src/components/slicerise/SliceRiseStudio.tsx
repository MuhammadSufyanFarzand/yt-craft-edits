import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Lasso,
  Layers,
  Loader2,
  MousePointerClick,
  Move,
  Pause,
  PenTool,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Scan,
  Scissors,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import {
  BgColorPreset,
  DEFAULT_SETTINGS,
  loadImageElement,
  processCartoonImage,
} from '../../lib/bgRemover';
import { CopySet, Lang } from '../../lib/i18n';
import {
  computeActiveTargetRect,
  createFreehandCutFromPoints,
  createLineCutFromPoints,
  CutHandleHit,
  DraftSelectionShape,
  evalCutAtX,
  exportSliceSnapshotPng,
  generateAutoCutLines,
  getCutAngleDeg,
  getCutMidY,
  getSliceCanvasSize,
  hitTestManualCut,
  IsolatedSceneLayers,
  isolateObjectFromScene,
  recordSliceRiseVideo,
  renderSliceRiseFrame,
  shiftCutMidY,
  SliceVideoExportResult,
  tiltCutToAngle,
} from '../../lib/sliceriseEngine';
import { getSliceSampleImage, SLICE_SAMPLES } from '../../lib/sliceriseSamples';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  AutoCutShape,
  CustomCutLine,
  CutPoint,
  DEFAULT_SLICE_CONFIG,
  DUST_COLOR_SWATCHES,
  makeLinearCut,
  ObjectSelectTool,
  SLICE_GRADIENTS,
  SLICE_PRESETS,
  SliceAnimStyle,
  SliceAspect,
  SliceBgMode,
  SliceEasing,
  SliceEffectsConfig,
  SliceOrder,
  SlicePresetDef,
  SliceRiseConfig,
} from '../../types/slicerise';

type WizardStep = 'select' | 'move' | 'slice' | 'play';

import { MasterClipDraft } from '../../types/masterStudio';

interface SliceRiseStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const QUICK_SLICE_COUNTS = [2, 5, 12, 25, 35];
const DURATION_OPTIONS = [4, 6, 8, 10, 12];

export function SliceRiseStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: SliceRiseStudioProps) {
  const [config, setConfig] = useState<SliceRiseConfig>(DEFAULT_SLICE_CONFIG);
  const [step, setStep] = useState<WizardStep>('select');
  const [activeSampleId, setActiveSampleId] = useState<string | null>('city-skyline');
  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);

  // Playback state — starts assembled in Step 1 so user can cleanly see & pick any building
  const [currentTime, setCurrentTime] = useState<number>(3.2);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);
  const [renderTick, setRenderTick] = useState<number>(0);

  // Step 1: Object Selection live draft (Lasso / Box)
  const [draftSelection, setDraftSelection] = useState<DraftSelectionShape | null>(null);
  const draftSelectionRef = useRef<DraftSelectionShape | null>(null);

  // Step 2: Direct Canvas Move drag state
  const [isDraggingObj, setIsDraggingObj] = useState(false);
  const moveDragRef = useRef<{
    startPx: number;
    startPy: number;
    origOffX: number;
    origOffY: number;
  } | null>(null);

  // Step 3: Custom Cut drawing & optional handle dragging (zero persistent lines when idle)
  const [hoveredCutIdx, setHoveredCutIdx] = useState<number | null>(null);
  const [draftCutPoints, setDraftCutPoints] = useState<CutPoint[] | null>(null);
  const draftPointsRef = useRef<CutPoint[] | null>(null);
  const dragHandleRef = useRef<{
    hit: CutHandleHit;
    startYFrac: number;
    origCut: CustomCutLine;
  } | null>(null);

  // Timeline scrubbing / bar drag
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [barDrag, setBarDrag] = useState<{
    mode: 'move' | 'start' | 'end';
    originX: number;
    origStart: number;
    origDur: number;
    trackW: number;
  } | null>(null);

  // Export state
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<SliceVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const objInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const bgUrlRef = useRef<string | null>(null);

  const { width: canvasW, height: canvasH } = getSliceCanvasSize(config.aspect);

  // Resolve active raw image (uploaded or built-in sample)
  const rawSourceImg: HTMLImageElement = useMemo(() => {
    if (uploadedImg) return uploadedImg;
    return getSliceSampleImage(activeSampleId ?? 'city-skyline');
  }, [uploadedImg, activeSampleId]);

  // Trigger clean re-render when sample/uploaded image finishes decoding
  useEffect(() => {
    if (rawSourceImg.complete && rawSourceImg.naturalWidth > 0) return;
    const onLoad = () => setRenderTick((n) => n + 1);
    rawSourceImg.addEventListener('load', onLoad);
    return () => rawSourceImg.removeEventListener('load', onLoad);
  }, [rawSourceImg]);

  // Optional Whole-Image Background Removal (user can toggle ON or OFF anytime!)
  const effectiveSource: HTMLImageElement | HTMLCanvasElement = useMemo(() => {
    if (!config.autoRemoveObjectBg) return rawSourceImg;
    if (!rawSourceImg.complete || rawSourceImg.naturalWidth === 0) return rawSourceImg;
    try {
      const res = processCartoonImage(rawSourceImg, {
        ...DEFAULT_SETTINGS,
        colorPreset: config.bgRemovePreset,
        customHex: config.bgRemoveCustomHex,
        tolerance: config.bgRemoveTolerance,
        autoCrop: true,
        cropPadding: 6,
      });
      return res.canvas;
    } catch {
      return rawSourceImg;
    }
  }, [
    rawSourceImg,
    renderTick,
    config.autoRemoveObjectBg,
    config.bgRemovePreset,
    config.bgRemoveCustomHex,
    config.bgRemoveTolerance,
  ]);

  // Isolate ONE specific building / object from the scene
  const isolatedLayers: IsolatedSceneLayers | null = useMemo(() => {
    if (!config.objectSelection) return null;
    if (
      effectiveSource instanceof HTMLImageElement &&
      (!effectiveSource.complete || effectiveSource.naturalWidth === 0)
    ) {
      return null;
    }
    return isolateObjectFromScene(effectiveSource, config.objectSelection);
  }, [effectiveSource, config.objectSelection]);

  useEffect(() => {
    const t = setTimeout(() => setRenderTick((n) => n + 1), 120);
    return () => {
      clearTimeout(t);
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (bgUrlRef.current) URL.revokeObjectURL(bgUrlRef.current);
    };
  }, []);

  // Playback loop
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

    renderSliceRiseFrame(ctx, canvasW, canvasH, effectiveSource, config, currentTime, {
      isRecording: isPlaying,
      bgImage,
      isolatedLayers,
      // Show subtle selection brackets ONLY in Step 1 (Select) or Step 2 (Move) when paused; NEVER in Slice/Play/Export!
      showSelectionHighlight: (step === 'select' || step === 'move') && !isPlaying,
      draftSelectionShape: draftSelection,
      hoveredCutIndex: step === 'slice' ? hoveredCutIdx : null,
      draftCutPoints: step === 'slice' ? draftCutPoints : null,
    });
  }, [
    effectiveSource,
    isolatedLayers,
    config,
    currentTime,
    canvasW,
    canvasH,
    isPlaying,
    bgImage,
    step,
    draftSelection,
    hoveredCutIdx,
    draftCutPoints,
    renderTick,
  ]);

  const updateConfig = (patch: Partial<SliceRiseConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const updateEffects = (patch: Partial<SliceEffectsConfig>) => {
    setConfig((prev) => ({
      ...prev,
      effects: { ...prev.effects, ...patch },
    }));
  };

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(config.duration, Number(sec.toFixed(2))));
    setIsPlaying(false);
    setCurrentTime(clamped);
  };

  const showAssembledView = () => {
    seekTo(Math.min(config.duration, config.startDelay + config.riseDuration + 0.15));
  };

  const goToStep = (next: WizardStep) => {
    setStep(next);
    if (next === 'select' || next === 'move' || next === 'slice') {
      showAssembledView();
    } else if (next === 'play') {
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const applyPreset = (preset: SlicePresetDef) => {
    setConfig((prev) => ({
      ...prev,
      ...preset.patch,
      effects: preset.effectsPatch ? { ...prev.effects, ...preset.effectsPatch } : prev.effects,
    }));
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const detectTransparentCorners = (img: HTMLImageElement): boolean => {
    try {
      const c = document.createElement('canvas');
      c.width = 24;
      c.height = 24;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(img, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      const corners = [0, 23, 23 * 24, 23 * 24 + 23];
      let transparentCorners = 0;
      for (const idx of corners) {
        if (d[idx * 4 + 3] < 30) transparentCorners++;
      }
      return transparentCorners >= 2;
    } catch {
      return false;
    }
  };

  const handleUploadObject = (file: File | undefined) => {
    if (!file) return;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    loadImageElement(url).then((img) => {
      const nw = img.naturalWidth || img.width || 1920;
      const nh = img.naturalHeight || img.height || 1080;
      const detectedAspect: SliceAspect = nh > nw ? '9:16' : '16:9';
      const isTransparentCutout = detectTransparentCorners(img);

      setUploadedImg(img);
      setUploadedName(file.name);
      setActiveSampleId(null);
      updateConfig({
        aspect: detectedAspect,
        fullFrameFit: !isTransparentCutout,
        autoRemoveObjectBg: false,
        bgRemovePreset: 'auto',
        showGroundShadow: isTransparentCutout,
        objectSelection: null,
        keepRestOfScene: true,
        selectedOffsetX: 0,
        selectedOffsetY: 0,
        selectedScale: 1,
      });
      setStep('select');
      showAssembledView();
    });
  };

  const handleUploadBg = (file: File | undefined) => {
    if (!file) return;
    if (bgUrlRef.current) URL.revokeObjectURL(bgUrlRef.current);
    const url = URL.createObjectURL(file);
    bgUrlRef.current = url;
    loadImageElement(url).then((img) => {
      setBgImage(img);
      updateConfig({ bgMode: 'image' });
    });
  };

  const handleSelectSample = (sampleId: string) => {
    setUploadedImg(null);
    setUploadedName(null);
    setActiveSampleId(sampleId);
    if (sampleId === 'city-skyline') {
      updateConfig({
        aspect: '16:9',
        fullFrameFit: false,
        autoRemoveObjectBg: true,
        bgRemovePreset: 'auto',
        showGroundShadow: true,
        objectSelection: { type: 'click', nx: 0.39, ny: 0.52 },
        keepRestOfScene: true,
        selectedOffsetX: 0,
        selectedOffsetY: 0,
        selectedScale: 1,
      });
      setStep('select');
      showAssembledView();
    } else {
      updateConfig({
        aspect: '9:16',
        fullFrameFit: false,
        autoRemoveObjectBg: false,
        showGroundShadow: true,
        objectSelection: null,
        selectedOffsetX: 0,
        selectedOffsetY: 0,
        selectedScale: 1,
      });
      setStep('slice');
      showAssembledView();
    }
  };

  // Canvas pointer coordinate helpers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvasW;
    const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvasH;
    return { px, py };
  };

  const getActiveRectsNow = () => {
    const srcW =
      effectiveSource instanceof HTMLImageElement
        ? effectiveSource.naturalWidth || effectiveSource.width || 900
        : effectiveSource.width;
    const srcH =
      effectiveSource instanceof HTMLImageElement
        ? effectiveSource.naturalHeight || effectiveSource.height || 1200
        : effectiveSource.height;
    return computeActiveTargetRect(canvasW, canvasH, srcW, srcH, config, isolatedLayers);
  };

  const toNormalizedObjectPoint = (
    px: number,
    py: number,
    objRect: { x: number; y: number; w: number; h: number }
  ): CutPoint => ({
    x: Math.max(-0.08, Math.min(1.08, (px - objRect.x) / Math.max(1, objRect.w))),
    y: Math.max(0.03, Math.min(0.97, (py - objRect.y) / Math.max(1, objRect.h))),
  });

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (recordingPct !== null) return;
    const pt = getCanvasPoint(e);
    if (!pt) return;
    const { sceneRect, targetRect: objRect } = getActiveRectsNow();
    const s = Math.min(canvasW, canvasH) / 1080;

    // STEP 1: SELECT OBJECT (Click / Lasso / Box)
    if (step === 'select') {
      const fullSceneW =
        effectiveSource instanceof HTMLImageElement
          ? effectiveSource.naturalWidth || effectiveSource.width || 900
          : effectiveSource.width;
      const fullSceneH =
        effectiveSource instanceof HTMLImageElement
          ? effectiveSource.naturalHeight || effectiveSource.height || 1200
          : effectiveSource.height;
      const { sceneRect: fullRect } = computeActiveTargetRect(
        canvasW,
        canvasH,
        fullSceneW,
        fullSceneH,
        { ...config, keepRestOfScene: true },
        isolatedLayers
      );
      const refRect = config.keepRestOfScene ? sceneRect : fullRect;
      const nx = (pt.px - refRect.x) / Math.max(1, refRect.w);
      const ny = (pt.py - refRect.y) / Math.max(1, refRect.h);
      if (nx < -0.05 || nx > 1.05 || ny < -0.05 || ny > 1.05) return;

      const cnx = Math.max(0, Math.min(1, nx));
      const cny = Math.max(0, Math.min(1, ny));

      if (config.selectTool === 'click') {
        const test = isolateObjectFromScene(effectiveSource, { type: 'click', nx: cnx, ny: cny });
        if (test) {
          updateConfig({
            objectSelection: { type: 'click', nx: cnx, ny: cny },
            selectedOffsetX: 0,
            selectedOffsetY: 0,
            selectedScale: 1,
          });
          showAssembledView();
        }
        return;
      }

      if (config.selectTool === 'box') {
        const shape: DraftSelectionShape = {
          type: 'box',
          x0: cnx,
          y0: cny,
          x1: cnx,
          y1: cny,
        };
        draftSelectionRef.current = shape;
        setDraftSelection(shape);
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }

      const shape: DraftSelectionShape = {
        type: 'lasso',
        points: [{ x: cnx, y: cny }],
      };
      draftSelectionRef.current = shape;
      setDraftSelection(shape);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // STEP 2: MOVE & POSITION OBJECT DIRECTLY ON CANVAS
    if (step === 'move') {
      moveDragRef.current = {
        startPx: pt.px,
        startPy: pt.py,
        origOffX: config.selectedOffsetX,
        origOffY: config.selectedOffsetY,
      };
      setIsDraggingObj(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // STEP 3: CUSTOM ANGLED / FREEHAND SLICE ON THE SELECTED OBJECT
    if (step === 'slice' && config.cutMode === 'manual') {
      if (config.showCutGuides) {
        const hit = hitTestManualCut(pt.px, pt.py, objRect, config.manualCuts, s);
        if (hit) {
          dragHandleRef.current = {
            hit,
            startYFrac: Math.max(
              0.03,
              Math.min(0.97, (pt.py - objRect.y) / Math.max(1, objRect.h))
            ),
            origCut: config.manualCuts[hit.cutIndex],
          };
          setHoveredCutIdx(hit.cutIndex);
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
      }

      if (pt.py >= objRect.y - 30 && pt.py <= objRect.y + objRect.h + 30) {
        const startNorm = toNormalizedObjectPoint(pt.px, pt.py, objRect);
        const initialPts = [startNorm, startNorm];
        draftPointsRef.current = initialPts;
        setDraftCutPoints(initialPts);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (!pt) return;
    const { sceneRect, targetRect: objRect } = getActiveRectsNow();
    const s = Math.min(canvasW, canvasH) / 1080;

    // Step 1: Dragging Lasso or Box selection
    if (step === 'select' && draftSelectionRef.current) {
      const nx = Math.max(0, Math.min(1, (pt.px - sceneRect.x) / Math.max(1, sceneRect.w)));
      const ny = Math.max(0, Math.min(1, (pt.py - sceneRect.y) / Math.max(1, sceneRect.h)));
      if (draftSelectionRef.current.type === 'box') {
        const next: DraftSelectionShape = {
          ...draftSelectionRef.current,
          x1: nx,
          y1: ny,
        };
        draftSelectionRef.current = next;
        setDraftSelection(next);
      } else {
        const pts = draftSelectionRef.current.points;
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(nx - last.x, ny - last.y) > 0.012) {
          const next: DraftSelectionShape = {
            type: 'lasso',
            points: [...pts, { x: nx, y: ny }],
          };
          draftSelectionRef.current = next;
          setDraftSelection(next);
        }
      }
      return;
    }

    // Step 2: Dragging Selected Object smoothly on canvas
    if (step === 'move' && moveDragRef.current) {
      const { startPx, startPy, origOffX, origOffY } = moveDragRef.current;
      const dxNorm = (pt.px - startPx) / Math.max(1, canvasW);
      const dyNorm = (pt.py - startPy) / Math.max(1, canvasH);
      updateConfig({
        selectedOffsetX: Number(Math.max(-0.45, Math.min(0.45, origOffX + dxNorm)).toFixed(3)),
        selectedOffsetY: Number(Math.max(-0.45, Math.min(0.45, origOffY + dyNorm)).toFixed(3)),
      });
      return;
    }

    // Step 3: Custom Cut dragging
    if (step !== 'slice' || config.cutMode !== 'manual') return;

    if (dragHandleRef.current) {
      const { hit, startYFrac, origCut } = dragHandleRef.current;
      const curY = Math.max(0.03, Math.min(0.97, (pt.py - objRect.y) / Math.max(1, objRect.h)));
      const dy = curY - startYFrac;

      let updated: CustomCutLine;
      if (hit.part === 'body') {
        updated = shiftCutMidY(origCut, getCutMidY(origCut) + dy);
      } else if (hit.part === 'left') {
        const yR = evalCutAtX(origCut, 1);
        updated = {
          ...origCut,
          points: origCut.points.map((p) => ({
            x: p.x,
            y: Math.max(0.03, Math.min(0.97, Number((p.y + dy * (1 - p.x)).toFixed(4)))),
          })),
        };
        if (updated.points.length === 2) updated = makeLinearCut(origCut.id, curY, yR);
      } else {
        const yL = evalCutAtX(origCut, 0);
        updated = {
          ...origCut,
          points: origCut.points.map((p) => ({
            x: p.x,
            y: Math.max(0.03, Math.min(0.97, Number((p.y + dy * p.x).toFixed(4)))),
          })),
        };
        if (updated.points.length === 2) updated = makeLinearCut(origCut.id, yL, curY);
      }

      const next = [...config.manualCuts];
      next[hit.cutIndex] = updated;
      updateConfig({ manualCuts: next });
      return;
    }

    if (draftPointsRef.current) {
      const curNorm = toNormalizedObjectPoint(pt.px, pt.py, objRect);
      let nextDraft: CutPoint[];
      if (config.manualCutTool === 'line') {
        nextDraft = [draftPointsRef.current[0], curNorm];
      } else {
        const prev = draftPointsRef.current[draftPointsRef.current.length - 1];
        if (Math.hypot(curNorm.x - prev.x, curNorm.y - prev.y) > 0.015) {
          nextDraft = [...draftPointsRef.current, curNorm];
        } else {
          return;
        }
      }
      draftPointsRef.current = nextDraft;
      setDraftCutPoints(nextDraft);
      return;
    }

    if (config.showCutGuides) {
      const hit = hitTestManualCut(pt.px, pt.py, objRect, config.manualCuts, s);
      const found = hit ? hit.cutIndex : null;
      if (found !== hoveredCutIdx) setHoveredCutIdx(found);
    } else if (hoveredCutIdx !== null) {
      setHoveredCutIdx(null);
    }
  };

  const handleCanvasPointerUp = () => {
    // Commit Step 1 Selection
    if (draftSelectionRef.current) {
      const sel = draftSelectionRef.current;
      draftSelectionRef.current = null;
      setDraftSelection(null);

      if (sel.type === 'box') {
        if (Math.abs(sel.x1 - sel.x0) > 0.025 && Math.abs(sel.y1 - sel.y0) > 0.025) {
          const test = isolateObjectFromScene(effectiveSource, sel);
          if (test) {
            updateConfig({
              objectSelection: sel,
              selectedOffsetX: 0,
              selectedOffsetY: 0,
              selectedScale: 1,
            });
            showAssembledView();
          }
        }
      } else if (sel.points.length >= 4) {
        const test = isolateObjectFromScene(effectiveSource, sel);
        if (test) {
          updateConfig({
            objectSelection: sel,
            selectedOffsetX: 0,
            selectedOffsetY: 0,
            selectedScale: 1,
          });
          showAssembledView();
        }
      }
      return;
    }

    // Commit Step 2 Move drag
    if (moveDragRef.current) {
      moveDragRef.current = null;
      setIsDraggingObj(false);
      return;
    }

    // Commit Step 3 Cut handle or new slash/freehand cut
    if (dragHandleRef.current) {
      dragHandleRef.current = null;
      if (!config.showCutGuides) setHoveredCutIdx(null);
      return;
    }

    const pts = draftPointsRef.current;
    draftPointsRef.current = null;
    setDraftCutPoints(null);

    if (pts && pts.length >= 2) {
      const id = `cut-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const newCut =
        config.manualCutTool === 'freehand' && pts.length > 3
          ? createFreehandCutFromPoints(pts, id)
          : createLineCutFromPoints(pts[0], pts[pts.length - 1], id);

      const nextCuts = [...config.manualCuts, newCut].sort(
        (a, b) => getCutMidY(a) - getCutMidY(b)
      );
      updateConfig({ manualCuts: nextCuts });
    }
  };

  // Timeline scrub & cascade bar drag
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

    if (barDrag.mode === 'move') {
      const nextStart = Math.max(
        0,
        Math.min(config.duration - barDrag.origDur, barDrag.origStart + deltaSec)
      );
      updateConfig({ startDelay: Number(nextStart.toFixed(2)) });
    } else if (barDrag.mode === 'start') {
      const endFixed = barDrag.origStart + barDrag.origDur;
      const nextStart = Math.max(0, Math.min(endFixed - 0.35, barDrag.origStart + deltaSec));
      updateConfig({
        startDelay: Number(nextStart.toFixed(2)),
        riseDuration: Number(Math.max(0.35, endFixed - nextStart).toFixed(2)),
      });
    } else {
      const nextDur = Math.max(
        0.35,
        Math.min(config.duration - barDrag.origStart, barDrag.origDur + deltaSec)
      );
      updateConfig({ riseDuration: Number(nextDur.toFixed(2)) });
    }
  };

  const handleExportPng = async () => {
    try {
      const res = await exportSliceSnapshotPng(
        effectiveSource,
        config,
        currentTime,
        bgImage,
        isolatedLayers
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
      const res = await recordSliceRiseVideo(
        effectiveSource,
        config,
        bgImage,
        (pct, sec) => {
          setRecordingPct(pct);
          setCurrentTime(sec);
        },
        isolatedLayers
      );
      setRecordingPct(null);
      setRecordedVideo(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setRecordingPct(null);
      setRecordError(err instanceof Error ? err.message : 'Failed to export slice animation');
    }
  };

  const playheadPct =
    config.duration > 0 ? Math.min(100, Math.max(0, (currentTime / config.duration) * 100)) : 0;
  const riseStartPct = (config.startDelay / Math.max(0.1, config.duration)) * 100;
  const riseWidthPct = Math.min(
    100 - riseStartPct,
    (config.riseDuration / Math.max(0.1, config.duration)) * 100
  );
  const ticks: number[] = [];
  for (let t = 0; t <= Math.ceil(config.duration); t += 1) ticks.push(t);

  const activePiecesCount =
    config.cutMode === 'manual' ? config.manualCuts.length + 1 : config.sliceCount;

  const canvasCursorClass =
    step === 'select'
      ? 'cursor-crosshair'
      : step === 'move'
      ? isDraggingObj
        ? 'cursor-grabbing'
        : 'cursor-grab'
      : step === 'slice' && config.cutMode === 'manual'
      ? 'cursor-crosshair'
      : 'cursor-default';

  const activeStageHint =
    step === 'select'
      ? config.selectTool === 'click'
        ? copy.srSelectHintClick
        : config.selectTool === 'lasso'
        ? copy.srSelectHintLasso
        : copy.srSelectHintBox
      : step === 'move'
      ? copy.srMoveHint
      : step === 'slice'
      ? config.cutMode === 'manual'
        ? copy.srManualCutHint
        : copy.srAutoSliceHint
      : copy.srAutoSliceHint;

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[780px] lg:h-[880px]">
      <input
        ref={objInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadObject(e.target.files?.[0]);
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

      {/* Minimal Top Studio Bar: Upload + Quick Samples + Export */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => objInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>{copy.srUploadObject}</span>
          </button>

          {uploadedName && (
            <span className="text-xs font-medium text-slate-600 truncate max-w-[160px]">
              {uploadedName}
            </span>
          )}

          {/* 2 Auto-Fit Formats: YouTube Video (16:9) or YouTube Shorts (9:16) */}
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

          {/* Built-in Samples */}
          <div className="hidden xl:flex items-center gap-1 ps-2 border-s border-slate-200">
            {SLICE_SAMPLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSample(s.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeSampleId === s.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {lang === 'ur' ? s.nameUr : s.nameEn}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && effectiveSource && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: uploadedName || 'Slice-Rise Building',
                  toolId: 'slice-rise',
                  duration: config.duration,
                  defaultTransparentBg: true,
                  defaultScale: 0.85,
                  payload: {
                    kind: 'slice-rise',
                    config: {
                      ...config,
                      effects: { ...config.effects },
                      manualCuts: config.manualCuts.map((c) => ({
                        ...c,
                        points: c.points.map((p) => ({ ...p })),
                      })),
                    },
                    sourceImg: effectiveSource,
                    bgImage,
                    isolatedLayers,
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
        {/* Left Control Rail — Exactly 4 Simple Steps (Select -> Move -> Slice -> Play) */}
        <aside className="w-full lg:w-[336px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* 4-Step Progress Bar */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-4 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['select', copy.srStep1Short],
                  ['move', copy.srStep2Short],
                  ['slice', copy.srStep3Short],
                  ['play', copy.srStep4Short],
                ] as [WizardStep, string][]
              ).map(([sid, label]) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() => goToStep(sid)}
                  className={`px-1.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                    step === sid
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Step Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* ==================== STEP 1: SELECT OBJECT ==================== */}
            {step === 'select' && (
              <section className="space-y-4">
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.srStep2SelectTitle}
                  </span>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['click', copy.srToolMagicClick, MousePointerClick],
                        ['lasso', copy.srToolLasso, Lasso],
                        ['box', copy.srToolBox, Scan],
                      ] as [ObjectSelectTool, string, React.FC<{ className?: string }>][]
                    ).map(([toolId, lbl, Icon]) => (
                      <button
                        key={toolId}
                        type="button"
                        onClick={() => updateConfig({ selectTool: toolId })}
                        className={`inline-flex flex-col items-center justify-center gap-1 px-2 py-2 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                          config.selectTool === toolId
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="truncate max-w-full">{lbl}</span>
                      </button>
                    ))}
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {config.selectTool === 'click'
                      ? copy.srSelectHintClick
                      : config.selectTool === 'lasso'
                      ? copy.srSelectHintLasso
                      : copy.srSelectHintBox}
                  </p>

                  {/* Current Selection Status */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-medium text-slate-800 truncate">
                      {isolatedLayers ? copy.srSelectedReady : copy.srWholeSceneActive}
                    </span>
                    {isolatedLayers && (
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig({
                            objectSelection: null,
                            selectedOffsetX: 0,
                            selectedOffsetY: 0,
                            selectedScale: 1,
                          })
                        }
                        className="text-[11px] font-semibold text-blue-600 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {copy.srClearSelection}
                      </button>
                    )}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Optional Background Removal (ON / OFF as user wants) */}
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                  <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900 cursor-pointer">
                    <span>{copy.srOptionalBgLabel}</span>
                    <input
                      type="checkbox"
                      checked={config.autoRemoveObjectBg}
                      onChange={(e) => updateConfig({ autoRemoveObjectBg: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                  </label>

                  {config.autoRemoveObjectBg && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['auto', copy.colorAuto],
                            ['white', copy.colorWhite],
                            ['green', copy.colorGreen],
                            ['blue', copy.colorBlue],
                            ['red', copy.colorRed],
                            ['custom', copy.colorCustom],
                          ] as [BgColorPreset, string][]
                        ).map(([preset, lbl]) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateConfig({ bgRemovePreset: preset })}
                            className={`px-2 py-1 text-[11px] font-medium rounded-md border truncate cursor-pointer ${
                              config.bgRemovePreset === preset
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      {config.bgRemovePreset === 'custom' && (
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={config.bgRemoveCustomHex}
                            onChange={(e) => updateConfig({ bgRemoveCustomHex: e.target.value })}
                            className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                          />
                          <span className="text-[11px] font-mono text-slate-600">
                            {config.bgRemoveCustomHex}
                          </span>
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">{copy.colorTolerance}</span>
                          <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                            {config.bgRemoveTolerance}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={8}
                          max={92}
                          step={2}
                          value={config.bgRemoveTolerance}
                          onChange={(e) =>
                            updateConfig({ bgRemoveTolerance: Number(e.target.value) })
                          }
                          className="studio-slider"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Optional Shadow Toggle (ON / OFF as user wants) */}
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                  <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900 cursor-pointer">
                    <span>{copy.srOptionalShadowLabel}</span>
                    <input
                      type="checkbox"
                      checked={config.showGroundShadow}
                      onChange={(e) => updateConfig({ showGroundShadow: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                  </label>
                </div>
              </section>
            )}

            {/* ==================== STEP 2: MOVE & SETUP ==================== */}
            {step === 'move' && (
              <section className="space-y-4">
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-blue-50/60 border border-blue-200/80 text-[11px] text-blue-950 leading-relaxed">
                  <Move className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>{copy.srMoveHint}</span>
                </div>

                {/* Move & Resize Controls */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.srSelectedSize}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig({
                          selectedOffsetX: 0,
                          selectedOffsetY: 0,
                          selectedScale: 1,
                        })
                      }
                      className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      {copy.srResetPos}
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.srObjectScale}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {Math.round(config.selectedScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={45}
                      max={160}
                      step={2}
                      value={Math.round(config.selectedScale * 100)}
                      onChange={(e) =>
                        updateConfig({ selectedScale: Number(e.target.value) / 100 })
                      }
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.srMoveOffsetX}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {Math.round(config.selectedOffsetX * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={Math.round(config.selectedOffsetX * 100)}
                      onChange={(e) =>
                        updateConfig({ selectedOffsetX: Number(e.target.value) / 100 })
                      }
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.srMoveOffsetY}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {Math.round(config.selectedOffsetY * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={Math.round(config.selectedOffsetY * 100)}
                      onChange={(e) =>
                        updateConfig({ selectedOffsetY: Number(e.target.value) / 100 })
                      }
                      className="studio-slider"
                    />
                  </div>
                </div>

                {/* Keep Other Buildings vs Solo Selected */}
                {isolatedLayers && (
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                      <input
                        type="radio"
                        name="step2RestMode"
                        checked={config.keepRestOfScene}
                        onChange={() => updateConfig({ keepRestOfScene: true })}
                        className="w-3.5 h-3.5 text-blue-600 cursor-pointer"
                      />
                      <span>{copy.srKeepRestScene}</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                      <input
                        type="radio"
                        name="step2RestMode"
                        checked={!config.keepRestOfScene}
                        onChange={() => updateConfig({ keepRestOfScene: false })}
                        className="w-3.5 h-3.5 text-blue-600 cursor-pointer"
                      />
                      <span>{copy.srSoloSelected}</span>
                    </label>
                  </div>
                )}

                {/* Quick Optional Toggles: Remove BG + Shadow */}
                <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                  <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                    <span>{copy.srOptionalBgLabel}</span>
                    <input
                      type="checkbox"
                      checked={config.autoRemoveObjectBg}
                      onChange={(e) => updateConfig({ autoRemoveObjectBg: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                    <span>{copy.srOptionalShadowLabel}</span>
                    <input
                      type="checkbox"
                      checked={config.showGroundShadow}
                      onChange={(e) => updateConfig({ showGroundShadow: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                  </label>
                </div>

                {/* Video Style (YouTube Video 16:9 vs YouTube Shorts 9:16) & Scene Background */}
                <div className="space-y-2.5">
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

                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowBgModeTitle}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['transparent', copy.frBgTransparentShort],
                        ['gradient', copy.flowBgGradient],
                        ['solid', copy.flowBgSolid],
                        ['chroma', copy.colorGreen],
                        ['image', copy.flowBgImage],
                      ] as [SliceBgMode, string][]
                    ).map(([mode, lbl]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          if (mode === 'image' && !bgImage) {
                            bgInputRef.current?.click();
                          } else {
                            updateConfig({ bgMode: mode });
                          }
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer ${
                          config.bgMode === mode
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  {config.bgMode === 'gradient' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {SLICE_GRADIENTS.map((g) => (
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
                            className="w-3.5 h-3.5 rounded-full shrink-0"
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
                </div>
              </section>
            )}

            {/* ==================== STEP 3: SLICE (AUTO OR CUSTOM) ==================== */}
            {step === 'slice' && (
              <section className="space-y-4">
                {/* Auto Slice vs Custom Cut Toggle */}
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => updateConfig({ cutMode: 'auto' })}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      config.cutMode === 'auto'
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{copy.srAutoSlices}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateConfig({ cutMode: 'manual' })}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      config.cutMode === 'manual'
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{copy.srManualCut}</span>
                  </button>
                </div>

                {config.cutMode === 'auto' ? (
                  <div className="space-y-3.5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900">{copy.srSliceCount}</span>
                        <span className="font-mono tabular-nums font-bold text-blue-700" dir="ltr">
                          {config.sliceCount} pcs
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1" dir="ltr">
                        {QUICK_SLICE_COUNTS.map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => updateConfig({ sliceCount: cnt })}
                            className={`py-1.5 text-xs font-mono rounded-md border cursor-pointer ${
                              config.sliceCount === cnt
                                ? 'border-blue-600 bg-blue-50 text-blue-800 font-bold'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {cnt}
                          </button>
                        ))}
                      </div>

                      <input
                        type="range"
                        min={2}
                        max={40}
                        step={1}
                        value={config.sliceCount}
                        onChange={(e) => updateConfig({ sliceCount: Number(e.target.value) })}
                        className="studio-slider"
                      />
                    </div>

                    {/* Cut Shape */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.srCutShape}
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['straight', copy.srShapeStraight],
                            ['slant', copy.srShapeSlant],
                            ['alternate', copy.srShapeAlternate],
                            ['wave', copy.srShapeWave],
                            ['zigzag', copy.srShapeZigzag],
                          ] as [AutoCutShape, string][]
                        ).map(([sh, lbl]) => (
                          <button
                            key={sh}
                            type="button"
                            onClick={() =>
                              updateConfig({
                                autoCutShape: sh,
                                autoCutAngle:
                                  sh === 'straight'
                                    ? 0
                                    : Math.abs(config.autoCutAngle) < 2
                                    ? 14
                                    : config.autoCutAngle,
                              })
                            }
                            className={`px-2 py-1.5 text-[11px] font-medium rounded-md border truncate cursor-pointer ${
                              config.autoCutShape === sh
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Cut Angle */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">{copy.srCutAngle}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {config.autoCutAngle > 0
                            ? `+${config.autoCutAngle}°`
                            : `${config.autoCutAngle}°`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-35}
                        max={35}
                        step={1}
                        value={config.autoCutAngle}
                        onChange={(e) => {
                          const deg = Number(e.target.value);
                          updateConfig({
                            autoCutAngle: deg,
                            autoCutShape:
                              config.autoCutShape === 'straight' && Math.abs(deg) > 0
                                ? 'slant'
                                : config.autoCutShape,
                          });
                        }}
                        className="studio-slider"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateConfig({
                          cutMode: 'manual',
                          manualCuts: generateAutoCutLines(config),
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-blue-700 bg-blue-50/80 border border-blue-200 rounded-lg hover:bg-blue-100/80 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>{copy.srConvertToCustom}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Sub-tool: Angled Slash vs Freehand Curve */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateConfig({ manualCutTool: 'line' })}
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                          config.manualCutTool === 'line'
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>{copy.srCutToolLine}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateConfig({ manualCutTool: 'freehand' })}
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                          config.manualCutTool === 'freehand'
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>{copy.srCutToolFreehand}</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {copy.srManualCutHint}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {copy.srManualCutsLabel} ({config.manualCuts.length + 1} pcs)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const id = `cut-${Date.now().toString(36)}`;
                            const tilt = config.manualCuts.length % 2 === 0 ? 0.08 : -0.08;
                            const mid = Math.min(
                              0.88,
                              Math.max(0.12, 0.25 + ((config.manualCuts.length * 0.19) % 0.65))
                            );
                            const next = [
                              ...config.manualCuts,
                              makeLinearCut(id, mid - tilt, mid + tilt),
                            ].sort((a, b) => getCutMidY(a) - getCutMidY(b));
                            updateConfig({ manualCuts: next });
                          }}
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{copy.srAddAngledCut.replace(/^\+\s*/, '')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig({
                              manualCuts: [makeLinearCut('cut-reset-1', 0.44, 0.56)],
                            })
                          }
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-[250px] overflow-y-auto pe-0.5">
                      {config.manualCuts.map((cut, idx) => {
                        const midPct = Math.round(getCutMidY(cut) * 100);
                        const deg = getCutAngleDeg(cut);
                        const isCurve = cut.points.length > 2;
                        return (
                          <div
                            key={cut.id}
                            onMouseEnter={() => setHoveredCutIdx(idx)}
                            onMouseLeave={() => setHoveredCutIdx(null)}
                            className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-blue-400 space-y-2 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span
                                className="font-mono tabular-nums font-semibold text-slate-800"
                                dir="ltr"
                              >
                                Cut #{idx + 1} · {midPct}% ·{' '}
                                {isCurve ? 'Curve' : `${deg > 0 ? `+${deg}` : deg}°`}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setHoveredCutIdx(null);
                                  updateConfig({
                                    manualCuts: config.manualCuts.filter((_, i) => i !== idx),
                                  });
                                }}
                                className="text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="space-y-0.5">
                                <div className="flex justify-between text-[10px] text-slate-500">
                                  <span>{copy.srCutPosLabel}</span>
                                  <span className="font-mono tabular-nums" dir="ltr">
                                    {midPct}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={5}
                                  max={95}
                                  step={1}
                                  value={midPct}
                                  onChange={(e) => {
                                    const next = [...config.manualCuts];
                                    next[idx] = shiftCutMidY(cut, Number(e.target.value) / 100);
                                    updateConfig({ manualCuts: next });
                                  }}
                                  className="studio-slider"
                                />
                              </div>

                              <div className="space-y-0.5">
                                <div className="flex justify-between text-[10px] text-slate-500">
                                  <span>{copy.srCutTiltLabel}</span>
                                  <span className="font-mono tabular-nums" dir="ltr">
                                    {deg > 0 ? `+${deg}°` : `${deg}°`}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={-40}
                                  max={40}
                                  step={1}
                                  value={Math.max(-40, Math.min(40, deg))}
                                  onChange={(e) => {
                                    const next = [...config.manualCuts];
                                    next[idx] = tiltCutToAngle(cut, Number(e.target.value));
                                    updateConfig({ manualCuts: next });
                                  }}
                                  className="studio-slider"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={config.showCutGuides}
                        onChange={(e) => updateConfig({ showCutGuides: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>{copy.srShowGuides}</span>
                    </label>
                  </div>
                )}
              </section>
            )}

            {/* ==================== STEP 4: PLAY & EFFECTS ==================== */}
            {step === 'play' && (
              <section className="space-y-4">
                {/* Big Simple Play / Pause / Restart Bar */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlaying && currentTime >= config.duration - 0.06) seekTo(0);
                      setIsPlaying((p) => !p);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{isPlaying ? copy.brollPause : copy.srPlayRise}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => seekTo(0)}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{copy.srViewCollapsed}</span>
                  </button>
                </div>

                {/* Quick Motion Presets */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.srAnimStyle}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['telescope-rise', copy.srStyleTelescope],
                        ['compress-expand', copy.srStyleCompress],
                        ['drop-stack', copy.srStyleDrop],
                        ['side-weave', copy.srStyleWeave],
                      ] as [SliceAnimStyle, string][]
                    ).map(([st, lbl]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          updateConfig({ animStyle: st });
                          setCurrentTime(0);
                          setIsPlaying(true);
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer ${
                          config.animStyle === st
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Order & Easing */}
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={config.order}
                    onChange={(e) => updateConfig({ order: e.target.value as SliceOrder })}
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
                  >
                    <option value="bottom-up">Bottom → Top</option>
                    <option value="top-down">Top → Bottom</option>
                    <option value="center-out">Center Out</option>
                  </select>

                  <select
                    value={config.easing}
                    onChange={(e) => updateConfig({ easing: e.target.value as SliceEasing })}
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
                  >
                    <option value="overshoot">Pop Overshoot</option>
                    <option value="snappy">Fast Snappy</option>
                    <option value="hydraulic">Smooth Hydraulic</option>
                    <option value="elastic">Elastic Bounce</option>
                  </select>
                </div>

                {/* Rise Speed & Collapse Depth */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.srRiseSpeed}</span>
                      <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                        {config.riseDuration.toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={5.5}
                      step={0.1}
                      value={config.riseDuration}
                      onChange={(e) => updateConfig({ riseDuration: Number(e.target.value) })}
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.srWaveOverlap}</span>
                      <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                        {Math.round(config.staggerOverlap * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={92}
                      step={1}
                      value={Math.round(config.staggerOverlap * 100)}
                      onChange={(e) =>
                        updateConfig({ staggerOverlap: Number(e.target.value) / 100 })
                      }
                      className="studio-slider"
                    />
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-0.5">
                    <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.clipAtGround}
                        onChange={(e) => updateConfig({ clipAtGround: e.target.checked })}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>{copy.srClipAtGround}</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.reverseExit}
                        onChange={(e) => updateConfig({ reverseExit: e.target.checked })}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>{copy.srReverseExit}</span>
                    </label>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Compact Multi-Effects (Dust, Smoke, Sparks, Shockwave, Shake) */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>{copy.srTabEffects}</span>
                  </div>

                  {/* Dust / Dirt */}
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
                    <label className="flex items-center justify-between text-xs font-medium text-slate-800 cursor-pointer">
                      <span>{copy.srFxDust}</span>
                      <input
                        type="checkbox"
                        checked={config.effects.dustEnabled}
                        onChange={(e) => updateEffects({ dustEnabled: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                    </label>
                    {config.effects.dustEnabled && (
                      <div className="space-y-2">
                        <input
                          type="range"
                          min={20}
                          max={150}
                          step={5}
                          value={Math.round(config.effects.dustIntensity * 100)}
                          onChange={(e) =>
                            updateEffects({ dustIntensity: Number(e.target.value) / 100 })
                          }
                          className="studio-slider"
                        />
                        <div className="flex items-center gap-1.5">
                          {DUST_COLOR_SWATCHES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              title={sw.label}
                              onClick={() => updateEffects({ dustColor: sw.hex })}
                              className={`w-5 h-5 rounded-full border cursor-pointer ${
                                config.effects.dustColor === sw.hex
                                  ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                                  : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Other Effects Compact Grid */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['smokeEnabled', copy.srFxSmoke],
                        ['sparksEnabled', copy.srFxSparks],
                        ['shockwaveEnabled', copy.srFxShockwave],
                        ['cameraShakeEnabled', copy.srFxCameraShake],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50/50 text-[11px] font-medium text-slate-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={config.effects[key]}
                          onChange={(e) => updateEffects({ [key]: e.target.checked })}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 cursor-pointer shrink-0"
                        />
                        <span className="truncate">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Quick Style Presets */}
                <div className="space-y-1.5 pt-1">
                  <span className="block text-[11px] font-semibold text-slate-700">
                    {copy.srPresets}
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {SLICE_PRESETS.slice(0, 4).map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => applyPreset(pr)}
                        className="px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:border-blue-500 hover:text-blue-700 text-start truncate cursor-pointer"
                      >
                        {lang === 'ur' ? pr.nameUr : pr.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Persistent Bottom "Done → Next" Action Bar + Language Switch */}
          <div className="p-3 border-t border-slate-200 bg-slate-50/90 space-y-2.5 shrink-0">
            <div className="flex items-center gap-2">
              {step !== 'select' && (
                <button
                  type="button"
                  onClick={() => {
                    if (step === 'move') goToStep('select');
                    else if (step === 'slice') goToStep('move');
                    else if (step === 'play') goToStep('slice');
                  }}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                >
                  {copy.srBackStep}
                </button>
              )}

              {step === 'select' && (
                <button
                  type="button"
                  onClick={() => goToStep('move')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{copy.srDoneNext}</span>
                </button>
              )}

              {step === 'move' && (
                <button
                  type="button"
                  onClick={() => goToStep('slice')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{copy.srDoneNext}</span>
                </button>
              )}

              {step === 'slice' && (
                <button
                  type="button"
                  onClick={() => goToStep('play')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{copy.srDonePlay}</span>
                </button>
              )}

              {step === 'play' && (
                <button
                  type="button"
                  onClick={handleExportVideo}
                  disabled={recordingPct !== null}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-45"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>{copy.t3dExportVideo}</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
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
          </div>
        </aside>

        {/* Right Side: Interactive Full-HD Stage + Bottom Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[540px] bg-slate-100/80">
          {/* Top Context Strip */}
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                {activePiecesCount} {lang === 'ur' ? 'پیسز' : 'Slices'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeStageHint}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setStep('play');
                  seekTo(0);
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3 h-3" />
                <span>{copy.srPlayRise}</span>
              </button>
            </div>
          </div>

          {/* Canvas Stage */}
          <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              style={{ aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9' }}
              className={`max-w-full max-h-full w-auto h-auto rounded-xl shadow-sm border border-slate-300/80 touch-none ${canvasCursorClass} ${
                config.bgMode === 'transparent' ? 'checker-light' : 'bg-slate-900'
              }`}
            />
          </div>

          {/* Bottom Timeline */}
          <section
            className="h-[186px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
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
                  {currentTime.toFixed(2)}s / {config.duration.toFixed(1)}s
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
                        updateConfig({
                          duration: sec,
                          riseDuration: Math.min(sec - 0.5, config.riseDuration),
                        });
                        setCurrentTime((t) => Math.min(sec, t));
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

            {/* Ruler & Cascade Tracks */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden" dir="ltr">
              <div className="flex border-b border-slate-200 bg-slate-50 shrink-0">
                <div className="w-[172px] shrink-0 px-3 py-1.5 border-r border-slate-200 text-[11px] font-medium text-slate-500">
                  Timeline Track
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

              <div className="flex-1 relative">
                <div
                  style={{ left: `calc(172px + (100% - 172px) * ${playheadPct / 100})` }}
                  className="absolute top-0 bottom-0 w-0.5 bg-blue-600/80 pointer-events-none z-20"
                />

                {/* Row 1: Slice Rise Track */}
                <div className="flex h-11 border-b border-slate-100">
                  <div className="w-[172px] shrink-0 px-3 border-r border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span>Slice Rise ({activePiecesCount})</span>
                  </div>
                  <div className="flex-1 relative py-2">
                    <div
                      style={{ left: `${riseStartPct}%`, width: `${Math.max(4, riseWidthPct)}%` }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const parent = e.currentTarget.parentElement;
                        if (!parent) return;
                        setBarDrag({
                          mode: 'move',
                          originX: e.clientX,
                          origStart: config.startDelay,
                          origDur: config.riseDuration,
                          trackW: parent.getBoundingClientRect().width,
                        });
                      }}
                      className="absolute top-2 bottom-2 rounded-md border border-blue-600 bg-blue-100/90 cursor-grab active:cursor-grabbing flex items-center overflow-hidden"
                    >
                      <span className="px-2.5 text-[10px] font-mono tabular-nums text-blue-950 font-semibold truncate pointer-events-none">
                        Rise · {config.startDelay.toFixed(1)}s →{' '}
                        {(config.startDelay + config.riseDuration).toFixed(1)}s
                      </span>
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const parent = e.currentTarget.parentElement?.parentElement;
                          if (!parent) return;
                          setBarDrag({
                            mode: 'start',
                            originX: e.clientX,
                            origStart: config.startDelay,
                            origDur: config.riseDuration,
                            trackW: parent.getBoundingClientRect().width,
                          });
                        }}
                        className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-600/30"
                      />
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const parent = e.currentTarget.parentElement?.parentElement;
                          if (!parent) return;
                          setBarDrag({
                            mode: 'end',
                            originX: e.clientX,
                            origStart: config.startDelay,
                            origDur: config.riseDuration,
                            trackW: parent.getBoundingClientRect().width,
                          });
                        }}
                        className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-600/30"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Active FX Summary */}
                <div className="flex h-10 border-b border-slate-100 bg-slate-50/40">
                  <div className="w-[172px] shrink-0 px-3 border-r border-slate-200 flex items-center text-xs text-slate-600">
                    <span>Impact FX</span>
                  </div>
                  <div className="flex-1 relative py-2">
                    <div
                      style={{
                        left: `${riseStartPct}%`,
                        width: `${Math.min(100 - riseStartPct, riseWidthPct + 14)}%`,
                      }}
                      className="absolute top-2 bottom-2 rounded-md border border-amber-400/80 bg-amber-100/75 flex items-center px-2.5 text-[10px] font-mono text-amber-950 truncate"
                    >
                      {[
                        config.effects.dustEnabled && 'Dust',
                        config.effects.smokeEnabled && 'Smoke',
                        config.effects.sparksEnabled && 'Sparks',
                        config.effects.shockwaveEnabled && 'Shockwave',
                        config.effects.cameraShakeEnabled && 'Shake',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Clean Rise (No FX)'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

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
