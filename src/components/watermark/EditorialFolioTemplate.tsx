import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import type { FrameRenderProps } from './types';

/**
 * Pure outer-frame Editorial Folio template (replaces legacy MagazineCoverTemplate).
 * Masthead, issue note, and optical plate live strictly in the outer archival paper margin;
 * zero gradient shades or text ever overlap the photograph.
 */
export function EditorialFolioTemplate({
  layout,
  recipe,
  palette,
  fontStack,
  exifData,
  imageHref,
  excludePhoto = false,
  hideFrameForCompare = false,
}: FrameRenderProps) {
  const { canvasWidth, canvasHeight, photoX, photoY, photoWidth, photoHeight, topMargin, bottomMargin, layoutScale, isPortrait } = layout;
  const plate = resolvePlateStrings(exifData, recipe);

  if (hideFrameForCompare) {
    return (
      <svg width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <image href={imageHref} x={photoX} y={photoY} width={photoWidth} height={photoHeight} preserveAspectRatio="none" />
      </svg>
    );
  }

  const scaleRef = isPortrait ? photoHeight : photoWidth;
  const mastheadSize = Math.round(Math.max(18, Math.min(topMargin * 0.42, scaleRef * 0.032)));
  const metaSize = Math.round(Math.max(10, Math.min(bottomMargin * 0.16, scaleRef * 0.013)));
  const microSize = Math.round(Math.max(9, Math.min(topMargin * 0.14, scaleRef * 0.01)));
  const ruleYTop = photoY - Math.round(topMargin * 0.18);
  const ruleYBot = photoY + photoHeight + Math.round(bottomMargin * 0.18);

  const mastheadText = truncateText(plate.folioTitleText.toUpperCase(), maxChars(photoWidth * 0.65, mastheadSize));
  const leftMeta = truncateText([plate.cameraText, plate.lensText].filter(Boolean).join(' · '), maxChars(photoWidth * 0.54, metaSize));
  const rightMeta = truncateText(plate.exposureLine, maxChars(photoWidth * 0.4, metaSize));
  const markH = Math.round(topMargin * 0.34);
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
          <filter id="shunyin-invert-ef">
            <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
      )}

      {/* Top outer margin masthead */}
      {mastheadText && (
        <text
          x={photoX}
          y={photoY - topMargin * 0.34}
          fill={palette.inkPrimary}
          fontSize={mastheadSize}
          fontFamily={fontStack.primary}
          fontWeight="600"
          letterSpacing="0.06em"
        >
          {mastheadText}
        </text>
      )}

      {plate.captureDateText && (
        <text
          x={photoX + photoWidth}
          y={photoY - topMargin * 0.36}
          fill={palette.inkMuted}
          fontSize={microSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
          letterSpacing="0.1em"
          textAnchor="end"
        >
          {plate.captureDateText}
        </text>
      )}

      {plate.hasMark && recipe.signatureMarkDataUrl && !mastheadText && (
        <image
          href={recipe.signatureMarkDataUrl}
          x={photoX}
          y={photoY - topMargin * 0.34 - markH * 0.8}
          width={markW}
          height={markH}
          preserveAspectRatio="xMinYMid meet"
          filter={palette.isDark ? 'url(#shunyin-invert-ef)' : undefined}
        />
      )}

      <line x1={photoX} y1={ruleYTop} x2={photoX + photoWidth} y2={ruleYTop} stroke={palette.rule} strokeWidth={Math.max(1, layoutScale)} />
      <rect x={photoX} y={photoY} width={photoWidth} height={photoHeight} stroke={palette.innerBorder} strokeWidth={Math.max(1, layoutScale)} />
      <line x1={photoX} y1={ruleYBot} x2={photoX + photoWidth} y2={ruleYBot} stroke={palette.rule} strokeWidth={Math.max(1, layoutScale)} />

      {/* Bottom outer margin optical caption */}
      {leftMeta && (
        <text
          x={photoX}
          y={ruleYBot + metaSize * 1.6}
          fill={palette.inkPrimary}
          fontSize={metaSize}
          fontFamily={fontStack.primary}
          fontWeight="500"
        >
          {leftMeta}
        </text>
      )}

      {rightMeta && (
        <text
          x={photoX + photoWidth}
          y={ruleYBot + metaSize * 1.6}
          fill={palette.inkSecondary}
          fontSize={metaSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          textAnchor="end"
        >
          {rightMeta}
        </text>
      )}

      {plate.signatureText ? (
        <text
          x={photoX}
          y={ruleYBot + metaSize * 3.1}
          fill={palette.inkMuted}
          fontSize={microSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
          letterSpacing="0.12em"
        >
          {truncateText(plate.signatureText.toUpperCase(), maxChars(photoWidth * 0.5, microSize))}
        </text>
      ) : (
        plate.hasEmblem && (
          <OpticalBrandEmblem
            cameraBody={exifData.cameraBody}
            palette={palette}
            x={photoX}
            y={ruleYBot + metaSize * 2.1}
            height={Math.round(metaSize * 1.45)}
            align="left"
          />
        )
      )}
    </svg>
  );
}
