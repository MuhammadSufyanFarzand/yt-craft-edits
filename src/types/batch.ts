import { SeedPoint } from '../lib/bgRemover';

export interface BatchImageItem {
  id: string;
  file: File;
  name: string;
  relativePath: string;
  originalUrl: string;
  width: number;
  height: number;
  fileSize: number;
  /** Preview data URL (transparent thumbnail for queue filmstrip) */
  thumbUrl: string | null;
  removedPercent: number | null;
  /** Hex color that was keyed out for this image */
  detectedBgHex: string | null;
  /** User-clicked enclosed background pockets to flood-remove for this specific image */
  extraSeeds: SeedPoint[];
  error?: string;
}

export interface ZipExportConfig {
  folderName: string;
  suffix: string;
  preserveSubfolders: boolean;
}

export interface ExportProgressState {
  active: boolean;
  done: number;
  total: number;
  currentFile: string;
  completedBlob: Blob | null;
  completedFilename: string;
  completedCount: number;
  completedSizeBytes: number;
  error: string | null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
