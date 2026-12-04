import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  exportRecipeToFile,
  loadSavedRecipes,
  parseImportedRecipeJson,
  persistSavedRecipes,
} from '../services/recipeLibrary';
import {
  importSampleSeries,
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
  SavedRecipe,
  SpreadLayoutId,
  StageBackdrop,
  Theme,
  UploadStatus,
  WorkbenchViewMode,
  WorkspaceItem,
} from '../types/app';
import {
  isDirectoryOutputSupported,
  pickOutputDirectory,
  type FileSystemDirectoryHandleLike,
} from '../utils/directoryOutput';
import {
  clearLocalImageStore,
  deleteLocalImageBlob,
  getLocalImageBlobs,
} from '../utils/localImageStore';

export function useWorkspaceState() {
  const [state, dispatch] = useReducer(workspaceReducer, undefined, createInitialState);
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>(() => loadSavedRecipes());
  const [outputDirName, setOutputDirName] = useState<string | null>(null);
  const outputDirHandleRef = useRef<FileSystemDirectoryHandleLike | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const objectUrlsRef = useRef<Map<string, string>>(new Map());
  const missingLocalIdsRef = useRef<Set<string>>(new Set());

  const activeItem = useMemo(
    () => getActiveWorkspaceItem(state.workspaceItems, state.selectedImageId),
    [state.selectedImageId, state.workspaceItems],
  );

  const spreadItems = useMemo(() => {
    const map = new Map(state.workspaceItems.map((item) => [item.id, item]));
    const resolved = state.spreadItemIds
      .map((id) => map.get(id))
      .filter((item): item is WorkspaceItem => Boolean(item));
    if (resolved.length >= 2) {
      return resolved;
    }
    return state.workspaceItems.slice(0, Math.min(2, state.workspaceItems.length));
  }, [state.spreadItemIds, state.workspaceItems]);

  useEffect(() => {
    persistState(state);
  }, [state]);

  useEffect(() => {
    persistSavedRecipes(savedRecipes);
  }, [savedRecipes]);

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

  const setViewMode = useCallback((viewMode: WorkbenchViewMode) => {
    dispatch({ type: 'set_view_mode', viewMode });
  }, []);

  const toggleSpreadItem = useCallback((imageId: string) => {
    dispatch({ type: 'toggle_spread_item', imageId });
  }, []);

  const setSpreadLayout = useCallback((layout: SpreadLayoutId) => {
    dispatch({ type: 'set_spread_layout', layout });
  }, []);

  const swapSpreadOrder = useCallback(() => {
    dispatch({ type: 'swap_spread_order' });
  }, []);

  const cycleStageBackdrop = useCallback(() => {
    const order: StageBackdrop[] = ['carbon', 'gray18', 'gallery', 'halftone'];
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

  const reorderImages = useCallback((fromIndex: number, toIndex: number) => {
    dispatch({ type: 'reorder_images', fromIndex, toIndex });
  }, []);

  const toggleLockImage = useCallback((imageId: string) => {
    dispatch({ type: 'toggle_lock_image', imageId });
  }, []);

  const clearWorkspace = useCallback(() => {
    exportAbortRef.current?.abort();
    revokeTrackedObjectUrls();
    missingLocalIdsRef.current.clear();
    void clearLocalImageStore();
    dispatch({ type: 'clear_workspace' });
  }, [revokeTrackedObjectUrls]);

  const pickExportDirectory = useCallback(async () => {
    if (!isDirectoryOutputSupported()) return null;
    try {
      const handle = await pickOutputDirectory();
      if (handle) {
        outputDirHandleRef.current = handle;
        setOutputDirName(handle.name);
        dispatch({ type: 'change_export_settings', patch: { deliveryMode: 'directory' } });
      }
      return handle;
    } catch {
      return null;
    }
  }, []);

  const clearExportDirectory = useCallback(() => {
    outputDirHandleRef.current = null;
    setOutputDirName(null);
    dispatch({ type: 'change_export_settings', patch: { deliveryMode: 'download' } });
  }, []);

  const cancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
  }, []);

  const updateRecipe = useCallback((patch: Partial<FramingRecipe>) => {
    dispatch({ type: 'update_recipe', patch });
  }, []);

  const applySavedRecipe = useCallback((recipe: FramingRecipe) => {
    dispatch({ type: 'apply_saved_recipe', recipe });
  }, []);

  const syncRecipeToAll = useCallback(() => {
    dispatch({ type: 'sync_recipe_to_all' });
  }, []);

  const changeExif = useCallback(<K extends keyof ExifData>(field: K, value: ExifData[K]) => {
    dispatch({ type: 'change_exif', field, value });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: 'undo' });
  }, []);

  const changeExportSettings = useCallback((patch: Partial<ExportSettings>) => {
    dispatch({ type: 'change_export_settings', patch });
  }, []);

  const setUploadStatus = useCallback((uploadStatus: UploadStatus) => {
    dispatch({ type: 'set_upload_status', uploadStatus });
  }, []);

  const saveCurrentRecipe = useCallback(
    (name: string) => {
      if (!activeItem) return;
      const trimmed = name.trim();
      if (!trimmed) return;

      const next: SavedRecipe = {
        id: `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed.slice(0, 40),
        createdAt: new Date().toISOString(),
        recipe: activeItem.recipe,
      };

      setSavedRecipes((prev) => [next, ...prev.filter((r) => r.name !== next.name)]);
      dispatch({ type: 'set_notice', notice: 'recipe_saved' });
    },
    [activeItem],
  );

  const deleteSavedRecipe = useCallback((id: string) => {
    setSavedRecipes((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const importRecipeFile = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedRecipeJson(text);
      setSavedRecipes((prev) => [imported, ...prev]);
      dispatch({ type: 'apply_saved_recipe', recipe: imported.recipe });
      dispatch({ type: 'set_notice', notice: 'recipe_imported' });
    } catch {
      dispatch({ type: 'set_notice', notice: 'recipe_invalid' });
    }
  }, []);

  const exportSavedRecipe = useCallback((saved: SavedRecipe) => {
    exportRecipeToFile(saved);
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

  const loadSampleSeries = useCallback(async () => {
    dispatch({ type: 'import_started' });
    try {
      const { importedItems, createdObjectUrls } = await importSampleSeries(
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

  const ensureDeliveryHandle = useCallback(async () => {
    if (state.exportSettings.deliveryMode !== 'directory' || !isDirectoryOutputSupported()) {
      return { dirHandle: null as FileSystemDirectoryHandleLike | null, cancelledPrompt: false };
    }
    if (outputDirHandleRef.current) {
      return { dirHandle: outputDirHandleRef.current, cancelledPrompt: false };
    }
    const picked = await pickExportDirectory();
    if (!picked) {
      return { dirHandle: null, cancelledPrompt: true };
    }
    return { dirHandle: picked, cancelledPrompt: false };
  }, [pickExportDirectory, state.exportSettings.deliveryMode]);

  const exportCurrent = useCallback(async () => {
    if (!activeItem) return;
    const { dirHandle, cancelledPrompt } = await ensureDeliveryHandle();
    if (cancelledPrompt) return;

    exportAbortRef.current?.abort();
    const controller = new AbortController();
    exportAbortRef.current = controller;

    dispatch({ type: 'export_started', total: 1 });
    try {
      const { exportSingleItem } = await import('../utils/export');
      const result = await exportSingleItem({
        item: activeItem,
        exportSettings: state.exportSettings,
        dirHandle,
        signal: controller.signal,
      });
      dispatch({
        type: 'export_succeeded',
        notice: result.writtenToDirectory ? 'folder_written' : 'export_done',
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        dispatch({ type: 'export_cancelled' });
      } else {
        dispatch({ type: 'export_failed' });
      }
    } finally {
      if (exportAbortRef.current === controller) {
        exportAbortRef.current = null;
      }
    }
  }, [activeItem, ensureDeliveryHandle, state.exportSettings]);

  const exportCurrentSpread = useCallback(async () => {
    if (spreadItems.length < 2 || !activeItem) return;
    const { dirHandle, cancelledPrompt } = await ensureDeliveryHandle();
    if (cancelledPrompt) return;

    exportAbortRef.current?.abort();
    const controller = new AbortController();
    exportAbortRef.current = controller;

    dispatch({ type: 'export_started', total: 1 });
    try {
      const { exportSpread } = await import('../utils/export');
      const result = await exportSpread({
        items: spreadItems,
        layoutId: state.spreadLayout,
        recipe: activeItem.recipe,
        exportSettings: state.exportSettings,
        dirHandle,
        signal: controller.signal,
      });
      dispatch({
        type: 'export_succeeded',
        notice: result.writtenToDirectory ? 'folder_written' : 'export_done',
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        dispatch({ type: 'export_cancelled' });
      } else {
        dispatch({ type: 'export_failed' });
      }
    } finally {
      if (exportAbortRef.current === controller) {
        exportAbortRef.current = null;
      }
    }
  }, [activeItem, ensureDeliveryHandle, spreadItems, state.exportSettings, state.spreadLayout]);

  const exportWithSettings = useCallback(
    async (overrideScope?: ExportSettings['scope']) => {
      if (state.viewMode === 'spread' && spreadItems.length >= 2 && overrideScope !== 'all') {
        await exportCurrentSpread();
        return;
      }

      const effectiveScope = overrideScope ?? state.exportSettings.scope;
      if (effectiveScope === 'current' || state.workspaceItems.length <= 1) {
        await exportCurrent();
        return;
      }

      const { dirHandle, cancelledPrompt } = await ensureDeliveryHandle();
      if (cancelledPrompt) return;

      exportAbortRef.current?.abort();
      const controller = new AbortController();
      exportAbortRef.current = controller;

      dispatch({ type: 'export_started', total: state.workspaceItems.length });
      try {
        const { exportBatchZip } = await import('../utils/export');
        const result = await exportBatchZip({
          items: state.workspaceItems,
          exportSettings: state.exportSettings,
          dirHandle,
          signal: controller.signal,
          onProgress: (done, total) => dispatch({ type: 'export_progress', done, total }),
        });
        dispatch({
          type: 'export_succeeded',
          notice: result.writtenToDirectory ? 'folder_written' : 'export_done',
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          dispatch({ type: 'export_cancelled' });
        } else {
          dispatch({ type: 'export_failed' });
        }
      } finally {
        if (exportAbortRef.current === controller) {
          exportAbortRef.current = null;
        }
      }
    },
    [
      ensureDeliveryHandle,
      exportCurrent,
      exportCurrentSpread,
      spreadItems.length,
      state.exportSettings,
      state.viewMode,
      state.workspaceItems,
    ],
  );

  return {
    state: {
      ...state,
      activeItem,
      spreadItems,
      savedRecipes,
      outputDirName,
      directorySupported: isDirectoryOutputSupported(),
      canUndo: state.undoStack.length > 0,
    },
    actions: {
      setLanguage,
      setTheme,
      setStageBackdrop,
      setViewMode,
      toggleSpreadItem,
      setSpreadLayout,
      swapSpreadOrder,
      cycleStageBackdrop,
      selectImage,
      stepImage,
      removeImage,
      reorderImages,
      toggleLockImage,
      clearWorkspace,
      updateRecipe,
      applySavedRecipe,
      syncRecipeToAll,
      changeExif,
      undo,
      changeExportSettings,
      pickExportDirectory,
      clearExportDirectory,
      cancelExport,
      setUploadStatus,
      saveCurrentRecipe,
      deleteSavedRecipe,
      importRecipeFile,
      exportSavedRecipe,
      importFiles,
      loadSampleSeries,
      exportCurrent,
      exportCurrentSpread,
      exportWithSettings,
    },
  };
}
