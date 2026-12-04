import { PAPER_TONES } from '../data/mockData';
import type {
  ExifData,
  ExportColorProfile,
  ExportSettings,
  FramingRecipe,
  SpreadLayoutId,
  WorkspaceImage,
  WorkspaceItem,
} from '../types/app';
import type { ExportWorkerRequest, ExportWorkerResponse, WorkerPhotoDrawRect } from '../workers/exportWorker';
import { writeFileToDirectory, type FileSystemDirectoryHandleLike } from './directoryOutput';
import { sanitizeFileName } from './format';
import { extractJpegIccProfile } from './iccProfile';
import { loadImageElement } from './image';
import { injectJpegMetadata } from './jpegMetadata';
import { getLocalImageBlob } from './localImageStore';
import { buildOuterFrameSvgDataUrl, buildSpreadSvgDataUrl } from './overlay';
import { injectPngDpi } from './pngMetadata';
import { createZipBlob, type ZipEntryInput } from './zip';

interface RenderItemToBlobOptions {
  item: WorkspaceItem;
  exportSettings: ExportSettings;
  dirHandle?: FileSystemDirectoryHandleLike | null;
  signal?: AbortSignal;
}

let workerSeq = 0;

function mapQuality(quality: ExportSettings['quality']): number {
  if (quality === 'web') return 0.82;
  if (quality === 'standard') return 0.92;
  return 1.0;
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Export aborted', 'AbortError');
  }
}

async function resolveExportSource(image: WorkspaceImage) {
  if (image.objectUrl) {
    return {
      source: image.objectUrl,
      cleanup: null as (() => void) | null,
    };
  }

  const blob = await getLocalImageBlob(image.id);
  if (blob) {
    const objectUrl = URL.createObjectURL(blob);
    return {
      source: objectUrl,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  }

  return {
    source: image.persistedSrc ?? image.src,
    cleanup: null as (() => void) | null,
  };
}

async function resolveSourceBlob(image: WorkspaceImage): Promise<Blob> {
  const stored = await getLocalImageBlob(image.id);
  if (stored) {
    return stored;
  }

  const src = image.objectUrl ?? image.persistedSrc ?? image.src;
  const response = await fetch(src);
  return await response.blob();
}

async function extractSourceIccIfNeeded(
  blob: Blob,
  colorProfile: ExportColorProfile,
): Promise<Uint8Array | null> {
  if (colorProfile !== 'adobe-rgb') {
    return null;
  }
  try {
    const head = new Uint8Array(await blob.slice(0, 524288).arrayBuffer());
    const extracted = extractJpegIccProfile(head);
    if (extracted && /Adobe/i.test(extracted.name)) {
      return extracted.rawProfile;
    }
  } catch {
    // Ignore ICC extraction failures cleanly and fall back to embedded Adobe RGB v2 profile
  }
  return null;
}

async function rasterizeSvgToImage(
  svgDataUrl: string,
  width: number,
  height: number,
): Promise<{ element: HTMLImageElement; bitmap: ImageBitmap | null }> {
  const element = await loadImageElement(svgDataUrl);
  if (typeof createImageBitmap === 'function') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(element, 0, 0, width, height);
        const bitmap = await createImageBitmap(canvas);
        return { element, bitmap };
      }
    } catch {
      // Fallback to element draw on main thread
    }
  }
  return { element, bitmap: null };
}

