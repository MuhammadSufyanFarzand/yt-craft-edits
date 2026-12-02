import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import {
  createInitialMasterProject,
  LinkedToolId,
  MasterAudioClip,
  MasterBaseVideo,
  MasterClipDraft,
  MasterOverlayClip,
  MasterProjectState,
  MasterTransitionType,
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
  selectedBaseVideoId: string | null;
  setSelectedBaseVideoId: React.Dispatch<React.SetStateAction<string | null>>;
  selectedAudioClipId: string | null;
  setSelectedAudioClipId: React.Dispatch<React.SetStateAction<string | null>>;
  addOverlayTrack: () => number;
  removeEmptyOverlayTrack: (trackIndex: number) => void;
  setDefaultTransition: (transition: MasterTransitionType) => void;
  setDefaultTransitionDuration: (sec: number) => void;
  applyTransitionToAllClips: (transition: MasterTransitionType, durationSec?: number) => void;
  linkedToolModal: LinkedToolId | null;
  openLinkedToolModal: (toolId: LinkedToolId) => void;
  closeLinkedToolModal: () => void;
  lastAddedBanner: string | null;
  clearLastAddedBanner: () => void;
  addOverlayDraft: (
    draft: MasterClipDraft,
    startAtOverride?: number,
    preferredTrackIndex?: number
  ) => MasterOverlayClip;
  updateOverlayClip: (clipId: string, patch: Partial<MasterOverlayClip>) => void;
  deleteOverlayClip: (clipId: string) => void;
  duplicateOverlayClip: (clipId: string) => void;
  moveOverlayLayer: (clipId: string, dir: 'up' | 'down') => void;
  splitOverlayClipAt: (clipId: string, atSec: number) => Promise<boolean>;
  trimOverlayClipEdge: (clipId: string, edge: 'start' | 'end', targetSec: number) => void;
  setOverlayClipSpeed: (clipId: string, nextRate: number) => void;
  addBaseVideoFile: (file: File) => Promise<void>;
  updateBaseVideo: (id: string, patch: Partial<MasterBaseVideo>) => void;
  removeBaseVideo: (id: string) => void;
  splitBaseVideoAt: (id: string, atSec: number) => Promise<boolean>;
  trimBaseVideoEdge: (id: string, edge: 'start' | 'end', targetSec: number) => void;
  setBaseVideoSpeed: (id: string, nextRate: number) => void;
  addAudioTrackFile: (file: File, startAtOverride?: number) => Promise<number>;
  addAudioTransferTracks: (tracks: MasterAudioTransferTrack[]) => Promise<void>;
  updateAudioClip: (id: string, patch: Partial<MasterAudioClip>) => void;
  removeAudioClip: (id: string) => void;
  splitAudioClipAt: (id: string, atSec: number) => Promise<boolean>;
  trimAudioClipEdge: (id: string, edge: 'start' | 'end', targetSec: number) => void;
  setAudioClipSpeed: (id: string, nextRate: number) => void;
  addDirectImageOverlayFile: (
    file: File,
    startAtOverride?: number,
    preferredTrackIndex?: number
  ) => Promise<number>;
  addDirectVideoOverlayFile: (
    file: File,
    startAtOverride?: number,
    preferredTrackIndex?: number
  ) => Promise<number>;
  addQuickTextOverlay: (
    text?: string,
    startAtOverride?: number,
    preferredTrackIndex?: number
  ) => void;
}

const MasterProjectContext = createContext<MasterProjectContextValue | null>(null);

