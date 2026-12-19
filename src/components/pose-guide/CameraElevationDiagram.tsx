import { motion } from 'motion/react';
import type { Dictionary } from '../../i18n/translations';
import type { FocalLengthMm, PoseGuide } from '../../types/poseGuide';
import { getEffectiveCameraDistance } from './CameraTopDownDiagram';
import { photographerPosture, stepsFromMeters, type PhotographerPosture } from './poseGeometry';

interface CameraElevationDiagramProps {
  pose: PoseGuide;
  dict: Dictionary;
  focalOverride?: FocalLengthMm | null;
}

const GROUND_Y = 100;
const PX_PER_M = 30; // unified scale: 1m = 30 units both X and Y
const SUBJ_X = 194;
const MAX_DRAWN_DIST_M = 4.5;
const DAMPED_EASE = [0.2, 0, 0, 1] as const;

function PhotographerFigure({
  posture,
  camX,
  camY,
  tilt,
}: {
  posture: PhotographerPosture;
  camX: number;
  camY: number;
  tilt: number;
}) {
  const color = 'var(--accent-primary)';
  const groundY = GROUND_Y;

  if (posture === 'prone') {
    const bodyX = camX - 16;
    return (
      <g stroke={color} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Horizontal prone body on ground */}
        <line x1={bodyX - 24} y1={groundY - 4} x2={bodyX + 2} y2={groundY - 6} strokeWidth="5.5" />
        <line x1={bodyX + 2} y1={groundY - 6} x2={camX - 4} y2={camY + 2} strokeWidth="3.2" />
        <circle cx={bodyX + 8} cy={groundY - 11} r="4.6" fill={color} stroke="none" />
        {/* Camera resting low */}
        <g transform={`translate(${camX}, ${camY}) rotate(${-tilt})`}>
          <rect x="-4" y="-3.2" width="8" height="6.4" rx="1" fill="var(--accent-shutter)" stroke="none" />
          <rect x="4" y="-1.8" width="2.2" height="3.6" rx="0.4" fill="var(--accent-shutter)" stroke="none" />
        </g>
      </g>
    );
  }

  if (posture === 'overhead') {
    // Standing slightly left of lying subject, arms raised holding camera pointing straight down
    const px = 114;
    return (
      <g stroke={color} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <line x1={px - 2} y1={groundY - 22} x2={px - 4} y2={groundY - 1} strokeWidth="3.8" />
        <line x1={px + 3} y1={groundY - 22} x2={px + 5} y2={groundY - 1} strokeWidth="3.8" />
        <line x1={px} y1={groundY - 42} x2={px} y2={groundY - 22} strokeWidth="6" />
        <circle cx={px} cy={groundY - 48} r="4.8" fill={color} stroke="none" />
        {/* Raised arms reaching up to camX, camY */}
        <line x1={px + 2} y1={groundY - 39} x2={camX - 3} y2={camY} strokeWidth="3" />
        <g transform={`translate(${camX}, ${camY}) rotate(${-tilt})`}>
          <rect x="-4.5" y="-3.4" width="9" height="6.8" rx="1" fill="var(--accent-shutter)" stroke="none" />
          <rect x="4.5" y="-1.8" width="2.4" height="3.6" rx="0.4" fill="var(--accent-shutter)" stroke="none" />
        </g>
      </g>
    );
  }

  if (posture === 'squat') {
    const px = camX - 10;
    return (
      <g stroke={color} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Crouched legs */}
        <polyline points={`${px - 4},${groundY - 14} ${px + 5},${groundY - 12} ${px + 2},${groundY - 1}`} strokeWidth="3.8" />
        <polyline points={`${px - 4},${groundY - 14} ${px - 1},${groundY - 9} ${px - 6},${groundY - 1}`} strokeWidth="3.6" opacity="0.8" />
        {/* Forward torso */}
        <line x1={px - 4} y1={groundY - 14} x2={px + 2} y2={groundY - 28} strokeWidth="5.8" />
        <circle cx={px + 4} cy={groundY - 34} r="4.6" fill={color} stroke="none" />
        {/* Arms holding camera */}
        <line x1={px + 2} y1={groundY - 26} x2={camX - 3} y2={camY} strokeWidth="3" />
        <g transform={`translate(${camX}, ${camY}) rotate(${-tilt})`}>
          <rect x="-4.2" y="-3.2" width="8.4" height="6.4" rx="1" fill="var(--accent-shutter)" stroke="none" />
          <rect x="4.2" y="-1.7" width="2.2" height="3.4" rx="0.4" fill="var(--accent-shutter)" stroke="none" />
        </g>
      </g>
    );
  }

  if (posture === 'bend') {
    const px = camX - 12;
    return (
      <g stroke={color} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Slightly bent standing legs */}
        <polyline points={`${px - 4},${groundY - 24} ${px + 1},${groundY - 12} ${px - 2},${groundY - 1}`} strokeWidth="4" />
        <polyline points={`${px - 4},${groundY - 24} ${px - 3},${groundY - 12} ${px - 7},${groundY - 1}`} strokeWidth="3.6" opacity="0.8" />
        {/* Hinged torso bending down toward waist-level camera */}
        <line x1={px - 4} y1={groundY - 24} x2={px + 6} y2={groundY - 36} strokeWidth="5.8" />
        <circle cx={px + 10} cy={groundY - 41} r="4.7" fill={color} stroke="none" />
        {/* Arms holding camera */}
        <line x1={px + 5} y1={groundY - 34} x2={camX - 3} y2={camY} strokeWidth="3" />
        <g transform={`translate(${camX}, ${camY}) rotate(${-tilt})`}>
          <rect x="-4.2" y="-3.2" width="8.4" height="6.4" rx="1" fill="var(--accent-shutter)" stroke="none" />
          <rect x="4.2" y="-1.7" width="2.2" height="3.4" rx="0.4" fill="var(--accent-shutter)" stroke="none" />
        </g>
      </g>
    );
  }

  // stand (chest) or stand-raise (eye)
  const px = camX - 11;
  return (
    <g stroke={color} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <line x1={px} y1={groundY - 25} x2={px - 2.5} y2={groundY - 1} strokeWidth="4" />
      <line x1={px + 1} y1={groundY - 25} x2={px + 4.5} y2={groundY - 1} strokeWidth="4" />
      <line x1={px} y1={groundY - 44} x2={px} y2={groundY - 25} strokeWidth="6" />
      <circle cx={px + 1} cy={groundY - 50} r="4.8" fill={color} stroke="none" />
      <line x1={px + 2} y1={groundY - 41} x2={camX - 3} y2={camY} strokeWidth="3" />
      <g transform={`translate(${camX}, ${camY}) rotate(${-tilt})`}>
        <rect x="-4.2" y="-3.2" width="8.4" height="6.4" rx="1" fill="var(--accent-shutter)" stroke="none" />
        <rect x="4.2" y="-1.7" width="2.2" height="3.4" rx="0.4" fill="var(--accent-shutter)" stroke="none" />
      </g>
    </g>
  );
}

