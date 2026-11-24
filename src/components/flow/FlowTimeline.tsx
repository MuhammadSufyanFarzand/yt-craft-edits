import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Trash2,
  Type,
} from 'lucide-react';
import { CopySet } from '../../lib/i18n';
import {
  FlowArrowLink,
  FlowFrameNode,
  FlowSelection,
  FlowTextLayer,
} from '../../types/flow';

export interface UnifiedTrackRow {
  kind: 'frame' | 'arrow' | 'text';
  id: string;
  label: string;
  color: string;
  startTime: number;
  animDuration: number;
  endTime: number;
  visible: boolean;
}

interface FlowTimelineProps {
  frames: FlowFrameNode[];
  arrows: FlowArrowLink[];
  texts: FlowTextLayer[];
  selection: FlowSelection;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  loop: boolean;
  onSelect: (sel: FlowSelection) => void;
  onSeek: (sec: number) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleLoop: () => void;
  onChangeDuration: (sec: number) => void;
  onUpdateTiming: (
    kind: 'frame' | 'arrow' | 'text',
    id: string,
    patch: { startTime?: number; endTime?: number; visible?: boolean }
  ) => void;
  onDeleteTrack: (kind: 'frame' | 'arrow' | 'text', id: string) => void;
  copy: CopySet;
}

type DragState = {
  kind: 'frame' | 'arrow' | 'text';
  id: string;
  mode: 'move' | 'start' | 'end';
  originClientX: number;
  origStart: number;
  origEnd: number;
  trackWidth: number;
};

const DURATION_OPTIONS = [6, 8, 10, 12, 15, 20];

