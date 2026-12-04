import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import type { FrameRenderProps } from './types';

/**
 * Classic heavy-bottom archival instant print frame.
 * Kept strictly orthogonal (0deg rotation) to preserve pixel integrity and zero-shift compare.
 */
export function PolaroidStyleTemplate({
  layout,
  recipe,
  palette,
  fontStack,
  exifData,
  imageHref,
  excludePhoto = false,
  hideFrameForCompare = false,
}: FrameRenderProps) {
  const { canvasWidth, canvasHeight, photoX, photoY, photoWidth, photoHeight, bottomMargin, layoutScale, isPortrait } = layout;
  const plate = resolvePlateStrings(exifData, recipe);

  if (hideFrameForCompare) {
    return (
      <svg width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <image href={imageHref} x={photoX} y={photoY} width={photoWidth} height={photoHeight} preserveAspectRatio="none" />
      </svg>
    );
  }

  const scaleRef = isPortrait ? photoHeight : photoWidth;
  const titleSize = Math.round(Math.max(18, Math.min(scaleRef * 0.025, 42 * layoutScale)));
  const metaSize = Math.round(Math.max(10, Math.min(scaleRef * 0.0125, 20 * layoutScale)));
  const labelSize = Math.round(Math.max(9, Math.min(scaleRef * 0.0095, 15 * layoutScale)));
  const footerTop = photoY + photoHeight;

  const titleText = truncateText(plate.folioTitleText, maxChars(photoWidth * 0.68, titleSize));
  const metaParts = [plate.cameraText, plate.lensText, plate.exposureLine].filter(Boolean);
  const metaText = truncateText(metaParts.join(' · '), maxChars(photoWidth * 0.72, metaSize));
  const dateText = truncateText(plate.captureDateText, maxChars(photoWidth * 0.28, labelSize));
  const markH = Math.round(bottomMargin * 0.26);
  const markW = Math.round(markH * 2.2);

  return (
    <svg width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} fill="none" xmlns="http://www.w3.org/2000/svg">
      {!excludePhoto && <rect width={canvasWidth} height={canvasHeight} fill={palette.paperBg} />}
      {!excludePhoto && (
        <image href={imageHref} x={photoX} y={photoY} width={photoWidth} height={photoHeight} preserveAspectRatio="none" />
      )}
      {excludePhoto && (
        <>
          <rect x={0} y={0} width={canvasWidth} height={photoY} fill={palette.paperBg} />
          <rect x={0} y={photoY + photoHeight} width={canvasWidth} height={canvasHeight - photoY - photoHeight} fill={palette.paperBg} />
          <rect x={0} y={photoY} width={photoX} height={photoHeight} fill={palette.paperBg} />
          <rect x={photoX + photoWidth} y={photoY} width={canvasWidth - photoX - photoWidth} height={photoHeight} fill={palette.paperBg} />
        </>
      )}

      {palette.isDark && plate.hasMark && (
        <defs>
          <filter id="shunyin-invert-pol">
            <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
      )}

      {/* Subtle inner print recessed hairline */}
      <rect x={photoX} y={photoY} width={photoWidth} height={photoHeight} stroke={palette.innerBorder} strokeWidth={Math.max(1.5, layoutScale * 1.5)} />

      {plate.hasMark && recipe.signatureMarkDataUrl ? (
        <image
          href={recipe.signatureMarkDataUrl}
          x={photoX}
          y={footerTop + bottomMargin * 0.24}
          width={markW}
          height={markH}
          preserveAspectRatio="xMinYMid meet"
          filter={palette.isDark ? 'url(#shunyin-invert-pol)' : undefined}
        />
      ) : (
        <>
          {titleText && (
            <text
              x={photoX}
              y={footerTop + bottomMargin * 0.44}
              fill={palette.inkPrimary}
              fontSize={titleSize}
              fontFamily={fontStack.primary}
              fontWeight="500"
            >
              {titleText}
            </text>
          )}
          {plate.hasEmblem && (
            <OpticalBrandEmblem
              cameraBody={exifData.cameraBody}
              palette={palette}
              x={photoX + photoWidth}
              y={footerTop + bottomMargin * 0.31}
              height={Math.round(bottomMargin * 0.16)}
              align="right"
            />
          )}
        </>
      )}

      {metaText && (
        <text
          x={photoX}
          y={footerTop + bottomMargin * 0.7}
          fill={palette.inkSecondary}
          fontSize={metaSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
        >
          {metaText}
        </text>
      )}

      {dateText && (
        <text
          x={photoX + photoWidth}
          y={footerTop + bottomMargin * 0.7}
          fill={palette.inkMuted}
          fontSize={labelSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
          letterSpacing="0.1em"
          textAnchor="end"
        >
          {dateText}
        </text>
      )}
    </svg>
  );
}
