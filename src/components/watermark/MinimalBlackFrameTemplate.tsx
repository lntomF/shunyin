import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import type { FrameRenderProps } from './types';

/**
 * Darkroom Surround Frame — clean inset hairline with compact three-point footer.
 * Adapts to any selected neutral paper tone while favoring high-contrast darkroom aesthetics.
 */
export function MinimalBlackFrameTemplate({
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
  const labelSize = Math.round(Math.max(8, Math.min(scaleRef * 0.009, 14 * layoutScale)));
  const metaSize = Math.round(Math.max(11, Math.min(scaleRef * 0.013, 20 * layoutScale)));
  const sigSize = Math.round(Math.max(14, Math.min(scaleRef * 0.02, 32 * layoutScale)));

  const footerTop = photoY + photoHeight;
  const cameraText = truncateText([plate.cameraText, plate.lensText].filter(Boolean).join(' · '), maxChars(photoWidth * 0.42, metaSize));
  const expText = truncateText(plate.exposureLine, maxChars(photoWidth * 0.34, metaSize));
  const dateText = truncateText(plate.captureDateText, maxChars(photoWidth * 0.3, labelSize));
  const sigText = truncateText(plate.signatureText, maxChars(photoWidth * 0.28, sigSize));
  const markH = Math.round(bottomMargin * 0.32);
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
          <filter id="shunyin-invert-mbf">
            <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
      )}

      <rect x={photoX} y={photoY} width={photoWidth} height={photoHeight} stroke={palette.innerBorder} strokeWidth={Math.max(1, layoutScale)} />

      {dateText && (
        <text
          x={photoX}
          y={footerTop + bottomMargin * 0.36}
          fill={palette.inkMuted}
          fontSize={labelSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          letterSpacing="0.14em"
        >
          {dateText}
        </text>
      )}

      {cameraText && (
        <text
          x={photoX}
          y={footerTop + bottomMargin * 0.64}
          fill={palette.inkPrimary}
          fontSize={metaSize}
          fontFamily={fontStack.primary}
          fontWeight="500"
        >
          {cameraText}
        </text>
      )}

      {plate.hasMark && recipe.signatureMarkDataUrl ? (
        <image
          href={recipe.signatureMarkDataUrl}
          x={canvasWidth / 2 - markW / 2}
          y={footerTop + bottomMargin * 0.56 - markH / 2}
          width={markW}
          height={markH}
          preserveAspectRatio="xMidYMid meet"
          filter={palette.isDark ? 'url(#shunyin-invert-mbf)' : undefined}
        />
      ) : plate.hasEmblem && !sigText ? (
        <OpticalBrandEmblem
          cameraBody={exifData.cameraBody}
          palette={palette}
          x={canvasWidth / 2}
          y={footerTop + bottomMargin * 0.56 - Math.round(bottomMargin * 0.14)}
          height={Math.round(bottomMargin * 0.28)}
          align="center"
        />
      ) : (
        sigText && (
          <text
            x={canvasWidth / 2}
            y={footerTop + bottomMargin * 0.62}
            fill={palette.inkPrimary}
            fontSize={sigSize}
            fontFamily={fontStack.primary}
            fontWeight="600"
            letterSpacing="0.06em"
            textAnchor="middle"
          >
            {sigText}
          </text>
        )
      )}

      {expText && (
        <text
          x={photoX + photoWidth}
          y={footerTop + bottomMargin * 0.64}
          fill={palette.inkPrimary}
          fontSize={metaSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          textAnchor="end"
        >
          {expText}
        </text>
      )}
    </svg>
  );
}
