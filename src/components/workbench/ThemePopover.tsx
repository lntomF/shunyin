import { Check, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import { getWorkbenchTheme, WORKBENCH_THEMES } from '../../data/mockData';
import type { Dictionary } from '../../i18n/translations';
import type { Language, PaperTone, Theme } from '../../types/app';

interface ThemePopoverProps {
  dict: Dictionary;
  language: Language;
  activeTheme: Theme;
  hasItems: boolean;
  onSelectTheme: (theme: Theme) => void;
  onMatchFramePaper: (paperTone: PaperTone) => void;
  onClose: () => void;
}

export function ThemePopover({
  dict,
  language,
  activeTheme,
  hasItems,
  onSelectTheme,
  onMatchFramePaper,
  onClose,
}: ThemePopoverProps) {
  const neutralThemes = WORKBENCH_THEMES.filter((t) => t.group === 'neutral');
  const halftoneThemes = WORKBENCH_THEMES.filter((t) => t.group === 'halftone');
  const currentMeta = getWorkbenchTheme(activeTheme);

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
      className="darkroom-scroll fixed right-3 top-12 z-50 max-h-[calc(100dvh-64px)] w-[332px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-lg border p-3.5 shadow-2xl sm:right-4"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-active)',
      }}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)]">
          {dict.themeMenuTitle}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X size={13} />
        </button>
      </div>

      <div className="space-y-3.5">
        {/* Optical Neutral Themes (Darkroom Carbon / Archival Gallery) */}
        <div className="space-y-1.5">
          <span className="block font-mono-ui text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {dict.themeGroupNeutral}
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {neutralThemes.map((meta) => {
              const active = activeTheme === meta.id;
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => onSelectTheme(meta.id)}
                  className="flex cursor-pointer items-center justify-between rounded-md border px-2.5 py-2 text-left detent-transition detent-press"
                  style={{
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-input)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-medium text-[var(--text-primary)]">
                      {language === 'zh' ? meta.labelZh : meta.labelEn}
                    </div>
                    <div className="font-mono-ui text-[9px] text-[var(--text-muted)]">
                      {meta.shapeLabel}
                    </div>
                  </div>
                  <span
                    className="ml-2 h-4 w-4 shrink-0 rounded-sm border"
                    style={{
                      backgroundColor: meta.isDark ? '#121212' : '#EAEAE7',
                      borderColor: 'var(--border-active)',
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* 9 Halftone Color Lab Themes */}
        <div className="space-y-1.5">
          <span className="block font-mono-ui text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {dict.themeGroupHalftone}
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {halftoneThemes.map((meta) => {
              const active = activeTheme === meta.id;
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => onSelectTheme(meta.id)}
                  className="flex cursor-pointer flex-col gap-1.5 rounded-md border p-2 text-left detent-transition detent-press"
                  style={{
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-input)',
                  }}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-medium text-[var(--text-primary)]">
                        {language === 'zh' ? meta.labelZh : meta.labelEn}
                      </div>
                      <div className="font-mono-ui text-[8px] tracking-[0.06em] text-[var(--text-muted)]">
                        {meta.shapeLabel}
                      </div>
                    </div>
                    {active && <Check size={11} className="mt-0.5 shrink-0 text-[var(--accent-primary)]" />}
                  </div>

                  {/* Authentic 5-Stop Ink Bar */}
                  <div className="grid h-2 w-full grid-cols-5 overflow-hidden rounded-[3px] border border-black/15">
                    {meta.halftone.stops.map((hex, i) => (
                      <span key={i} style={{ backgroundColor: hex }} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {hasItems && (
          <button
            type="button"
            onClick={() => onMatchFramePaper(currentMeta.paperTone)}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[var(--border-active)] py-1.5 text-[11px] font-medium text-[var(--text-primary)] detent-transition detent-press hover:bg-[var(--accent-soft)]"
          >
            <Sparkles size={11} />
            <span>{dict.themeSyncPaperBtn}</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}
