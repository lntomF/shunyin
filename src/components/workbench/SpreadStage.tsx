import { ArrowLeftRight, Download, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { getWorkbenchTheme } from '../../data/mockData';
import type { Dictionary } from '../../i18n/translations';
import type {
  ExportStatus,
  FramingRecipe,
  SpreadLayoutId,
  StageBackdrop,
  Theme,
  WorkspaceItem,
} from '../../types/app';
import { computeSpreadLayout } from '../../utils/spreadLayout';
import { HalftoneStageBackdrop } from '../ui/HalftoneStageBackdrop';
import { ExportProgressRing, SegmentedDetent } from '../ui/TactileControls';
import { SpreadComposition } from '../watermark/SpreadComposition';

interface SpreadStageProps {
  dict: Dictionary;
  totalCount: number;
  spreadItems: WorkspaceItem[];
  spreadLayout: SpreadLayoutId;
  activeRecipe: FramingRecipe;
  theme: Theme;
  stageBackdrop: StageBackdrop;
  exportStatus: ExportStatus;
  exportProgress: { done: number; total: number } | null;
  onChangeLayout: (layout: SpreadLayoutId) => void;
  onSwapOrder: () => void;
  onToggleSpreadItem: (id: string) => void;
  onExportSpread: () => void;
  onAddPhotos: () => void;
}

const BACKDROP_HEX: Record<Exclude<StageBackdrop, 'halftone'>, string> = {
  carbon: '#121212',
  gray18: '#767676',
  gallery: '#EAEAE7',
};

export function SpreadStage({
  dict,
  totalCount,
  spreadItems,
  spreadLayout,
  activeRecipe,
  theme,
  stageBackdrop,
  exportStatus,
  exportProgress,
  onChangeLayout,
  onSwapOrder,
  onToggleSpreadItem,
  onExportSpread,
  onAddPhotos,
}: SpreadStageProps) {
  const themeMeta = getWorkbenchTheme(theme);
  const useHalftoneBackdrop = stageBackdrop === 'halftone';
  const stageBg = useHalftoneBackdrop ? 'var(--bg-stage)' : BACKDROP_HEX[stageBackdrop];
  const isLightStage =
    stageBackdrop === 'gallery' || (useHalftoneBackdrop && !themeMeta.isDark);

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 920, height: 600 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (totalCount < 2 || spreadItems.length < 2) {
    return (
      <main
        className="flex min-h-0 flex-1 flex-col items-center justify-center p-6 text-center transition-colors duration-200"
        style={{ backgroundColor: stageBg }}
      >
        <div
          className="max-w-md space-y-3 rounded-lg border p-6"
          style={{
            backgroundColor: isLightStage ? 'rgba(255,255,255,0.88)' : 'rgba(24,24,26,0.9)',
            borderColor: isLightStage ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)',
            color: isLightStage ? '#141414' : '#EAEAE7',
          }}
        >
          <p className="text-[13px] font-medium">{dict.spreadEmptyTitle}</p>
          <p className="text-[11px] opacity-70">{dict.spreadEmptyHint}</p>
          {totalCount < 2 && (
            <button
              type="button"
              onClick={onAddPhotos}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-[11px] font-medium detent-press"
              style={{
                borderColor: 'var(--border-active)',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              <Plus size={12} />
              <span>{dict.addPhotos}</span>
            </button>
          )}
        </div>
      </main>
    );
  }

  const effectiveItems =
    spreadLayout === 'triptych-strip' ? spreadItems.slice(0, 3) : spreadItems.slice(0, 2);

  const layout = computeSpreadLayout(
    effectiveItems.map((entry) => ({
      width: entry.image.width ?? 1600,
      height: entry.image.height ?? 1066,
    })),
    spreadLayout,
    activeRecipe.marginScale,
  );

  const paddingX = stageSize.width < 640 ? 28 : 64;
  const paddingY = stageSize.height < 520 ? 28 : 56;
  const availW = Math.max(120, stageSize.width - paddingX);
  const availH = Math.max(120, stageSize.height - paddingY);
  const fitScale = Math.min(availW / layout.canvasWidth, availH / layout.canvasHeight);
  const fittedW = Math.round(layout.canvasWidth * fitScale);
  const fittedH = Math.round(layout.canvasHeight * fitScale);

  return (
    <main
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: stageBg }}
    >
      {useHalftoneBackdrop && <HalftoneStageBackdrop theme={theme} />}

      {/* Top Curated Spread Control Strip */}
      <div
        className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2 sm:px-4"
        style={{
          backgroundColor: isLightStage ? 'rgba(255,255,255,0.72)' : 'rgba(18,18,18,0.78)',
          borderColor: isLightStage ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedDetent
            layoutId="spread-layout-pill"
            size="xs"
            value={spreadLayout}
            onChange={onChangeLayout}
            options={[
              { value: 'diptych-equal', label: dict.spreadEqual },
              { value: 'diptych-lead', label: dict.spreadLead },
              { value: 'triptych-strip', label: dict.spreadTriptych },
              { value: 'book-spread', label: dict.spreadBook },
            ]}
          />

          <button
            type="button"
            onClick={onSwapOrder}
            title={dict.spreadSwap}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] detent-transition detent-press hover:border-[var(--border-active)]"
          >
            <ArrowLeftRight size={11} />
            <span>{dict.spreadSwap}</span>
          </button>

          <span className="hidden font-mono-ui text-[10px] text-[var(--text-muted)] sm:inline-block">
            {layout.canvasWidth} × {layout.canvasHeight} px
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Selected plates chips */}
          <div className="hidden items-center gap-1 xl:flex">
            {effectiveItems.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onToggleSpreadItem(entry.id)}
                title={dict.spreadFrameHint}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-input)] px-1.5 py-0.5 font-mono-ui text-[10px] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
              >
                <span className="text-[var(--text-primary)]">0{idx + 1}</span>
                <span className="max-w-[76px] truncate">{entry.image.name}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={exportStatus === 'rendering'}
            onClick={onExportSpread}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-active)] px-2.5 py-1 text-[11px] font-medium detent-transition detent-press disabled:cursor-wait disabled:opacity-60"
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
            <span>{exportStatus === 'rendering' ? dict.exportingLabel : dict.spreadExportBtn}</span>
          </button>
        </div>
      </div>

      {/* Zero-Crop Spread Artwork Stage */}
      <div
        ref={stageRef}
        className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3"
      >
        <motion.div
          layout
          transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
          className="shadow-[0_24px_70px_-24px_rgba(0,0,0,0.65)]"
          style={{
            width: `${fittedW}px`,
            height: `${fittedH}px`,
          }}
        >
          <SpreadComposition
            items={effectiveItems}
            layout={layout}
            layoutId={spreadLayout}
            recipe={activeRecipe}
          />
        </motion.div>

        <div
          className="pointer-events-none absolute bottom-2 right-3 rounded-full px-2 py-0.5 font-mono-ui text-[10px]"
          style={{
            color: isLightStage ? 'rgba(0,0,0,0.48)' : 'rgba(255,255,255,0.42)',
          }}
        >
          {dict.spreadFrameHint}
        </div>
      </div>
    </main>
  );
}
