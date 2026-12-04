import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import type { FrameRenderProps } from './types';

/**
 * Museum-weighted archival gallery mat card.
 * Pure neutral mat board with crisp bevel rule and centered gallery plate.
 */
export function PortraitGalleryCardTemplate({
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
  const titleSize = Math.round(Math.max(15, Math.min(scaleRef * (isPortrait ? 0.022 : 0.019), 34 * layoutScale)));
  const metaSize = Math.round(Math.max(11, Math.min(scaleRef * (isPortrait ? 0.014 : 0.0125), 21 * layoutScale)));
  const labelSize = Math.round(Math.max(9, Math.min(scaleRef * (isPortrait ? 0.01 : 0.009), 15 * layoutScale)));
  const footerTop = photoY + photoHeight;

  const titleText = truncateText(plate.cameraText, maxChars(photoWidth * 0.72, titleSize));
  const midParts = [plate.lensText, plate.exposureLine].filter(Boolean);
  const midText = truncateText(midParts.join(' · '), maxChars(photoWidth * 0.82, metaSize));
  const botParts = [plate.signatureText, plate.captureDateText].filter(Boolean);
  const botText = truncateText(botParts.join(' · '), maxChars(photoWidth * 0.76, labelSize));
  const markH = Math.round(bottomMargin * 0.22);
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
          <filter id="shunyin-invert-pgc">
            <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
      )}

      {/* Museum mat bevel window */}
      <rect x={photoX} y={photoY} width={photoWidth} height={photoHeight} stroke={palette.innerBorder} strokeWidth={Math.max(1.5, layoutScale * 1.5)} />

      {titleText && (
        <text
          x={canvasWidth / 2}
          y={footerTop + bottomMargin * 0.34}
          fill={palette.inkPrimary}
          fontSize={titleSize}
          fontFamily={fontStack.primary}
          fontWeight="600"
          textAnchor="middle"
        >
          {titleText}
        </text>
      )}

      {midText && (
        <text
          x={canvasWidth / 2}
          y={footerTop + bottomMargin * 0.56}
          fill={palette.inkSecondary}
          fontSize={metaSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
          textAnchor="middle"
        >
          {midText}
        </text>
      )}

      {plate.hasMark && recipe.signatureMarkDataUrl ? (
        <image
          href={recipe.signatureMarkDataUrl}
          x={canvasWidth / 2 - markW / 2}
          y={footerTop + bottomMargin * 0.72}
          width={markW}
          height={markH}
          preserveAspectRatio="xMidYMid meet"
          filter={palette.isDark ? 'url(#shunyin-invert-pgc)' : undefined}
        />
      ) : (
        <>
          {botText && (
            <text
              x={canvasWidth / 2}
              y={footerTop + bottomMargin * 0.76}
              fill={palette.inkMuted}
              fontSize={labelSize}
              fontFamily={fontStack.mono}
              fontWeight="400"
              letterSpacing="0.08em"
              textAnchor="middle"
            >
              {botText}
            </text>
          )}
          {!botText && plate.hasEmblem && (
            <OpticalBrandEmblem
              cameraBody={exifData.cameraBody}
              palette={palette}
              x={canvasWidth / 2}
              y={footerTop + bottomMargin * 0.7}
              height={Math.round(bottomMargin * 0.18)}
              align="center"
            />
          )}
        </>
      )}
    </svg>
  );
}
