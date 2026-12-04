import { useId } from 'react';
import { getWorkbenchTheme } from '../../data/mockData';
import type { HalftoneShape, Theme } from '../../types/app';

interface HalftoneStageBackdropProps {
  theme: Theme;
  subtle?: boolean;
}

function renderBackdropGlyph(
  shape: HalftoneShape,
  cell: number,
  color: string,
  tier: 'mid' | 'deep',
) {
  const cx = cell / 2;
  const cy = cell / 2;
  const factor = tier === 'mid' ? 0.22 : 0.34;

  switch (shape) {
    case 'line': {
      const h = Math.max(0.8, cell * (tier === 'mid' ? 0.24 : 0.44));
      return <rect x={0} y={cy - h / 2} width={cell} height={h} fill={color} />;
    }
    case 'square': {
      const s = cell * factor * 1.75;
      return <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} fill={color} />;
    }
    case 'plus': {
      const arm = cell * (tier === 'mid' ? 0.5 : 0.72);
      const sw = Math.max(0.8, cell * (tier === 'mid' ? 0.13 : 0.2));
      return (
        <g fill={color}>
          <rect x={cx - arm / 2} y={cy - sw / 2} width={arm} height={sw} rx={sw * 0.2} />
          <rect x={cx - sw / 2} y={cy - arm / 2} width={sw} height={arm} rx={sw * 0.2} />
        </g>
      );
    }
    case 'ring': {
      const r = cell * (tier === 'mid' ? 0.27 : 0.36);
      const sw = Math.max(0.8, cell * (tier === 'mid' ? 0.1 : 0.15));
      return <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw} />;
    }
    case 'bayer': {
      const q = cell / 2;
      const d1 = q * factor * 1.85;
      const d2 = q * factor * 1.2;
      return (
        <g fill={color}>
          <rect x={q * 0.5 - d1 / 2} y={q * 0.5 - d1 / 2} width={d1} height={d1} />
          <rect x={q * 1.5 - d2 / 2} y={q * 1.5 - d2 / 2} width={d2} height={d2} />
          {tier === 'deep' && (
            <>
              <rect x={q * 1.5 - d2 / 2} y={q * 0.5 - d2 / 2} width={d2} height={d2} opacity={0.75} />
              <rect x={q * 0.5 - d2 / 2} y={q * 1.5 - d2 / 2} width={d2} height={d2} opacity={0.75} />
            </>
          )}
        </g>
      );
    }
    case 'diamond': {
      const r = cell * factor * 1.15;
      return <polygon points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`} fill={color} />;
    }
    case 'triangle': {
      const r = cell * factor * 1.16;
      return (
        <polygon
          points={`${cx},${cy - r * 0.9} ${cx + r * 0.86},${cy + r * 0.68} ${cx - r * 0.86},${cy + r * 0.68}`}
          fill={color}
        />
      );
    }
    case 'round':
    default:
      return <circle cx={cx} cy={cy} r={cell * factor} fill={color} />;
  }
}

/**
 * Full-bleed Halftone dot/screen wave stage backdrop synchronized with the active theme's
 * 5-stop Color Lab ink ramp and screen angle.
 */
export function HalftoneStageBackdrop({ theme, subtle = false }: HalftoneStageBackdropProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const meta = getWorkbenchTheme(theme);
  const { halftone } = meta;
  const cell = Math.max(6, halftone.cell * 1.35);
  const transform = halftone.angle !== 0 ? `rotate(${halftone.angle})` : undefined;

  const patMidId = `bg-ht-m-${uid}`;
  const patDeepId = `bg-ht-d-${uid}`;
  const gradWaveId = `bg-wg-${uid}`;
  const gradGlowId = `bg-glow-${uid}`;
  const maskWaveId = `bg-wm-${uid}`;
  const maskGlowId = `bg-gm-${uid}`;

  const midOpacity = subtle ? 0.24 : 0.34;
  const deepOpacity = subtle ? 0.16 : 0.24;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern
            id={patMidId}
            width={cell}
            height={cell}
            patternUnits="userSpaceOnUse"
            patternTransform={transform}
          >
            {renderBackdropGlyph(halftone.shape, cell, halftone.stops[1], 'mid')}
          </pattern>
          <pattern
            id={patDeepId}
            width={cell}
            height={cell}
            patternUnits="userSpaceOnUse"
            patternTransform={transform}
          >
            {renderBackdropGlyph(halftone.shape, cell, halftone.stops[2], 'deep')}
          </pattern>
          <radialGradient id={gradWaveId} cx="24%" cy="32%" r="72%">
            <stop offset="0%" stopColor="white" stopOpacity="0.95" />
            <stop offset="55%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0.1" />
          </radialGradient>
          <radialGradient id={gradGlowId} cx="80%" cy="76%" r="65%">
            <stop offset="0%" stopColor="white" stopOpacity="0.9" />
            <stop offset="50%" stopColor="white" stopOpacity="0.35" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id={maskWaveId}>
            <rect width="100%" height="100%" fill={`url(#${gradWaveId})`} />
          </mask>
          <mask id={maskGlowId}>
            <rect width="100%" height="100%" fill={`url(#${gradGlowId})`} />
          </mask>
        </defs>

        <rect width="100%" height="100%" fill={halftone.stops[0]} />
        <rect
          width="100%"
          height="100%"
          fill={`url(#${patMidId})`}
          mask={`url(#${maskWaveId})`}
          opacity={midOpacity}
        />
        <rect
          width="100%"
          height="100%"
          fill={`url(#${patDeepId})`}
          mask={`url(#${maskGlowId})`}
          opacity={deepOpacity}
        />
      </svg>
    </div>
  );
}
