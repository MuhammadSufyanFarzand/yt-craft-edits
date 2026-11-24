/**
 * Standards-compliant zero-dependency PKZIP builder (STORE method 0).
 * PNG files are already DEFLATE-compressed, so STORE yields fast, lossless,
 * universally compatible ZIP archives with UTF-8 paths and proper directory entries.
 */

export interface ZipEntry {
  path: string;
  data: Uint8Array;
  modified?: Date;
}

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

function sanitizeZipPath(raw: string): string {
  return raw
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .join('/');
}

export function createZipBlob(rawEntries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const now = new Date();
  const seenDirs = new Set<string>();
  const usedPaths = new Set<string>();

  interface PreparedEntry {
    nameBytes: Uint8Array;
    data: Uint8Array;
    crc: number;
    dosTime: number;
    dosDate: number;
    isDir: boolean;
    localHeaderOffset: number;
  }

  const entries: PreparedEntry[] = [];

  const ensureParentDirs = (filePath: string, modDate: Date) => {
    const parts = filePath.split('/');
    let accum = '';
    for (let i = 0; i < parts.length - 1; i++) {
      accum += `${parts[i]}/`;
      if (!seenDirs.has(accum)) {
        seenDirs.add(accum);
        const { dosTime, dosDate } = toDosTimeDate(modDate);
        entries.push({
          nameBytes: encoder.encode(accum),
          data: new Uint8Array(0),
          crc: 0,
          dosTime,
          dosDate,
          isDir: true,
          localHeaderOffset: 0,
        });
      }
    }
  };

  for (const item of rawEntries) {
    let cleanPath = sanitizeZipPath(item.path);
    if (!cleanPath) continue;

    // Deduplicate colliding paths gracefully (e.g. image.png -> image_2.png)
    if (usedPaths.has(cleanPath.toLowerCase())) {
      const dotIdx = cleanPath.lastIndexOf('.');
      const base = dotIdx > 0 ? cleanPath.slice(0, dotIdx) : cleanPath;
      const ext = dotIdx > 0 ? cleanPath.slice(dotIdx) : '';
      let counter = 2;
      while (usedPaths.has(`${base}_${counter}${ext}`.toLowerCase())) {
        counter++;
      }
      cleanPath = `${base}_${counter}${ext}`;
    }
    usedPaths.add(cleanPath.toLowerCase());

    const modDate = item.modified ?? now;
    ensureParentDirs(cleanPath, modDate);

    const { dosTime, dosDate } = toDosTimeDate(modDate);
    entries.push({
      nameBytes: encoder.encode(cleanPath),
      data: item.data,
      crc: crc32(item.data),
      dosTime,
      dosDate,
      isDir: false,
      localHeaderOffset: 0,
    });
  }

  const localParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    entry.localHeaderOffset = offset;
    const header = new Uint8Array(30 + entry.nameBytes.length);
    const view = new DataView(header.buffer);

    view.setUint32(0, 0x04034b50, true); // Local file header signature
    view.setUint16(4, 20, true); // Version needed (2.0)
    view.setUint16(6, 0x0800, true); // General purpose bit flag (UTF-8)
    view.setUint16(8, 0, true); // Compression method: 0 = STORE
    view.setUint16(10, entry.dosTime, true);
    view.setUint16(12, entry.dosDate, true);
    view.setUint32(14, entry.crc, true);
    view.setUint32(18, entry.data.length, true); // Compressed size
    view.setUint32(22, entry.data.length, true); // Uncompressed size
    view.setUint16(26, entry.nameBytes.length, true);
    view.setUint16(28, 0, true); // Extra field length
    header.set(entry.nameBytes, 30);

    localParts.push(header);
    offset += header.length;

    if (entry.data.length > 0) {
      localParts.push(entry.data);
      offset += entry.data.length;
    }
  }

  const centralDirectoryStart = offset;
  const centralParts: Uint8Array[] = [];
  let centralDirectorySize = 0;

  for (const entry of entries) {
    const cd = new Uint8Array(46 + entry.nameBytes.length);
    const view = new DataView(cd.buffer);

    view.setUint32(0, 0x02014b50, true); // Central directory header signature
    view.setUint16(4, 20, true); // Version made by
    view.setUint16(6, 20, true); // Version needed
    view.setUint16(8, 0x0800, true); // UTF-8 flag
    view.setUint16(10, 0, true); // STORE
    view.setUint16(12, entry.dosTime, true);
    view.setUint16(14, entry.dosDate, true);
    view.setUint32(16, entry.crc, true);
    view.setUint32(20, entry.data.length, true);
    view.setUint32(24, entry.data.length, true);
    view.setUint16(28, entry.nameBytes.length, true);
    view.setUint16(30, 0, true); // Extra length
    view.setUint16(32, 0, true); // Comment length
    view.setUint16(34, 0, true); // Disk number start
    view.setUint16(36, 0, true); // Internal attrs
    view.setUint32(38, entry.isDir ? 0x10 : 0x20, true); // External attrs (DOS dir / archive)
    view.setUint32(42, entry.localHeaderOffset, true);
    cd.set(entry.nameBytes, 46);

    centralParts.push(cd);
    centralDirectorySize += cd.length;
  }

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true); // EOCD signature
  eocdView.setUint16(4, 0, true); // Disk number
  eocdView.setUint16(6, 0, true); // Disk with CD
  eocdView.setUint16(8, entries.length, true);
  eocdView.setUint16(10, entries.length, true);
  eocdView.setUint32(12, centralDirectorySize, true);
  eocdView.setUint32(16, centralDirectoryStart, true);
  eocdView.setUint16(20, 0, true); // Comment length

  const totalLength = offset + centralDirectorySize + eocd.length;
  const archive = new Uint8Array(new ArrayBuffer(totalLength));
  let writePos = 0;
  for (const part of localParts) {
    archive.set(part, writePos);
    writePos += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, writePos);
    writePos += part.length;
  }
  archive.set(eocd, writePos);

  return new Blob([archive], {
    type: 'application/zip',
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
