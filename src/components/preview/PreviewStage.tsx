import { useEffect, useRef, useState } from 'react';
import { getWorkbenchTheme } from '../../data/mockData';
import type { Dictionary } from '../../i18n/translations';
import type { StageBackdrop, Theme, WorkspaceItem } from '../../types/app';
import { computeFrameLayout } from '../../utils/framingLayout';
import { HalftoneStageBackdrop } from '../ui/HalftoneStageBackdrop';
import { FrameComposition } from '../watermark/FrameComposition';

interface PreviewStageProps {
  dict: Dictionary;
  item: WorkspaceItem;
  theme: Theme;
  stageBackdrop: StageBackdrop;
  isComparingOriginal: boolean;
  isLoupeZoomed: boolean;
  isLightsOut: boolean;
  onToggleLoupe: () => void;
  onExitLightsOut: () => void;
}

const BACKDROP_HEX: Record<Exclude<StageBackdrop, 'halftone'>, string> = {
  carbon: '#121212',
  gray18: '#767676',
  gallery: '#EAEAE7',
};

export function PreviewStage({
  dict,
  item,
  theme,
  stageBackdrop,
  isComparingOriginal,
  isLoupeZoomed,
  isLightsOut,
  onToggleLoupe,
  onExitLightsOut,
}: PreviewStageProps) {
  const imageHref = item.image.objectUrl ?? item.image.src ?? item.image.persistedSrc ?? '';
  const sourceWidth = item.image.width ?? 1600;
  const sourceHeight = item.image.height ?? 1066;
  const layout = computeFrameLayout(sourceWidth, sourceHeight, item.recipe);

  const themeMeta = getWorkbenchTheme(theme);
  const useHalftoneBackdrop = !isLightsOut && stageBackdrop === 'halftone';
  const stageBg = isLightsOut
    ? '#080808'
    : stageBackdrop === 'halftone'
      ? 'var(--bg-stage)'
      : BACKDROP_HEX[stageBackdrop];
  const isLightStage =
    !isLightsOut && (stageBackdrop === 'gallery' || (stageBackdrop === 'halftone' && !themeMeta.isDark));

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 900, height: 640 });
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  useEffect(() => {
    setPanOffset({ x: 0, y: 0 });
  }, [item.id, isLoupeZoomed]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isLightsOut]);

  // Fit composed frame cleanly inside available stage padding while keeping exact aspect ratio
  const pad = isLightsOut ? 32 : 44;
  const availW = Math.max(120, stageSize.width - pad * 2);
  const availH = Math.max(120, stageSize.height - pad * 2);
  const fitScale = Math.min(availW / layout.canvasWidth, availH / layout.canvasHeight);
  const displayWidth = isLoupeZoomed
    ? layout.canvasWidth
    : Math.max(1, Math.round(layout.canvasWidth * fitScale));
  const displayHeight = isLoupeZoomed
    ? layout.canvasHeight
    : Math.max(1, Math.round(layout.canvasHeight * fitScale));

  return (
    <div
      ref={stageRef}
      onDoubleClick={onToggleLoupe}
      onPointerDown={(e) => {
        if (!isLoupeZoomed) return;
        dragRef.current = {
          active: true,
          startX: e.clientX,
          startY: e.clientY,
          origX: panOffset.x,
          origY: panOffset.y,
        };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!isLoupeZoomed || !dragRef.current.active) return;
        setPanOffset({
          x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
          y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
        });
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      className={`relative flex flex-1 items-center justify-center overflow-hidden select-none ${
        isLoupeZoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      }`}
      style={{
        backgroundColor: stageBg,
        transition: 'background-color 140ms cubic-bezier(0.2, 0, 0, 1)',
      }}
    >
      {useHalftoneBackdrop && <HalftoneStageBackdrop theme={theme} />}

      {/* Pure 60fps Live Vector + Bitmap Stage (zero blur, zero glow, zero debounce) */}
      <div
        className="relative z-10 shrink-0"
        style={{
          width: displayWidth,
          height: displayHeight,
          transform: isLoupeZoomed ? `translate3d(${panOffset.x}px, ${panOffset.y}px, 0)` : undefined,
          boxShadow: isComparingOriginal
            ? 'none'
            : isLightStage
              ? '0 14px 36px rgba(0, 0, 0, 0.14)'
              : '0 22px 54px rgba(0, 0, 0, 0.5)',
        }}
      >
        <FrameComposition
          sourceWidth={sourceWidth}
          sourceHeight={sourceHeight}
          imageHref={imageHref}
          exifData={item.exifData}
          recipe={item.recipe}
          hideFrameForCompare={isComparingOriginal}
          className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
        />
      </div>

      {/* Minimal Compare Badge (top-left, zero shift) */}
      {isComparingOriginal && (
        <div
          className="pointer-events-none absolute left-4 top-4 rounded border px-2 py-0.5 font-mono-ui text-[10px] tracking-[0.14em]"
          style={{
            backgroundColor: 'rgba(18, 18, 18, 0.85)',
            borderColor: 'rgba(255, 255, 255, 0.2)',
            color: '#EDEDED',
          }}
        >
          {dict.compareActive}
        </div>
      )}

      {/* Minimal Loupe Readout */}
      {isLoupeZoomed && (
        <div
          className="pointer-events-none absolute left-4 top-4 rounded border px-2 py-0.5 font-mono-ui text-[10px] tracking-[0.1em]"
          style={{
            backgroundColor: 'rgba(18, 18, 18, 0.85)',
            borderColor: 'rgba(255, 255, 255, 0.2)',
            color: '#EDEDED',
          }}
        >
          100% · {sourceWidth}×{sourceHeight}
        </div>
      )}

      {/* Quiet Lights-Out Exit Hint */}
      {isLightsOut && (
        <button
          type="button"
          onClick={onExitLightsOut}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 cursor-pointer rounded-full border border-white/15 bg-black/75 px-3.5 py-1 font-mono-ui text-[10px] tracking-[0.1em] text-white/70 detent-transition hover:text-white"
        >
          {dict.lightsOutHint}
        </button>
      )}
    </div>
  );
}
