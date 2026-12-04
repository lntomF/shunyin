import { FRAME_FONTS, PAPER_TONES } from '../../data/mockData';
import type { FramingRecipe, SpreadLayoutId, WorkspaceItem } from '../../types/app';
import type { SpreadLayoutGeometry } from '../../utils/spreadLayout';
import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import { PaperSurface } from './PaperSurface';

interface SpreadCompositionProps {
  items: WorkspaceItem[];
  layout: SpreadLayoutGeometry;
  layoutId: SpreadLayoutId;
  recipe: FramingRecipe;
  excludePhoto?: boolean;
}

/**
 * Pure outer-frame SVG renderer for zero-crop Curated Diptych / Triptych spreads.
 * Strictly renders archival mat, optional paper gutter crease, crisp hairlines,
 * and unified plate typography without touching a single source pixel.
 */
export function SpreadComposition({
  items,
  layout,
  layoutId,
  recipe,
  excludePhoto = false,
}: SpreadCompositionProps) {
  const palette = PAPER_TONES[recipe.paperTone];
  const fontStack = FRAME_FONTS[recipe.fontFamily];
  const { canvasWidth, canvasHeight, slots, gutterX, bottomMargin, leftMargin, rightMargin, layoutScale } =
    layout;

  const fontSize = Math.max(12, Math.round(13 * layoutScale));
  const smallSize = Math.max(10, Math.round(11 * layoutScale));
  const strokeW = Math.max(1, Math.round(layoutScale * 0.9));

  const footerTopY = canvasHeight - bottomMargin;
  const line1Y = footerTopY + Math.round(bottomMargin * 0.44);
  const line2Y = footerTopY + Math.round(bottomMargin * 0.72);
  const textAreaW = Math.max(240, canvasWidth - leftMargin - rightMargin);
  const plateMaxWidth = Math.round(textAreaW * 0.72);

  const plateSummaries = slots
    .map((slot, idx) => {
      const entry = items[slot.sourceIndex];
      if (!entry) return '';
      const resolved = resolvePlateStrings(entry.exifData, recipe);
      const num = String(idx + 1).padStart(2, '0');
      const parts = [resolved.cameraText, resolved.lensText, resolved.exposureLine].filter(Boolean);
      return parts.length ? `${num} · ${parts.join(' · ')}` : `${num} · ${entry.image.name}`;
    })
    .filter(Boolean);

  const combinedMeta = plateSummaries.join('    |    ');
  const leadItem = items[0];
  const leadStrings = leadItem ? resolvePlateStrings(leadItem.exifData, recipe) : null;
  const hasMark = Boolean(recipe.visibleFields.signature && recipe.signatureMarkDataUrl);
  const sigText = recipe.visibleFields.signature ? recipe.signatureText.trim() : '';
  const markSize = Math.max(18, Math.round(bottomMargin * 0.34));
  const emblemItem = recipe.visibleFields.brandEmblem
    ? items.find((entry) => entry.exifData.cameraBody.trim().length > 0)
    : undefined;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
      className="h-full w-full select-none"
      shapeRendering="geometricPrecision"
    >
      <defs>
        {layoutId === 'book-spread' && gutterX !== undefined && (
          <linearGradient id="spread-gutter-shade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palette.isDark ? '#000000' : '#000000'} stopOpacity="0" />
            <stop offset="48%" stopColor={palette.isDark ? '#000000' : '#000000'} stopOpacity="0.06" />
            <stop offset="50%" stopColor={palette.isDark ? '#000000' : '#000000'} stopOpacity="0.11" />
            <stop offset="52%" stopColor={palette.isDark ? '#000000' : '#000000'} stopOpacity="0.05" />
            <stop offset="100%" stopColor={palette.isDark ? '#000000' : '#000000'} stopOpacity="0" />
          </linearGradient>
        )}
      </defs>

      {/* Archival outer paper ground with optional halftone wave & exact photo cutouts */}
      <PaperSurface
        idPrefix="spread"
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        layoutScale={layoutScale}
        palette={palette}
        paperTexture={recipe.paperTexture}
        excludePhoto={excludePhoto}
        cutouts={slots}
      />

      {/* Center book crease in gutter only (never overlaps photo slots) */}
      {layoutId === 'book-spread' && gutterX !== undefined && (
        <g pointerEvents="none">
          <rect
            x={gutterX - Math.round(leftMargin * 0.45)}
            y={0}
            width={Math.round(leftMargin * 0.9)}
            height={canvasHeight}
            fill="url(#spread-gutter-shade)"
          />
          <line
            x1={gutterX}
            y1={0}
            x2={gutterX}
            y2={canvasHeight}
            stroke={palette.rule}
            strokeWidth={strokeW}
            strokeOpacity={0.7}
          />
        </g>
      )}

      {/* Photo slots */}
      {slots.map((slot) => {
        const entry = items[slot.sourceIndex];
        if (!entry) return null;
        const href = entry.image.objectUrl ?? entry.image.persistedSrc ?? entry.image.src;
        return (
          <g key={`${entry.id}-${slot.sourceIndex}`}>
            {!excludePhoto && href && (
              <image
                href={href}
                x={slot.x}
                y={slot.y}
                width={slot.width}
                height={slot.height}
                preserveAspectRatio="xMidYMid meet"
              />
            )}
            <rect
              x={slot.x}
              y={slot.y}
              width={slot.width}
              height={slot.height}
              fill="none"
              stroke={palette.innerBorder}
              strokeWidth={strokeW}
            />
          </g>
        );
      })}

      {/* Hairline rule above footer caption */}
      <line
        x1={leftMargin}
        y1={footerTopY + Math.round(bottomMargin * 0.16)}
        x2={canvasWidth - rightMargin}
        y2={footerTopY + Math.round(bottomMargin * 0.16)}
        stroke={palette.rule}
        strokeWidth={strokeW}
        strokeOpacity={0.55}
      />

      {/* Combined optical catalog caption */}
      {combinedMeta && (
        <text
          x={leftMargin}
          y={line1Y}
          fill={palette.inkPrimary}
          fontFamily={fontStack.mono}
          fontSize={smallSize}
          fontWeight="500"
          letterSpacing="0.03em"
        >
          {truncateText(combinedMeta, maxChars(plateMaxWidth, smallSize))}
        </text>
      )}

      {leadStrings?.captureDateText && (
        <text
          x={leftMargin}
          y={line2Y}
          fill={palette.inkMuted}
          fontFamily={fontStack.mono}
          fontSize={Math.max(9, Math.round(smallSize * 0.9))}
          letterSpacing="0.06em"
        >
          {truncateText(leadStrings.captureDateText, maxChars(plateMaxWidth * 0.6, smallSize))}
        </text>
      )}

      {/* Right plate attribution: custom mark > photographer signature > optical brand emblem */}
      {hasMark && recipe.signatureMarkDataUrl ? (
        <image
          href={recipe.signatureMarkDataUrl}
          x={canvasWidth - rightMargin - markSize * 2.2}
          y={footerTopY + Math.round((bottomMargin - markSize) * 0.5)}
          width={markSize * 2.2}
          height={markSize}
          preserveAspectRatio="xMaxYMid meet"
        />
      ) : sigText ? (
        <text
          x={canvasWidth - rightMargin}
          y={line1Y}
          textAnchor="end"
          fill={palette.inkPrimary}
          fontFamily={fontStack.primary}
          fontSize={fontSize}
          fontWeight="600"
          letterSpacing="0.06em"
        >
          {truncateText(sigText, maxChars(textAreaW * 0.28, fontSize))}
        </text>
      ) : emblemItem ? (
        <OpticalBrandEmblem
          cameraBody={emblemItem.exifData.cameraBody}
          palette={palette}
          x={canvasWidth - rightMargin}
          y={line1Y - Math.round(fontSize * 0.72)}
          height={Math.round(fontSize * 1.1)}
          align="right"
        />
      ) : null}
    </svg>
  );
}
