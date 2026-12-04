import type { ExifData, FramingRecipe } from '../../types/app';
import type { PaperPalette } from '../../data/mockData';
import type { FrameLayoutGeometry } from '../../utils/framingLayout';

export interface FrameRenderProps {
  layout: FrameLayoutGeometry;
  recipe: FramingRecipe;
  palette: PaperPalette;
  fontStack: { primary: string; mono: string };
  exifData: ExifData;
  imageHref: string;
  excludePhoto?: boolean;
  hideFrameForCompare?: boolean;
}