function createExportCanvas(width: number, height: number, preferDisplayP3: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  if (preferDisplayP3) {
    try {
      const p3Context = canvas.getContext('2d', { colorSpace: 'display-p3' });
      if (p3Context) {
        return { canvas, context: p3Context, isDisplayP3: true };
      }
    } catch {
      // Fallback to sRGB if browser doesn't support display-p3 canvas context
    }
  }

  const srgbContext = canvas.getContext('2d');
  if (!srgbContext) {
    throw new Error('Canvas 2D context unavailable.');
  }
  return { canvas, context: srgbContext, isDisplayP3: false };
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatOutputFileName(
  item: WorkspaceItem,
  index: number,
  exportSettings: ExportSettings,
  isSingle: boolean,
): string {
  const ext = exportSettings.format.toLowerCase();
  if (isSingle) {
    return `${sanitizeFileName(exportSettings.fileName)}.${ext}`;
  }

  const base = sanitizeFileName(item.image.name);
  const seq = String(index + 1).padStart(2, '0');

  switch (exportSettings.batchNaming) {
    case 'index_original':
      return `${seq}_${base}.${ext}`;
    case 'prefix_index': {
      const prefix = sanitizeFileName(exportSettings.batchPrefix || 'series');
      return `${prefix}_${seq}.${ext}`;
    }
    case 'original_framed':
    default:
      return `${base}_framed.${ext}`;
  }
}

async function runWorkerPipeline(
  payload: Omit<ExportWorkerRequest, 'id'>,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  throwIfAborted(signal);

  return await new Promise<Uint8Array>((resolve, reject) => {
    const worker = new Worker(new URL('../workers/exportWorker.ts', import.meta.url), {
      type: 'module',
    });
    const reqId = ++workerSeq;

    const cleanup = () => {
      signal?.removeEventListener('abort', handleAbort);
      worker.terminate();
    };

    const handleAbort = () => {
      cleanup();
      reject(new DOMException('Export aborted', 'AbortError'));
    };

    signal?.addEventListener('abort', handleAbort, { once: true });

    worker.onmessage = (e: MessageEvent<ExportWorkerResponse>) => {
      if (e.data.id !== reqId) return;
      cleanup();
      if (e.data.ok === true) {
        resolve(new Uint8Array(e.data.buffer));
      } else {
        reject(new Error('error' in e.data ? e.data.error : 'Export worker error'));
      }
    };

    worker.onerror = (err) => {
      cleanup();
      reject(new Error(err.message || 'Export worker failed'));
    };

    const fullReq: ExportWorkerRequest = { id: reqId, ...payload };
    worker.postMessage(fullReq, [payload.overlayBitmap]);
  });
}

async function renderCompositeBytes(opts: {
  images: WorkspaceImage[];
  photoRects: WorkerPhotoDrawRect[];
  overlaySvgDataUrl: string;
  targetW: number;
  targetH: number;
  paperBg: string;
  exifData: ExifData;
  signatureText: string;
  exportSettings: ExportSettings;
  signal?: AbortSignal;
}): Promise<Uint8Array> {
  throwIfAborted(opts.signal);

  const canUseWorker =
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap !== 'undefined';

  const sourceBlobs = await Promise.all(opts.images.map((img) => resolveSourceBlob(img)));
  throwIfAborted(opts.signal);

  const sourceIccRaw = sourceBlobs[0]
    ? await extractSourceIccIfNeeded(sourceBlobs[0], opts.exportSettings.colorProfile)
    : null;

  const { element: overlayImage, bitmap: overlayBitmap } = await rasterizeSvgToImage(
    opts.overlaySvgDataUrl,
    opts.targetW,
    opts.targetH,
  );
  throwIfAborted(opts.signal);

  if (canUseWorker && overlayBitmap) {
    try {
      return await runWorkerPipeline(
        {
          sourceBlobs,
          overlayBitmap,
          sourceIccRaw,
          targetW: opts.targetW,
          targetH: opts.targetH,
          photoRects: opts.photoRects,
          paperBg: opts.paperBg,
          format: opts.exportSettings.format,
          quality: mapQuality(opts.exportSettings.quality),
          colorProfile: opts.exportSettings.colorProfile,
          printDpi: opts.exportSettings.printDpi,
          includeExif: opts.exportSettings.metadataPolicy === 'keep-copyright-strip-gps',
          exifData: opts.exifData,
          signatureText: opts.signatureText,
        },
        opts.signal,
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      // Fall through cleanly to main-thread Canvas if worker fails
    }
  } else if (overlayBitmap) {
    overlayBitmap.close();
  }

  // Fallback main-thread HTMLCanvasElement pipeline
  const cleanups: Array<() => void> = [];
  try {
    const resolved = await Promise.all(opts.images.map((img) => resolveExportSource(img)));
    resolved.forEach((entry) => {
      if (entry.cleanup) cleanups.push(entry.cleanup);
    });
    const baseImages = await Promise.all(resolved.map((entry) => loadImageElement(entry.source)));
    throwIfAborted(opts.signal);

    const preferP3 = opts.exportSettings.colorProfile !== 'srgb';
    const { canvas, context, isDisplayP3 } = createExportCanvas(opts.targetW, opts.targetH, preferP3);

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.fillStyle = opts.paperBg;
    context.fillRect(0, 0, opts.targetW, opts.targetH);

    for (const rect of opts.photoRects) {
      const img = baseImages[rect.blobIndex];
      if (!img) continue;
      context.drawImage(img, rect.x, rect.y, rect.width, rect.height);
    }

    context.drawImage(overlayImage, 0, 0, opts.targetW, opts.targetH);

    const mimeType = opts.exportSettings.format === 'PNG' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, mimeType, mapQuality(opts.exportSettings.quality));
    });

    if (!blob) {
      throw new Error('Failed to encode export image.');
    }

    const rawBytes = new Uint8Array(await blob.arrayBuffer());
    if (opts.exportSettings.format === 'JPG') {
      const effectiveProfile: ExportColorProfile =
        opts.exportSettings.colorProfile === 'adobe-rgb'
          ? 'adobe-rgb'
          : opts.exportSettings.colorProfile === 'display-p3' && isDisplayP3
            ? 'display-p3'
            : 'srgb';

      return injectJpegMetadata(rawBytes, {
        exifData: opts.exifData,
        signatureText: opts.signatureText,
        includeExif: opts.exportSettings.metadataPolicy === 'keep-copyright-strip-gps',
        colorProfile: effectiveProfile,
        sourceIccRaw,
        dpi: opts.exportSettings.printDpi,
      });
    }

    return injectPngDpi(rawBytes, opts.exportSettings.printDpi);
  } finally {
    cleanups.forEach((fn) => fn());
  }
}

