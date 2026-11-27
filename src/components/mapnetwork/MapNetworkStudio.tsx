import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Download,
  Film,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  MousePointer2,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Share2,
  Smartphone,
  Trash2,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import { CopySet, Lang } from '../../lib/i18n';
import {
  exportMapNetworkPng,
  getMapCanvasSize,
  hitTestMapCanvas,
  MapExportVideoResult,
  MapHitBox,
  MapHitTarget,
  recordMapNetworkVideo,
  renderMapNetworkFrame,
} from '../../lib/mapNetworkEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  applyPlayModeTiming,
  createDefaultMapNetworkConfig,
  MAP_BUILTIN_STYLES,
  MAP_ROUTE_STYLES,
  MAP_SCENARIO_PRESETS,
  MAP_SIGN_ICONS,
  MapConnection,
  MapDatePosition,
  MapDateStyle,
  MapMarker,
  MapNetworkConfig,
  MapPlayMode,
  MapRouteHead,
  MapRouteStyle,
  MapSignIcon,
  MapToolMode,
} from '../../types/mapnetwork';

type LeftTab = 'map' | 'locations' | 'connections';

import { MasterClipDraft } from '../../types/masterStudio';

interface MapNetworkStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const DURATION_OPTIONS = [4, 6, 8, 10, 12, 15];
const COLOR_SWATCHES = [
  '#F59E0B',
  '#38BDF8',
  '#34D399',
  '#F43F5E',
  '#A78BFA',
  '#F97316',
  '#DC2626',
  '#2563EB',
  '#0F766E',
  '#FFFFFF',
];

