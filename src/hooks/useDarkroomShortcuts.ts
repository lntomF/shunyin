import { useEffect } from 'react';
import { styleTemplates } from '../data/mockData';
import type { StyleId } from '../types/app';

interface UseDarkroomShortcutsOptions {
  hasItems: boolean;
  isLightsOut: boolean;
  onCompareStart: () => void;
  onCompareEnd: () => void;
  onStepImage: (delta: -1 | 1) => void;
  onSelectStyle: (styleId: StyleId) => void;
  onToggleLoupe: () => void;
  onCycleBackdrop: () => void;
  onToggleGridView: () => void;
  onToggleSpreadView: () => void;
  onToggleLightsOut: () => void;
  onExitLightsOut: () => void;
  onSyncAll: () => void;
  onUndo: () => void;
  onQuickExport: () => void;
  onToggleExportPopover: () => void;
  onToggleShortcuts: () => void;
  onPasteFiles: (files: File[]) => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function useDarkroomShortcuts({
  hasItems,
  isLightsOut,
  onCompareStart,
  onCompareEnd,
  onStepImage,
  onSelectStyle,
  onToggleLoupe,
  onCycleBackdrop,
  onToggleGridView,
  onToggleSpreadView,
  onToggleLightsOut,
  onExitLightsOut,
  onSyncAll,
  onUndo,
  onQuickExport,
  onToggleExportPopover,
  onToggleShortcuts,
  onPasteFiles,
}: UseDarkroomShortcutsOptions) {
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const items = Array.from(e.clipboardData?.items ?? []);
      const files = items
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter((f): f is File => Boolean(f));

      if (files.length) {
        e.preventDefault();
        onPasteFiles(files);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isLightsOut) {
          e.preventDefault();
          onExitLightsOut();
        }
        return;
      }

      if (isEditableTarget(e.target)) return;

      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault();
        onToggleShortcuts();
        return;
      }

      if (!hasItems) return;

      const mod = e.metaKey || e.ctrlKey;

      if (mod && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        onUndo();
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        onSyncAll();
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        onToggleExportPopover();
        return;
      }

      if (mod && !e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        onQuickExport();
        return;
      }

      if (mod || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          onCompareStart();
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onStepImage(-1);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onStepImage(1);
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        onToggleLightsOut();
        return;
      }

      if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        onToggleLoupe();
        return;
      }

      if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        onCycleBackdrop();
        return;
      }

      if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        onToggleGridView();
        return;
      }

      if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        onToggleSpreadView();
        return;
      }

      if (e.key >= '1' && e.key <= '7') {
        const idx = Number(e.key) - 1;
        const tpl = styleTemplates[idx];
        if (tpl) {
          e.preventDefault();
          onSelectStyle(tpl.id);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        onCompareEnd();
      }
    };

    window.addEventListener('paste', handlePaste);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', onCompareEnd);

    return () => {
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', onCompareEnd);
    };
  }, [
    hasItems,
    isLightsOut,
    onCompareEnd,
    onCompareStart,
    onCycleBackdrop,
    onExitLightsOut,
    onPasteFiles,
    onQuickExport,
    onSelectStyle,
    onStepImage,
    onSyncAll,
    onToggleExportPopover,
    onToggleGridView,
    onToggleSpreadView,
    onToggleLightsOut,
    onToggleLoupe,
    onToggleShortcuts,
    onUndo,
  ]);
}
