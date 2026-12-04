import {
  DEFAULT_EXPORT_SETTINGS,
  DEFAULT_FRAMING_RECIPE,
  defaultExifData,
  PAPER_TONES,
  styleTemplates,
} from '../data/mockData';
import type {
  ExifData,
  ExportSettings,
  ExportStatus,
  FramingRecipe,
  Language,
  StageBackdrop,
  StyleId,
  Theme,
  UploadError,
  UploadStatus,
  WorkbenchViewMode,
  WorkspaceImage,
  WorkspaceItem,
  WorkspaceNotice,
} from '../types/app';
import { formatBytes, formatResolution } from '../utils/format';

export const STORAGE_KEY = 'shunyin.workspace.v4';
const LEGACY_KEYS = ['shunyin.workspace.v3', 'shunyin.workspace.v2', 'shunyin.workspace.v1'];
const STORAGE_SCHEMA_VERSION = 4;
const MAX_UNDO_SNAPSHOTS = 30;

export interface UndoSnapshot {
  workspaceItems: WorkspaceItem[];
  selectedImageId: string;
}

export interface WorkspaceState {
  language: Language;
  theme: Theme;
  stageBackdrop: StageBackdrop;
  viewMode: WorkbenchViewMode;
  workspaceItems: WorkspaceItem[];
  selectedImageId: string;
  exportSettings: ExportSettings;
  uploadStatus: UploadStatus;
  exportStatus: ExportStatus;
  exportProgress: { done: number; total: number } | null;
  uploadError: UploadError;
  notice: WorkspaceNotice;
  undoStack: UndoSnapshot[];
}

interface PersistedWorkspaceState {
  schemaVersion?: number;
  language?: Language;
  theme?: Theme;
  stageBackdrop?: StageBackdrop;
  workspaceItems?: WorkspaceItem[];
  selectedImageId?: string;
  exportSettings?: Partial<ExportSettings>;
}

function resolveStyleId(styleId: string | undefined): StyleId {
  return styleTemplates.some((template) => template.id === styleId)
    ? (styleId as StyleId)
    : DEFAULT_FRAMING_RECIPE.styleId;
}

export function normalizeRecipe(recipe?: Partial<FramingRecipe>): FramingRecipe {
  const paperTone = recipe?.paperTone && recipe.paperTone in PAPER_TONES
    ? recipe.paperTone
    : DEFAULT_FRAMING_RECIPE.paperTone;

  return {
    ...DEFAULT_FRAMING_RECIPE,
    ...recipe,
    styleId: resolveStyleId(recipe?.styleId),
    paperTone,
    visibleFields: {
      ...DEFAULT_FRAMING_RECIPE.visibleFields,
      ...recipe?.visibleFields,
    },
    signatureText: recipe?.signatureText ?? DEFAULT_FRAMING_RECIPE.signatureText,
  };
}

export function normalizeImage(image: WorkspaceImage): WorkspaceImage {
  return {
    ...image,
    src: image.persistedSrc ?? image.src,
    objectUrl: undefined,
    persistedSrc: image.persistedSrc ?? image.src,
  };
}

export function buildExifForImage(
  image: WorkspaceImage,
  language: Language,
  exifOverrides: Partial<ExifData> = {},
): ExifData {
  const width = image.width ?? 1600;
  const height = image.height ?? 1000;

  return {
    cameraBody: exifOverrides.cameraBody ?? defaultExifData.cameraBody,
    watermarkTitle: exifOverrides.watermarkTitle ?? defaultExifData.watermarkTitle,
    lens: exifOverrides.lens ?? defaultExifData.lens,
    focalLength: exifOverrides.focalLength ?? defaultExifData.focalLength,
    aperture: exifOverrides.aperture ?? defaultExifData.aperture,
    shutter: exifOverrides.shutter ?? defaultExifData.shutter,
    iso: exifOverrides.iso ?? defaultExifData.iso,
    captureDate: exifOverrides.captureDate ?? defaultExifData.captureDate,
    colorSpace: exifOverrides.colorSpace ?? image.iccProfileName ?? defaultExifData.colorSpace,
    bitDepth: exifOverrides.bitDepth ?? defaultExifData.bitDepth,
    metering: exifOverrides.metering ?? defaultExifData.metering,
    focusMode: exifOverrides.focusMode ?? defaultExifData.focusMode,
    fileSize: formatBytes(image.sizeBytes ?? 0, language),
    resolution: formatResolution(width, height, image.mimeType, language),
  };
}