function SubjectSideFigure({ pose }: { pose: PoseGuide }) {
  const groundY = GROUND_Y;
  const stroke = 'var(--text-primary)';
  const fill = 'var(--bg-elevated)';

  if (pose.subjectPosture === 'lie') {
    // Lying flat on the ground facing upward
    return (
      <g stroke={stroke} fill={fill} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="136" cy={groundY - 5.5} r="4.5" />
        <line x1="142" y1={groundY - 5} x2="164" y2={groundY - 5} strokeWidth="5.5" />
        <line x1="164" y1={groundY - 4.5} x2="188" y2={groundY - 3.5} strokeWidth="3.8" />
        <line x1="144" y1={groundY - 5} x2="152" y2={groundY - 12} strokeWidth="2.4" />
      </g>
    );
  }

  if (pose.subjectPosture === 'sit') {
    return (
      <g stroke={stroke} fill={fill} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {/* Chair / bench silhouette */}
        <path
          d={`M ${SUBJ_X + 10} ${groundY} V ${groundY - 0.46 * PX_PER_M} H ${SUBJ_X - 4}`}
          stroke="var(--text-muted)"
          strokeWidth="1.1"
          fill="none"
        />
        <line x1={SUBJ_X - 2} y1={groundY - 0.46 * PX_PER_M} x2={SUBJ_X - 2} y2={groundY} stroke="var(--text-muted)" strokeWidth="1.1" />
        {pose.prop === 'chair' && (
          <line x1={SUBJ_X + 10} y1={groundY - 0.46 * PX_PER_M} x2={SUBJ_X + 12} y2={groundY - 0.88 * PX_PER_M} stroke="var(--text-muted)" strokeWidth="1.2" />
        )}
        <circle cx={SUBJ_X + 2} cy={groundY - 1.15 * PX_PER_M} r="4.8" />
        <line x1={SUBJ_X + 2} y1={groundY - 1.0 * PX_PER_M} x2={SUBJ_X + 2} y2={groundY - 0.52 * PX_PER_M} strokeWidth="5.8" />
        <polyline points={`${SUBJ_X + 1},${groundY - 0.52 * PX_PER_M} ${SUBJ_X - 11},${groundY - 0.48 * PX_PER_M} ${SUBJ_X - 12},${groundY - 1.5}`} fill="none" strokeWidth="3.5" />
      </g>
    );
  }

  if (pose.subjectPosture === 'squat') {
    return (
      <g stroke={stroke} fill={fill} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx={SUBJ_X - 3} cy={groundY - 0.94 * PX_PER_M} r="4.8" />
        <line x1={SUBJ_X + 2} y1={groundY - 0.5 * PX_PER_M} x2={SUBJ_X - 2} y2={groundY - 0.82 * PX_PER_M} strokeWidth="5.8" />
        <polyline points={`${SUBJ_X + 2},${groundY - 0.5 * PX_PER_M} ${SUBJ_X - 10},${groundY - 0.42 * PX_PER_M} ${SUBJ_X - 3},${groundY - 1.5}`} fill="none" strokeWidth="3.6" />
        <line x1={SUBJ_X - 2} y1={groundY - 0.74 * PX_PER_M} x2={SUBJ_X - 10} y2={groundY - 0.44 * PX_PER_M} strokeWidth="2.6" />
      </g>
    );
  }

  // Stand (~1.7m tall)
  return (
    <g stroke={stroke} fill={fill} strokeWidth="1.4" strokeLinecap="round">
      <circle cx={SUBJ_X} cy={groundY - 1.56 * PX_PER_M} r="4.8" />
      <line x1={SUBJ_X} y1={groundY - 1.41 * PX_PER_M} x2={SUBJ_X} y2={groundY - 0.85 * PX_PER_M} strokeWidth="6" />
      <line x1={SUBJ_X - 1} y1={groundY - 0.85 * PX_PER_M} x2={SUBJ_X - 3} y2={groundY - 1.5} strokeWidth="3.5" />
      <line x1={SUBJ_X + 1} y1={groundY - 0.85 * PX_PER_M} x2={SUBJ_X + 4.5} y2={groundY - 1.5} strokeWidth="3.5" />
    </g>
  );
}

