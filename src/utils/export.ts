import { PAPER_TONES } from '../data/mockData';
import type { ExifData, ExportSettings, FramingRecipe, WorkspaceImage, WorkspaceItem } from '../types/app';
import { sanitizeFileName } from './format';
import { loadImageElement } from './image';
import { injectJpegMetadata } from './jpegMetadata';
import { getLocalImageBlob } from './localImageStore';
import { buildOuterFrameSvgDataUrl } from './overlay';
import { createZipBlob, type ZipEntryInput } from './zip';

interface RenderItemToBlobOptions {
  item: WorkspaceItem;
  exportSettings: ExportSettings;
  outputName: string;
}

function mapQuality(quality: ExportSettings['quality']): number {
  if (quality === 'web') return 0.82;
  if (quality === 'standard') return 0.92;
  return 1.0;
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

async function renderFramedBytes({
  image,
  exifData,
  recipe,
  exportSettings,
}: {
  image: WorkspaceImage;
  exifData: ExifData;
  recipe: FramingRecipe;
  exportSettings: ExportSettings;
}): Promise<Uint8Array> {
  const { source, cleanup } = await resolveExportSource(image);

  try {
    const baseImage = await loadImageElement(source);
    const naturalW = baseImage.naturalWidth || image.width || 1600;
    const naturalH = baseImage.naturalHeight || image.height || 1066;

    const { dataUrl: overlayUrl, layout } = buildOuterFrameSvgDataUrl({
      sourceWidth: naturalW,
      sourceHeight: naturalH,
      exifData,
      recipe,
      excludePhoto: true,
    });

    const overlayImage = await loadImageElement(overlayUrl);

    // Optional long-edge downscale to protect against aggressive social media re-compression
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

    const preferP3 = exportSettings.colorProfile === 'display-p3';
    const { canvas, context, isDisplayP3 } = createExportCanvas(targetW, targetH, preferP3);
    const palette = PAPER_TONES[recipe.paperTone];

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    // Fill archival paper ground first
    context.fillStyle = palette.paperBg;
    context.fillRect(0, 0, targetW, targetH);

    // Draw original full-resolution photograph directly (never embedded inside SVG data URL!)
    context.drawImage(
      baseImage,
      Math.round(layout.photoX * scale),
      Math.round(layout.photoY * scale),
      Math.round(layout.photoWidth * scale),
      Math.round(layout.photoHeight * scale),
    );

    // Composite pure outer-frame vector artwork & typography
    context.drawImage(overlayImage, 0, 0, targetW, targetH);

    const mimeType = exportSettings.format === 'PNG' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, mimeType, mapQuality(exportSettings.quality));
    });

    if (!blob) {
      throw new Error('Failed to encode export image.');
    }

    const rawBytes = new Uint8Array(await blob.arrayBuffer());

    if (exportSettings.format === 'JPG') {
      return injectJpegMetadata(rawBytes, {
        exifData,
        signatureText: recipe.signatureText,
        includeExif: exportSettings.metadataPolicy === 'keep-copyright-strip-gps',
        includeDisplayP3Icc: isDisplayP3,
      });
    }

    return rawBytes;
  } finally {
    cleanup?.();
  }
}

export async function exportSingleItem({ item, exportSettings }: Omit<RenderItemToBlobOptions, 'outputName'>) {
  const fileName = formatOutputFileName(item, 0, exportSettings, true);
  const bytes = await renderFramedBytes({
    image: item.image,
    exifData: item.exifData,
    recipe: item.recipe,
    exportSettings,
  });

  const mimeType = exportSettings.format === 'PNG' ? 'image/png' : 'image/jpeg';
  const bufferCopy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  triggerDownload(new Blob([bufferCopy], { type: mimeType }), fileName);
  return { fileName };
}

export async function exportBatchZip({
  items,
  exportSettings,
  onProgress,
}: {
  items: WorkspaceItem[];
  exportSettings: ExportSettings;
  onProgress?: (done: number, total: number) => void;
}) {
  if (items.length === 1) {
    onProgress?.(0, 1);
    const result = await exportSingleItem({ item: items[0], exportSettings });
    onProgress?.(1, 1);
    return { fileName: result.fileName, count: 1 };
  }

  const entries: ZipEntryInput[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    let fileName = formatOutputFileName(item, i, exportSettings, false);

    // Deduplicate identical names inside ZIP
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
    });

    entries.push({ name: fileName, data: bytes });
    onProgress?.(i + 1, items.length);
  }

  const zipName = `${sanitizeFileName(exportSettings.batchPrefix || 'shunyin_series')}.zip`;
  const zipBlob = createZipBlob(entries);
  triggerDownload(zipBlob, zipName);
  return { fileName: zipName, count: entries.length };
}
