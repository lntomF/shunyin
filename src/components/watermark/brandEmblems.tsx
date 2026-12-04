import type { PaperPalette } from '../../data/mockData';

export type CameraBrandKey =
  | 'leica'
  | 'fujifilm'
  | 'sony'
  | 'nikon'
  | 'canon'
  | 'hasselblad'
  | 'ricoh'
  | 'olympus';

export function detectCameraBrand(cameraBody?: string): CameraBrandKey | null {
  const lower = (cameraBody ?? '').toLowerCase();
  if (!lower) return null;
  if (lower.includes('leica')) return 'leica';
  if (lower.includes('fuji')) return 'fujifilm';
  if (lower.includes('sony') || lower.includes('ilce') || lower.includes('dsc-rx')) return 'sony';
  if (lower.includes('nikon')) return 'nikon';
  if (lower.includes('canon') || lower.includes('eos')) return 'canon';
  if (lower.includes('hasselblad')) return 'hasselblad';
  if (lower.includes('ricoh') || /\bgr\s*(ii|iii|iv)/i.test(lower)) return 'ricoh';
  if (lower.includes('olympus') || lower.includes('om-1') || lower.includes('om-5') || lower.includes('om system')) {
    return 'olympus';
  }
  return null;
}

interface OpticalBrandEmblemProps {
  cameraBody?: string;
  palette: PaperPalette;
  x: number;
  y: number;
  height: number;
  align?: 'left' | 'center' | 'right';
}

const BRAND_DISPLAY: Record<CameraBrandKey, { text: string; tracking: string; italic?: boolean; badgeShape: 'dot' | 'square' | 'bar' | 'ring' }> = {
  leica: { text: 'LEICA', tracking: '0.16em', italic: true, badgeShape: 'dot' },
  fujifilm: { text: 'FUJIFILM', tracking: '0.18em', badgeShape: 'bar' },
  sony: { text: 'SONY', tracking: '0.24em', badgeShape: 'bar' },
  nikon: { text: 'NIKON', tracking: '0.16em', italic: true, badgeShape: 'bar' },
  canon: { text: 'CANON', tracking: '0.15em', badgeShape: 'bar' },
  hasselblad: { text: 'HASSELBLAD', tracking: '0.2em', badgeShape: 'square' },
  ricoh: { text: 'RICOH GR', tracking: '0.18em', badgeShape: 'ring' },
  olympus: { text: 'OM SYSTEM', tracking: '0.18em', badgeShape: 'ring' },
};

/**
 * Pure monochrome SVG optical brand emblem rendered directly in the outer archival plate.
 * Uses only the paper palette's native ink tones to preserve strict optical neutrality.
 */
export function OpticalBrandEmblem({
  cameraBody,
  palette,
  x,
  y,
  height,
  align = 'center',
}: OpticalBrandEmblemProps) {
  const brand = detectCameraBrand(cameraBody);
  if (!brand) return null;

  const spec = BRAND_DISPLAY[brand];
  const fontSize = Math.max(8, Math.round(height * 0.62));
  const estWidth = Math.round(spec.text.length * fontSize * 0.72 + fontSize * 1.4);
  const originX =
    align === 'center' ? x - estWidth / 2 : align === 'right' ? x - estWidth : x;
  const cy = y + height / 2;
  const iconR = Math.max(2.5, height * 0.2);

  return (
    <g>
      {spec.badgeShape === 'dot' && (
        <circle
          cx={originX + iconR + 1}
          cy={cy}
          r={iconR}
          fill={palette.inkPrimary}
          fillOpacity={0.85}
        />
      )}
      {spec.badgeShape === 'square' && (
        <rect
          x={originX + 1}
          y={cy - iconR}
          width={iconR * 2}
          height={iconR * 2}
          stroke={palette.inkPrimary}
          strokeWidth={Math.max(1, height * 0.08)}
          fill="none"
        />
      )}
      {spec.badgeShape === 'ring' && (
        <circle
          cx={originX + iconR + 1}
          cy={cy}
          r={iconR}
          stroke={palette.inkPrimary}
          strokeWidth={Math.max(1, height * 0.08)}
          fill="none"
        />
      )}
      {spec.badgeShape === 'bar' && (
        <rect
          x={originX + 1}
          y={cy - iconR * 0.9}
          width={Math.max(1.5, height * 0.1)}
          height={iconR * 1.8}
          fill={palette.inkSecondary}
        />
      )}

      <text
        x={originX + iconR * 2 + Math.max(5, height * 0.25)}
        y={cy + fontSize * 0.34}
        fill={palette.inkPrimary}
        fontSize={fontSize}
        fontFamily="'IBM Plex Sans', sans-serif"
        fontWeight="600"
        fontStyle={spec.italic ? 'italic' : 'normal'}
        letterSpacing={spec.tracking}
      >
        {spec.text}
      </text>
    </g>
  );
}
