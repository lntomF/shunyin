import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { useRef } from 'react';
import { getWorkbenchTheme } from '../../data/mockData';
import type { Dictionary } from '../../i18n/translations';
import type { StageBackdrop, Theme, WorkspaceItem } from '../../types/app';
import { computeFrameLayout } from '../../utils/framingLayout';
import { HalftoneStageBackdrop } from '../ui/HalftoneStageBackdrop';
import { OdometerNumber } from '../ui/TactileControls';
import { FrameComposition } from '../watermark/FrameComposition';

interface CarouselPreviewProps {
  dict: Dictionary;
  items: WorkspaceItem[];
  selectedImageId: string;
  theme: Theme;
  stageBackdrop: StageBackdrop;
  onSelectImage: (id: string) => void;
  onOpenSingle: (id: string) => void;
}

const BACKDROP_HEX: Record<Exclude<StageBackdrop, 'halftone'>, string> = {
  carbon: '#121212',
  gray18: '#767676',
  gallery: '#EAEAE7',
};

export function CarouselPreview({
  dict,
  items,
  selectedImageId,
  theme,
  stageBackdrop,
  onSelectImage,
  onOpenSingle,
}: CarouselPreviewProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const themeMeta = getWorkbenchTheme(theme);
  const useHalftoneBackdrop = stageBackdrop === 'halftone';
  const stageBg = useHalftoneBackdrop ? 'var(--bg-stage)' : BACKDROP_HEX[stageBackdrop];
  const isLightStage =
    stageBackdrop === 'gallery' || (useHalftoneBackdrop && !themeMeta.isDark);
  const activeIdx = Math.max(0, items.findIndex((i) => i.id === selectedImageId));

  const stepTo = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, targetIdx));
    const target = items[clamped];
    if (!target) return;
    onSelectImage(target.id);
    const child = scrollerRef.current?.children[clamped] as HTMLElement | undefined;
    child?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  return (
    <div
      className="relative flex flex-1 flex-col justify-between overflow-hidden"
      style={{
        backgroundColor: stageBg,
        transition: 'background-color 140ms cubic-bezier(0.2, 0, 0, 1)',
      }}
    >
      {/* Top sequence bar */}
      {useHalftoneBackdrop && <HalftoneStageBackdrop theme={theme} />}
      <div className="relative z-10 flex items-center justify-between px-6 pt-4">
        <div
          className="inline-flex items-center gap-1.5 font-mono-ui text-[11px]"
          style={{ color: isLightStage ? '#444444' : '#B5B5B5' }}
        >
          <OdometerNumber value={activeIdx + 1} />
          <span>/ {items.length}</span>
          {items.length <= 1 && <span className="ml-3 opacity-70">{dict.carouselEmptyHint}</span>}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activeIdx <= 0}
            aria-label="Previous frame"
            onClick={() => stepTo(activeIdx - 1)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border detent-press disabled:opacity-30"
            style={{
              borderColor: isLightStage ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.18)',
              color: isLightStage ? '#161616' : '#EDEDED',
            }}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            disabled={activeIdx >= items.length - 1}
            aria-label="Next frame"
            onClick={() => stepTo(activeIdx + 1)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border detent-press disabled:opacity-30"
            style={{
              borderColor: isLightStage ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.18)',
              color: isLightStage ? '#161616' : '#EDEDED',
            }}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Horizontal Scroll-Snap Sequence */}
      <div
        ref={scrollerRef}
        className="hide-scrollbar relative z-10 flex flex-1 snap-x snap-mandatory items-center gap-6 overflow-x-auto px-12 py-6"
      >
        {items.map((item) => {
          const active = item.id === selectedImageId;
          const href = item.image.objectUrl ?? item.image.persistedSrc ?? item.image.src;
          const w = item.image.width ?? 1600;
          const h = item.image.height ?? 1066;
          const layout = computeFrameLayout(w, h, item.recipe);

          return (
            <div
              key={item.id}
              onClick={() => onSelectImage(item.id)}
              onDoubleClick={() => onOpenSingle(item.id)}
              className="group relative flex h-[min(64dvh,540px)] shrink-0 snap-center cursor-pointer items-center justify-center"
              style={{
                aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}`,
                opacity: active ? 1 : 0.72,
                transition: 'opacity 150ms cubic-bezier(0.2, 0, 0, 1)',
              }}
            >
              <div
                className="h-full w-full"
                style={{
                  boxShadow: isLightStage
                    ? '0 14px 36px rgba(0,0,0,0.14)'
                    : '0 22px 54px rgba(0,0,0,0.52)',
                }}
              >
                <FrameComposition
                  sourceWidth={w}
                  sourceHeight={h}
                  imageHref={href}
                  exifData={item.exifData}
                  recipe={item.recipe}
                  className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
                />
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSingle(item.id);
                }}
                className="absolute right-2.5 top-2.5 inline-flex cursor-pointer items-center gap-1 rounded border bg-black/70 px-2 py-1 font-mono-ui text-[10px] text-white opacity-0 detent-transition group-hover:opacity-100"
                style={{ borderColor: 'rgba(255,255,255,0.2)' }}
              >
                <Maximize2 size={10} />
                <span>{dict.openFrameBtn}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="h-3" />
    </div>
  );
}
