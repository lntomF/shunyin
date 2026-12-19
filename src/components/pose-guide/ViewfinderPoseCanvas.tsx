import { useEffect, useId, useState } from 'react';
import type { Dictionary } from '../../i18n/translations';
import type { Language } from '../../types/app';
import type { PoseAspect, PoseGridMode, PoseGuide } from '../../types/poseGuide';
import { getFigureOffsetX, PoseFigure, PosePropLayer } from './PoseFigure';

function getViewBoxSize(aspect: PoseAspect): { vw: number; vh: number } {
  switch (aspect) {
    case '2:3':
      return { vw: 100, vh: 150 };
    case '4:5':
      return { vw: 100, vh: 125 };
    case '9:16':
      return { vw: 100, vh: 178 };
    case '3:2':
      return { vw: 150, vh: 100 };
  }
}

function getCssAspect(aspect: PoseAspect): string {
  switch (aspect) {
    case '2:3':
      return '2 / 3';
    case '4:5':
      return '4 / 5';
    case '9:16':
      return '9 / 16';
    case '3:2':
      return '3 / 2';
  }
}

interface ViewfinderPoseCanvasProps {
  pose: PoseGuide;
  dict?: Dictionary;
  language: Language;
  grid?: PoseGridMode;
  mode?: 'photo' | 'sketch';
  compact?: boolean;
  showHotspots?: boolean;
  maxHeightClass?: string;
}

