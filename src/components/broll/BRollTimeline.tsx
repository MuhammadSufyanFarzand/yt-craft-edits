import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { CopySet } from '../../lib/i18n';
import { BRollItem } from '../../types/broll';

interface BRollTimelineProps {
  items: BRollItem[];
  selectedId: string | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  loop: boolean;
  onSelect: (id: string | null) => void;
  onSeek: (timeSec: number) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleLoop: () => void;
  onChangeDuration: (sec: number) => void;
  onUpdateItem: (id: string, patch: Partial<BRollItem>) => void;
  onDeleteItem: (id: string) => void;
  onUndoLast: () => void;
  onClearAll: () => void;
  copy: CopySet;
}

type DragAction = {
  id: string;
  mode: 'move' | 'start' | 'end';
  originClientX: number;
  origStart: number;
  origEnd: number;
  trackWidth: number;
};

const DURATION_OPTIONS = [4, 6, 8, 10, 12, 15];

export function BRollTimeline({
  items,
  selectedId,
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
  onUpdateItem,
  onDeleteItem,
  onUndoLast,
  onClearAll,
  copy,
}: BRollTimelineProps) {
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [dragAction, setDragAction] = useState<DragAction | null>(null);

  const scrubFromClientX = (clientX: number) => {
    if (!rulerRef.current) return;
    const rect = rulerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(Number((ratio * duration).toFixed(2)));
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isScrubbing) {
      scrubFromClientX(e.clientX);
      return;
    }
    if (!dragAction) return;

    const deltaPx = e.clientX - dragAction.originClientX;
    const deltaSec = (deltaPx / Math.max(1, dragAction.trackWidth)) * duration;

    if (dragAction.mode === 'move') {
      const span = dragAction.origEnd - dragAction.origStart;
      const nextStart = Math.max(0, Math.min(duration - 0.3, dragAction.origStart + deltaSec));
      const nextEnd = Math.min(duration, nextStart + span);
      onUpdateItem(dragAction.id, {
        startTime: Number(nextStart.toFixed(2)),
        endTime: Number(Math.max(nextStart + 0.25, nextEnd).toFixed(2)),
      });
    } else if (dragAction.mode === 'start') {
      const nextStart = Math.max(0, Math.min(dragAction.origEnd - 0.25, dragAction.origStart + deltaSec));
      onUpdateItem(dragAction.id, { startTime: Number(nextStart.toFixed(2)) });
    } else if (dragAction.mode === 'end') {
      const nextEnd = Math.max(dragAction.origStart + 0.25, Math.min(duration, dragAction.origEnd + deltaSec));
      onUpdateItem(dragAction.id, { endTime: Number(nextEnd.toFixed(2)) });
    }
  };

  const stopInteractions = () => {
    setIsScrubbing(false);
    setDragAction(null);
  };

  const playheadPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  // Build integer second ticks
  const ticks: number[] = [];
  const step = duration <= 8 ? 1 : 2;
  for (let t = 0; t <= duration; t += step) {
    ticks.push(t);
  }

  return (
    <section
      className="h-[224px] border-t border-slate-200 bg-white flex flex-col shrink-0 select-none"
      onPointerMove={handleTrackPointerMove}
      onPointerUp={stopInteractions}
      onPointerLeave={stopInteractions}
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

          <span
            className="px-2 text-xs font-mono tabular-nums text-slate-800 font-medium whitespace-nowrap"
            dir="ltr"
          >
            {currentTime.toFixed(1)}s / {duration.toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Scene Duration Picker */}
          <div className="hidden sm:flex items-center gap-1 text-xs text-slate-500">
            <span className="whitespace-nowrap">{copy.brollSceneDuration}:</span>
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

          <button
            type="button"
            onClick={onUndoLast}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>{copy.brollUndoLast}</span>
          </button>

          <button
            type="button"
            onClick={onClearAll}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-red-600 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{copy.brollClearMarks}</span>
          </button>
        </div>
      </div>

      {/* Timeline Grid (Left Labels + Right Scrubber & Tracks) */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden" dir="ltr">
        {/* Time Ruler Row */}
        <div className="flex border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="w-[172px] shrink-0 px-3 py-1.5 border-r border-slate-200 text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Tracks</span>
            <span className="font-mono tabular-nums">{items.length}</span>
          </div>

          <div
            ref={rulerRef}
            onPointerDown={(e) => {
              setIsScrubbing(true);
              scrubFromClientX(e.clientX);
            }}
            className="flex-1 relative h-7 cursor-ew-resize"
          >
            {ticks.map((sec) => {
              const leftPct = (sec / duration) * 100;
              return (
                <div
                  key={sec}
                  style={{ left: `${leftPct}%` }}
                  className="absolute top-0 bottom-0 border-l border-slate-300/70 pl-1 text-[10px] font-mono tabular-nums text-slate-500 flex items-center pointer-events-none"
                >
                  {sec}s
                </div>
              );
            })}

            {/* Playhead Handle */}
            <div
              style={{ left: `${playheadPct}%` }}
              className="absolute top-0 bottom-0 -translate-x-1/2 w-3 flex flex-col items-center pointer-events-none z-20"
            >
              <div className="w-2.5 h-2.5 bg-blue-600 rotate-45 -mt-1 rounded-[1px]" />
              <div className="w-0.5 flex-1 bg-blue-600" />
            </div>
          </div>
        </div>

        {/* Scrollable Track Rows */}
        <div className="flex-1 overflow-y-auto relative">
          {items.length === 0 ? (
            <div className="h-full flex items-center justify-center px-6 text-xs text-slate-400">
              {copy.brollTracksEmpty}
            </div>
          ) : (
            <div className="relative min-h-full">
              {/* Vertical Playhead Line across all tracks */}
              <div
                style={{ left: `calc(172px + (100% - 172px) * ${playheadPct / 100})` }}
                className="absolute top-0 bottom-0 w-0.5 bg-blue-600/80 pointer-events-none z-20"
              />

              {items.map((item) => {
                const isSelected = item.id === selectedId;
                const leftPct = (item.startTime / duration) * 100;
                const widthPct = Math.max(2, ((item.endTime - item.startTime) / duration) * 100);
                const animPct = Math.min(
                  100,
                  (item.animDuration / Math.max(0.05, item.endTime - item.startTime)) * 100
                );

                return (
                  <div
                    key={item.id}
                    className={`flex h-9 border-b border-slate-100 transition-colors ${
                      isSelected ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    {/* Track Label Cell */}
                    <div
                      onClick={() => onSelect(item.id)}
                      className="w-[172px] shrink-0 px-2.5 border-r border-slate-200 flex items-center justify-between gap-1.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {item.fillImageUrl ? (
                          <img
                            src={item.fillImageUrl}
                            alt=""
                            className="w-3.5 h-3.5 rounded-xs object-cover shrink-0 border border-slate-300"
                          />
                        ) : item.noColorFill || item.opacity <= 0.005 ? (
                          <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-400 bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#ffffff_0%_50%)] bg-[length:6px_6px]" />
                        ) : (
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: item.color }}
                          />
                        )}
                        <span
                          className={`text-xs truncate ${
                            isSelected ? 'font-semibold text-slate-900' : 'text-slate-700'
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.fillImageUrl && (
                          <ImageIcon className="w-3 h-3 text-blue-600 shrink-0" />
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateItem(item.id, { visible: !item.visible });
                          }}
                          className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                          aria-label="Toggle visibility"
                        >
                          {item.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteItem(item.id);
                          }}
                          className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Delete track"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Track Timeline Bar Area */}
                    <div className="flex-1 relative py-1.5">
                      <div
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: `${item.color}26`,
                          borderColor: isSelected ? '#2563EB' : `${item.color}99`,
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          onSelect(item.id);
                          const parent = e.currentTarget.parentElement;
                          if (!parent) return;
                          setDragAction({
                            id: item.id,
                            mode: 'move',
                            originClientX: e.clientX,
                            origStart: item.startTime,
                            origEnd: item.endTime,
                            trackWidth: parent.getBoundingClientRect().width,
                          });
                        }}
                        className={`absolute top-1.5 bottom-1.5 rounded-md border cursor-grab active:cursor-grabbing overflow-hidden flex items-center ${
                          !item.visible ? 'opacity-40' : ''
                        }`}
                      >
                        {/* Darker segment indicating draw-in / ink-spread duration */}
                        <div
                          style={{
                            width: `${animPct}%`,
                            backgroundColor: `${item.color}55`,
                          }}
                          className="h-full pointer-events-none"
                        />

                        <span className="absolute left-2 text-[10px] font-mono tabular-nums text-slate-800 font-medium pointer-events-none truncate pr-2">
                          {item.startTime.toFixed(1)}s
                        </span>

                        {/* Left Trim Handle */}
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            onSelect(item.id);
                            const parent = e.currentTarget.parentElement?.parentElement;
                            if (!parent) return;
                            setDragAction({
                              id: item.id,
                              mode: 'start',
                              originClientX: e.clientX,
                              origStart: item.startTime,
                              origEnd: item.endTime,
                              trackWidth: parent.getBoundingClientRect().width,
                            });
                          }}
                          className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-black/15"
                        />

                        {/* Right Trim Handle */}
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            onSelect(item.id);
                            const parent = e.currentTarget.parentElement?.parentElement;
                            if (!parent) return;
                            setDragAction({
                              id: item.id,
                              mode: 'end',
                              originClientX: e.clientX,
                              origStart: item.startTime,
                              origEnd: item.endTime,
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
