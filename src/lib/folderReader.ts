/**
 * Reads bulk image files from both standard file inputs, webkitdirectory folder pickers,
 * and recursive Drag-and-Drop folder drops (webkitGetAsEntry).
 */

export interface DiscoveredImageFile {
  file: File;
  relativePath: string;
}

const IMAGE_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'bmp',
  'gif',
  'svg',
  'avif',
]);

export function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  const dot = file.name.lastIndexOf('.');
  if (dot < 0) return false;
  const ext = file.name.slice(dot + 1).toLowerCase();
  return IMAGE_EXTENSIONS.has(ext);
}

export function extractFilesFromInput(fileList: FileList | null): DiscoveredImageFile[] {
  if (!fileList || fileList.length === 0) return [];
  const results: DiscoveredImageFile[] = [];
  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    if (!isSupportedImageFile(file)) continue;
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
    results.push({
      file,
      relativePath: rel && rel.trim().length > 0 ? rel : file.name,
    });
  }
  return results.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

interface WebkitFileEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath?: string;
  file?: (success: (file: File) => void, error?: (err: unknown) => void) => void;
  createReader?: () => {
    readEntries: (
      success: (entries: WebkitFileEntry[]) => void,
      error?: (err: unknown) => void
    ) => void;
  };
}

function readAllDirectoryEntries(entry: WebkitFileEntry): Promise<WebkitFileEntry[]> {
  return new Promise((resolve) => {
    if (!entry.createReader) {
      resolve([]);
      return;
    }
    const reader = entry.createReader();
    const collected: WebkitFileEntry[] = [];

    const readBatch = () => {
      reader.readEntries(
        (batch) => {
          if (!batch || batch.length === 0) {
            resolve(collected);
          } else {
            collected.push(...batch);
            readBatch();
          }
        },
        () => resolve(collected)
      );
    };
    readBatch();
  });
}

function entryToFile(entry: WebkitFileEntry): Promise<File | null> {
  return new Promise((resolve) => {
    if (!entry.file) {
      resolve(null);
      return;
    }
    entry.file(
      (file) => resolve(file),
      () => resolve(null)
    );
  });
}

async function traverseEntry(
  entry: WebkitFileEntry,
  prefix: string,
  out: DiscoveredImageFile[]
): Promise<void> {
  if (entry.isFile) {
    const file = await entryToFile(entry);
    if (file && isSupportedImageFile(file)) {
      const rel = prefix ? `${prefix}/${file.name}` : file.name;
      out.push({ file, relativePath: rel });
    }
    return;
  }

  if (entry.isDirectory) {
    const children = await readAllDirectoryEntries(entry);
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    for (const child of children) {
      await traverseEntry(child, nextPrefix, out);
    }
  }
}

export async function extractFilesFromDrop(
  dataTransfer: DataTransfer
): Promise<DiscoveredImageFile[]> {
  const results: DiscoveredImageFile[] = [];
  const items = dataTransfer.items;

  if (items && items.length > 0) {
    const entries: WebkitFileEntry[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i] as DataTransferItem & {
        webkitGetAsEntry?: () => WebkitFileEntry | null;
      };
      if (item.webkitGetAsEntry) {
        const entry = item.webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
    }

    if (entries.length > 0) {
      for (const entry of entries) {
        await traverseEntry(entry, '', results);
      }
      return results.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
    }
  }

  return extractFilesFromInput(dataTransfer.files);
}

/** Converts any filename into a .png output filename with optional suffix */
export function buildOutputPngPath(
  relativePath: string,
  zipFolderName: string,
  suffix: string,
  preserveSubfolders: boolean
): string {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = normalized.split('/');
  const rawName = parts.pop() || 'image.png';

  const dotIdx = rawName.lastIndexOf('.');
  const baseName = dotIdx > 0 ? rawName.slice(0, dotIdx) : rawName;
  const cleanSuffix = suffix.trim();
  const outFileName = `${baseName}${cleanSuffix}.png`;

  const cleanRoot = zipFolderName
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/^-+|-+$/g, '');

  const folderParts: string[] = [];
  if (cleanRoot) folderParts.push(cleanRoot);

  if (preserveSubfolders && parts.length > 0) {
    // If user uploaded a single folder, skip redundant top folder if it matches cleanRoot
    const subParts =
      cleanRoot && parts[0].toLowerCase() === cleanRoot.toLowerCase()
        ? parts.slice(1)
        : parts;
    folderParts.push(...subParts);
  }

  folderParts.push(outFileName);
  return folderParts.join('/');
}
