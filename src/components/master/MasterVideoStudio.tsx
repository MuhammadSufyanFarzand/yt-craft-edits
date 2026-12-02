import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUp,
  AudioLines,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Gauge,
  Image as ImageIcon,
  Layers,
  Loader2,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Tv,
  Type,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  getMasterCanvasSize,
  MasterCanvasHitBox,
  MasterVideoExportResult,
  pauseAllMasterMedia,
  recordMasterVideo,
  renderMasterFrame,
  syncMediaElements,
} from '../../lib/masterEngine';
import { MASTER_MAX_DURATION_SEC, useMasterProject } from '../../lib/masterProjectContext';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import {
  clipSupportsTransparentToggle,
  getClipAccentColor,
  getTransitionMeta,
  LINKED_TOOLS_META,
  LinkedToolId,
  MASTER_TRANSITIONS,
  MasterBgMode,
  MasterClipDraft,
  MasterTransitionCategory,
  MasterTransitionType,
} from '../../types/masterStudio';
import { MasterAudioTransferTrack } from '../../types/audioDucking';
import { AudioDuckingStudio } from '../audioducking/AudioDuckingStudio';
import { ReviewCommentsStudio } from '../reviewcomments/ReviewCommentsStudio';
import { DocHighlightStudio } from '../dochighlight/DocHighlightStudio';
import { BwConverterStudio } from '../bwconverter/BwConverterStudio';
import { MinimalTemplatesStudio } from '../minimaltemplates/MinimalTemplatesStudio';
import { BRollStudio } from '../broll/BRollStudio';
import { BuildingStudio } from '../building/BuildingStudio';
import { CalendarStudio } from '../calendar/CalendarStudio';
import { ChartsStudio } from '../charts/ChartsStudio';
import { FlowStudio } from '../flow/FlowStudio';
import { FramesStudio } from '../frames/FramesStudio';
import { KeyframeFxStudio } from '../keyframefx/KeyframeFxStudio';
import { MapNetworkStudio } from '../mapnetwork/MapNetworkStudio';
import { MotionIconsStudio } from '../motionicons/MotionIconsStudio';
import { ObjectRevealStudio } from '../objectreveal/ObjectRevealStudio';
import { SliceRiseStudio } from '../slicerise/SliceRiseStudio';
import { StudioWorkspace } from '../StudioWorkspace';
import { Text3DStudio } from '../text3d/Text3DStudio';
import { TextMaskStudio } from '../textmask/TextMaskStudio';

type LeftTab = 'tools' | 'transitions' | 'media' | 'layer';

