import type { PoseFaceDir, PoseGuide, PoseProp, PoseSkeleton } from '../../types/poseGuide';

/** Returns horizontal translation (in figure-box units) for multi-person poses. */
export function getFigureOffsetX(pose: PoseGuide, index: number): number {
  if (pose.people !== 'duo' || pose.figures.length < 2) return 0;
  switch (pose.id) {
    case 'duo-forehead':
      return index === 0 ? -14 : 14;
    case 'duo-back-hug':
      return index === 0 ? -7 : 7;
    case 'duo-lead-hand':
      return index === 0 ? -18 : 18;
    case 'duo-gaze-contrast':
      return index === 0 ? -17 : 17;
    case 'duo-bestie-stagger':
      return index === 0 ? -16 : 16;
    default:
      return index === 0 ? -21 : 21;
  }
}

/** Polar coordinate helper: 0 deg points straight down (baseline camera direction), positive rotates clockwise. */
export function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx - Math.sin(rad) * r, cy + Math.cos(rad) * r];
}

interface PosePropLayerProps {
  prop?: PoseProp;
}

export function PosePropLayer({ prop }: PosePropLayerProps) {
  if (!prop || prop === 'none') return null;

  const stroke = 'var(--text-muted)';

  switch (prop) {
    case 'wall':
      return (
        <g stroke={stroke} strokeWidth="0.9" fill="none" opacity="0.7">
          <line x1="25" y1="0" x2="25" y2="99" />
          <line x1="2" y1="14" x2="25" y2="14" strokeDasharray="2 2" />
          <line x1="2" y1="38" x2="25" y2="38" strokeDasharray="2 2" />
          <line x1="2" y1="62" x2="25" y2="62" strokeDasharray="2 2" />
          <line x1="2" y1="86" x2="25" y2="86" strokeDasharray="2 2" />
          <rect x="2" y="0" width="23" height="99" fill="var(--accent-soft)" stroke="none" opacity="0.45" />
        </g>
      );
    case 'window':
      return (
        <g stroke={stroke} strokeWidth="1" fill="none" opacity="0.65">
          <rect x="4" y="4" width="22" height="58" rx="1" />
          <line x1="15" y1="4" x2="15" y2="62" />
          <line x1="4" y1="32" x2="26" y2="32" />
          <line x1="26" y1="16" x2="42" y2="26" strokeDasharray="2 2" opacity="0.55" />
          <line x1="26" y1="36" x2="44" y2="48" strokeDasharray="2 2" opacity="0.4" />
        </g>
      );
    case 'chair':
      return (
        <g stroke={stroke} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.65">
          <line x1="10" y1="44" x2="54" y2="44" />
          <line x1="24" y1="44" x2="24" y2="95" />
          <rect x="18" y="37" width="8" height="7" rx="1" />
          <path d="M26 39 C29 39 29 42 26 42" />
          <line x1="63" y1="30" x2="66" y2="60" />
          <line x1="40" y1="60" x2="66" y2="60" />
          <line x1="44" y1="60" x2="44" y2="93" />
          <line x1="64" y1="60" x2="64" y2="93" />
        </g>
      );
    case 'stool':
      return (
        <g stroke={stroke} strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.6">
          <line x1="36" y1="60" x2="64" y2="60" />
          <line x1="41" y1="60" x2="39" y2="92" />
          <line x1="59" y1="60" x2="61" y2="92" />
          <line x1="40" y1="78" x2="60" y2="78" />
        </g>
      );
    case 'steps':
      return (
        <g stroke={stroke} strokeWidth="1" fill="none" opacity="0.65">
          <polyline points="0,58 64,58 64,70 78,70 78,82 94,82 94,95 100,95" />
          <line x1="0" y1="70" x2="64" y2="70" strokeDasharray="2 2" opacity="0.45" />
          <line x1="0" y1="82" x2="78" y2="82" strokeDasharray="2 2" opacity="0.45" />
          <line x1="0" y1="95" x2="94" y2="95" strokeDasharray="2 2" opacity="0.45" />
        </g>
      );
    case 'railing':
      return (
        <g stroke={stroke} fill="none" strokeLinecap="round" opacity="0.72">
          <line x1="2" y1="48" x2="98" y2="48" strokeWidth="1.7" />
          <line x1="2" y1="82" x2="98" y2="82" strokeWidth="0.9" strokeDasharray="2 2" opacity="0.55" />
          <line x1="14" y1="48" x2="14" y2="95" strokeWidth="1.1" />
          <line x1="38" y1="48" x2="38" y2="95" strokeWidth="0.85" opacity="0.55" />
          <line x1="62" y1="48" x2="62" y2="95" strokeWidth="0.85" opacity="0.55" />
          <line x1="86" y1="48" x2="86" y2="95" strokeWidth="1.1" />
        </g>
      );
    case 'umbrella':
      return (
        <g stroke={stroke} fill="none" strokeLinecap="round" opacity="0.78">
          <path d="M 20 18 Q 50 -2 80 18 Z" fill="var(--accent-soft)" strokeWidth="1.3" />
          <path d="M 50 4 Q 36 10 34 18" strokeWidth="0.7" opacity="0.6" />
          <path d="M 50 4 Q 64 10 66 18" strokeWidth="0.7" opacity="0.6" />
          <line x1="50" y1="18" x2="50" y2="42" strokeWidth="1.1" />
          <path d="M 50 42 C 50 46 46 46 46 43" strokeWidth="1.1" />
        </g>
      );
    case 'doorway':
      return (
        <g stroke={stroke} fill="none" opacity="0.72">
          <rect x="0" y="0" width="12" height="100" fill="var(--accent-soft)" stroke="none" opacity="0.5" />
          <rect x="88" y="0" width="12" height="100" fill="var(--accent-soft)" stroke="none" opacity="0.5" />
          <line x1="12" y1="4" x2="12" y2="100" strokeWidth="1.4" />
          <line x1="88" y1="4" x2="88" y2="100" strokeWidth="1.4" />
          <line x1="12" y1="4" x2="88" y2="4" strokeWidth="1.4" />
        </g>
      );
    case 'book':
      return (
        <g stroke={stroke} fill="var(--bg-elevated)" strokeWidth="1.05" strokeLinejoin="round" opacity="0.9">
          <polygon points="37,33 50,36 50,48 37,45" />
          <polygon points="63,33 50,36 50,48 63,45" />
          <line x1="40" y1="38" x2="47" y2="39.5" strokeWidth="0.6" opacity="0.5" />
          <line x1="53" y1="39.5" x2="60" y2="38" strokeWidth="0.6" opacity="0.5" />
        </g>
      );
    case 'bench':
      return (
        <g stroke={stroke} fill="none" strokeLinecap="round" opacity="0.7">
          <line x1="14" y1="40" x2="86" y2="40" strokeWidth="1.2" />
          <line x1="14" y1="48" x2="86" y2="48" strokeWidth="1.2" />
          <rect x="12" y="56" width="76" height="4.5" rx="1" fill="var(--accent-soft)" strokeWidth="1.1" />
          <line x1="20" y1="40" x2="18" y2="94" strokeWidth="1.2" />
          <line x1="80" y1="40" x2="82" y2="94" strokeWidth="1.2" />
        </g>
      );
    default:
      return null;
  }
}

