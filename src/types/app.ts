import type { TranslationKey } from '../i18n/translations';

export type Language = 'en' | 'zh';

export type Theme =
  | 'dark'
  | 'light'
  | 'ember'
  | 'sage'
  | 'indigo'
  | 'mono'
  | 'rose'
  | 'ocean'
  | 'sunset'
  | 'night'
  | 'moss';

export type StageBackdrop = 'carbon' | 'gray18' | 'gallery' | 'halftone';

export type WorkbenchViewMode = 'single' | 'grid' | 'carousel' | 'spread';

export type SpreadLayoutId = 'diptych-equal' | 'diptych-lead' | 'triptych-strip' | 'book-spread';

export type StyleId =
  | 'minimal-white-footer'
  | 'editorial-folio'
  | 'film-border'
  | 'portrait-gallery-card'
  | 'white-footer-brand'
  | 'minimal-black-frame'
  | 'polaroid-style';

export type AspectRatioPreset =
  | 'original'
  | '3:4'
  | '4:5'
  | '1:1'
  | '16:9'
  | 'a4'
  | 'a3'
  | '8x10'
  | '4x6';

export type VerticalBias = 'center' | 'gallery';

export type MarginScale = 'compact' | 'standard' | 'gallery';

export type HalftoneShape =
  | 'round'
  | 'line'
  | 'square'
  | 'plus'
  | 'ring'
  | 'bayer'
  | 'diamond'
  | 'triangle';

export type PaperTexture = 'solid' | 'halftone-fine' | 'halftone-wave';

export type PaperTone =
  | 'pure-white'
  | 'warm-cotton'
  | 'cool-gray'
  | 'deep-charcoal'
  | 'obsidian'
  | 'ember-halftone'
  | 'sage-screen'
  | 'indigo-grid'
  | 'mono-plus'
  | 'rose-ring'
  | 'ocean-dither'
  | 'sunset-diamond'
  | 'night-halftone'
  | 'moss-triangle';

export type FrameFontFamily = 'sans' | 'serif' | 'mono';

export interface VisibleExifFields {
  cameraBody: boolean;
  lens: boolean;
  focalLength: boolean;
  exposure: boolean;
  captureDate: boolean;
  signature: boolean;
  brandEmblem: boolean;
}

export interface FramingRecipe {
  styleId: StyleId;
  aspectRatio: AspectRatioPreset;
  verticalBias: VerticalBias;
  marginScale: MarginScale;
  paperTone: PaperTone;
  paperTexture: PaperTexture;
  fontFamily: FrameFontFamily;
  visibleFields: VisibleExifFields;
  signatureText: string;
  signatureMarkDataUrl?: string;
}

export interface SavedRecipe {
  id: string;
  name: string;
  createdAt: string;
  recipe: FramingRecipe;
}

export interface ExifData {
  cameraBody: string;
  watermarkTitle?: string;
  lens: string;
  focalLength: string;
  aperture: string;
  shutter: string;
  iso: string;
  captureDate: string;
  colorSpace: string;
  bitDepth: string;
  metering: string;
  fileSize: string;
  focusMode: string;
  resolution: string;
}

export interface StyleTemplate {
  id: StyleId;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  shortcutKey: '1' | '2' | '3' | '4' | '5' | '6' | '7';
}

export type ExportScope = 'current' | 'all';
export type BatchNamingRule = 'original_framed' | 'index_original' | 'prefix_index';
export type ExportMaxEdge = 'original' | '4096' | '2048';
export type ExportColorProfile = 'display-p3' | 'adobe-rgb' | 'srgb';
export type ExportMetadataPolicy = 'keep-copyright-strip-gps' | 'strip-all';
export type ExportPrintDpi = 72 | 300;
export type ExportDeliveryMode = 'download' | 'directory';

export interface ExportSettings {
  scope: ExportScope;
  fileName: string;
  batchNaming: BatchNamingRule;
  batchPrefix: string;
  format: 'JPG' | 'PNG';
  quality: 'web' | 'standard' | 'max';
  maxEdge: ExportMaxEdge;
  colorProfile: ExportColorProfile;
  metadataPolicy: ExportMetadataPolicy;
  printDpi: ExportPrintDpi;
  deliveryMode: ExportDeliveryMode;
}

export type UploadStatus = 'idle' | 'dragging' | 'loading' | 'ready' | 'error';

export type ExportStatus = 'idle' | 'rendering' | 'done' | 'error';

export type UploadError = 'invalid_type' | 'file_too_large' | 'import_failed' | null;

export type WorkspaceNotice =
  | 'import_ready'
  | 'synced_all'
  | 'recipe_saved'
  | 'recipe_imported'
  | 'recipe_invalid'
  | 'export_done'
  | 'folder_written'
  | 'export_cancelled'
  | 'export_failed'
  | null;

export interface WorkspaceImage {
  id: string;
  name: string;
  src: string;
  persistedSrc?: string;
  objectUrl?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  mimeType?: string;
  iccProfileName?: string;
  createdAt: string;
}

export interface WorkspaceItem {
  id: string;
  image: WorkspaceImage;
  exifData: ExifData;
  recipe: FramingRecipe;
  locked?: boolean;
}
