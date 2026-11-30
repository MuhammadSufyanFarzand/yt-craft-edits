import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import {
  createInitialMasterProject,
  LinkedToolId,
  MasterAudioClip,
  MasterBaseVideo,
  MasterClipDraft,
  MasterOverlayClip,
  MasterProjectState,
} from '../types/masterStudio';
import { MasterAudioTransferTrack } from '../types/audioDucking';
import { loadImageElement } from './bgRemover';
import { decodeAudioWaveform, loadAudioElement, loadVideoElement } from './masterEngine';

export const MASTER_MAX_DURATION_SEC = 3600; // 1 hour max timeline duration

function createUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

interface MasterProjectContextValue {
  project: MasterProjectState;
  setProject: React.Dispatch<React.SetStateAction<MasterProjectState>>;
  playheadTime: number;
  setPlayheadTime: React.Dispatch<React.SetStateAction<number>>;
  selectedClipId: string | null;
  setSelectedClipId: React.Dispatch<React.SetStateAction<string | null>>;
  linkedToolModal: LinkedToolId | null;
  openLinkedToolModal: (toolId: LinkedToolId) => void;
  closeLinkedToolModal: () => void;
  lastAddedBanner: string | null;
  clearLastAddedBanner: () => void;
  addOverlayDraft: (draft: MasterClipDraft) => MasterOverlayClip;
  updateOverlayClip: (clipId: string, patch: Partial<MasterOverlayClip>) => void;
  deleteOverlayClip: (clipId: string) => void;
  duplicateOverlayClip: (clipId: string) => void;
  moveOverlayLayer: (clipId: string, dir: 'up' | 'down') => void;
  addBaseVideoFile: (file: File) => Promise<void>;
  updateBaseVideo: (id: string, patch: Partial<MasterBaseVideo>) => void;
  removeBaseVideo: (id: string) => void;
  addAudioTrackFile: (file: File) => Promise<void>;
  addAudioTransferTracks: (tracks: MasterAudioTransferTrack[]) => Promise<void>;
  updateAudioClip: (id: string, patch: Partial<MasterAudioClip>) => void;
  removeAudioClip: (id: string) => void;
  addDirectImageOverlayFile: (file: File) => Promise<void>;
  addDirectVideoOverlayFile: (file: File) => Promise<void>;
  addQuickTextOverlay: (text?: string) => void;
}

const MasterProjectContext = createContext<MasterProjectContextValue | null>(null);