export function MasterProjectProvider({ children }: { children: React.ReactNode }) {
  const [project, setProject] = useState<MasterProjectState>(() => createInitialMasterProject());
  const [playheadTime, setPlayheadTime] = useState<number>(0);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedBaseVideoId, setSelectedBaseVideoId] = useState<string | null>(null);
  const [selectedAudioClipId, setSelectedAudioClipId] = useState<string | null>(null);
  const [linkedToolModal, setLinkedToolModal] = useState<LinkedToolId | null>(null);
  const [lastAddedBanner, setLastAddedBanner] = useState<string | null>(null);

  const projectRef = useRef<MasterProjectState>(project);
  projectRef.current = project;

  const playheadRef = useRef<number>(0);
  playheadRef.current = playheadTime;

  const bannerTimerRef = useRef<number | null>(null);

  const addOverlayTrack = useCallback((): number => {
    let createdIdx = 1;
    setProject((prev) => {
      const maxUsed = prev.overlayClips.reduce((m, c) => Math.max(m, c.trackIndex), 0);
      const currentCount = Math.max(prev.overlayTrackCount ?? 1, maxUsed + 1);
      const nextCount = Math.min(12, currentCount + 1);
      createdIdx = nextCount - 1;
      return { ...prev, overlayTrackCount: nextCount };
    });
    return createdIdx;
  }, []);

  const removeEmptyOverlayTrack = useCallback((trackIndex: number) => {
    setProject((prev) => {
      const maxUsed = prev.overlayClips.reduce((m, c) => Math.max(m, c.trackIndex), 0);
      const currentCount = Math.max(prev.overlayTrackCount ?? 1, maxUsed + 1);
      if (currentCount <= 1) return prev;
      const hasClips = prev.overlayClips.some((c) => c.trackIndex === trackIndex);
      if (hasClips) return prev;
      return {
        ...prev,
        overlayTrackCount: Math.max(1, currentCount - 1),
        overlayClips: prev.overlayClips.map((c) =>
          c.trackIndex > trackIndex ? { ...c, trackIndex: c.trackIndex - 1 } : c
        ),
      };
    });
  }, []);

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

  const setDefaultTransition = useCallback((transition: MasterTransitionType) => {
    setProject((prev) => ({ ...prev, defaultTransition: transition }));
  }, []);

  const setDefaultTransitionDuration = useCallback((sec: number) => {
    const clamped = Number(Math.max(0.2, Math.min(2.0, sec)).toFixed(2));
    setProject((prev) => ({ ...prev, defaultTransitionDuration: clamped }));
  }, []);

  const applyTransitionToAllClips = useCallback(
    (transition: MasterTransitionType, durationSec?: number) => {
      setProject((prev) => {
        const dur = Number(
          Math.max(0.2, Math.min(2.0, durationSec ?? prev.defaultTransitionDuration)).toFixed(2)
        );
        return {
          ...prev,
          defaultTransition: transition,
          defaultTransitionDuration: dur,
          baseVideos: prev.baseVideos.map((v, idx) => ({
            ...v,
            // Apply to all sequential clips (and first clip if user explicitly applies)
            transitionIn: idx === 0 && prev.baseVideos.length > 1 ? v.transitionIn : transition,
            transitionDuration: dur,
          })),
          overlayClips: prev.overlayClips.map((c) => ({
            ...c,
            transitionIn: transition,
            transitionDuration: dur,
          })),
        };
      });
    },
    []
  );

  const addOverlayDraft = useCallback(
    (
      draft: MasterClipDraft,
      startAtOverride?: number,
      preferredTrackIndex?: number
    ): MasterOverlayClip => {
      const startAt = Number(
        Math.max(0, startAtOverride !== undefined ? startAtOverride : playheadRef.current).toFixed(2)
      );
      const clipDur = Math.max(0.8, Number(draft.duration.toFixed(2)));
      let createdClip!: MasterOverlayClip;

      setProject((prev) => {
        // Place clip on preferred track lane (if free), otherwise lowest non-colliding lane
        const collides = (lane: number) =>
          prev.overlayClips.some(
            (c) =>
              c.trackIndex === lane &&
              startAt < c.startTime + c.duration - 0.05 &&
              startAt + clipDur > c.startTime + 0.05
          );

        let trackIdx =
          preferredTrackIndex !== undefined && preferredTrackIndex >= 0 && !collides(preferredTrackIndex)
            ? preferredTrackIndex
            : 0;
        while (collides(trackIdx)) {
          trackIdx += 1;
        }

        createdClip = {
          id: createUid('clip'),
          name: draft.name,
          toolId: draft.toolId,
          trackIndex: trackIdx,
          startTime: startAt,
          duration: clipDur,
          trimStart: 0,
          playbackRate: 1,
          x: draft.defaultX ?? 0.5,
          y: draft.defaultY ?? 0.5,
          scale: draft.defaultScale ?? 0.85,
          rotation: 0,
          opacity: 1,
          transparentBg: draft.defaultTransparentBg ?? true,
          fadeIn: 0.25,
          fadeOut: 0.25,
          transitionIn: prev.defaultTransition,
          transitionOut: prev.defaultTransition === 'none' ? 'none' : 'crossfade',
          transitionDuration: prev.defaultTransitionDuration,
          roundedCorners: draft.defaultTransparentBg === false ? 18 : 0,
          visible: true,
          payload: draft.payload,
        };

        const neededDuration = Math.max(prev.duration, Math.ceil(startAt + clipDur + 1));

        return {
          ...prev,
          duration: Math.min(MASTER_MAX_DURATION_SEC, neededDuration),
          overlayTrackCount: Math.max(prev.overlayTrackCount ?? 1, trackIdx + 1),
          overlayClips: [...prev.overlayClips, createdClip],
        };
      });

      setSelectedClipId(createdClip.id);
      setSelectedBaseVideoId(null);
      setSelectedAudioClipId(null);
      setLinkedToolModal(null);
      showBanner(draft.name);
      return createdClip;
    },
    [showBanner]
  );

  const updateOverlayClip = useCallback((clipId: string, patch: Partial<MasterOverlayClip>) => {
    setProject((prev) => {
      const nextTrackCount =
        patch.trackIndex !== undefined
          ? Math.max(prev.overlayTrackCount ?? 1, patch.trackIndex + 1)
          : prev.overlayTrackCount;
      return {
        ...prev,
        overlayTrackCount: nextTrackCount,
        overlayClips: prev.overlayClips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
      };
    });
  }, []);

  const deleteOverlayClip = useCallback((clipId: string) => {
    setProject((prev) => {
      const target = prev.overlayClips.find((c) => c.id === clipId);
      const remaining = prev.overlayClips.filter((c) => c.id !== clipId);
      if (target && target.payload.kind === 'video') {
        const targetUrl = target.payload.url;
        target.payload.videoEl.pause();
        const urlStillUsed = remaining.some(
          (c) => c.payload.kind === 'video' && c.payload.url === targetUrl
        );
        if (!urlStillUsed) URL.revokeObjectURL(targetUrl);
      }
      return {
        ...prev,
        overlayClips: remaining,
      };
    });
    setSelectedClipId((prev) => (prev === clipId ? null : prev));
  }, []);

  const duplicateOverlayClip = useCallback((clipId: string) => {
    setProject((prev) => {
      const target = prev.overlayClips.find((c) => c.id === clipId);
      if (!target) return prev;
      const nextTrack = target.trackIndex + 1;
      const copyClip: MasterOverlayClip = {
        ...target,
        id: createUid('clip'),
        name: `${target.name} (2)`,
        trackIndex: nextTrack,
        startTime: Number((target.startTime + 0.5).toFixed(2)),
        x: Math.min(0.85, target.x + 0.04),
        y: Math.min(0.85, target.y + 0.04),
      };
      setSelectedClipId(copyClip.id);
      setSelectedBaseVideoId(null);
      setSelectedAudioClipId(null);
      return {
        ...prev,
        overlayTrackCount: Math.max(prev.overlayTrackCount ?? 1, nextTrack + 1),
        duration: Math.min(
          MASTER_MAX_DURATION_SEC,
          Math.max(prev.duration, Math.ceil(copyClip.startTime + copyClip.duration))
        ),
        overlayClips: [...prev.overlayClips, copyClip],
      };
    });
  }, []);

  const moveOverlayLayer = useCallback((clipId: string, dir: 'up' | 'down') => {
    setProject((prev) => {
      let maxTrack = prev.overlayTrackCount ?? 1;
      const nextClips = prev.overlayClips.map((c) => {
        if (c.id !== clipId) return c;
        const nextTrack = dir === 'up' ? Math.min(11, c.trackIndex + 1) : Math.max(0, c.trackIndex - 1);
        maxTrack = Math.max(maxTrack, nextTrack + 1);
        return { ...c, trackIndex: nextTrack };
      });
      return {
        ...prev,
        overlayTrackCount: maxTrack,
        overlayClips: nextClips,
      };
    });
  }, []);

  const splitOverlayClipAt = useCallback(async (clipId: string, atSec: number): Promise<boolean> => {
    const target = projectRef.current.overlayClips.find((c) => c.id === clipId);
    if (!target) return false;
    const minSeg = 0.2;
    if (atSec <= target.startTime + minSeg || atSec >= target.startTime + target.duration - minSeg) {
      return false;
    }

    const leftDur = Number((atSec - target.startTime).toFixed(2));
    const rightDur = Number((target.duration - leftDur).toFixed(2));
    const speed = target.playbackRate ?? 1;
    const prevTrim = target.trimStart ?? 0;
    const nextTrim = Number((prevTrim + leftDur * speed).toFixed(3));

    let rightPayload = target.payload;
    if (target.payload.kind === 'video') {
      const clonedVideoEl = await loadVideoElement(target.payload.url);
      rightPayload = {
        ...target.payload,
        videoEl: clonedVideoEl,
        trimStart: Number((target.payload.trimStart + leftDur * speed).toFixed(3)),
      };
    }

    const rightClip: MasterOverlayClip = {
      ...target,
      id: createUid('clip'),
      name: `${target.name.replace(/ \(\d+\)$/, '')} (2)`,
      startTime: Number(atSec.toFixed(2)),
      duration: rightDur,
      trimStart: target.payload.kind === 'video' ? 0 : nextTrim,
      transitionIn: 'none',
      payload: rightPayload,
    };

    setProject((prev) => ({
      ...prev,
      overlayClips: prev.overlayClips.flatMap((c) =>
        c.id === clipId
          ? [{ ...c, duration: leftDur, transitionOut: 'none' as MasterTransitionType }, rightClip]
          : [c]
      ),
    }));
    setSelectedClipId(rightClip.id);
    setSelectedBaseVideoId(null);
    setSelectedAudioClipId(null);
    return true;
  }, []);

  const trimOverlayClipEdge = useCallback(
    (clipId: string, edge: 'start' | 'end', targetSec: number) => {
      setProject((prev) => ({
        ...prev,
        overlayClips: prev.overlayClips.map((c) => {
          if (c.id !== clipId) return c;
          const speed = c.playbackRate ?? 1;
          const clipEnd = c.startTime + c.duration;
          if (edge === 'start') {
            const clampedStart = Number(
              Math.max(0, Math.min(clipEnd - 0.3, targetSec)).toFixed(2)
            );
            const delta = clampedStart - c.startTime;
            const nextDur = Number(Math.max(0.3, clipEnd - clampedStart).toFixed(2));
            if (c.payload.kind === 'video') {
              const nextVidTrim = Number(
                Math.max(
                  0,
                  Math.min(c.payload.naturalDuration - 0.1, c.payload.trimStart + delta * speed)
                ).toFixed(3)
              );
              return {
                ...c,
                startTime: clampedStart,
                duration: nextDur,
                payload: { ...c.payload, trimStart: nextVidTrim },
              };
            }
            const nextTrim = Number(Math.max(0, (c.trimStart ?? 0) + delta * speed).toFixed(3));
            return { ...c, startTime: clampedStart, duration: nextDur, trimStart: nextTrim };
          }
          const nextDur = Number(Math.max(0.3, targetSec - c.startTime).toFixed(2));
          return { ...c, duration: nextDur };
        }),
      }));
    },
    []
  );

  const setOverlayClipSpeed = useCallback((clipId: string, nextRate: number) => {
    const rate = Number(Math.max(0.25, Math.min(4, nextRate)).toFixed(2));
    setProject((prev) => {
      let maxEnd = prev.duration;
      const nextClips = prev.overlayClips.map((c) => {
        if (c.id !== clipId) return c;
        const oldRate = c.playbackRate ?? 1;
        const scaledDur = Number(
          Math.max(0.3, Math.min(MASTER_MAX_DURATION_SEC, c.duration * (oldRate / rate))).toFixed(2)
        );
        maxEnd = Math.max(maxEnd, Math.ceil(c.startTime + scaledDur));
        return { ...c, playbackRate: rate, duration: scaledDur };
      });
      return {
        ...prev,
        duration: Math.min(MASTER_MAX_DURATION_SEC, maxEnd),
        overlayClips: nextClips,
      };
    });
  }, []);

  const addBaseVideoFile = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    const videoEl = await loadVideoElement(url);
    const natDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0.2 ? videoEl.duration : 15;

    let addedId = '';
    setProject((prev) => {
      const lastEnd = prev.baseVideos.reduce(
        (acc, v) => Math.max(acc, v.startTime + v.duration),
        0
      );
      const isSubsequentClip = prev.baseVideos.length > 0;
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
        transitionIn: isSubsequentClip ? prev.defaultTransition : 'none',
        transitionDuration: prev.defaultTransitionDuration,
      };
      addedId = item.id;
      const newTotal = Math.max(prev.duration, Math.ceil(item.startTime + item.duration));
      return {
        ...prev,
        duration: Math.min(MASTER_MAX_DURATION_SEC, newTotal),
        baseVideos: [...prev.baseVideos, item],
      };
    });
    if (addedId) {
      setSelectedBaseVideoId(addedId);
      setSelectedClipId(null);
      setSelectedAudioClipId(null);
    }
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
      const remaining = prev.baseVideos.filter((v) => v.id !== id);
      if (target) {
        target.videoEl.pause();
        const urlStillUsed = remaining.some((v) => v.url === target.url);
        if (!urlStillUsed) URL.revokeObjectURL(target.url);
      }
      return {
        ...prev,
        baseVideos: remaining,
      };
    });
    setSelectedBaseVideoId((prev) => (prev === id ? null : prev));
  }, []);

  const splitBaseVideoAt = useCallback(async (id: string, atSec: number): Promise<boolean> => {
    const target = projectRef.current.baseVideos.find((v) => v.id === id);
    if (!target) return false;
    const minSeg = 0.2;
    if (atSec <= target.startTime + minSeg || atSec >= target.startTime + target.duration - minSeg) {
      return false;
    }

    const leftDur = Number((atSec - target.startTime).toFixed(2));
    const rightDur = Number((target.duration - leftDur).toFixed(2));
    const nextTrim = Number(
      Math.min(
        Math.max(0, target.naturalDuration - 0.1),
        target.trimStart + leftDur * target.playbackRate
      ).toFixed(3)
    );

    // Clone an independent HTMLVideoElement sharing the same blob URL so transitions & seeking never fight
    const rightVideoEl = await loadVideoElement(target.url);
    const rightClip: MasterBaseVideo = {
      ...target,
      id: createUid('vid'),
      name: `${target.name.replace(/ \(Part \d+\)$/, '')} (Part 2)`,
      videoEl: rightVideoEl,
      startTime: Number(atSec.toFixed(2)),
      duration: rightDur,
      trimStart: nextTrim,
      transitionIn: 'none',
    };

    setProject((prev) => ({
      ...prev,
      baseVideos: prev.baseVideos.flatMap((v) =>
        v.id === id ? [{ ...v, duration: leftDur }, rightClip] : [v]
      ),
    }));
    setSelectedBaseVideoId(rightClip.id);
    setSelectedClipId(null);
    setSelectedAudioClipId(null);
    return true;
  }, []);

  const trimBaseVideoEdge = useCallback(
    (id: string, edge: 'start' | 'end', targetSec: number) => {
      setProject((prev) => ({
        ...prev,
        baseVideos: prev.baseVideos.map((v) => {
          if (v.id !== id) return v;
          const clipEnd = v.startTime + v.duration;
          const maxPossibleDur = Math.max(
            0.3,
            (v.naturalDuration - v.trimStart) / Math.max(0.25, v.playbackRate)
          );
          if (edge === 'start') {
            const clampedStart = Number(
              Math.max(0, Math.min(clipEnd - 0.3, targetSec)).toFixed(2)
            );
            const delta = clampedStart - v.startTime;
            const nextTrim = Number(
              Math.max(0, Math.min(v.naturalDuration - 0.1, v.trimStart + delta * v.playbackRate)).toFixed(3)
            );
            const nextDur = Number(Math.max(0.3, clipEnd - clampedStart).toFixed(2));
            return { ...v, startTime: clampedStart, trimStart: nextTrim, duration: nextDur };
          }
          const nextDur = Number(
            Math.max(0.3, Math.min(maxPossibleDur, targetSec - v.startTime)).toFixed(2)
          );
          return { ...v, duration: nextDur };
        }),
      }));
    },
    []
  );

  const setBaseVideoSpeed = useCallback((id: string, nextRate: number) => {
    const rate = Number(Math.max(0.25, Math.min(4, nextRate)).toFixed(2));
    setProject((prev) => {
      let maxEnd = prev.duration;
      const nextVideos = prev.baseVideos.map((v) => {
        if (v.id !== id) return v;
        const oldRate = Math.max(0.25, v.playbackRate || 1);
        const maxAvail = Math.max(0.3, (v.naturalDuration - v.trimStart) / rate);
        const scaledDur = Number(
          Math.max(0.3, Math.min(maxAvail, v.duration * (oldRate / rate))).toFixed(2)
        );
        maxEnd = Math.max(maxEnd, Math.ceil(v.startTime + scaledDur));
        return { ...v, playbackRate: rate, duration: scaledDur };
      });
      return {
        ...prev,
        duration: Math.min(MASTER_MAX_DURATION_SEC, maxEnd),
        baseVideos: nextVideos,
      };
    });
  }, []);

  const addAudioTrackFile = useCallback(async (file: File, startAtOverride?: number): Promise<number> => {
    const url = URL.createObjectURL(file);
    const [audioEl, waveform] = await Promise.all([
      loadAudioElement(url),
      decodeAudioWaveform(file, 64),
    ]);
    const natDur = Number.isFinite(audioEl.duration) && audioEl.duration > 0.2 ? audioEl.duration : 20;
    const startAt = Number(
      Math.max(0, startAtOverride !== undefined ? startAtOverride : playheadRef.current).toFixed(2)
    );
    const clipDur = Number(Math.min(natDur, MASTER_MAX_DURATION_SEC).toFixed(2));

    let addedAudioId = '';
    setProject((prev) => {
      const item: MasterAudioClip = {
        id: createUid('aud'),
        name: file.name,
        url,
        audioEl,
        naturalDuration: natDur,
        startTime: startAt,
        duration: clipDur,
        trimStart: 0,
        playbackRate: 1,
        volume: 0.85,
        muted: false,
        loop: false,
        waveform,
      };
      addedAudioId = item.id;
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

    if (addedAudioId) {
      setSelectedAudioClipId(addedAudioId);
      setSelectedBaseVideoId(null);
      setSelectedClipId(null);
    }

    return Number((startAt + clipDur).toFixed(2));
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
          playbackRate: 1,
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
      const remaining = prev.audioClips.filter((a) => a.id !== id);
      if (target) {
        target.audioEl.pause();
        const urlStillUsed = remaining.some((a) => a.url === target.url);
        if (!urlStillUsed) URL.revokeObjectURL(target.url);
      }
      return {
        ...prev,
        audioClips: remaining,
      };
    });
    setSelectedAudioClipId((prev) => (prev === id ? null : prev));
  }, []);

  const splitAudioClipAt = useCallback(async (id: string, atSec: number): Promise<boolean> => {
    const target = projectRef.current.audioClips.find((a) => a.id === id);
    if (!target) return false;
    const minSeg = 0.2;
    if (atSec <= target.startTime + minSeg || atSec >= target.startTime + target.duration - minSeg) {
      return false;
    }

    const leftDur = Number((atSec - target.startTime).toFixed(2));
    const rightDur = Number((target.duration - leftDur).toFixed(2));
    const rate = target.playbackRate ?? 1;
    const nextTrim = Number(
      Math.min(
        Math.max(0, target.naturalDuration - 0.1),
        target.trimStart + leftDur * rate
      ).toFixed(3)
    );

    const ratio = leftDur / Math.max(0.1, target.duration);
    const splitBar = Math.max(2, Math.min(target.waveform.length - 2, Math.round(target.waveform.length * ratio)));
    const leftWave = target.waveform.slice(0, splitBar);
    const rightWave = target.waveform.slice(splitBar);

    const rightAudioEl = await loadAudioElement(target.url);
    const rightClip: MasterAudioClip = {
      ...target,
      id: createUid('aud'),
      name: `${target.name.replace(/ \(Part \d+\)$/, '')} (Part 2)`,
      audioEl: rightAudioEl,
      startTime: Number(atSec.toFixed(2)),
      duration: rightDur,
      trimStart: nextTrim,
      waveform: rightWave.length > 0 ? rightWave : target.waveform,
    };

    setProject((prev) => ({
      ...prev,
      audioClips: prev.audioClips.flatMap((a) =>
        a.id === id
          ? [{ ...a, duration: leftDur, waveform: leftWave.length > 0 ? leftWave : a.waveform }, rightClip]
          : [a]
      ),
    }));
    setSelectedAudioClipId(rightClip.id);
    setSelectedBaseVideoId(null);
    setSelectedClipId(null);
    return true;
  }, []);

  const trimAudioClipEdge = useCallback(
    (id: string, edge: 'start' | 'end', targetSec: number) => {
      setProject((prev) => ({
        ...prev,
        audioClips: prev.audioClips.map((a) => {
          if (a.id !== id) return a;
          const rate = a.playbackRate ?? 1;
          const clipEnd = a.startTime + a.duration;
          const maxPossibleDur = a.loop
            ? MASTER_MAX_DURATION_SEC
            : Math.max(0.3, (a.naturalDuration - a.trimStart) / Math.max(0.25, rate));
          if (edge === 'start') {
            const clampedStart = Number(
              Math.max(0, Math.min(clipEnd - 0.3, targetSec)).toFixed(2)
            );
            const delta = clampedStart - a.startTime;
            const nextTrim = Number(
              Math.max(0, Math.min(a.naturalDuration - 0.1, a.trimStart + delta * rate)).toFixed(3)
            );
            const nextDur = Number(Math.max(0.3, clipEnd - clampedStart).toFixed(2));
            return { ...a, startTime: clampedStart, trimStart: nextTrim, duration: nextDur };
          }
          const nextDur = Number(
            Math.max(0.3, Math.min(maxPossibleDur, targetSec - a.startTime)).toFixed(2)
          );
          return { ...a, duration: nextDur };
        }),
      }));
    },
    []
  );

  const setAudioClipSpeed = useCallback((id: string, nextRate: number) => {
    const rate = Number(Math.max(0.25, Math.min(4, nextRate)).toFixed(2));
    setProject((prev) => {
      let maxEnd = prev.duration;
      const nextAudios = prev.audioClips.map((a) => {
        if (a.id !== id) return a;
        const oldRate = Math.max(0.25, a.playbackRate ?? 1);
        const maxAvail = a.loop
          ? MASTER_MAX_DURATION_SEC
          : Math.max(0.3, (a.naturalDuration - a.trimStart) / rate);
        const scaledDur = Number(
          Math.max(0.3, Math.min(maxAvail, a.duration * (oldRate / rate))).toFixed(2)
        );
        maxEnd = Math.max(maxEnd, Math.ceil(a.startTime + scaledDur));
        return { ...a, playbackRate: rate, duration: scaledDur };
      });
      return {
        ...prev,
        duration: Math.min(MASTER_MAX_DURATION_SEC, maxEnd),
        audioClips: nextAudios,
      };
    });
  }, []);

  const addDirectImageOverlayFile = useCallback(
    async (
      file: File,
      startAtOverride?: number,
      preferredTrackIndex?: number
    ): Promise<number> => {
      const url = URL.createObjectURL(file);
      const img = await loadImageElement(url);
      const startAt = Number(
        Math.max(0, startAtOverride !== undefined ? startAtOverride : playheadRef.current).toFixed(2)
      );
      const dur = 5;
      addOverlayDraft(
        {
          name: file.name.replace(/\.[^.]+$/, ''),
          toolId: 'media-image',
          duration: dur,
          defaultTransparentBg: true,
          defaultScale: 0.65,
          payload: { kind: 'image', img, url },
        },
        startAt,
        preferredTrackIndex
      );
      return Number((startAt + dur).toFixed(2));
    },
    [addOverlayDraft]
  );

  const addDirectVideoOverlayFile = useCallback(
    async (
      file: File,
      startAtOverride?: number,
      preferredTrackIndex?: number
    ): Promise<number> => {
      const url = URL.createObjectURL(file);
      const videoEl = await loadVideoElement(url);
      const natDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0.2 ? videoEl.duration : 6;
      const startAt = Number(
        Math.max(0, startAtOverride !== undefined ? startAtOverride : playheadRef.current).toFixed(2)
      );
      const dur = Math.min(natDur, MASTER_MAX_DURATION_SEC);
      addOverlayDraft(
        {
          name: file.name.replace(/\.[^.]+$/, ''),
          toolId: 'media-video',
          duration: dur,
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
        },
        startAt,
        preferredTrackIndex
      );
      return Number((startAt + dur).toFixed(2));
    },
    [addOverlayDraft]
  );

  const addQuickTextOverlay = useCallback(
    (text = 'BREAKING UPDATE', startAtOverride?: number, preferredTrackIndex?: number) => {
      addOverlayDraft(
        {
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
        },
        startAtOverride,
        preferredTrackIndex
      );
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
