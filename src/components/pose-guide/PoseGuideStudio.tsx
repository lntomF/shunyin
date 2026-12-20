import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FOCAL_OPTIONS, POSE_GUIDES, POSE_SCENES, POSE_SHOTS } from '../../data/poseGuides';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Dictionary } from '../../i18n/translations';
import type { Language } from '../../types/app';
import type {
  CameraHeight,
  FocalLengthMm,
  LightKind,
  PoseGridMode,
  PoseGuide,
  PosePeople,
  PoseScene,
  PoseShot,
} from '../../types/poseGuide';
import { SegmentedDetent } from '../ui/TactileControls';
import { CameraElevationDiagram } from './CameraElevationDiagram';
import { CameraPositionSteps } from './CameraPositionSteps';
import { CameraTopDownDiagram, getEffectiveCameraDistance } from './CameraTopDownDiagram';
import { PoseCard } from './PoseCard';
import { ViewfinderPoseCanvas } from './ViewfinderPoseCanvas';

const FAVORITES_KEY = 'shunyin.poseFavorites';

function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function saveFavorites(ids: string[]) {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

function getHeightLabel(dict: Dictionary, h: CameraHeight): string {
  switch (h) {
    case 'ground':
      return dict.heightGround;
    case 'knee':
      return dict.heightKnee;
    case 'waist':
      return dict.heightWaist;
    case 'chest':
      return dict.heightChest;
    case 'eye':
      return dict.heightEye;
    case 'overhead':
      return dict.heightOverhead;
  }
}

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

function getLightLabel(dict: Dictionary, k: LightKind): string {
  switch (k) {
    case 'front':
      return dict.lightFront;
    case 'side':
      return dict.lightSide;
    case 'back':
      return dict.lightBack;
    case 'window-45':
      return dict.lightWindow45;
    case 'top-shade':
      return dict.lightTopShade;
  }
}

interface PoseGuideStudioProps {
  dict: Dictionary;
  language: Language;
}

export function PoseGuideStudio({ dict, language }: PoseGuideStudioProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const [sceneFilter, setSceneFilter] = useState<PoseScene | 'all'>('all');
  const [shotFilter, setShotFilter] = useState<PoseShot | 'all'>('all');
  const [peopleFilter, setPeopleFilter] = useState<PosePeople | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [selectedPoseId, setSelectedPoseId] = useState<string>(POSE_GUIDES[0].id);
  const [grid, setGrid] = useState<PoseGridMode>('thirds');
  const [visualMode, setVisualMode] = useState<'photo' | 'sketch'>('photo');
  const [focalOverride, setFocalOverride] = useState<FocalLengthMm | null>(null);

  const mobileCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  const filteredPoses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return POSE_GUIDES.filter((p) => {
      if (sceneFilter !== 'all' && p.scene !== sceneFilter) return false;
      if (shotFilter !== 'all' && p.shot !== shotFilter) return false;
      if (peopleFilter !== 'all' && p.people !== peopleFilter) return false;
      if (favoritesOnly && !favorites.includes(p.id)) return false;
      if (q) {
        const hay = [
          p.title.zh,
          p.title.en,
          p.summary.zh,
          p.summary.en,
          p.direction.zh,
          p.direction.en,
          p.scene,
          ...p.tags.flatMap((t) => [t.zh, t.en]),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sceneFilter, shotFilter, peopleFilter, favoritesOnly, favorites, searchQuery]);

  const activePose = useMemo(() => {
    const inFiltered = filteredPoses.find((p) => p.id === selectedPoseId);
    if (inFiltered) return inFiltered;
    return filteredPoses[0] ?? POSE_GUIDES.find((p) => p.id === selectedPoseId) ?? POSE_GUIDES[0];
  }, [filteredPoses, selectedPoseId]);

  const activeFilterCount =
    (sceneFilter !== 'all' ? 1 : 0) +
    (shotFilter !== 'all' ? 1 : 0) +
    (peopleFilter !== 'all' ? 1 : 0) +
    (favoritesOnly ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const countText = dict.poseCountLabel
    .replace('{shown}', String(filteredPoses.length))
    .replace('{total}', String(POSE_GUIDES.length));

  useEffect(() => {
    setFocalOverride(null);
    setVisualMode(activePose.exampleImage ? 'photo' : 'sketch');
  }, [activePose.id, activePose.exampleImage]);

  useEffect(() => {
    if (isDesktop) return;
    const node = mobileCardRefs.current[activePose.id];
    if (node) {
      node.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }, [activePose.id, isDesktop]);

  const stepPose = useCallback(
    (delta: -1 | 1) => {
      if (!filteredPoses.length) return;
      const idx = Math.max(
        0,
        filteredPoses.findIndex((p) => p.id === activePose.id),
      );
      const nextIdx = (idx + delta + filteredPoses.length) % filteredPoses.length;
      setSelectedPoseId(filteredPoses[nextIdx].id);
    },
    [filteredPoses, activePose.id],
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) {
          return;
        }
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPose(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepPose(1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [stepPose]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const isActiveFav = favorites.includes(activePose.id);
  const activeFocal = focalOverride ?? activePose.camera.focalMm;
  const effectiveDistM = getEffectiveCameraDistance(activePose, focalOverride);
  const hasPhoto = Boolean(activePose.exampleImage);
  const resolvedVisualMode = hasPhoto ? visualMode : 'sketch';

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      stepPose(dx < 0 ? 1 : -1);
    }
  };

  const renderFilters = (mobile = false) => (
    <div className={`space-y-2.5 ${mobile ? 'p-3' : 'border-b border-[var(--border-hairline)] p-3'}`}>
      {/* Search box + live count */}
      <div className="space-y-1.5">
        <div
          className={`flex items-center gap-1.5 rounded-md border px-2 ${mobile ? 'h-9' : 'h-8'}`}
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-input)',
          }}
        >
          <Search size={13} className="shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={dict.poseSearchPlaceholder}
            aria-label={dict.poseSearchPlaceholder}
            className="w-full min-w-0 bg-transparent text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={dict.poseClearSearch}
              className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={12} />
            </button>
          )}
        </div>
        <div className="flex items-center justify-between px-0.5 font-mono-ui text-[10px] text-[var(--text-muted)]">
          <span>{countText}</span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setSceneFilter('all');
                setShotFilter('all');
                setPeopleFilter('all');
                setFavoritesOnly(false);
                setSearchQuery('');
              }}
              className="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {dict.sceneAll}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSceneFilter('all')}
          className={`shrink-0 cursor-pointer rounded-md border px-2 text-[11px] font-medium detent-transition detent-press ${mobile ? 'h-8' : 'py-1'}`}
          style={{
            borderColor: sceneFilter === 'all' ? 'var(--border-active)' : 'var(--border-hairline)',
            backgroundColor: sceneFilter === 'all' ? 'var(--accent-primary)' : 'transparent',
            color: sceneFilter === 'all' ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
          }}
        >
          {dict.sceneAll}
        </button>
        {POSE_SCENES.map((sc) => {
          const active = sceneFilter === sc.value;
          return (
            <button
              key={sc.value}
              type="button"
              onClick={() => setSceneFilter(sc.value)}
              className={`shrink-0 cursor-pointer rounded-md border px-2 text-[11px] font-medium detent-transition detent-press ${mobile ? 'h-8' : 'py-1'}`}
              style={{
                borderColor: active ? 'var(--border-active)' : 'var(--border-hairline)',
                backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                color: active ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
              }}
            >
              {dict[sc.labelKey]}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShotFilter('all')}
          className={`shrink-0 cursor-pointer rounded-[5px] border px-2 font-mono-ui text-[10.5px] detent-transition ${mobile ? 'h-8' : 'py-0.5 text-[10px]'}`}
          style={{
            borderColor: shotFilter === 'all' ? 'var(--border-active)' : 'var(--border-hairline)',
            backgroundColor: shotFilter === 'all' ? 'var(--accent-soft)' : 'transparent',
            color: shotFilter === 'all' ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          {dict.sceneAll}
        </button>
        {POSE_SHOTS.map((sh) => {
          const active = shotFilter === sh.value;
          return (
            <button
              key={sh.value}
              type="button"
              onClick={() => setShotFilter(sh.value)}
              className={`shrink-0 cursor-pointer rounded-[5px] border px-2 font-mono-ui text-[10.5px] detent-transition ${mobile ? 'h-8' : 'py-0.5 text-[10px]'}`}
              style={{
                borderColor: active ? 'var(--border-active)' : 'var(--border-hairline)',
                backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              {dict[sh.labelKey]}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2">
        <SegmentedDetent<PosePeople | 'all'>
          layoutId="pose-people-pill"
          size="xs"
          value={peopleFilter}
          onChange={setPeopleFilter}
          options={[
            { value: 'all', label: dict.sceneAll },
            { value: 'solo', label: dict.peopleSolo },
            { value: 'duo', label: dict.peopleDuo },
          ]}
        />
        <button
          type="button"
          aria-pressed={favoritesOnly}
          onClick={() => setFavoritesOnly((v) => !v)}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium detent-transition detent-press ${mobile ? 'h-8' : 'h-7'}`}
          style={{
            borderColor: favoritesOnly ? 'var(--accent-shutter)' : 'var(--border-hairline)',
            backgroundColor: favoritesOnly ? 'var(--accent-soft)' : 'transparent',
            color: favoritesOnly ? 'var(--accent-shutter)' : 'var(--text-secondary)',
          }}
        >
          <Star size={11} fill={favoritesOnly ? 'currentColor' : 'none'} />
          <span>{dict.poseFavoritesOnly}</span>
        </button>
      </div>
    </div>
  );

  const renderVisualCard = (mobile = false) => (
    <section
      className="flex flex-col rounded-lg border p-3.5"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-panel)',
      }}
      onTouchStart={mobile ? handleTouchStart : undefined}
      onTouchEnd={mobile ? handleTouchEnd : undefined}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {hasPhoto ? (
          <SegmentedDetent<'photo' | 'sketch'>
            layoutId="pose-visual-pill"
            size="xs"
            value={resolvedVisualMode}
            onChange={setVisualMode}
            options={[
              { value: 'photo', label: dict.poseVisualPhoto },
              { value: 'sketch', label: dict.poseVisualSketch },
            ]}
          />
        ) : (
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            {dict.poseViewfinder}
          </span>
        )}
        <SegmentedDetent<PoseGridMode>
          layoutId="pose-grid-pill"
          size="xs"
          value={grid}
          onChange={setGrid}
          options={[
            { value: 'thirds', label: dict.poseGridThirds },
            { value: 'diagonal', label: dict.poseGridDiagonal },
            { value: 'none', label: dict.poseGridNone },
          ]}
        />
      </div>

      <ViewfinderPoseCanvas
        pose={activePose}
        dict={dict}
        language={language}
        grid={grid}
        mode={resolvedVisualMode}
        maxHeightClass={mobile ? 'max-h-[62vh]' : 'max-h-[440px]'}
      />
    </section>
  );

  const renderFocalSelector = (mobile = false) => (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-panel)',
      }}
    >
      <span className="font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
        {dict.poseFocalCompare}
      </span>
      <div className={`flex items-center gap-1.5 ${mobile ? 'w-full overflow-x-auto hide-scrollbar pb-0.5' : 'flex-wrap'}`}>
        {FOCAL_OPTIONS.map((f) => {
          const isRec = f === activePose.camera.focalMm;
          const isSelected = f === activeFocal;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFocalOverride(isRec ? null : f)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[5px] border px-2 font-mono-ui text-[11px] font-medium detent-transition detent-press ${mobile ? 'h-8' : 'py-0.5 text-[10px]'}`}
              style={{
                borderColor: isSelected ? 'var(--border-active)' : 'var(--border-hairline)',
                backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--bg-input)',
                color: isSelected ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
              }}
            >
              <span>{f}mm</span>
              {isRec && <span className="opacity-70">· {dict.poseFocalRecommended}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderCoachingCue = () => (
    <section
      className="rounded-lg border p-3"
      style={{
        borderColor: 'var(--border-active)',
        backgroundColor: 'var(--bg-elevated)',
      }}
    >
      <div className="mb-1.5 flex items-center gap-1.5 font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
        <MessageSquareQuote size={12} className="text-[var(--accent-shutter)]" />
        <span>{dict.poseDirection}</span>
      </div>
      <p className="text-[12.5px] leading-relaxed text-[var(--text-primary)]">
        {activePose.direction[language]}
      </p>
    </section>
  );

  const renderKeyPointsAvoid = (pose: PoseGuide) => (
    <>
      <section className="space-y-2">
        <h2 className="font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
          {dict.poseKeyPoints}
        </h2>
        <ul className="space-y-1.5">
          {pose.keyPoints.map((pt, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-[12px] leading-snug text-[var(--text-primary)]"
            >
              <Check size={13} className="mt-0.5 shrink-0 text-[var(--text-secondary)]" />
              <span>{pt[language]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[var(--accent-shutter)]">
          {dict.poseAvoid}
        </h2>
        <ul className="space-y-1.5">
          {pose.avoid.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-[12px] leading-snug text-[var(--text-secondary)]"
            >
              <AlertTriangle size={12} className="mt-0.5 shrink-0 text-[var(--accent-shutter)]" />
              <span>{item[language]}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );

  const renderWhyCard = () => (
    <section
      className="rounded-md border p-2.5"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-input)',
      }}
    >
      <div className="mb-1 font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
        {dict.poseWhy}
      </div>
      <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
        {activePose.whyItWorks[language]}
      </p>
    </section>
  );

  const renderSpecPlate = () => (
    <section
      className="rounded-lg border p-3 md:mt-auto"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-elevated)',
      }}
    >
      <div className="mb-2 border-b border-[var(--border-hairline)] pb-1.5 font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
        {dict.poseSpecs}
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 font-mono-ui text-[11px]">
        <div>
          <dt className="text-[10px] uppercase text-[var(--text-muted)]">FOCAL</dt>
          <dd className="text-[var(--text-primary)]">{activeFocal} mm</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase text-[var(--text-muted)]">{dict.poseDistance}</dt>
          <dd className="text-[var(--text-primary)]">{effectiveDistM.toFixed(1)} m</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase text-[var(--text-muted)]">{dict.poseCameraHeight}</dt>
          <dd className="text-[var(--text-primary)]">
            {getHeightLabel(dict, activePose.camera.height)} ({activePose.camera.heightM.toFixed(1)}m)
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase text-[var(--text-muted)]">{dict.poseLight}</dt>
          <dd className="text-[var(--text-primary)]">{getLightLabel(dict, activePose.light.kind)}</dd>
        </div>
        <div className="col-span-2 border-t border-[var(--border-hairline)] pt-2 text-[var(--text-secondary)]">
          {activePose.camera.aperture} · {activePose.camera.shutter} · {activePose.camera.iso}
        </div>
      </dl>
    </section>
  );

  // Mobile single-column layout (< 768px)
  if (!isDesktop) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-y-auto darkroom-scroll"
        style={{
          backgroundColor: 'var(--bg-stage)',
          paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
        }}
      >
        {/* Sticky mobile pose navigation header */}
        <div
          className="sticky top-0 z-20 flex items-center gap-1.5 border-b px-2 py-2"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            aria-label={dict.posePrev}
            onClick={() => stepPose(-1)}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-primary)] detent-press"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="min-w-0 flex-1 px-1 text-center">
            <div className="truncate text-[13px] font-medium text-[var(--text-primary)]">
              {activePose.title[language]}
            </div>
            <div className="truncate font-mono-ui text-[11px] text-[var(--text-secondary)]">
              {getShotLabel(dict, activePose.shot)} · {activePose.camera.focalMm}mm · {activePose.aspect}
            </div>
          </div>

          <button
            type="button"
            aria-label={dict.poseNext}
            onClick={() => stepPose(1)}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-primary)] detent-press"
          >
            <ChevronRight size={16} />
          </button>

          <button
            type="button"
            aria-label={isActiveFav ? dict.poseUnfavorite : dict.poseFavorite}
            aria-pressed={isActiveFav}
            onClick={() => toggleFavorite(activePose.id)}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border detent-press"
            style={{
              borderColor: isActiveFav ? 'var(--accent-shutter)' : 'var(--border-hairline)',
              backgroundColor: isActiveFav ? 'var(--accent-soft)' : 'transparent',
              color: isActiveFav ? 'var(--accent-shutter)' : 'var(--text-secondary)',
            }}
          >
            <Star size={14} fill={isActiveFav ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}
            className="relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-md border px-2 text-[11px] font-medium detent-press"
            style={{
              borderColor: filtersOpen || activeFilterCount > 0 ? 'var(--border-active)' : 'var(--border-hairline)',
              backgroundColor: filtersOpen ? 'var(--accent-soft)' : 'transparent',
              color: 'var(--text-primary)',
            }}
          >
            <SlidersHorizontal size={13} />
            <span>{dict.poseFilterBtn}</span>
            {activeFilterCount > 0 && (
              <span
                className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono-ui text-[10px] font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-shutter)' }}
              >
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible mobile filter panel */}
        {filtersOpen && (
          <div
            className="border-b"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {renderFilters(true)}
          </div>
        )}

        {/* Horizontal pose card strip */}
        <div
          className="border-b py-2.5"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {filteredPoses.length === 0 ? (
            <div className="mx-3 flex h-20 items-center justify-center rounded-md border border-dashed border-[var(--border-hairline)] text-[12px] text-[var(--text-muted)]">
              {dict.poseEmptyFilter}
            </div>
          ) : (
            <div className="flex gap-2 overflow-x-auto px-3 snap-x snap-mandatory hide-scrollbar">
              {filteredPoses.map((pose) => (
                <div
                  key={pose.id}
                  ref={(el) => {
                    mobileCardRefs.current[pose.id] = el;
                  }}
                  className="w-[104px] shrink-0 snap-center"
                >
                  <PoseCard
                    pose={pose}
                    dict={dict}
                    language={language}
                    selected={pose.id === activePose.id}
                    favorite={favorites.includes(pose.id)}
                    onSelect={() => setSelectedPoseId(pose.id)}
                    onToggleFavorite={() => toggleFavorite(pose.id)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stacked mobile detail sections */}
        <div className="flex flex-col gap-3 p-3">
          {renderVisualCard(true)}
          <CameraPositionSteps pose={activePose} dict={dict} focalOverride={focalOverride} />
          {renderCoachingCue()}
          {renderFocalSelector(true)}
          <CameraElevationDiagram pose={activePose} dict={dict} focalOverride={focalOverride} />
          <CameraTopDownDiagram pose={activePose} dict={dict} focalOverride={focalOverride} />
          <section
            className="flex flex-col gap-4 rounded-lg border p-3.5"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-panel)',
            }}
          >
            {renderKeyPointsAvoid(activePose)}
            {renderWhyCard()}
          </section>
          {renderSpecPlate()}
        </div>
      </div>
    );
  }

  // Desktop 3-column layout (>= 768px)
  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Left column: Filters + 2-column pose card grid */}
      <aside
        className="flex w-[300px] shrink-0 flex-col border-r"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {renderFilters(false)}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 darkroom-scroll">
          {filteredPoses.length === 0 ? (
            <div className="flex h-28 flex-col items-center justify-center rounded-md border border-dashed border-[var(--border-hairline)] text-[12px] text-[var(--text-muted)]">
              {dict.poseEmptyFilter}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {filteredPoses.map((pose) => (
                <PoseCard
                  key={pose.id}
                  pose={pose}
                  dict={dict}
                  language={language}
                  selected={pose.id === activePose.id}
                  favorite={favorites.includes(pose.id)}
                  onSelect={() => setSelectedPoseId(pose.id)}
                  onToggleFavorite={() => toggleFavorite(pose.id)}
                />
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Center column: Visual + concrete camera position steps + diagrams */}
      <main
        className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-5 lg:p-6 darkroom-scroll"
        style={{ backgroundColor: 'var(--bg-stage)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-xl">
                {activePose.title[language]}
              </h1>
              <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-panel)] px-1.5 py-0.5 font-mono-ui text-[10px] text-[var(--text-secondary)]">
                {activePose.aspect} · {activePose.camera.focalMm}mm
              </span>
            </div>
            <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
              {activePose.summary[language]}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activePose.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                >
                  {tag[language]}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleFavorite(activePose.id)}
            aria-pressed={isActiveFav}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium detent-transition detent-press"
            style={{
              borderColor: isActiveFav ? 'var(--accent-shutter)' : 'var(--border-hairline)',
              backgroundColor: isActiveFav ? 'var(--accent-soft)' : 'var(--bg-panel)',
              color: isActiveFav ? 'var(--accent-shutter)' : 'var(--text-secondary)',
            }}
          >
            <Star size={12} fill={isActiveFav ? 'currentColor' : 'none'} />
            <span>{isActiveFav ? dict.poseFavorited : dict.poseFavorite}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(280px,380px)_1fr]">
          {renderVisualCard(false)}

          <div className="flex flex-col gap-4">
            <CameraPositionSteps pose={activePose} dict={dict} focalOverride={focalOverride} />
            {renderFocalSelector(false)}
            <CameraElevationDiagram pose={activePose} dict={dict} focalOverride={focalOverride} />
            <CameraTopDownDiagram pose={activePose} dict={dict} focalOverride={focalOverride} />
          </div>
        </div>
      </main>

      {/* Right column: Coaching cues & optical spec plate */}
      <aside
        className="flex w-[296px] shrink-0 flex-col gap-4 overflow-y-auto border-l p-4 darkroom-scroll"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {renderCoachingCue()}
        {renderKeyPointsAvoid(activePose)}
        {renderWhyCard()}
        {renderSpecPlate()}
      </aside>
    </div>
  );
}