export function createWorkspaceItem(
  image: WorkspaceImage,
  language: Language,
  exifOverrides: Partial<ExifData> = {},
  recipeTemplate?: FramingRecipe,
): WorkspaceItem {
  return {
    id: image.id,
    image,
    exifData: buildExifForImage(image, language, exifOverrides),
    recipe: normalizeRecipe(recipeTemplate),
    locked: false,
  };
}

export function getActiveWorkspaceItem(workspaceItems: WorkspaceItem[], selectedImageId: string): WorkspaceItem | null {
  return workspaceItems.find((item) => item.id === selectedImageId) ?? workspaceItems[0] ?? null;
}

function pushUndo(state: WorkspaceState): UndoSnapshot[] {
  const snapshot: UndoSnapshot = {
    workspaceItems: state.workspaceItems,
    selectedImageId: state.selectedImageId,
  };
  return [...state.undoStack.slice(-(MAX_UNDO_SNAPSHOTS - 1)), snapshot];
}

export function createInitialState(): WorkspaceState {
  const baseState: WorkspaceState = {
    language: 'zh',
    theme: 'dark',
    stageBackdrop: 'carbon',
    viewMode: 'single',
    workspaceItems: [],
    selectedImageId: '',
    exportSettings: DEFAULT_EXPORT_SETTINGS,
    uploadStatus: 'idle',
    exportStatus: 'idle',
    exportProgress: null,
    uploadError: null,
    notice: null,
    undoStack: [],
  };

  if (typeof window === 'undefined') {
    return baseState;
  }

  for (const key of LEGACY_KEYS) {
    window.localStorage.removeItem(key);
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return baseState;
    }

    const parsed = JSON.parse(raw) as PersistedWorkspaceState;
    if (parsed.schemaVersion !== STORAGE_SCHEMA_VERSION) {
      window.localStorage.removeItem(STORAGE_KEY);
      return {
        ...baseState,
        language: parsed.language ?? baseState.language,
        theme: parsed.theme ?? baseState.theme,
      };
    }

    const language = parsed.language ?? baseState.language;
    const theme = parsed.theme ?? baseState.theme;
    const stageBackdrop = parsed.stageBackdrop ?? (theme === 'light' ? 'gallery' : 'carbon');

    const workspaceItems: WorkspaceItem[] = (parsed.workspaceItems ?? []).map((item) => {
      const image = normalizeImage(item.image);
      return {
        id: item.id ?? image.id,
        image,
        exifData: buildExifForImage(image, language, item.exifData),
        recipe: normalizeRecipe(item.recipe),
        locked: Boolean(item.locked),
      };
    });

    const selectedItem = getActiveWorkspaceItem(workspaceItems, parsed.selectedImageId ?? '');

    return {
      ...baseState,
      language,
      theme,
      stageBackdrop,
      workspaceItems,
      selectedImageId: selectedItem?.id ?? '',
      exportSettings: {
        ...DEFAULT_EXPORT_SETTINGS,
        ...parsed.exportSettings,
        fileName: parsed.exportSettings?.fileName ?? selectedItem?.image.name ?? DEFAULT_EXPORT_SETTINGS.fileName,
      },
      uploadStatus: workspaceItems.length ? 'ready' : 'idle',
    };
  } catch {
    return baseState;
  }
}

export function persistState(state: WorkspaceState) {
  if (typeof window === 'undefined') {
    return;
  }

  const serializable: PersistedWorkspaceState = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    language: state.language,
    theme: state.theme,
    stageBackdrop: state.stageBackdrop,
    workspaceItems: state.workspaceItems.map((item) => ({
      ...item,
      image: normalizeImage(item.image),
    })),
    selectedImageId: state.selectedImageId,
    exportSettings: state.exportSettings,
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore quota exhaustion gracefully; IndexedDB retains full blobs.
  }
}

