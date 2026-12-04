import {
  ChevronDown,
  Download,
  Eye,
  HelpCircle,
  Maximize2,
  Palette,
  Trash2,
  Undo2,
  ZoomIn,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getWorkbenchTheme } from '../../data/mockData';
import type { Dictionary } from '../../i18n/translations';
import type { ExportStatus, Language, StageBackdrop, Theme, WorkbenchViewMode } from '../../types/app';
import { ExportProgressRing, SegmentedDetent } from '../ui/TactileControls';

interface TopBarProps {
  dict: Dictionary;
  language: Language;
  theme: Theme;
  stageBackdrop: StageBackdrop;
  viewMode: WorkbenchViewMode;
  hasItems: boolean;
  itemCount: number;
  canUndo: boolean;
  isComparingOriginal: boolean;
  isLoupeZoomed: boolean;
  isExportPopoverOpen: boolean;
  isThemePopoverOpen: boolean;
  exportStatus: ExportStatus;
  exportProgress: { done: number; total: number } | null;
  onSetLanguage: (lang: Language) => void;
  onToggleThemePopover: () => void;
  onSetBackdrop: (backdrop: StageBackdrop) => void;
  onSetViewMode: (viewMode: WorkbenchViewMode) => void;
  onUndo: () => void;
  onCompareStart: () => void;
  onCompareEnd: () => void;
  onToggleLoupe: () => void;
  onEnterLightsOut: () => void;
  onToggleShortcuts: () => void;
  onClearWorkspace: () => void;
  onQuickExport: () => void;
  onCancelExport: () => void;
  onToggleExportPopover: () => void;
}

