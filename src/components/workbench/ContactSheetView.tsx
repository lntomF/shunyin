import { motion } from 'motion/react';
import { GripVertical, Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { getWorkbenchTheme } from '../../data/mockData';
import type { Dictionary } from '../../i18n/translations';
import type { StageBackdrop, Theme, WorkspaceItem } from '../../types/app';
import { computeFrameLayout } from '../../utils/framingLayout';
import { HalftoneStageBackdrop } from '../ui/HalftoneStageBackdrop';
import { FrameComposition } from '../watermark/FrameComposition';

interface ContactSheetViewProps {
  dict: Dictionary;
  items: WorkspaceItem[];
  selectedImageId: string;
  theme: Theme;
  stageBackdrop: StageBackdrop;
  onSelectImage: (id: string) => void;
  onOpenSingle: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
}

const BACKDROP_HEX: Record<Exclude<StageBackdrop, 'halftone'>, string> = {
  carbon: '#121212',
  gray18: '#767676',
  gallery: '#EAEAE7',
};

export function ContactSheetView({
  dict,
  items,
  selectedImageId,
  theme,
  stageBackdrop,
  onSelectImage,
  onOpenSingle,
  onReorder,
}: ContactSheetViewProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const themeMeta = getWorkbenchTheme(theme);
  const useHalftoneBackdrop = stageBackdrop === 'halftone';
  const stageBg = useHalftoneBackdrop ? 'var(--bg-stage)' : BACKDROP_HEX[stageBackdrop];
  const isLightStage =
    stageBackdrop === 'gallery' || (useHalftoneBackdrop && !themeMeta.isDark);

  return (
    <div
      className="darkroom-scroll relative flex-1 overflow-y-auto p-5 sm:p-8"
      style={{
        backgroundColor: stageBg,
        transition: 'background-color 140ms cubic-bezier(0.2, 0, 0, 1)',
      }}
    >
      {useHalftoneBackdrop && <HalftoneStageBackdrop theme={theme} subtle />}
      <div className="relative z-10 mx-auto max-w-5xl">
        <div
          className="mb-5 flex items-center justify-between border-b pb-2.5 font-mono-ui text-[10px] tracking-[0.1em]"
          style={{
            borderColor: isLightStage ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)',
            color: isLightStage ? '#555555' : '#9E9E9E',
          }}
        >
          <span>{dict.contactSheetHint}</span>
          <span>{items.length} FRAMES</span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
          {items.map((item, idx) => {
            const active = item.id === selectedImageId;
            const isDropTarget = overIndex === idx && dragIndex !== null && dragIndex !== idx;
            const href = item.image.objectUrl ?? item.image.persistedSrc ?? item.image.src;
            const w = item.image.width ?? 1600;
            const h = item.image.height ?? 1066;
            const layout = computeFrameLayout(w, h, item.recipe);

            return (
              <motion.div
                key={item.id}
                layout
                transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
              >
                <div
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(idx);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(idx));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (overIndex !== idx) setOverIndex(idx);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== idx) {
                      onReorder(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  onClick={() => onSelectImage(item.id)}
                  onDoubleClick={() => onOpenSingle(item.id)}
                  className="group relative flex cursor-grab flex-col gap-2 rounded-lg border p-3 active:cursor-grabbing"
                  style={{
                    borderColor: isDropTarget
                      ? 'var(--text-primary)'
                      : active
                        ? isLightStage
                          ? 'rgba(0,0,0,0.38)'
                          : 'rgba(255,255,255,0.35)'
                        : isLightStage
                          ? 'rgba(0,0,0,0.08)'
                          : 'rgba(255,255,255,0.08)',
                    backgroundColor: isLightStage ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.025)',
                    opacity: dragIndex === idx ? 0.55 : 1,
                  }}
                >
                <div className="flex items-center justify-between">
                  <div
                    className="inline-flex items-center gap-1 font-mono-ui text-[10px]"
                    style={{ color: isLightStage ? '#444444' : '#B5B5B5' }}
                  >
                    <GripVertical size={11} className="opacity-50" />
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                    <span className="max-w-[140px] truncate opacity-70">{item.image.name}</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenSingle(item.id);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 font-mono-ui text-[9px] opacity-0 detent-transition group-hover:opacity-100"
                    style={{
                      borderColor: isLightStage ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.22)',
                      color: isLightStage ? '#161616' : '#EDEDED',
                    }}
                  >
                    <Maximize2 size={9} />
                    <span>{dict.openFrameBtn}</span>
                  </button>
                </div>

                <div className="flex aspect-square items-center justify-center overflow-hidden p-2">
                  <div
                    className="max-h-full max-w-full"
                    style={{
                      aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}`,
                      height: layout.canvasHeight >= layout.canvasWidth ? '100%' : 'auto',
                      width: layout.canvasWidth > layout.canvasHeight ? '100%' : 'auto',
                      boxShadow: isLightStage
                        ? '0 10px 24px rgba(0,0,0,0.14)'
                        : '0 14px 32px rgba(0,0,0,0.45)',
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
                </div>
              </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