export type WorkspaceAction =
  | { type: 'set_language'; language: Language }
  | { type: 'set_theme'; theme: Theme }
  | { type: 'set_stage_backdrop'; backdrop: StageBackdrop }
  | { type: 'set_view_mode'; viewMode: WorkbenchViewMode }
  | { type: 'select_image'; imageId: string }
  | { type: 'remove_image'; imageId: string }
  | { type: 'reorder_images'; fromIndex: number; toIndex: number }
  | { type: 'toggle_lock_image'; imageId: string }
  | { type: 'clear_workspace' }
  | { type: 'update_recipe'; patch: Partial<FramingRecipe> }
  | { type: 'apply_saved_recipe'; recipe: FramingRecipe }
  | { type: 'sync_recipe_to_all' }
  | { type: 'change_exif'; field: keyof ExifData; value: ExifData[keyof ExifData] }
  | { type: 'undo' }
  | { type: 'change_export_settings'; patch: Partial<ExportSettings> }
  | { type: 'set_upload_status'; uploadStatus: UploadStatus }
  | { type: 'set_notice'; notice: WorkspaceNotice }
  | { type: 'clear_notice' }
  | { type: 'import_started' }
  | { type: 'import_failed'; uploadError: UploadError }
  | { type: 'import_succeeded'; items: WorkspaceItem[]; selectedImageId: string }
  | { type: 'hydrate_local_sources'; images: Array<{ id: string; objectUrl: string }> }
  | { type: 'export_started'; total: number }
  | { type: 'export_progress'; done: number; total: number }
  | { type: 'export_succeeded' }
  | { type: 'export_failed' };