async function getNaturalDimensions(image: WorkspaceImage): Promise<{ width: number; height: number }> {
  if (image.width && image.height) {
    return { width: image.width, height: image.height };
  }
  const { source, cleanup } = await resolveExportSource(image);
  try {
    const el = await loadImageElement(source);
    return { width: el.naturalWidth || 1600, height: el.naturalHeight || 1066 };
  } finally {
    cleanup?.();
  }
}

async function renderFramedBytes({
  image,
  exifData,
  recipe,
  exportSettings,
  signal,
}: {
  image: WorkspaceImage;
  exifData: ExifData;
  recipe: FramingRecipe;
  exportSettings: ExportSettings;
  signal?: AbortSignal;
}): Promise<Uint8Array> {
  const { width: naturalW, height: naturalH } = await getNaturalDimensions(image);
  throwIfAborted(signal);

  const { dataUrl: overlayUrl, layout } = buildOuterFrameSvgDataUrl({
    sourceWidth: naturalW,
    sourceHeight: naturalH,
    exifData,
    recipe,
    excludePhoto: true,
  });

  let targetW = layout.canvasWidth;
  let targetH = layout.canvasHeight;
  let scale = 1;
  if (exportSettings.maxEdge !== 'original') {
    const limit = Number(exportSettings.maxEdge);
    const longEdge = Math.max(layout.canvasWidth, layout.canvasHeight);
    if (longEdge > limit) {
      scale = limit / longEdge;
      targetW = Math.max(1, Math.round(layout.canvasWidth * scale));
      targetH = Math.max(1, Math.round(layout.canvasHeight * scale));
    }
  }

  return await renderCompositeBytes({
    images: [image],
    photoRects: [
      {
        blobIndex: 0,
        x: Math.round(layout.photoX * scale),
        y: Math.round(layout.photoY * scale),
        width: Math.round(layout.photoWidth * scale),
        height: Math.round(layout.photoHeight * scale),
      },
    ],
    overlaySvgDataUrl: overlayUrl,
    targetW,
    targetH,
    paperBg: PAPER_TONES[recipe.paperTone].paperBg,
    exifData,
    signatureText: recipe.signatureText,
    exportSettings,
    signal,
  });
}

async function deliverBytes(
  bytes: Uint8Array,
  fileName: string,
  mimeType: string,
  dirHandle?: FileSystemDirectoryHandleLike | null,
) {
  if (dirHandle) {
    await writeFileToDirectory(dirHandle, fileName, bytes);
    return { writtenToDirectory: true };
  }
  const bufferCopy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  triggerDownload(new Blob([bufferCopy], { type: mimeType }), fileName);
  return { writtenToDirectory: false };
}

export async function exportSingleItem({
  item,
  exportSettings,
  dirHandle,
  signal,
}: RenderItemToBlobOptions) {
  const fileName = formatOutputFileName(item, 0, exportSettings, true);
  const bytes = await renderFramedBytes({
    image: item.image,
    exifData: item.exifData,
    recipe: item.recipe,
    exportSettings,
    signal,
  });

  const mimeType = exportSettings.format === 'PNG' ? 'image/png' : 'image/jpeg';
  const { writtenToDirectory } = await deliverBytes(bytes, fileName, mimeType, dirHandle);
  return { fileName, writtenToDirectory };
}

