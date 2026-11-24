import { CheckCircle2, Download, Loader2, X } from 'lucide-react';
import { CopySet } from '../lib/i18n';
import { downloadBlob } from '../lib/zipBuilder';
import { ExportProgressState, formatBytes } from '../types/batch';

interface ExportModalProps {
  state: ExportProgressState;
  folderName: string;
  onClose: () => void;
  copy: CopySet;
}

export function ExportModal({ state, folderName, onClose, copy }: ExportModalProps) {
  if (!state.active && !state.completedBlob && !state.error) return null;

  const pct = state.total > 0 ? Math.round((state.done / state.total) * 100) : 0;
  const isFinished = !state.active && Boolean(state.completedBlob);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-lg p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {state.active ? (
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <h3 className="text-base font-semibold text-slate-900">
              {isFinished ? copy.exportCompleteTitle : copy.exportModalTitle}
            </h3>
          </div>
          {!state.active && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label={copy.close}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {state.active && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>{copy.exportProcessing(state.done, state.total)}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">{pct}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${Math.max(0.02, pct / 100)})` }}
              />
            </div>
            <p className="text-xs font-mono text-slate-500 truncate" dir="ltr">
              {state.currentFile}
            </p>
          </div>
        )}

        {isFinished && state.completedBlob && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              {copy.exportCompleteDesc(
                state.completedCount,
                folderName.trim() || 'transparent-cartoons',
                formatBytes(state.completedSizeBytes)
              )}
            </p>
            <div className="text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 truncate" dir="ltr">
              {state.completedFilename}
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copy.close}
              </button>
              <button
                type="button"
                onClick={() => downloadBlob(state.completedBlob!, state.completedFilename)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{copy.downloadAgain}</span>
              </button>
            </div>
          </div>
        )}

        {state.error && (
          <div className="space-y-4">
            <p className="text-sm text-red-600">{state.error}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                {copy.close}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
