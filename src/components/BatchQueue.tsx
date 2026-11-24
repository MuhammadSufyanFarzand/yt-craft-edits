import { FolderPlus, ImagePlus, Search, Trash2, X } from 'lucide-react';
import { CopySet } from '../lib/i18n';
import { BatchImageItem } from '../types/batch';

export type QueueFilter = 'all' | 'edited';

interface BatchQueueProps {
  items: BatchImageItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onPickFolder: () => void;
  onPickFiles: () => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  filter: QueueFilter;
  onChangeFilter: (f: QueueFilter) => void;
  copy: CopySet;
}

export function BatchQueue({
  items,
  selectedId,
  onSelect,
  onRemove,
  onClearAll,
  onPickFolder,
  onPickFiles,
  searchQuery,
  onChangeSearch,
  filter,
  onChangeFilter,
  copy,
}: BatchQueueProps) {
  const editedCount = items.filter((it) => it.extraSeeds.length > 0).length;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredItems = items.filter((item) => {
    if (filter === 'edited' && item.extraSeeds.length === 0) return false;
    if (normalizedQuery && !item.relativePath.toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    return true;
  });

  return (
    <section className="h-[188px] border-t border-slate-200 bg-white flex flex-col shrink-0">
      {/* Queue Header Bar */}
      <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h3 className="text-xs font-semibold text-slate-900 whitespace-nowrap">
            {copy.queueTitle}
          </h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
            {filteredItems.length} / {items.length}
          </span>

          {/* Segmented Filter */}
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => onChangeFilter('all')}
              className={`px-2 py-0.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.filterAll}
            </button>
            <button
              type="button"
              onClick={() => onChangeFilter('edited')}
              className={`px-2 py-0.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'edited'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.filterSpotEdited} ({editedCount})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative hidden md:block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="w-40 pl-8 pr-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={onPickFolder}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>{copy.addFolder}</span>
          </button>

          <button
            type="button"
            onClick={onPickFiles}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>{copy.addImages}</span>
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-red-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{copy.clearAll}</span>
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Filmstrip */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 py-2.5 flex items-center gap-3">
        {filteredItems.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item.id);
                }
              }}
              className={`group relative w-[122px] shrink-0 rounded-lg border transition-colors text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isSelected
                  ? 'border-blue-600 ring-1 ring-blue-600 bg-blue-50/30'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(item.id);
                }}
                aria-label={copy.removeItem}
                className="absolute top-1 right-1 z-10 w-5 h-5 rounded bg-white/90 border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>

              <div className="h-[82px] w-full rounded-t-[7px] checker-thumb flex items-center justify-center p-1.5 overflow-hidden">
                <img
                  src={item.thumbUrl || item.originalUrl}
                  alt={item.name}
                  loading="lazy"
                  draggable={false}
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              <div className="px-2 py-1.5 border-t border-slate-100">
                <div
                  className="text-[11px] font-medium text-slate-800 truncate"
                  title={item.relativePath}
                  dir="ltr"
                >
                  {item.name}
                </div>
                <div
                  className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums text-slate-500 truncate mt-0.5"
                  dir="ltr"
                >
                  {item.detectedBgHex && (
                    <span
                      className="w-2 h-2 rounded-full border border-slate-300 shrink-0"
                      style={{ backgroundColor: item.detectedBgHex }}
                      title={item.detectedBgHex}
                    />
                  )}
                  <span className="truncate">
                    {item.width}×{item.height}
                    {item.extraSeeds.length > 0 ? ` · ${item.extraSeeds.length}s` : ''}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
