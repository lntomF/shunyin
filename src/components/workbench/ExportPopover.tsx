import { motion } from 'motion/react';
import { Download, FolderArchive, FolderOpen, X } from 'lucide-react';
import type { Dictionary } from '../../i18n/translations';
import type {
  BatchNamingRule,
  ExportColorProfile,
  ExportDeliveryMode,
  ExportMaxEdge,
  ExportMetadataPolicy,
  ExportSettings,
  ExportStatus,
  SpreadLayoutId,
  WorkbenchViewMode,
  WorkspaceItem,
} from '../../types/app';
import { computeFrameLayout, getPrintDimensions } from '../../utils/framingLayout';
import { computeSpreadLayout } from '../../utils/spreadLayout';
import { ExportProgressRing, NotchTrack, OdometerNumber, SegmentedDetent } from '../ui/TactileControls';

interface ExportPopoverProps {
  dict: Dictionary;
  itemCount: number;
  viewMode: WorkbenchViewMode;
  activeItem: WorkspaceItem;
  spreadItems: WorkspaceItem[];
  spreadLayout: SpreadLayoutId;
  exportSettings: ExportSettings;
  exportStatus: ExportStatus;
  exportProgress: { done: number; total: number } | null;
  directorySupported: boolean;
  outputDirName: string | null;
  onChangeSettings: (patch: Partial<ExportSettings>) => void;
  onPickDirectory: () => void;
  onExport: () => void;
  onCancelExport: () => void;
  onClose: () => void;
}

const PROFILE_SHORT_LABEL: Record<ExportColorProfile, string> = {
  'display-p3': 'Display P3',
  'adobe-rgb': 'Adobe RGB',
  srgb: 'sRGB',
};

