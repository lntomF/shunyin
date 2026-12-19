import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { PoseGuideStudio } from './components/pose-guide/PoseGuideStudio';
import { PreviewStage } from './components/preview/PreviewStage';
import { CarouselPreview } from './components/workbench/CarouselPreview';
import { ContactSheetView } from './components/workbench/ContactSheetView';
import { EmptyDarkroomCanvas } from './components/workbench/EmptyDarkroomCanvas';
import { ExportPopover } from './components/workbench/ExportPopover';
import { FilmstripBar } from './components/workbench/FilmstripBar';
import { InspectorPanel } from './components/workbench/InspectorPanel';
import { ShortcutsPopover } from './components/workbench/ShortcutsPopover';
import { SpreadStage } from './components/workbench/SpreadStage';
import { ThemePopover } from './components/workbench/ThemePopover';
import { TopBar } from './components/workbench/TopBar';
import { getWorkbenchTheme } from './data/mockData';
import { useDarkroomShortcuts } from './hooks/useDarkroomShortcuts';
import { useWorkspaceState } from './hooks/useWorkspaceState';
import { getDictionary } from './i18n/translations';
import type { AppMode } from './types/poseGuide';
import { ACCEPTED_IMAGE_EXTENSIONS, ACCEPTED_IMAGE_TYPES } from './utils/image';

const APP_MODE_KEY = 'shunyin.appMode';

function loadAppMode(): AppMode {
  try {
    return window.localStorage.getItem(APP_MODE_KEY) === 'pose-guide' ? 'pose-guide' : 'darkroom';
  } catch {
    return 'darkroom';
  }
}

