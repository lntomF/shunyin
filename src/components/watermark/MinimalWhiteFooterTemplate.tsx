import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import type { FrameRenderProps } from './types';

export function MinimalWhiteFooterTemplate({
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

  const padX = Math.max(photoX, Math.round(photoWidth * 0.04));
  const footerTop = photoY + photoHeight;
  const footerH = bottomMargin;
  const scaleRef = isPortrait ? photoHeight : photoWidth;

  const cameraSize = Math.round(Math.max(14, Math.min(scaleRef * (isPortrait ? 0.022 : 0.0175), 34 * layoutScale)));
  const detailSize = Math.round(Math.max(11, Math.min(scaleRef * (isPortrait ? 0.015 : 0.0125), 22 * layoutScale)));
  const smallSize = Math.round(Math.max(9, Math.min(scaleRef * (isPortrait ? 0.011 : 0.01), 16 * layoutScale)));

  const leftText = truncateText(plate.cameraText, maxChars(photoWidth * 0.34, cameraSize));
  const rightTop = truncateText(plate.exposureLine, maxChars(photoWidth * 0.42, detailSize));
  const rightBottomParts = [plate.lensText, plate.captureDateText, plate.signatureText].filter(Boolean);
  const rightBottom = truncateText(rightBottomParts.join(' · '), maxChars(photoWidth * 0.56, smallSize));

  const markHeight = Math.round(footerH * 0.34);
  const markWidth = Math.round(markHeight * 2.2);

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
          <filter id="shunyin-invert-mwf">
            <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
      )}

      <rect x={photoX} y={photoY} width={photoWidth} height={photoHeight} stroke={palette.innerBorder} strokeWidth={Math.max(1, layoutScale)} />

      {leftText && (
        <text
          x={padX}
          y={footerTop + footerH * 0.46}
          fill={palette.inkPrimary}
          fontSize={cameraSize}
          fontFamily={fontStack.primary}
          fontWeight="600"
          letterSpacing="-0.01em"
        >
          {leftText}
        </text>
      )}

      {plate.lensText && (
        <text
          x={padX}
          y={footerTop + footerH * 0.68}
          fill={palette.inkSecondary}
          fontSize={smallSize}
          fontFamily={fontStack.primary}
          fontWeight="400"
        >
          {truncateText(plate.lensText, maxChars(photoWidth * 0.42, smallSize))}
        </text>
      )}

      {plate.hasMark && recipe.signatureMarkDataUrl ? (
        <image
          href={recipe.signatureMarkDataUrl}
          x={canvasWidth / 2 - markWidth / 2}
          y={footerTop + footerH * 0.5 - markHeight / 2}
          width={markWidth}
          height={markHeight}
          preserveAspectRatio="xMidYMid meet"
          filter={palette.isDark ? 'url(#shunyin-invert-mwf)' : undefined}
        />
      ) : (
        plate.hasEmblem && (
          <OpticalBrandEmblem
            cameraBody={exifData.cameraBody}
            palette={palette}
            x={canvasWidth / 2}
            y={footerTop + footerH * 0.5 - Math.round(footerH * 0.14)}
            height={Math.round(footerH * 0.28)}
            align="center"
          />
        )
      )}

      {rightTop && (
        <text
          x={canvasWidth - padX}
          y={footerTop + footerH * 0.46}
          fill={palette.inkPrimary}
          fontSize={detailSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          textAnchor="end"
        >
          {rightTop}
        </text>
      )}

      {rightBottom && (
        <text
          x={canvasWidth - padX}
          y={footerTop + footerH * 0.68}
          fill={palette.inkMuted}
          fontSize={smallSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
          textAnchor="end"
        >
          {truncateText([plate.captureDateText, plate.signatureText].filter(Boolean).join(' · '), maxChars(photoWidth * 0.44, smallSize))}
        </text>
      )}
    </svg>
  );
}