export function MasterProjectProvider({ children }: { children: React.ReactNode }) {
  const [project, setProject] = useState<MasterProjectState>(() => createInitialMasterProject());
  const [playheadTime, setPlayheadTime] = useState<number>(0);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [linkedToolModal, setLinkedToolModal] = useState<LinkedToolId | null>(null);
  const [lastAddedBanner, setLastAddedBanner] = useState<string | null>(null);

  const playheadRef = useRef<number>(0);
  playheadRef.current = playheadTime;

  const bannerTimerRef = useRef<number | null>(null);

  const showBanner = useCallback((msg: string) => {
    setLastAddedBanner(msg);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setLastAddedBanner(null);
    }, 3400);
  }, []);

  const clearLastAddedBanner = useCallback(() => {
    setLastAddedBanner(null);
  }, []);

  const openLinkedToolModal = useCallback((toolId: LinkedToolId) => {
    setLinkedToolModal(toolId);
  }, []);

  const closeLinkedToolModal = useCallback(() => {
    setLinkedToolModal(null);
  }, []);

  const addOverlayDraft = useCallback(
    (draft: MasterClipDraft): MasterOverlayClip => {
      const startAt = Number(Math.max(0, playheadRef.current).toFixed(2));
      const clipDur = Math.max(0.8, Number(draft.duration.toFixed(2)));
      let createdClip!: MasterOverlayClip;

      setProject((prev) => {
        // Place clip on the lowest track lane that doesn't collide at [startAt, startAt + clipDur]
        let trackIdx = 0;
        while (
          prev.overlayClips.some(
            (c) =>
              c.trackIndex === trackIdx &&
              startAt < c.startTime + c.duration - 0.05 &&
              startAt + clipDur > c.startTime + 0.05
          )
        ) {
          trackIdx += 1;
        }

        createdClip = {
          id: createUid('clip'),
          name: draft.name,
          toolId: draft.toolId,
          trackIndex: trackIdx,
          startTime: startAt,
          duration: clipDur,
          x: draft.defaultX ?? 0.5,
          y: draft.defaultY ?? 0.5,
          scale: draft.defaultScale ?? 0.85,
          rotation: 0,
          opacity: 1,
          transparentBg: draft.defaultTransparentBg ?? true,
          fadeIn: 0.25,
          fadeOut: 0.25,
          roundedCorners: draft.defaultTransparentBg === false ? 18 : 0,
          visible: true,
          payload: draft.payload,
        };

        const neededDuration = Math.max(prev.duration, Math.ceil(startAt + clipDur + 1));

        return {
          ...prev,
          duration: Math.min(MASTER_MAX_DURATION_SEC, neededDuration),
          overlayClips: [...prev.overlayClips, createdClip],
        };
      });

      setSelectedClipId(createdClip.id);
      setLinkedToolModal(null);
      showBanner(draft.name);
      return createdClip;
    },
    [showBanner]
  );

  const updateOverlayClip = useCallback((clipId: string, patch: Partial<MasterOverlayClip>) => {
    setProject((prev) => ({
      ...prev,
      overlayClips: prev.overlayClips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteOverlayClip = useCallback((clipId: string) => {
    setProject((prev) => ({
      ...prev,
      overlayClips: prev.overlayClips.filter((c) => c.id !== clipId),
    }));
    setSelectedClipId((prev) => (prev === clipId ? null : prev));
  }, []);

  const duplicateOverlayClip = useCallback((clipId: string) => {
    setProject((prev) => {
      const target = prev.overlayClips.find((c) => c.id === clipId);
      if (!target) return prev;
      const copyClip: MasterOverlayClip = {
        ...target,
        id: createUid('clip'),
        name: `${target.name} (2)`,
        trackIndex: target.trackIndex + 1,
        startTime: Number((target.startTime + 0.5).toFixed(2)),
        x: Math.min(0.85, target.x + 0.04),
        y: Math.min(0.85, target.y + 0.04),
      };
      setSelectedClipId(copyClip.id);
      return {
        ...prev,
        duration: Math.min(
          MASTER_MAX_DURATION_SEC,
          Math.max(prev.duration, Math.ceil(copyClip.startTime + copyClip.duration))
        ),
        overlayClips: [...prev.overlayClips, copyClip],
      };
    });
  }, []);

  const moveOverlayLayer = useCallback((clipId: string, dir: 'up' | 'down') => {
    setProject((prev) => ({
      ...prev,
      overlayClips: prev.overlayClips.map((c) => {
        if (c.id !== clipId) return c;
        const nextTrack = dir === 'up' ? c.trackIndex + 1 : Math.max(0, c.trackIndex - 1);
        return { ...c, trackIndex: nextTrack };
      }),
    }));
  }, []);

  const addBaseVideoFile = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    const videoEl = await loadVideoElement(url);
    const natDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0.2 ? videoEl.duration : 15;

    setProject((prev) => {
      const lastEnd = prev.baseVideos.reduce(
        (acc, v) => Math.max(acc, v.startTime + v.duration),
        0
      );
      const item: MasterBaseVideo = {
        id: createUid('vid'),
        name: file.name,
        url,
        videoEl,
        naturalDuration: natDur,
        startTime: Number(lastEnd.toFixed(2)),
        duration: Number(natDur.toFixed(2)),
        trimStart: 0,
        volume: 1,
        muted: false,
        fit: 'cover',
        opacity: 1,
        playbackRate: 1,
      };
      const newTotal = Math.max(prev.duration, Math.ceil(item.startTime + item.duration));
      return {
        ...prev,
        duration: Math.min(MASTER_MAX_DURATION_SEC, newTotal),
        baseVideos: [...prev.baseVideos, item],
      };
    });
  }, []);

  const updateBaseVideo = useCallback((id: string, patch: Partial<MasterBaseVideo>) => {
    setProject((prev) => ({
      ...prev,
      baseVideos: prev.baseVideos.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  }, []);

  const removeBaseVideo = useCallback((id: string) => {
    setProject((prev) => {
      const target = prev.baseVideos.find((v) => v.id === id);
      if (target) {
        target.videoEl.pause();
        URL.revokeObjectURL(target.url);
      }
      return {
        ...prev,
        baseVideos: prev.baseVideos.filter((v) => v.id !== id),
      };
    });
  }, []);

  const addAudioTrackFile = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    const [audioEl, waveform] = await Promise.all([
      loadAudioElement(url),
      decodeAudioWaveform(file, 64),
    ]);
    const natDur = Number.isFinite(audioEl.duration) && audioEl.duration > 0.2 ? audioEl.duration : 20;

    setProject((prev) => {
      const item: MasterAudioClip = {
        id: createUid('aud'),
        name: file.name,
        url,
        audioEl,
        naturalDuration: natDur,
        startTime: Number(Math.max(0, playheadRef.current).toFixed(2)),
        duration: Number(Math.min(natDur, Math.max(prev.duration, natDur)).toFixed(2)),
        trimStart: 0,
        volume: 0.85,
        muted: false,
        loop: false,
        waveform,
      };
      const newTotal = Math.max(
        prev.duration,
        Math.ceil(item.startTime + Math.min(item.duration, MASTER_MAX_DURATION_SEC))
      );
      return {
        ...prev,
        duration: Math.min(MASTER_MAX_DURATION_SEC, newTotal),
        audioClips: [...prev.audioClips, item],
      };
    });
  }, []);

  const addAudioTransferTracks = useCallback(
    async (tracks: MasterAudioTransferTrack[]) => {
      if (!tracks.length) return;
      const startAt = Number(Math.max(0, playheadRef.current).toFixed(2));
      const prepared: MasterAudioClip[] = [];

      for (const tr of tracks) {
        const url = URL.createObjectURL(tr.blob);
        const audioEl = await loadAudioElement(url);
        const natDur =
          Number.isFinite(audioEl.duration) && audioEl.duration > 0.2
            ? audioEl.duration
            : Math.max(1, tr.durationSec);
        prepared.push({
          id: createUid('aud'),
          name: tr.name,
          url,
          audioEl,
          naturalDuration: natDur,
          startTime: startAt,
          duration: Number(Math.min(natDur, MASTER_MAX_DURATION_SEC).toFixed(2)),
          trimStart: 0,
          volume: tr.volume,
          muted: false,
          loop: false,
          waveform: tr.waveform.length > 0 ? tr.waveform : new Array(64).fill(0.35),
          role: tr.role,
        });
      }

      setProject((prev) => {
        const maxEnd = prepared.reduce((acc, a) => Math.max(acc, a.startTime + a.duration), 0);
        const newTotal = Math.max(prev.duration, Math.ceil(maxEnd));
        return {
          ...prev,
          duration: Math.min(MASTER_MAX_DURATION_SEC, newTotal),
          audioClips: [...prev.audioClips, ...prepared],
        };
      });

      setLinkedToolModal(null);
      showBanner(
        prepared.length > 1
          ? `${prepared[0].name} + ${prepared[1].name}`
          : prepared[0].name
      );
    },
    [showBanner]
  );

  const updateAudioClip = useCallback((id: string, patch: Partial<MasterAudioClip>) => {
    setProject((prev) => ({
      ...prev,
      audioClips: prev.audioClips.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const removeAudioClip = useCallback((id: string) => {
    setProject((prev) => {
      const target = prev.audioClips.find((a) => a.id === id);
      if (target) {
        target.audioEl.pause();
        URL.revokeObjectURL(target.url);
      }
      return {
        ...prev,
        audioClips: prev.audioClips.filter((a) => a.id !== id),
      };
    });
  }, []);

  const addDirectImageOverlayFile = useCallback(
    async (file: File) => {
      const url = URL.createObjectURL(file);
      const img = await loadImageElement(url);
      addOverlayDraft({
        name: file.name.replace(/\.[^.]+$/, ''),
        toolId: 'media-image',
        duration: 5,
        defaultTransparentBg: true,
        defaultScale: 0.65,
        payload: { kind: 'image', img, url },
      });
    },
    [addOverlayDraft]
  );

  const addDirectVideoOverlayFile = useCallback(
    async (file: File) => {
      const url = URL.createObjectURL(file);
      const videoEl = await loadVideoElement(url);
      const natDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0.2 ? videoEl.duration : 6;
      addOverlayDraft({
        name: file.name.replace(/\.[^.]+$/, ''),
        toolId: 'media-video',
        duration: Math.min(natDur, MASTER_MAX_DURATION_SEC),
        defaultTransparentBg: false,
        defaultScale: 0.5,
        payload: {
          kind: 'video',
          videoEl,
          url,
          trimStart: 0,
          naturalDuration: natDur,
          muted: true,
          volume: 0.7,
        },
      });
    },
    [addOverlayDraft]
  );

  const addQuickTextOverlay = useCallback(
    (text = 'BREAKING UPDATE') => {
      addOverlayDraft({
        name: text.slice(0, 24),
        toolId: 'quick-text',
        duration: 4,
        defaultTransparentBg: true,
        defaultScale: 0.9,
        defaultY: 0.82,
        payload: {
          kind: 'quick-text',
          text,
          color: '#FFFFFF',
          bgColor: 'rgba(15, 23, 42, 0.84)',
          showBg: true,
          fontSize: 64,
          bold: true,
        },
      });
    },
    [addOverlayDraft]
  );

  return (
    <MasterProjectContext.Provider
      value={{
        project,
        setProject,
        playheadTime,
        setPlayheadTime,
        selectedClipId,
        setSelectedClipId,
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
        addBaseVideoFile,
        updateBaseVideo,
        removeBaseVideo,
        addAudioTrackFile,
        addAudioTransferTracks,
        updateAudioClip,
        removeAudioClip,
        addDirectImageOverlayFile,
        addDirectVideoOverlayFile,
        addQuickTextOverlay,
      }}
    >
      {children}
    </MasterProjectContext.Provider>
  );
}

export function useMasterProject(): MasterProjectContextValue {
  const ctx = useContext(MasterProjectContext);
  if (!ctx) {
    throw new Error('useMasterProject must be used inside MasterProjectProvider');
  }
  return ctx;
}