function OutlinedLimb({
  x1,
  y1,
  x2,
  y2,
  width,
  strokeOuter,
  fillInner,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  strokeOuter: string;
  fillInner: string;
}) {
  return (
    <g strokeLinecap="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={strokeOuter} strokeWidth={width} />
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={fillInner}
        strokeWidth={Math.max(1.2, width - 2.2)}
      />
    </g>
  );
}

function HeadFeatures({
  cx,
  cy,
  r,
  face,
  strokeMain,
}: {
  cx: number;
  cy: number;
  r: number;
  face: PoseFaceDir;
  strokeMain: string;
}) {
  const hairFill = 'var(--text-secondary)';
  const hairArc = `M ${cx - r * 0.96} ${cy - r * 0.05} A ${r} ${r} 0 0 1 ${cx + r * 0.96} ${cy - r * 0.05} Q ${cx} ${cy - r * 0.42} ${cx - r * 0.96} ${cy - r * 0.05} Z`;

  if (face === 'back') {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={r * 0.95}
        fill={hairFill}
        opacity="0.78"
      />
    );
  }

  return (
    <g>
      {/* Hair crown */}
      <path d={hairArc} fill={hairFill} opacity="0.82" />
      {face === 'front' && (
        <g fill={strokeMain}>
          <circle cx={cx - r * 0.34} cy={cy + r * 0.1} r={0.58} />
          <circle cx={cx + r * 0.34} cy={cy + r * 0.1} r={0.58} />
        </g>
      )}
      {face === 'down' && (
        <g fill={strokeMain}>
          <circle cx={cx - r * 0.32} cy={cy + r * 0.36} r={0.55} />
          <circle cx={cx + r * 0.32} cy={cy + r * 0.36} r={0.55} />
        </g>
      )}
      {face === 'left' && (
        <g>
          <polygon
            points={`${cx - r * 0.92},${cy + r * 0.02} ${cx - r * 1.28},${cy + r * 0.24} ${cx - r * 0.85},${cy + r * 0.34}`}
            fill={strokeMain}
            opacity="0.85"
          />
          <circle cx={cx - r * 0.42} cy={cy + r * 0.1} r={0.58} fill={strokeMain} />
        </g>
      )}
      {face === 'right' && (
        <g>
          <polygon
            points={`${cx + r * 0.92},${cy + r * 0.02} ${cx + r * 1.28},${cy + r * 0.24} ${cx + r * 0.85},${cy + r * 0.34}`}
            fill={strokeMain}
            opacity="0.85"
          />
          <circle cx={cx + r * 0.42} cy={cy + r * 0.1} r={0.58} fill={strokeMain} />
        </g>
      )}
    </g>
  );
}

