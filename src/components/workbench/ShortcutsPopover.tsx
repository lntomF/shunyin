import { motion } from 'motion/react';
import { X } from 'lucide-react';
import type { Dictionary } from '../../i18n/translations';

interface ShortcutsPopoverProps {
  dict: Dictionary;
  onClose: () => void;
}

export function ShortcutsPopover({ dict, onClose }: ShortcutsPopoverProps) {
  const rows = [
    ['Space', dict.shortcutCompare],
    ['← / →', dict.shortcutNav],
    ['1 – 7', dict.shortcutStyles],
    ['Z / 2×Click', dict.shortcutLoupe],
    ['B', dict.shortcutBackdrop],
    ['G', dict.shortcutGrid],
    ['D', dict.shortcutSpread],
    ['Tab', dict.shortcutLightsOut],
    ['⌘/Ctrl + Z', dict.shortcutUndo],
    ['⌘/Ctrl + V', dict.shortcutPaste],
    ['⇧⌘A', dict.shortcutSync],
    ['⌘/Ctrl + E', dict.shortcutExport],
    ['⇧⌘E', dict.shortcutExportMenu],
    ['← / → (Pose)', dict.shortcutPoseNav],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg border p-4 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-active)',
        }}
      >
        <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
          <span className="font-mono-ui text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)]">
            {dict.shortcutsLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-2">
          {rows.map(([keys, desc]) => (
            <div key={keys} className="flex items-center justify-between gap-4 text-[12px]">
              <span className="text-[var(--text-secondary)]">{desc}</span>
              <kbd className="shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-input)] px-1.5 py-0.5 font-mono-ui text-[10px] text-[var(--text-primary)]">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