export default function App() {
  const { state, actions } = useWorkspaceState();
  const dict = getDictionary(state.language);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [appMode, setAppMode] = useState<AppMode>(() => loadAppMode());
  const [isComparingOriginal, setIsComparingOriginal] = useState(false);
  const [isLoupeZoomed, setIsLoupeZoomed] = useState(false);
  const [isLightsOut, setIsLightsOut] = useState(false);
  const [isExportPopoverOpen, setIsExportPopoverOpen] = useState(false);
  const [isThemePopoverOpen, setIsThemePopoverOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const hasItems = state.workspaceItems.length > 0 && Boolean(state.activeItem);

  useEffect(() => {
    try {
      window.localStorage.setItem(APP_MODE_KEY, appMode);
    } catch {
      // Ignore storage errors
    }
  }, [appMode]);

  const handleSetAppMode = (mode: AppMode) => {
    setAppMode(mode);
    if (mode === 'pose-guide') {
      setIsLightsOut(false);
      setIsExportPopoverOpen(false);
      setIsThemePopoverOpen(false);
    }
  };

  useEffect(() => {
    const themeMeta = getWorkbenchTheme(state.theme);
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.classList.toggle('light', !themeMeta.isDark);
    document.documentElement.classList.toggle('dark', themeMeta.isDark);
    document.documentElement.style.colorScheme = themeMeta.isDark ? 'dark' : 'light';
  }, [state.theme]);

  useEffect(() => {
    if (!hasItems) {
      setIsLightsOut(false);
      setIsLoupeZoomed(false);
      setIsExportPopoverOpen(false);
    }
  }, [hasItems]);

  // Global drag-and-drop onto any viewport surface
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      // Ignore internal thumbnail/card reordering drags
      if (e.dataTransfer?.types && !Array.from(e.dataTransfer.types).includes('Files')) {
        return;
      }
      e.preventDefault();
      actions.setUploadStatus('dragging');
    };
    const handleDragLeave = (e: DragEvent) => {
      if (e.relatedTarget === null) {
        actions.setUploadStatus(hasItems ? 'ready' : 'idle');
      }
    };
    const handleDrop = (e: DragEvent) => {
      const dropped = Array.from(e.dataTransfer?.files ?? []);
      if (!dropped.length) {
        actions.setUploadStatus(hasItems ? 'ready' : 'idle');
        return;
      }
      e.preventDefault();
      actions.setUploadStatus(hasItems ? 'ready' : 'idle');
      setAppMode('darkroom');
      void actions.importFiles(dropped);
    };

    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('dragleave', handleDragLeave);
    document.addEventListener('drop', handleDrop);
    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('dragleave', handleDragLeave);
      document.removeEventListener('drop', handleDrop);
    };
  }, [actions, hasItems]);

  useDarkroomShortcuts({
    hasItems: hasItems && appMode === 'darkroom',
    isLightsOut,
    onCompareStart: () => setIsComparingOriginal(true),
    onCompareEnd: () => setIsComparingOriginal(false),
    onStepImage: actions.stepImage,
    onSelectStyle: (styleId) => actions.updateRecipe({ styleId }),
    onToggleLoupe: () => setIsLoupeZoomed((v) => !v),
    onCycleBackdrop: actions.cycleStageBackdrop,
    onToggleGridView: () =>
      actions.setViewMode(state.viewMode === 'grid' ? 'single' : 'grid'),
    onToggleSpreadView: () => {
      if (state.workspaceItems.length >= 2) {
        actions.setViewMode(state.viewMode === 'spread' ? 'single' : 'spread');
      }
    },
    onToggleLightsOut: () => {
      if (state.viewMode !== 'single') actions.setViewMode('single');
      setIsLightsOut((v) => !v);
    },
    onExitLightsOut: () => setIsLightsOut(false),
    onSyncAll: actions.syncRecipeToAll,
    onUndo: actions.undo,
    onQuickExport: () =>
      void actions.exportWithSettings(state.workspaceItems.length > 1 ? 'all' : 'current'),
    onToggleExportPopover: () => {
      setIsThemePopoverOpen(false);
      setIsExportPopoverOpen((v) => !v);
    },
    onToggleShortcuts: () => setIsShortcutsOpen((v) => !v),
    onPasteFiles: (files) => {
      setAppMode('darkroom');
      void actions.importFiles(files);
    },
  });

  const handleClearWorkspace = () => {
    if (window.confirm(dict.clearWorkspaceConfirm)) {
      actions.clearWorkspace();
    }
  };

  const toastText =
    state.notice === 'export_done'
      ? dict.exportDoneToast
      : state.notice === 'folder_written'
        ? dict.folderWrittenToast
        : state.notice === 'export_cancelled'
          ? dict.exportCancelledToast
          : state.notice === 'export_failed'
            ? dict.exportFailedToast
            : state.notice === 'recipe_saved'
              ? dict.recipeSavedToast
              : state.notice === 'recipe_imported'
                ? dict.recipeImportedToast
                : state.notice === 'recipe_invalid'
                  ? dict.recipeInvalidToast
                  : null;

  return (
    <div className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[var(--bg-stage)] text-[var(--text-primary)]">
      <input
        ref={fileInputRef}
        type="file"
        accept={[...ACCEPTED_IMAGE_TYPES, ...ACCEPTED_IMAGE_EXTENSIONS].join(',')}
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) {
            void actions.importFiles(files);
          }
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }}
      />

      {!isLightsOut && (
        <TopBar
          dict={dict}
          appMode={appMode}
          language={state.language}
          theme={state.theme}
          stageBackdrop={state.stageBackdrop}
          viewMode={state.viewMode}
          hasItems={hasItems}
          itemCount={state.workspaceItems.length}
          canUndo={state.canUndo}
          isComparingOriginal={isComparingOriginal}
          isLoupeZoomed={isLoupeZoomed}
          isExportPopoverOpen={isExportPopoverOpen}
          isThemePopoverOpen={isThemePopoverOpen}
          exportStatus={state.exportStatus}
          exportProgress={state.exportProgress}
          onSetAppMode={handleSetAppMode}
          onSetLanguage={actions.setLanguage}
          onToggleThemePopover={() => {
            setIsExportPopoverOpen(false);
            setIsThemePopoverOpen((v) => !v);
          }}
          onSetBackdrop={actions.setStageBackdrop}
          onSetViewMode={(viewMode) => {
            setIsLoupeZoomed(false);
            actions.setViewMode(viewMode);
          }}
          onUndo={actions.undo}
          onCompareStart={() => setIsComparingOriginal(true)}
          onCompareEnd={() => setIsComparingOriginal(false)}
          onToggleLoupe={() => setIsLoupeZoomed((v) => !v)}
          onEnterLightsOut={() => {
            actions.setViewMode('single');
            setIsLightsOut(true);
          }}
          onToggleShortcuts={() => setIsShortcutsOpen((v) => !v)}
          onClearWorkspace={handleClearWorkspace}
          onQuickExport={() =>
            void actions.exportWithSettings(
              state.viewMode === 'spread'
                ? 'current'
                : state.workspaceItems.length > 1
                  ? 'all'
                  : 'current',
            )
          }
          onCancelExport={actions.cancelExport}
          onToggleExportPopover={() => {
            setIsThemePopoverOpen(false);
            setIsExportPopoverOpen((v) => !v);
          }}
        />
      )}

      {/* Central Workspace */}
      {appMode === 'pose-guide' ? (
        <PoseGuideStudio dict={dict} language={state.language} />
      ) : !hasItems || !state.activeItem ? (
        <EmptyDarkroomCanvas
          dict={dict}
          theme={state.theme}
          uploadStatus={state.uploadStatus}
          uploadError={state.uploadError}
          onPickFiles={() => fileInputRef.current?.click()}
          onLoadSample={() => void actions.loadSampleSeries()}
          onOpenPoseGuide={() => handleSetAppMode('pose-guide')}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {state.viewMode === 'single' && (
              <PreviewStage
                dict={dict}
                item={state.activeItem}
                theme={state.theme}
                stageBackdrop={state.stageBackdrop}
                isComparingOriginal={isComparingOriginal}
                isLoupeZoomed={isLoupeZoomed}
                isLightsOut={isLightsOut}
                onToggleLoupe={() => setIsLoupeZoomed((v) => !v)}
                onExitLightsOut={() => setIsLightsOut(false)}
              />
            )}

            {state.viewMode === 'grid' && !isLightsOut && (
              <ContactSheetView
                dict={dict}
                items={state.workspaceItems}
                selectedImageId={state.selectedImageId}
                theme={state.theme}
                stageBackdrop={state.stageBackdrop}
                onSelectImage={actions.selectImage}
                onOpenSingle={(id) => {
                  actions.selectImage(id);
                  actions.setViewMode('single');
                }}
                onReorder={actions.reorderImages}
              />
            )}

            {state.viewMode === 'carousel' && !isLightsOut && (
              <CarouselPreview
                dict={dict}
                items={state.workspaceItems}
                selectedImageId={state.selectedImageId}
                theme={state.theme}
                stageBackdrop={state.stageBackdrop}
                onSelectImage={actions.selectImage}
                onOpenSingle={(id) => {
                  actions.selectImage(id);
                  actions.setViewMode('single');
                }}
              />
            )}

            {state.viewMode === 'spread' && !isLightsOut && (
              <SpreadStage
                dict={dict}
                totalCount={state.workspaceItems.length}
                spreadItems={state.spreadItems}
                spreadLayout={state.spreadLayout}
                activeRecipe={state.activeItem.recipe}
                theme={state.theme}
                stageBackdrop={state.stageBackdrop}
                exportStatus={state.exportStatus}
                exportProgress={state.exportProgress}
                onChangeLayout={actions.setSpreadLayout}
                onSwapOrder={actions.swapSpreadOrder}
                onToggleSpreadItem={actions.toggleSpreadItem}
                onExportSpread={() => void actions.exportCurrentSpread()}
                onAddPhotos={() => fileInputRef.current?.click()}
              />
            )}

            {!isLightsOut && (
              <InspectorPanel
                dict={dict}
                item={state.activeItem}
                savedRecipes={state.savedRecipes}
                onUpdateRecipe={actions.updateRecipe}
                onApplySavedRecipe={actions.applySavedRecipe}
                onSaveCurrentRecipe={actions.saveCurrentRecipe}
                onDeleteSavedRecipe={actions.deleteSavedRecipe}
                onImportRecipeFile={(file) => void actions.importRecipeFile(file)}
                onExportSavedRecipe={actions.exportSavedRecipe}
                onChangeExif={actions.changeExif}
              />
            )}
          </div>

          {!isLightsOut && (
            <FilmstripBar
              dict={dict}
              items={state.workspaceItems}
              selectedImageId={state.selectedImageId}
              viewMode={state.viewMode}
              spreadItemIds={state.spreadItemIds}
              notice={state.notice}
              onSelectImage={actions.selectImage}
              onToggleSpreadItem={actions.toggleSpreadItem}
              onOpenSpreadView={() => actions.setViewMode('spread')}
              onRemoveImage={actions.removeImage}
              onReorderImages={actions.reorderImages}
              onToggleLock={actions.toggleLockImage}
              onAddPhotos={() => fileInputRef.current?.click()}
              onSyncAll={actions.syncRecipeToAll}
            />
          )}
        </div>
      )}

      {/* In-Place Export Delivery Popover */}
      <AnimatePresence>
        {appMode === 'darkroom' && hasItems && state.activeItem && isExportPopoverOpen && !isLightsOut && (
          <ExportPopover
            dict={dict}
            itemCount={state.workspaceItems.length}
            viewMode={state.viewMode}
            activeItem={state.activeItem}
            spreadItems={state.spreadItems}
            spreadLayout={state.spreadLayout}
            exportSettings={state.exportSettings}
            exportStatus={state.exportStatus}
            exportProgress={state.exportProgress}
            directorySupported={state.directorySupported}
            outputDirName={state.outputDirName}
            onChangeSettings={actions.changeExportSettings}
            onPickDirectory={() => void actions.pickExportDirectory()}
            onExport={() => void actions.exportWithSettings()}
            onCancelExport={actions.cancelExport}
            onClose={() => setIsExportPopoverOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Theme Color Lab Popover */}
      <AnimatePresence>
        {isThemePopoverOpen && !isLightsOut && (
          <ThemePopover
            dict={dict}
            language={state.language}
            activeTheme={state.theme}
            hasItems={hasItems}
            onSelectTheme={actions.setTheme}
            onMatchFramePaper={(paperTone) => {
              actions.updateRecipe({ paperTone, paperTexture: 'halftone-wave' });
              setIsThemePopoverOpen(false);
            }}
            onClose={() => setIsThemePopoverOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Keyboard Shortcuts Reference */}
      <AnimatePresence>
        {isShortcutsOpen && (
          <ShortcutsPopover dict={dict} onClose={() => setIsShortcutsOpen(false)} />
        )}
      </AnimatePresence>

      {/* Quiet Drop Overlay when dragging new photos onto active stage */}
      {appMode === 'darkroom' && hasItems && state.uploadStatus === 'dragging' && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center border-2 border-dashed border-[var(--text-primary)] bg-black/55">
          <span className="rounded-md border border-white/25 bg-black/80 px-4 py-2 font-mono-ui text-[12px] tracking-[0.12em] text-white">
            {dict.dropActiveLabel}
          </span>
        </div>
      )}

      {/* Subtle Ephemeral Status Pill */}
      {!isLightsOut && toastText && (
        <div
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-md border px-3 py-1 font-mono-ui text-[11px] shadow-lg"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor:
              state.notice === 'export_failed' || state.notice === 'recipe_invalid'
                ? 'var(--accent-shutter)'
                : 'var(--border-active)',
            color:
              state.notice === 'export_failed' || state.notice === 'recipe_invalid'
                ? 'var(--accent-shutter)'
                : 'var(--text-primary)',
          }}
        >
          {toastText}
        </div>
      )}
    </div>
  );
}
