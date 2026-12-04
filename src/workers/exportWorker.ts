import type { ExifData, ExportColorProfile } from '../types/app';
import { injectJpegMetadata } from '../utils/jpegMetadata';
import { injectPngDpi } from '../utils/pngMetadata';

export interface WorkerPhotoDrawRect {
  blobIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExportWorkerRequest {
  id: number;
  sourceBlobs: Blob[];
  overlayBitmap: ImageBitmap;
  sourceIccRaw: Uint8Array | null;
  targetW: number;
  targetH: number;
  photoRects: WorkerPhotoDrawRect[];
  paperBg: string;
  format: 'JPG' | 'PNG';
  quality: number;
  colorProfile: ExportColorProfile;
  printDpi: number;
  includeExif: boolean;
  exifData: ExifData;
  signatureText: string;
}

export type ExportWorkerResponse =
  | { id: number; ok: true; buffer: ArrayBuffer }
  | { id: number; ok: false; error: string };

function createWorkerCanvas(
  width: number,
  height: number,
  preferDisplayP3: boolean,
): { canvas: OffscreenCanvas; context: OffscreenCanvasRenderingContext2D; usedP3: boolean } {
  const canvas = new OffscreenCanvas(width, height);

  if (preferDisplayP3) {
    try {
      const ctx = canvas.getContext('2d', { colorSpace: 'display-p3' });
      if (ctx) {
        return { canvas, context: ctx, usedP3: true };
      }
    } catch {
      // Fallback cleanly to default sRGB OffscreenCanvas
    }
  }

  const srgbCtx = canvas.getContext('2d');
  if (!srgbCtx) {
    throw new Error('OffscreenCanvas 2D context unavailable.');
  }
  return { canvas, context: srgbCtx, usedP3: false };
}

self.onmessage = async (event: MessageEvent<ExportWorkerRequest>) => {
  const req = event.data;
  const decodedBitmaps: ImageBitmap[] = [];

  try {
    for (const blob of req.sourceBlobs) {
      const bmp = await createImageBitmap(blob);
      decodedBitmaps.push(bmp);
    }

    const preferP3 = req.colorProfile !== 'srgb';
    const { canvas, context, usedP3 } = createWorkerCanvas(req.targetW, req.targetH, preferP3);

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    context.fillStyle = req.paperBg;
    context.fillRect(0, 0, req.targetW, req.targetH);

    for (const rect of req.photoRects) {
      const photoBitmap = decodedBitmaps[rect.blobIndex];
      if (!photoBitmap) continue;
      context.drawImage(photoBitmap, rect.x, rect.y, rect.width, rect.height);
    }

    context.drawImage(req.overlayBitmap, 0, 0, req.targetW, req.targetH);

    const mimeType = req.format === 'PNG' ? 'image/png' : 'image/jpeg';
    const blob = await canvas.convertToBlob({ type: mimeType, quality: req.quality });
    const rawBytes = new Uint8Array(await blob.arrayBuffer());

    let finalBytes: Uint8Array;
    if (req.format === 'JPG') {
      const effectiveProfile: ExportColorProfile =
        req.colorProfile === 'adobe-rgb'
          ? 'adobe-rgb'
          : req.colorProfile === 'display-p3' && usedP3
            ? 'display-p3'
            : 'srgb';

      finalBytes = injectJpegMetadata(rawBytes, {
        exifData: req.exifData,
        signatureText: req.signatureText,
        includeExif: req.includeExif,
        colorProfile: effectiveProfile,
        sourceIccRaw: req.sourceIccRaw,
        dpi: req.printDpi,
      });
    } else {
      finalBytes = injectPngDpi(rawBytes, req.printDpi);
    }

    const outBuffer = finalBytes.buffer.slice(
      finalBytes.byteOffset,
      finalBytes.byteOffset + finalBytes.byteLength,
    ) as ArrayBuffer;

    const msg: ExportWorkerResponse = { id: req.id, ok: true, buffer: outBuffer };
    (self as unknown as { postMessage: (m: unknown, transfer: Transferable[]) => void }).postMessage(
      msg,
      [outBuffer],
    );
  } catch (err) {
    const msg: ExportWorkerResponse = {
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Worker export failed',
    };
    (self as unknown as { postMessage: (m: unknown) => void }).postMessage(msg);
  } finally {
    req.overlayBitmap.close();
    for (const bmp of decodedBitmaps) {
      bmp.close();
    }
  }
};