export async function exportSpread({
  items,
  layoutId,
  recipe,
  exportSettings,
  dirHandle,
  signal,
}: {
  items: WorkspaceItem[];
  layoutId: SpreadLayoutId;
  recipe: FramingRecipe;
  exportSettings: ExportSettings;
  dirHandle?: FileSystemDirectoryHandleLike | null;
  signal?: AbortSignal;
}) {
  if (!items.length) {
    throw new Error('No spread items selected.');
  }

  const dims = await Promise.all(items.map((entry) => getNaturalDimensions(entry.image)));
  throwIfAborted(signal);

  const { dataUrl: overlayUrl, layout } = buildSpreadSvgDataUrl({
    items,
    sourceDimensions: dims,
    layoutId,
    recipe,
    excludePhoto: true,
  });

  let targetW = layout.canvasWidth;
  let targetH = layout.canvasHeight;
  let scale = 1;
  if (exportSettings.maxEdge !== 'original') {
    const limit = Number(exportSettings.maxEdge);
    const longEdge = Math.max(layout.canvasWidth, layout.canvasHeight);
    if (longEdge > limit) {
      scale = limit / longEdge;
      targetW = Math.max(1, Math.round(layout.canvasWidth * scale));
      targetH = Math.max(1, Math.round(layout.canvasHeight * scale));
    }
  }

  const bytes = await renderCompositeBytes({
    images: items.map((entry) => entry.image),
    photoRects: layout.slots.map((slot) => ({
      blobIndex: slot.sourceIndex,
      x: Math.round(slot.x * scale),
      y: Math.round(slot.y * scale),
      width: Math.round(slot.width * scale),
      height: Math.round(slot.height * scale),
    })),
    overlaySvgDataUrl: overlayUrl,
    targetW,
    targetH,
    paperBg: PAPER_TONES[recipe.paperTone].paperBg,
    exifData: items[0].exifData,
    signatureText: recipe.signatureText,
    exportSettings,
    signal,
  });

  const ext = exportSettings.format.toLowerCase();
  const leadStem = sanitizeFileName(items[0].image.name);
  const fileName = `${leadStem}_spread.${ext}`;
  const mimeType = exportSettings.format === 'PNG' ? 'image/png' : 'image/jpeg';
  const { writtenToDirectory } = await deliverBytes(bytes, fileName, mimeType, dirHandle);
  return { fileName, writtenToDirectory };
}

export async function exportBatchZip({
  items,
  exportSettings,
  dirHandle,
  onProgress,
  signal,
}: {
  items: WorkspaceItem[];
  exportSettings: ExportSettings;
  dirHandle?: FileSystemDirectoryHandleLike | null;
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
}) {
  if (items.length === 1) {
    onProgress?.(0, 1);
    const result = await exportSingleItem({ item: items[0], exportSettings, dirHandle, signal });
    onProgress?.(1, 1);
    return {
      fileName: result.fileName,
      count: 1,
      writtenToDirectory: result.writtenToDirectory,
    };
  }

  const writeToFolder = Boolean(dirHandle && exportSettings.deliveryMode === 'directory');
  const entries: ZipEntryInput[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < items.length; i += 1) {
    throwIfAborted(signal);
    const item = items[i];
    let fileName = formatOutputFileName(item, i, exportSettings, false);

    if (usedNames.has(fileName)) {
      const dot = fileName.lastIndexOf('.');
      const stem = dot >= 0 ? fileName.slice(0, dot) : fileName;
      const ext = dot >= 0 ? fileName.slice(dot) : '';
      fileName = `${stem}_${i + 1}${ext}`;
    }
    usedNames.add(fileName);

    const bytes = await renderFramedBytes({
      image: item.image,
      exifData: item.exifData,
      recipe: item.recipe,
      exportSettings,
      signal,
    });

    if (writeToFolder && dirHandle) {
      await writeFileToDirectory(dirHandle, fileName, bytes);
    } else {
      entries.push({ name: fileName, data: bytes });
    }
    onProgress?.(i + 1, items.length);
  }

  if (writeToFolder && dirHandle) {
    return { fileName: dirHandle.name, count: items.length, writtenToDirectory: true };
  }

  const zipName = `${sanitizeFileName(exportSettings.batchPrefix || 'shunyin_series')}.zip`;
  const zipBlob = createZipBlob(entries);
  triggerDownload(zipBlob, zipName);
  return { fileName: zipName, count: entries.length, writtenToDirectory: false };
}
