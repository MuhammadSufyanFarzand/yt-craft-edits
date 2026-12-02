import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowUp,
  Ban,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Rows3,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { loadImageElement } from '../../lib/bgRemover';
import { CopySet, Lang } from '../../lib/i18n';
import {
  exportMotionIconPng,
  getIconCanvasSize,
  MotionIconHitBox,
  MotionIconVideoExportResult,
  recordMotionIconVideo,
  renderMotionIconFrame,
} from '../../lib/motionIconsEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  ALL_MOTION_ICONS,
  applyTemplateToClip,
  createStudioMotionIconConfig,
  createTimelineClipFromSpec,
  getIconBrandCssBackground,
  getMotionIconById,
  hasAnySurroundingFx,
  ICON_3D_ANIMATIONS,
  ICON_3D_MATERIALS,
  ICON_3D_PLATES,
  ICON_BG_GRADIENTS,
  ICON_CATEGORIES,
  ICON_FX_PRESETS,
  IconBgMode,
  IconExitAnim,
  IconFxPatch,
  IconSvgNode,
  isBrightHexColor,
  MOTION_ICON_TEMPLATES,
  MotionIconCategory,
  MotionIconConfig,
  MotionIconSpec,
  MotionIconTemplateId,
  MotionIconTimelineClip,
  NO_FX_PATCH,
} from '../../types/motionicons';

import { MasterClipDraft } from '../../types/masterStudio';

type LeftTab = 'icons' | 'motion' | 'style';
type IconPickMode = 'replace' | 'add-inline' | 'add-track';

interface MotionIconsStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

const DURATION_OPTIONS = [4, 6, 8, 10, 15, 20, 30];
const QUICK_SOCIAL_CYCLE = [
  'social-youtube',
  'social-instagram',
  'social-tiktok',
  'social-facebook',
  'social-whatsapp',
  'social-x-twitter',
  'social-snapchat',
  'social-linkedin',
  'social-telegram',
  'social-discord',
];
const COLOR_SWATCHES = [
  { p: '#FF0000', s: '#B91C1C', name: 'YouTube Red' },
  { p: '#E1306C', s: '#F77737', name: 'Instagram' },
  { p: '#1877F2', s: '#1D4ED8', name: 'Facebook Blue' },
  { p: '#25D366', s: '#128C7E', name: 'WhatsApp Green' },
  { p: '#FACC15', s: '#DC2626', name: 'Hazard' },
  { p: '#9333EA', s: '#EC4899', name: 'Plot Twist' },
  { p: '#0EA5E9', s: '#2563EB', name: 'Zoom Cyan' },
  { p: '#F59E0B', s: '#B45309', name: 'Gold' },
];

const QUICK_SEARCH_TOPICS = [
  { key: 'social', en: 'Social Media', ur: 'سوشل میڈیا' },
  { key: 'warning', en: 'Warning', ur: 'وارننگ' },
  { key: 'question', en: 'Question', ur: 'کویسچن' },
  { key: 'twist', en: 'Twist', ur: 'ٹویسٹ' },
  { key: 'budget', en: 'Budget', ur: 'بجٹ' },
  { key: 'zoom', en: 'Zoom', ur: 'زوم' },
];

/** Renders any IconSvgNode[] cleanly as a lightweight crisp 24x24 inline SVG */
const MiniVectorSvg = React.memo(function MiniVectorSvg({
  nodes,
  className = 'w-6 h-6',
}: {
  nodes: IconSvgNode[];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {nodes.map(([tag, attrs], idx) => {
        if (tag === 'path') return <path key={idx} {...attrs} />;
        if (tag === 'circle') return <circle key={idx} {...attrs} />;
        if (tag === 'rect') return <rect key={idx} {...attrs} />;
        if (tag === 'line') return <line key={idx} {...attrs} />;
        if (tag === 'polyline') return <polyline key={idx} {...attrs} />;
        if (tag === 'polygon') return <polygon key={idx} {...attrs} />;
        if (tag === 'ellipse') return <ellipse key={idx} {...attrs} />;
        return null;
      })}
    </svg>
  );
});

