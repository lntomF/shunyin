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
} from '../../types/app';
import { ExportProgressRing, SegmentedDetent } from '../ui/TactileControls';

interface ExportPopoverProps {
  dict: Dictionary;
  itemCount: number;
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
  exportSettings,
  exportStatus,
  exportProgress,
  onChangeSettings,
  onExport,
  onClose,
}: ExportPopoverProps) {
  const effectiveBatch = itemCount > 1 && exportSettings.scope === 'all';

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
      className="fixed right-3 top-12 z-50 w-[300px] rounded-lg border p-3.5 shadow-2xl sm:right-4"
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

        {/* Format & Quality */}
        <div className="grid grid-cols-2 gap-2">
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

          <label className="block space-y-1">
            <span className="block text-[11px] text-[var(--text-secondary)]">{dict.qualityLabel}</span>
            <select
              value={exportSettings.quality}
              onChange={(e) => onChangeSettings({ quality: e.target.value as ExportSettings['quality'] })}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
            >
              <option value="max">{dict.qualityMax}</option>
              <option value="standard">{dict.qualityStandard}</option>
              <option value="web">{dict.qualityWeb}</option>
            </select>
          </label>
        </div>

        {/* Dimensions */}
        <label className="block space-y-1">
          <span className="block text-[11px] text-[var(--text-secondary)]">{dict.maxEdgeLabel}</span>
          <select
            value={exportSettings.maxEdge}
            onChange={(e) => onChangeSettings({ maxEdge: e.target.value as ExportMaxEdge })}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1.5 text-[11px] text-[var(--text-primary)] focus:border-[var(--border-active)] focus:outline-none"
          >
            <option value="original">{dict.edgeOriginal}</option>
            <option value="4096">{dict.edge4096}</option>
            <option value="2048">{dict.edge2048}</option>
          </select>
        </label>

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
