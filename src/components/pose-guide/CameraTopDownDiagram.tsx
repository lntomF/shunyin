import { motion } from 'motion/react';
import type { Dictionary } from '../../i18n/translations';
import type { FocalLengthMm, LightKind, PoseGuide } from '../../types/poseGuide';
import { polar } from './PoseFigure';
import { azimuthSide, type AzimuthSide } from './poseGeometry';

interface CameraTopDownDiagramProps {
  pose: PoseGuide;
  dict: Dictionary;
  focalOverride?: FocalLengthMm | null;
}

const SCALE_PX_PER_M = 18;
const MAX_RADIUS = 74;
const CX = 100;
const CY = 100;
const DAMPED_EASE = [0.2, 0, 0, 1] as const;

export function getEffectiveCameraDistance(pose: PoseGuide, focalOverride?: FocalLengthMm | null): number {
  const f = focalOverride ?? pose.camera.focalMm;
  return Number(((pose.camera.distanceM * f) / pose.camera.focalMm).toFixed(1));
}

function getSideText(dict: Dictionary, side: AzimuthSide): string {
  switch (side) {
    case 'front':
      return dict.sideFront;
    case 'front-right':
      return dict.sideFrontRight;
    case 'front-left':
      return dict.sideFrontLeft;
    case 'right':
      return dict.sideRight;
    case 'left':
      return dict.sideLeft;
    case 'back-right':
      return dict.sideBackRight;
    case 'back-left':
      return dict.sideBackLeft;
    case 'back':
      return dict.sideBack;
  }
}

