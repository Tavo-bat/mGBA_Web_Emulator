import type { mGBAEmulator } from '@thenick775/mgba-wasm';
import type { RecentRomSummary, RomPlatform } from '../types/emulator';

const DB_NAME = 'mgba-rom-library';
const DB_VERSION = 1;
const ROMS_STORE = 'roms';
const STATE_THUMBS_STORE = 'stateThumbnails';
const MAX_RECENT_ROMS = 8;

const SUPPORTED_LIBRARY_EXTENSIONS = ['.gba', '.gbc', '.gb', '.zip'] as const;

interface StoredRomRecord extends RecentRomSummary {
  data: ArrayBuffer;
}

interface StoredStateThumbnail {
  key: string;
  romId: string;
  slot: number;
  dataUrl: string;
  savedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openLibraryDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB no disponible en este navegador.'));
  }

  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(ROMS_STORE)) {
          const romStore = db.createObjectStore(ROMS_STORE, { keyPath: 'id' });
          romStore.createIndex('lastPlayedAt', 'lastPlayedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STATE_THUMBS_STORE)) {
          const thumbStore = db.createObjectStore(STATE_THUMBS_STORE, { keyPath: 'key' });
          thumbStore.createIndex('romId', 'romId', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error || new Error('Error abriendo mgba-rom-library.'));
      };
    });
  }

  return dbPromise;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function detectRomPlatform(fileName: string): {
  extension: string;
  platform: RomPlatform;
} {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.gba')) return { extension: '.gba', platform: 'GBA' };
  if (lower.endsWith('.gbc')) return { extension: '.gbc', platform: 'GBC' };
  if (lower.endsWith('.gb')) return { extension: '.gb', platform: 'GB' };
  if (lower.endsWith('.zip')) return { extension: '.zip', platform: 'ZIP' };

  const dotIdx = lower.lastIndexOf('.');
  const extension = dotIdx >= 0 ? lower.slice(dotIdx) : '';
  return { extension, platform: 'GBA' };
}

