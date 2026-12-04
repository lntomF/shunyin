import { useId } from 'react';
import type { PaperPalette } from '../../data/mockData';
import type { HalftoneShape, PaperTexture } from '../../types/app';

export interface PaperCutoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PaperSurfaceProps {
  idPrefix: string;
  canvasWidth: number;
  canvasHeight: number;
  layoutScale: number;
  palette: PaperPalette;
  paperTexture: PaperTexture;
  excludePhoto: boolean;
  cutouts: PaperCutoutRect[];
}

function renderHalftoneGlyph(
  shape: HalftoneShape,
  cell: number,
  color: string,
  density: 'light' | 'mid' | 'deep',
) {
  const factor = density === 'light' ? 0.16 : density === 'mid' ? 0.28 : 0.39;
  const cx = cell / 2;
  const cy = cell / 2;

  switch (shape) {
    case 'line': {
      const h = Math.max(0.7, cell * (density === 'light' ? 0.18 : density === 'mid' ? 0.34 : 0.52));
      return <rect x={0} y={cy - h / 2} width={cell} height={h} fill={color} />;
    }
    case 'square': {
      const side = Math.max(1.2, cell * factor * 1.85);
      return <rect x={cx - side / 2} y={cy - side / 2} width={side} height={side} fill={color} />;
    }
    case 'plus': {
      const arm = Math.max(1.8, cell * (density === 'light' ? 0.42 : density === 'mid' ? 0.62 : 0.78));
      const stroke = Math.max(0.9, cell * (density === 'light' ? 0.12 : density === 'mid' ? 0.17 : 0.24));
      return (
        <g fill={color}>
          <rect x={cx - arm / 2} y={cy - stroke / 2} width={arm} height={stroke} rx={stroke * 0.2} />
          <rect x={cx - stroke / 2} y={cy - arm / 2} width={stroke} height={arm} rx={stroke * 0.2} />
        </g>
      );
    }
    case 'ring': {
      const r = Math.max(1.1, cell * (density === 'light' ? 0.24 : density === 'mid' ? 0.32 : 0.38));
      const sw = Math.max(0.8, cell * (density === 'light' ? 0.08 : density === 'mid' ? 0.12 : 0.16));
      return <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw} />;
    }
    case 'bayer': {
      const q = cell / 2;
      const d1 = Math.max(0.9, q * factor * 1.9);
      const d2 = Math.max(0.6, q * factor * 1.25);
      return (
        <g fill={color}>
          <rect x={q * 0.5 - d1 / 2} y={q * 0.5 - d1 / 2} width={d1} height={d1} />
          <rect x={q * 1.5 - d2 / 2} y={q * 1.5 - d2 / 2} width={d2} height={d2} />
          {density !== 'light' && (
            <>
              <rect x={q * 1.5 - d2 / 2} y={q * 0.5 - d2 / 2} width={d2} height={d2} opacity={0.7} />
              <rect x={q * 0.5 - d2 / 2} y={q * 1.5 - d2 / 2} width={d2} height={d2} opacity={0.7} />
            </>
          )}
        </g>
      );
    }
    case 'diamond': {
      const r = Math.max(1.2, cell * factor * 1.15);
      return (
        <polygon
          points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
          fill={color}
        />
      );
    }
    case 'triangle': {
      const r = Math.max(1.3, cell * factor * 1.18);
      const dx = r * 0.88;
      const dyTop = r * 0.92;
      const dyBot = r * 0.68;
      return (
        <polygon
          points={`${cx},${cy - dyTop} ${cx + dx},${cy + dyBot} ${cx - dx},${cy + dyBot}`}
          fill={color}
        />
      );
    }
    case 'round':
    default: {
      const r = Math.max(0.8, cell * factor);
      return <circle cx={cx} cy={cy} r={r} fill={color} />;
    }
  }
}

/**
 * Renders the outer archival paper surface with optional Halftone Color Lab patterns
 * and an exact cutout mask when `excludePhoto === true` so zero photo pixels are ever obscured.
 */