function getLightText(dict: Dictionary, k: LightKind): string {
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

export function CameraTopDownDiagram({ pose, dict, focalOverride }: CameraTopDownDiagramProps) {
  const focalMm = focalOverride ?? pose.camera.focalMm;
  const effectiveDistM = getEffectiveCameraDistance(pose, focalOverride);
  const isClamped = effectiveDistM * SCALE_PX_PER_M > MAX_RADIUS;
  const camRadius = Math.max(28, Math.min(MAX_RADIUS, effectiveDistM * SCALE_PX_PER_M));

  // Camera & light coordinates in top-down space (0° points down = subject's front, positive clockwise)
  const [camX, camY] = polar(CX, CY, camRadius, pose.camera.azimuthDeg);
  const [lightX, lightY] = polar(CX, CY, 82, pose.light.azimuthDeg);
  const [lightArrowX, lightArrowY] = polar(CX, CY, 24, pose.light.azimuthDeg);

  // Horizontal full-frame FOV in degrees
  const hFovDeg = (2 * Math.atan(36 / (2 * focalMm)) * 180) / Math.PI;
  const dirToSubjectDeg = (Math.atan2(CY - camY, CX - camX) * 180) / Math.PI;
  const fovLen = Math.min(camRadius + 22, 118);

  const leftRad = ((dirToSubjectDeg - hFovDeg / 2) * Math.PI) / 180;
  const rightRad = ((dirToSubjectDeg + hFovDeg / 2) * Math.PI) / 180;
  const f1x = camX + Math.cos(leftRad) * fovLen;
  const f1y = camY + Math.sin(leftRad) * fovLen;
  const f2x = camX + Math.cos(rightRad) * fovLen;
  const f2y = camY + Math.sin(rightRad) * fovLen;
  const fovPath = `M ${camX} ${camY} L ${f1x} ${f1y} L ${f2x} ${f2y} Z`;

  // Front axis (0° reference line)
  const [frontEndX, frontEndY] = polar(CX, CY, 84, 0);

  // Angle arc between 0° and camera azimuth
  const az = pose.camera.azimuthDeg;
  const absAz = Math.abs(az);
  const showAzArc = absAz >= 8 && absAz <= 178;
  const arcR = 25;
  const [arcStartX, arcStartY] = polar(CX, CY, arcR, 0);
  const [arcEndX, arcEndY] = polar(CX, CY, arcR, az);
  const sweepFlag = az > 0 ? 1 : 0;
  const azArcPath = `M ${arcStartX} ${arcStartY} A ${arcR} ${arcR} 0 0 ${sweepFlag} ${arcEndX} ${arcEndY}`;
  const sideLabel = getSideText(dict, azimuthSide(az));

  // Subject facing arrow
  const [faceTipX, faceTipY] = polar(CX, CY, 19, pose.subjectFacingDeg);
  const [faceLblX, faceLblY] = polar(CX, CY, 23.5, pose.subjectFacingDeg);

  // Distance badge sits at 60% from subject toward camera, pushed perpendicular on close shots
  const dx = camX - CX;
  const dy = camY - CY;
  const segLen = Math.max(1, Math.hypot(dx, dy));
  const perpOffset = camRadius < 50 ? 18 : 0;
  const midX = CX + dx * 0.62 + (-dy / segLen) * perpOffset;
  const midY = CY + dy * 0.62 + (dx / segLen) * perpOffset;

  // Photographer "你" label slightly behind photographer
  const [youLblX, youLblY] = polar(CX, CY, Math.min(91, camRadius + 15), pose.camera.azimuthDeg);

  // Light label clamped slightly inward so it stays inside viewBox
  const lightLblX = Math.max(22, Math.min(178, lightX));
  const lightLblY = lightY > 100 ? Math.min(193, lightY + 13) : Math.max(13, lightY - 10);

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
          {dict.poseTopDown}
        </span>
        <span className="font-mono-ui text-[10px] text-[var(--text-primary)]">
          {sideLabel} · {isClamped ? '≈' : ''}
          {effectiveDistM.toFixed(1)}m
        </span>
      </div>

      <svg
        viewBox="0 0 200 200"
        className="w-full"
        style={{ backgroundColor: 'var(--bg-input)', borderRadius: '6px' }}
        role="img"
        aria-label={dict.poseTopDown}
      >
        {/* Subtle studio floor grid */}
        <g stroke="var(--border-hairline)" strokeWidth="0.5">
          {[40, 70, 100, 130, 160].map((v) => (
            <g key={v}>
              <line x1={v} y1="6" x2={v} y2="194" />
              <line x1="6" y1={v} x2="194" y2={v} />
            </g>
          ))}
        </g>

        {/* Distance meter rings (1m, 2m, 3m, 4m) */}
        <g fill="none" stroke="var(--border-hairline)" strokeWidth="0.6" strokeDasharray="2 3">
          {[1, 2, 3, 4].map((m) => (
            <g key={m}>
              <circle cx={CX} cy={CY} r={m * SCALE_PX_PER_M} />
              <text
                x={CX + m * SCALE_PX_PER_M * 0.71 + 1}
                y={CY - m * SCALE_PX_PER_M * 0.71 + 2}
                fontSize="6.5"
                fill="var(--text-muted)"
                style={{ fontFamily: 'var(--font-mono-ui)' }}
              >
                {m}m
              </text>
            </g>
          ))}
        </g>

        {/* Subject 0° front reference axis */}
        <line
          x1={CX}
          y1={CY}
          x2={frontEndX}
          y2={frontEndY}
          stroke="var(--text-muted)"
          strokeWidth="0.7"
          strokeDasharray="2.5 2.5"
          opacity="0.75"
        />
        <text
          x={frontEndX}
          y={Math.min(194, frontEndY + 8)}
          textAnchor="middle"
          fontSize="6.8"
          fill="var(--text-muted)"
          style={{ fontFamily: 'var(--font-mono-ui)' }}
        >
          {dict.poseFrontAxis}
        </text>

        {/* Angle arc between front axis and camera */}
        {showAzArc && (
          <path
            d={azArcPath}
            fill="none"
            stroke="var(--accent-shutter)"
            strokeWidth="1"
            opacity="0.85"
          />
        )}

        {/* FOV cone */}
        <motion.path
          d={fovPath}
          initial={false}
          fill="var(--accent-soft)"
          stroke="var(--border-active)"
          strokeWidth="0.75"
          animate={{ d: fovPath }}
          transition={{ duration: 0.24, ease: DAMPED_EASE }}
        />

        {/* Distance dashed line */}
        <motion.line
          x1={CX}
          y1={CY}
          x2={camX}
          y2={camY}
          initial={false}
          stroke="var(--text-secondary)"
          strokeWidth="0.95"
          strokeDasharray="3 2.5"
          animate={{ x2: camX, y2: camY }}
          transition={{ duration: 0.24, ease: DAMPED_EASE }}
        />

        {/* Distance badge */}
        <motion.g initial={false} animate={{ x: midX, y: midY }} transition={{ duration: 0.24, ease: DAMPED_EASE }}>
          <rect
            x="-17"
            y="-7"
            width="34"
            height="14"
            rx="3"
            fill="var(--bg-elevated)"
            stroke="var(--border-active)"
            strokeWidth="0.65"
          />
          <text
            x="0"
            y="2.6"
            textAnchor="middle"
            fontSize="7.2"
            fontWeight="600"
            fill="var(--text-primary)"
            style={{ fontFamily: 'var(--font-mono-ui)' }}
          >
            {isClamped ? '≈' : ''}
            {effectiveDistM.toFixed(1)}m
          </text>
        </motion.g>

        {/* Light source ray + label */}
        <g>
          <line
            x1={lightX}
            y1={lightY}
            x2={lightArrowX}
            y2={lightArrowY}
            stroke="var(--accent-shutter)"
            strokeWidth="1.2"
            strokeDasharray="3 2"
            opacity="0.85"
          />
          <circle
            cx={lightX}
            cy={lightY}
            r="5.6"
            fill="var(--bg-elevated)"
            stroke="var(--accent-shutter)"
            strokeWidth="1.3"
          />
          <circle cx={lightX} cy={lightY} r="2" fill="var(--accent-shutter)" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
            const rad = (a * Math.PI) / 180;
            return (
              <line
                key={a}
                x1={lightX + Math.cos(rad) * 7.2}
                y1={lightY + Math.sin(rad) * 7.2}
                x2={lightX + Math.cos(rad) * 9.3}
                y2={lightY + Math.sin(rad) * 9.3}
                stroke="var(--accent-shutter)"
                strokeWidth="0.85"
                strokeLinecap="round"
                opacity="0.8"
              />
            );
          })}
          <text
            x={lightLblX}
            y={lightLblY}
            textAnchor="middle"
            fontSize="6.8"
            fill="var(--accent-shutter)"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {getLightText(dict, pose.light.kind)}
          </text>
        </g>

        {/* Subject top-down human (head + shoulders + facing arrow) */}
        <g>
          <line
            x1={CX}
            y1={CY}
            x2={faceTipX}
            y2={faceTipY}
            stroke="var(--text-primary)"
            strokeWidth="1.4"
          />
          <polygon
            points={`${faceTipX},${faceTipY} ${polar(CX, CY, 13.5, pose.subjectFacingDeg - 18).join(',')} ${polar(CX, CY, 13.5, pose.subjectFacingDeg + 18).join(',')}`}
            fill="var(--text-primary)"
          />
          <text
            x={faceLblX}
            y={faceLblY + 2}
            textAnchor="middle"
            fontSize="6.6"
            fill="var(--text-secondary)"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {dict.poseFacing}
          </text>

          <g transform={`translate(${CX}, ${CY}) rotate(${pose.subjectFacingDeg})`}>
            {pose.people === 'duo' ? (
              <>
                <ellipse cx="-6" cy="0" rx="6.5" ry="4" fill="var(--bg-elevated)" stroke="var(--text-primary)" strokeWidth="1.2" />
                <circle cx="-6" cy="0" r="3.4" fill="var(--text-primary)" />
                <ellipse cx="6" cy="0" rx="6.5" ry="4" fill="var(--bg-input)" stroke="var(--text-secondary)" strokeWidth="1.2" />
                <circle cx="6" cy="0" r="3.4" fill="var(--text-secondary)" />
              </>
            ) : (
              <>
                <ellipse cx="0" cy="0" rx="9.5" ry="4.8" fill="var(--bg-elevated)" stroke="var(--text-primary)" strokeWidth="1.3" />
                <circle cx="0" cy="0" r="4.4" fill="var(--bg-elevated)" stroke="var(--text-primary)" strokeWidth="1.3" />
              </>
            )}
          </g>

          <text
            x={CX}
            y={CY - 11}
            textAnchor="middle"
            fontSize="7.4"
            fontWeight="600"
            fill="var(--text-primary)"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {dict.poseThem}
          </text>
        </g>

        {/* Photographer top-down human ("你") holding camera */}
        <motion.g
          initial={false}
          animate={{ x: camX, y: camY, rotate: dirToSubjectDeg }}
          transition={{ duration: 0.24, ease: DAMPED_EASE }}
        >
          {/* Shoulders ellipse (perpendicular to forward +X axis) */}
          <ellipse
            cx="-2"
            cy="0"
            rx="4.6"
            ry="9.5"
            fill="var(--bg-elevated)"
            stroke="var(--accent-primary)"
            strokeWidth="1.3"
          />
          {/* Head circle */}
          <circle
            cx="-2"
            cy="0"
            r="4.5"
            fill="var(--accent-primary)"
            stroke="var(--bg-input)"
            strokeWidth="0.7"
          />
          {/* Camera body in front */}
          <rect
            x="3.5"
            y="-4"
            width="5.5"
            height="8"
            rx="1"
            fill="var(--accent-shutter)"
          />
          <rect x="8.5" y="-2.2" width="2.4" height="4.4" rx="0.5" fill="var(--accent-shutter)" />
        </motion.g>

        {/* "你" label near photographer (use <motion.g> so transform never doubles SVG x/y attributes) */}
        <motion.g
          initial={false}
          animate={{ x: youLblX, y: youLblY }}
          transition={{ duration: 0.24, ease: DAMPED_EASE }}
        >
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="600"
            fill="var(--accent-primary)"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {dict.poseYou}
          </text>
        </motion.g>

        {/* FOV angle badge top-left */}
        <text
          x="10"
          y="16"
          fontSize="7"
          fill="var(--text-muted)"
          style={{ fontFamily: 'var(--font-mono-ui)' }}
        >
          {focalMm}mm · hFOV {Math.round(hFovDeg)}°
        </text>
      </svg>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full border border-[var(--text-primary)] bg-[var(--bg-elevated)]" />
          {dict.poseThem}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
          {dict.poseYou}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-shutter)]" />
          {dict.poseLight}
        </span>
      </div>
    </div>
  );
}