export function isLibrarySupportedRom(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return SUPPORTED_LIBRARY_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function buildRomLibraryId(fileName: string, sizeBytes: number): string {
  return `${fileName.trim().toLowerCase()}__${sizeBytes}`;
}

function toSummary(record: StoredRomRecord): RecentRomSummary {
  return {
    id: record.id,
    fileName: record.fileName,
    title: record.title,
    extension: record.extension,
    platform: record.platform,
    sizeBytes: record.sizeBytes,
    sizeFormatted: record.sizeFormatted,
    lastPlayedAt: record.lastPlayedAt,
    thumbnail: record.thumbnail,
  };
}

export async function listRecentRoms(): Promise<RecentRomSummary[]> {
  try {
    const db = await openLibraryDb();
    return await new Promise<RecentRomSummary[]>((resolve, reject) => {
      const tx = db.transaction(ROMS_STORE, 'readonly');
      const store = tx.objectStore(ROMS_STORE);
      const req = store.getAll();

      req.onsuccess = () => {
        const records = (req.result as StoredRomRecord[]) || [];
        const summaries = records
          .map(toSummary)
          .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
        resolve(summaries);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('No se pudo leer la biblioteca de ROMs:', err);
    return [];
  }
}

export async function saveRomToLibrary(file: File): Promise<RecentRomSummary | null> {
  if (!isLibrarySupportedRom(file.name)) return null;

  try {
    const buffer = await file.arrayBuffer();
    const db = await openLibraryDb();
    const id = buildRomLibraryId(file.name, file.size);
    const { extension, platform } = detectRomPlatform(file.name);
    const title = file.name.replace(/\.[^.]+$/, '');
    const now = Date.now();

    return await new Promise<RecentRomSummary | null>((resolve, reject) => {
      const tx = db.transaction(ROMS_STORE, 'readwrite');
      const store = tx.objectStore(ROMS_STORE);
      const getReq = store.get(id);

      getReq.onsuccess = () => {
        const existing = getReq.result as StoredRomRecord | undefined;
        const record: StoredRomRecord = {
          id,
          fileName: file.name,
          title,
          extension,
          platform,
          sizeBytes: file.size,
          sizeFormatted: formatFileSize(file.size),
          lastPlayedAt: now,
          thumbnail: existing?.thumbnail,
          data: buffer,
        };

        const putReq = store.put(record);
        putReq.onsuccess = () => {
          // Prune oldest records if we exceed MAX_RECENT_ROMS
          const allReq = store.getAll();
          allReq.onsuccess = () => {
            const all = (allReq.result as StoredRomRecord[]) || [];
            if (all.length > MAX_RECENT_ROMS) {
              all.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
              const toDelete = all.slice(MAX_RECENT_ROMS);
              for (const stale of toDelete) {
                store.delete(stale.id);
              }
            }
            resolve(toSummary(record));
          };
          allReq.onerror = () => resolve(toSummary(record));
        };
        putReq.onerror = () => reject(putReq.error);
      };

      getReq.onerror = () => reject(getReq.error);
    });
  } catch (err) {
    console.warn('No se pudo guardar la ROM en IndexedDB:', err);
    return null;
  }
}

export async function getRecentRomFile(id: string): Promise<File | null> {
  try {
    const db = await openLibraryDb();
    return await new Promise<File | null>((resolve, reject) => {
      const tx = db.transaction(ROMS_STORE, 'readonly');
      const store = tx.objectStore(ROMS_STORE);
      const req = store.get(id);

      req.onsuccess = () => {
        const record = req.result as StoredRomRecord | undefined;
        if (!record || !record.data) {
          resolve(null);
          return;
        }
        resolve(new File([record.data], record.fileName, { type: 'application/octet-stream' }));
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Error recuperando ROM desde IndexedDB:', err);
    return null;
  }
}

export async function deleteRecentRom(id: string): Promise<void> {
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ROMS_STORE, 'readwrite');
      const store = tx.objectStore(ROMS_STORE);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Error eliminando ROM de la biblioteca:', err);
  }
}

export async function updateRomLibraryThumbnail(
  romIdOrFileName: string,
  dataUrl: string
): Promise<boolean> {
  if (!romIdOrFileName || !dataUrl) return false;
  try {
    const db = await openLibraryDb();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(ROMS_STORE, 'readwrite');
      const store = tx.objectStore(ROMS_STORE);
      const allReq = store.getAll();

      allReq.onsuccess = () => {
        const all = (allReq.result as StoredRomRecord[]) || [];
        const needle = romIdOrFileName.trim().toLowerCase();
        const match = all.find(
          (r) =>
            r.id === romIdOrFileName ||
            r.fileName.toLowerCase() === needle ||
            r.title.toLowerCase() === needle
        );
        if (!match) {
          resolve(false);
          return;
        }
        match.thumbnail = dataUrl;
        const putReq = store.put(match);
        putReq.onsuccess = () => resolve(true);
        putReq.onerror = () => resolve(false);
      };
      allReq.onerror = () => reject(allReq.error);
    });
  } catch (err) {
    console.warn('Error actualizando portada en biblioteca:', err);
    return false;
  }
}

export async function saveStateThumbnail(
  romId: string,
  slot: number,
  dataUrl: string
): Promise<void> {
  if (!romId || !dataUrl) return;
  const key = `${romId}__slot_${slot}`;
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STATE_THUMBS_STORE, 'readwrite');
      const store = tx.objectStore(STATE_THUMBS_STORE);
      const entry: StoredStateThumbnail = {
        key,
        romId,
        slot,
        dataUrl,
        savedAt: Date.now(),
      };
      const req = store.put(entry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Error guardando miniatura de ranura en IndexedDB:', err);
    // Respaldo liviano en localStorage
    try {
      localStorage.setItem(`mgba_thumb_${key}`, dataUrl);
    } catch {
      // Ignorar si excede cuota
    }
  }
}

export async function getStateThumbnailsForRom(
  romId: string
): Promise<Record<number, string>> {
  const result: Record<number, string> = {};
  if (!romId) return result;

  try {
    const db = await openLibraryDb();
    const entries = await new Promise<StoredStateThumbnail[]>((resolve, reject) => {
      const tx = db.transaction(STATE_THUMBS_STORE, 'readonly');
      const store = tx.objectStore(STATE_THUMBS_STORE);
      const index = store.index('romId');
      const req = index.getAll(romId);
      req.onsuccess = () => resolve((req.result as StoredStateThumbnail[]) || []);
      req.onerror = () => reject(req.error);
    });

    for (const item of entries) {
      if (item.dataUrl) {
        result[item.slot] = item.dataUrl;
      }
    }
  } catch (err) {
    console.warn('Error leyendo miniaturas de ranuras:', err);
    for (const slot of [1, 2, 3]) {
      const fallback = localStorage.getItem(`mgba_thumb_${romId}__slot_${slot}`);
      if (fallback) result[slot] = fallback;
    }
  }

  return result;
}

function encodeOffscreenThumbnail(canvas: HTMLCanvasElement): string | null {
  try {
    const webp = canvas.toDataURL('image/webp', 0.72);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch {
    // Fallback to JPEG
  }
  try {
    return canvas.toDataURL('image/jpeg', 0.75);
  } catch {
    return null;
  }
}

function computeFrameLuminanceStats(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { avgLuma: number; litRatio: number } {
  try {
    const data = ctx.getImageData(0, 0, w, h).data;
    let totalLuma = 0;
    let litPixels = 0;
    let sampled = 0;
    // Sample every 4th pixel for fast and accurate scene brightness estimation
    for (let i = 0; i < data.length; i += 16) {
      const a = data[i + 3];
      const luma = a < 10 ? 0 : 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      totalLuma += luma;
      if (luma >= 28) litPixels++;
      sampled++;
    }
    if (sampled === 0) return { avgLuma: 0, litRatio: 0 };
    return {
      avgLuma: totalLuma / sampled,
      litRatio: litPixels / sampled,
    };
  } catch {
    return { avgLuma: 255, litRatio: 1 };
  }
}

function isStatsAcceptable(
  stats: { avgLuma: number; litRatio: number },
  rejectDarkFrames: boolean
): boolean {
  if (rejectDarkFrames) {
    // Reject black loading/credit screens: require meaningful average brightness & lit area
    return stats.avgLuma >= 18 && stats.litRatio >= 0.08;
  }
  // For save-state previews, only reject completely empty/cleared WebGL frames
  return stats.avgLuma >= 4 || stats.litRatio >= 0.01;
}

function drawBlobToThumbnail(
  blob: Blob,
  targetWidth: number,
  targetHeight: number,
  rejectDarkFrames: boolean
): Promise<string | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const off = document.createElement('canvas');
        off.width = targetWidth;
        off.height = targetHeight;
        const ctx = off.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
        } else {
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const stats = computeFrameLuminanceStats(ctx, targetWidth, targetHeight);
          if (!isStatsAcceptable(stats, rejectDarkFrames)) {
            resolve(null);
          } else {
            resolve(encodeOffscreenThumbnail(off));
          }
        }
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Captura una miniatura ligera (~160×106 px WebP/JPEG) del juego actual.
 * Primero intenta capturar directo del <canvas>; si el contexto WebGL ya limpió el buffer,
 * usa un respaldo nativo con emulator.screenshot() y borra el archivo temporal del VFS.
 * Cuando `rejectDarkFrames` es true, descarta frames casi negros (ej. pantallas de carga o créditos).
 */
export async function captureEmulatorThumbnail(
  canvas: HTMLCanvasElement | null,
  emulator: mGBAEmulator | null,
  targetWidth = 160,
  targetHeight = 106,
  rejectDarkFrames = false
): Promise<string | null> {
  let canvasWasCleared = false;

  if (canvas && canvas.width > 0 && canvas.height > 0) {
    try {
      const off = document.createElement('canvas');
      off.width = targetWidth;
      off.height = targetHeight;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(canvas, 0, 0, targetWidth, targetHeight);
        const stats = computeFrameLuminanceStats(ctx, targetWidth, targetHeight);

        if (stats.avgLuma < 2 && stats.litRatio < 0.005) {
          // Probably an uncleared/swapped WebGL buffer — try native screenshot fallback
          canvasWasCleared = true;
        } else if (isStatsAcceptable(stats, rejectDarkFrames)) {
          const encoded = encodeOffscreenThumbnail(off);
          if (encoded) return encoded;
        } else {
          // Frame is genuinely too dark (boot/fade/credits screen): skip cover update
          return null;
        }
      }
    } catch {
      canvasWasCleared = true;
    }
  } else {
    canvasWasCleared = true;
  }

  if (canvasWasCleared && emulator) {
    try {
      const tempName = `__thumb_${Date.now()}.png`;
      const ok = emulator.screenshot(tempName);
      if (ok) {
        const paths = emulator.filePaths();
        const fullPath = `${paths.screenshotsPath}/${tempName}`;
        if (emulator.FS.analyzePath(fullPath).exists) {
          const bytes = emulator.FS.readFile(fullPath);
          try {
            emulator.FS.unlink(fullPath);
          } catch {
            // Non-critical temp file cleanup
          }
          const blob = new Blob([bytes], { type: 'image/png' });
          return await drawBlobToThumbnail(blob, targetWidth, targetHeight, rejectDarkFrames);
        }
      }
    } catch {
      // Ignore thumbnail capture errors
    }
  }

  return null;
}