interface PoseFigureProps {
  skeleton: PoseSkeleton;
  muted?: boolean;
  offsetX?: number;
  highlightCup?: boolean;
}

export function PoseFigure({ skeleton, muted = false, offsetX = 0, highlightCup = false }: PoseFigureProps) {
  const {
    head,
    headR = 5.6,
    face = 'front',
    neck,
    lShoulder,
    rShoulder,
    lElbow,
    rElbow,
    lWrist,
    rWrist,
    lHip,
    rHip,
    lKnee,
    rKnee,
    lAnkle,
    rAnkle,
  } = skeleton;

  const strokeMain = muted ? 'var(--text-secondary)' : 'var(--text-primary)';
  const fillInner = muted ? 'var(--bg-input)' : 'var(--bg-elevated)';
  const torsoFill = muted ? 'var(--bg-input)' : 'var(--accent-soft)';

  // 6-point tapered torso polygon (shoulder → slight waist inset → hip)
  const lWaistX = (lShoulder[0] + lHip[0]) / 2 + 1.5;
  const lWaistY = (lShoulder[1] + lHip[1]) / 2;
  const rWaistX = (rShoulder[0] + rHip[0]) / 2 - 1.5;
  const rWaistY = (rShoulder[1] + rHip[1]) / 2;
  const torsoPts = `${lShoulder[0]},${lShoulder[1]} ${rShoulder[0]},${rShoulder[1]} ${rWaistX},${rWaistY} ${rHip[0]},${rHip[1]} ${lHip[0]},${lHip[1]} ${lWaistX},${lWaistY}`;

  return (
    <g transform={offsetX ? `translate(${offsetX}, 0)` : undefined}>
      {/* Legs behind torso */}
      <g>
        <OutlinedLimb x1={lHip[0]} y1={lHip[1]} x2={lKnee[0]} y2={lKnee[1]} width={7} strokeOuter={strokeMain} fillInner={fillInner} />
        <OutlinedLimb x1={lKnee[0]} y1={lKnee[1]} x2={lAnkle[0]} y2={lAnkle[1]} width={5.5} strokeOuter={strokeMain} fillInner={fillInner} />
        <OutlinedLimb x1={rHip[0]} y1={rHip[1]} x2={rKnee[0]} y2={rKnee[1]} width={7} strokeOuter={strokeMain} fillInner={fillInner} />
        <OutlinedLimb x1={rKnee[0]} y1={rKnee[1]} x2={rAnkle[0]} y2={rAnkle[1]} width={5.5} strokeOuter={strokeMain} fillInner={fillInner} />
      </g>

      {/* Feet ellipses pointing slightly outward */}
      <g fill={fillInner} stroke={strokeMain} strokeWidth="1.2">
        <ellipse cx={lAnkle[0] - 1.8} cy={lAnkle[1] + 0.8} rx="3.2" ry="1.6" />
        <ellipse cx={rAnkle[0] + 1.8} cy={rAnkle[1] + 0.8} rx="3.2" ry="1.6" />
      </g>

      {/* Neck */}
      <OutlinedLimb
        x1={head[0]}
        y1={head[1] + headR * 0.72}
        x2={neck[0]}
        y2={neck[1] + 1.5}
        width={4.2}
        strokeOuter={strokeMain}
        fillInner={fillInner}
      />

      {/* Torso (6-point mannequin shape) */}
      <polygon
        points={torsoPts}
        fill={torsoFill}
        stroke={strokeMain}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <line
        x1={lWaistX + 0.8}
        y1={lWaistY}
        x2={rWaistX - 0.8}
        y2={rWaistY}
        stroke={strokeMain}
        strokeWidth="0.65"
        opacity="0.35"
      />

      {/* Head + hair + directional facial cue */}
      <circle
        cx={head[0]}
        cy={head[1]}
        r={headR}
        fill={fillInner}
        stroke={strokeMain}
        strokeWidth="1.4"
      />
      <HeadFeatures cx={head[0]} cy={head[1]} r={headR} face={face} strokeMain={strokeMain} />

      {/* Cup prop between wrists for cafe-cup */}
      {highlightCup && (
        <rect
          x={(lWrist[0] + rWrist[0]) / 2 - 3.8}
          y={(lWrist[1] + rWrist[1]) / 2 - 4.5}
          width="7.6"
          height="6.8"
          rx="1.2"
          fill="var(--bg-elevated)"
          stroke="var(--text-primary)"
          strokeWidth="1.1"
        />
      )}

      {/* Arms in front */}
      <g>
        <OutlinedLimb x1={lShoulder[0]} y1={lShoulder[1]} x2={lElbow[0]} y2={lElbow[1]} width={6} strokeOuter={strokeMain} fillInner={fillInner} />
        <OutlinedLimb x1={lElbow[0]} y1={lElbow[1]} x2={lWrist[0]} y2={lWrist[1]} width={5} strokeOuter={strokeMain} fillInner={fillInner} />
        <OutlinedLimb x1={rShoulder[0]} y1={rShoulder[1]} x2={rElbow[0]} y2={rElbow[1]} width={6} strokeOuter={strokeMain} fillInner={fillInner} />
        <OutlinedLimb x1={rElbow[0]} y1={rElbow[1]} x2={rWrist[0]} y2={rWrist[1]} width={5} strokeOuter={strokeMain} fillInner={fillInner} />
      </g>

      {/* Hands */}
      <g fill={fillInner} stroke={strokeMain} strokeWidth="1.1">
        <circle cx={lWrist[0]} cy={lWrist[1]} r="2.4" />
        <circle cx={rWrist[0]} cy={rWrist[1]} r="2.4" />
      </g>
    </g>
  );
}