export function CameraElevationDiagram({ pose, dict, focalOverride }: CameraElevationDiagramProps) {
  const focalMm = focalOverride ?? pose.camera.focalMm;
  const distM = getEffectiveCameraDistance(pose, focalOverride);
  const steps = stepsFromMeters(distM);
  const isBroken = distM > MAX_DRAWN_DIST_M;
  const drawnDistM = Math.min(distM, MAX_DRAWN_DIST_M);
  const posture = photographerPosture(pose.camera.height);
  const isOverhead = posture === 'overhead';

  const camX = isOverhead ? 148 : Math.max(40, SUBJ_X - drawnDistM * PX_PER_M);
  const clampedH = Math.max(0.18, Math.min(1.9, pose.camera.heightM));
  const camY = isOverhead ? GROUND_Y - 1.85 * PX_PER_M : GROUND_Y - clampedH * PX_PER_M;

  // Vertical FOV in degrees: 2 * atan(24 / (2 * f))
  const vFovDeg = (2 * Math.atan(24 / (2 * focalMm)) * 180) / Math.PI;
  const tilt = pose.camera.tiltDeg;
  const centerAngleRad = (-tilt * Math.PI) / 180;
  const halfRad = ((vFovDeg / 2) * Math.PI) / 180;
  const rayLen = isOverhead ? 58 : Math.min(148, SUBJ_X - camX + 24);

  const topRayX = camX + Math.cos(centerAngleRad - halfRad) * rayLen;
  const topRayY = camY + Math.sin(centerAngleRad - halfRad) * rayLen;
  const botRayX = camX + Math.cos(centerAngleRad + halfRad) * rayLen;
  const botRayY = camY + Math.sin(centerAngleRad + halfRad) * rayLen;
  const midRayX = camX + Math.cos(centerAngleRad) * rayLen;
  const midRayY = camY + Math.sin(centerAngleRad) * rayLen;
  const vFovPath = `M ${camX} ${camY} L ${topRayX} ${topRayY} L ${botRayX} ${botRayY} Z`;

  // Tilt angle arc
  const showTiltArc = Math.abs(tilt) >= 2 && !isOverhead;
  const arcR = 20;
  const arcEndX = camX + Math.cos(centerAngleRad) * arcR;
  const arcEndY = camY + Math.sin(centerAngleRad) * arcR;
  const tiltArcPath = `M ${camX + arcR} ${camY} A ${arcR} ${arcR} 0 0 ${tilt > 0 ? 0 : 1} ${arcEndX} ${arcEndY}`;

  const tiltLabel =
    tilt > 1
      ? `+${tilt}° ${dict.poseTiltUp}`
      : tilt < -1
        ? `${tilt}° ${dict.poseTiltDown}`
        : `0° ${dict.poseTiltLevel}`;

  const dimMidX = (camX + SUBJ_X) / 2;

  return (
    <div
      className="flex flex-col rounded-lg border p-3"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-panel)',
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
          {dict.poseElevation}
        </span>
        <span className="font-mono-ui text-[10px] text-[var(--accent-shutter)]">{tiltLabel}</span>
      </div>

      <svg
        viewBox="0 0 240 120"
        className="w-full"
        style={{ backgroundColor: 'var(--bg-input)', borderRadius: '6px' }}
        role="img"
        aria-label={dict.poseElevation}
      >
        {/* Subtle height lines */}
        <g stroke="var(--border-hairline)" strokeWidth="0.5">
          {[0.5, 1.0, 1.5, 2.0].map((m) => (
            <line
              key={m}
              x1="14"
              y1={GROUND_Y - m * PX_PER_M}
              x2="228"
              y2={GROUND_Y - m * PX_PER_M}
              strokeDasharray="2 3"
            />
          ))}
        </g>

        {/* Ground plane */}
        <line x1="12" y1={GROUND_Y} x2="228" y2={GROUND_Y} stroke="var(--border-active)" strokeWidth="1" />

        {/* Vertical FOV cone */}
        <motion.path
          d={vFovPath}
          initial={false}
          fill="var(--accent-soft)"
          stroke="var(--border-active)"
          strokeWidth="0.65"
          animate={{ d: vFovPath }}
          transition={{ duration: 0.24, ease: DAMPED_EASE }}
        />

        {/* Horizontal reference line for tilt arc */}
        {showTiltArc && (
          <g>
            <line
              x1={camX}
              y1={camY}
              x2={camX + 26}
              y2={camY}
              stroke="var(--text-muted)"
              strokeWidth="0.6"
              strokeDasharray="2 2"
            />
            <path d={tiltArcPath} fill="none" stroke="var(--accent-shutter)" strokeWidth="0.95" />
            <text
              x={camX + 24}
              y={camY + (tilt > 0 ? -4 : 9)}
              fontSize="6.6"
              fill="var(--accent-shutter)"
              style={{ fontFamily: 'var(--font-mono-ui)' }}
            >
              {tilt > 0 ? `+${tilt}°` : `${tilt}°`}
            </text>
          </g>
        )}

        {/* Optical axis */}
        <motion.line
          x1={camX}
          y1={camY}
          x2={midRayX}
          y2={midRayY}
          initial={false}
          stroke="var(--accent-shutter)"
          strokeWidth="0.95"
          strokeDasharray="3 2.5"
          animate={{ x2: midRayX, y2: midRayY }}
          transition={{ duration: 0.24, ease: DAMPED_EASE }}
        />

        {/* Subject & Photographer silhouettes */}
        <SubjectSideFigure pose={pose} />
        <PhotographerFigure posture={posture} camX={camX} camY={camY} tilt={tilt} />

        {/* Labels above figures: "你" and "TA" */}
        <text
          x={isOverhead ? 114 : camX - 10}
          y={18}
          textAnchor="middle"
          fontSize="7.8"
          fontWeight="600"
          fill="var(--accent-primary)"
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          {dict.poseYou}
        </text>
        <text
          x={isOverhead ? 158 : SUBJ_X}
          y={isOverhead ? 84 : 18}
          textAnchor="middle"
          fontSize="7.8"
          fontWeight="600"
          fill="var(--text-primary)"
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          {dict.poseThem}
        </text>

        {/* Vertical height dimension line left of camera */}
        <g stroke="var(--text-secondary)" strokeWidth="0.7">
          <line x1={isOverhead ? 168 : Math.max(18, camX - 24)} y1={camY} x2={isOverhead ? 168 : Math.max(18, camX - 24)} y2={GROUND_Y} />
          <line x1={(isOverhead ? 168 : Math.max(18, camX - 24)) - 2.5} y1={camY} x2={(isOverhead ? 168 : Math.max(18, camX - 24)) + 2.5} y2={camY} />
          <line x1={(isOverhead ? 168 : Math.max(18, camX - 24)) - 2.5} y1={GROUND_Y} x2={(isOverhead ? 168 : Math.max(18, camX - 24)) + 2.5} y2={GROUND_Y} />
        </g>
        <text
          x={isOverhead ? 173 : Math.max(4, camX - 27)}
          y={(camY + GROUND_Y) / 2 + 2.5}
          textAnchor={isOverhead ? 'start' : 'end'}
          fontSize="7"
          fill="var(--text-primary)"
          style={{ fontFamily: 'var(--font-mono-ui)' }}
        >
          {pose.camera.heightM.toFixed(1)}m
        </text>

        {/* Horizontal distance dimension line below ground */}
        {!isOverhead && (
          <g>
            <line x1={camX} y1={GROUND_Y + 9} x2={SUBJ_X} y2={GROUND_Y + 9} stroke="var(--text-secondary)" strokeWidth="0.7" />
            <line x1={camX} y1={GROUND_Y + 6.5} x2={camX} y2={GROUND_Y + 11.5} stroke="var(--text-secondary)" strokeWidth="0.7" />
            <line x1={SUBJ_X} y1={GROUND_Y + 6.5} x2={SUBJ_X} y2={GROUND_Y + 11.5} stroke="var(--text-secondary)" strokeWidth="0.7" />
            {isBroken && (
              <g transform={`translate(${dimMidX - 24}, ${GROUND_Y + 9})`}>
                <rect x="-5" y="-4" width="10" height="8" fill="var(--bg-input)" />
                <text x="0" y="3" textAnchor="middle" fontSize="9" fill="var(--accent-shutter)" style={{ fontFamily: 'var(--font-mono-ui)' }}>
                  ≈
                </text>
              </g>
            )}
            <rect
              x={dimMidX - 28}
              y={GROUND_Y + 4}
              width="56"
              height="10"
              rx="2"
              fill="var(--bg-input)"
            />
            <text
              x={dimMidX}
              y={GROUND_Y + 11.5}
              textAnchor="middle"
              fontSize="7"
              fill="var(--text-primary)"
              style={{ fontFamily: 'var(--font-mono-ui)' }}
            >
              {isBroken ? '≈' : ''}
              {distM.toFixed(1)}m · ~{steps}
              {dict.poseSteps}
            </text>
          </g>
        )}
      </svg>

      <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
        <span>
          {dict.poseCameraHeight}: {pose.camera.heightM.toFixed(1)}m
        </span>
        <span className="font-mono-ui text-[var(--text-muted)]">vFOV {Math.round(vFovDeg)}°</span>
      </div>
    </div>
  );
}
