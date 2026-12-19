import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Dictionary } from '../../i18n/translations';
import type { Language } from '../../types/app';
import type { PoseGuide, PoseShot } from '../../types/poseGuide';
import { ViewfinderPoseCanvas } from './ViewfinderPoseCanvas';

function getShotLabel(dict: Dictionary, shot: PoseShot): string {
  switch (shot) {
    case 'closeup':
      return dict.shotCloseup;
    case 'half':
      return dict.shotHalf;
    case 'three-quarter':
      return dict.shotThreeQuarter;
    case 'full':
      return dict.shotFull;
  }
}

interface PoseCardProps {
  pose: PoseGuide;
  dict: Dictionary;
  language: Language;
  selected: boolean;
  favorite: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
}

export function PoseCard({
  pose,
  dict,
  language,
  selected,
  favorite,
  onSelect,
  onToggleFavorite,
}: PoseCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [pose.exampleImage]);

  const showPhoto = Boolean(pose.exampleImage) && !imgFailed;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className="group relative flex w-full cursor-pointer flex-col overflow-hidden rounded-lg border p-1.5 text-left detent-transition detent-press md:p-2"
      style={{
        borderColor: selected ? 'var(--border-active)' : 'var(--border-hairline)',
        backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-elevated)',
      }}
    >
      {/* Favorite toggle */}
      <button
        type="button"
        aria-label={favorite ? dict.poseUnfavorite : dict.poseFavorite}
        aria-pressed={favorite}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        className="absolute right-1.5 top-1.5 z-10 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border detent-transition md:right-2 md:top-2"
        style={{
          borderColor: favorite ? 'var(--accent-shutter)' : 'var(--border-hairline)',
          backgroundColor: 'var(--bg-panel)',
          color: favorite ? 'var(--accent-shutter)' : 'var(--text-muted)',
        }}
      >
        <Star size={11} fill={favorite ? 'currentColor' : 'none'} />
      </button>

      {/* Thumbnail: sample photo when available, otherwise SVG sketch */}
      <div className="mb-1.5 flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-[5px] bg-[var(--bg-input)] md:mb-2">
        {showPhoto ? (
          <img
            src={pose.exampleImage}
            alt={pose.title[language]}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full p-1.5">
            <ViewfinderPoseCanvas pose={pose} language={language} grid="none" mode="sketch" compact showHotspots={false} />
          </div>
        )}
      </div>

      {/* Label row */}
      <div className="truncate text-[11px] font-medium text-[var(--text-primary)] md:text-[12px]">
        {pose.title[language]}
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-1 font-mono-ui text-[10px] text-[var(--text-secondary)]">
        <span className="truncate">{getShotLabel(dict, pose.shot)}</span>
        <span className="shrink-0">{pose.camera.focalMm}mm</span>
      </div>
    </div>
  );
}
