import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  importSampleNegative,
  importWorkspaceFiles,
  validateImportFiles,
} from '../services/workspaceService';
import {
  createInitialState,
  getActiveWorkspaceItem,
  persistState,
  workspaceReducer,
} from '../services/workspaceState';
import type {
  ExifData,
  ExportSettings,
  FramingRecipe,
  Language,
  StageBackdrop,
  Theme,
  UploadStatus,
} from '../types/app';
import { exportBatchZip, exportSingleItem } from '../utils/export';
import {
  clearLocalImageStore,
  deleteLocalImageBlob,
  getLocalImageBlobs,
} from '../utils/localImageStore';

export function useWorkspaceState() {
  const [state, dispatch] = useReducer(workspaceReducer, undefined, createInitialState);
  const objectUrlsRef = useRef<Map<string, string>>(new Map());
  const missingLocalIdsRef = useRef<Set<string>>(new Set());

  const activeItem = useMemo(
    () => getActiveWorkspaceItem(state.workspaceItems, state.selectedImageId),
    [state.selectedImageId, state.workspaceItems],
  );

  useEffect(() => {
    persistState(state);
  }, [state]);

  const revokeTrackedObjectUrls = useCallback(() => {
    for (const url of objectUrlsRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current.clear();
  }, []);

  const trackObjectUrl = useCallback((id: string, url: string) => {
    const prev = objectUrlsRef.current.get(id);
    if (prev && prev !== url) {
      URL.revokeObjectURL(prev);
    }
    objectUrlsRef.current.set(id, url);
  }, []);

  useEffect(() => () => revokeTrackedObjectUrls(), [revokeTrackedObjectUrls]);

  // Hydrate full-resolution local blobs from IndexedDB on session restore
  useEffect(() => {
    const pendingIds = state.workspaceItems
      .filter((item) => !item.image.objectUrl && !missingLocalIdsRef.current.has(item.id))
      .map((item) => item.id);

    if (!pendingIds.length) {
      return;
    }

    let active = true;
    getLocalImageBlobs(pendingIds)
      .then((blobs) => {
        if (!active) return;

        const hydrated: Array<{ id: string; objectUrl: string }> = [];
        for (const id of pendingIds) {
          const blob = blobs.get(id);
          if (!blob) {
            missingLocalIdsRef.current.add(id);
            continue;
          }
          const objectUrl = URL.createObjectURL(blob);
          trackObjectUrl(id, objectUrl);
          hydrated.push({ id, objectUrl });
        }

        if (hydrated.length) {
          dispatch({ type: 'hydrate_local_sources', images: hydrated });
        }
      })
      .catch(() => {
        for (const id of pendingIds) {
          missingLocalIdsRef.current.add(id);
        }
      });

    return () => {
      active = false;
    };
  }, [state.workspaceItems, trackObjectUrl]);

  // Auto-clear ephemeral notice toasts
  useEffect(() => {
    if (!state.notice) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'clear_notice' });
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [state.notice]);

  const setLanguage = useCallback((language: Language) => {
    dispatch({ type: 'set_language', language });
  }, []);

  const setTheme = useCallback((theme: Theme) => {
    dispatch({ type: 'set_theme', theme });
  }, []);

  const setStageBackdrop = useCallback((backdrop: StageBackdrop) => {
    dispatch({ type: 'set_stage_backdrop', backdrop });
  }, []);

  const cycleStageBackdrop = useCallback(() => {
    const order: StageBackdrop[] = ['carbon', 'gray18', 'gallery'];
    const next = order[(order.indexOf(state.stageBackdrop) + 1) % order.length];
    dispatch({ type: 'set_stage_backdrop', backdrop: next });
  }, [state.stageBackdrop]);

  const selectImage = useCallback((imageId: string) => {
    dispatch({ type: 'select_image', imageId });
  }, []);

  const stepImage = useCallback(
    (delta: -1 | 1) => {
      if (state.workspaceItems.length <= 1) return;
      const idx = state.workspaceItems.findIndex((item) => item.id === state.selectedImageId);
      const currentIdx = idx >= 0 ? idx : 0;
      const nextIdx = (currentIdx + delta + state.workspaceItems.length) % state.workspaceItems.length;
      dispatch({ type: 'select_image', imageId: state.workspaceItems[nextIdx].id });
    },
    [state.selectedImageId, state.workspaceItems],
  );

  const removeImage = useCallback((imageId: string) => {
    const url = objectUrlsRef.current.get(imageId);
    if (url) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(imageId);
    }
    missingLocalIdsRef.current.delete(imageId);
    void deleteLocalImageBlob(imageId);
    dispatch({ type: 'remove_image', imageId });
  }, []);

  const toggleLockImage = useCallback((imageId: string) => {
    dispatch({ type: 'toggle_lock_image', imageId });
  }, []);

  const clearWorkspace = useCallback(() => {
    revokeTrackedObjectUrls();
    missingLocalIdsRef.current.clear();
    void clearLocalImageStore();
    dispatch({ type: 'clear_workspace' });
  }, [revokeTrackedObjectUrls]);

  const updateRecipe = useCallback((patch: Partial<FramingRecipe>) => {
    dispatch({ type: 'update_recipe', patch });
  }, []);

  const syncRecipeToAll = useCallback(() => {
    dispatch({ type: 'sync_recipe_to_all' });
  }, []);

  const changeExif = useCallback(<K extends keyof ExifData>(field: K, value: ExifData[K]) => {
    dispatch({ type: 'change_exif', field, value });
  }, []);

  const changeExportSettings = useCallback((patch: Partial<ExportSettings>) => {
    dispatch({ type: 'change_export_settings', patch });
  }, []);

  const setUploadStatus = useCallback((uploadStatus: UploadStatus) => {
    dispatch({ type: 'set_upload_status', uploadStatus });
  }, []);

  const importFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      const uploadError = validateImportFiles(files);
      if (uploadError) {
        dispatch({ type: 'import_failed', uploadError });
        return;
      }

      dispatch({ type: 'import_started' });
      try {
        const { importedItems, createdObjectUrls } = await importWorkspaceFiles(
          files,
          state.language,
          activeItem?.recipe,
        );
        for (const entry of createdObjectUrls) {
          trackObjectUrl(entry.id, entry.url);
        }
        dispatch({
          type: 'import_succeeded',
          items: importedItems,
          selectedImageId: importedItems[0]?.id ?? '',
        });
      } catch {
        dispatch({ type: 'import_failed', uploadError: 'import_failed' });
      }
    },
    [activeItem?.recipe, state.language, trackObjectUrl],
  );

  const loadSampleNegative = useCallback(async () => {
    dispatch({ type: 'import_started' });
    try {
      const { importedItems, createdObjectUrls } = await importSampleNegative(
        state.language,
        activeItem?.recipe,
      );
      for (const entry of createdObjectUrls) {
        trackObjectUrl(entry.id, entry.url);
      }
      dispatch({
        type: 'import_succeeded',
        items: importedItems,
        selectedImageId: importedItems[0]?.id ?? '',
      });
    } catch {
      dispatch({ type: 'import_failed', uploadError: 'import_failed' });
    }
  }, [activeItem?.recipe, state.language, trackObjectUrl]);

  const exportCurrent = useCallback(async () => {
    if (!activeItem) return;
    dispatch({ type: 'export_started', total: 1 });
    try {
      await exportSingleItem({
        item: activeItem,
        exportSettings: state.exportSettings,
      });
      dispatch({ type: 'export_succeeded' });
    } catch {
      dispatch({ type: 'export_failed' });
    }
  }, [activeItem, state.exportSettings]);

  const exportWithSettings = useCallback(
    async (overrideScope?: ExportSettings['scope']) => {
      const effectiveScope = overrideScope ?? state.exportSettings.scope;
      if (effectiveScope === 'current' || state.workspaceItems.length <= 1) {
        await exportCurrent();
        return;
      }

      dispatch({ type: 'export_started', total: state.workspaceItems.length });
      try {
        await exportBatchZip({
          items: state.workspaceItems,
          exportSettings: state.exportSettings,
          onProgress: (done, total) => dispatch({ type: 'export_progress', done, total }),
        });
        dispatch({ type: 'export_succeeded' });
      } catch {
        dispatch({ type: 'export_failed' });
      }
    },
    [exportCurrent, state.exportSettings, state.workspaceItems],
  );

  return {
    state: {
      ...state,
      activeItem,
    },
    actions: {
      setLanguage,
      setTheme,
      setStageBackdrop,
      cycleStageBackdrop,
      selectImage,
      stepImage,
      removeImage,
      toggleLockImage,
      clearWorkspace,
      updateRecipe,
      syncRecipeToAll,
      changeExif,
      changeExportSettings,
      setUploadStatus,
      importFiles,
      loadSampleNegative,
      exportCurrent,
      exportWithSettings,
    },
  };
}
