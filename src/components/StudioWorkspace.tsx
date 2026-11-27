import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Archive,
  FolderOpen,
  ImagePlus,
  Layers,
  Loader2,
  Upload,
} from 'lucide-react';
import {
  canvasToPngBytes,
  DEFAULT_SETTINGS,
  loadImageElement,
  processCartoonImage,
  RemovalSettings,
  SeedPoint,
} from '../lib/bgRemover';
import {
  buildOutputPngPath,
  DiscoveredImageFile,
  extractFilesFromDrop,
  extractFilesFromInput,
} from '../lib/folderReader';
import { CopySet, Lang } from '../lib/i18n';
import { generateSampleCartoonFiles } from '../lib/sampleCartoons';
import { createZipBlob, downloadBlob, ZipEntry } from '../lib/zipBuilder';
import { BatchImageItem, ExportProgressState, ZipExportConfig } from '../types/batch';
import { BatchInspector } from './BatchInspector';
import { BatchQueue, QueueFilter } from './BatchQueue';
import { ExportModal } from './ExportModal';
import { SidebarControls } from './SidebarControls';

const INITIAL_EXPORT_STATE: ExportProgressState = {
  active: false,
  done: 0,
  total: 0,
  currentFile: '',
  completedBlob: null,
  completedFilename: '',
  completedCount: 0,
  completedSizeBytes: 0,
  error: null,
};

function createUid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export interface StudioWorkspaceHandle {
  loadSamples: () => Promise<void>;
  openFolderPicker: () => void;
}

import { MasterClipDraft } from '../types/masterStudio';

interface StudioWorkspaceProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