export function PaperSurface({
  idPrefix,
  canvasWidth,
  canvasHeight,
  layoutScale,
  palette,
  paperTexture,
  excludePhoto,
  cutouts,
}: PaperSurfaceProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const uid = `${idPrefix}-${reactId}`;
  const cutoutMaskId = `cutout-${uid}`;
  const patLightId = `ht-l-${uid}`;
  const patMidId = `ht-m-${uid}`;
  const patDeepId = `ht-d-${uid}`;
  const waveGradMidId = `wg-m-${uid}`;
  const waveGradDeepId = `wg-d-${uid}`;
  const waveMaskMidId = `wm-m-${uid}`;
  const waveMaskDeepId = `wm-d-${uid}`;

  const showHalftone = paperTexture !== 'solid';
  const cell = Math.max(5, Math.round(palette.halftone.cell * Math.max(1, layoutScale * 1.25)));
  const transform =
    palette.halftone.angle !== 0 ? `rotate(${palette.halftone.angle})` : undefined;

  return (
    <g>
      <defs>
        {excludePhoto && (
          <mask
            id={cutoutMaskId}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={canvasWidth}
            height={canvasHeight}
          >
            <rect x={0} y={0} width={canvasWidth} height={canvasHeight} fill="white" />
            {cutouts.map((c, idx) => (
              <rect
                key={idx}
                x={c.x}
                y={c.y}
                width={c.width}
                height={c.height}
                fill="black"
              />
            ))}
          </mask>
        )}

        {showHalftone && (
          <>
            <pattern
              id={patLightId}
              width={cell}
              height={cell}
              patternUnits="userSpaceOnUse"
              patternTransform={transform}
            >
              {renderHalftoneGlyph(
                palette.halftone.shape,
                cell,
                palette.halftone.stops[1],
                'light',
              )}
            </pattern>
            <pattern
              id={patMidId}
              width={cell}
              height={cell}
              patternUnits="userSpaceOnUse"
              patternTransform={transform}
            >
              {renderHalftoneGlyph(
                palette.halftone.shape,
                cell,
                palette.halftone.stops[2],
                'mid',
              )}
            </pattern>
            {paperTexture === 'halftone-wave' && (
              <>
                <pattern
                  id={patDeepId}
                  width={cell}
                  height={cell}
                  patternUnits="userSpaceOnUse"
                  patternTransform={transform}
                >
                  {renderHalftoneGlyph(
                    palette.halftone.shape,
                    cell,
                    palette.halftone.stops[3],
                    'deep',
                  )}
                </pattern>
                <linearGradient id={waveGradMidId} x1="0%" y1="0%" x2="100%" y2="85%">
                  <stop offset="0%" stopColor="white" stopOpacity="0.88" />
                  <stop offset="42%" stopColor="white" stopOpacity="0.28" />
                  <stop offset="72%" stopColor="white" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="white" stopOpacity="0.2" />
                </linearGradient>
                <radialGradient id={waveGradDeepId} cx="78%" cy="22%" r="70%">
                  <stop offset="0%" stopColor="white" stopOpacity="0.92" />
                  <stop offset="45%" stopColor="white" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="white" stopOpacity="0.06" />
                </radialGradient>
                <mask
                  id={waveMaskMidId}
                  maskUnits="userSpaceOnUse"
                  x={0}
                  y={0}
                  width={canvasWidth}
                  height={canvasHeight}
                >
                  <rect
                    x={0}
                    y={0}
                    width={canvasWidth}
                    height={canvasHeight}
                    fill={`url(#${waveGradMidId})`}
                  />
                </mask>
                <mask
                  id={waveMaskDeepId}
                  maskUnits="userSpaceOnUse"
                  x={0}
                  y={0}
                  width={canvasWidth}
                  height={canvasHeight}
                >
                  <rect
                    x={0}
                    y={0}
                    width={canvasWidth}
                    height={canvasHeight}
                    fill={`url(#${waveGradDeepId})`}
                  />
                </mask>
              </>
            )}
          </>
        )}
      </defs>

      <g mask={excludePhoto ? `url(#${cutoutMaskId})` : undefined}>
        <rect x={0} y={0} width={canvasWidth} height={canvasHeight} fill={palette.paperBg} />

        {paperTexture === 'halftone-fine' && (
          <>
            <rect
              x={0}
              y={0}
              width={canvasWidth}
              height={canvasHeight}
              fill={`url(#${patLightId})`}
              opacity={0.78}
            />
            <rect
              x={0}
              y={0}
              width={canvasWidth}
              height={canvasHeight}
              fill={`url(#${patMidId})`}
              opacity={0.22}
            />
          </>
        )}

        {paperTexture === 'halftone-wave' && (
          <>
            <rect
              x={0}
              y={0}
              width={canvasWidth}
              height={canvasHeight}
              fill={`url(#${patLightId})`}
              opacity={0.85}
            />
            <rect
              x={0}
              y={0}
              width={canvasWidth}
              height={canvasHeight}
              fill={`url(#${patMidId})`}
              mask={`url(#${waveMaskMidId})`}
              opacity={0.72}
            />
            <rect
              x={0}
              y={0}
              width={canvasWidth}
              height={canvasHeight}
              fill={`url(#${patDeepId})`}
              mask={`url(#${waveMaskDeepId})`}
              opacity={0.44}
            />
          </>
        )}
      </g>
    </g>
  );
}
