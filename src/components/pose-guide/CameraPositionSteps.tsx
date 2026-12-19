import type { Dictionary } from '../../i18n/translations';
import type { CameraHeight, FocalLengthMm, PoseGuide } from '../../types/poseGuide';
import { getEffectiveCameraDistance } from './CameraTopDownDiagram';
import {
  azimuthSide,
  phoneZoom,
  photographerPosture,
  stepsFromMeters,
  tiltKind,
  type AzimuthSide,
  type PhotographerPosture,
} from './poseGeometry';

function getSideLabel(dict: Dictionary, side: AzimuthSide): string {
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

function getPosturePhrase(dict: Dictionary, p: PhotographerPosture): string {
  switch (p) {
    case 'prone':
      return dict.posturePhraseProne;
    case 'squat':
      return dict.posturePhraseSquat;
    case 'bend':
      return dict.posturePhraseBend;
    case 'stand':
      return dict.posturePhraseStand;
    case 'stand-raise':
      return dict.posturePhraseStandRaise;
    case 'overhead':
      return dict.posturePhraseOverhead;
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

/** Splits a template string around highlight tokens so numbers stand out in shutter accent color. */
function renderTemplate(template: string, tokens: Record<string, string>) {
  const parts = template.split(/(\{[a-zA-Z]+\})/g);
  return parts.map((part, i) => {
    const m = part.match(/^\{([a-zA-Z]+)\}$/);
    if (!m) return <span key={i}>{part}</span>;
    const key = m[1];
    const value = tokens[key] ?? part;
    const isHighlight = key === 'd' || key === 'steps' || key === 'h' || key === 't' || key === 'f' || key === 'zoom' || key === 'side';
    if (!isHighlight) {
      return (
        <strong key={i} className="font-semibold text-[var(--text-primary)]">
          {value}
        </strong>
      );
    }
    return (
      <strong
        key={i}
        className="font-mono-ui font-semibold"
        style={{ color: 'var(--accent-shutter)' }}
      >
        {value}
      </strong>
    );
  });
}

interface CameraPositionStepsProps {
  pose: PoseGuide;
  dict: Dictionary;
  focalOverride?: FocalLengthMm | null;
}

export function CameraPositionSteps({ pose, dict, focalOverride }: CameraPositionStepsProps) {
  const focalMm = focalOverride ?? pose.camera.focalMm;
  const distM = getEffectiveCameraDistance(pose, focalOverride);
  const steps = stepsFromMeters(distM);
  const zoom = phoneZoom(focalMm);
  const side = azimuthSide(pose.camera.azimuthDeg);
  const posture = photographerPosture(pose.camera.height);
  const tilt = tiltKind(pose.camera.tiltDeg);
  const absTilt = Math.abs(pose.camera.tiltDeg);

  const angleTemplate =
    tilt === 'up'
      ? dict.poseStepAngleUp
      : tilt === 'down'
        ? dict.poseStepAngleDown
        : dict.poseStepAngleLevel;

  const rows = [
    renderTemplate(dict.poseStepWhere, {
      side: getSideLabel(dict, side),
      d: distM.toFixed(1),
      steps: String(steps),
    }),
    renderTemplate(dict.poseStepHeight, {
      posture: getPosturePhrase(dict, posture),
      h: pose.camera.heightM.toFixed(1),
      heightLabel: getHeightLabel(dict, pose.camera.height),
    }),
    renderTemplate(angleTemplate, {
      t: String(absTilt),
    }),
    renderTemplate(dict.poseStepLens, {
      f: String(focalMm),
      zoom: zoom.toFixed(1),
    }),
  ];

  return (
    <section
      className="rounded-lg border p-3.5"
      style={{
        borderColor: 'var(--border-active)',
        backgroundColor: 'var(--bg-elevated)',
      }}
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
        <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)]">
          {dict.poseStepsTitle}
        </span>
        <span className="font-mono-ui text-[10px] text-[var(--text-secondary)]">
          {distM.toFixed(1)}m · ~{steps} {dict.poseSteps}
        </span>
      </div>

      <ol className="space-y-2">
        {rows.map((content, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <span
              className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono-ui text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-active)',
              }}
            >
              {idx + 1}
            </span>
            <p className="text-[12.5px] leading-snug text-[var(--text-secondary)]">{content}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