/** Renders social media app icons inside their official brand-colored tile/coin badge */
const BrandIconBadge = React.memo(function BrandIconBadge({
  icon,
  size = 'md',
}: {
  icon: MotionIconSpec;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const isSocial = icon.category === 'social-media';
  if (!isSocial) {
    const iconCls =
      size === 'xs'
        ? 'w-4 h-4 shrink-0'
        : size === 'sm'
        ? 'w-5 h-5 shrink-0'
        : size === 'lg'
        ? 'w-6 h-6 shrink-0'
        : 'w-5 h-5 shrink-0';
    return <MiniVectorSvg nodes={icon.nodes} className={iconCls} />;
  }

  const boxCls =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'sm'
      ? 'w-7 h-7'
      : size === 'lg'
      ? 'w-9 h-9'
      : 'w-8 h-8';
  const svgCls =
    size === 'xs'
      ? 'w-3 h-3'
      : size === 'sm'
      ? 'w-4 h-4'
      : size === 'lg'
      ? 'w-5 h-5'
      : 'w-4 h-4';
  const radiusCls = icon.recommendedPlate === 'circle-coin' ? 'rounded-full' : 'rounded-lg';
  const bg = getIconBrandCssBackground(icon);
  const fg = icon.recommendedIconColor ?? '#FFFFFF';
  const chromatic = icon.brandChromaticAccent;

  return (
    <span
      className={`${boxCls} ${radiusCls} inline-flex items-center justify-center shrink-0 shadow-2xs border border-black/10 relative`}
      style={{ background: bg, color: fg }}
    >
      {chromatic ? (
        <span
          className="relative inline-flex items-center justify-center"
          style={{
            filter: `drop-shadow(-1px -0.6px 0 ${chromatic[0]}) drop-shadow(1px 0.6px 0 ${chromatic[1]})`,
          }}
        >
          <MiniVectorSvg nodes={icon.nodes} className={svgCls} />
        </span>
      ) : (
        <MiniVectorSvg nodes={icon.nodes} className={svgCls} />
      )}
    </span>
  );
});

const PAGE_STEP = 96;

export function MotionIconsStudio({
  lang,
  onChangeLang,
  copy,
  onSendToMaster,
}: MotionIconsStudioProps) {
  const [config, setConfig] = useState<MotionIconConfig>(() =>
    createStudioMotionIconConfig('16:9')
  );
  const [selectedClipId, setSelectedClipId] = useState<string>('clip-initial-1');
  const [iconPickMode, setIconPickMode] = useState<IconPickMode>('replace');
  const [leftTab, setLeftTab] = useState<LeftTab>('icons');
  const [categoryFilter, setCategoryFilter] = useState<MotionIconCategory | 'all'>('social-media');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [autoApplyStyle, setAutoApplyStyle] = useState<boolean>(true);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_STEP);
  const [galleryOpen, setGalleryOpen] = useState<boolean>(false);
  const [galleryLimit, setGalleryLimit] = useState<number>(160);

  // Playback
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loop, setLoop] = useState<boolean>(true);

  // Background image upload
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const createdUrlsRef = useRef<string[]>([]);

  // Timeline scrub, drag & canvas hit-test refs
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<MotionIconHitBox[]>([]);
  const canvasDragRef = useRef<{
    clipId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const timelineDragRef = useRef<{
    kind: 'move' | 'resize';
    clipId: string;
    startClientX: number;
    origStart: number;
    origDur: number;
  } | null>(null);

  // Export
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<MotionIconVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  const timelineClips = useMemo(
    () => config.timelineClips ?? [],
    [config.timelineClips]
  );

  const selectedClip: MotionIconTimelineClip = useMemo(() => {
    const found = timelineClips.find((c) => c.id === selectedClipId);
    if (found) return found;
    if (timelineClips.length > 0) return timelineClips[0];
    return createTimelineClipFromSpec(getMotionIconById(config.iconId), {
      id: 'fallback',
      duration: config.duration,
      template: config,
    });
  }, [timelineClips, selectedClipId, config]);

  // Effective config view bound to the currently selected clip (so all Motion/Style controls edit the selected clip)
  const activeClipConfig: MotionIconConfig = useMemo(
    () => ({
      ...config,
      iconId: selectedClip.iconId,
      animation: selectedClip.animation,
      material: selectedClip.material,
      plateShape: selectedClip.plateShape,
      primaryColor: selectedClip.primaryColor,
      secondaryColor: selectedClip.secondaryColor,
      iconColor: selectedClip.iconColor,
      depth3D: selectedClip.depth3D,
      tiltX: selectedClip.tiltX,
      tiltY: selectedClip.tiltY,
      scale: selectedClip.scale,
      strokeWidth: selectedClip.strokeWidth,
      speed: selectedClip.speed,
      exitAnim: selectedClip.exitAnim,
      showShadow: selectedClip.showShadow,
      showRings: selectedClip.showRings,
      showParticles: selectedClip.showParticles,
      showSheen: selectedClip.showSheen,
      showGlow: selectedClip.showGlow,
      fxLightning: selectedClip.fxLightning,
      fxOrbitRings: selectedClip.fxOrbitRings,
      fxRays: selectedClip.fxRays,
      fxFireEmbers: selectedClip.fxFireEmbers,
      fxRadar: selectedClip.fxRadar,
      fxConfetti: selectedClip.fxConfetti,
      fxHud: selectedClip.fxHud,
      fxIntensity: selectedClip.fxIntensity,
      showLabel: selectedClip.showLabel,
      labelText: selectedClip.labelText,
      labelColor: selectedClip.labelColor,
      renderMode: selectedClip.renderMode ?? config.renderMode ?? '3d',
      revealStyle: selectedClip.revealStyle ?? config.revealStyle ?? 'default',
    }),
    [config, selectedClip]
  );

  const activeIcon = useMemo(() => getMotionIconById(selectedClip.iconId), [selectedClip.iconId]);
  const { width: canvasW, height: canvasH } = getIconCanvasSize(config.aspect);

  // Group clips into stacked tracks (highest track on top, like NLE timelines)
  const trackIndices = useMemo(() => {
    const maxTrack = timelineClips.reduce((m, c) => Math.max(m, c.trackIndex), 0);
    const list: number[] = [];
    for (let i = maxTrack; i >= 0; i--) list.push(i);
    return list;
  }, [timelineClips]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: ALL_MOTION_ICONS.length };
    for (const ic of ALL_MOTION_ICONS) {
      map[ic.category] = (map[ic.category] || 0) + 1;
    }
    return map;
  }, []);

  const filteredIcons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_MOTION_ICONS.filter((ic) => {
      if (categoryFilter !== 'all' && ic.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ic.name.toLowerCase().includes(q) ||
        (ic.nameUr ? ic.nameUr.toLowerCase().includes(q) : false) ||
        ic.keywords.toLowerCase().includes(q) ||
        ic.id.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  // Reset pagination when filter or search changes
  useEffect(() => {
    setVisibleLimit(PAGE_STEP);
    setGalleryLimit(160);
  }, [categoryFilter, searchQuery]);

  // Cleanup URLs
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Playback 60 FPS RAF loop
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

  // Global mouse move/up for timeline clip dragging & resizing
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const drag = timelineDragRef.current;
      if (!drag) return;
      const ruler = rulerRef.current;
      if (!ruler) return;
      const rect = ruler.getBoundingClientRect();
      const dxSec = ((e.clientX - drag.startClientX) / Math.max(1, rect.width)) * config.duration;

      setConfig((prev) => {
        const clips = prev.timelineClips ?? [];
        const nextClips = clips.map((c) => {
          if (c.id !== drag.clipId) return c;
          if (drag.kind === 'move') {
            const nextStart = Number(Math.max(0, drag.origStart + dxSec).toFixed(2));
            return { ...c, startTime: nextStart };
          }
          const nextDur = Number(Math.max(0.5, Math.min(30, drag.origDur + dxSec)).toFixed(2));
          return { ...c, duration: nextDur };
        });
        const maxEnd = nextClips.reduce((m, c) => Math.max(m, c.startTime + c.duration), prev.duration);
        return {
          ...prev,
          duration: Math.min(60, Math.max(prev.duration, Math.ceil(maxEnd))),
          timelineClips: nextClips,
        };
      });
    };

    const onUp = () => {
      timelineDragRef.current = null;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [config.duration]);

  // Render Live Full-HD 3D Motion Frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    renderMotionIconFrame(ctx, canvasW, canvasH, config, currentTime, {
      isRecording: false,
      bgImage,
      selectedClipId: selectedClip.id,
      hitBoxesOut: hitBoxesRef.current,
    });
  }, [config, currentTime, canvasW, canvasH, bgImage, selectedClip.id]);

  // Update project-level fields OR selected clip fields seamlessly
  const updateConfig = (patch: Partial<MotionIconConfig>) => {
    setConfig((prev) => {
      const {
        aspect,
        bgMode,
        bgColor,
        bgGradientId,
        duration: projDuration,
        timelineClips: explicitClips,
        ...clipPatch
      } = patch;

      const hasClipPatch = Object.keys(clipPatch).length > 0;
      const currentClips = explicitClips ?? prev.timelineClips ?? [];
      const targetId = currentClips.some((c) => c.id === selectedClipId)
        ? selectedClipId
        : currentClips[0]?.id;

      const updatedClips =
        hasClipPatch && targetId
          ? currentClips.map((c) =>
              c.id === targetId
                ? ({
                    ...c,
                    ...(clipPatch as Partial<MotionIconTimelineClip>),
                  } as MotionIconTimelineClip)
                : c
            )
          : currentClips;

      return {
        ...prev,
        ...patch,
        aspect: aspect ?? prev.aspect,
        bgMode: bgMode ?? prev.bgMode,
        bgColor: bgColor ?? prev.bgColor,
        bgGradientId: bgGradientId ?? prev.bgGradientId,
        duration: projDuration ?? prev.duration,
        timelineClips: updatedClips,
      };
    });
  };

  const updateSelectedClip = (patch: Partial<MotionIconTimelineClip>) => {
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      const targetId = clips.some((c) => c.id === selectedClipId) ? selectedClipId : clips[0]?.id;
      if (!targetId) return prev;
      const nextClips = clips.map((c) => (c.id === targetId ? { ...c, ...patch } : c));
      const maxEnd = nextClips.reduce((m, c) => Math.max(m, c.startTime + c.duration), prev.duration);
      return {
        ...prev,
        duration: Math.min(60, Math.max(prev.duration, Math.ceil(maxEnd))),
        timelineClips: nextClips,
      };
    });
  };

  // Pick next distinct social icon when user hits '+' directly on a track
  const pickNextSocialIcon = (existingClips: MotionIconTimelineClip[]): MotionIconSpec => {
    const used = new Set(existingClips.map((c) => c.iconId));
    for (const sid of QUICK_SOCIAL_CYCLE) {
      if (!used.has(sid)) return getMotionIconById(sid);
    }
    const idx = existingClips.length % QUICK_SOCIAL_CYCLE.length;
    return getMotionIconById(QUICK_SOCIAL_CYCLE[idx]);
  };

  // Add an icon sequentially in the SAME track line right after its last clip
  const addIconInlineOnTrack = (trackIndex: number, spec?: MotionIconSpec) => {
    let newId = '';
    let jumpSec = 0;
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      const ic = spec ?? pickNextSocialIcon(clips);
      const rowClips = clips.filter((c) => c.trackIndex === trackIndex);
      const lastEnd = rowClips.reduce((m, c) => Math.max(m, c.startTime + c.duration), 0);
      const lastInRow = rowClips[rowClips.length - 1];
      const clipDur = lastInRow ? Math.min(4, Math.max(2, lastInRow.duration)) : 3;
      const newClip = createTimelineClipFromSpec(ic, {
        trackIndex,
        startTime: lastEnd,
        duration: clipDur,
        x: lastInRow ? lastInRow.x : 0.5,
        y: lastInRow ? lastInRow.y : 0.5,
        scale: lastInRow ? lastInRow.scale : 1.0,
        template: autoApplyStyle ? undefined : prev,
        activeTemplate: prev.activeTemplate ?? 'studio-3d',
        clipIndex: clips.length,
      });
      newId = newClip.id;
      jumpSec = newClip.startTime;
      const nextClips = [...clips, newClip];
      const neededDur = Math.max(prev.duration, Math.ceil(newClip.startTime + newClip.duration));
      return {
        ...prev,
        iconId: ic.id,
        duration: Math.min(60, neededDur),
        timelineClips: nextClips,
      };
    });
    if (newId) {
      setSelectedClipId(newId);
      setCurrentTime(jumpSec);
      setIsPlaying(true);
    }
  };

  // Add an icon on a NEW stacked track (above existing tracks) & smartly auto-space simultaneous icons
  const addIconOnNewTrack = (spec?: MotionIconSpec) => {
    let newId = '';
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      const ic = spec ?? pickNextSocialIcon(clips);
      const maxTrack = clips.reduce((m, c) => Math.max(m, c.trackIndex), -1);
      const nextTrack = maxTrack + 1;

      // Smart horizontal spacing for simultaneous icons so they don't hide behind each other
      const countAfter = clips.length + 1;
      const autoScale =
        countAfter <= 1 ? 1.0 : countAfter === 2 ? 0.78 : countAfter === 3 ? 0.65 : countAfter <= 5 ? 0.54 : 0.46;

      // Spread all clips cleanly in a row if they overlap at t=0, or place new clip cleanly offset
      const newClip = createTimelineClipFromSpec(ic, {
        trackIndex: nextTrack,
        startTime: Number(Math.min(prev.duration - 1, Math.max(0, nextTrack * 0.25)).toFixed(2)),
        duration: Math.max(2.5, Number((prev.duration - nextTrack * 0.25).toFixed(2))),
        x: 0.5,
        y: 0.5,
        scale: autoScale,
        template: autoApplyStyle ? undefined : prev,
        activeTemplate: prev.activeTemplate ?? 'studio-3d',
        clipIndex: clips.length,
      });
      newId = newClip.id;

      const allClips = [...clips, newClip];
      // Auto-distribute positions horizontally across the canvas so every newly added track icon is immediately visible
      const margin = prev.aspect === '9:16' ? 0.2 : 0.16;
      const arranged = allClips.map((c, idx) => {
        const frac = allClips.length === 1 ? 0.5 : idx / (allClips.length - 1);
        if (prev.aspect === '9:16') {
          return {
            ...c,
            x: 0.5,
            y: Number((0.18 + frac * 0.64).toFixed(3)),
            scale: Math.min(c.scale, autoScale),
          };
        }
        return {
          ...c,
          x: Number((margin + frac * (1 - margin * 2)).toFixed(3)),
          y: 0.5,
          scale: Math.min(c.scale, autoScale),
        };
      });

      const maxEnd = arranged.reduce((m, c) => Math.max(m, c.startTime + c.duration), prev.duration);
      return {
        ...prev,
        iconId: ic.id,
        duration: Math.min(60, Math.ceil(maxEnd)),
        timelineClips: arranged,
      };
    });
    if (newId) {
      setSelectedClipId(newId);
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  // 1-Click Layout Presets for Multi-Icon Compositions
  const arrangeClipsHorizontalRow = () => {
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      if (clips.length === 0) return prev;
      const n = clips.length;
      const autoScale = n <= 1 ? 1.0 : n === 2 ? 0.8 : n === 3 ? 0.66 : n <= 5 ? 0.54 : 0.44;
      const margin = n <= 2 ? 0.28 : n === 3 ? 0.2 : 0.14;
      const nextClips = clips.map((c, idx) => ({
        ...c,
        trackIndex: idx,
        startTime: Number((idx * 0.2).toFixed(2)),
        duration: Math.max(2.5, Number((prev.duration - idx * 0.2).toFixed(2))),
        x: n === 1 ? 0.5 : Number((margin + (idx / (n - 1)) * (1 - margin * 2)).toFixed(3)),
        y: 0.5,
        scale: autoScale,
      }));
      return { ...prev, timelineClips: nextClips };
    });
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const arrangeClipsVerticalStack = () => {
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      if (clips.length === 0) return prev;
      const n = clips.length;
      const autoScale = n <= 1 ? 1.0 : n === 2 ? 0.72 : n === 3 ? 0.56 : n <= 5 ? 0.44 : 0.38;
      const marginY = n <= 2 ? 0.28 : 0.16;
      const nextClips = clips.map((c, idx) => ({
        ...c,
        trackIndex: idx,
        startTime: Number((idx * 0.2).toFixed(2)),
        duration: Math.max(2.5, Number((prev.duration - idx * 0.2).toFixed(2))),
        x: 0.5,
        y: n === 1 ? 0.5 : Number((marginY + (idx / (n - 1)) * (1 - marginY * 2)).toFixed(3)),
        scale: autoScale,
      }));
      return { ...prev, timelineClips: nextClips };
    });
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const arrangeClipsSingleTrackSequence = () => {
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      if (clips.length === 0) return prev;
      let cursor = 0;
      const nextClips = clips.map((c) => {
        const dur = Math.max(1.5, Math.min(4, c.duration));
        const placed: MotionIconTimelineClip = {
          ...c,
          trackIndex: 0,
          startTime: Number(cursor.toFixed(2)),
          duration: Number(dur.toFixed(2)),
          x: 0.5,
          y: 0.5,
          scale: 1.0,
        };
        cursor += dur;
        return placed;
      });
      return {
        ...prev,
        duration: Math.min(60, Math.max(4, Math.ceil(cursor))),
        timelineClips: nextClips,
      };
    });
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const duplicateSelectedClip = () => {
    let dupId = '';
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      const src = clips.find((c) => c.id === selectedClip.id);
      if (!src) return prev;
      const copyClip: MotionIconTimelineClip = {
        ...src,
        id: `ic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        trackIndex: src.trackIndex + 1,
        x: Number(Math.min(0.88, src.x + 0.12).toFixed(3)),
        y: Number(Math.min(0.85, src.y + 0.06).toFixed(3)),
      };
      dupId = copyClip.id;
      return { ...prev, timelineClips: [...clips, copyClip] };
    });
    if (dupId) setSelectedClipId(dupId);
  };

  const deleteSelectedClip = () => {
    if (timelineClips.length <= 1) return;
    setConfig((prev) => {
      const remaining = (prev.timelineClips ?? []).filter((c) => c.id !== selectedClip.id);
      if (remaining.length > 0) {
        setSelectedClipId(remaining[0].id);
      }
      return { ...prev, timelineClips: remaining };
    });
  };

  const moveSelectedClipTrack = (delta: 1 | -1) => {
    updateSelectedClip({ trackIndex: Math.max(0, selectedClip.trackIndex + delta) });
  };

  // Apply selected global template to ALL icons on the timeline at once
  const applyTemplateToAll = (templateId: MotionIconTemplateId) => {
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      const hasMultiTracks = new Set(clips.map((c) => c.trackIndex)).size > 1;
      const nextClips = clips.map((clip, idx) => {
        const styled = applyTemplateToClip(clip, templateId, idx);
        // For stacked/multi-track simultaneous compositions, add crisp staggered reveal on wave/variety templates
        if (hasMultiTracks && clips.length > 1) {
          const staggerStep =
            templateId === 'variety-reveal'
              ? 0.32
              : templateId === 'wave-cascade'
              ? 0.24
              : templateId === 'spotlight-showcase' || templateId === 'cyber-orbit'
              ? 0.22
              : 0.16;
          const st = Number(Math.min(Math.max(0, prev.duration - 1.5), idx * staggerStep).toFixed(2));
          const dur = Number(Math.max(2.0, prev.duration - st).toFixed(2));
          return { ...styled, startTime: st, duration: dur };
        }
        return styled;
      });

      const first = nextClips[0];
      return {
        ...prev,
        activeTemplate: templateId,
        renderMode: first?.renderMode ?? (templateId === 'flat-2d' || templateId === 'wave-cascade' ? '2d' : '3d'),
        revealStyle: first?.revealStyle ?? 'default',
        depth3D: first?.depth3D ?? prev.depth3D,
        tiltX: first?.tiltX ?? prev.tiltX,
        tiltY: first?.tiltY ?? prev.tiltY,
        animation: first?.animation ?? prev.animation,
        showShadow: first?.showShadow ?? prev.showShadow,
        showRings: first?.showRings ?? prev.showRings,
        showParticles: first?.showParticles ?? prev.showParticles,
        showSheen: first?.showSheen ?? prev.showSheen,
        showGlow: first?.showGlow ?? prev.showGlow,
        fxOrbitRings: first?.fxOrbitRings ?? prev.fxOrbitRings,
        fxRays: first?.fxRays ?? prev.fxRays,
        timelineClips: nextClips,
      };
    });
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleSelectIcon = (ic: MotionIconSpec, forceMode?: IconPickMode) => {
    const mode = forceMode ?? iconPickMode;
    if (mode === 'add-inline') {
      addIconInlineOnTrack(selectedClip.trackIndex, ic);
      setGalleryOpen(false);
      return;
    }
    if (mode === 'add-track') {
      addIconOnNewTrack(ic);
      setGalleryOpen(false);
      return;
    }

    // Default: Replace currently selected clip's icon while keeping active template (2D / 3D / Reveal style)
    setConfig((prev) => {
      const clips = prev.timelineClips ?? [];
      const targetIdx = Math.max(
        0,
        clips.findIndex((c) => c.id === selectedClip.id)
      );
      const activeTpl = prev.activeTemplate ?? 'studio-3d';
      const nextClips = clips.map((c, idx) => {
        if (c.id !== selectedClip.id) return c;
        const baseReplaced: MotionIconTimelineClip = !autoApplyStyle
          ? { ...c, iconId: ic.id }
          : {
              ...c,
              iconId: ic.id,
              animation: ic.recommendedAnim ?? c.animation,
              material: ic.recommendedMaterial ?? c.material,
              plateShape: ic.recommendedPlate ?? c.plateShape,
              primaryColor: ic.recommendedColor ?? c.primaryColor,
              secondaryColor: ic.recommendedColor2 ?? c.secondaryColor,
              iconColor: ic.recommendedIconColor ?? '#FFFFFF',
              labelText: ic.recommendedLabel ?? ic.name.toUpperCase(),
            };
        return autoApplyStyle ? applyTemplateToClip(baseReplaced, activeTpl, idx) : baseReplaced;
      });
      const updatedTarget = nextClips[targetIdx];
      return {
        ...prev,
        iconId: ic.id,
        primaryColor: updatedTarget?.primaryColor ?? prev.primaryColor,
        secondaryColor: updatedTarget?.secondaryColor ?? prev.secondaryColor,
        iconColor: updatedTarget?.iconColor ?? prev.iconColor,
        timelineClips: nextClips,
      };
    });
    setGalleryOpen(false);
    setCurrentTime(selectedClip.startTime);
    setIsPlaying(true);
  };

  // Canvas pointer interaction: click to select any visible icon & drag to move (x, y)
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvasW;
    const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvasH;

    // Hit-test topmost clip first
    const boxes = hitBoxesRef.current;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (Math.hypot(px - b.cx, py - b.cy) <= b.radius) {
        const clip = timelineClips.find((c) => c.id === b.clipId);
        if (clip) {
          setSelectedClipId(clip.id);
          setIsPlaying(false);
          canvasDragRef.current = {
            clipId: clip.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origX: clip.x,
            origY: clip.y,
          };
        }
        return;
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const drag = canvasDragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - drag.startClientX) / Math.max(1, rect.width);
    const dy = (e.clientY - drag.startClientY) / Math.max(1, rect.height);
    const nextX = Number(Math.max(0.08, Math.min(0.92, drag.origX + dx)).toFixed(3));
    const nextY = Number(Math.max(0.1, Math.min(0.9, drag.origY + dy)).toFixed(3));
    setConfig((prev) => ({
      ...prev,
      timelineClips: (prev.timelineClips ?? []).map((c) =>
        c.id === drag.clipId ? { ...c, x: nextX, y: nextY } : c
      ),
    }));
  };

  const handleCanvasMouseUp = () => {
    canvasDragRef.current = null;
  };

  const handleUploadBg = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.push(url);
    loadImageElement(url).then((img) => {
      setBgImage(img);
      updateConfig({ bgMode: 'image' });
    });
  };

  const timeFromClientX = (clientX: number): number => {
    const el = rulerRef.current;
    if (!el) return currentTime;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * config.duration).toFixed(2));
  };

  const seekTo = (sec: number) => {
    setIsPlaying(false);
    setCurrentTime(Math.max(0, Math.min(config.duration, sec)));
  };

  const handleExportPng = async () => {
    try {
      const { blob, filename } = await exportMotionIconPng(config, currentTime, { bgImage });
      downloadBlob(blob, filename);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'PNG export failed');
    }
  };

  const handleExportVideo = async () => {
    setIsPlaying(false);
    setRecordError(null);
    setRecordedVideo(null);
    setRecordingPct(0);
    try {
      const res = await recordMotionIconVideo(config, { bgImage }, (pct, sec) => {
        setRecordingPct(pct);
        setCurrentTime(sec);
      });
      setRecordedVideo(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Video export failed');
    } finally {
      setRecordingPct(null);
    }
  };

  const activeAnimMeta =
    ICON_3D_ANIMATIONS.find((a) => a.id === activeClipConfig.animation) ?? ICON_3D_ANIMATIONS[0];
  const playheadPct = (currentTime / Math.max(0.1, config.duration)) * 100;
  const hasAnyFx = hasAnySurroundingFx(activeClipConfig);

  const isPresetActive = (patch: IconFxPatch): boolean =>
    (Object.keys(patch) as (keyof IconFxPatch)[]).every(
      (k) => Boolean(activeClipConfig[k]) === Boolean(patch[k])
    );

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[820px] lg:h-[900px]">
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

      {/* Top Studio Bar */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* 2 Video Formats: YouTube 16:9 & YouTube Shorts 9:16 */}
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

          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>
              {copy.icoBrowseAll} ({ALL_MOTION_ICONS.length.toLocaleString()})
            </span>
          </button>

          {/* Quick Transparent vs Dark Preview Toggle */}
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-lg">
            <button
              type="button"
              onClick={() => updateConfig({ bgMode: 'transparent' })}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.bgMode === 'transparent'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.frBgTransparentShort}
            </button>
            <button
              type="button"
              onClick={() => updateConfig({ bgMode: 'dark' })}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.bgMode === 'dark'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.chBgDark}
            </button>
            <button
              type="button"
              onClick={() => updateConfig({ bgMode: 'chroma' })}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                config.bgMode === 'chroma'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.colorGreen}
            </button>
          </div>

          {/* 1-Click Solo Icon (No Effects) Toggle */}
          <button
            type="button"
            onClick={() => {
              if (hasAnyFx) {
                updateConfig(NO_FX_PATCH);
              } else {
                updateConfig(ICON_FX_PRESETS[1].patch);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              !hasAnyFx
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            {!hasAnyFx ? <Ban className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5 text-blue-600" />}
            <span>{copy.icoNoFxBtn}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={() =>
                onSendToMaster({
                  name:
                    timelineClips.length > 1
                      ? `${lang === 'ur' && activeIcon.nameUr ? activeIcon.nameUr : activeIcon.name} +${timelineClips.length - 1}`
                      : lang === 'ur' && activeIcon.nameUr
                      ? activeIcon.nameUr
                      : activeIcon.name,
                  toolId: 'motion-icons',
                  duration: config.duration,
                  defaultTransparentBg: true,
                  defaultScale: timelineClips.length > 1 ? 0.92 : 0.62,
                  payload: {
                    kind: 'motion-icons',
                    config: {
                      ...config,
                      timelineClips: timelineClips.map((c) => ({ ...c })),
                    },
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
        {/* Left Control Rail */}
        <aside className="w-full lg:w-[376px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* 3 Focused Tabs */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['icons', `${copy.icoTabIcons} (${ALL_MOTION_ICONS.length})`],
                  ['motion', copy.icoTabMotion],
                  ['style', copy.icoTabMaterial],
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
            {/* ==================== TAB 1: 1,673 ICONS LIBRARY ==================== */}
            {leftTab === 'icons' && (
              <section className="space-y-3">
                {/* Live Search Input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.icoSearchPlaceholder}
                    className="w-full pl-8 pr-7 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Quick 1-Click Creator Topics (Social Media, Warning, Question, Twist, Budget, Zoom) */}
                <div className="flex flex-wrap gap-1">
                  {QUICK_SEARCH_TOPICS.map((topic) => {
                    const active =
                      topic.key === 'social'
                        ? categoryFilter === 'social-media' && !searchQuery
                        : searchQuery.trim().toLowerCase() === topic.key;
                    return (
                      <button
                        key={topic.key}
                        type="button"
                        onClick={() => {
                          if (topic.key === 'social') {
                            setSearchQuery('');
                            setCategoryFilter('social-media');
                          } else {
                            setCategoryFilter('all');
                            setSearchQuery(active ? '' : topic.key);
                          }
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:text-blue-700'
                        }`}
                      >
                        {lang === 'ur' ? topic.ur : topic.en}
                      </button>
                    );
                  })}
                </div>

                {/* Click Mode Switcher: Replace Selected vs Add in Same Line vs Add on New Track */}
                <div className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 space-y-1">
                  <span className="block text-[10px] font-semibold text-slate-600 px-0.5">
                    {lang === 'ur' ? 'آئیکن کلک کرنے پر:' : 'On icon click:'}
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['replace', lang === 'ur' ? 'منتخب بدلیں' : 'Replace'],
                        ['add-inline', lang === 'ur' ? '+ ایک لائن' : '+ Same Line'],
                        ['add-track', lang === 'ur' ? '+ نیا ٹریک' : '+ New Track'],
                      ] as [IconPickMode, string][]
                    ).map(([m, lbl]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setIconPickMode(m)}
                        className={`px-1.5 py-1 text-[10px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                          iconPickMode === m
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'bg-white text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Category Filter Bar */}
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {copy.calCatAll} ({ALL_MOTION_ICONS.length})
                  </button>
                  {ICON_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                        categoryFilter === cat.id
                          ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {lang === 'ur' ? cat.nameUr : cat.nameEn} ({categoryCounts[cat.id] ?? 0})
                    </button>
                  ))}
                </div>

                {/* Auto-Style toggle + match count */}
                <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500">
                  <span className="font-mono tabular-nums">
                    {filteredIcons.length.toLocaleString()} {copy.icoFoundLabel}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoApplyStyle}
                      onChange={(e) => setAutoApplyStyle(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-blue-600"
                    />
                    <span>{copy.icoAutoStyleToggle}</span>
                  </label>
                </div>

                {/* Crisp 4-Column Vector Icon Grid with Quick '+' Corner Add */}
                <div className="grid grid-cols-4 gap-1.5">
                  {filteredIcons.slice(0, visibleLimit).map((ic) => {
                    const selected = activeClipConfig.iconId === ic.id;
                    return (
                      <div key={ic.id} className="relative group">
                        <button
                          type="button"
                          onClick={() => handleSelectIcon(ic)}
                          title={lang === 'ur' && ic.nameUr ? ic.nameUr : ic.name}
                          className={`w-full flex flex-col items-center justify-center gap-1 p-2 rounded-xl border transition-all cursor-pointer ${
                            selected
                              ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/25'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-slate-50'
                          }`}
                        >
                          <BrandIconBadge icon={ic} size="md" />
                          <span className="text-[9px] font-medium leading-tight text-center w-full truncate">
                            {lang === 'ur' && ic.nameUr ? ic.nameUr : ic.name}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectIcon(
                              ic,
                              iconPickMode === 'add-inline' ? 'add-inline' : 'add-track'
                            );
                          }}
                          title={
                            lang === 'ur'
                              ? 'ٹائم لائن میں شامل کریں'
                              : 'Add icon to timeline'
                          }
                          className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xs cursor-pointer hover:bg-blue-700"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {filteredIcons.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-8">{copy.icoNoMatches}</p>
                )}

                {visibleLimit < filteredIcons.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + PAGE_STEP)}
                    className="w-full py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    {copy.icoLoadMore} ({(filteredIcons.length - visibleLimit).toLocaleString()})
                  </button>
                )}
              </section>
            )}

            {/* ==================== TAB 2: 3D MOTION, POSITION & FX ==================== */}
            {leftTab === 'motion' && (
              <section className="space-y-4">
                {/* Selected Clip Position, Timing & Track Controls */}
                <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/50 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white font-mono text-[10px] font-bold shrink-0">
                        T{selectedClip.trackIndex + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {lang === 'ur' && activeIcon.nameUr ? activeIcon.nameUr : activeIcon.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSelectedClipTrack(1)}
                        title={lang === 'ur' ? 'اوپر ٹریک پر لے جائیں' : 'Move Track Up'}
                        className="p-1 text-slate-600 hover:text-blue-700 bg-white border border-slate-200 rounded cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSelectedClipTrack(-1)}
                        disabled={selectedClip.trackIndex === 0}
                        title={lang === 'ur' ? 'نیچے ٹریک پر لے جائیں' : 'Move Track Down'}
                        className="p-1 text-slate-600 hover:text-blue-700 bg-white border border-slate-200 rounded cursor-pointer disabled:opacity-35"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={duplicateSelectedClip}
                        title={lang === 'ur' ? 'کاپی بنائیں' : 'Duplicate Clip'}
                        className="p-1 text-slate-600 hover:text-blue-700 bg-white border border-slate-200 rounded cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedClip({ visible: selectedClip.visible === false ? true : false })
                        }
                        title={lang === 'ur' ? 'چھپائیں / دکھائیں' : 'Show / Hide'}
                        className="p-1 text-slate-600 hover:text-blue-700 bg-white border border-slate-200 rounded cursor-pointer"
                      >
                        {selectedClip.visible === false ? (
                          <EyeOff className="w-3 h-3" />
                        ) : (
                          <Eye className="w-3 h-3" />
                        )}
                      </button>
                      {timelineClips.length > 1 && (
                        <button
                          type="button"
                          onClick={deleteSelectedClip}
                          title={lang === 'ur' ? 'کلپ حذف کریں' : 'Delete Clip'}
                          className="p-1 text-red-600 hover:bg-red-50 bg-white border border-red-200 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Position X & Y Sliders */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600 font-medium">
                          {lang === 'ur' ? 'پوزیشن X' : 'Position X'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {Math.round(selectedClip.x * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.08}
                        max={0.92}
                        step={0.01}
                        value={selectedClip.x}
                        onChange={(e) => updateSelectedClip({ x: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600 font-medium">
                          {lang === 'ur' ? 'پوزیشن Y' : 'Position Y'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {Math.round(selectedClip.y * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={0.9}
                        step={0.01}
                        value={selectedClip.y}
                        onChange={(e) => updateSelectedClip({ y: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Clip Start Time & Clip Duration */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600 font-medium">
                          {lang === 'ur' ? 'شروع کا وقت' : 'Start Time'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedClip.startTime.toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(10, config.duration)}
                        step={0.1}
                        value={selectedClip.startTime}
                        onChange={(e) =>
                          updateSelectedClip({ startTime: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600 font-medium">
                          {lang === 'ur' ? 'کلپ دورانیہ' : 'Clip Dur'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {selectedClip.duration.toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={20}
                        step={0.1}
                        value={selectedClip.duration}
                        onChange={(e) =>
                          updateSelectedClip({ duration: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Global Templates (Apply to ALL Icons at Once) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-semibold text-slate-900">
                      {lang === 'ur' ? 'ٹیمپلیٹس (سب آئیکنز پر اپلائی)' : 'Templates (Apply to All)'}
                    </span>
                    <span className="text-[10px] font-medium text-blue-600">
                      {lang === 'ur' ? '1 کلک سب پر' : 'Applies to all'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {MOTION_ICON_TEMPLATES.map((tpl) => {
                      const isActive = (config.activeTemplate ?? 'studio-3d') === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyTemplateToAll(tpl.id)}
                          className={`flex flex-col items-start gap-1 p-2 rounded-xl border text-start transition-all cursor-pointer ${
                            isActive
                              ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/20'
                              : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 w-full">
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-black text-white shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${tpl.accentFrom}, ${tpl.accentTo})`,
                              }}
                            >
                              {tpl.badge}
                            </span>
                            <span className="text-[11px] font-bold text-slate-900 truncate">
                              {lang === 'ur' ? tpl.nameUr : tpl.nameEn}
                            </span>
                          </div>
                          <span className="text-[9px] leading-snug text-slate-500 line-clamp-2">
                            {lang === 'ur' ? tpl.descUr : tpl.descEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* 14 Motion Animations */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.icoMotionStyleLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ICON_3D_ANIMATIONS.map((anim) => (
                      <button
                        key={anim.id}
                        type="button"
                        onClick={() => {
                          updateConfig({ animation: anim.id });
                          setCurrentTime(selectedClip.startTime);
                          setIsPlaying(true);
                        }}
                        className={`px-2.5 py-2 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer transition-colors ${
                          activeClipConfig.animation === anim.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'ur' ? anim.nameUr : anim.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* 3D Depth, Tilt X, Tilt Y, Size & Speed */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.ico3DGeometryLabel}
                  </span>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.icoDepth3D}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {activeClipConfig.depth3D === 0 ? '2D (0)' : activeClipConfig.depth3D}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={36}
                      step={1}
                      value={activeClipConfig.depth3D}
                      onChange={(e) => {
                        const d = Number(e.target.value);
                        updateConfig({ depth3D: d, renderMode: d === 0 ? '2d' : '3d' });
                      }}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoTiltX}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {activeClipConfig.tiltX}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-35}
                        max={35}
                        step={1}
                        value={activeClipConfig.tiltX}
                        onChange={(e) => updateConfig({ tiltX: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoTiltY}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {activeClipConfig.tiltY}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-35}
                        max={35}
                        step={1}
                        value={activeClipConfig.tiltY}
                        onChange={(e) => updateConfig({ tiltY: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoSizeLabel}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {Math.round(activeClipConfig.scale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.3}
                        max={1.5}
                        step={0.05}
                        value={activeClipConfig.scale}
                        onChange={(e) => updateConfig({ scale: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoSpeedLabel}</span>
                        <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                          {activeClipConfig.speed.toFixed(1)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={2.4}
                        step={0.1}
                        value={activeClipConfig.speed}
                        onChange={(e) => updateConfig({ speed: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Surrounding 3D Motion FX Presets + Solo Clean Mode + Combinable Multi-FX */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.icoFxTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateConfig(NO_FX_PATCH)}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        !hasAnyFx
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <Ban className="w-3 h-3" />
                      <span>{copy.icoNoFxBtn}</span>
                    </button>
                  </div>

                  {/* 9 Quick 1-Click FX Presets (None / Icon Only + 8 Rich Surrounding Combos) */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-slate-500">
                      {copy.icoFxPresetsLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ICON_FX_PRESETS.map((preset) => {
                        const isNone = preset.id === 'none';
                        const active = isNone ? !hasAnyFx : isPresetActive(preset.patch);
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => updateConfig(preset.patch)}
                            className={`px-2.5 py-2 text-[11px] font-semibold rounded-lg border text-start truncate transition-colors cursor-pointer ${
                              isNone ? 'col-span-2 flex items-center justify-center gap-1.5' : ''
                            } ${
                              active
                                ? isNone
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-blue-600 bg-blue-50 text-blue-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {isNone && <Ban className="w-3.5 h-3.5 shrink-0" />}
                            <span className="truncate">
                              {lang === 'ur' ? preset.nameUr : preset.nameEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* FX Intensity Slider (active when at least 1 surrounding FX is ON) */}
                  {hasAnyFx && (
                    <div className="space-y-1 pt-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{copy.icoFxIntensity}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                          {Math.round((activeClipConfig.fxIntensity ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.3}
                        max={1.5}
                        step={0.05}
                        value={activeClipConfig.fxIntensity ?? 1}
                        onChange={(e) => updateConfig({ fxIntensity: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  )}

                  {/* Combine Multiple Effects Checkboxes (12 Individually Mixable Layers) */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-slate-500">
                      {copy.icoFxCustomMixLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['showGlow', copy.icoFxGlow],
                          ['showRings', copy.icoFxRings],
                          ['showParticles', copy.icoFxParticles],
                          ['fxLightning', copy.icoFxLightning],
                          ['fxOrbitRings', copy.icoFxOrbitRings],
                          ['fxRays', copy.icoFxRays],
                          ['fxFireEmbers', copy.icoFxFireEmbers],
                          ['fxRadar', copy.icoFxRadar],
                          ['fxConfetti', copy.icoFxConfetti],
                          ['fxHud', copy.icoFxHud],
                          ['showShadow', copy.icoFxShadow],
                          ['showSheen', copy.icoFxSheen],
                        ] as [keyof MotionIconConfig, string][]
                      ).map(([key, label]) => {
                        const checked = Boolean(activeClipConfig[key]);
                        return (
                          <label
                            key={key}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                              checked
                                ? 'border-blue-300 bg-blue-50/70 text-blue-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                updateConfig({ [key]: e.target.checked } as Partial<MotionIconConfig>)
                              }
                              className="w-3.5 h-3.5 rounded text-blue-600 shrink-0"
                            />
                            <span className="truncate">{label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Optional Text Banner underneath 3D Icon */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.icoCaptionTitle}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activeClipConfig.showLabel}
                        onChange={(e) => updateConfig({ showLabel: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      <span>{copy.calShowToggle}</span>
                    </label>
                  </div>
                  {activeClipConfig.showLabel && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={activeClipConfig.labelText}
                        onChange={(e) => updateConfig({ labelText: e.target.value })}
                        placeholder="YOUTUBE / FOLLOW US"
                        className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="color"
                        value={activeClipConfig.labelColor}
                        onChange={(e) => updateConfig({ labelColor: e.target.value })}
                        className="w-7 h-7 rounded border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                {/* Total Timeline Duration & Clip Exit */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.calTimelineTiming}
                  </span>
                  <div className="flex flex-wrap gap-1" dir="ltr">
                    {DURATION_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateConfig({ duration: d })}
                        className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md border cursor-pointer ${
                          config.duration === d
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 text-slate-700 bg-white'
                        }`}
                      >
                        {d}s
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['none', 'Hold'],
                        ['fade', 'Fade'],
                        ['zoom-out', 'Zoom'],
                        ['spin-out', 'Spin'],
                      ] as [IconExitAnim, string][]
                    ).map(([ex, lbl]) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => updateConfig({ exitAnim: ex })}
                        className={`py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                          activeClipConfig.exitAnim === ex
                            ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                            : 'border-slate-200 text-slate-600 bg-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 3: 3D MATERIAL, PLATE & BG ==================== */}
            {leftTab === 'style' && (
              <section className="space-y-4">
                {/* 8 3D Materials */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.icoMaterialLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ICON_3D_MATERIALS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateConfig({ material: m.id })}
                        className={`flex items-center gap-2 px-2.5 py-2 text-[11px] rounded-lg border cursor-pointer ${
                          activeClipConfig.material === m.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                          style={{ background: m.swatch }}
                        />
                        <span className="truncate">{lang === 'ur' ? m.nameUr : m.nameEn}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* 7 3D Backing Plate Shapes */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.icoPlateLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ICON_3D_PLATES.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => updateConfig({ plateShape: pl.id })}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer ${
                          activeClipConfig.plateShape === pl.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'ur' ? pl.nameUr : pl.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Colors & Line Weight */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-semibold text-slate-900">
                      {copy.icoColorLabel}
                    </span>
                    {activeIcon.recommendedColor && (
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig({
                            material: activeIcon.recommendedMaterial ?? 'glossy',
                            primaryColor: activeIcon.recommendedColor ?? '#2563EB',
                            secondaryColor:
                              activeIcon.recommendedColor2 ??
                              activeIcon.recommendedColor ??
                              '#1D4ED8',
                            iconColor: activeIcon.recommendedIconColor ?? '#FFFFFF',
                          })
                        }
                        className="px-2 py-0.5 text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                      >
                        {lang === 'ur' ? 'اوریجنل برانڈ کلر' : 'Original Brand Color'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.name}
                        type="button"
                        title={sw.name}
                        onClick={() =>
                          updateConfig({
                            primaryColor: sw.p,
                            secondaryColor: sw.s,
                            iconColor: isBrightHexColor(sw.p) ? '#111827' : '#FFFFFF',
                          })
                        }
                        style={{ background: `linear-gradient(135deg, ${sw.p}, ${sw.s})` }}
                        className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                          activeClipConfig.primaryColor === sw.p
                            ? 'border-slate-900 scale-110 ring-2 ring-blue-500/35'
                            : 'border-black/15'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-600">
                      <input
                        type="color"
                        value={activeClipConfig.primaryColor}
                        onChange={(e) => updateConfig({ primaryColor: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="truncate">{copy.t3dFaceColor}</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-600">
                      <input
                        type="color"
                        value={activeClipConfig.secondaryColor}
                        onChange={(e) => updateConfig({ secondaryColor: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="truncate">{copy.t3dGradient2}</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-600">
                      <input
                        type="color"
                        value={activeClipConfig.iconColor}
                        onChange={(e) => updateConfig({ iconColor: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="truncate">{lang === 'ur' ? 'آئیکن کلر' : 'Icon'}</span>
                    </label>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">{copy.icoStrokeLabel}</span>
                      <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                        {activeClipConfig.strokeWidth.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.4}
                      max={3.6}
                      step={0.1}
                      value={activeClipConfig.strokeWidth}
                      onChange={(e) => updateConfig({ strokeWidth: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Background Mode */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.flowBgModeTitle}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['transparent', copy.frBgTransparentShort],
                        ['dark', copy.chBgDark],
                        ['light', copy.chBgLight],
                        ['chroma', copy.colorGreen],
                        ['gradient', copy.flowBgGradient],
                        ['solid', copy.flowBgSolid],
                        ['image', copy.flowBgImage],
                      ] as [IconBgMode, string][]
                    ).map(([bm, lbl]) => (
                      <button
                        key={bm}
                        type="button"
                        onClick={() => {
                          if (bm === 'image' && !bgImage) bgInputRef.current?.click();
                          else updateConfig({ bgMode: bm });
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-start truncate cursor-pointer ${
                          config.bgMode === bm
                            ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  {config.bgMode === 'gradient' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {ICON_BG_GRADIENTS.map((g) => (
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
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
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

                  {config.bgMode === 'transparent' && (
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {copy.flowBgTransparentNote}
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Language Switch Footer inside Rail */}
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

        {/* Right Side: Live Full-HD 3D Motion Stage + Multi-Track Interactive Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[560px] bg-slate-100/80">
          {/* Context Strip */}
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0">
                T{selectedClip.trackIndex + 1}
              </span>
              <BrandIconBadge icon={activeIcon} size="xs" />
              <span className="font-semibold text-slate-900 truncate">
                {lang === 'ur' && activeIcon.nameUr ? activeIcon.nameUr : activeIcon.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate text-slate-500">
                {lang === 'ur' ? activeAnimMeta.nameUr : activeAnimMeta.nameEn}
              </span>
              <span className="hidden sm:inline font-mono text-[10px] text-slate-400">
                ({timelineClips.length} {lang === 'ur' ? 'آئیکنز' : timelineClips.length === 1 ? 'icon' : 'icons'} · {trackIndices.length} {lang === 'ur' ? 'ٹریکس' : trackIndices.length === 1 ? 'track' : 'tracks'})
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {timelineClips.length > 1 && (
                <span className="hidden xl:inline text-[10px] text-slate-500 pe-1">
                  {lang === 'ur'
                    ? 'آئیکن کو کینوس پر ڈریگ کر کے موو کریں'
                    : 'Drag any icon on canvas to reposition'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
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

          {/* Always-Visible 1-Click Global Templates Strip (Selecting ANY Template Applies to ALL Icons) */}
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
            <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap shrink-0">
              {lang === 'ur' ? 'ٹیمپلیٹس (سب پر اپلائی):' : 'Templates (Apply All):'}
            </span>
            <div className="flex items-center gap-1.5">
              {MOTION_ICON_TEMPLATES.map((tpl) => {
                const isActive = (config.activeTemplate ?? 'studio-3d') === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplateToAll(tpl.id)}
                    title={lang === 'ur' ? tpl.descUr : tpl.descEn}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                      isActive
                        ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700'
                    }`}
                  >
                    <span
                      className={`px-1 py-0.5 rounded text-[9px] font-black leading-none ${
                        isActive ? 'bg-white/20 text-white' : 'text-white'
                      }`}
                      style={
                        isActive
                          ? undefined
                          : {
                              background: `linear-gradient(135deg, ${tpl.accentFrom}, ${tpl.accentTo})`,
                            }
                      }
                    >
                      {tpl.badge}
                    </span>
                    <span>{lang === 'ur' ? tpl.nameUr : tpl.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live 3D Stage (Interactive click-to-select & drag-to-move) */}
          <div className="flex-1 relative flex items-center justify-center p-3 overflow-hidden min-h-0">
            <canvas
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
              style={{ aspectRatio: config.aspect === '9:16' ? '9 / 16' : '16 / 9' }}
              className={`max-w-full max-h-full w-auto h-auto rounded-xl shadow-sm border border-slate-300/80 cursor-grab active:cursor-grabbing ${
                config.bgMode === 'transparent' ? 'checker-light' : 'bg-slate-950'
              }`}
            />
          </div>

          {/* Bottom Interactive Multi-Track Timeline */}
          <section
            className="h-[234px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
            onPointerMove={(e) => {
              if (isScrubbing) seekTo(timeFromClientX(e.clientX));
            }}
            onPointerUp={() => setIsScrubbing(false)}
            onPointerLeave={() => setIsScrubbing(false)}
          >
            {/* Timeline Control & Layout Bar */}
            <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-slate-50/80">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && currentTime >= config.duration - 0.05) setCurrentTime(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{isPlaying ? copy.brollPause : copy.brollPlay}</span>
                </button>

                <button
                  type="button"
                  onClick={() => seekTo(0)}
                  className="p-1 text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                  title="Restart"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer whitespace-nowrap ${
                    loop
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 bg-white'
                  }`}
                >
                  <Repeat className="w-3 h-3" />
                  <span>{copy.brollLoop}</span>
                </button>

                <span
                  className="text-[11px] font-mono tabular-nums font-semibold text-slate-800 px-1"
                  dir="ltr"
                >
                  {currentTime.toFixed(1)}s / {config.duration.toFixed(1)}s
                </span>
              </div>

              {/* Multi-Track & One-Line Arrangement Actions */}
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => addIconOnNewTrack()}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                  title={
                    lang === 'ur'
                      ? 'نیا ٹریک (اوپر نیچے) بنا کر آئیکن شامل کریں'
                      : 'Add icon on a new stacked track'
                  }
                >
                  <Plus className="w-3 h-3" />
                  <span>{lang === 'ur' ? 'نیا ٹریک' : 'New Track'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => addIconInlineOnTrack(selectedClip.trackIndex)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-md cursor-pointer whitespace-nowrap"
                  title={
                    lang === 'ur'
                      ? 'اسی ٹریک پر آگے ایک لائن میں آئیکن شامل کریں'
                      : 'Append icon in the same track line'
                  }
                >
                  <Plus className="w-3 h-3" />
                  <span>{lang === 'ur' ? 'ایک لائن میں' : 'Same Line'}</span>
                </button>

                {timelineClips.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={arrangeClipsHorizontalRow}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                      title={
                        lang === 'ur'
                          ? 'سب آئیکنز اسکرین پر ایک سیدھی لائن میں سیٹ کریں'
                          : 'Arrange all icons in a horizontal row on screen'
                      }
                    >
                      <AlignHorizontalJustifyCenter className="w-3 h-3" />
                      <span>{lang === 'ur' ? 'سیدھی لائن' : 'Row'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={arrangeClipsVerticalStack}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                      title={
                        lang === 'ur'
                          ? 'سب آئیکنز اسکرین پر اوپر نیچے سیٹ کریں'
                          : 'Stack all icons vertically top-to-bottom on screen'
                      }
                    >
                      <AlignVerticalJustifyCenter className="w-3 h-3" />
                      <span>{lang === 'ur' ? 'اوپر نیچے' : 'Stack'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={arrangeClipsSingleTrackSequence}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                      title={
                        lang === 'ur'
                          ? 'سب آئیکنز ایک ہی ٹریک میں ایک کے بعد ایک چلائیں'
                          : 'Sequence all icons back-to-back on Track T1'
                      }
                    >
                      <Rows3 className="w-3 h-3" />
                      <span>{lang === 'ur' ? 'سیکوینس' : 'Sequence'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Ruler + Scrollable Multi-Track Rows */}
            <div className="flex-1 flex flex-col px-3 py-2 gap-1.5 min-h-0" dir="ltr">
              {/* Scrubbable Time Ruler */}
              <div
                ref={rulerRef}
                onPointerDown={(e) => {
                  setIsScrubbing(true);
                  seekTo(timeFromClientX(e.clientX));
                }}
                className="relative h-5 bg-slate-100 rounded-t-md border border-slate-200 cursor-ew-resize flex items-center justify-between px-2 text-[9px] font-mono tabular-nums text-slate-500 shrink-0"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
                  <span key={frac}>{(config.duration * frac).toFixed(1)}s</span>
                ))}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-600 pointer-events-none z-20"
                  style={{ left: `${playheadPct}%` }}
                >
                  <div className="w-2 h-2 -ml-[3px] -mt-0.5 rounded-full bg-red-600 border border-white" />
                </div>
              </div>

              {/* Multi-Track Stack (T1, T2, T3... stacked vertically, multiple clips per row) */}
              <div className="relative flex-1 overflow-y-auto border-x border-b border-slate-200 rounded-b-md divide-y divide-slate-200 bg-slate-50/70">
                {/* Global Playhead Line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-500/80 z-20 pointer-events-none"
                  style={{ left: `${playheadPct}%` }}
                />

                {trackIndices.map((trackIdx) => {
                  const clipsInRow = timelineClips
                    .filter((c) => c.trackIndex === trackIdx)
                    .sort((a, b) => a.startTime - b.startTime);
                  const rowLastEnd = clipsInRow.reduce(
                    (m, c) => Math.max(m, c.startTime + c.duration),
                    0
                  );
                  const rowEndPct = Math.min(
                    100,
                    (rowLastEnd / Math.max(0.1, config.duration)) * 100
                  );
                  const pinRight = rowEndPct > 90;

                  return (
                    <div
                      key={`track-${trackIdx}`}
                      className="relative h-9 flex items-center bg-white/60 hover:bg-slate-50/90"
                    >
                      <span className="absolute left-1.5 z-10 text-[9px] font-mono font-bold text-slate-400 pointer-events-none">
                        T{trackIdx + 1}
                      </span>

                      {clipsInRow.map((clip) => {
                        const icSpec = getMotionIconById(clip.iconId);
                        const leftPct = (clip.startTime / Math.max(0.1, config.duration)) * 100;
                        const widthPct = Math.max(
                          5,
                          (clip.duration / Math.max(0.1, config.duration)) * 100
                        );
                        const isSel = selectedClip.id === clip.id;
                        const clipBg = getIconBrandCssBackground(
                          icSpec,
                          clip.primaryColor,
                          clip.secondaryColor
                        );
                        const clipDarkText = isBrightHexColor(clip.primaryColor);

                        return (
                          <div
                            key={clip.id}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setSelectedClipId(clip.id);
                              timelineDragRef.current = {
                                kind: 'move',
                                clipId: clip.id,
                                startClientX: e.clientX,
                                origStart: clip.startTime,
                                origDur: clip.duration,
                              };
                            }}
                            style={{
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                              background: clipBg,
                            }}
                            title={`${icSpec.name} (${clip.startTime.toFixed(1)}s - ${(clip.startTime + clip.duration).toFixed(1)}s)`}
                            className={`absolute top-1 bottom-1 rounded-md px-2 flex items-center justify-between gap-1 text-[10px] font-semibold cursor-grab active:cursor-grabbing overflow-hidden ${
                              clipDarkText ? 'text-slate-950' : 'text-white'
                            } ${
                              isSel ? 'ring-2 ring-slate-900 shadow-xs z-10' : 'opacity-92 hover:opacity-100'
                            } ${clip.visible === false ? 'opacity-35' : ''}`}
                          >
                            <span className="inline-flex items-center gap-1 min-w-0 pl-2">
                              <MiniVectorSvg nodes={icSpec.nodes} className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {lang === 'ur' && icSpec.nameUr ? icSpec.nameUr : icSpec.name}
                              </span>
                            </span>
                            <span className="font-mono text-[8px] opacity-90 shrink-0 pr-4">
                              {clip.duration.toFixed(1)}s
                            </span>

                            {/* Right-Edge Duration Resize Handle */}
                            <div
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                setSelectedClipId(clip.id);
                                timelineDragRef.current = {
                                  kind: 'resize',
                                  clipId: clip.id,
                                  startClientX: e.clientX,
                                  origStart: clip.startTime,
                                  origDur: clip.duration,
                                };
                              }}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize bg-black/25 hover:bg-white/40"
                            />
                          </div>
                        );
                      })}

                      {/* '+' Button Right After Last Clip on This Track (Append in Same Line) */}
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          addIconInlineOnTrack(trackIdx);
                          setLeftTab('icons');
                        }}
                        style={pinRight ? undefined : { left: `calc(${rowEndPct}% + 6px)` }}
                        title={
                          lang === 'ur'
                            ? `T${trackIdx + 1} پر آگے اگلا آئیکن شامل کریں`
                            : `Add next icon inline on T${trackIdx + 1}`
                        }
                        className={`absolute top-1/2 -translate-y-1/2 ${
                          pinRight ? 'right-1.5' : ''
                        } z-30 w-5 h-5 rounded-md bg-blue-600 hover:bg-blue-700 border border-white text-white flex items-center justify-center shadow-xs transition-transform hover:scale-105 cursor-pointer`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Full-Screen Icon Gallery Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-6xl h-[86vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {copy.icoGalleryTitle} ({ALL_MOTION_ICONS.length.toLocaleString()})
                </h3>
                <p className="text-xs text-slate-500">{copy.icoGallerySubtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.icoSearchPlaceholder}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 bg-slate-100 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-5 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {copy.calCatAll} ({ALL_MOTION_ICONS.length})
              </button>
              {ICON_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'ur' ? cat.nameUr : cat.nameEn} ({categoryCounts[cat.id] ?? 0})
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8 gap-2.5">
                {filteredIcons.slice(0, galleryLimit).map((ic) => {
                  const selected = activeClipConfig.iconId === ic.id;
                  return (
                    <div key={ic.id} className="relative group">
                      <button
                        type="button"
                        onClick={() => handleSelectIcon(ic)}
                        className={`w-full flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/30'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-slate-50'
                        }`}
                      >
                        <BrandIconBadge icon={ic} size="lg" />
                        <span className="text-[10px] font-medium text-center w-full truncate">
                          {lang === 'ur' && ic.nameUr ? ic.nameUr : ic.name}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectIcon(ic, 'add-track');
                        }}
                        title={lang === 'ur' ? 'نئے ٹریک پر شامل کریں' : 'Add on new track'}
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xs cursor-pointer hover:bg-blue-700"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {galleryLimit < filteredIcons.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setGalleryLimit((n) => n + 160)}
                    className="px-5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
                  >
                    {copy.icoLoadMore} ({(filteredIcons.length - galleryLimit).toLocaleString()})
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Video Export Complete Modal */}
      {(recordedVideo || recordError) && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">
                  {recordError ? 'Export Error' : copy.brollVideoReadyTitle}
                </h3>
              </div>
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
            </div>

            {recordError ? (
              <p className="text-xs text-red-600">{recordError}</p>
            ) : (
              recordedVideo && (
                <>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {copy.brollVideoReadyDesc(
                      config.duration,
                      formatBytes(recordedVideo.blob.size)
                    )}
                  </p>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRecordedVideo(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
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
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