export function ViewfinderPoseCanvas({
  pose,
  dict,
  language,
  grid = 'thirds',
  mode = 'sketch',
  compact = false,
  showHotspots = !compact,
  maxHeightClass = 'max-h-[420px]',
}: ViewfinderPoseCanvasProps) {
  const uid = useId().replace(/:/g, '');
  const [activeHotspot, setActiveHotspot] = useState<number | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setActiveHotspot(null);
  }, [pose.id, pose.exampleImage]);

  const { vw, vh } = getViewBoxSize(pose.aspect);
  const usePhoto = mode === 'photo' && Boolean(pose.exampleImage) && !imgFailed;

  const sy = (pose.subjectFrame.y / 100) * vh;
  const sh = (pose.subjectFrame.h / 100) * vh;
  const cx = ((pose.subjectFrame.x + pose.subjectFrame.w / 2) / 100) * vw;
  const scale = sh / 100;
  const tx = cx - 50 * scale;
  const ty = sy;
  const tickLen = Math.min(vw, vh) * 0.06;

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      {usePhoto ? (
        <div
          className={`relative w-full overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] ${compact ? 'h-full' : `${maxHeightClass} max-w-[360px]`}`}
          style={{ aspectRatio: compact ? undefined : getCssAspect(pose.aspect) }}
        >
          <img
            src={pose.exampleImage}
            alt={pose.title[language]}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />

          {/* Composition grid overlay on photo */}
          {!compact && grid === 'thirds' && (
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute bottom-0 top-0 left-1/3 border-l border-dashed border-white/45" />
              <div className="absolute bottom-0 top-0 left-2/3 border-l border-dashed border-white/45" />
              <div className="absolute left-0 right-0 top-1/3 border-t border-dashed border-white/45" />
              <div className="absolute left-0 right-0 top-2/3 border-t border-dashed border-white/45" />
            </div>
          )}
          {!compact && grid === 'diagonal' && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <line x1="0" y1="0" x2="100" y2="100" stroke="rgba(255,255,255,0.45)" strokeWidth="0.4" strokeDasharray="2 2" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="rgba(255,255,255,0.45)" strokeWidth="0.4" strokeDasharray="2 2" />
            </svg>
          )}

          {/* AI sample tag */}
          {!compact && dict && (
            <span className="pointer-events-none absolute right-2 top-2 rounded bg-black/60 px-1.5 py-0.5 font-mono-ui text-[9px] tracking-[0.06em] text-white/90 backdrop-blur-sm">
              {dict.poseAiExample}
            </span>
          )}

          {/* Corner aspect + focal pills */}
          {!compact && (
            <>
              <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 font-mono-ui text-[10px] text-white/90 backdrop-blur-sm">
                {pose.aspect}
              </span>
              <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 font-mono-ui text-[10px] text-white/90 backdrop-blur-sm">
                {pose.camera.focalMm}mm
              </span>
            </>
          )}
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${vw} ${vh}`}
          className={compact ? 'h-full w-full' : `${maxHeightClass} w-full max-w-[360px]`}
          style={{ backgroundColor: 'var(--bg-input)', borderRadius: compact ? '4px' : '8px' }}
          role="img"
          aria-label={pose.title[language]}
        >
          <defs>
            <clipPath id={`vf-clip-${uid}`}>
              <rect x="0" y="0" width={vw} height={vh} rx={compact ? 3 : 5} />
            </clipPath>
          </defs>

          <g clipPath={`url(#vf-clip-${uid})`}>
            {!compact && (
              <line
                x1="0"
                y1={vh * 0.88}
                x2={vw}
                y2={vh * 0.88}
                stroke="var(--border-hairline)"
                strokeWidth="0.6"
              />
            )}

            {grid === 'thirds' && (
              <g stroke="var(--border-active)" strokeWidth={compact ? 0.5 : 0.45} strokeDasharray="2.2 2.2" opacity="0.6">
                <line x1={vw / 3} y1="0" x2={vw / 3} y2={vh} />
                <line x1={(vw * 2) / 3} y1="0" x2={(vw * 2) / 3} y2={vh} />
                <line x1="0" y1={vh / 3} x2={vw} y2={vh / 3} />
                <line x1="0" y1={(vh * 2) / 3} x2={vw} y2={(vh * 2) / 3} />
              </g>
            )}
            {grid === 'diagonal' && (
              <g stroke="var(--border-active)" strokeWidth={compact ? 0.5 : 0.45} strokeDasharray="2.5 2.5" opacity="0.55">
                <line x1="0" y1="0" x2={vw} y2={vh} />
                <line x1={vw} y1="0" x2="0" y2={vh} />
              </g>
            )}

            <g transform={`translate(${tx}, ${ty}) scale(${scale})`}>
              <PosePropLayer prop={pose.prop} />
              {pose.figures.map((fig, idx) => (
                <PoseFigure
                  key={idx}
                  skeleton={fig}
                  muted={pose.people === 'duo' && idx === 1}
                  offsetX={getFigureOffsetX(pose, idx)}
                  highlightCup={pose.id === 'cafe-cup' && idx === 0}
                />
              ))}
            </g>

            {!compact && (
              <g stroke="var(--text-muted)" strokeWidth="0.5" opacity="0.5">
                <line x1={vw / 2 - 3} y1={vh / 2} x2={vw / 2 + 3} y2={vh / 2} />
                <line x1={vw / 2} y1={vh / 2 - 3} x2={vw / 2} y2={vh / 2 + 3} />
              </g>
            )}

            {showHotspots &&
              pose.hotspots.map((spot, idx) => {
                const offsetX = getFigureOffsetX(pose, spot.figureIndex ?? 0);
                const hx = tx + (spot.x + offsetX) * scale;
                const hy = ty + spot.y * scale;
                const clampedX = Math.max(7, Math.min(vw - 7, hx));
                const clampedY = Math.max(7, Math.min(vh - 7, hy));
                const isActive = activeHotspot === idx;

                return (
                  <g
                    key={idx}
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveHotspot(idx)}
                    onMouseLeave={() => setActiveHotspot(null)}
                    onClick={() => setActiveHotspot(isActive ? null : idx)}
                  >
                    {isActive && (
                      <circle cx={clampedX} cy={clampedY} r={6.2} fill="var(--accent-shutter)" opacity="0.22" />
                    )}
                    <circle
                      cx={clampedX}
                      cy={clampedY}
                      r={isActive ? 4.3 : 3.6}
                      fill="var(--accent-shutter)"
                      stroke="var(--bg-elevated)"
                      strokeWidth="0.9"
                    />
                    <text
                      x={clampedX}
                      y={clampedY + 1.45}
                      textAnchor="middle"
                      fontSize="3.8"
                      fontWeight="600"
                      fill="#ffffff"
                      style={{ fontFamily: 'var(--font-mono-ui)' }}
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
          </g>

          <rect
            x="0.5"
            y="0.5"
            width={vw - 1}
            height={vh - 1}
            rx={compact ? 3 : 5}
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="0.8"
          />

          <g stroke="var(--border-active)" strokeWidth={compact ? 1 : 0.9} fill="none">
            <path d={`M ${3} ${3 + tickLen} V 3 H ${3 + tickLen}`} />
            <path d={`M ${vw - 3 - tickLen} 3 H ${vw - 3} V ${3 + tickLen}`} />
            <path d={`M 3 ${vh - 3 - tickLen} V ${vh - 3} H ${3 + tickLen}`} />
            <path d={`M ${vw - 3 - tickLen} ${vh - 3} H ${vw - 3} V ${vh - 3 - tickLen}`} />
          </g>

          {/* Bottom corner labels with translucent backing rect */}
          {!compact && (
            <>
              <g>
                <rect x="4" y={vh - 10.5} width="12.5" height="6.8" rx="1.4" fill="var(--bg-panel)" opacity="0.85" />
                <text
                  x="10.25"
                  y={vh - 5.6}
                  textAnchor="middle"
                  fontSize="3.8"
                  fill="var(--text-primary)"
                  style={{ fontFamily: 'var(--font-mono-ui)' }}
                >
                  {pose.aspect}
                </text>
              </g>
              <g>
                <rect x={vw - 19.5} y={vh - 10.5} width="15.5" height="6.8" rx="1.4" fill="var(--bg-panel)" opacity="0.85" />
                <text
                  x={vw - 11.75}
                  y={vh - 5.6}
                  textAnchor="middle"
                  fontSize="3.8"
                  fill="var(--text-primary)"
                  style={{ fontFamily: 'var(--font-mono-ui)' }}
                >
                  {pose.camera.focalMm}mm
                </text>
              </g>
            </>
          )}
        </svg>
      )}

      {/* Hotspot legend shown in both photo and sketch modes */}
      {!compact && pose.hotspots.length > 0 && (
        <ul className="w-full max-w-[360px] space-y-1.5">
          {pose.hotspots.map((spot, idx) => {
            const isActive = activeHotspot === idx && !usePhoto;
            return (
              <li key={idx}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveHotspot(idx)}
                  onMouseLeave={() => setActiveHotspot(null)}
                  onClick={() => setActiveHotspot(isActive ? null : idx)}
                  className="flex w-full cursor-pointer items-start gap-2 rounded-md border px-2 py-1 text-left text-[11.5px] detent-transition"
                  style={{
                    borderColor: isActive ? 'var(--accent-shutter)' : 'var(--border-hairline)',
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <span
                    className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono-ui text-[9px] font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-shutter)' }}
                  >
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{spot.label[language]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