export function TopBar({
  dict,
  language,
  theme,
  stageBackdrop,
  viewMode,
  hasItems,
  itemCount,
  canUndo,
  isComparingOriginal,
  isLoupeZoomed,
  isExportPopoverOpen,
  isThemePopoverOpen,
  exportStatus,
  exportProgress,
  onSetLanguage,
  onToggleThemePopover,
  onSetBackdrop,
  onSetViewMode,
  onUndo,
  onCompareStart,
  onCompareEnd,
  onToggleLoupe,
  onEnterLightsOut,
  onToggleShortcuts,
  onClearWorkspace,
  onQuickExport,
  onCancelExport,
  onToggleExportPopover,
}: TopBarProps) {
  const progressRatio =
    exportStatus === 'rendering' && exportProgress && exportProgress.total > 0
      ? Math.max(0.08, exportProgress.done / exportProgress.total)
      : exportStatus === 'rendering'
        ? 0.45
        : exportStatus === 'done'
          ? 1
          : 0;

  const activeThemeMeta = getWorkbenchTheme(theme);

  return (
    <header
      className="relative z-40 flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3 sm:px-4"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* 2px precision top progress rail */}
      {progressRatio > 0 && (
        <motion.div
          className="pointer-events-none absolute left-0 top-0 h-[2px]"
          style={{ backgroundColor: 'var(--text-primary)' }}
          initial={{ width: '0%', opacity: 1 }}
          animate={{ width: `${progressRatio * 100}%`, opacity: exportStatus === 'done' ? 0 : 1 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
        />
      )}

      {/* Left: Brand & Local Sovereign Marker */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex items-center gap-2">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent-shutter)' }}
            aria-hidden="true"
          />
          <span className="text-[12px] font-semibold tracking-[0.18em] text-[var(--text-primary)]">
            {dict.brandName}
          </span>
        </div>
        <span className="hidden h-3 w-[1px] bg-[var(--border-hairline)] sm:inline-block" />
        <span className="hidden font-mono-ui text-[10px] tracking-[0.12em] text-[var(--text-secondary)] xl:inline-block">
          {dict.localOnlyBadge}
        </span>
      </div>

      {/* Center: View Mode + Backdrop + Optical Inspection Controls */}
      {hasItems && (
        <div className="hidden items-center gap-2 md:flex">
          <SegmentedDetent
            layoutId="view-mode-pill"
            size="xs"
            value={viewMode}
            onChange={onSetViewMode}
            options={[
              { value: 'single', label: dict.viewSingle },
              { value: 'grid', label: dict.viewGrid, title: 'G' },
              { value: 'carousel', label: dict.viewCarousel },
              { value: 'spread', label: dict.viewSpread, title: 'D' },
            ]}
          />

          <span className="hidden h-3.5 w-[1px] bg-[var(--border-hairline)] lg:inline-block" />

          <div className="hidden items-center gap-2 lg:flex">
            <SegmentedDetent
              layoutId="stage-backdrop-pill"
              size="xs"
              value={stageBackdrop}
              onChange={onSetBackdrop}
              options={[
                { value: 'carbon', label: dict.backdropCarbon, title: dict.backdropTitle },
                { value: 'gray18', label: dict.backdropGray18, title: dict.backdropTitle },
                { value: 'gallery', label: dict.backdropGallery, title: dict.backdropTitle },
                { value: 'halftone', label: dict.backdropHalftone, title: dict.backdropTitle },
              ]}
            />

            {viewMode === 'single' && (
              <>
                <span className="h-3.5 w-[1px] bg-[var(--border-hairline)]" />

                <button
                  type="button"
                  title={dict.compareLabel}
                  onPointerDown={onCompareStart}
                  onPointerUp={onCompareEnd}
                  onPointerLeave={onCompareEnd}
                  onPointerCancel={onCompareEnd}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium detent-transition detent-press"
                  style={{
                    borderColor: isComparingOriginal ? 'var(--border-active)' : 'var(--border-hairline)',
                    backgroundColor: isComparingOriginal ? 'var(--accent-primary)' : 'transparent',
                    color: isComparingOriginal ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <Eye size={12} />
                  <span className="font-mono-ui">Space</span>
                </button>

                <button
                  type="button"
                  title={dict.loupeLabel}
                  onClick={onToggleLoupe}
                  aria-pressed={isLoupeZoomed}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium detent-transition detent-press"
                  style={{
                    borderColor: isLoupeZoomed ? 'var(--border-active)' : 'var(--border-hairline)',
                    backgroundColor: isLoupeZoomed ? 'var(--accent-primary)' : 'transparent',
                    color: isLoupeZoomed ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <ZoomIn size={12} />
                  <span className="font-mono-ui">1:1</span>
                </button>

                <button
                  type="button"
                  title={dict.lightsOutLabel}
                  onClick={onEnterLightsOut}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
                >
                  <Maximize2 size={12} />
                  <span className="font-mono-ui">Tab</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Right: Utilities & In-Place Export Split Control */}
      <div className="flex items-center gap-1.5">
        {hasItems && (
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title={dict.undoLabel}
            aria-label={dict.undoLabel}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--border-active)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Undo2 size={13} />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleShortcuts}
          title={dict.shortcutsLabel}
          aria-label={dict.shortcutsLabel}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
        >
          <HelpCircle size={13} />
        </button>

        <button
          type="button"
          onClick={() => onSetLanguage(language === 'zh' ? 'en' : 'zh')}
          className="inline-flex h-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] px-2 font-mono-ui text-[10px] font-medium text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
        >
          {language === 'zh' ? 'EN' : '中'}
        </button>

        <button
          type="button"
          onClick={onToggleThemePopover}
          aria-expanded={isThemePopoverOpen}
          title={dict.themeMenuTitle}
          aria-label={dict.themeMenuTitle}
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
          style={{
            borderColor: isThemePopoverOpen ? 'var(--border-active)' : 'var(--border-hairline)',
            backgroundColor: isThemePopoverOpen ? 'var(--accent-soft)' : 'transparent',
            color: isThemePopoverOpen ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          <Palette size={12} />
          <span className="inline-flex items-center gap-0.5">
            <span
              className="h-2.5 w-1.5 rounded-[1px]"
              style={{ backgroundColor: activeThemeMeta.halftone.stops[1] }}
            />
            <span
              className="h-2.5 w-1.5 rounded-[1px]"
              style={{ backgroundColor: activeThemeMeta.halftone.stops[2] }}
            />
            <span
              className="h-2.5 w-1.5 rounded-[1px]"
              style={{ backgroundColor: activeThemeMeta.halftone.stops[3] }}
            />
          </span>
        </button>

        {hasItems && (
          <>
            <button
              type="button"
              onClick={onClearWorkspace}
              title={dict.clearWorkspace}
              aria-label={dict.clearWorkspace}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--accent-shutter)] hover:text-[var(--accent-shutter)]"
            >
              <Trash2 size={13} />
            </button>

            <div className="ml-1 inline-flex h-7 items-stretch overflow-hidden rounded-md border border-[var(--border-active)]">
              <button
                type="button"
                disabled={exportStatus === 'rendering'}
                onClick={onQuickExport}
                className="inline-flex cursor-pointer items-center gap-1.5 px-2.5 text-[11px] font-medium detent-transition detent-press disabled:cursor-wait disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-on-primary)',
                }}
              >
                <ExportProgressRing
                  status={exportStatus}
                  progress={exportProgress}
                  idleIcon={<Download size={12} />}
                />
                <span>
                  {exportStatus === 'rendering'
                    ? dict.exportingLabel
                    : viewMode === 'spread'
                      ? dict.spreadExportBtn
                      : itemCount > 1
                        ? `${dict.exportBtn} (${itemCount})`
                        : dict.exportCurrentShort}
                </span>
              </button>
              {exportStatus === 'rendering' && (
                <button
                  type="button"
                  onClick={onCancelExport}
                  title={dict.cancelExportLabel}
                  aria-label={dict.cancelExportLabel}
                  className="inline-flex cursor-pointer items-center justify-center border-l px-2 text-[10px] font-medium text-[var(--accent-shutter)] detent-transition hover:bg-black/10"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    borderColor: 'rgba(128, 128, 128, 0.25)',
                  }}
                >
                  {dict.cancelExportLabel}
                </button>
              )}
              <button
                type="button"
                aria-expanded={isExportPopoverOpen}
                aria-label={dict.exportPopoverTitle}
                onClick={onToggleExportPopover}
                className="inline-flex w-6 cursor-pointer items-center justify-center border-l detent-transition detent-press"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-on-primary)',
                  borderColor: 'rgba(128, 128, 128, 0.25)',
                }}
              >
                <ChevronDown size={12} />
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
