import { Check, ChevronDown, ChevronUp, CopyCheck, Lock, Plus, Unlock, X } from 'lucide-react';
import { useState } from 'react';
import type { Dictionary } from '../../i18n/translations';
import type { WorkspaceItem, WorkspaceNotice } from '../../types/app';
import { OdometerNumber } from '../ui/TactileControls';

interface FilmstripBarProps {
  dict: Dictionary;
  items: WorkspaceItem[];
  selectedImageId: string;
  notice: WorkspaceNotice;
  onSelectImage: (id: string) => void;
  onRemoveImage: (id: string) => void;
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
  onToggleLock,
  onAddPhotos,
  onSyncAll,
}: FilmstripBarProps) {
  const [collapsed, setCollapsed] = useState(false);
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

      {/* Center: Horizontal Filmstrip Thumbnails */}
      <div className="hide-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
        {items.map((item, idx) => {
          const active = item.id === selectedImageId;
          const thumbSrc = item.image.objectUrl ?? item.image.persistedSrc ?? item.image.src;
          return (
            <div
              key={item.id}
              className="group relative h-12 w-16 shrink-0 overflow-hidden rounded border detent-transition"
              style={{
                borderColor: active ? 'var(--text-primary)' : 'var(--border-hairline)',
                opacity: active ? 1 : 0.68,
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

              {/* Lock badge (when locked or hovered) */}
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

      {/* Right: Sync Recipe to Series + Collapse */}
      <div className="flex shrink-0 items-center gap-1.5">
        {items.length > 1 && (
          <button
            type="button"
            onClick={onSyncAll}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-medium detent-transition detent-press"
            style={{
              borderColor: syncedJustNow ? 'var(--text-primary)' : 'var(--border-active)',
              backgroundColor: syncedJustNow ? 'var(--accent-primary)' : 'var(--bg-elevated)',
              color: syncedJustNow ? 'var(--accent-on-primary)' : 'var(--text-primary)',
            }}
          >
            {syncedJustNow ? <Check size={12} /> : <CopyCheck size={12} />}
            <span className="hidden sm:inline">{syncedJustNow ? dict.syncedToast : dict.syncSeriesBtn}</span>
            <span className="hidden font-mono-ui text-[9px] opacity-65 md:inline">⇧⌘A</span>
          </button>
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
