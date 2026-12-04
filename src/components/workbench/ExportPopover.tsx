import { motion } from 'motion/react';
import { Download, FolderArchive, X } from 'lucide-react';
import type { Dictionary } from '../../i18n/translations';
import type {
  BatchNamingRule,
  ExportColorProfile,
  ExportMaxEdge,
  ExportMetadataPolicy,
  ExportSettings,
  ExportStatus,
  WorkspaceItem,
} from '../../types/app';
import { computeFrameLayout } from '../../utils/framingLayout';
import { ExportProgressRing, NotchTrack, OdometerNumber, SegmentedDetent } from '../ui/TactileControls';

interface ExportPopoverProps {
  dict: Dictionary;
  itemCount: number;
  activeItem: WorkspaceItem;
  exportSettings: ExportSettings;
  exportStatus: ExportStatus;
  exportProgress: { done: number; total: number } | null;
  onChangeSettings: (patch: Partial<ExportSettings>) => void;
  onExport: () => void;
  onClose: () => void;
}

export function ExportPopover({
  dict,
  itemCount,
  activeItem,
  exportSettings,
  exportStatus,
  exportProgress,
  onChangeSettings,
  onExport,
  onClose,
}: ExportPopoverProps) {
  const effectiveBatch = itemCount > 1 && exportSettings.scope === 'all';

  // Compute live output dimensions for current framed item
  const srcW = activeItem.image.width ?? 1600;
  const srcH = activeItem.image.height ?? 1066;
  const layout = computeFrameLayout(srcW, srcH, activeItem.recipe);
  let outW = layout.canvasWidth;
  let outH = layout.canvasHeight;
  if (exportSettings.maxEdge !== 'original') {
    const limit = Number(exportSettings.maxEdge);
    const longEdge = Math.max(outW, outH);
    if (longEdge > limit) {
      const scale = limit / longEdge;
      outW = Math.max(1, Math.round(outW * scale));
      outH = Math.max(1, Math.round(outH * scale));
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
      className="fixed right-3 top-12 z-50 w-[308px] rounded-lg border p-3.5 shadow-2xl sm:right-4"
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
        {/* Scope */}
        {itemCount > 1 && (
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
              value={exportSettings.fileName}
              onChange={(e) => onChangeSettings({ fileName: e.target.value })}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono-ui text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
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

        {/* Dimensions + Live Odometer Preview */}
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

        {/* Color Profile & Metadata Policy */}
        <label className="block space-y-1">
          <span className="block text-[11px] text-[var(--text-secondary)]">{dict.colorProfileLabel}</span>
          <select
            value={exportSettings.colorProfile}
            onChange={(e) => onChangeSettings({ colorProfile: e.target.value as ExportColorProfile })}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1.5 text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
          >
            <option value="display-p3">{dict.profileDisplayP3}</option>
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

        <button
          type="button"
          disabled={exportStatus === 'rendering'}
          onClick={onExport}
          className="mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md py-2 text-[12px] font-medium detent-transition detent-press disabled:cursor-wait disabled:opacity-60"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-on-primary)',
          }}
        >
          <ExportProgressRing
            status={exportStatus}
            progress={exportProgress}
            idleIcon={effectiveBatch ? <FolderArchive size={13} /> : <Download size={13} />}
          />
          <span>
            {exportStatus === 'rendering'
              ? dict.exportingLabel
              : effectiveBatch
                ? `${dict.exportBatchAction} (${itemCount})`
                : dict.exportPrimaryAction}
          </span>
        </button>
      </div>
    </motion.div>
  );
}