export function ExportPopover({
  dict,
  itemCount,
  viewMode,
  activeItem,
  spreadItems,
  spreadLayout,
  exportSettings,
  exportStatus,
  exportProgress,
  directorySupported,
  outputDirName,
  onChangeSettings,
  onPickDirectory,
  onExport,
  onCancelExport,
  onClose,
}: ExportPopoverProps) {
  const isSpreadView = viewMode === 'spread' && spreadItems.length >= 2;
  const effectiveBatch = !isSpreadView && itemCount > 1 && exportSettings.scope === 'all';
  const useFolderDelivery = directorySupported && exportSettings.deliveryMode === 'directory';

  // Compute live output dimensions for active single item OR curated spread
  let canvasW: number;
  let canvasH: number;
  if (isSpreadView) {
    const effectiveSpreadItems =
      spreadLayout === 'triptych-strip' ? spreadItems.slice(0, 3) : spreadItems.slice(0, 2);
    const spreadGeom = computeSpreadLayout(
      effectiveSpreadItems.map((entry) => ({
        width: entry.image.width ?? 1600,
        height: entry.image.height ?? 1066,
      })),
      spreadLayout,
      activeItem.recipe.marginScale,
    );
    canvasW = spreadGeom.canvasWidth;
    canvasH = spreadGeom.canvasHeight;
  } else {
    const srcW = activeItem.image.width ?? 1600;
    const srcH = activeItem.image.height ?? 1066;
    const layout = computeFrameLayout(srcW, srcH, activeItem.recipe);
    canvasW = layout.canvasWidth;
    canvasH = layout.canvasHeight;
  }

  let outW = canvasW;
  let outH = canvasH;
  if (exportSettings.maxEdge !== 'original') {
    const limit = Number(exportSettings.maxEdge);
    const longEdge = Math.max(outW, outH);
    if (longEdge > limit) {
      const scale = limit / longEdge;
      outW = Math.max(1, Math.round(outW * scale));
      outH = Math.max(1, Math.round(outH * scale));
    }
  }

  const printInfo = getPrintDimensions(
    outW,
    outH,
    isSpreadView ? 'original' : activeItem.recipe.aspectRatio,
    exportSettings.printDpi,
  );
  const roundedMmW = Math.round(printInfo.widthMm);
  const roundedMmH = Math.round(printInfo.heightMm);

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
      className="darkroom-scroll fixed right-3 top-12 z-50 max-h-[calc(100dvh-64px)] w-[316px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-lg border p-3.5 shadow-2xl sm:right-4"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-active)',
      }}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)]">
          {dict.exportPopoverTitle}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X size={13} />
        </button>
      </div>

      <div className="space-y-3">
        {/* Delivery Mode (Chromium File System Access API vs Browser Download / ZIP) */}
        {directorySupported && (
          <div className="space-y-1.5">
            <span className="block text-[11px] text-[var(--text-secondary)]">{dict.deliveryModeLabel}</span>
            <SegmentedDetent
              layoutId="delivery-mode-pill"
              size="xs"
              className="w-full"
              value={exportSettings.deliveryMode}
              onChange={(deliveryMode: ExportDeliveryMode) => onChangeSettings({ deliveryMode })}
              options={[
                { value: 'download', label: dict.deliveryDownload },
                { value: 'directory', label: dict.deliveryDirectory },
              ]}
            />
            {exportSettings.deliveryMode === 'directory' && (
              <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5">
                <span className="flex min-w-0 items-center gap-1.5 font-mono-ui text-[10px] text-[var(--text-primary)]">
                  <FolderOpen size={11} className="shrink-0 text-[var(--text-secondary)]" />
                  <span className="truncate">{outputDirName ?? dict.pickFolderBtn}</span>
                </span>
                <button
                  type="button"
                  onClick={onPickDirectory}
                  className="shrink-0 cursor-pointer rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono-ui text-[10px] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
                >
                  {outputDirName ? dict.changeFolderBtn : dict.pickFolderBtn}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Scope (hidden while exporting active spread) */}
        {!isSpreadView && itemCount > 1 && (
          <div className="space-y-1">
            <span className="block text-[11px] text-[var(--text-secondary)]">{dict.exportScopeLabel}</span>
            <SegmentedDetent
              layoutId="export-scope-pill"
              size="xs"
              className="w-full"
              value={exportSettings.scope}
              onChange={(scope) => onChangeSettings({ scope })}
              options={[
                { value: 'current', label: dict.scopeCurrent },
                { value: 'all', label: `${dict.scopeAll} (${itemCount})` },
              ]}
            />
          </div>
        )}

        {/* File Name OR Batch Naming */}
        {!effectiveBatch ? (
          <label className="block space-y-1">
            <span className="block text-[11px] text-[var(--text-secondary)]">{dict.fileNameLabel}</span>
            <input
              type="text"
              value={isSpreadView ? `${activeItem.image.name}_spread` : exportSettings.fileName}
              readOnly={isSpreadView}
              onChange={(e) => onChangeSettings({ fileName: e.target.value })}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono-ui text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none read-only:opacity-75"
            />
          </label>
        ) : (
          <div className="space-y-1.5">
            <span className="block text-[11px] text-[var(--text-secondary)]">{dict.batchNamingLabel}</span>
            <SegmentedDetent
              layoutId="batch-naming-pill"
              size="xs"
              className="w-full"
              value={exportSettings.batchNaming}
              onChange={(batchNaming: BatchNamingRule) => onChangeSettings({ batchNaming })}
              options={[
                { value: 'original_framed', label: dict.namingOriginalFramed },
                { value: 'index_original', label: dict.namingIndexOriginal },
                { value: 'prefix_index', label: dict.namingPrefixIndex },
              ]}
            />
            {exportSettings.batchNaming === 'prefix_index' && (
              <input
                type="text"
                value={exportSettings.batchPrefix}
                placeholder={dict.batchPrefixLabel}
                onChange={(e) => onChangeSettings({ batchPrefix: e.target.value })}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1 font-mono-ui text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
              />
            )}
          </div>
        )}

        {/* Format */}
        <div className="space-y-1">
          <span className="block text-[11px] text-[var(--text-secondary)]">{dict.formatLabel}</span>
          <SegmentedDetent
            layoutId="export-format-pill"
            size="xs"
            className="w-full"
            value={exportSettings.format}
            onChange={(format) => onChangeSettings({ format })}
            options={[
              { value: 'JPG', label: 'JPG' },
              { value: 'PNG', label: 'PNG' },
            ]}
          />
        </div>

        {/* Quality Notch Track */}
        <div className="space-y-1">
          <span className="block text-[11px] text-[var(--text-secondary)]">{dict.qualityLabel}</span>
          <NotchTrack
            layoutId="export-quality-notch"
            value={exportSettings.quality}
            onChange={(quality) => onChangeSettings({ quality })}
            stops={[
              { value: 'web', label: dict.qualityWeb },
              { value: 'standard', label: dict.qualityStandard },
              { value: 'max', label: dict.qualityMax },
            ]}
          />
        </div>

        {/* Print Density (72 DPI vs 300 DPI) */}
        <div className="space-y-1">
          <span className="block text-[11px] text-[var(--text-secondary)]">{dict.printDpiLabel}</span>
          <SegmentedDetent
            layoutId="print-dpi-pill"
            size="xs"
            className="w-full"
            value={String(exportSettings.printDpi) as '72' | '300'}
            onChange={(val) => onChangeSettings({ printDpi: val === '72' ? 72 : 300 })}
            options={[
              { value: '72', label: dict.dpi72Label },
              { value: '300', label: dict.dpi300Label },
            ]}
          />
        </div>

        {/* Dimensions + Live Odometer Print Ruler */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">{dict.maxEdgeLabel}</span>
            <span className="inline-flex items-center gap-0.5 font-mono-ui text-[10px] text-[var(--text-primary)]">
              <OdometerNumber value={outW} />
              <span>×</span>
              <OdometerNumber value={outH} />
              <span className="ml-0.5 text-[var(--text-muted)]">px</span>
            </span>
          </div>

          <div className="flex items-center justify-between rounded border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1 font-mono-ui text-[10px]">
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              {printInfo.isLowDpi && (
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--accent-shutter)' }}
                  title={dict.printRulerLowDpi}
                />
              )}
              <span className="inline-flex items-center gap-0.5 text-[var(--text-primary)]">
                <OdometerNumber value={roundedMmW} />
                <span>×</span>
                <OdometerNumber value={roundedMmH} />
                <span className="ml-0.5 text-[var(--text-muted)]">mm</span>
              </span>
              {printInfo.paperLabel && (
                <span className="text-[var(--text-muted)]">({printInfo.paperLabel})</span>
              )}
            </span>
            <span
              className="inline-flex items-center gap-0.5"
              style={{
                color: printInfo.isLowDpi ? 'var(--accent-shutter)' : 'var(--text-secondary)',
              }}
            >
              @ <OdometerNumber value={printInfo.effectiveDpi} /> DPI
            </span>
          </div>

          {printInfo.isLowDpi && (
            <p className="font-mono-ui text-[9px] text-[var(--accent-shutter)]">
              {dict.printRulerLowDpi}
            </p>
          )}

          <select
            value={exportSettings.maxEdge}
            onChange={(e) => onChangeSettings({ maxEdge: e.target.value as ExportMaxEdge })}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1.5 text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
          >
            <option value="original">{dict.edgeOriginal}</option>
            <option value="4096">{dict.edge4096}</option>
            <option value="2048">{dict.edge2048}</option>
          </select>
        </div>

        {/* Color Profile & Pipeline Badge */}
        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">{dict.colorProfileLabel}</span>
            <span className="font-mono-ui text-[9px] text-[var(--text-muted)]">
              {activeItem.exifData.colorSpace} → {PROFILE_SHORT_LABEL[exportSettings.colorProfile]}
            </span>
          </div>
          <select
            value={exportSettings.colorProfile}
            onChange={(e) => onChangeSettings({ colorProfile: e.target.value as ExportColorProfile })}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1.5 text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
          >
            <option value="display-p3">{dict.profileDisplayP3}</option>
            <option value="adobe-rgb">{dict.profileAdobeRgb}</option>
            <option value="srgb">{dict.profileSrgb}</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="block text-[11px] text-[var(--text-secondary)]">{dict.metadataPolicyLabel}</span>
          <select
            value={exportSettings.metadataPolicy}
            onChange={(e) => onChangeSettings({ metadataPolicy: e.target.value as ExportMetadataPolicy })}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1.5 text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
          >
            <option value="keep-copyright-strip-gps">{dict.policyKeepStripGps}</option>
            <option value="strip-all">{dict.policyStripAll}</option>
          </select>
        </label>

        <div className="mt-1 flex items-center gap-1.5">
          <button
            type="button"
            disabled={exportStatus === 'rendering'}
            onClick={onExport}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 text-[12px] font-medium detent-transition detent-press disabled:cursor-wait disabled:opacity-60"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            <ExportProgressRing
              status={exportStatus}
              progress={exportProgress}
              idleIcon={
                useFolderDelivery ? (
                  <FolderOpen size={13} />
                ) : effectiveBatch ? (
                  <FolderArchive size={13} />
                ) : (
                  <Download size={13} />
                )
              }
            />
            <span>
              {exportStatus === 'rendering'
                ? dict.exportingLabel
                : isSpreadView
                  ? dict.spreadExportBtn
                  : effectiveBatch
                    ? useFolderDelivery
                      ? `${dict.deliveryDirectory} (${itemCount})`
                      : `${dict.exportBatchAction} (${itemCount})`
                    : dict.exportPrimaryAction}
            </span>
          </button>

          {exportStatus === 'rendering' && (
            <button
              type="button"
              onClick={onCancelExport}
              className="inline-flex cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] px-2.5 py-2 text-[11px] font-medium text-[var(--accent-shutter)] detent-transition hover:border-[var(--accent-shutter)]"
            >
              {dict.cancelExportLabel}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
