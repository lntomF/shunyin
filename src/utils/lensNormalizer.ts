/**
 * Normalizes noisy manufacturer EXIF lens strings into clean editorial optical typography.
 * Example: "FE 35mm F1.4 GM (SEL35F14GM)" -> "FE 35mm f/1.4 GM"
 */
export function normalizeLensModel(raw?: string): string {
  if (!raw) return '';
  let text = raw.trim();
  if (!text) return '';

  // Strip trailing manufacturer SKU codes in parentheses like (SEL35F14GM) or (12345)
  text = text.replace(/\s*\([A-Z0-9-]{4,}\)\s*$/i, '').trim();

  // Strip redundant leading brand prefixes when duplicated or noisy
  text = text.replace(/^(SONY|NIKON|CANON|FUJIFILM|LEICA)\s+\1\s+/i, '$1 ');

  // Normalize aperture notation: F1.4 / F/1.4 / F2.0 / f2.8 -> f/1.4, f/2, f/2.8
  text = text.replace(/\b[Ff]\/?(\d+(?:\.\d+)?)(?=\s|$|-)/g, (_, num: string) => {
    const cleaned = num.endsWith('.0') ? num.slice(0, -2) : num;
    return `f/${cleaned}`;
  });

  // Normalize focal range spacing: "24 - 70 mm" -> "24-70mm"
  text = text.replace(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*mm/gi, '$1-$2mm');
  text = text.replace(/(\d+(?:\.\d+)?)\s+mm\b/gi, '$1mm');

  return text.replace(/\s+/g, ' ').trim();
}