export const StudioWorkspace = forwardRef<StudioWorkspaceHandle, StudioWorkspaceProps>(
  function StudioWorkspace({ lang, onChangeLang, copy, onSendToMaster }, ref) {
    const [items, setItems] = useState<BatchImageItem[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [settings, setSettings] = useState<RemovalSettings>(DEFAULT_SETTINGS);
    const [zipConfig, setZipConfig] = useState<ZipExportConfig>({
      folderName: 'transparent-cartoons',
      suffix: '',
      preserveSubfolders: true,
    });

    const [searchQuery, setSearchQuery] = useState('');
    const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const [isLoadingSamples, setIsLoadingSamples] = useState(false);
    const [exportState, setExportState] = useState<ExportProgressState>(INITIAL_EXPORT_STATE);

    const folderInputRef = useRef<HTMLInputElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const dragDepthRef = useRef(0);

    const selectedItem = items.find((it) => it.id === selectedId) ?? items[0] ?? null;

    const itemsRef = useRef<BatchImageItem[]>(items);
    itemsRef.current = items;
    useEffect(() => {
      return () => {
        for (const item of itemsRef.current) {
          URL.revokeObjectURL(item.originalUrl);
        }
      };
    }, []);

    const ingestFiles = useCallback(async (discovered: DiscoveredImageFile[]) => {
      if (discovered.length === 0) return;

      if (itemsRef.current.length === 0) {
        const firstPath = discovered[0].relativePath;
        const slash = firstPath.indexOf('/');
        if (slash > 0) {
          const rootFolder = firstPath.slice(0, slash);
          setZipConfig((prev) => ({
            ...prev,
            folderName: `${rootFolder}-transparent`,
          }));
        }
      }

      const newItems: BatchImageItem[] = [];
      for (const entry of discovered) {
        const url = URL.createObjectURL(entry.file);
        try {
          const img = await loadImageElement(url);
          newItems.push({
            id: createUid(),
            file: entry.file,
            name: entry.file.name,
            relativePath: entry.relativePath,
            originalUrl: url,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            fileSize: entry.file.size,
            thumbUrl: null,
            removedPercent: null,
            detectedBgHex: null,
            extraSeeds: [],
          });
        } catch {
          URL.revokeObjectURL(url);
        }
      }

      if (newItems.length === 0) return;

      setItems((prev) => [...prev, ...newItems]);
      setSelectedId((prev) => prev ?? newItems[0].id);
    }, []);

    // Background thumbnail generation whenever items or settings change
    useEffect(() => {
      if (items.length === 0) return;
      let cancelled = false;

      const runThumbPass = async () => {
        const snapshot = itemsRef.current;
        for (let i = 0; i < snapshot.length; i++) {
          if (cancelled) return;
          const item = snapshot[i];
          try {
            const img = await loadImageElement(item.originalUrl);
            if (cancelled) return;

            const maxThumbSource = 260;
            const scale = Math.min(1, maxThumbSource / Math.max(img.naturalWidth, img.naturalHeight));
            let targetImg: HTMLImageElement = img;
            if (scale < 1) {
              const tmp = document.createElement('canvas');
              tmp.width = Math.max(1, Math.round(img.naturalWidth * scale));
              tmp.height = Math.max(1, Math.round(img.naturalHeight * scale));
              const tCtx = tmp.getContext('2d');
              if (tCtx) {
                tCtx.drawImage(img, 0, 0, tmp.width, tmp.height);
                targetImg = await loadImageElement(tmp.toDataURL('image/png'));
              }
            }
            if (cancelled) return;

            const res = processCartoonImage(targetImg, settings, item.extraSeeds);
            const thumbUrl = res.canvas.toDataURL('image/png');

            setItems((prev) =>
              prev.map((curr) =>
                curr.id === item.id
                  ? {
                      ...curr,
                      thumbUrl,
                      removedPercent: res.removedPercent,
                      detectedBgHex: res.detectedBgHex,
                    }
                  : curr
              )
            );
          } catch {
            // Skip quietly
          }
          await new Promise((r) => setTimeout(r, 8));
        }
      };

      const timer = setTimeout(runThumbPass, 140);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [items.length, settings]);

    const handleLoadSamples = useCallback(async () => {
      setIsLoadingSamples(true);
      try {
        const samples = await generateSampleCartoonFiles();
        await ingestFiles(samples);
      } finally {
        setIsLoadingSamples(false);
      }
    }, [ingestFiles]);

    const openFolderPicker = useCallback(() => {
      folderInputRef.current?.click();
    }, []);

    const openFilePicker = useCallback(() => {
      fileInputRef.current?.click();
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        loadSamples: handleLoadSamples,
        openFolderPicker,
      }),
      [handleLoadSamples, openFolderPicker]
    );

    const handleFolderInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const discovered = extractFilesFromInput(e.target.files);
      e.target.value = '';
      await ingestFiles(discovered);
    };

    const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const discovered = extractFilesFromInput(e.target.files);
      e.target.value = '';
      await ingestFiles(discovered);
    };

    const handleDragEnter = (e: React.DragEvent) => {
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingOver(true);
    };

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    };

    const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDraggingOver(false);
      }
    };

    const handleDrop = async (e: React.DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingOver(false);
      const discovered = await extractFilesFromDrop(e.dataTransfer);
      await ingestFiles(discovered);
    };

    const handleAddSeed = useCallback((itemId: string, seed: SeedPoint) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId ? { ...it, extraSeeds: [...it.extraSeeds, seed] } : it
        )
      );
    }, []);

    const handleUndoSeed = useCallback((itemId: string) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId ? { ...it, extraSeeds: it.extraSeeds.slice(0, -1) } : it
        )
      );
    }, []);

    const handleClearSeeds = useCallback((itemId: string) => {
      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? { ...it, extraSeeds: [] } : it))
      );
    }, []);

    const handlePickCustomColor = useCallback((hex: string) => {
      setSettings((prev) => ({
        ...prev,
        colorPreset: 'custom',
        customHex: hex.toUpperCase(),
      }));
    }, []);

    const handleProcessedUpdate = useCallback(
      (itemId: string, removedPercent: number, thumbUrl: string, detectedBgHex: string) => {
        setItems((prev) =>
          prev.map((it) =>
            it.id === itemId ? { ...it, removedPercent, thumbUrl, detectedBgHex } : it
          )
        );
      },
      []
    );

    const handleRemoveItem = (id: string) => {
      setItems((prev) => {
        const target = prev.find((it) => it.id === id);
        if (target) URL.revokeObjectURL(target.originalUrl);
        const next = prev.filter((it) => it.id !== id);
        if (selectedId === id) {
          setSelectedId(next[0]?.id ?? null);
        }
        return next;
      });
    };

    const handleClearAll = () => {
      for (const it of items) {
        URL.revokeObjectURL(it.originalUrl);
      }
      setItems([]);
      setSelectedId(null);
      setSearchQuery('');
      setQueueFilter('all');
    };

    const handleExportZip = async () => {
      if (items.length === 0 || exportState.active) return;

      const total = items.length;
      setExportState({
        active: true,
        done: 0,
        total,
        currentFile: items[0].relativePath,
        completedBlob: null,
        completedFilename: '',
        completedCount: 0,
        completedSizeBytes: 0,
        error: null,
      });

      try {
        const zipEntries: ZipEntry[] = [];
        const rootFolder = zipConfig.folderName.trim() || 'transparent-cartoons';

        for (let i = 0; i < total; i++) {
          const item = items[i];
          setExportState((prev) => ({
            ...prev,
            done: i,
            currentFile: item.relativePath,
          }));

          await new Promise((r) => setTimeout(r, 4));

          const img = await loadImageElement(item.originalUrl);
          const processed = processCartoonImage(img, settings, item.extraSeeds);
          const pngBytes = await canvasToPngBytes(processed.canvas);

          const entryPath = buildOutputPngPath(
            item.relativePath,
            rootFolder,
            zipConfig.suffix,
            zipConfig.preserveSubfolders
          );

          zipEntries.push({
            path: entryPath,
            data: pngBytes,
            modified: new Date(),
          });
        }

        const zipBlob = createZipBlob(zipEntries);
        const safeArchiveBase = rootFolder.replace(/[\\/:*?"<>|]/g, '-') || 'transparent-cartoons';
        const zipFileName = `${safeArchiveBase}.zip`;

        downloadBlob(zipBlob, zipFileName);

        setExportState({
          active: false,
          done: total,
          total,
          currentFile: '',
          completedBlob: zipBlob,
          completedFilename: zipFileName,
          completedCount: zipEntries.length,
          completedSizeBytes: zipBlob.size,
          error: null,
        });
      } catch (err) {
        setExportState((prev) => ({
          ...prev,
          active: false,
          error: err instanceof Error ? err.message : 'Failed to build ZIP archive',
        }));
      }
    };

    return (
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col min-h-[700px] lg:h-[800px]"
      >
        {/* Hidden Folder & Multi-File Inputs */}
        <input
          ref={folderInputRef}
          type="file"
          multiple
          webkitdirectory=""
          {...({ directory: '' } as Record<string, string>)}
          onChange={handleFolderInputChange}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {/* Embedded Studio Toolbar */}
        <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
              {copy.studioLabel}
            </h2>
            {items.length > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {copy.imagesCount(items.length)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onSendToMaster && selectedItem && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    const srcImg = await loadImageElement(selectedItem.originalUrl);
                    const res = processCartoonImage(srcImg, settings, selectedItem.extraSeeds);
                    const dataUrl = res.canvas.toDataURL('image/png');
                    const cutoutImg = await loadImageElement(dataUrl);
                    onSendToMaster({
                      name: selectedItem.name.replace(/\.[^.]+$/, ''),
                      toolId: 'bg-remover',
                      duration: 5,
                      defaultTransparentBg: true,
                      defaultScale: 0.55,
                      payload: {
                        kind: 'image',
                        img: cutoutImg,
                        url: dataUrl,
                        fromBgRemover: true,
                      },
                    });
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{copy.msSendToTimeline}</span>
              </button>
            )}

            <button
              type="button"
              onClick={openFolderPicker}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{items.length > 0 ? copy.addFolder : copy.selectFolder}</span>
            </button>

            <button
              type="button"
              onClick={handleExportZip}
              disabled={items.length === 0 || exportState.active}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {exportState.active ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Archive className="w-3.5 h-3.5" />
              )}
              <span>{exportState.active ? copy.exportingZip : copy.exportZip}</span>
            </button>
          </div>
        </div>

        {/* Studio Interior: Sidebar + Main Viewport */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <SidebarControls
            settings={settings}
            onChangeSettings={setSettings}
            zipConfig={zipConfig}
            onChangeZipConfig={setZipConfig}
            lang={lang}
            onChangeLang={onChangeLang}
            copy={copy}
          />

          <div className="flex-1 flex flex-col min-w-0 min-h-[480px] bg-slate-50">
            {items.length === 0 ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-full max-w-xl text-center space-y-5">
                  <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                    <Upload className="w-5 h-5" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xl font-bold tracking-tight text-slate-900 text-balance">
                      {copy.dropHeadline}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {copy.dropSubtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={openFolderPicker}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>{copy.selectFolder}</span>
                    </button>

                    <button
                      type="button"
                      onClick={openFilePicker}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>{copy.selectImages}</span>
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200/80 flex flex-col items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleLoadSamples}
                      disabled={isLoadingSamples}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isLoadingSamples ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Layers className="w-3.5 h-3.5" />
                      )}
                      <span>{isLoadingSamples ? copy.loadingSamples : copy.loadSamples}</span>
                    </button>
                    <p className="text-xs text-slate-400">{copy.dropHint}</p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {selectedItem && (
                  <BatchInspector
                    item={selectedItem}
                    settings={settings}
                    suffix={zipConfig.suffix}
                    onAddSeed={handleAddSeed}
                    onUndoSeed={handleUndoSeed}
                    onClearSeeds={handleClearSeeds}
                    onPickCustomColor={handlePickCustomColor}
                    onProcessedUpdate={handleProcessedUpdate}
                    copy={copy}
                  />
                )}

                <BatchQueue
                  items={items}
                  selectedId={selectedItem?.id ?? null}
                  onSelect={setSelectedId}
                  onRemove={handleRemoveItem}
                  onClearAll={handleClearAll}
                  onPickFolder={openFolderPicker}
                  onPickFiles={openFilePicker}
                  searchQuery={searchQuery}
                  onChangeSearch={setSearchQuery}
                  filter={queueFilter}
                  onChangeFilter={setQueueFilter}
                  copy={copy}
                />
              </>
            )}
          </div>
        </div>

        {/* Workspace Drag Overlay */}
        {isDraggingOver && (
          <div className="absolute inset-0 z-30 bg-blue-600/10 backdrop-blur-[1px] border-2 border-dashed border-blue-600 m-3 rounded-xl flex items-center justify-center pointer-events-none">
            <div className="bg-white border border-blue-200 rounded-xl px-6 py-4 shadow-md flex items-center gap-3 text-blue-700 font-semibold text-sm">
              <FolderOpen className="w-5 h-5" />
              <span>{copy.dropActiveOverlay}</span>
            </div>
          </div>
        )}

        {/* Export Modal */}
        <ExportModal
          state={exportState}
          folderName={zipConfig.folderName}
          onClose={() => setExportState(INITIAL_EXPORT_STATE)}
          copy={copy}
        />
      </div>
    );
  }
);
