import { ChevronDown, ChevronUp, CopyCheck, Lock, Plus, Unlock, X } from 'lucide-react';
import { useState } from 'react';
import type { Dictionary } from '../../i18n/translations';
import type { WorkspaceItem, WorkspaceNotice } from '../../types/app';
import { OdometerNumber, TactileActionPill } from '../ui/TactileControls';

interface FilmstripBarProps {
  dict: Dictionary;
  items: WorkspaceItem[];
  selectedImageId: string;
  notice: WorkspaceNotice;
  onSelectImage: (id: string) => void;
  onRemoveImage: (id: string) => void;
  onReorderImages: (fromIndex: number, toIndex: number) => void;
  onToggleLock: (id: string) => void;
  onAddPhotos: () => void;
  onSyncAll: () => void;
}

export function FilmstripBar({
  dict,
  items,
  selectedImageId,
  notice,
  onSelectImage,
  onRemoveImage,
  onReorderImages,
  onToggleLock,
  onAddPhotos,
  onSyncAll,
}: FilmstripBarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropIdx, setDropIdx] = useState<number | null>(null);

  const activeIdx = Math.max(0, items.findIndex((item) => item.id === selectedImageId));
  const syncedJustNow = notice === 'synced_all';

  if (collapsed) {
    return (
      <div
        className="flex h-7 shrink-0 items-center justify-between border-t px-3"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center gap-2 font-mono-ui text-[10px] text-[var(--text-secondary)]">
          <span>{dict.filmstripTitle}</span>
          <OdometerNumber value={activeIdx + 1} className="text-[var(--text-primary)]" />
          <span>/ {items.length}</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title={dict.expandStrip}
          className="inline-flex cursor-pointer items-center gap-1 font-mono-ui text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ChevronUp size={12} />
          <span>{dict.expandStrip}</span>
        </button>
      </div>
    );
  }

  return (
    <footer
      className="flex h-[68px] shrink-0 items-center justify-between gap-3 border-t px-3"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Left: Add + Index */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onAddPhotos}
          className="inline-flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border border-dashed border-[var(--border-active)] px-2.5 text-[10px] font-medium text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
        >
          <Plus size={13} />
          <span>{dict.addPhotos}</span>
        </button>

        <div className="hidden flex-col font-mono-ui text-[10px] text-[var(--text-muted)] sm:flex">
          <div className="flex items-baseline gap-0.5">
            <OdometerNumber value={activeIdx + 1} className="text-[12px] font-medium text-[var(--text-primary)]" />
            <span>/{items.length}</span>
          </div>
          <span>← →</span>
        </div>
      </div>

      {/* Center: Drag-Reorderable Horizontal Filmstrip */}
      <div className="hide-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
        {items.map((item, idx) => {
          const active = item.id === selectedImageId;
          const isDropTarget = dropIdx === idx && dragIdx !== null && dragIdx !== idx;
          const thumbSrc = item.image.objectUrl ?? item.image.persistedSrc ?? item.image.src;

          return (
            <div
              key={item.id}
              draggable
              onDragStart={(e) => {
                setDragIdx(idx);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dropIdx !== idx) setDropIdx(idx);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIdx !== null && dragIdx !== idx) {
                  onReorderImages(dragIdx, idx);
                }
                setDragIdx(null);
                setDropIdx(null);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setDropIdx(null);
              }}
              className="group relative h-12 w-16 shrink-0 cursor-grab overflow-hidden rounded border detent-transition active:cursor-grabbing"
              style={{
                borderColor: isDropTarget
                  ? 'var(--accent-shutter)'
                  : active
                    ? 'var(--text-primary)'
                    : 'var(--border-hairline)',
                opacity: dragIdx === idx ? 0.45 : active ? 1 : 0.68,
              }}
            >
              <button
                type="button"
                onClick={() => onSelectImage(item.id)}
                className="block h-full w-full cursor-pointer"
                title={item.image.name}
              >
                <img
                  src={thumbSrc}
                  alt={item.image.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </button>

              {/* Frame index */}
              <span className="pointer-events-none absolute bottom-0.5 left-1 font-mono-ui text-[9px] text-white drop-shadow">
                {String(idx + 1).padStart(2, '0')}
              </span>

              {/* Lock badge */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLock(item.id);
                }}
                title={item.locked ? dict.unlockItem : dict.lockItem}
                className={`absolute left-0.5 top-0.5 cursor-pointer rounded bg-black/70 p-0.5 text-white transition-opacity ${
                  item.locked ? 'opacity-100' : 'opacity-0 group-hover:opacity-90'
                }`}
              >
                {item.locked ? <Lock size={9} /> : <Unlock size={9} />}
              </button>

              {/* Remove frame button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveImage(item.id);
                }}
                title={dict.removeItem}
                aria-label={dict.removeItem}
                className="absolute right-0.5 top-0.5 cursor-pointer rounded bg-black/75 p-0.5 text-white/80 opacity-0 transition-opacity hover:text-[var(--accent-shutter)] group-hover:opacity-100"
              >
                <X size={9} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Right: Tactile Sync Recipe to Series + Collapse */}
      <div className="flex shrink-0 items-center gap-1.5">
        {items.length > 1 && (
          <TactileActionPill
            confirmed={syncedJustNow}
            label={dict.syncSeriesBtn}
            confirmedLabel={dict.syncedToast}
            shortcut="⇧⌘A"
            idleIcon={<CopyCheck size={12} />}
            onClick={onSyncAll}
          />
        )}

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title={dict.collapseStrip}
          aria-label={dict.collapseStrip}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
        >
          <ChevronDown size={12} />
        </button>
      </div>
    </footer>
  );
}
