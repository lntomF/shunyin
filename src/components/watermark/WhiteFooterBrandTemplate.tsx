import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import type { FrameRenderProps } from './types';

export function WhiteFooterBrandTemplate({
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

  const padX = Math.max(photoX, Math.round(photoWidth * 0.045));
  const scaleRef = isPortrait ? photoHeight : photoWidth;
  const labelSize = Math.round(Math.max(8, Math.min(scaleRef * 0.0085, 13 * layoutScale)));
  const centerSize = Math.round(Math.max(16, Math.min(scaleRef * (isPortrait ? 0.025 : 0.022), 38 * layoutScale)));
  const metaSize = Math.round(Math.max(10, Math.min(scaleRef * (isPortrait ? 0.014 : 0.012), 20 * layoutScale)));

  const footerTop = photoY + photoHeight;
  const centerY = footerTop + bottomMargin * 0.56;
  const markH = Math.round(bottomMargin * 0.36);
  const markW = Math.round(markH * 2.4);

  const cameraText = truncateText(plate.cameraText, maxChars(photoWidth * 0.3, metaSize));
  const lensText = truncateText(plate.lensText, maxChars(photoWidth * 0.3, labelSize));
  const centerLabel = truncateText(plate.signatureText || plate.folioTitleText, maxChars(photoWidth * 0.32, centerSize));
  const expText = truncateText(plate.exposureLine, maxChars(photoWidth * 0.28, metaSize));
  const dateText = truncateText(plate.captureDateText, maxChars(photoWidth * 0.28, labelSize));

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
          <filter id="shunyin-invert-wfb">
            <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
      )}

      <rect x={photoX} y={photoY} width={photoWidth} height={photoHeight} stroke={palette.innerBorder} strokeWidth={Math.max(1, layoutScale)} />

      {/* Left Column: Optical System */}
      {cameraText && (
        <text
          x={padX}
          y={footerTop + bottomMargin * 0.34}
          fill={palette.inkMuted}
          fontSize={labelSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          letterSpacing="0.14em"
        >
          CAMERA
        </text>
      )}
      {cameraText && (
        <text
          x={padX}
          y={centerY}
          fill={palette.inkPrimary}
          fontSize={metaSize}
          fontFamily={fontStack.primary}
          fontWeight="600"
        >
          {cameraText}
        </text>
      )}
      {lensText && (
        <text
          x={padX}
          y={footerTop + bottomMargin * 0.76}
          fill={palette.inkSecondary}
          fontSize={labelSize}
          fontFamily={fontStack.primary}
          fontWeight="400"
        >
          {lensText}
        </text>
      )}

      {/* Center Column: Photographer Signature or Mark (never forced brand) */}
      {plate.hasMark && recipe.signatureMarkDataUrl ? (
        <image
          href={recipe.signatureMarkDataUrl}
          x={canvasWidth / 2 - markW / 2}
          y={footerTop + bottomMargin * 0.5 - markH / 2}
          width={markW}
          height={markH}
          preserveAspectRatio="xMidYMid meet"
          filter={palette.isDark ? 'url(#shunyin-invert-wfb)' : undefined}
        />
      ) : plate.hasEmblem && !plate.signatureText ? (
        <OpticalBrandEmblem
          cameraBody={exifData.cameraBody}
          palette={palette}
          x={canvasWidth / 2}
          y={footerTop + bottomMargin * 0.5 - Math.round(bottomMargin * 0.16)}
          height={Math.round(bottomMargin * 0.32)}
          align="center"
        />
      ) : (
        centerLabel && (
          <text
            x={canvasWidth / 2}
            y={footerTop + bottomMargin * 0.6}
            fill={palette.inkPrimary}
            fontSize={centerSize}
            fontFamily={fontStack.primary}
            fontWeight="600"
            letterSpacing="0.04em"
            textAnchor="middle"
          >
            {centerLabel}
          </text>
        )
      )}

      {/* Right Column: Exposure & Date */}
      {expText && (
        <text
          x={canvasWidth - padX}
          y={footerTop + bottomMargin * 0.34}
          fill={palette.inkMuted}
          fontSize={labelSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          letterSpacing="0.14em"
          textAnchor="end"
        >
          EXPOSURE
        </text>
      )}
      {expText && (
        <text
          x={canvasWidth - padX}
          y={centerY}
          fill={palette.inkPrimary}
          fontSize={metaSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          textAnchor="end"
        >
          {expText}
        </text>
      )}
      {dateText && (
        <text
          x={canvasWidth - padX}
          y={footerTop + bottomMargin * 0.76}
          fill={palette.inkMuted}
          fontSize={labelSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
          textAnchor="end"
        >
          {dateText}
        </text>
      )}
    </svg>
  );
}
