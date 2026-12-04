import { OpticalBrandEmblem } from './brandEmblems';
import { maxChars, resolvePlateStrings, truncateText } from './frameHelpers';
import type { FrameRenderProps } from './types';

export function FilmBorderTemplate({
  layout,
  recipe,
  palette,
  fontStack,
  exifData,
  imageHref,
  excludePhoto = false,
  hideFrameForCompare = false,
}: FrameRenderProps) {
  const { canvasWidth, canvasHeight, photoX, photoY, photoWidth, photoHeight, leftMargin, rightMargin, bottomMargin, layoutScale, isPortrait } = layout;
  const plate = resolvePlateStrings(exifData, recipe);

  if (hideFrameForCompare) {
    return (
      <svg width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <image href={imageHref} x={photoX} y={photoY} width={photoWidth} height={photoHeight} preserveAspectRatio="none" />
      </svg>
    );
  }

  const holeCount = Math.max(5, Math.min(11, Math.floor(photoHeight / 120)));
  const minSide = Math.min(leftMargin, rightMargin);
  const holeWidth = Math.max(10, Math.round(minSide * 0.28));
  const holeHeight = Math.max(24, Math.min(Math.round(photoHeight * 0.052), Math.round(54 * layoutScale)));
  const holeGap = photoHeight / holeCount;
  const leftHoleX = photoX - minSide * 0.62;
  const rightHoleX = photoX + photoWidth + minSide * 0.34;
  const holeFill = palette.isDark ? '#2B2B2E' : '#DDD7CB';

  const scaleRef = isPortrait ? photoHeight : photoWidth;
  const labelSize = Math.round(Math.max(9, Math.min(scaleRef * 0.0095, 15 * layoutScale)));
  const mainSize = Math.round(Math.max(14, Math.min(scaleRef * 0.019, 32 * layoutScale)));
  const metaSize = Math.round(Math.max(11, Math.min(scaleRef * 0.013, 21 * layoutScale)));
  const captionTop = photoY + photoHeight + bottomMargin * 0.3;

  const cameraText = truncateText(plate.cameraText, maxChars(photoWidth * 0.45, mainSize));
  const lensText = truncateText(plate.lensText, maxChars(photoWidth * 0.45, metaSize));
  const expText = truncateText(plate.exposureLine, maxChars(photoWidth * 0.4, metaSize));
  const rightSubText = truncateText([plate.captureDateText, plate.signatureText].filter(Boolean).join(' · '), maxChars(photoWidth * 0.42, labelSize));
  const markH = Math.round(bottomMargin * 0.28);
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
          <filter id="shunyin-invert-fb">
            <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
      )}

      {Array.from({ length: holeCount }).map((_, index) => {
        const holeY = photoY + index * holeGap + (holeGap - holeHeight) / 2;
        return (
          <g key={index}>
            <rect x={leftHoleX} y={holeY} width={holeWidth} height={holeHeight} rx={holeWidth * 0.26} fill={holeFill} />
            <rect x={rightHoleX} y={holeY} width={holeWidth} height={holeHeight} rx={holeWidth * 0.26} fill={holeFill} />
          </g>
        );
      })}

      <rect x={photoX} y={photoY} width={photoWidth} height={photoHeight} stroke={palette.innerBorder} strokeWidth={Math.max(1.5, layoutScale * 1.5)} />

      {cameraText && (
        <text
          x={photoX}
          y={captionTop + mainSize * 0.9}
          fill={palette.inkPrimary}
          fontSize={mainSize}
          fontFamily={fontStack.primary}
          fontWeight="600"
        >
          {cameraText}
        </text>
      )}

      {lensText && (
        <text
          x={photoX}
          y={captionTop + mainSize * 0.9 + metaSize * 1.45}
          fill={palette.inkSecondary}
          fontSize={metaSize}
          fontFamily={fontStack.primary}
          fontWeight="400"
        >
          {lensText}
        </text>
      )}

      {plate.hasMark && recipe.signatureMarkDataUrl ? (
        <image
          href={recipe.signatureMarkDataUrl}
          x={canvasWidth / 2 - markW / 2}
          y={captionTop + mainSize * 0.4}
          width={markW}
          height={markH}
          preserveAspectRatio="xMidYMid meet"
          filter={palette.isDark ? 'url(#shunyin-invert-fb)' : undefined}
        />
      ) : (
        plate.hasEmblem && (
          <OpticalBrandEmblem
            cameraBody={exifData.cameraBody}
            palette={palette}
            x={canvasWidth / 2}
            y={captionTop + mainSize * 0.35}
            height={Math.round(bottomMargin * 0.24)}
            align="center"
          />
        )
      )}

      {expText && (
        <text
          x={photoX + photoWidth}
          y={captionTop + mainSize * 0.9}
          fill={palette.inkPrimary}
          fontSize={metaSize}
          fontFamily={fontStack.mono}
          fontWeight="500"
          textAnchor="end"
        >
          {expText}
        </text>
      )}

      {rightSubText && (
        <text
          x={photoX + photoWidth}
          y={captionTop + mainSize * 0.9 + metaSize * 1.45}
          fill={palette.inkMuted}
          fontSize={labelSize}
          fontFamily={fontStack.mono}
          fontWeight="400"
          letterSpacing="0.08em"
          textAnchor="end"
        >
          {rightSubText}
        </text>
      )}
    </svg>
  );
}
