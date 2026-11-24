import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  Eye,
  Pipette,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from 'lucide-react';
import {
  canvasToPngBlob,
  CropMap,
  loadImageElement,
  processCartoonImage,
  RemovalSettings,
  samplePixelHex,
  SeedPoint,
} from '../lib/bgRemover';
import { CopySet } from '../lib/i18n';
import { downloadBlob } from '../lib/zipBuilder';
import { BatchImageItem, formatBytes } from '../types/batch';

type BackdropMode = 'checker' | 'dark' | 'green' | 'split';
type ToolMode = 'inspect' | 'spot' | 'eyedropper';

interface BatchInspectorProps {
  item: BatchImageItem;
  settings: RemovalSettings;
  suffix: string;
  onAddSeed: (itemId: string, seed: SeedPoint) => void;
  onUndoSeed: (itemId: string) => void;
  onClearSeeds: (itemId: string) => void;
  onPickCustomColor: (hex: string) => void;
  onProcessedUpdate: (
    itemId: string,
    removedPercent: number,
    thumbUrl: string,
    detectedBgHex: string
  ) => void;
  copy: CopySet;
}

export function BatchInspector({
  item,
  settings,
  suffix,
  onAddSeed,
  onUndoSeed,
  onClearSeeds,
  onPickCustomColor,
  onProcessedUpdate,
  copy,
}: BatchInspectorProps) {
  const [backdrop, setBackdrop] = useState<BackdropMode>('checker');
  const [tool, setTool] = useState<ToolMode>('inspect');
  const [splitPos, setSplitPos] = useState<number>(50);
  const [zoom, setZoom] = useState<number>(1);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [alignedOriginalUrl, setAlignedOriginalUrl] = useState<string>(item.originalUrl);
  const [cropMap, setCropMap] = useState<CropMap | null>(null);
  const [outputDims, setOutputDims] = useState<{ w: number; h: number }>({
    w: item.width,
    h: item.height,
  });
  const [removedPercent, setRemovedPercent] = useState<number>(item.removedPercent ?? 0);
  const [detectedHex, setDetectedHex] = useState<string>(item.detectedBgHex ?? '#FFFFFF');
  const [isRendering, setIsRendering] = useState<boolean>(false);

  const processedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let createdObjectUrl: string | null = null;
    let createdOrigUrl: string | null = null;
    setIsRendering(true);

    loadImageElement(item.originalUrl)
      .then(async (img) => {
        if (cancelled) return;
        loadedImgRef.current = img;
        const result = processCartoonImage(img, settings, item.extraSeeds);
        processedCanvasRef.current = result.canvas;
        setCropMap(result.cropMap);
        setOutputDims({ w: result.outputWidth, h: result.outputHeight });
        setRemovedPercent(result.removedPercent);
        setDetectedHex(result.detectedBgHex);

        if (result.cropMap) {
          const cm = result.cropMap;
          const origCrop = document.createElement('canvas');
          origCrop.width = result.outputWidth;
          origCrop.height = result.outputHeight;
          const oCtx = origCrop.getContext('2d');
          if (oCtx) {
            oCtx.fillStyle = result.detectedBgHex;
            oCtx.fillRect(0, 0, origCrop.width, origCrop.height);
            const cropW = result.outputWidth - cm.pad * 2;
            const cropH = result.outputHeight - cm.pad * 2;
            oCtx.drawImage(img, cm.minX, cm.minY, cropW, cropH, cm.pad, cm.pad, cropW, cropH);
            const origBlob = await canvasToPngBlob(origCrop);
            if (!cancelled) {
              createdOrigUrl = URL.createObjectURL(origBlob);
              setAlignedOriginalUrl(createdOrigUrl);
            }
          }
        } else {
          setAlignedOriginalUrl(item.originalUrl);
        }

        const blob = await canvasToPngBlob(result.canvas);
        if (cancelled) return;
        createdObjectUrl = URL.createObjectURL(blob);
        setProcessedUrl(createdObjectUrl);
        setIsRendering(false);

        // Sync thumbnail in filmstrip
        const thumbCanvas = document.createElement('canvas');
        const maxSide = 160;
        const scale = Math.min(1, maxSide / Math.max(result.outputWidth, result.outputHeight));
        thumbCanvas.width = Math.max(1, Math.round(result.outputWidth * scale));
        thumbCanvas.height = Math.max(1, Math.round(result.outputHeight * scale));
        const tCtx = thumbCanvas.getContext('2d');
        if (tCtx) {
          tCtx.drawImage(result.canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
          onProcessedUpdate(
            item.id,
            result.removedPercent,
            thumbCanvas.toDataURL('image/png'),
            result.detectedBgHex
          );
        }
      })
      .catch(() => {
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
      if (createdObjectUrl) URL.revokeObjectURL(createdObjectUrl);
      if (createdOrigUrl) URL.revokeObjectURL(createdOrigUrl);
    };
  }, [item.id, item.originalUrl, item.extraSeeds, settings, onProcessedUpdate]);

  const mapClickToOriginal = (e: React.MouseEvent<HTMLDivElement>): SeedPoint | null => {
    if (!imgBoxRef.current) return null;
    const rect = imgBoxRef.current.getBoundingClientRect();
    let nx = (e.clientX - rect.left) / rect.width;
    let ny = (e.clientY - rect.top) / rect.height;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;

    if (cropMap) {
      const outX = nx * outputDims.w;
      const outY = ny * outputDims.h;
      const origX = cropMap.minX + (outX - cropMap.pad);
      const origY = cropMap.minY + (outY - cropMap.pad);
      nx = Math.min(1, Math.max(0, origX / Math.max(1, cropMap.origW - 1)));
      ny = Math.min(1, Math.max(0, origY / Math.max(1, cropMap.origH - 1)));
    }
    return { nx, ny };
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tool === 'inspect') return;
    const pt = mapClickToOriginal(e);
    if (!pt) return;

    if (tool === 'eyedropper' && loadedImgRef.current) {
      const hex = samplePixelHex(loadedImgRef.current, pt.nx, pt.ny);
      onPickCustomColor(hex);
      setTool('inspect');
      return;
    }

    if (tool === 'spot') {
      onAddSeed(item.id, pt);
    }
  };

  const handleSplitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit || !imgBoxRef.current) return;
    const rect = imgBoxRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(0, Math.min(100, pct)));
  };

  const handleDownloadSingle = async () => {
    const canvas = processedCanvasRef.current;
    if (!canvas) return;
    const blob = await canvasToPngBlob(canvas);
    const dot = item.name.lastIndexOf('.');
    const base = dot > 0 ? item.name.slice(0, dot) : item.name;
    downloadBlob(blob, `${base}${suffix.trim()}.png`);
  };

  const backdropClass =
    backdrop === 'dark'
      ? 'checker-dark'
      : backdrop === 'green'
        ? 'bg-[#16A34A]'
        : 'checker-light';

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Inspector Toolbar */}
      <div className="min-h-12 px-4 py-1.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Left: Tool Mode (Inspect / Spot Erase / Pick Color Eyedropper) */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setTool('inspect')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tool === 'inspect'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{copy.toolInspect}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTool('eyedropper');
                if (backdrop === 'split') setBackdrop('checker');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tool === 'eyedropper'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Pipette className="w-3.5 h-3.5" />
              <span>{copy.toolEyedropper}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTool('spot');
                if (backdrop === 'split') setBackdrop('checker');
              }}
              disabled={settings.mode === 'global'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                tool === 'spot'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>{copy.toolSpotErase}</span>
            </button>
          </div>

          {item.extraSeeds.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
              <span className="font-mono tabular-nums">{copy.spotsCount(item.extraSeeds.length)}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onUndoSeed(item.id)}
                className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-600 font-medium cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{copy.undoSpot}</span>
              </button>
              <button
                type="button"
                onClick={() => onClearSeeds(item.id)}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600 font-medium cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>{copy.clearSpots}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Backdrop Switcher + Zoom + Single Download */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg">
            {(
              [
                ['checker', copy.backdropChecker],
                ['dark', copy.backdropDark],
                ['green', copy.backdropGreen],
                ['split', copy.backdropSplit],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setBackdrop(key);
                  if (key === 'split') setTool('inspect');
                }}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  backdrop === key
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="hidden xl:inline-flex items-center gap-1 border border-slate-200 rounded-lg px-1.5 py-0.5 bg-white">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-700 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
              className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="Reset zoom"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadSingle}
            disabled={!processedUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{copy.downloadSingle}</span>
          </button>
        </div>
      </div>

      {/* Contextual instruction bar for Spot Erase or Eyedropper */}
      {(tool === 'spot' || tool === 'eyedropper') && (
        <div className="px-5 py-2 bg-blue-50 border-b border-blue-100 text-xs text-blue-900 flex items-center justify-between gap-4 shrink-0">
          <span>{tool === 'eyedropper' ? copy.eyedropperHint : copy.spotEraseHint}</span>
        </div>
      )}

      {/* Main Preview Canvas Stage */}
      <div
        ref={stageRef}
        className="flex-1 relative overflow-auto flex items-center justify-center p-5 bg-slate-100/80 min-h-0"
        onPointerMove={handleSplitPointerMove}
        onPointerUp={() => setIsDraggingSplit(false)}
        onPointerLeave={() => setIsDraggingSplit(false)}
      >
        <div
          ref={imgBoxRef}
          onClick={handleStageClick}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
          }}
          className={`relative rounded-xl border border-slate-300/80 shadow-sm overflow-hidden select-none transition-transform duration-150 ${backdropClass} ${
            tool !== 'inspect' ? 'cursor-crosshair' : 'cursor-default'
          }`}
        >
          {/* In Eyedropper mode, show original solid background clearly so user can click exact color */}
          {tool === 'eyedropper' ? (
            <img
              src={alignedOriginalUrl}
              alt={item.name}
              draggable={false}
              className="block max-w-[min(560px,62vw)] max-h-[420px] w-auto h-auto object-contain"
            />
          ) : processedUrl ? (
            <img
              src={processedUrl}
              alt={item.name}
              draggable={false}
              className="block max-w-[min(560px,62vw)] max-h-[420px] w-auto h-auto object-contain"
            />
          ) : (
            <img
              src={item.originalUrl}
              alt={item.name}
              draggable={false}
              className="block max-w-[min(560px,62vw)] max-h-[420px] w-auto h-auto object-contain opacity-60"
            />
          )}

          {/* Split Before / After Overlay */}
          {backdrop === 'split' && tool === 'inspect' && processedUrl && (
            <>
              <div
                className="absolute inset-0 bg-white overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
              >
                <img
                  src={alignedOriginalUrl}
                  alt={`${item.name} original`}
                  draggable={false}
                  className="w-full h-full object-contain"
                />
              </div>

              <div
                dir="ltr"
                role="slider"
                aria-label="Before and after comparison"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPos)}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setIsDraggingSplit(true);
                }}
                style={{ left: `${splitPos}%` }}
                className="absolute inset-y-0 -translate-x-1/2 w-6 cursor-ew-resize flex items-center justify-center"
              >
                <div className="w-0.5 h-full bg-blue-600 shadow-xs" />
                <div className="absolute w-7 h-7 rounded-full bg-white border-2 border-blue-600 shadow-sm flex items-center justify-center text-[10px] font-mono text-blue-600 font-semibold">
                  ⇄
                </div>
              </div>

              <span className="absolute top-3 left-3 px-2 py-0.5 text-[11px] font-medium bg-slate-900/75 text-white rounded pointer-events-none">
                {copy.beforeLabel}
              </span>
              <span className="absolute top-3 right-3 px-2 py-0.5 text-[11px] font-medium bg-slate-900/75 text-white rounded pointer-events-none">
                {copy.afterLabel}
              </span>
            </>
          )}

          {/* Spot Erase markers */}
          {tool === 'spot' &&
            !settings.autoCrop &&
            item.extraSeeds.map((seed, idx) => (
              <span
                key={`${seed.nx}-${seed.ny}-${idx}`}
                style={{ left: `${seed.nx * 100}%`, top: `${seed.ny * 100}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-blue-600 bg-white/80 pointer-events-none"
              />
            ))}
        </div>
      </div>

      {/* Quiet Unboxed Metadata Footer Strip */}
      <div className="px-5 py-2 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 shrink-0">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span className="font-medium text-slate-800 truncate font-mono" dir="ltr">
            {item.relativePath}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono tabular-nums whitespace-nowrap shrink-0" dir="ltr">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span
              className="w-2.5 h-2.5 rounded-full border border-slate-300 inline-block"
              style={{ backgroundColor: detectedHex }}
            />
            <span>{detectedHex}</span>
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            {outputDims.w} × {outputDims.h} px
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{formatBytes(item.fileSize)}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-slate-700 font-medium">
            {isRendering ? '...' : `${removedPercent}% ${copy.bgRemoved}`}
          </span>
        </div>
      </div>
    </div>
  );
}