export function FlowTimeline({
  frames,
  arrows,
  texts,
  selection,
  currentTime,
  duration,
  isPlaying,
  loop,
  onSelect,
  onSeek,
  onTogglePlay,
  onRestart,
  onToggleLoop,
  onChangeDuration,
  onUpdateTiming,
  onDeleteTrack,
  copy,
}: FlowTimelineProps) {
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const rows: UnifiedTrackRow[] = [
    ...frames.map((f) => ({
      kind: 'frame' as const,
      id: f.id,
      label: f.caption.trim() || f.label,
      color: f.accentColor,
      startTime: f.startTime,
      animDuration: f.animDuration,
      endTime: f.endTime,
      visible: f.visible,
    })),
    ...arrows.map((a) => ({
      kind: 'arrow' as const,
      id: a.id,
      label: a.label,
      color: a.color,
      startTime: a.startTime,
      animDuration: a.animDuration,
      endTime: a.endTime,
      visible: a.visible,
    })),
    ...texts.map((t) => ({
      kind: 'text' as const,
      id: t.id,
      label: t.text.trim() || 'Text',
      color: '#6366F1',
      startTime: t.startTime,
      animDuration: t.animDuration,
      endTime: t.endTime,
      visible: t.visible,
    })),
  ].sort((a, b) => a.startTime - b.startTime);

  const scrubFromClientX = (clientX: number) => {
    if (!rulerRef.current) return;
    const rect = rulerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(Number((ratio * duration).toFixed(2)));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isScrubbing) {
      scrubFromClientX(e.clientX);
      return;
    }
    if (!dragState) return;

    const deltaPx = e.clientX - dragState.originClientX;
    const deltaSec = (deltaPx / Math.max(1, dragState.trackWidth)) * duration;

    if (dragState.mode === 'move') {
      const span = dragState.origEnd - dragState.origStart;
      const nextStart = Math.max(0, Math.min(duration - 0.3, dragState.origStart + deltaSec));
      const nextEnd = Math.min(duration, nextStart + span);
      onUpdateTiming(dragState.kind, dragState.id, {
        startTime: Number(nextStart.toFixed(2)),
        endTime: Number(Math.max(nextStart + 0.25, nextEnd).toFixed(2)),
      });
    } else if (dragState.mode === 'start') {
      const nextStart = Math.max(0, Math.min(dragState.origEnd - 0.25, dragState.origStart + deltaSec));
      onUpdateTiming(dragState.kind, dragState.id, { startTime: Number(nextStart.toFixed(2)) });
    } else {
      const nextEnd = Math.max(dragState.origStart + 0.25, Math.min(duration, dragState.origEnd + deltaSec));
      onUpdateTiming(dragState.kind, dragState.id, { endTime: Number(nextEnd.toFixed(2)) });
    }
  };

  const stopDrag = () => {
    setIsScrubbing(false);
    setDragState(null);
  };

  const playheadPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const ticks: number[] = [];
  const step = duration <= 10 ? 1 : 2;
  for (let t = 0; t <= duration; t += step) ticks.push(t);

  return (
    <section
      className="h-[228px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
      onPointerMove={handlePointerMove}
      onPointerUp={stopDrag}
      onPointerLeave={stopDrag}
    >
      {/* Transport Bar */}
      <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-slate-50/70">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? copy.brollPause : copy.brollPlay}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-md hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
            title="0.0s"
            aria-label="Restart"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              loop
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>{copy.brollLoop}</span>
          </button>

          <span className="px-2 text-xs font-mono tabular-nums text-slate-800 font-medium" dir="ltr">
            {currentTime.toFixed(1)}s / {duration.toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="hidden sm:inline whitespace-nowrap">{copy.brollSceneDuration}:</span>
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-md" dir="ltr">
            {DURATION_OPTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChangeDuration(sec)}
                className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded transition-colors cursor-pointer ${
                  duration === sec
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

      {/* Tracks Ruler & Bars */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden" dir="ltr">
        <div className="flex border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="w-[186px] shrink-0 px-3 py-1.5 border-r border-slate-200 text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Timeline Layers</span>
            <span className="font-mono tabular-nums">{rows.length}</span>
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
                style={{ left: `${(sec / duration) * 100}%` }}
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

        <div className="flex-1 overflow-y-auto relative">
          {rows.length === 0 ? (
            <div className="h-full flex items-center justify-center px-6 text-xs text-slate-400">
              Add frames, arrows, or text layers to build your timeline.
            </div>
          ) : (
            <div className="relative min-h-full">
              <div
                style={{ left: `calc(186px + (100% - 186px) * ${playheadPct / 100})` }}
                className="absolute top-0 bottom-0 w-0.5 bg-blue-600/80 pointer-events-none z-20"
              />

              {rows.map((row) => {
                const isSelected = selection?.kind === row.kind && selection.id === row.id;
                const leftPct = (row.startTime / duration) * 100;
                const widthPct = Math.max(2, ((row.endTime - row.startTime) / duration) * 100);
                const animPct = Math.min(
                  100,
                  (row.animDuration / Math.max(0.05, row.endTime - row.startTime)) * 100
                );

                return (
                  <div
                    key={`${row.kind}-${row.id}`}
                    className={`flex h-9 border-b border-slate-100 transition-colors ${
                      isSelected ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    <div
                      onClick={() => onSelect({ kind: row.kind, id: row.id })}
                      className="w-[186px] shrink-0 px-2.5 border-r border-slate-200 flex items-center justify-between gap-1.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {row.kind === 'frame' ? (
                          <ImageIcon className="w-3.5 h-3.5 shrink-0" style={{ color: row.color }} />
                        ) : row.kind === 'arrow' ? (
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: row.color }} />
                        ) : (
                          <Type className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                        )}
                        <span
                          className={`text-xs truncate ${
                            isSelected ? 'font-semibold text-slate-900' : 'text-slate-700'
                          }`}
                        >
                          {row.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateTiming(row.kind, row.id, { visible: !row.visible });
                          }}
                          className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                          aria-label="Toggle visibility"
                        >
                          {row.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTrack(row.kind, row.id);
                          }}
                          className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 relative py-1.5">
                      <div
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: `${row.color}24`,
                          borderColor: isSelected ? '#2563EB' : `${row.color}99`,
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          onSelect({ kind: row.kind, id: row.id });
                          const parent = e.currentTarget.parentElement;
                          if (!parent) return;
                          setDragState({
                            kind: row.kind,
                            id: row.id,
                            mode: 'move',
                            originClientX: e.clientX,
                            origStart: row.startTime,
                            origEnd: row.endTime,
                            trackWidth: parent.getBoundingClientRect().width,
                          });
                        }}
                        className={`absolute top-1.5 bottom-1.5 rounded-md border cursor-grab active:cursor-grabbing overflow-hidden flex items-center ${
                          !row.visible ? 'opacity-40' : ''
                        }`}
                      >
                        <div
                          style={{ width: `${animPct}%`, backgroundColor: `${row.color}55` }}
                          className="h-full pointer-events-none"
                        />
                        <span className="absolute left-2 text-[10px] font-mono tabular-nums text-slate-800 font-medium pointer-events-none truncate pr-2">
                          {row.startTime.toFixed(1)}s
                        </span>

                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            onSelect({ kind: row.kind, id: row.id });
                            const parent = e.currentTarget.parentElement?.parentElement;
                            if (!parent) return;
                            setDragState({
                              kind: row.kind,
                              id: row.id,
                              mode: 'start',
                              originClientX: e.clientX,
                              origStart: row.startTime,
                              origEnd: row.endTime,
                              trackWidth: parent.getBoundingClientRect().width,
                            });
                          }}
                          className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-black/15"
                        />
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            onSelect({ kind: row.kind, id: row.id });
                            const parent = e.currentTarget.parentElement?.parentElement;
                            if (!parent) return;
                            setDragState({
                              kind: row.kind,
                              id: row.id,
                              mode: 'end',
                              originClientX: e.clientX,
                              origStart: row.startTime,
                              origEnd: row.endTime,
                              trackWidth: parent.getBoundingClientRect().width,
                            });
                          }}
                          className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-black/15"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