let uidSeq = 1;
function nextId(prefix: string): string {
  uidSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidSeq}`;
}

export function MapNetworkStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: MapNetworkStudioProps) {
  const [config, setConfig] = useState<MapNetworkConfig>(() => createDefaultMapNetworkConfig('16:9'));
  const [leftTab, setLeftTab] = useState<LeftTab>('locations');
  const [toolMode, setToolMode] = useState<MapToolMode>('select');
  const [newSignIcon, setNewSignIcon] = useState<MapSignIcon>('branch');
  const [newRouteStyle, setNewRouteStyle] = useState<MapRouteStyle>('curved-solid');
  const [newRouteColor, setNewRouteColor] = useState<string>('#38BDF8');
  const [autoConnectFromCentral, setAutoConnectFromCentral] = useState<boolean>(true);

  // Selection & Interactive Canvas State
  const [selectedTarget, setSelectedTarget] = useState<MapHitTarget | null>({
    type: 'marker',
    id: 'm-hq',
  });
  const [hoveredTarget, setHoveredTarget] = useState<MapHitTarget | null>(null);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [pointerNorm, setPointerNorm] = useState<{ x: number; y: number } | null>(null);
  const draggingMarkerIdRef = useRef<string | null>(null);

  // Playback
  const [currentTime, setCurrentTime] = useState<number>(3.8);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);

  // Uploaded Map & Per-Marker Images
  const [customMapImage, setCustomMapImage] = useState<HTMLImageElement | null>(null);
  const [markerImages, setMarkerImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const createdUrlsRef = useRef<string[]>([]);

  // Refs
  const mapUploadRef = useRef<HTMLInputElement | null>(null);
  const markerImgUploadRef = useRef<HTMLInputElement | null>(null);
  const headlineInputRef = useRef<HTMLInputElement | null>(null);
  const startDateInputRef = useRef<HTMLInputElement | null>(null);
  const markerLabelInputRef = useRef<HTMLInputElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<MapHitBox[]>([]);

  // Export State
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<MapExportVideoResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const { width: canvasW, height: canvasH } = getMapCanvasSize(config.aspect);

  const selectedMarker = useMemo(
    () =>
      selectedTarget?.type === 'marker'
        ? config.markers.find((m) => m.id === selectedTarget.id) ?? null
        : null,
    [selectedTarget, config.markers]
  );

  const selectedConnection = useMemo(
    () =>
      selectedTarget?.type === 'connection'
        ? config.connections.find((c) => c.id === selectedTarget.id) ?? null
        : null,
    [selectedTarget, config.connections]
  );

  const markerMap = useMemo(() => {
    const m = new Map<string, MapMarker>();
    config.markers.forEach((mk) => m.set(mk.id, mk));
    return m;
  }, [config.markers]);

  const centralMarker = useMemo(
    () => config.markers.find((m) => m.role === 'main') ?? config.markers[0] ?? null,
    [config.markers]
  );

  // Cleanup Object URLs on unmount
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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const boxes: MapHitBox[] = [];
    renderMapNetworkFrame(ctx, canvasW, canvasH, config, currentTime, {
      isRecording: isPlaying,
      customMapImage,
      markerImages,
      selectedTarget: isPlaying ? null : selectedTarget,
      hoveredTarget: isPlaying ? null : hoveredTarget,
      draftConnection:
        !isPlaying && toolMode === 'connect' && connectFromId && pointerNorm
          ? { fromId: connectFromId, toX: pointerNorm.x, toY: pointerNorm.y }
          : null,
      hitBoxesOut: boxes,
    });
    hitBoxesRef.current = boxes;
  }, [
    config,
    currentTime,
    canvasW,
    canvasH,
    isPlaying,
    customMapImage,
    markerImages,
    selectedTarget,
    hoveredTarget,
    toolMode,
    connectFromId,
    pointerNorm,
  ]);

  // State Helpers
  const updateConfig = (patch: Partial<MapNetworkConfig>, recalcTiming = false) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      return recalcTiming ? applyPlayModeTiming(next) : next;
    });
  };

  const updateMarker = (id: string, patch: Partial<MapMarker>) => {
    setConfig((prev) => ({
      ...prev,
      markers: prev.markers.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const updateConnection = (id: string, patch: Partial<MapConnection>, switchToCustom = false) => {
    setConfig((prev) => ({
      ...prev,
      playMode: switchToCustom ? 'custom' : prev.playMode,
      connections: prev.connections.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addMarkerAt = (nx: number, ny: number, role: 'main' | 'branch' = 'branch') => {
    const branchCount = config.markers.filter((m) => m.role === 'branch').length + 1;
    const isMain = role === 'main' || config.markers.length === 0;
    const newId = nextId('m');
    const marker: MapMarker = {
      id: newId,
      label: isMain ? 'Main Branch (HQ)' : `Branch ${String(branchCount).padStart(2, '0')}`,
      sublabel: isMain ? 'HQ' : `Location ${branchCount}`,
      role: isMain ? 'main' : 'branch',
      icon: isMain ? 'hq' : newSignIcon,
      x: Math.max(0.05, Math.min(0.95, nx)),
      y: Math.max(0.08, Math.min(0.9, ny)),
      color: isMain ? '#F59E0B' : newRouteColor,
      size: isMain ? 1.2 : 1.0,
      showLabel: true,
      showPulse: true,
      appearAt: isMain ? 0.2 : Math.min(config.duration - 1, Math.max(0.4, currentTime)),
    };

    setConfig((prev) => {
      const nextMarkers = [...prev.markers, marker];
      let nextConnections = prev.connections;
      if (!isMain && autoConnectFromCentral) {
        const central = prev.markers.find((m) => m.role === 'main') ?? prev.markers[0];
        if (central) {
          const curveSign = prev.connections.length % 2 === 0 ? 1 : -1;
          nextConnections = [
            ...prev.connections,
            {
              id: nextId('c'),
              fromId: central.id,
              toId: newId,
              style: newRouteStyle,
              head: 'arrow',
              color: marker.color || newRouteColor,
              thickness: 5,
              curve: 0.22 * curveSign,
              label: '',
              startTime: 0.65,
              duration: prev.routeSpeedSec,
              glow: true,
            },
          ];
        }
      }
      return applyPlayModeTiming({
        ...prev,
        markers: nextMarkers,
        connections: nextConnections,
      });
    });
    setSelectedTarget({ type: 'marker', id: newId });
    setLeftTab('locations');
    return newId;
  };

  const deleteMarker = (id: string) => {
    setConfig((prev) =>
      applyPlayModeTiming({
        ...prev,
        markers: prev.markers.filter((m) => m.id !== id),
        connections: prev.connections.filter((c) => c.fromId !== id && c.toId !== id),
      })
    );
    if (selectedTarget?.type === 'marker' && selectedTarget.id === id) {
      setSelectedTarget(null);
    }
    if (connectFromId === id) setConnectFromId(null);
  };

  const addConnection = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    // Prevent exact duplicate arrow
    const exists = config.connections.some((c) => c.fromId === fromId && c.toId === toId);
    if (exists) return;

    const newId = nextId('c');
    const curveSign = config.connections.length % 2 === 0 ? 1 : -1;
    const conn: MapConnection = {
      id: newId,
      fromId,
      toId,
      style: newRouteStyle,
      head: 'arrow',
      color: newRouteColor,
      thickness: 5,
      curve: 0.22 * curveSign,
      label: '',
      startTime: 0.65,
      duration: config.routeSpeedSec,
      glow: true,
    };

    setConfig((prev) =>
      applyPlayModeTiming({ ...prev, connections: [...prev.connections, conn] })
    );
    setSelectedTarget({ type: 'connection', id: newId });
    setLeftTab('connections');
  };

  const deleteConnection = (id: string) => {
    setConfig((prev) =>
      applyPlayModeTiming({
        ...prev,
        connections: prev.connections.filter((c) => c.id !== id),
      })
    );
    if (selectedTarget?.type === 'connection' && selectedTarget.id === id) {
      setSelectedTarget(null);
    }
  };

  // 1-Click Automation: Designate ANY marker as the Central Point and radiate all lines from it
  const setAsCentralPoint = (centralId: string) => {
    setConfig((prev) => {
      const central = prev.markers.find((m) => m.id === centralId);
      if (!central || prev.markers.length < 2) {
        return {
          ...prev,
          markers: prev.markers.map((m) => ({
            ...m,
            role: m.id === centralId ? 'main' : 'branch',
            size: m.id === centralId ? Math.max(1.2, m.size) : Math.min(1.05, m.size),
            showPulse: m.id === centralId ? true : m.showPulse,
          })),
        };
      }

      const updatedMarkers: MapMarker[] = prev.markers.map((m) => ({
        ...m,
        role: m.id === centralId ? 'main' : 'branch',
        size: m.id === centralId ? Math.max(1.2, m.size) : Math.min(1.05, m.size),
        showPulse: m.id === centralId ? true : m.showPulse,
      }));

      const targets = updatedMarkers.filter((m) => m.id !== centralId);
      const existingStyle = prev.connections[0]?.style ?? newRouteStyle;
      const existingHead = prev.connections[0]?.head ?? 'arrow';

      const conns: MapConnection[] = targets.map((t, idx) => ({
        id: nextId('c'),
        fromId: centralId,
        toId: t.id,
        style: existingStyle,
        head: existingHead,
        color: t.color || newRouteColor,
        thickness: 5,
        curve: idx % 2 === 0 ? 0.22 : -0.22,
        label: '',
        startTime: 0.65,
        duration: prev.routeSpeedSec,
        glow: true,
      }));

      return applyPlayModeTiming({
        ...prev,
        markers: updatedMarkers,
        connections: conns,
      });
    });
    setSelectedTarget({ type: 'marker', id: centralId });
    setCurrentTime(0);
    setIsPlaying(true);
  };

  // 1-Click Automation: Connect Main Branch → Every Other Branch
  const connectMainToAllBranches = () => {
    const main = config.markers.find((m) => m.role === 'main') ?? config.markers[0];
    if (!main) return;
    setAsCentralPoint(main.id);
  };

  // 1-Click Automation: Chain All Locations in Order (1 → 2 → 3 → 4)
  const chainAllInOrder = () => {
    if (config.markers.length < 2) return;
    const conns: MapConnection[] = [];
    for (let i = 0; i < config.markers.length - 1; i++) {
      const a = config.markers[i];
      const b = config.markers[i + 1];
      conns.push({
        id: nextId('c'),
        fromId: a.id,
        toId: b.id,
        style: newRouteStyle,
        head: 'arrow',
        color: b.color || newRouteColor,
        thickness: 5,
        curve: i % 2 === 0 ? 0.22 : -0.22,
        label: '',
        startTime: 0.65,
        duration: config.routeSpeedSec,
        glow: true,
      });
    }
    setConfig((prev) => applyPlayModeTiming({ ...prev, playMode: 'sequential', connections: conns }));
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const applyPlayMode = (mode: MapPlayMode) => {
    setConfig((prev) => applyPlayModeTiming({ ...prev, playMode: mode }));
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const loadScenarioPreset = (presetId: string) => {
    const found = MAP_SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const built = found.build(config.aspect);
    setConfig(built);
    setSelectedTarget(built.markers[0] ? { type: 'marker', id: built.markers[0].id } : null);
    setConnectFromId(null);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  // File Uploads
  const handleUploadCustomMap = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.push(url);
    loadImageElement(url).then((img) => {
      setCustomMapImage(img);
      updateConfig({ mapStyle: 'custom' });
    });
  };

  const handleUploadMarkerImage = (file: File | undefined) => {
    if (!file || !selectedMarker) return;
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.push(url);
    const markerId = selectedMarker.id;
    loadImageElement(url).then((img) => {
      setMarkerImages((prev) => {
        const next = new Map(prev);
        next.set(markerId, img);
        return next;
      });
      updateMarker(markerId, { customImageUrl: url });
    });
  };

  const removeMarkerImage = (markerId: string) => {
    setMarkerImages((prev) => {
      const next = new Map(prev);
      next.delete(markerId);
      return next;
    });
    updateMarker(markerId, { customImageUrl: undefined });
  };

  // Canvas Pointer Handlers
  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    return {
      nx: Math.max(0, Math.min(1, nx)),
      ny: Math.max(0, Math.min(1, ny)),
      px: nx * canvasW,
      py: ny * canvasH,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    if (!pt) return;
    if (isPlaying) setIsPlaying(false);

    if (toolMode === 'add-pin') {
      addMarkerAt(pt.nx, pt.ny, config.markers.length === 0 ? 'main' : 'branch');
      return;
    }

    const hit = hitTestMapCanvas(pt.px, pt.py, hitBoxesRef.current);

    if (toolMode === 'connect') {
      if (hit?.type === 'marker') {
        if (!connectFromId) {
          setConnectFromId(hit.id);
          setSelectedTarget(hit);
        } else if (connectFromId === hit.id) {
          setConnectFromId(null);
        } else {
          addConnection(connectFromId, hit.id);
          setConnectFromId(null);
        }
      } else {
        setConnectFromId(null);
      }
      return;
    }

    // Select & Drag mode
    setSelectedTarget(hit);
    if (!hit) return;

    if (hit.type === 'marker') {
      draggingMarkerIdRef.current = hit.id;
      e.currentTarget.setPointerCapture(e.pointerId);
      setLeftTab('locations');
    } else if (hit.type === 'connection') {
      setLeftTab('connections');
    } else if (hit.type === 'headline') {
      setLeftTab('map');
      window.setTimeout(() => {
        headlineInputRef.current?.focus();
        headlineInputRef.current?.select();
      }, 40);
    } else if (hit.type === 'date') {
      setLeftTab('map');
      window.setTimeout(() => {
        startDateInputRef.current?.focus();
      }, 40);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    if (!pt) return;
    setPointerNorm({ x: pt.nx, y: pt.ny });

    if (draggingMarkerIdRef.current) {
      updateMarker(draggingMarkerIdRef.current, {
        x: Math.max(0.04, Math.min(0.96, pt.nx)),
        y: Math.max(0.06, Math.min(0.92, pt.ny)),
      });
      return;
    }

    if (isPlaying) {
      if (hoveredTarget !== null) setHoveredTarget(null);
      return;
    }

    const hit = hitTestMapCanvas(pt.px, pt.py, hitBoxesRef.current);
    if (hit?.type !== hoveredTarget?.type || hit?.id !== hoveredTarget?.id) {
      setHoveredTarget(hit);
    }
  };

  const handleCanvasPointerUp = () => {
    draggingMarkerIdRef.current = null;
  };

  // Timeline Scrubbing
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

  // Export Handlers
  const handleExportPng = async () => {
    try {
      const res = await exportMapNetworkPng(config, currentTime, {
        customMapImage,
        markerImages,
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
      const res = await recordMapNetworkVideo(
        config,
        { customMapImage, markerImages },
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
      setRecordError(err instanceof Error ? err.message : 'Failed to export map video');
    }
  };

  const playheadPct =
    config.duration > 0 ? Math.min(100, Math.max(0, (currentTime / config.duration) * 100)) : 0;
  const ticks: number[] = [];
  for (let t = 0; t <= Math.ceil(config.duration); t += 1) ticks.push(t);

  const stageHint =
    toolMode === 'add-pin'
      ? copy.mapHintAddPin
      : toolMode === 'connect'
        ? connectFromId
          ? copy.mapHintConnectStep2
          : copy.mapHintConnectStep1
        : copy.mapHintSelect;

  const canvasCursorClass =
    toolMode === 'add-pin'
      ? 'cursor-crosshair'
      : toolMode === 'connect'
        ? hoveredTarget?.type === 'marker'
          ? 'cursor-pointer'
          : 'cursor-crosshair'
        : draggingMarkerIdRef.current
          ? 'cursor-grabbing'
          : hoveredTarget
            ? 'cursor-pointer'
            : 'cursor-default';

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[820px] lg:h-[900px]">
      <input
        ref={mapUploadRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadCustomMap(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={markerImgUploadRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          handleUploadMarkerImage(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* 16:9 / 9:16 Video Frame Switcher */}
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

          {/* Direct Canvas Mode Tools */}
          <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setToolMode('select');
                setConnectFromId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toolMode === 'select'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MousePointer2 className="w-3.5 h-3.5" />
              <span>{copy.mapToolSelect}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setToolMode('add-pin');
                setConnectFromId(null);
                setLeftTab('locations');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toolMode === 'add-pin'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{copy.mapToolAddPin}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setToolMode('connect');
                setConnectFromId(null);
                setLeftTab('connections');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toolMode === 'connect'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copy.mapToolConnect}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => mapUploadRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{copy.mapUploadCustom}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name: config.headline.trim() || 'Map Network B-Roll',
                  toolId: 'map-network',
                  duration: config.duration,
                  defaultTransparentBg: false,
                  defaultScale: 0.92,
                  payload: {
                    kind: 'map-network',
                    config: {
                      ...config,
                      markers: config.markers.map((m) => ({ ...m })),
                      connections: config.connections.map((c) => ({ ...c })),
                    },
                    customMapImage,
                    markerImages: new Map(markerImages),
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

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Inspector Rail */}
        <aside className="w-full lg:w-[376px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* 3 Tabs */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['map', copy.mapTabMap],
                  ['locations', `${copy.mapTabLocations} (${config.markers.length})`],
                  ['connections', `${copy.mapTabConnections} (${config.connections.length})`],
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

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {/* ==================== TAB 1: MAP & SCENARIOS ==================== */}
            {leftTab === 'map' && (
              <section className="space-y-4">
                {/* Animated Date Range Card (Starting Date -> Ending Date) */}
                <div
                  className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                    selectedTarget?.type === 'date'
                      ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/25'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <CalendarIcon className="w-3.5 h-3.5 text-blue-600" />
                      <span>{copy.mapDateRangeTitle}</span>
                    </span>
                    <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showDateCounter}
                        onChange={(e) => updateConfig({ showDateCounter: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span>{copy.calShowToggle}</span>
                    </label>
                  </div>

                  {config.showDateCounter && (
                    <>
                      <div className="grid grid-cols-2 gap-2" dir="ltr">
                        <div className="space-y-0.5">
                          <label className="block text-[10px] font-semibold text-slate-600">
                            {copy.mapStartDate}
                          </label>
                          <input
                            ref={startDateInputRef}
                            type="date"
                            value={config.startDate}
                            onChange={(e) => {
                              if (e.target.value) updateConfig({ startDate: e.target.value });
                            }}
                            className="w-full px-2 py-1.5 text-[11px] font-mono font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <label className="block text-[10px] font-semibold text-slate-600">
                            {copy.mapEndDate}
                          </label>
                          <input
                            type="date"
                            value={config.endDate}
                            onChange={(e) => {
                              if (e.target.value) updateConfig({ endDate: e.target.value });
                            }}
                            className="w-full px-2 py-1.5 text-[11px] font-mono font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['broadcast', 'D · M · Y'],
                            ['calendar-chip', 'Calendar'],
                            ['minimal', 'Minimal'],
                          ] as [MapDateStyle, string][]
                        ).map(([ds, lbl]) => (
                          <button
                            key={ds}
                            type="button"
                            onClick={() => updateConfig({ dateStyle: ds })}
                            className={`py-1 text-[10px] font-semibold rounded-md border cursor-pointer ${
                              config.dateStyle === ds
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['top-right', 'Top Right'],
                            ['bottom-left', 'Bottom Left'],
                            ['bottom-right', 'Bottom Right'],
                          ] as [MapDatePosition, string][]
                        ).map(([pos, lbl]) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => updateConfig({ datePosition: pos })}
                            className={`py-1 text-[10px] font-medium rounded-md border cursor-pointer ${
                              config.datePosition === pos
                                ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      <label className="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={config.showDayInDate}
                          onChange={(e) => updateConfig({ showDayInDate: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span>{copy.mapShowDaysLabel}</span>
                      </label>
                    </>
                  )}
                </div>

                {/* Ready-to-use B-Roll Presets */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.mapPresetsTitle}
                  </span>
                  <div className="space-y-1.5">
                    {MAP_SCENARIO_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => loadScenarioPreset(preset.id)}
                        className="w-full text-start px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/40 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {lang === 'ur' ? preset.nameUr : preset.nameEn}
                        </div>
                        <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                          {lang === 'ur' ? preset.descUr : preset.descEn}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Map Surface Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.mapStyleTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => mapUploadRef.current?.click()}
                      className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      {copy.mapUploadCustom}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {MAP_BUILTIN_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => updateConfig({ mapStyle: st.id })}
                        className={`flex items-center gap-2 px-2.5 py-2 text-[11px] rounded-lg border text-start cursor-pointer ${
                          config.mapStyle === st.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-sm shrink-0 border border-black/15"
                          style={{
                            background: `linear-gradient(135deg, ${st.accentBg} 50%, ${st.swatchB} 50%)`,
                          }}
                        />
                        <span className="truncate">{lang === 'ur' ? st.nameUr : st.nameEn}</span>
                      </button>
                    ))}
                    {customMapImage && (
                      <button
                        type="button"
                        onClick={() => updateConfig({ mapStyle: 'custom' })}
                        className={`flex items-center gap-2 px-2.5 py-2 text-[11px] rounded-lg border text-start cursor-pointer ${
                          config.mapStyle === 'custom'
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <MapIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="truncate">{copy.mapCustomUploaded}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Map Contrast & Camera Controls */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.mapDimLabel}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {Math.round(config.mapDim * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={65}
                      value={Math.round(config.mapDim * 100)}
                      onChange={(e) => updateConfig({ mapDim: Number(e.target.value) / 100 })}
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.mapVignetteLabel}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {Math.round(config.mapVignette * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={70}
                      value={Math.round(config.mapVignette * 100)}
                      onChange={(e) => updateConfig({ mapVignette: Number(e.target.value) / 100 })}
                      className="studio-slider"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.cameraZoom}
                        onChange={(e) => updateConfig({ cameraZoom: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span className="truncate">{copy.brollKenBurns}</span>
                    </label>
                    <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showArrivalRipple}
                        onChange={(e) => updateConfig({ showArrivalRipple: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span className="truncate">{copy.mapArrivalRipple}</span>
                    </label>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Map Headline Plate */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.calHeadlineLabel}
                    </span>
                    <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showHeadline}
                        onChange={(e) => updateConfig({ showHeadline: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span>{copy.calShowToggle}</span>
                    </label>
                  </div>
                  <input
                    ref={headlineInputRef}
                    type="text"
                    value={config.headline}
                    onChange={(e) => updateConfig({ headline: e.target.value })}
                    className={`w-full px-2.5 py-1.5 text-xs font-semibold bg-white border rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 ${
                      selectedTarget?.type === 'headline'
                        ? 'border-blue-600 ring-2 ring-blue-500/30'
                        : 'border-slate-200'
                    }`}
                  />
                  <input
                    type="text"
                    value={config.subtitle}
                    onChange={(e) => updateConfig({ subtitle: e.target.value })}
                    placeholder={copy.calSubtitleLabel}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </section>
            )}

            {/* ==================== TAB 2: LOCATIONS & SIGNS ==================== */}
            {leftTab === 'locations' && (
              <section className="space-y-4">
                {/* Quick Add Location Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const rx = 0.22 + ((config.markers.length * 0.17) % 0.58);
                      const ry = 0.24 + ((config.markers.length * 0.21) % 0.54);
                      addMarkerAt(rx, ry, config.markers.length === 0 ? 'main' : 'branch');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{copy.mapAddLocationBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setToolMode(toolMode === 'add-pin' ? 'select' : 'add-pin');
                      setConnectFromId(null);
                    }}
                    className={`px-2.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                      toolMode === 'add-pin'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {copy.mapClickToDrop}
                  </button>
                </div>

                {/* Selected Location Inspector */}
                {selectedMarker ? (
                  <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {copy.mapSelectedLoc}: {selectedMarker.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteMarker(selectedMarker.id)}
                        className="p-1 text-red-600 hover:bg-red-100 rounded-md cursor-pointer"
                        title={copy.removeItem}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Name & Sublabel */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-medium text-slate-600">
                          {copy.mapLocName}
                        </label>
                        <input
                          ref={markerLabelInputRef}
                          type="text"
                          value={selectedMarker.label}
                          onChange={(e) => updateMarker(selectedMarker.id, { label: e.target.value })}
                          className="w-full px-2 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-medium text-slate-600">
                          {copy.mapLocSub}
                        </label>
                        <input
                          type="text"
                          value={selectedMarker.sublabel}
                          onChange={(e) =>
                            updateMarker(selectedMarker.id, { sublabel: e.target.value })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Role Switcher: Main Branch (HQ) vs Branch */}
                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/70 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            markers: prev.markers.map((m) => ({
                              ...m,
                              role: m.id === selectedMarker.id ? 'main' : 'branch',
                              size: m.id === selectedMarker.id ? 1.2 : Math.min(1.05, m.size),
                            })),
                          }))
                        }
                        className={`py-1.5 text-[11px] font-semibold rounded-md cursor-pointer ${
                          selectedMarker.role === 'main'
                            ? 'bg-white text-amber-700 shadow-2xs'
                            : 'text-slate-600'
                        }`}
                      >
                        {copy.mapRoleMain}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMarker(selectedMarker.id, { role: 'branch', size: 1.0 })}
                        className={`py-1.5 text-[11px] font-semibold rounded-md cursor-pointer ${
                          selectedMarker.role === 'branch'
                            ? 'bg-white text-blue-700 shadow-2xs'
                            : 'text-slate-600'
                        }`}
                      >
                        {copy.mapRoleBranch}
                      </button>
                    </div>

                    {/* 1-Click Make Central Point (Radiate All Lines From This Point) */}
                    <button
                      type="button"
                      onClick={() => setAsCentralPoint(selectedMarker.id)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        selectedMarker.role === 'main'
                          ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                          : 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      <GitBranch className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{copy.mapSetCentralBtn}</span>
                    </button>

                    {/* 10 Map Signs Picker */}
                    <div className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-600">
                        {copy.mapSignStyle}
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {MAP_SIGN_ICONS.map((ic) => (
                          <button
                            key={ic.id}
                            type="button"
                            onClick={() => {
                              setNewSignIcon(ic.id);
                              updateMarker(selectedMarker.id, { icon: ic.id });
                            }}
                            className={`px-2 py-1.5 text-[11px] rounded-md border text-start truncate cursor-pointer ${
                              selectedMarker.icon === ic.id
                                ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {lang === 'ur' ? ic.labelUr : ic.labelEn}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Image / Brand Logo Inside Marker */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => markerImgUploadRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>
                          {selectedMarker.customImageUrl
                            ? copy.chChangeBarImg
                            : copy.mapUploadMarkerLogo}
                        </span>
                      </button>
                      {selectedMarker.customImageUrl && (
                        <button
                          type="button"
                          onClick={() => removeMarkerImage(selectedMarker.id)}
                          className="px-2.5 py-1.5 text-[11px] font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          {copy.chRemoveBarImg}
                        </button>
                      )}
                    </div>

                    {/* Color Swatches */}
                    <div className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-600">
                        {copy.mapSignColor}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <input
                          type="color"
                          value={selectedMarker.color}
                          onChange={(e) => updateMarker(selectedMarker.id, { color: e.target.value })}
                          className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                        />
                        {COLOR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateMarker(selectedMarker.id, { color: hex })}
                            className={`w-5 h-5 rounded-full border cursor-pointer ${
                              selectedMarker.color.toLowerCase() === hex.toLowerCase()
                                ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                                : 'border-black/15'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Size, Pulse & Label Toggles */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.mapSignSize}</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {Math.round(selectedMarker.size * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={65}
                        max={160}
                        step={5}
                        value={Math.round(selectedMarker.size * 100)}
                        onChange={(e) =>
                          updateMarker(selectedMarker.id, { size: Number(e.target.value) / 100 })
                        }
                        className="studio-slider"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedMarker.showPulse}
                          onChange={(e) =>
                            updateMarker(selectedMarker.id, { showPulse: e.target.checked })
                          }
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span>{copy.mapRadarPulse}</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedMarker.showLabel}
                          onChange={(e) =>
                            updateMarker(selectedMarker.id, { showLabel: e.target.checked })
                          }
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span>{copy.mapShowPinLabel}</span>
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setToolMode('connect');
                        setConnectFromId(selectedMarker.id);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{copy.mapConnectFromHere}</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    {copy.mapSelectLocHint}
                  </p>
                )}

                {/* All Locations List */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.mapAllLocations} ({config.markers.length})
                  </span>
                  <div className="space-y-1">
                    {config.markers.map((m) => {
                      const active =
                        selectedTarget?.type === 'marker' && selectedTarget.id === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedTarget({ type: 'marker', id: m.id });
                            setToolMode('select');
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-start cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                              style={{ backgroundColor: m.color }}
                            />
                            <span className="text-xs font-semibold text-slate-800 truncate">
                              {m.label}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0" dir="ltr">
                            {m.role === 'main' ? 'HQ' : `${m.appearAt.toFixed(1)}s`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 3: CONNECTIONS & ROUTES ==================== */}
            {leftTab === 'connections' && (
              <section className="space-y-4">
                {/* Play Pattern: Sequential vs Simultaneous vs Wave vs Custom */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.mapPlayPattern}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['sequential', copy.mapModeSequential],
                        ['simultaneous', copy.mapModeSimultaneous],
                        ['wave', copy.mapModeWave],
                        ['custom', copy.mapModeCustom],
                      ] as [MapPlayMode, string][]
                    ).map(([pm, lbl]) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => applyPlayMode(pm)}
                        className={`px-2.5 py-2 text-[11px] font-semibold rounded-lg border cursor-pointer truncate ${
                          config.playMode === pm
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Central Point Selector: Pick ANY point so all lines originate from it */}
                {config.markers.length >= 2 && (
                  <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2">
                    <label className="block text-xs font-semibold text-slate-900">
                      {copy.mapCentralPointLabel}
                    </label>
                    <select
                      value={centralMarker?.id ?? ''}
                      onChange={(e) => setAsCentralPoint(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-amber-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    >
                      {config.markers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} {m.role === 'main' ? '(Central)' : ''}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => centralMarker && setAsCentralPoint(centralMarker.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>{copy.mapRadiateFromCentral}</span>
                    </button>
                    <label className="flex items-start gap-2 pt-0.5 text-[11px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoConnectFromCentral}
                        onChange={(e) => setAutoConnectFromCentral(e.target.checked)}
                        className="w-3.5 h-3.5 mt-0.5 rounded text-blue-600 shrink-0"
                      />
                      <span className="leading-snug">{copy.mapAutoConnectCentral}</span>
                    </label>
                  </div>
                )}

                {/* 1-Click Auto-Connect Builders */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.mapQuickConnect}
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={connectMainToAllBranches}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>{copy.mapConnectHqAll}</span>
                    </button>
                    <button
                      type="button"
                      onClick={chainAllInOrder}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{copy.mapChainAll}</span>
                    </button>
                  </div>
                </div>

                {/* Speed & Scene Duration */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{copy.mapArrowSpeed}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {config.routeSpeedSec.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.35}
                      max={2.6}
                      step={0.05}
                      value={config.routeSpeedSec}
                      onChange={(e) =>
                        updateConfig({ routeSpeedSec: Number(e.target.value) }, true)
                      }
                      className="studio-slider"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] text-slate-600">
                      {copy.brollSceneDuration}
                    </span>
                    <div className="grid grid-cols-6 gap-1" dir="ltr">
                      {DURATION_OPTIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => updateConfig({ duration: sec })}
                          className={`py-1 text-xs font-mono rounded-md border cursor-pointer ${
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

                {/* Selected Connection Inspector */}
                {selectedConnection && (
                  <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {markerMap.get(selectedConnection.fromId)?.label ?? '?'} →{' '}
                        {markerMap.get(selectedConnection.toId)?.label ?? '?'}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateConnection(selectedConnection.id, {
                              fromId: selectedConnection.toId,
                              toId: selectedConnection.fromId,
                            })
                          }
                          className="p-1 text-slate-600 hover:bg-white rounded-md cursor-pointer"
                          title={copy.flowArrowReverse}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteConnection(selectedConnection.id)}
                          className="p-1 text-red-600 hover:bg-red-100 rounded-md cursor-pointer"
                          title={copy.removeItem}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Route Line Style */}
                    <div className="grid grid-cols-2 gap-1">
                      {MAP_ROUTE_STYLES.map((rs) => (
                        <button
                          key={rs.id}
                          type="button"
                          onClick={() => {
                            setNewRouteStyle(rs.id);
                            updateConnection(selectedConnection.id, { style: rs.id });
                          }}
                          className={`px-2 py-1.5 text-[11px] rounded-md border text-start truncate cursor-pointer ${
                            selectedConnection.style === rs.id
                              ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {lang === 'ur' ? rs.labelUr : rs.labelEn}
                        </button>
                      ))}
                    </div>

                    {/* Arrowhead / Moving Icon */}
                    <div className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-600">
                        {copy.mapTravelerHead}
                      </span>
                      <div className="grid grid-cols-5 gap-1">
                        {(
                          [
                            ['arrow', 'Arrow'],
                            ['plane', 'Plane'],
                            ['truck', 'Truck'],
                            ['dot', 'Dot'],
                            ['none', 'None'],
                          ] as [MapRouteHead, string][]
                        ).map(([hd, lbl]) => (
                          <button
                            key={hd}
                            type="button"
                            onClick={() => updateConnection(selectedConnection.id, { head: hd })}
                            className={`py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                              selectedConnection.head === hd
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Route Color */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <input
                        type="color"
                        value={selectedConnection.color}
                        onChange={(e) => {
                          setNewRouteColor(e.target.value);
                          updateConnection(selectedConnection.id, { color: e.target.value });
                        }}
                        className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer"
                      />
                      {COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            setNewRouteColor(hex);
                            updateConnection(selectedConnection.id, { color: hex });
                          }}
                          className={`w-5 h-5 rounded-full border cursor-pointer ${
                            selectedConnection.color.toLowerCase() === hex.toLowerCase()
                              ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                              : 'border-black/15'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>

                    {/* Curve & Thickness */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-slate-600">{copy.flowCurveBend}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {Math.round(selectedConnection.curve * 100)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-55}
                          max={55}
                          value={Math.round(selectedConnection.curve * 100)}
                          onChange={(e) =>
                            updateConnection(selectedConnection.id, {
                              curve: Number(e.target.value) / 100,
                            })
                          }
                          className="studio-slider"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-slate-600">{copy.flowArrowThickness}</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {selectedConnection.thickness}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={14}
                          value={selectedConnection.thickness}
                          onChange={(e) =>
                            updateConnection(selectedConnection.id, {
                              thickness: Number(e.target.value),
                            })
                          }
                          className="studio-slider"
                        />
                      </div>
                    </div>

                    {/* Route Label + Manual Start Time */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-0.5">
                        <label className="text-[10px] text-slate-600">{copy.mapRouteTag}</label>
                        <input
                          type="text"
                          value={selectedConnection.label}
                          onChange={(e) =>
                            updateConnection(selectedConnection.id, { label: e.target.value })
                          }
                          placeholder="e.g. 240 km"
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="text-[10px] text-slate-600">{copy.brollStartSec} (s)</label>
                        <input
                          type="number"
                          min={0}
                          max={config.duration}
                          step={0.1}
                          value={selectedConnection.startTime}
                          onChange={(e) =>
                            updateConnection(
                              selectedConnection.id,
                              { startTime: Math.max(0, Number(e.target.value) || 0) },
                              true
                            )
                          }
                          dir="ltr"
                          className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Connections List */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.mapAllConnections} ({config.connections.length})
                    </span>
                    {config.connections.length > 0 && (
                      <button
                        type="button"
                        onClick={() => updateConfig({ connections: [] })}
                        className="text-[11px] text-red-600 hover:underline cursor-pointer"
                      >
                        {copy.clearAll}
                      </button>
                    )}
                  </div>
                  <div className="space-y-1">
                    {config.connections.map((c) => {
                      const active =
                        selectedTarget?.type === 'connection' && selectedTarget.id === c.id;
                      const fromLabel = markerMap.get(c.fromId)?.label ?? '?';
                      const toLabel = markerMap.get(c.toId)?.label ?? '?';
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedTarget({ type: 'connection', id: c.id })}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-start cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: c.color }}
                            />
                            <span className="text-[11px] font-semibold text-slate-800 truncate">
                              {fromLabel} → {toLabel}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0" dir="ltr">
                            {c.startTime.toFixed(1)}s
                          </span>
                        </button>
                      );
                    })}
                    {config.connections.length === 0 && (
                      <p className="text-[11px] text-slate-500 py-2">
                        {copy.mapNoConnections}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Language Switch Footer */}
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

        {/* Right Stage + Multi-Track Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[540px] bg-slate-100/80">
          {/* Interactive Context Bar + Quick Start→End Date Inputs */}
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate font-medium text-slate-700">{stageHint}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {config.showDateCounter && (
                <div
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200"
                  dir="ltr"
                >
                  <CalendarIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <input
                    type="date"
                    value={config.startDate}
                    onChange={(e) => {
                      if (e.target.value) updateConfig({ startDate: e.target.value });
                    }}
                    title={copy.mapStartDate}
                    className="text-[11px] font-mono font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                  />
                  <span className="text-[11px] text-slate-400 font-bold">→</span>
                  <input
                    type="date"
                    value={config.endDate}
                    onChange={(e) => {
                      if (e.target.value) updateConfig({ endDate: e.target.value });
                    }}
                    title={copy.mapEndDate}
                    className="text-[11px] font-mono font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setSelectedTarget(null);
                  setConnectFromId(null);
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

          {/* Interactive Map Canvas */}
          <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden min-h-0">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={() => {
                setHoveredTarget(null);
                setPointerNorm(null);
              }}
              style={{ aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9' }}
              className={`max-w-full max-h-full w-auto h-auto rounded-xl shadow-sm border border-slate-300/80 bg-slate-950 ${canvasCursorClass}`}
            />
          </div>

          {/* Bottom Interactive Multi-Track Timeline */}
          <section
            className="h-[178px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
            onPointerMove={(e) => {
              if (isScrubbing) seekTo(timeFromClientX(e.clientX));
            }}
            onPointerUp={() => setIsScrubbing(false)}
            onPointerLeave={() => setIsScrubbing(false)}
          >
            {/* Playback Controls + Quick Sequential/Simultaneous Toggle */}
            <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && currentTime >= config.duration - 0.05) setCurrentTime(0);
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

              {/* Quick Sequence vs Simultaneous Switcher right on Timeline */}
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg">
                {(
                  [
                    ['sequential', copy.mapModeSequential],
                    ['simultaneous', copy.mapModeSimultaneous],
                    ['wave', copy.mapModeWave],
                  ] as [MapPlayMode, string][]
                ).map(([pm, lbl]) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => applyPlayMode(pm)}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                      config.playMode === pm
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Time Ruler + Route Track Bars */}
            <div className="flex-1 flex flex-col px-4 py-1.5 gap-1.5 overflow-hidden" dir="ltr">
              <div
                ref={rulerRef}
                onPointerDown={(e) => {
                  setIsScrubbing(true);
                  seekTo(timeFromClientX(e.clientX));
                }}
                className="relative h-5 border-b border-slate-200 cursor-ew-resize shrink-0"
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
                <div
                  style={{ left: `${playheadPct}%` }}
                  className="absolute top-0 bottom-[-96px] w-0.5 bg-blue-600 pointer-events-none z-20"
                >
                  <div className="w-2.5 h-2.5 -ml-[4px] -mt-0.5 rounded-full bg-blue-600 border-2 border-white shadow-xs" />
                </div>
              </div>

              {/* Scrollable Route Bars */}
              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {config.connections.map((c) => {
                  const leftPct = Math.min(100, (c.startTime / Math.max(0.1, config.duration)) * 100);
                  const widthPct = Math.max(
                    4,
                    Math.min(100 - leftPct, (c.duration / Math.max(0.1, config.duration)) * 100)
                  );
                  const active =
                    selectedTarget?.type === 'connection' && selectedTarget.id === c.id;
                  const fromName = markerMap.get(c.fromId)?.label ?? '?';
                  const toName = markerMap.get(c.toId)?.label ?? '?';

                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedTarget({ type: 'connection', id: c.id });
                        setLeftTab('connections');
                      }}
                      className={`relative h-5 rounded bg-slate-100 border cursor-pointer overflow-hidden ${
                        active ? 'border-blue-500' : 'border-slate-200/80'
                      }`}
                    >
                      <div
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: c.color,
                        }}
                        className="absolute inset-y-0.5 rounded-sm px-1.5 flex items-center"
                      >
                        <span className="text-[9px] font-semibold text-slate-950 truncate">
                          {fromName} → {toName}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {config.connections.length === 0 && (
                  <p className="text-[11px] text-slate-400 py-2 text-center">
                    {copy.mapNoConnections}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Export Result Toast */}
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