export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case 'set_language':
      return {
        ...state,
        language: action.language,
        workspaceItems: state.workspaceItems.map((item) => {
          const localized = buildExifForImage(item.image, action.language, item.exifData);
          return {
            ...item,
            exifData: {
              ...item.exifData,
              fileSize: localized.fileSize,
              resolution: localized.resolution,
            },
          };
        }),
      };

    case 'set_theme':
      return {
        ...state,
        theme: action.theme,
        stageBackdrop:
          action.theme === 'light' && state.stageBackdrop === 'carbon'
            ? 'gallery'
            : action.theme === 'dark' && state.stageBackdrop === 'gallery'
              ? 'carbon'
              : state.stageBackdrop,
      };

    case 'set_stage_backdrop':
      return { ...state, stageBackdrop: action.backdrop };

    case 'set_view_mode':
      return { ...state, viewMode: action.viewMode };

    case 'select_image': {
      const nextItem = getActiveWorkspaceItem(state.workspaceItems, action.imageId);
      if (!nextItem) {
        return state;
      }

      return {
        ...state,
        selectedImageId: nextItem.id,
        exportSettings: {
          ...state.exportSettings,
          fileName: nextItem.image.name,
        },
      };
    }

    case 'remove_image': {
      const remaining = state.workspaceItems.filter((item) => item.id !== action.imageId);
      const undoStack = pushUndo(state);
      if (!remaining.length) {
        return {
          ...state,
          workspaceItems: [],
          selectedImageId: '',
          viewMode: 'single',
          uploadStatus: 'idle',
          undoStack,
        };
      }

      const nextSelected =
        state.selectedImageId === action.imageId
          ? remaining[0]
          : getActiveWorkspaceItem(remaining, state.selectedImageId) ?? remaining[0];

      return {
        ...state,
        workspaceItems: remaining,
        selectedImageId: nextSelected.id,
        exportSettings: {
          ...state.exportSettings,
          fileName: nextSelected.image.name,
        },
        undoStack,
      };
    }

    case 'reorder_images': {
      const { fromIndex, toIndex } = action;
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= state.workspaceItems.length ||
        toIndex >= state.workspaceItems.length
      ) {
        return state;
      }

      const next = [...state.workspaceItems];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);

      return {
        ...state,
        workspaceItems: next,
        undoStack: pushUndo(state),
      };
    }

    case 'toggle_lock_image':
      return {
        ...state,
        workspaceItems: state.workspaceItems.map((item) =>
          item.id === action.imageId ? { ...item, locked: !item.locked } : item,
        ),
      };

    case 'clear_workspace':
      return {
        ...state,
        workspaceItems: [],
        selectedImageId: '',
        viewMode: 'single',
        uploadStatus: 'idle',
        uploadError: null,
        notice: null,
        undoStack: [],
      };

    case 'update_recipe':
      return {
        ...state,
        undoStack: pushUndo(state),
        workspaceItems: state.workspaceItems.map((item) => {
          if (item.id !== state.selectedImageId) {
            return item;
          }
          return {
            ...item,
            recipe: {
              ...item.recipe,
              ...action.patch,
              visibleFields: action.patch.visibleFields
                ? { ...item.recipe.visibleFields, ...action.patch.visibleFields }
                : item.recipe.visibleFields,
            },
          };
        }),
      };

    case 'apply_saved_recipe':
      return {
        ...state,
        undoStack: pushUndo(state),
        workspaceItems: state.workspaceItems.map((item) =>
          item.id === state.selectedImageId
            ? { ...item, recipe: normalizeRecipe(action.recipe) }
            : item,
        ),
      };

    case 'sync_recipe_to_all': {
      const active = getActiveWorkspaceItem(state.workspaceItems, state.selectedImageId);
      if (!active) {
        return state;
      }

      const sourceRecipe = active.recipe;
      return {
        ...state,
        undoStack: pushUndo(state),
        workspaceItems: state.workspaceItems.map((item) => {
          if (item.id === active.id || item.locked) {
            return item;
          }
          return {
            ...item,
            recipe: normalizeRecipe(sourceRecipe),
          };
        }),
        notice: 'synced_all',
      };
    }

    case 'change_exif':
      return {
        ...state,
        undoStack: pushUndo(state),
        workspaceItems: state.workspaceItems.map((item) =>
          item.id === state.selectedImageId
            ? {
                ...item,
                exifData: {
                  ...item.exifData,
                  [action.field]: action.value,
                },
              }
            : item,
        ),
      };

    case 'undo': {
      if (!state.undoStack.length) {
        return state;
      }
      const prev = state.undoStack[state.undoStack.length - 1];
      const nextStack = state.undoStack.slice(0, -1);
      const nextActive = getActiveWorkspaceItem(prev.workspaceItems, prev.selectedImageId);

      return {
        ...state,
        workspaceItems: prev.workspaceItems,
        selectedImageId: nextActive?.id ?? '',
        uploadStatus: prev.workspaceItems.length ? 'ready' : 'idle',
        exportSettings: {
          ...state.exportSettings,
          fileName: nextActive?.image.name ?? state.exportSettings.fileName,
        },
        undoStack: nextStack,
      };
    }

    case 'change_export_settings':
      return {
        ...state,
        exportSettings: {
          ...state.exportSettings,
          ...action.patch,
        },
      };

    case 'set_upload_status':
      return {
        ...state,
        uploadStatus: action.uploadStatus,
        uploadError: action.uploadStatus === 'dragging' ? null : state.uploadError,
      };

    case 'set_notice':
      return { ...state, notice: action.notice };

    case 'clear_notice':
      return { ...state, notice: null, uploadError: null };

    case 'import_started':
      return { ...state, uploadStatus: 'loading', uploadError: null, notice: null };

    case 'import_failed':
      return { ...state, uploadStatus: 'error', uploadError: action.uploadError, notice: null };

    case 'import_succeeded': {
      const workspaceItems = [...state.workspaceItems, ...action.items];
      const selectedItem =
        getActiveWorkspaceItem(workspaceItems, action.selectedImageId) ?? workspaceItems[0];

      return {
        ...state,
        workspaceItems,
        selectedImageId: selectedItem?.id ?? action.selectedImageId,
        exportSettings: {
          ...state.exportSettings,
          fileName: selectedItem?.image.name ?? state.exportSettings.fileName,
        },
        uploadStatus: 'ready',
        uploadError: null,
        notice: 'import_ready',
      };
    }

    case 'hydrate_local_sources': {
      const urlMap = new Map(action.images.map((entry) => [entry.id, entry.objectUrl]));
      let changed = false;

      const workspaceItems = state.workspaceItems.map((item) => {
        const objectUrl = urlMap.get(item.id);
        if (!objectUrl) {
          return item;
        }
        changed = true;
        return {
          ...item,
          image: {
            ...item.image,
            src: objectUrl,
            objectUrl,
          },
        };
      });

      return changed ? { ...state, workspaceItems } : state;
    }

    case 'export_started':
      return {
        ...state,
        exportStatus: 'rendering',
        exportProgress: { done: 0, total: action.total },
        notice: null,
      };

    case 'export_progress':
      return {
        ...state,
        exportProgress: { done: action.done, total: action.total },
      };

    case 'export_succeeded':
      return {
        ...state,
        exportStatus: 'done',
        exportProgress: null,
        notice: 'export_done',
      };

    case 'export_failed':
      return {
        ...state,
        exportStatus: 'error',
        exportProgress: null,
        notice: 'export_failed',
      };

    default:
      return state;
  }
}