function TransitionIconSvg({ id, active }: { id: MasterTransitionType; active: boolean }) {
  const stroke = active ? '#1D4ED8' : '#475569';
  const fillSoft = active ? '#DBEAFE' : '#E2E8F0';
  return (
    <svg viewBox="0 0 36 22" className="w-9 h-5.5 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="34" height="20" rx="3" fill={fillSoft} stroke={stroke} strokeWidth="1.2" />
      {id === 'none' && <line x1="18" y1="2" x2="18" y2="20" stroke={stroke} strokeWidth="1.6" />}
      {id === 'crossfade' && (
        <>
          <rect x="3" y="3" width="16" height="16" rx="1.5" fill={stroke} opacity="0.28" />
          <rect x="17" y="3" width="16" height="16" rx="1.5" fill={stroke} opacity="0.58" />
        </>
      )}
      {id === 'dip-black' && (
        <>
          <rect x="12" y="2" width="12" height="18" fill="#0F172A" opacity="0.82" />
        </>
      )}
      {id === 'dip-white' && (
        <>
          <rect x="11" y="2" width="14" height="18" fill="#FFFFFF" opacity="0.95" />
          <line x1="18" y1="4" x2="18" y2="18" stroke={stroke} strokeWidth="1.2" strokeDasharray="2 2" />
        </>
      )}
      {id === 'film-burn' && (
        <>
          <circle cx="18" cy="11" r="7" fill="#FB923C" opacity="0.65" />
          <circle cx="21" cy="10" r="4" fill="#FEF08A" opacity="0.9" />
        </>
      )}
      {id === 'slide-left' && (
        <path d="M25 11H11M15 7l-4 4 4 4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {id === 'slide-right' && (
        <path d="M11 11h14M21 7l4 4-4 4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {id === 'slide-up' && (
        <path d="M18 17V5M14 9l4-4 4 4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {id === 'slide-down' && (
        <path d="M18 5v12M14 13l4 4 4-4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {id === 'zoom-in' && (
        <>
          <rect x="11" y="6" width="14" height="10" rx="1.5" fill="none" stroke={stroke} strokeWidth="1.5" />
          <rect x="6" y="3.5" width="24" height="15" rx="2" fill="none" stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
        </>
      )}
      {id === 'zoom-out' && (
        <>
          <rect x="6" y="3.5" width="24" height="15" rx="2" fill="none" stroke={stroke} strokeWidth="1.5" />
          <rect x="13" y="7" width="10" height="8" rx="1" fill={stroke} opacity="0.25" stroke={stroke} strokeWidth="1.1" />
        </>
      )}
      {id === 'spin-zoom' && (
        <path d="M12 11a6 6 0 1 1 2 4.5M12 11l-2.5-1.5M12 11l1.5-2.5" fill="none" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
      )}
      {id === 'wipe-left' && (
        <>
          <rect x="18" y="2" width="16" height="18" fill={stroke} opacity="0.35" />
          <line x1="18" y1="2" x2="18" y2="20" stroke={stroke} strokeWidth="1.8" />
        </>
      )}
      {id === 'wipe-right' && (
        <>
          <rect x="2" y="2" width="16" height="18" fill={stroke} opacity="0.35" />
          <line x1="18" y1="2" x2="18" y2="20" stroke={stroke} strokeWidth="1.8" />
        </>
      )}
      {id === 'circle-iris' && (
        <circle cx="18" cy="11" r="6.5" fill={stroke} opacity="0.25" stroke={stroke} strokeWidth="1.5" />
      )}
      {id === 'split-curtain' && (
        <>
          <rect x="2" y="2" width="9" height="18" fill={stroke} opacity="0.32" />
          <rect x="25" y="2" width="9" height="18" fill={stroke} opacity="0.32" />
          <path d="M15 11h-3M21 11h3" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {id === 'blur-dissolve' && (
        <>
          <circle cx="14" cy="11" r="5" fill={stroke} opacity="0.22" />
          <circle cx="18" cy="11" r="5" fill={stroke} opacity="0.32" />
          <circle cx="22" cy="11" r="5" fill={stroke} opacity="0.22" />
        </>
      )}
      {id === 'glitch-cut' && (
        <>
          <rect x="5" y="4" width="22" height="3.5" fill="#E11D48" opacity="0.7" />
          <rect x="10" y="9.5" width="22" height="3.5" fill="#06B6D4" opacity="0.75" />
          <rect x="4" y="15" width="20" height="3.5" fill={stroke} opacity="0.6" />
        </>
      )}
    </svg>
  );
}

interface MasterVideoStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
}

function formatTimecode(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

function formatDurationLabel(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  if (total < 60) return `${total}s`;
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  if (total >= 3600) return `1h 00m (60:00)`;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

function formatRulerTick(sec: number, totalDuration: number): string {
  if (totalDuration < 60) return `${sec.toFixed(0)}s`;
  const rounded = Math.round(sec);
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const DURATION_PRESETS: Array<{ label: string; sec: number }> = [
  { label: '15s', sec: 15 },
  { label: '1m', sec: 60 },
  { label: '5m', sec: 300 },
  { label: '15m', sec: 900 },
  { label: '30m', sec: 1800 },
  { label: '1h', sec: 3600 },
];

export function MasterVideoStudio({ lang, onChangeLang, copy }: MasterVideoStudioProps) {
  const {
    project,
    setProject,
    playheadTime,
    setPlayheadTime,
    selectedClipId,
    setSelectedClipId,
    selectedBaseVideoId,
    setSelectedBaseVideoId,
    selectedAudioClipId,
    setSelectedAudioClipId,
    addOverlayTrack,
    removeEmptyOverlayTrack,
    setDefaultTransition,
    setDefaultTransitionDuration,
    applyTransitionToAllClips,
    linkedToolModal,
    openLinkedToolModal,
    closeLinkedToolModal,
    lastAddedBanner,
    clearLastAddedBanner,
    addOverlayDraft,
    updateOverlayClip,
    deleteOverlayClip,
    duplicateOverlayClip,
    moveOverlayLayer,
    splitOverlayClipAt,
    trimOverlayClipEdge,
    setOverlayClipSpeed,
    addBaseVideoFile,
    updateBaseVideo,
    removeBaseVideo,
    splitBaseVideoAt,
    trimBaseVideoEdge,
    setBaseVideoSpeed,
    addAudioTrackFile,
    addAudioTransferTracks,
    updateAudioClip,
    removeAudioClip,
    splitAudioClipAt,
    trimAudioClipEdge,
    setAudioClipSpeed,
    addDirectImageOverlayFile,
    addDirectVideoOverlayFile,
    addQuickTextOverlay,
  } = useMasterProject();

  const [leftTab, setLeftTab] = useState<LeftTab>(() =>
    project.audioClips.length > 0 && project.overlayClips.length === 0 ? 'media' : 'tools'
  );
  const [transitionEdge, setTransitionEdge] = useState<'in' | 'out'>('in');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const [mediaLoadingMsg, setMediaLoadingMsg] = useState<string | null>(null);
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<MasterVideoExportResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [overlayAddMenu, setOverlayAddMenu] = useState<{
    trackIndex: number;
    startSec: number;
    label: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<MasterCanvasHitBox[]>([]);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const overlayInputRef = useRef<HTMLInputElement | null>(null);
  const pendingOverlayTargetRef = useRef<{ startTime: number; trackIndex?: number } | null>(null);
  const pendingToolTargetRef = useRef<{ startTime: number; trackIndex?: number } | null>(null);
  const pendingAudioStartRef = useRef<number | null>(null);

  // Canvas drag/resize interaction ref
  const canvasDragRef = useRef<{
    mode: 'move' | 'resize';
    clipId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origScale: number;
  } | null>(null);

  // Timeline drag interaction ref (move, left-trim, right-trim across all track types)
  const timelineDragRef = useRef<{
    kind:
      | 'overlay-move'
      | 'overlay-trim-left'
      | 'overlay-trim-right'
      | 'video-move'
      | 'video-trim-left'
      | 'video-trim-right'
      | 'audio-move'
      | 'audio-trim-left'
      | 'audio-trim-right';
    id: string;
    startClientX: number;
    origStart: number;
    origDur: number;
  } | null>(null);

  const [isSplitting, setIsSplitting] = useState(false);

  const { width: canvasW, height: canvasH } = getMasterCanvasSize(project.aspect);
  const selectedClip = useMemo(
    () => project.overlayClips.find((c) => c.id === selectedClipId) ?? null,
    [project.overlayClips, selectedClipId]
  );
  const selectedBaseVideo = useMemo(
    () => project.baseVideos.find((v) => v.id === selectedBaseVideoId) ?? null,
    [project.baseVideos, selectedBaseVideoId]
  );
  const selectedAudioClip = useMemo(
    () => project.audioClips.find((a) => a.id === selectedAudioClipId) ?? null,
    [project.audioClips, selectedAudioClipId]
  );

  // Unified descriptor for whichever clip is currently selected on ANY timeline (V1, V2+, A1+)
  const activeSelectedClip = useMemo(() => {
    if (selectedClip) {
      return {
        kind: 'overlay' as const,
        id: selectedClip.id,
        name: selectedClip.name,
        trackLabel: `V${selectedClip.trackIndex + 2}`,
        startTime: selectedClip.startTime,
        duration: selectedClip.duration,
        speed: selectedClip.playbackRate ?? 1,
      };
    }
    if (selectedBaseVideo) {
      return {
        kind: 'video' as const,
        id: selectedBaseVideo.id,
        name: selectedBaseVideo.name,
        trackLabel: 'V1',
        startTime: selectedBaseVideo.startTime,
        duration: selectedBaseVideo.duration,
        speed: selectedBaseVideo.playbackRate ?? 1,
      };
    }
    if (selectedAudioClip) {
      const aIdx = project.audioClips.findIndex((a) => a.id === selectedAudioClip.id);
      return {
        kind: 'audio' as const,
        id: selectedAudioClip.id,
        name: selectedAudioClip.name,
        trackLabel: `A${Math.max(1, aIdx + 1)}`,
        startTime: selectedAudioClip.startTime,
        duration: selectedAudioClip.duration,
        speed: selectedAudioClip.playbackRate ?? 1,
      };
    }
    return null;
  }, [selectedClip, selectedBaseVideo, selectedAudioClip, project.audioClips]);

  const canCutSelectedAtPlayhead = Boolean(
    activeSelectedClip &&
      playheadTime > activeSelectedClip.startTime + 0.2 &&
      playheadTime < activeSelectedClip.startTime + activeSelectedClip.duration - 0.2
  );

  const handleSplitSelectedClip = useCallback(async () => {
    if (!activeSelectedClip || !canCutSelectedAtPlayhead || isSplitting) return;
    setIsPlaying(false);
    setIsSplitting(true);
    try {
      if (activeSelectedClip.kind === 'overlay') {
        await splitOverlayClipAt(activeSelectedClip.id, playheadTime);
      } else if (activeSelectedClip.kind === 'video') {
        await splitBaseVideoAt(activeSelectedClip.id, playheadTime);
      } else {
        await splitAudioClipAt(activeSelectedClip.id, playheadTime);
      }
    } finally {
      setIsSplitting(false);
    }
  }, [
    activeSelectedClip,
    canCutSelectedAtPlayhead,
    isSplitting,
    playheadTime,
    splitOverlayClipAt,
    splitBaseVideoAt,
    splitAudioClipAt,
  ]);

  const handleTrimSelectedEdge = useCallback(
    (edge: 'start' | 'end') => {
      if (!activeSelectedClip || !canCutSelectedAtPlayhead) return;
      setIsPlaying(false);
      if (activeSelectedClip.kind === 'overlay') {
        trimOverlayClipEdge(activeSelectedClip.id, edge, playheadTime);
      } else if (activeSelectedClip.kind === 'video') {
        trimBaseVideoEdge(activeSelectedClip.id, edge, playheadTime);
      } else {
        trimAudioClipEdge(activeSelectedClip.id, edge, playheadTime);
      }
    },
    [
      activeSelectedClip,
      canCutSelectedAtPlayhead,
      playheadTime,
      trimOverlayClipEdge,
      trimBaseVideoEdge,
      trimAudioClipEdge,
    ]
  );

  const handleChangeSelectedSpeed = useCallback(
    (nextRate: number) => {
      if (!activeSelectedClip) return;
      if (activeSelectedClip.kind === 'overlay') {
        setOverlayClipSpeed(activeSelectedClip.id, nextRate);
      } else if (activeSelectedClip.kind === 'video') {
        setBaseVideoSpeed(activeSelectedClip.id, nextRate);
      } else {
        setAudioClipSpeed(activeSelectedClip.id, nextRate);
      }
    },
    [activeSelectedClip, setOverlayClipSpeed, setBaseVideoSpeed, setAudioClipSpeed]
  );

  const handleDeleteSelectedClip = useCallback(() => {
    if (!activeSelectedClip) return;
    if (activeSelectedClip.kind === 'overlay') {
      deleteOverlayClip(activeSelectedClip.id);
    } else if (activeSelectedClip.kind === 'video') {
      removeBaseVideo(activeSelectedClip.id);
    } else {
      removeAudioClip(activeSelectedClip.id);
    }
  }, [activeSelectedClip, deleteOverlayClip, removeBaseVideo, removeAudioClip]);

  // Jump to Edit Layer tab automatically when a clip is selected via click
  const selectClipAndInspect = useCallback(
    (clipId: string) => {
      setSelectedClipId(clipId);
      setSelectedBaseVideoId(null);
      setSelectedAudioClipId(null);
      setLeftTab('layer');
    },
    [setSelectedClipId, setSelectedBaseVideoId, setSelectedAudioClipId]
  );

  const selectTransitionForBaseVideo = useCallback(
    (videoId: string, startSec: number) => {
      setSelectedBaseVideoId(videoId);
      setSelectedClipId(null);
      setSelectedAudioClipId(null);
      setLeftTab('transitions');
      setIsPlaying(false);
      setPlayheadTime(Number(Math.max(0, startSec + 0.15).toFixed(2)));
    },
    [setSelectedBaseVideoId, setSelectedClipId, setSelectedAudioClipId, setPlayheadTime]
  );

  const selectTransitionForOverlay = useCallback(
    (clipId: string, startSec: number) => {
      setSelectedClipId(clipId);
      setSelectedBaseVideoId(null);
      setSelectedAudioClipId(null);
      setTransitionEdge('in');
      setLeftTab('transitions');
      setIsPlaying(false);
      setPlayheadTime(Number(Math.max(0, startSec + 0.15).toFixed(2)));
    },
    [setSelectedClipId, setSelectedBaseVideoId, setSelectedAudioClipId, setPlayheadTime]
  );

  const handlePickTransition = useCallback(
    (transId: MasterTransitionType) => {
      if (selectedBaseVideo) {
        updateBaseVideo(selectedBaseVideo.id, { transitionIn: transId });
        setDefaultTransition(transId);
      } else if (selectedClip) {
        if (transitionEdge === 'in') {
          updateOverlayClip(selectedClip.id, { transitionIn: transId });
          setDefaultTransition(transId);
        } else {
          updateOverlayClip(selectedClip.id, { transitionOut: transId });
        }
      } else {
        setDefaultTransition(transId);
      }
    },
    [
      selectedBaseVideo,
      selectedClip,
      transitionEdge,
      updateBaseVideo,
      updateOverlayClip,
      setDefaultTransition,
    ]
  );

  const handlePreviewActiveTransition = useCallback(() => {
    if (selectedBaseVideo) {
      setPlayheadTime(Number(Math.max(0, selectedBaseVideo.startTime - 0.35).toFixed(2)));
      setIsPlaying(true);
    } else if (selectedClip) {
      const targetT =
        transitionEdge === 'in'
          ? Math.max(0, selectedClip.startTime - 0.2)
          : Math.max(
              0,
              selectedClip.startTime + selectedClip.duration - selectedClip.transitionDuration - 0.25
            );
      setPlayheadTime(Number(targetT.toFixed(2)));
      setIsPlaying(true);
    } else {
      setPlayheadTime(0);
      setIsPlaying(true);
    }
  }, [selectedBaseVideo, selectedClip, transitionEdge, setPlayheadTime]);

  // Pause master playback when opening a linked tool modal
  useEffect(() => {
    if (linkedToolModal && isPlaying) {
      setIsPlaying(false);
      pauseAllMasterMedia(project);
    }
  }, [linkedToolModal, isPlaying, project]);

  // Pause all media on unmount
  useEffect(() => {
    return () => {
      pauseAllMasterMedia(project);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Playback 60 FPS RAF loop
  useEffect(() => {
    if (!isPlaying) {
      syncMediaElements(project, playheadTime, false);
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setPlayheadTime((prev) => {
        const next = prev + dt;
        if (next >= project.duration) {
          if (loop) return 0;
          setIsPlaying(false);
          return project.duration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, project.duration, loop, setPlayheadTime, project]);

  // Render Master Live Compositing Frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    syncMediaElements(project, playheadTime, isPlaying);

    renderMasterFrame(ctx, canvasW, canvasH, project, playheadTime, {
      selectedClipId,
      isRecording: isPlaying,
      hitBoxesOut: hitBoxesRef.current,
    });
  }, [project, playheadTime, canvasW, canvasH, isPlaying, selectedClipId]);

  // Handle video seek completion frame repaint while paused
  useEffect(() => {
    if (isPlaying) return;
    const repaint = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;
      renderMasterFrame(ctx, canvasW, canvasH, project, playheadTime, {
        selectedClipId,
        isRecording: false,
        hitBoxesOut: hitBoxesRef.current,
      });
    };
    project.baseVideos.forEach((bv) => bv.videoEl.addEventListener('seeked', repaint));
    return () => {
      project.baseVideos.forEach((bv) => bv.videoEl.removeEventListener('seeked', repaint));
    };
  }, [project, playheadTime, isPlaying, canvasW, canvasH, selectedClipId]);

  // Global mouse move/up for timeline clip dragging & left/right edge trimming
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const drag = timelineDragRef.current;
      const ruler = rulerRef.current;
      if (!drag || !ruler) return;
      const rect = ruler.getBoundingClientRect();
      const dxSec = ((e.clientX - drag.startClientX) / Math.max(1, rect.width)) * project.duration;

      if (drag.kind === 'overlay-move') {
        const nextStart = Number(Math.max(0, drag.origStart + dxSec).toFixed(2));
        updateOverlayClip(drag.id, { startTime: nextStart });
      } else if (drag.kind === 'overlay-trim-left') {
        trimOverlayClipEdge(drag.id, 'start', drag.origStart + dxSec);
      } else if (drag.kind === 'overlay-trim-right') {
        trimOverlayClipEdge(drag.id, 'end', drag.origStart + drag.origDur + dxSec);
      } else if (drag.kind === 'video-move') {
        const nextStart = Number(Math.max(0, drag.origStart + dxSec).toFixed(2));
        updateBaseVideo(drag.id, { startTime: nextStart });
      } else if (drag.kind === 'video-trim-left') {
        trimBaseVideoEdge(drag.id, 'start', drag.origStart + dxSec);
      } else if (drag.kind === 'video-trim-right') {
        trimBaseVideoEdge(drag.id, 'end', drag.origStart + drag.origDur + dxSec);
      } else if (drag.kind === 'audio-move') {
        const nextStart = Number(Math.max(0, drag.origStart + dxSec).toFixed(2));
        updateAudioClip(drag.id, { startTime: nextStart });
      } else if (drag.kind === 'audio-trim-left') {
        trimAudioClipEdge(drag.id, 'start', drag.origStart + dxSec);
      } else if (drag.kind === 'audio-trim-right') {
        trimAudioClipEdge(drag.id, 'end', drag.origStart + drag.origDur + dxSec);
      }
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
  }, [
    project.duration,
    updateOverlayClip,
    trimOverlayClipEdge,
    updateBaseVideo,
    trimBaseVideoEdge,
    updateAudioClip,
    trimAudioClipEdge,
  ]);

  // Canvas pointer handlers for direct drag-to-move & corner resize on top of video
  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvasW,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvasH,
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    const boxes = hitBoxesRef.current;

    // Search top-most first
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      const clip = project.overlayClips.find((c) => c.id === b.clipId);
      if (!clip) continue;

      // Check resize corner handle first if selected
      const distHandle = Math.hypot(pt.x - b.handleX, pt.y - b.handleY);
      if (selectedClipId === clip.id && distHandle <= b.handleR * 1.9) {
        setIsPlaying(false);
        canvasDragRef.current = {
          mode: 'resize',
          clipId: clip.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origX: clip.x,
          origY: clip.y,
          origScale: clip.scale,
        };
        return;
      }

      // Inside bounding box -> select & drag move
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        setIsPlaying(false);
        selectClipAndInspect(clip.id);
        canvasDragRef.current = {
          mode: 'move',
          clipId: clip.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origX: clip.x,
          origY: clip.y,
          origScale: clip.scale,
        };
        return;
      }
    }

    setSelectedClipId(null);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const drag = canvasDragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dxNorm = (e.clientX - drag.startClientX) / Math.max(1, rect.width);
    const dyNorm = (e.clientY - drag.startClientY) / Math.max(1, rect.height);

    if (drag.mode === 'move') {
      updateOverlayClip(drag.clipId, {
        x: Number(Math.max(0.02, Math.min(0.98, drag.origX + dxNorm)).toFixed(3)),
        y: Number(Math.max(0.02, Math.min(0.98, drag.origY + dyNorm)).toFixed(3)),
      });
    } else {
      const delta = (dxNorm + dyNorm) * 1.15;
      updateOverlayClip(drag.clipId, {
        scale: Number(Math.max(0.15, Math.min(1.8, drag.origScale + delta)).toFixed(2)),
      });
    }
  };

  const handleCanvasMouseUp = () => {
    canvasDragRef.current = null;
  };

  // Timeline scrub helpers
  const timeFromClientX = (clientX: number): number => {
    const el = rulerRef.current;
    if (!el) return playheadTime;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * project.duration).toFixed(2));
  };

  const seekTo = (sec: number) => {
    setIsPlaying(false);
    setPlayheadTime(Math.max(0, Math.min(project.duration, sec)));
  };

  // File import handlers (supports single or multi-file sequential import)
  const handleImportVideos = async (fileList: FileList | null) => {
    const files = fileList ? Array.from(fileList) : [];
    if (!files.length) return;
    try {
      for (const file of files) {
        setMediaLoadingMsg(file.name);
        await addBaseVideoFile(file);
      }
      setLeftTab('media');
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Could not load video.');
    } finally {
      setMediaLoadingMsg(null);
    }
  };

  const handleImportAudios = async (fileList: FileList | null) => {
    const files = fileList ? Array.from(fileList) : [];
    if (!files.length) {
      pendingAudioStartRef.current = null;
      return;
    }
    let nextStart: number | undefined =
      pendingAudioStartRef.current !== null ? pendingAudioStartRef.current : undefined;
    pendingAudioStartRef.current = null;
    try {
      for (const file of files) {
        setMediaLoadingMsg(file.name);
        nextStart = await addAudioTrackFile(file, nextStart);
      }
      setLeftTab('media');
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Could not load audio.');
    } finally {
      setMediaLoadingMsg(null);
    }
  };

  const handleImportOverlays = async (fileList: FileList | null) => {
    const files = fileList ? Array.from(fileList) : [];
    if (!files.length) {
      pendingOverlayTargetRef.current = null;
      return;
    }
    const target = pendingOverlayTargetRef.current;
    pendingOverlayTargetRef.current = null;
    let nextStart: number | undefined = target ? target.startTime : undefined;
    const preferredTrack = target?.trackIndex;
    try {
      for (const file of files) {
        setMediaLoadingMsg(file.name);
        if (file.type.startsWith('video/')) {
          nextStart = await addDirectVideoOverlayFile(file, nextStart, preferredTrack);
        } else {
          nextStart = await addDirectImageOverlayFile(file, nextStart, preferredTrack);
        }
      }
      setOverlayAddMenu(null);
      setLeftTab('layer');
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Could not load overlay.');
    } finally {
      setMediaLoadingMsg(null);
    }
  };

  const handleReceiveFromModalTool = useCallback(
    (draft: MasterClipDraft) => {
      const target = pendingToolTargetRef.current;
      pendingToolTargetRef.current = null;
      addOverlayDraft(draft, target?.startTime, target?.trackIndex);
      setLeftTab('layer');
    },
    [addOverlayDraft]
  );

  const handleReceiveAudioFromModalTool = useCallback(
    async (tracks: MasterAudioTransferTrack[]) => {
      await addAudioTransferTracks(tracks);
      setLeftTab('media');
    },
    [addAudioTransferTracks]
  );

  const handleExportMasterVideo = async () => {
    setIsPlaying(false);
    setRecordError(null);
    setRecordedVideo(null);
    setRecordingPct(0);
    try {
      const res = await recordMasterVideo(project, (pct, sec) => {
        setRecordingPct(pct);
        setPlayheadTime(sec);
      });
      setRecordedVideo(res);
      downloadBlob(res.blob, res.filename);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Video export failed.');
    } finally {
      setRecordingPct(null);
    }
  };

  // Group overlay clips into explicit stacked timeline rows (V2, V3, V4... highest track on top)
  const overlayTrackIndices = useMemo(() => {
    const maxTrack = project.overlayClips.reduce((m, c) => Math.max(m, c.trackIndex), 0);
    const count = Math.max(project.overlayTrackCount ?? 2, maxTrack + 1);
    const list: number[] = [];
    for (let i = count - 1; i >= 0; i--) list.push(i);
    return list;
  }, [project.overlayClips, project.overlayTrackCount]);

  const playheadPct = (playheadTime / Math.max(0.1, project.duration)) * 100;
  const activeModalMeta = linkedToolModal
    ? LINKED_TOOLS_META.find((t) => t.id === linkedToolModal) ?? null
    : null;

  const isEmptyProject =
    project.baseVideos.length === 0 &&
    project.overlayClips.length === 0 &&
    project.audioClips.length === 0;

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[850px] lg:h-[920px]">
      {/* Hidden File Inputs */}
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        multiple
        onChange={(e) => {
          handleImportVideos(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={(e) => {
          handleImportAudios(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={overlayInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={(e) => {
          handleImportOverlays(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <div className="px-4 py-2.5 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Format Switcher: YouTube 16:9 & Shorts 9:16 */}
          <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg">
            <button
              type="button"
              onClick={() => setProject((p) => ({ ...p, aspect: '16:9' }))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                project.aspect === '16:9'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>{copy.srStyleYtVideo}</span>
            </button>
            <button
              type="button"
              onClick={() => setProject((p) => ({ ...p, aspect: '9:16' }))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                project.aspect === '9:16'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{copy.srStyleYtShorts}</span>
            </button>
          </div>

          {/* Import Main Video */}
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Video className="w-3.5 h-3.5 text-blue-600" />
            <span>{copy.msImportVideo}</span>
          </button>

          {/* Import Music / Audio */}
          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-emerald-500 hover:text-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Music className="w-3.5 h-3.5 text-emerald-600" />
            <span>{copy.msImportMusic}</span>
          </button>

          {/* Import Image / Overlay */}
          <button
            type="button"
            onClick={() => overlayInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
            <span>{copy.msImportOverlay}</span>
          </button>

          {/* Quick Active Transition Shortcut */}
          <button
            type="button"
            onClick={() => setLeftTab('transitions')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              leftTab === 'transitions'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-800 border-slate-200 hover:border-blue-400 hover:text-blue-700'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${leftTab === 'transitions' ? 'text-white' : 'text-blue-600'}`} />
            <span>
              {lang === 'ur' ? 'ٹرانزیشن' : 'Transition'}: {getTransitionMeta(project.defaultTransition).shortEn}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mediaLoadingMsg && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              <span className="max-w-[140px] truncate">{mediaLoadingMsg}</span>
            </span>
          )}

          <button
            type="button"
            onClick={handleExportMasterVideo}
            disabled={recordingPct !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
          >
            {recordingPct !== null ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Film className="w-3.5 h-3.5" />
            )}
            <span>
              {recordingPct !== null ? copy.brollRecording(recordingPct) : copy.msExportFinal}
            </span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Control Rail */}
        <aside className="w-full lg:w-[368px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
          {/* 4 Focused Tabs */}
          <div className="p-2.5 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-4 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['tools', copy.msTabTools],
                  ['transitions', lang === 'ur' ? 'ٹرانزیشن' : 'Transitions'],
                  ['media', copy.msTabMedia],
                  ['layer', copy.msTabLayer],
                ] as [LeftTab, string][]
              ).map(([tid, label]) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setLeftTab(tid)}
                  className={`px-1.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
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
            {/* ==================== TAB: VIDEO TRANSITIONS GALLERY ==================== */}
            {leftTab === 'transitions' && (
              <section className="space-y-4">
                {/* Active Target & Auto-Apply Header */}
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {selectedBaseVideo
                          ? lang === 'ur'
                            ? 'سلیکٹڈ ویڈیو کلپ (V1)'
                            : 'Selected Video Clip (V1)'
                          : selectedClip
                            ? lang === 'ur'
                              ? 'سلیکٹڈ اوورلے کلپ'
                              : 'Selected Overlay Clip'
                            : lang === 'ur'
                              ? 'نئے کلپس کے لیے آٹو ٹرانزیشن'
                              : 'Auto-Apply for New Clips'}
                      </span>
                      <p className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                        {selectedBaseVideo
                          ? selectedBaseVideo.name
                          : selectedClip
                            ? selectedClip.name
                            : lang === 'ur'
                              ? 'ہر نئے کلپ پر خودکار اپلائی ہوگی'
                              : 'Applied automatically as you add clips'}
                      </p>
                    </div>
                    {(selectedBaseVideo || selectedClip) && (
                      <button
                        type="button"
                        onClick={handlePreviewActiveTransition}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>{lang === 'ur' ? 'پری ویو' : 'Preview'}</span>
                      </button>
                    )}
                  </div>

                  {/* In vs Out toggle when Overlay clip is selected */}
                  {selectedClip && !selectedBaseVideo && (
                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/80 rounded-md">
                      <button
                        type="button"
                        onClick={() => setTransitionEdge('in')}
                        className={`py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                          transitionEdge === 'in'
                            ? 'bg-white text-blue-700 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang === 'ur' ? 'انٹری (In)' : 'Transition In'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransitionEdge('out')}
                        className={`py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                          transitionEdge === 'out'
                            ? 'bg-white text-blue-700 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang === 'ur' ? 'ایگزٹ (Out)' : 'Transition Out'}
                      </button>
                    </div>
                  )}

                  {/* Transition Duration Slider */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-600">
                        {lang === 'ur' ? 'ٹرانزیشن کا دورانیہ' : 'Transition Duration'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {(selectedBaseVideo
                          ? selectedBaseVideo.transitionDuration
                          : selectedClip
                            ? selectedClip.transitionDuration
                            : project.defaultTransitionDuration
                        ).toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.0}
                      step={0.05}
                      value={
                        selectedBaseVideo
                          ? selectedBaseVideo.transitionDuration
                          : selectedClip
                            ? selectedClip.transitionDuration
                            : project.defaultTransitionDuration
                      }
                      onChange={(e) => {
                        const sec = Number(e.target.value);
                        setDefaultTransitionDuration(sec);
                        if (selectedBaseVideo) {
                          updateBaseVideo(selectedBaseVideo.id, { transitionDuration: sec });
                        } else if (selectedClip) {
                          updateOverlayClip(selectedClip.id, { transitionDuration: sec });
                        }
                      }}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  {/* Quick Actions: Apply to All / Clear Selection */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const activeT = selectedBaseVideo
                          ? selectedBaseVideo.transitionIn
                          : selectedClip
                            ? transitionEdge === 'in'
                              ? selectedClip.transitionIn
                              : selectedClip.transitionOut
                            : project.defaultTransition;
                        applyTransitionToAllClips(activeT);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>{lang === 'ur' ? 'سب کلپس پر اپلائی کریں' : 'Apply to All Clips'}</span>
                    </button>
                    {(selectedBaseVideo || selectedClip) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBaseVideoId(null);
                          setSelectedClipId(null);
                        }}
                        className="text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {lang === 'ur' ? 'ڈیفالٹ سیٹ کریں' : 'Edit Default'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Categorized 18 Visual Transition Cards */}
                {(
                  [
                    ['basic', lang === 'ur' ? 'بنیادی اور فلیش' : 'Basic & Flash'],
                    ['slide', lang === 'ur' ? 'سلائیڈ اور پُش' : 'Slide & Push'],
                    ['zoom', lang === 'ur' ? 'زوم اور اسپن' : 'Zoom & Spin'],
                    ['wipe', lang === 'ur' ? 'وائپ اور ماسک' : 'Wipe & Mask'],
                    ['fx', lang === 'ur' ? 'ایفیکٹس اور کریئیٹو' : 'FX & Creative'],
                  ] as [MasterTransitionCategory, string][]
                ).map(([catKey, catLabel]) => {
                  const list = MASTER_TRANSITIONS.filter((t) => t.category === catKey);
                  const currentSelectedTrans = selectedBaseVideo
                    ? selectedBaseVideo.transitionIn
                    : selectedClip
                      ? transitionEdge === 'in'
                        ? selectedClip.transitionIn
                        : selectedClip.transitionOut
                      : project.defaultTransition;

                  return (
                    <div key={catKey} className="space-y-2">
                      <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                        {catLabel}
                      </h4>
                      <div className="grid grid-cols-2 gap-1.5">
                        {list.map((tr) => {
                          const isActive = currentSelectedTrans === tr.id;
                          return (
                            <button
                              key={tr.id}
                              type="button"
                              onClick={() => handlePickTransition(tr.id)}
                              className={`flex items-center gap-2 p-2 rounded-xl border text-start transition-colors cursor-pointer ${
                                isActive
                                  ? 'border-blue-600 bg-blue-50/80 ring-1 ring-blue-600/20'
                                  : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-slate-50'
                              }`}
                            >
                              <TransitionIconSvg id={tr.id} active={isActive} />
                              <span
                                className={`text-[11px] leading-tight font-semibold truncate ${
                                  isActive ? 'text-blue-800' : 'text-slate-800'
                                }`}
                              >
                                {lang === 'ur' ? tr.nameUr : tr.nameEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            )}
            {/* ==================== TAB 1: ALL 10 LINKED TOOLS ==================== */}
            {leftTab === 'tools' && (
              <section className="space-y-3.5">
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold text-slate-900">{copy.msToolsHeading}</h3>
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    {copy.msToolsSubtext}
                  </p>
                </div>

                {/* 10 Linked Tool Launcher Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  {LINKED_TOOLS_META.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => openLinkedToolModal(tool.id)}
                      className="group flex flex-col items-start gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:border-blue-500 hover:bg-blue-50/40 text-start transition-colors cursor-pointer"
                    >
                      <div className="w-full flex items-center justify-between gap-1">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: tool.badgeColor }}
                        />
                        <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0" />
                      </div>
                      <span className="text-xs font-semibold text-slate-900 group-hover:text-blue-700 leading-tight line-clamp-1">
                        {lang === 'ur' ? tool.nameUr : tool.nameEn}
                      </span>
                      <span className="text-[10px] text-slate-500 leading-tight">
                        {tool.supportsTransparentBg ? copy.msTransparentReady : copy.msBRollClipTag}
                      </span>
                    </button>
                  ))}
                </div>

                <hr className="border-slate-200" />

                {/* Quick Text & Direct Media Overlays */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.msQuickExtras}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        addQuickTextOverlay(lang === 'ur' ? 'اہم پوائنٹ' : 'KEY POINT');
                        setLeftTab('layer');
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                    >
                      <Type className="w-3.5 h-3.5" />
                      <span>{copy.msAddQuickText}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => overlayInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{copy.msImportOverlay}</span>
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 2: VIDEO, MUSIC & CANVAS ==================== */}
            {leftTab === 'media' && (
              <section className="space-y-4">
                {/* Main Video Track Section */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.msMainVideosLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{copy.msImportVideo}</span>
                    </button>
                  </div>

                  {project.baseVideos.length === 0 ? (
                    <p className="text-[11px] text-slate-500 leading-relaxed py-2">
                      {copy.msNoVideoHint}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {project.baseVideos.map((bv) => {
                        const isSelVid = selectedBaseVideoId === bv.id;
                        const canCutBv =
                          playheadTime > bv.startTime + 0.2 &&
                          playheadTime < bv.startTime + bv.duration - 0.2;
                        return (
                          <div
                            key={bv.id}
                            onClick={() => {
                              setSelectedBaseVideoId(bv.id);
                              setSelectedClipId(null);
                              setSelectedAudioClipId(null);
                            }}
                            className={`p-3 rounded-xl border space-y-2.5 transition-colors cursor-pointer ${
                              isSelVid
                                ? 'border-blue-500 bg-blue-50/40 ring-1 ring-blue-500/20'
                                : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {bv.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={!canCutBv || isSplitting}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsPlaying(false);
                                    void splitBaseVideoAt(bv.id, playheadTime);
                                  }}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded border border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                  title={
                                    lang === 'ur'
                                      ? 'پلے ہیڈ پر ویڈیو کٹ کریں'
                                      : 'Split clip at playhead'
                                  }
                                >
                                  <Scissors className="w-3 h-3" />
                                  <span>{lang === 'ur' ? 'کٹ' : 'Split'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateBaseVideo(bv.id, { muted: !bv.muted });
                                  }}
                                  className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                                  title={bv.muted ? 'Unmute' : 'Mute'}
                                >
                                  {bv.muted ? (
                                    <VolumeX className="w-3.5 h-3.5 text-red-500" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeBaseVideo(bv.id);
                                  }}
                                  className="p-1 text-slate-500 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <div className="flex justify-between text-[10px] text-slate-600">
                                  <span>{copy.msVolumeLabel}</span>
                                  <span className="font-mono tabular-nums" dir="ltr">
                                    {Math.round(bv.volume * 100)}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={1.5}
                                  step={0.05}
                                  value={bv.volume}
                                  onChange={(e) =>
                                    updateBaseVideo(bv.id, { volume: Number(e.target.value) })
                                  }
                                  className="w-full accent-blue-600 cursor-pointer"
                                />
                              </div>
                              <div className="space-y-1">
                                <div className="flex justify-between text-[10px] text-slate-600">
                                  <span>{copy.frVideoSpeed}</span>
                                  <span className="font-mono tabular-nums font-semibold text-blue-700" dir="ltr">
                                    {bv.playbackRate.toFixed(2).replace(/\.00$/, '.0')}x
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0.25}
                                  max={4}
                                  step={0.05}
                                  value={bv.playbackRate}
                                  onChange={(e) =>
                                    setBaseVideoSpeed(bv.id, Number(e.target.value))
                                  }
                                  className="w-full accent-blue-600 cursor-pointer"
                                />
                              </div>
                            </div>

                            {/* Quick Speed Presets */}
                            <div className="grid grid-cols-5 gap-1">
                              {[0.5, 1, 1.5, 2, 3].map((spd) => (
                                <button
                                  key={spd}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setBaseVideoSpeed(bv.id, spd);
                                  }}
                                  className={`py-0.5 text-[10px] font-mono font-semibold rounded border cursor-pointer ${
                                    Math.abs(bv.playbackRate - spd) < 0.03
                                      ? 'bg-blue-600 text-white border-blue-600'
                                      : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400'
                                  }`}
                                >
                                  {spd}x
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <div className="inline-flex rounded-md border border-slate-200 overflow-hidden bg-white">
                                <button
                                  type="button"
                                  onClick={() => updateBaseVideo(bv.id, { fit: 'cover' })}
                                  className={`px-2 py-0.5 font-medium cursor-pointer ${
                                    bv.fit === 'cover'
                                      ? 'bg-blue-600 text-white'
                                      : 'text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {copy.frFitAutoFill}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateBaseVideo(bv.id, { fit: 'contain' })}
                                  className={`px-2 py-0.5 font-medium cursor-pointer ${
                                    bv.fit === 'contain'
                                      ? 'bg-blue-600 text-white'
                                      : 'text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {copy.frFitInside}
                                </button>
                              </div>
                              <span className="font-mono tabular-nums text-[10px] text-slate-500" dir="ltr">
                                {bv.startTime.toFixed(1)}s · {bv.duration.toFixed(1)}s
                              </span>
                            </div>

                            {/* Per-Clip Entry Transition Selector */}
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                              <label className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
                                {lang === 'ur' ? 'ٹرانزیشن' : 'Transition'}
                              </label>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <select
                                  value={bv.transitionIn}
                                  onChange={(e) =>
                                    updateBaseVideo(bv.id, {
                                      transitionIn: e.target.value as MasterTransitionType,
                                    })
                                  }
                                  className="px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                                >
                                  {MASTER_TRANSITIONS.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {lang === 'ur' ? t.nameUr : t.nameEn}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => selectTransitionForBaseVideo(bv.id, bv.startTime)}
                                  title={lang === 'ur' ? 'سب ٹرانزیشنز دیکھیں' : 'Open Transitions'}
                                  className="p-1 text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer shrink-0"
                                >
                                  <Sparkles className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                {/* Music & Voiceover Audio Track Section */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {copy.msMusicTracksLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openLinkedToolModal('audio-ducking')}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer"
                      >
                        <AudioLines className="w-3 h-3" />
                        <span>{lang === 'ur' ? 'آٹو ڈکنگ' : 'Auto Duck'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => audioInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{copy.msImportMusic}</span>
                      </button>
                    </div>
                  </div>

                  {project.audioClips.length === 0 ? (
                    <p className="text-[11px] text-slate-500 leading-relaxed py-2">
                      {copy.msNoMusicHint}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {project.audioClips.map((ac) => {
                        const isSelAud = selectedAudioClipId === ac.id;
                        const acSpeed = ac.playbackRate ?? 1;
                        const canCutAc =
                          playheadTime > ac.startTime + 0.2 &&
                          playheadTime < ac.startTime + ac.duration - 0.2;
                        return (
                          <div
                            key={ac.id}
                            onClick={() => {
                              setSelectedAudioClipId(ac.id);
                              setSelectedBaseVideoId(null);
                              setSelectedClipId(null);
                            }}
                            className={`p-3 rounded-xl border space-y-2.5 transition-colors cursor-pointer ${
                              isSelAud
                                ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/20'
                                : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {ac.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={!canCutAc || isSplitting}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsPlaying(false);
                                    void splitAudioClipAt(ac.id, playheadTime);
                                  }}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded border border-slate-200 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                  title={
                                    lang === 'ur'
                                      ? 'پلے ہیڈ پر آڈیو کٹ کریں'
                                      : 'Split audio at playhead'
                                  }
                                >
                                  <Scissors className="w-3 h-3" />
                                  <span>{lang === 'ur' ? 'کٹ' : 'Split'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateAudioClip(ac.id, { muted: !ac.muted });
                                  }}
                                  className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  {ac.muted ? (
                                    <VolumeX className="w-3.5 h-3.5 text-red-500" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeAudioClip(ac.id);
                                  }}
                                  className="p-1 text-slate-500 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <div className="flex justify-between text-[10px] text-slate-600">
                                  <span>{copy.msVolumeLabel}</span>
                                  <span className="font-mono tabular-nums" dir="ltr">
                                    {Math.round(ac.volume * 100)}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={1.5}
                                  step={0.05}
                                  value={ac.volume}
                                  onChange={(e) =>
                                    updateAudioClip(ac.id, { volume: Number(e.target.value) })
                                  }
                                  className="w-full accent-emerald-600 cursor-pointer"
                                />
                              </div>
                              <div className="space-y-1">
                                <div className="flex justify-between text-[10px] text-slate-600">
                                  <span>{copy.frVideoSpeed}</span>
                                  <span className="font-mono tabular-nums font-semibold text-emerald-700" dir="ltr">
                                    {acSpeed.toFixed(2).replace(/\.00$/, '.0')}x
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0.25}
                                  max={4}
                                  step={0.05}
                                  value={acSpeed}
                                  onChange={(e) =>
                                    setAudioClipSpeed(ac.id, Number(e.target.value))
                                  }
                                  className="w-full accent-emerald-600 cursor-pointer"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px]">
                              <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={ac.loop}
                                  onChange={(e) => updateAudioClip(ac.id, { loop: e.target.checked })}
                                  className="w-3.5 h-3.5 rounded text-emerald-600"
                                />
                                <span>{copy.brollLoop}</span>
                              </label>
                              <span className="font-mono tabular-nums text-[10px] text-slate-500" dir="ltr">
                                {ac.startTime.toFixed(1)}s · {ac.duration.toFixed(1)}s
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                {/* Master Canvas Backdrop & Total Duration */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-900">
                    {copy.msBackdropAndLength}
                  </span>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['dark', copy.chBgDark],
                        ['light', copy.chBgLight],
                        ['gradient', 'Gradient'],
                        ['solid', copy.flowBgSolid],
                        ['transparent', copy.frBgTransparentShort],
                      ] as [MasterBgMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setProject((p) => ({ ...p, bgMode: mode }))}
                        className={`px-2 py-1.5 text-[11px] font-semibold rounded-lg border truncate cursor-pointer ${
                          project.bgMode === mode
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {project.bgMode === 'solid' && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-600">{copy.frBgColorShort}</span>
                      <input
                        type="color"
                        value={project.bgColor}
                        onChange={(e) => setProject((p) => ({ ...p, bgColor: e.target.value }))}
                        className="w-8 h-7 rounded border border-slate-300 cursor-pointer"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-600">{copy.msTotalDuration}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {formatDurationLabel(project.duration)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={MASTER_MAX_DURATION_SEC}
                      step={1}
                      value={project.duration}
                      onChange={(e) => {
                        const nextDur = Math.max(
                          5,
                          Math.min(MASTER_MAX_DURATION_SEC, Number(e.target.value))
                        );
                        setProject((p) => ({ ...p, duration: nextDur }));
                        setPlayheadTime((t) => Math.min(t, nextDur));
                      }}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-[11px]">
                        <span className="text-slate-500 font-medium">Min</span>
                        <input
                          type="number"
                          min={0}
                          max={60}
                          value={Math.floor(project.duration / 60)}
                          onChange={(e) => {
                            const mins = Math.max(0, Math.min(60, Math.floor(Number(e.target.value) || 0)));
                            const remSecs = mins === 60 ? 0 : project.duration % 60;
                            const nextDur = Math.max(
                              5,
                              Math.min(MASTER_MAX_DURATION_SEC, mins * 60 + remSecs)
                            );
                            setProject((p) => ({ ...p, duration: nextDur }));
                            setPlayheadTime((t) => Math.min(t, nextDur));
                          }}
                          dir="ltr"
                          className="w-12 text-right font-mono tabular-nums font-semibold text-slate-900 bg-transparent focus:outline-none"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-[11px]">
                        <span className="text-slate-500 font-medium">Sec</span>
                        <input
                          type="number"
                          min={0}
                          max={59}
                          disabled={project.duration >= MASTER_MAX_DURATION_SEC}
                          value={project.duration % 60}
                          onChange={(e) => {
                            const secs = Math.max(0, Math.min(59, Math.floor(Number(e.target.value) || 0)));
                            const mins = Math.floor(project.duration / 60);
                            const nextDur = Math.max(
                              5,
                              Math.min(MASTER_MAX_DURATION_SEC, mins * 60 + secs)
                            );
                            setProject((p) => ({ ...p, duration: nextDur }));
                            setPlayheadTime((t) => Math.min(t, nextDur));
                          }}
                          dir="ltr"
                          className="w-12 text-right font-mono tabular-nums font-semibold text-slate-900 bg-transparent focus:outline-none disabled:opacity-40"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {DURATION_PRESETS.map((preset) => {
                        const active = project.duration === preset.sec;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setProject((p) => ({ ...p, duration: preset.sec }));
                              setPlayheadTime((t) => Math.min(t, preset.sec));
                            }}
                            className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== TAB 3: EDIT SELECTED OVERLAY LAYER ==================== */}
            {leftTab === 'layer' && (
              <section className="space-y-4">
                {!selectedClip ? (
                  <div className="py-10 text-center space-y-3">
                    <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-xs text-slate-500 leading-relaxed max-w-[260px] mx-auto">
                      {copy.msSelectLayerHint}
                    </p>
                    <button
                      type="button"
                      onClick={() => setLeftTab('tools')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{copy.msTabTools}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Layer Title + Visibility / Duplicate / Delete */}
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={selectedClip.name}
                        onChange={(e) =>
                          updateOverlayClip(selectedClip.id, { name: e.target.value })
                        }
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateOverlayClip(selectedClip.id, { visible: !selectedClip.visible })
                          }
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                          title="Show / Hide"
                        >
                          {selectedClip.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateOverlayClip(selectedClip.id)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteOverlayClip(selectedClip.id)}
                          className="p-1.5 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Prominent 1-Click Transparent Background Switch for Overlays */}
                    {clipSupportsTransparentToggle(selectedClip.payload) && (
                      <label className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-blue-200 bg-blue-50/70 cursor-pointer">
                        <div className="space-y-0.5">
                          <span className="block text-xs font-semibold text-blue-950">
                            {copy.msTransparentBgToggle}
                          </span>
                          <span className="block text-[10px] text-blue-700">
                            {copy.msTransparentBgDesc}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={selectedClip.transparentBg}
                          onChange={(e) =>
                            updateOverlayClip(selectedClip.id, {
                              transparentBg: e.target.checked,
                            })
                          }
                          className="w-4 h-4 rounded text-blue-600 shrink-0"
                        />
                      </label>
                    )}

                    {/* Inline Quick Text Editor when Quick Text is selected */}
                    {selectedClip.payload.kind === 'quick-text' && (
                      <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                        <textarea
                          rows={2}
                          value={selectedClip.payload.text}
                          onChange={(e) => {
                            if (selectedClip.payload.kind !== 'quick-text') return;
                            updateOverlayClip(selectedClip.id, {
                              name: e.target.value.slice(0, 24) || 'Text',
                              payload: { ...selectedClip.payload, text: e.target.value },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedClip.payload.showBg}
                              onChange={(e) => {
                                if (selectedClip.payload.kind !== 'quick-text') return;
                                updateOverlayClip(selectedClip.id, {
                                  payload: { ...selectedClip.payload, showBg: e.target.checked },
                                });
                              }}
                              className="w-3.5 h-3.5 rounded text-blue-600"
                            />
                            <span>{copy.flowTextBgBox}</span>
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={selectedClip.payload.color}
                              onChange={(e) => {
                                if (selectedClip.payload.kind !== 'quick-text') return;
                                updateOverlayClip(selectedClip.id, {
                                  payload: { ...selectedClip.payload, color: e.target.value },
                                });
                              }}
                              className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                            />
                            <input
                              type="range"
                              min={28}
                              max={120}
                              value={selectedClip.payload.fontSize}
                              onChange={(e) => {
                                if (selectedClip.payload.kind !== 'quick-text') return;
                                updateOverlayClip(selectedClip.id, {
                                  payload: {
                                    ...selectedClip.payload,
                                    fontSize: Number(e.target.value),
                                  },
                                });
                              }}
                              className="w-20 accent-blue-600 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Timing Controls */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">
                          {copy.msTimingSection}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateOverlayClip(selectedClip.id, {
                              startTime: Number(playheadTime.toFixed(2)),
                            })
                          }
                          className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          {copy.msMoveToPlayhead}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600">{copy.brollStartSec}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {selectedClip.startTime.toFixed(1)}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={Math.max(1, project.duration - 0.5)}
                            step={0.1}
                            value={selectedClip.startTime}
                            onChange={(e) =>
                              updateOverlayClip(selectedClip.id, {
                                startTime: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600">{copy.frLength}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {selectedClip.duration >= 60
                                ? formatDurationLabel(selectedClip.duration)
                                : `${selectedClip.duration.toFixed(1)}s`}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={project.duration}
                            step={project.duration > 300 ? 1 : 0.1}
                            value={selectedClip.duration}
                            onChange={(e) =>
                              updateOverlayClip(selectedClip.id, {
                                duration: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Cut / Split & Clip Speed Control Card */}
                      <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900">
                            <Scissors className="w-3 h-3 text-blue-600" />
                            <span>{lang === 'ur' ? 'کلپ کٹ اور اسپیڈ' : 'Cut & Speed'}</span>
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-blue-700" dir="ltr">
                            {(selectedClip.playbackRate ?? 1).toFixed(2).replace(/\.00$/, '.0')}x
                          </span>
                        </div>

                        {/* Split / Cut Left / Cut Right Buttons */}
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            disabled={!canCutSelectedAtPlayhead || isSplitting}
                            onClick={() => void handleSplitSelectedClip()}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-md border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            title={
                              lang === 'ur'
                                ? 'پلے ہیڈ کی جگہ سے کلپ کو 2 حصوں میں کٹ کریں'
                                : 'Split clip into 2 parts at playhead'
                            }
                          >
                            <Scissors className="w-3 h-3" />
                            <span>{lang === 'ur' ? 'اسپلٹ' : 'Split'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={!canCutSelectedAtPlayhead}
                            onClick={() => handleTrimSelectedEdge('start')}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            title={
                              lang === 'ur'
                                ? 'پلے ہیڈ سے پہلے والا حصہ کٹ کریں'
                                : 'Trim start to playhead'
                            }
                          >
                            <ArrowLeftToLine className="w-3 h-3" />
                            <span>{lang === 'ur' ? 'شروع کٹ' : 'Cut L'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={!canCutSelectedAtPlayhead}
                            onClick={() => handleTrimSelectedEdge('end')}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            title={
                              lang === 'ur'
                                ? 'پلے ہیڈ کے بعد والا حصہ کٹ کریں'
                                : 'Trim end to playhead'
                            }
                          >
                            <ArrowRightToLine className="w-3 h-3" />
                            <span>{lang === 'ur' ? 'آخر کٹ' : 'Cut R'}</span>
                          </button>
                        </div>

                        {/* Speed Slider & Presets */}
                        <div className="space-y-1.5">
                          <input
                            type="range"
                            min={0.25}
                            max={4}
                            step={0.05}
                            value={selectedClip.playbackRate ?? 1}
                            onChange={(e) =>
                              setOverlayClipSpeed(selectedClip.id, Number(e.target.value))
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                          <div className="grid grid-cols-5 gap-1">
                            {[0.5, 1, 1.5, 2, 3].map((spd) => (
                              <button
                                key={spd}
                                type="button"
                                onClick={() => setOverlayClipSpeed(selectedClip.id, spd)}
                                className={`py-0.5 text-[10px] font-mono font-semibold rounded border cursor-pointer ${
                                  Math.abs((selectedClip.playbackRate ?? 1) - spd) < 0.03
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400'
                                }`}
                              >
                                {spd}x
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Quick Clip Transition In / Out Controls */}
                      <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900">
                            <Sparkles className="w-3 h-3 text-blue-600" />
                            <span>{lang === 'ur' ? 'کلپ ٹرانزیشن' : 'Clip Transitions'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => selectTransitionForOverlay(selectedClip.id, selectedClip.startTime)}
                            className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                          >
                            {lang === 'ur' ? 'سب اسٹائلز' : 'All Styles'}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1">
                            <span className="block text-[10px] font-medium text-slate-500">
                              {lang === 'ur' ? 'انٹری (In)' : 'In'}
                            </span>
                            <select
                              value={selectedClip.transitionIn}
                              onChange={(e) =>
                                updateOverlayClip(selectedClip.id, {
                                  transitionIn: e.target.value as MasterTransitionType,
                                })
                              }
                              className="w-full px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                            >
                              {MASTER_TRANSITIONS.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {lang === 'ur' ? t.nameUr : t.nameEn}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="space-y-1">
                            <span className="block text-[10px] font-medium text-slate-500">
                              {lang === 'ur' ? 'ایگزٹ (Out)' : 'Out'}
                            </span>
                            <select
                              value={selectedClip.transitionOut}
                              onChange={(e) =>
                                updateOverlayClip(selectedClip.id, {
                                  transitionOut: e.target.value as MasterTransitionType,
                                })
                              }
                              className="w-full px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                            >
                              {MASTER_TRANSITIONS.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {lang === 'ur' ? t.nameUr : t.nameEn}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    </div>

                    <hr className="border-slate-200" />

                    {/* Quick Placement Snap Buttons */}
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-900">
                        {copy.msQuickPlacement}
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            ['Top-Left', 0.24, 0.25, 0.45],
                            ['Top-Right', 0.76, 0.25, 0.45],
                            ['Center', 0.5, 0.5, 0.68],
                            ['Bottom-L', 0.24, 0.76, 0.45],
                            ['Bottom-R', 0.76, 0.76, 0.45],
                            ['Full 100%', 0.5, 0.5, 1.0],
                          ] as [string, number, number, number][]
                        ).map(([lbl, px, py, sc]) => (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() =>
                              updateOverlayClip(selectedClip.id, { x: px, y: py, scale: sc })
                            }
                            className="px-2 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Position, Scale, Rotation, Opacity, Rounded Corners */}
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600">{copy.icoSizeLabel}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {Math.round(selectedClip.scale * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.15}
                            max={1.6}
                            step={0.02}
                            value={selectedClip.scale}
                            onChange={(e) =>
                              updateOverlayClip(selectedClip.id, { scale: Number(e.target.value) })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600">{copy.brollOpacity}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {Math.round(selectedClip.opacity * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.05}
                            max={1}
                            step={0.05}
                            value={selectedClip.opacity}
                            onChange={(e) =>
                              updateOverlayClip(selectedClip.id, {
                                opacity: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600">{copy.frRotation}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {selectedClip.rotation}°
                            </span>
                          </div>
                          <input
                            type="range"
                            min={-45}
                            max={45}
                            step={1}
                            value={selectedClip.rotation}
                            onChange={(e) =>
                              updateOverlayClip(selectedClip.id, {
                                rotation: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600">{copy.frRadius}</span>
                            <span className="font-mono tabular-nums text-slate-900" dir="ltr">
                              {selectedClip.roundedCorners}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={48}
                            step={2}
                            value={selectedClip.roundedCorners}
                            onChange={(e) =>
                              updateOverlayClip(selectedClip.id, {
                                roundedCorners: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Layer Z-Order */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] font-medium text-slate-600">
                          {copy.msLayerOrder} (V{selectedClip.trackIndex + 2})
                        </span>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveOverlayLayer(selectedClip.id, 'up')}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                            <span>{copy.msBringUp}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => moveOverlayLayer(selectedClip.id, 'down')}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                            <span>{copy.msSendDown}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </aside>

        {/* Right Side: Live Compositing Stage + Multi-Track Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-100/70">
          {/* Live Stage Area */}
          <div className="relative flex-1 min-h-[300px] flex flex-col items-center justify-center p-4 overflow-hidden">
            {/* Live Added Confirmation Banner */}
            {lastAddedBanner && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {copy.msAddedToast}: <strong>{lastAddedBanner}</strong>
                </span>
                <button
                  type="button"
                  onClick={clearLastAddedBanner}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Main Live HD Compositor Canvas */}
            <div
              className="relative max-w-full max-h-full rounded-xl overflow-hidden shadow-md border border-slate-300/80"
              style={{
                aspectRatio: project.aspect === '9:16' ? '9 / 16' : '16 / 9',
                height: project.aspect === '9:16' ? '100%' : 'auto',
                width: project.aspect === '9:16' ? 'auto' : '100%',
                maxWidth: project.aspect === '9:16' ? '320px' : '840px',
                backgroundImage:
                  project.bgMode === 'transparent'
                    ? 'repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%)'
                    : undefined,
                backgroundSize: project.bgMode === 'transparent' ? '20px 20px' : undefined,
              }}
            >
              <canvas
                ref={canvasRef}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
                className="w-full h-full block cursor-move select-none"
              />

              {/* Helpful Empty Project Starter Overlay (disappears once user adds video, music, or any tool clip) */}
              {isEmptyProject && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/55">
                  <div className="max-w-md space-y-4">
                    <h3 className="text-lg font-bold text-white tracking-tight">
                      {copy.msEmptyTitle}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {copy.msEmptyDesc}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>{copy.msImportVideo}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => audioInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 cursor-pointer"
                      >
                        <Music className="w-3.5 h-3.5" />
                        <span>{copy.msImportMusic}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLinkedToolModal('motion-icons')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{copy.navIconsTool}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLinkedToolModal('animated-calendar')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{copy.navCalendarTool}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!isEmptyProject && (
              <p className="mt-2 text-[11px] text-slate-500 text-center">{copy.msStageDragHint}</p>
            )}
          </div>

          {/* ==================== MULTI-TRACK MASTER TIMELINE ==================== */}
          <div className="bg-white border-t border-slate-200 px-4 py-3 space-y-2.5 shrink-0">
            {/* Transport & Quick Clip Edit Bar (Split / Trim / Speed / Add Timeline Track) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && playheadTime >= project.duration - 0.05) {
                      setPlayheadTime(0);
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? copy.brollPause : copy.brollPlay}</span>
                </button>

                <button
                  type="button"
                  onClick={() => seekTo(0)}
                  className="p-1.5 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  title="Jump to 00:00"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                    loop
                      ? 'border-blue-300 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Repeat className="w-3 h-3" />
                  <span>{copy.brollLoop}</span>
                </button>

                <span
                  className="font-mono tabular-nums text-xs font-semibold text-slate-900 px-1.5"
                  dir="ltr"
                >
                  {formatTimecode(playheadTime)} / {formatTimecode(project.duration)}
                </span>

                {/* Active Selected Clip Quick Cut & Speed Controls */}
                <div className="h-4 w-px bg-slate-200 hidden sm:block" />

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!canCutSelectedAtPlayhead || isSplitting}
                    onClick={() => void handleSplitSelectedClip()}
                    title={
                      activeSelectedClip
                        ? lang === 'ur'
                          ? `${activeSelectedClip.name} کو پلے ہیڈ پر کٹ کریں`
                          : `Split "${activeSelectedClip.name}" at playhead`
                        : lang === 'ur'
                          ? 'پہلے کوئی کلپ سلیکٹ کریں اور پلے ہیڈ اس کے اندر رکھیں'
                          : 'Select a clip and move playhead inside it to cut'
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white text-slate-800 hover:border-blue-500 hover:text-blue-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Scissors className="w-3.5 h-3.5 text-blue-600" />
                    <span>{lang === 'ur' ? 'کٹ / اسپلٹ' : 'Split / Cut'}</span>
                  </button>

                  {activeSelectedClip && (
                    <>
                      <button
                        type="button"
                        disabled={!canCutSelectedAtPlayhead}
                        onClick={() => handleTrimSelectedEdge('start')}
                        title={
                          lang === 'ur'
                            ? 'پلے ہیڈ سے پہلے والا حصہ کٹ کریں'
                            : 'Trim start to playhead'
                        }
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowLeftToLine className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!canCutSelectedAtPlayhead}
                        onClick={() => handleTrimSelectedEdge('end')}
                        title={
                          lang === 'ur'
                            ? 'پلے ہیڈ کے بعد والا حصہ کٹ کریں'
                            : 'Trim end to playhead'
                        }
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowRightToLine className="w-3.5 h-3.5" />
                      </button>

                      {/* Inline Speed Picker for Selected Clip */}
                      <label
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-200 bg-amber-50/70 text-[11px] font-semibold text-amber-900"
                        title={
                          lang === 'ur'
                            ? `${activeSelectedClip.name} کی اسپیڈ کنٹرول کریں`
                            : `Speed for ${activeSelectedClip.name}`
                        }
                      >
                        <Gauge className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <select
                          value={
                            [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4].some(
                              (v) => Math.abs(v - activeSelectedClip.speed) < 0.02
                            )
                              ? String(
                                  [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4].find(
                                    (v) => Math.abs(v - activeSelectedClip.speed) < 0.02
                                  )
                                )
                              : 'custom'
                          }
                          onChange={(e) => {
                            if (e.target.value === 'custom') return;
                            handleChangeSelectedSpeed(Number(e.target.value));
                          }}
                          dir="ltr"
                          className="bg-transparent font-mono font-semibold text-amber-900 focus:outline-none cursor-pointer"
                        >
                          {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4].map((spd) => (
                            <option key={spd} value={String(spd)}>
                              {spd}x
                            </option>
                          ))}
                          {![0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4].some(
                            (v) => Math.abs(v - activeSelectedClip.speed) < 0.02
                          ) && (
                            <option value="custom">
                              {activeSelectedClip.speed.toFixed(2)}x
                            </option>
                          )}
                        </select>
                      </label>

                      <button
                        type="button"
                        onClick={handleDeleteSelectedClip}
                        title={lang === 'ur' ? 'سلیکٹڈ کلپ ڈیلیٹ کریں' : 'Delete selected clip'}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const newTrackIdx = addOverlayTrack();
                    setOverlayAddMenu({
                      trackIndex: newTrackIdx,
                      startSec: Number(Math.max(0, playheadTime).toFixed(2)),
                      label: `V${newTrackIdx + 2}`,
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{lang === 'ur' ? '+ نئی ٹائم لائن' : '+ Add Timeline'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('tools')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{copy.msAddToolAtPlayhead}</span>
                </button>
              </div>
            </div>

            {/* Quick-Add Bar when '+' is clicked on an Overlay Track (V2+) */}
            {overlayAddMenu && (
              <div className="mb-2 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/95 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900">
                  <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white font-mono text-[10px]">
                    {overlayAddMenu.label}
                  </span>
                  <span className="font-mono tabular-nums text-indigo-700" dir="ltr">
                    @{overlayAddMenu.startSec.toFixed(1)}s
                  </span>
                  <span className="text-indigo-800">
                    {lang === 'ur' ? 'اگلا کلپ شامل کریں:' : 'Add next clip:'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      pendingOverlayTargetRef.current = {
                        startTime: overlayAddMenu.startSec,
                        trackIndex: overlayAddMenu.trackIndex,
                      };
                      setPlayheadTime(overlayAddMenu.startSec);
                      overlayInputRef.current?.click();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>{lang === 'ur' ? 'ویڈیو / امیج امپورٹ' : 'Import Video / Image'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pendingToolTargetRef.current = {
                        startTime: overlayAddMenu.startSec,
                        trackIndex: overlayAddMenu.trackIndex,
                      };
                      setPlayheadTime(overlayAddMenu.startSec);
                      setLeftTab('tools');
                      setOverlayAddMenu(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{lang === 'ur' ? 'ٹول کلپ لگائیں' : 'Add Tool Clip'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addQuickTextOverlay(
                        lang === 'ur' ? 'بریکنگ نیوز اپ ڈیٹ' : 'BREAKING UPDATE',
                        overlayAddMenu.startSec,
                        overlayAddMenu.trackIndex
                      );
                      setPlayheadTime(overlayAddMenu.startSec);
                      setLeftTab('layer');
                      setOverlayAddMenu(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Type className="w-3 h-3" />
                    <span>{lang === 'ur' ? 'ٹیکسٹ' : 'Text'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverlayAddMenu(null)}
                    className="p-1 text-indigo-500 hover:text-indigo-800 rounded hover:bg-indigo-100 cursor-pointer"
                    title={lang === 'ur' ? 'بند کریں' : 'Close'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Scrubbable Ruler + Stacked Tracks */}
            <div className="relative select-none" dir="ltr">
              {/* Time Ruler */}
              <div
                ref={rulerRef}
                onMouseDown={(e) => {
                  setIsScrubbing(true);
                  seekTo(timeFromClientX(e.clientX));
                }}
                onMouseMove={(e) => {
                  if (isScrubbing) seekTo(timeFromClientX(e.clientX));
                }}
                onMouseUp={() => setIsScrubbing(false)}
                onMouseLeave={() => setIsScrubbing(false)}
                className="relative h-6 bg-slate-100 border border-slate-200 rounded-t-lg cursor-ew-resize overflow-hidden"
              >
                {Array.from({ length: 11 }, (_, i) => {
                  const sec = (project.duration / 10) * i;
                  const pct = i * 10;
                  return (
                    <div
                      key={i}
                      className="absolute top-0 bottom-0 flex flex-col justify-between pointer-events-none"
                      style={{ left: `${pct}%` }}
                    >
                      <div className="w-px h-2 bg-slate-400" />
                      {i < 10 && (
                        <span className="text-[9px] font-mono tabular-nums text-slate-500 pl-1 pb-0.5">
                          {formatRulerTick(sec, project.duration)}
                        </span>
                      )}
                    </div>
                  );
                })}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-600 pointer-events-none"
                  style={{ left: `${playheadPct}%` }}
                />
              </div>

              {/* Tracks Container */}
              <div className="relative max-h-[248px] overflow-y-auto border-x border-b border-slate-200 rounded-b-lg divide-y divide-slate-200 bg-slate-50/70">
                {/* Global Playhead Needle across all tracks */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-500/80 z-20 pointer-events-none"
                  style={{ left: `${playheadPct}%` }}
                />

                {/* Overlay / Tool B-Roll Tracks (V2, V3, V4...) */}
                {overlayTrackIndices.map((trackIdx) => {
                  const clipsInRow = project.overlayClips.filter((c) => c.trackIndex === trackIdx);
                  const rowLastEnd = clipsInRow.reduce(
                    (m, c) => Math.max(m, c.startTime + c.duration),
                    0
                  );
                  const rowEndPct = Math.min(
                    100,
                    (rowLastEnd / Math.max(0.1, project.duration)) * 100
                  );
                  const rowPinRight = rowEndPct > 90;
                  const trackLabel = `V${trackIdx + 2}`;
                  const isAddMenuOpen = overlayAddMenu?.trackIndex === trackIdx;

                  return (
                    <div key={`ov-${trackIdx}`} className="relative h-10 flex items-center">
                      <span className="absolute left-1.5 z-10 text-[9px] font-mono font-bold text-slate-400 pointer-events-none">
                        {trackLabel}
                      </span>
                      {clipsInRow.length === 0 ? (
                        <div className="w-full h-full flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              setIsPlaying(false);
                              setOverlayAddMenu({
                                trackIndex: trackIdx,
                                startSec: Number(Math.max(0, playheadTime).toFixed(2)),
                                label: trackLabel,
                              });
                            }}
                            className="flex-1 h-full flex items-center justify-center gap-1.5 text-[10px] font-medium text-slate-400 hover:text-indigo-700 hover:bg-indigo-50/50 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'ur'
                                ? `${trackLabel} ٹائم لائن پر کلپ شامل کریں`
                                : `Add clip to ${trackLabel} timeline`}
                            </span>
                          </button>
                          {overlayTrackIndices.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                removeEmptyOverlayTrack(trackIdx);
                                if (overlayAddMenu?.trackIndex === trackIdx) {
                                  setOverlayAddMenu(null);
                                }
                              }}
                              title={lang === 'ur' ? 'خالی ٹائم لائن ہٹائیں' : 'Remove empty track'}
                              className="px-2 h-full text-slate-400 hover:text-red-600 hover:bg-red-50/60 cursor-pointer shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <>
                          {clipsInRow.map((clip) => {
                            const leftPct = (clip.startTime / Math.max(0.1, project.duration)) * 100;
                            const widthPct = Math.max(
                              3,
                              (clip.duration / Math.max(0.1, project.duration)) * 100
                            );
                            const active = selectedClipId === clip.id;
                            const bgCol = getClipAccentColor(clip.toolId);
                            const clipRate = clip.playbackRate ?? 1;
                            return (
                              <div
                                key={clip.id}
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  selectClipAndInspect(clip.id);
                                  timelineDragRef.current = {
                                    kind: 'overlay-move',
                                    id: clip.id,
                                    startClientX: e.clientX,
                                    origStart: clip.startTime,
                                    origDur: clip.duration,
                                  };
                                }}
                                className={`absolute top-1 bottom-1 rounded-md px-2.5 flex items-center justify-between gap-1 text-[10px] font-semibold text-white cursor-grab active:cursor-grabbing overflow-hidden ${
                                  active ? 'ring-2 ring-slate-900 shadow-xs z-10' : 'opacity-90 hover:opacity-100'
                                } ${!clip.visible ? 'opacity-40' : ''}`}
                                style={{
                                  left: `${leftPct}%`,
                                  width: `${widthPct}%`,
                                  backgroundColor: bgCol,
                                }}
                                title={`${clip.name} (${clip.startTime.toFixed(1)}s - ${(clip.startTime + clip.duration).toFixed(1)}s · ${clipRate.toFixed(2).replace(/\.00$/, '')}x)`}
                              >
                                {/* Left Edge Trim Handle */}
                                <div
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    selectClipAndInspect(clip.id);
                                    timelineDragRef.current = {
                                      kind: 'overlay-trim-left',
                                      id: clip.id,
                                      startClientX: e.clientX,
                                      origStart: clip.startTime,
                                      origDur: clip.duration,
                                    };
                                  }}
                                  title={lang === 'ur' ? 'شروع سے ٹرم کریں' : 'Drag to trim start'}
                                  className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize bg-black/20 hover:bg-white/45 z-20"
                                />

                                <div className="flex items-center gap-1 min-w-0 pl-1">
                                  <button
                                    type="button"
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      selectTransitionForOverlay(clip.id, clip.startTime);
                                    }}
                                    title={`${lang === 'ur' ? 'ٹرانزیشن' : 'Transition'}: ${getTransitionMeta(clip.transitionIn).nameEn}`}
                                    className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded text-[8px] font-mono shrink-0 cursor-pointer transition-colors ${
                                      clip.transitionIn !== 'none'
                                        ? 'bg-white/25 hover:bg-white/40 text-white'
                                        : 'bg-black/20 hover:bg-black/35 text-white/75'
                                    }`}
                                  >
                                    <Sparkles className="w-2.5 h-2.5" />
                                    {clip.transitionIn !== 'none' && (
                                      <span>{getTransitionMeta(clip.transitionIn).shortEn}</span>
                                    )}
                                  </button>
                                  <span className="truncate">{clip.name}</span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0 pr-1.5">
                                  {Math.abs(clipRate - 1) > 0.02 && (
                                    <span className="text-[8px] font-mono bg-amber-400 text-slate-950 px-1 rounded font-bold">
                                      {clipRate.toFixed(2).replace(/\.00$/, '')}x
                                    </span>
                                  )}
                                  {clip.transparentBg && (
                                    <span className="text-[8px] font-mono bg-black/25 px-1 rounded">
                                      ALPHA
                                    </span>
                                  )}
                                </div>

                                {/* Right Edge Trim Handle */}
                                <div
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    selectClipAndInspect(clip.id);
                                    timelineDragRef.current = {
                                      kind: 'overlay-trim-right',
                                      id: clip.id,
                                      startClientX: e.clientX,
                                      origStart: clip.startTime,
                                      origDur: clip.duration,
                                    };
                                  }}
                                  title={lang === 'ur' ? 'آخر سے ٹرم کریں' : 'Drag to trim end'}
                                  className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize bg-black/25 hover:bg-white/45 z-20"
                                />
                              </div>
                            );
                          })}

                          {/* '+' Button Right After Last Clip on Overlay Track */}
                          <button
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsPlaying(false);
                              setPlayheadTime(Number(rowLastEnd.toFixed(2)));
                              setOverlayAddMenu((prev) =>
                                prev?.trackIndex === trackIdx
                                  ? null
                                  : {
                                      trackIndex: trackIdx,
                                      startSec: Number(rowLastEnd.toFixed(2)),
                                      label: trackLabel,
                                    }
                              );
                            }}
                            style={rowPinRight ? undefined : { left: `calc(${rowEndPct}% + 6px)` }}
                            title={
                              lang === 'ur'
                                ? `${trackLabel} پر اگلا کلپ شامل کریں`
                                : `Add next clip on ${trackLabel}`
                            }
                            className={`absolute top-1/2 -translate-y-1/2 ${
                              rowPinRight ? 'right-1.5' : ''
                            } z-30 w-6 h-6 rounded-md border flex items-center justify-center shadow-xs transition-all hover:scale-105 cursor-pointer ${
                              isAddMenuOpen
                                ? 'bg-indigo-700 border-white text-white ring-2 ring-indigo-300'
                                : 'bg-indigo-600 hover:bg-indigo-700 border-white text-white'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Main Base Video Track (V1) */}
                {(() => {
                  const v1LastEnd = project.baseVideos.reduce(
                    (m, v) => Math.max(m, v.startTime + v.duration),
                    0
                  );
                  const v1EndPct = Math.min(
                    100,
                    (v1LastEnd / Math.max(0.1, project.duration)) * 100
                  );
                  const v1PinRight = v1EndPct > 90;

                  return (
                    <div className="relative h-10 flex items-center bg-slate-100/70">
                      <span className="absolute left-1.5 z-10 text-[9px] font-mono font-bold text-slate-500 pointer-events-none">
                        V1
                      </span>
                      {project.baseVideos.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => videoInputRef.current?.click()}
                          className="w-full h-full flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-blue-700 hover:bg-blue-50/50 cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>{copy.msVideoTrackEmpty}</span>
                        </button>
                      ) : (
                        <>
                          {[...project.baseVideos]
                            .sort((a, b) => a.startTime - b.startTime)
                            .map((bv, bvIdx) => {
                              const leftPct = (bv.startTime / Math.max(0.1, project.duration)) * 100;
                              const widthPct = Math.max(
                                4,
                                (bv.duration / Math.max(0.1, project.duration)) * 100
                              );
                              const isSelVid = selectedBaseVideoId === bv.id;
                              const trMeta = getTransitionMeta(bv.transitionIn);
                              return (
                                <React.Fragment key={bv.id}>
                                  <div
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      setSelectedBaseVideoId(bv.id);
                                      setSelectedClipId(null);
                                      setSelectedAudioClipId(null);
                                      setLeftTab('media');
                                      timelineDragRef.current = {
                                        kind: 'video-move',
                                        id: bv.id,
                                        startClientX: e.clientX,
                                        origStart: bv.startTime,
                                        origDur: bv.duration,
                                      };
                                    }}
                                    className={`absolute top-1 bottom-1 rounded-md bg-slate-800 text-white px-2.5 flex items-center justify-between gap-2 text-[10px] font-semibold cursor-grab active:cursor-grabbing overflow-hidden ${
                                      isSelVid ? 'ring-2 ring-blue-500 z-10' : ''
                                    }`}
                                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                    title={`${bv.name} (${bv.startTime.toFixed(1)}s - ${(bv.startTime + bv.duration).toFixed(1)}s · ${bv.playbackRate.toFixed(2).replace(/\.00$/, '')}x)`}
                                  >
                                    {/* Left Edge Trim Handle */}
                                    <div
                                      onMouseDown={(e) => {
                                        e.stopPropagation();
                                        setSelectedBaseVideoId(bv.id);
                                        setSelectedClipId(null);
                                        setSelectedAudioClipId(null);
                                        timelineDragRef.current = {
                                          kind: 'video-trim-left',
                                          id: bv.id,
                                          startClientX: e.clientX,
                                          origStart: bv.startTime,
                                          origDur: bv.duration,
                                        };
                                      }}
                                      title={lang === 'ur' ? 'شروع سے ٹرم کریں' : 'Drag to trim start'}
                                      className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize bg-white/10 hover:bg-blue-400/60 z-20"
                                    />

                                    <span className="inline-flex items-center gap-1 truncate pl-2">
                                      <Video className="w-3 h-3 text-sky-400 shrink-0" />
                                      <span className="truncate">{bv.name}</span>
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0 pr-2">
                                      {Math.abs(bv.playbackRate - 1) > 0.02 && (
                                        <span className="text-[8px] font-mono bg-amber-400 text-slate-950 px-1 py-0.5 rounded font-bold">
                                          {bv.playbackRate.toFixed(2).replace(/\.00$/, '')}x
                                        </span>
                                      )}
                                      {bv.transitionIn !== 'none' && (
                                        <span className="text-[8px] font-mono bg-blue-600/90 text-white px-1 py-0.5 rounded">
                                          {trMeta.shortEn}
                                        </span>
                                      )}
                                      <span className="font-mono text-[9px] text-slate-300">
                                        {bv.muted ? 'MUTE' : `${Math.round(bv.volume * 100)}%`}
                                      </span>
                                    </div>

                                    {/* Right Edge Trim Handle */}
                                    <div
                                      onMouseDown={(e) => {
                                        e.stopPropagation();
                                        setSelectedBaseVideoId(bv.id);
                                        setSelectedClipId(null);
                                        setSelectedAudioClipId(null);
                                        timelineDragRef.current = {
                                          kind: 'video-trim-right',
                                          id: bv.id,
                                          startClientX: e.clientX,
                                          origStart: bv.startTime,
                                          origDur: bv.duration,
                                        };
                                      }}
                                      title={lang === 'ur' ? 'آخر سے ٹرم کریں' : 'Drag to trim end'}
                                      className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize bg-white/15 hover:bg-blue-400/60 z-20"
                                    />
                                  </div>

                                  {/* Clickable Transition Seam Button right at the cut between clips */}
                                  {(bvIdx > 0 || bv.transitionIn !== 'none') && (
                                    <button
                                      type="button"
                                      onMouseDown={(e) => e.stopPropagation()}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        selectTransitionForBaseVideo(bv.id, bv.startTime);
                                      }}
                                      style={{ left: `${Math.max(1.5, leftPct)}%` }}
                                      title={`${lang === 'ur' ? 'ٹرانزیشن منتخب کریں' : 'Pick Transition'}: ${trMeta.nameEn}`}
                                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 w-5 h-5 rounded-md border flex items-center justify-center shadow-xs transition-transform hover:scale-110 cursor-pointer ${
                                        bv.transitionIn !== 'none'
                                          ? 'bg-blue-600 border-white text-white'
                                          : 'bg-white border-slate-400 text-slate-700 hover:border-blue-600 hover:text-blue-600'
                                      }`}
                                    >
                                      <Sparkles className="w-3 h-3" />
                                    </button>
                                  )}
                                </React.Fragment>
                              );
                            })}

                          {/* '+' Button Right After Last Video Clip on V1 */}
                          <button
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsPlaying(false);
                              videoInputRef.current?.click();
                            }}
                            style={v1PinRight ? undefined : { left: `calc(${v1EndPct}% + 6px)` }}
                            title={
                              lang === 'ur'
                                ? 'اگلا ویڈیو کلپ امپورٹ کریں'
                                : 'Import next video clip'
                            }
                            className={`absolute top-1/2 -translate-y-1/2 ${
                              v1PinRight ? 'right-1.5' : ''
                            } z-30 w-6 h-6 rounded-md bg-blue-600 hover:bg-blue-700 border border-white text-white flex items-center justify-center shadow-xs transition-transform hover:scale-105 cursor-pointer`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })()}

                {/* Music & Voiceover Audio Tracks (A1, A2...) */}
                {project.audioClips.length === 0 ? (
                  <div className="relative h-11 flex items-center bg-emerald-50/30">
                    <span className="absolute left-1.5 z-10 text-[9px] font-mono font-bold text-emerald-700 pointer-events-none">
                      A1
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        pendingAudioStartRef.current = null;
                        audioInputRef.current?.click();
                      }}
                      className="flex-1 h-full flex items-center justify-center gap-1.5 text-[11px] font-medium text-emerald-700/80 hover:text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                    >
                      <Music className="w-3.5 h-3.5" />
                      <span>{copy.msAudioTrackEmpty}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openLinkedToolModal('audio-ducking')}
                      className="h-full px-3 border-s border-emerald-200/70 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer shrink-0"
                    >
                      <AudioLines className="w-3.5 h-3.5" />
                      <span>{lang === 'ur' ? 'آٹو آڈیو ڈکنگ' : 'Auto Ducking'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-emerald-100">
                    {project.audioClips.map((ac, idx) => {
                      const leftPct = (ac.startTime / Math.max(0.1, project.duration)) * 100;
                      const widthPct = Math.max(
                        4,
                        (ac.duration / Math.max(0.1, project.duration)) * 100
                      );
                      const acEnd = Number((ac.startTime + ac.duration).toFixed(2));
                      const acEndPct = Math.min(
                        100,
                        (acEnd / Math.max(0.1, project.duration)) * 100
                      );
                      const acPinRight = acEndPct > 90;
                      const isSelAud = selectedAudioClipId === ac.id;
                      const acRate = ac.playbackRate ?? 1;
                      const isVoice = ac.role === 'voice';
                      const laneBg = isVoice ? 'bg-blue-50/35' : 'bg-emerald-50/30';
                      const labelColor = isVoice ? 'text-blue-700' : 'text-emerald-700';
                      const clipBg = isVoice
                        ? 'bg-blue-700'
                        : ac.role === 'mixed'
                        ? 'bg-teal-700'
                        : 'bg-emerald-700';
                      const plusBtnBg = isVoice
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-emerald-600 hover:bg-emerald-700';

                      return (
                        <div key={ac.id} className={`relative h-11 flex items-center ${laneBg}`}>
                          <span
                            className={`absolute left-1.5 z-10 text-[9px] font-mono font-bold ${labelColor} pointer-events-none`}
                          >
                            A{idx + 1}
                          </span>
                          <div
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setSelectedAudioClipId(ac.id);
                              setSelectedBaseVideoId(null);
                              setSelectedClipId(null);
                              setLeftTab('media');
                              timelineDragRef.current = {
                                kind: 'audio-move',
                                id: ac.id,
                                startClientX: e.clientX,
                                origStart: ac.startTime,
                                origDur: ac.duration,
                              };
                            }}
                            className={`absolute top-1 bottom-1 rounded-md ${clipBg} text-white px-2.5 flex items-center justify-between gap-2 text-[10px] font-semibold cursor-grab active:cursor-grabbing overflow-hidden ${
                              isSelAud ? 'ring-2 ring-slate-900 shadow-xs z-10' : ''
                            }`}
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            title={`${ac.name} (${ac.startTime.toFixed(1)}s - ${acEnd.toFixed(1)}s · ${acRate.toFixed(2).replace(/\.00$/, '')}x)`}
                          >
                            {/* Left Edge Trim Handle */}
                            <div
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                setSelectedAudioClipId(ac.id);
                                setSelectedBaseVideoId(null);
                                setSelectedClipId(null);
                                timelineDragRef.current = {
                                  kind: 'audio-trim-left',
                                  id: ac.id,
                                  startClientX: e.clientX,
                                  origStart: ac.startTime,
                                  origDur: ac.duration,
                                };
                              }}
                              title={lang === 'ur' ? 'شروع سے ٹرم کریں' : 'Drag to trim start'}
                              className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize bg-black/20 hover:bg-white/45 z-20"
                            />

                            {/* Decoded Waveform Bars */}
                            <div className="absolute inset-0 flex items-end gap-[2px] px-1 opacity-30 pointer-events-none">
                              {ac.waveform.map((pk, barIdx) => (
                                <div
                                  key={barIdx}
                                  className="flex-1 bg-white rounded-t-xs"
                                  style={{ height: `${Math.round(pk * 100)}%` }}
                                />
                              ))}
                            </div>
                            <span className="relative z-10 inline-flex items-center gap-1 truncate pl-2">
                              {isVoice ? (
                                <AudioLines className="w-3 h-3 text-blue-200 shrink-0" />
                              ) : (
                                <Music className="w-3 h-3 text-emerald-200 shrink-0" />
                              )}
                              <span className="truncate">{ac.name}</span>
                            </span>
                            <div className="relative z-10 flex items-center gap-1 shrink-0 pr-2">
                              {Math.abs(acRate - 1) > 0.02 && (
                                <span className="text-[8px] font-mono bg-amber-400 text-slate-950 px-1 rounded font-bold">
                                  {acRate.toFixed(2).replace(/\.00$/, '')}x
                                </span>
                              )}
                              <span className="font-mono text-[9px] text-white/85">
                                {ac.muted ? 'MUTE' : `${Math.round(ac.volume * 100)}%`}
                              </span>
                            </div>

                            {/* Right Edge Trim Handle */}
                            <div
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                setSelectedAudioClipId(ac.id);
                                setSelectedBaseVideoId(null);
                                setSelectedClipId(null);
                                timelineDragRef.current = {
                                  kind: 'audio-trim-right',
                                  id: ac.id,
                                  startClientX: e.clientX,
                                  origStart: ac.startTime,
                                  origDur: ac.duration,
                                };
                              }}
                              title={lang === 'ur' ? 'آخر سے ٹرم کریں' : 'Drag to trim end'}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize bg-black/25 hover:bg-white/45 z-20"
                            />
                          </div>

                          {/* '+' Button Right After Audio Clip */}
                          <button
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsPlaying(false);
                              setPlayheadTime(acEnd);
                              pendingAudioStartRef.current = acEnd;
                              audioInputRef.current?.click();
                            }}
                            style={acPinRight ? undefined : { left: `calc(${acEndPct}% + 6px)` }}
                            title={
                              lang === 'ur'
                                ? 'اس کے بعد اگلی آڈیو امپورٹ کریں'
                                : 'Import next audio clip after this'
                            }
                            className={`absolute top-1/2 -translate-y-1/2 ${
                              acPinRight ? 'right-1.5' : ''
                            } z-30 w-6 h-6 rounded-md ${plusBtnBg} border border-white text-white flex items-center justify-center shadow-xs transition-transform hover:scale-105 cursor-pointer`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Export Success Modal */}
      {recordedVideo && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">{copy.msExportReadyTitle}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {copy.brollVideoReadyDesc(
                      recordedVideo.durationSec,
                      formatBytes(recordedVideo.blob.size)
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRecordedVideo(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => downloadBlob(recordedVideo.blob, recordedVideo.filename)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{copy.brollDownloadVideo}</span>
              </button>
              <button
                type="button"
                onClick={() => setRecordedVideo(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                {copy.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Notice */}
      {recordError && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl bg-red-600 text-white px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3">
          <span>{recordError}</span>
          <button
            type="button"
            onClick={() => setRecordError(null)}
            className="text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ==================== FULL-SCREEN LINKED TOOL CREATOR MODAL ==================== */}
      {linkedToolModal && activeModalMeta && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex flex-col p-3 sm:p-5 overflow-y-auto">
          <div className="max-w-[1440px] w-full mx-auto flex flex-col gap-3">
            {/* Linked Modal Top Banner */}
            <div className="px-4 py-3 rounded-xl bg-slate-900 text-white border border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-bold">
                  {lang === 'ur' ? activeModalMeta.nameUr : activeModalMeta.nameEn}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="text-slate-300">
                  {copy.msModalHint(formatTimecode(playheadTime))}
                </span>
              </div>

              <button
                type="button"
                onClick={closeLinkedToolModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{copy.msBackToTimeline}</span>
              </button>
            </div>

            {/* Host the Exact Full Linked Tool */}
            <div className="bg-transparent">
              {linkedToolModal === 'minimal-templates' && (
                <MinimalTemplatesStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'bw-converter' && (
                <BwConverterStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'doc-highlight' && (
                <DocHighlightStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'review-comments' && (
                <ReviewCommentsStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'audio-ducking' && (
                <AudioDuckingStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendAudioToMaster={handleReceiveAudioFromModalTool}
                />
              )}
              {linkedToolModal === 'text-mask' && (
                <TextMaskStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'building-studio' && (
                <BuildingStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'keyframe-fx' && (
                <KeyframeFxStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'object-reveal' && (
                <ObjectRevealStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'motion-icons' && (
                <MotionIconsStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'animated-calendar' && (
                <CalendarStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'animated-charts' && (
                <ChartsStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'map-network' && (
                <MapNetworkStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'text-3d' && (
                <Text3DStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'flow-diagram' && (
                <FlowStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'screen-frames' && (
                <FramesStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'slice-rise' && (
                <SliceRiseStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'broll-animator' && (
                <BRollStudio
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
              {linkedToolModal === 'bg-remover' && (
                <StudioWorkspace
                  lang={lang}
                  onChangeLang={onChangeLang}
                  copy={copy}
                  onSendToMaster={handleReceiveFromModalTool}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
