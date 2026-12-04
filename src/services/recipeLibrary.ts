import { DEFAULT_FRAMING_RECIPE, PAPER_TONES, styleTemplates } from '../data/mockData';
import type { FramingRecipe, SavedRecipe, StyleId } from '../types/app';
import { sanitizeFileName } from '../utils/format';

export const RECIPES_STORAGE_KEY = 'shunyin.recipes.v1';
const RECIPE_FILE_SCHEMA = 'shunyin.recipe.v1';

const VALID_ASPECTS = new Set([
  'original',
  '3:4',
  '4:5',
  '1:1',
  '16:9',
  'a4',
  'a3',
  '8x10',
  '4x6',
]);
const VALID_BIASES = new Set(['center', 'gallery']);
const VALID_MARGINS = new Set(['compact', 'standard', 'gallery']);
const VALID_FONTS = new Set(['sans', 'serif', 'mono']);
const VALID_TEXTURES = new Set(['solid', 'halftone-fine', 'halftone-wave']);

export function sanitizeFramingRecipe(raw: unknown): FramingRecipe {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawStyle = typeof input.styleId === 'string' ? input.styleId : '';
  const styleId: StyleId = styleTemplates.some((t) => t.id === rawStyle)
    ? (rawStyle as StyleId)
    : DEFAULT_FRAMING_RECIPE.styleId;

  const rawAspect = typeof input.aspectRatio === 'string' && VALID_ASPECTS.has(input.aspectRatio)
    ? (input.aspectRatio as FramingRecipe['aspectRatio'])
    : DEFAULT_FRAMING_RECIPE.aspectRatio;

  const rawBias = typeof input.verticalBias === 'string' && VALID_BIASES.has(input.verticalBias)
    ? (input.verticalBias as FramingRecipe['verticalBias'])
    : DEFAULT_FRAMING_RECIPE.verticalBias;

  const rawMargin = typeof input.marginScale === 'string' && VALID_MARGINS.has(input.marginScale)
    ? (input.marginScale as FramingRecipe['marginScale'])
    : DEFAULT_FRAMING_RECIPE.marginScale;

  const rawPaper = typeof input.paperTone === 'string' && input.paperTone in PAPER_TONES
    ? (input.paperTone as FramingRecipe['paperTone'])
    : DEFAULT_FRAMING_RECIPE.paperTone;

  const rawFont = typeof input.fontFamily === 'string' && VALID_FONTS.has(input.fontFamily)
    ? (input.fontFamily as FramingRecipe['fontFamily'])
    : DEFAULT_FRAMING_RECIPE.fontFamily;

  const rawTexture =
    typeof input.paperTexture === 'string' && VALID_TEXTURES.has(input.paperTexture)
      ? (input.paperTexture as FramingRecipe['paperTexture'])
      : DEFAULT_FRAMING_RECIPE.paperTexture;

  const rawVisible = (input.visibleFields && typeof input.visibleFields === 'object'
    ? input.visibleFields
    : {}) as Record<string, unknown>;

  const boolField = (k: keyof FramingRecipe['visibleFields']) =>
    typeof rawVisible[k] === 'boolean'
      ? (rawVisible[k] as boolean)
      : DEFAULT_FRAMING_RECIPE.visibleFields[k];

  const signatureText =
    typeof input.signatureText === 'string' ? input.signatureText.slice(0, 80) : '';

  const rawMark = typeof input.signatureMarkDataUrl === 'string' ? input.signatureMarkDataUrl : undefined;
  const safeMark =
    rawMark && /^data:image\/(?:png|svg\+xml);base64,/i.test(rawMark) && rawMark.length < 250_000
      ? rawMark
      : undefined;

  return {
    styleId,
    aspectRatio: rawAspect,
    verticalBias: rawBias,
    marginScale: rawMargin,
    paperTone: rawPaper,
    paperTexture: rawTexture,
    fontFamily: rawFont,
    visibleFields: {
      cameraBody: boolField('cameraBody'),
      lens: boolField('lens'),
      focalLength: boolField('focalLength'),
      exposure: boolField('exposure'),
      captureDate: boolField('captureDate'),
      signature: boolField('signature'),
      brandEmblem: boolField('brandEmblem'),
    },
    signatureText,
    signatureMarkDataUrl: safeMark,
  };
}

export function loadSavedRecipes(): SavedRecipe[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECIPES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item, idx) => ({
        id: typeof item.id === 'string' ? item.id : `recipe-${idx}`,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 40) : 'Untitled Recipe',
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        recipe: sanitizeFramingRecipe(item.recipe),
      }));
  } catch {
    return [];
  }
}

export function persistSavedRecipes(recipes: SavedRecipe[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECIPES_STORAGE_KEY, JSON.stringify(recipes));
  } catch {
    // Ignore quota failure
  }
}

export function serializeRecipeFile(saved: SavedRecipe): string {
  return JSON.stringify(
    {
      schema: RECIPE_FILE_SCHEMA,
      name: saved.name,
      createdAt: saved.createdAt,
      recipe: saved.recipe,
    },
    null,
    2,
  );
}

export function exportRecipeToFile(saved: SavedRecipe) {
  const json = serializeRecipeFile(saved);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFileName(saved.name)}.shunyin.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportedRecipeJson(rawText: string): SavedRecipe {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid recipe file.');
  }
  if (parsed.schema !== RECIPE_FILE_SCHEMA || !parsed.recipe || typeof parsed.recipe !== 'object') {
    throw new Error('Unsupported recipe schema.');
  }

  const name =
    typeof parsed.name === 'string' && parsed.name.trim()
      ? parsed.name.trim().slice(0, 40)
      : 'Imported Recipe';

  return {
    id: `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    createdAt: new Date().toISOString(),
    recipe: sanitizeFramingRecipe(parsed.recipe),
  };
}
