import {
  BookmarkPlus,
  ChevronDown,
  ChevronRight,
  Download,
  FileUp,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { PAPER_TONES, styleTemplates } from '../../data/mockData';
import type { Dictionary } from '../../i18n/translations';
import type {
  AspectRatioPreset,
  ExifData,
  FramingRecipe,
  PaperTexture,
  PaperTone,
  SavedRecipe,
  WorkspaceItem,
} from '../../types/app';
import { NotchTrack, SegmentedDetent, StrokeCheckRow } from '../ui/TactileControls';
import { TemplateSwatches } from './TemplateSwatches';

interface InspectorPanelProps {
  dict: Dictionary;
  item: WorkspaceItem;
  savedRecipes: SavedRecipe[];
  onUpdateRecipe: (patch: Partial<FramingRecipe>) => void;
  onApplySavedRecipe: (recipe: FramingRecipe) => void;
  onSaveCurrentRecipe: (name: string) => void;
  onDeleteSavedRecipe: (id: string) => void;
  onImportRecipeFile: (file: File) => void;
  onExportSavedRecipe: (saved: SavedRecipe) => void;
  onChangeExif: <K extends keyof ExifData>(field: K, value: ExifData[K]) => void;
}

const ASPECT_OPTIONS: Array<{ value: AspectRatioPreset; labelKey?: keyof Dictionary; raw?: string }> = [
  { value: 'original', labelKey: 'aspectOriginal' },
  { value: '3:4', raw: '3:4' },
  { value: '4:5', raw: '4:5' },
  { value: '1:1', raw: '1:1' },
  { value: '16:9', raw: '16:9' },
];

const PRINT_ASPECT_OPTIONS: Array<{ value: AspectRatioPreset; raw: string }> = [
  { value: 'a4', raw: 'A4' },
  { value: 'a3', raw: 'A3' },
  { value: '8x10', raw: '8×10"' },
  { value: '4x6', raw: '4×6"' },
];

const NEUTRAL_PAPER_ORDER: Array<{ id: PaperTone; labelKey: keyof Dictionary }> = [
  { id: 'pure-white', labelKey: 'tonePureWhite' },
  { id: 'warm-cotton', labelKey: 'toneWarmCotton' },
  { id: 'cool-gray', labelKey: 'toneCoolGray' },
  { id: 'deep-charcoal', labelKey: 'toneDeepCharcoal' },
  { id: 'obsidian', labelKey: 'toneObsidian' },
];

const HALFTONE_PAPER_ORDER: Array<{ id: PaperTone; labelKey: keyof Dictionary }> = [
  { id: 'ember-halftone', labelKey: 'toneEmber' },
  { id: 'sage-screen', labelKey: 'toneSage' },
  { id: 'indigo-grid', labelKey: 'toneIndigo' },
  { id: 'mono-plus', labelKey: 'toneMonoPlus' },
  { id: 'rose-ring', labelKey: 'toneRose' },
  { id: 'ocean-dither', labelKey: 'toneOcean' },
  { id: 'sunset-diamond', labelKey: 'toneSunset' },
  { id: 'night-halftone', labelKey: 'toneNight' },
  { id: 'moss-triangle', labelKey: 'toneMoss' },
];

const ALL_PAPER_ORDER = [...NEUTRAL_PAPER_ORDER, ...HALFTONE_PAPER_ORDER];

export function InspectorPanel({
  dict,
  item,
  savedRecipes,
  onUpdateRecipe,
  onApplySavedRecipe,
  onSaveCurrentRecipe,
  onDeleteSavedRecipe,
  onImportRecipeFile,
  onExportSavedRecipe,
  onChangeExif,
}: InspectorPanelProps) {
  const { recipe, exifData } = item;
  const [exifOpen, setExifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [savingRecipe, setSavingRecipe] = useState(false);
  const [recipeNameInput, setRecipeNameInput] = useState('');
  const markInputRef = useRef<HTMLInputElement>(null);
  const recipeFileInputRef = useRef<HTMLInputElement>(null);

  const handleMarkUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateRecipe({
          signatureMarkDataUrl: reader.result,
          visibleFields: { ...recipe.visibleFields, signature: true },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmSaveRecipe = () => {
    const trimmed = recipeNameInput.trim();
    if (!trimmed) return;
    onSaveCurrentRecipe(trimmed);
    setRecipeNameInput('');
    setSavingRecipe(false);
  };

  const content = (
    <div className="space-y-5 p-3.5">
      {/* 0. Personal Saved Recipes Library */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
            {dict.savedRecipesTitle}
          </span>
          <div className="flex items-center gap-1">
            <input
              ref={recipeFileInputRef}
              type="file"
              accept=".json,.shunyin.json,application/json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportRecipeFile(file);
                if (recipeFileInputRef.current) recipeFileInputRef.current.value = '';
              }}
            />
            <button
              type="button"
              title={dict.importRecipeAction}
              onClick={() => recipeFileInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
            >
              <FileUp size={10} />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={() => setSavingRecipe((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] detent-transition detent-press hover:border-[var(--border-active)]"
            >
              <BookmarkPlus size={10} />
              <span>{dict.saveRecipeAction}</span>
            </button>
          </div>
        </div>

        {savingRecipe && (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={recipeNameInput}
              autoFocus
              placeholder={dict.saveRecipePlaceholder}
              onChange={(e) => setRecipeNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmSaveRecipe();
                if (e.key === 'Escape') setSavingRecipe(false);
              }}
              className="min-w-0 flex-1 rounded-md border border-[var(--border-active)] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleConfirmSaveRecipe}
              className="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium detent-press"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
            >
              {dict.saveRecipeAction}
            </button>
          </div>
        )}

        {savedRecipes.length === 0 ? (
          <div className="rounded-md border border-dashed border-[var(--border-hairline)] px-2.5 py-1.5 text-[10px] text-[var(--text-muted)]">
            {dict.noSavedRecipes}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {savedRecipes.map((saved) => (
              <div
                key={saved.id}
                className="group inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] pl-2 pr-1 py-1 text-[11px] detent-transition hover:border-[var(--border-active)]"
              >
                <button
                  type="button"
                  onClick={() => onApplySavedRecipe(saved.recipe)}
                  className="max-w-[140px] cursor-pointer truncate font-medium text-[var(--text-primary)]"
                >
                  {saved.name}
                </button>
                <button
                  type="button"
                  title={dict.exportRecipeTitle}
                  onClick={() => onExportSavedRecipe(saved)}
                  className="cursor-pointer rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Download size={10} />
                </button>
                <button
                  type="button"
                  title={dict.deleteRecipeTitle}
                  onClick={() => onDeleteSavedRecipe(saved.id)}
                  className="cursor-pointer rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--accent-shutter)]"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="h-[1px] bg-[var(--border-hairline)]" />

      {/* 1. Zero-Crop Aspect Ratio Adaptation */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
            {dict.inspectorAspect}
          </span>
          {recipe.aspectRatio !== 'original' && (
            <SegmentedDetent
              layoutId="vertical-bias-pill"
              size="xs"
              value={recipe.verticalBias}
              onChange={(verticalBias) => onUpdateRecipe({ verticalBias })}
              options={[
                { value: 'center', label: dict.biasCenter },
                { value: 'gallery', label: dict.biasGallery },
              ]}
            />
          )}
        </div>

        <div className="grid grid-cols-5 gap-1">
          {ASPECT_OPTIONS.map((opt) => {
            const active = recipe.aspectRatio === opt.value;
            const label = opt.labelKey ? String(dict[opt.labelKey]) : opt.raw ?? opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateRecipe({ aspectRatio: opt.value })}
                className="cursor-pointer rounded-md border py-1.5 text-center font-mono-ui text-[10px] font-medium detent-transition detent-press"
                style={{
                  borderColor: active ? 'var(--border-active)' : 'var(--border-hairline)',
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-input)',
                  color: active ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Fine-Art Print Paper Ratios (Zero-Crop Auto-Oriented) */}
        <div className="space-y-1 pt-0.5">
          <span className="block font-mono-ui text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {dict.printPaperLabel}
          </span>
          <div className="grid grid-cols-4 gap-1">
            {PRINT_ASPECT_OPTIONS.map((opt) => {
              const active = recipe.aspectRatio === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateRecipe({ aspectRatio: opt.value })}
                  className="cursor-pointer rounded-md border py-1 text-center font-mono-ui text-[10px] font-medium detent-transition detent-press"
                  style={{
                    borderColor: active ? 'var(--border-active)' : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-input)',
                    color: active ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {opt.raw}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="h-[1px] bg-[var(--border-hairline)]" />

      {/* 2. 7 Pure Outer-Frame Style Swatches */}
      <section className="space-y-2">
        <div className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
          {dict.inspectorTemplates}
        </div>
        <TemplateSwatches
          dict={dict}
          templates={styleTemplates}
          selectedId={recipe.styleId}
          onSelect={(styleId) => onUpdateRecipe({ styleId })}
        />
      </section>

      <div className="h-[1px] bg-[var(--border-hairline)]" />

      {/* 3. Five Atomic Framing Recipe Controls (Strictly Capped) */}
      <section className="space-y-3.5">
        <div className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
          {dict.inspectorRecipe}
        </div>

        {/* Control 1: Margin Scale */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">{dict.recipeMargin}</div>
          <NotchTrack
            layoutId="margin-notch-pill"
            value={recipe.marginScale}
            onChange={(marginScale) => onUpdateRecipe({ marginScale })}
            stops={[
              { value: 'compact', label: dict.marginCompact },
              { value: 'standard', label: dict.marginStandard },
              { value: 'gallery', label: dict.marginGallery },
            ]}
          />
        </div>

        {/* Control 2: Archival Neutral + 9 Halftone Color Lab Paper Tones & Dot Texture */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">{dict.recipePaperTone}</span>
            <span className="font-mono-ui text-[10px] text-[var(--text-muted)]">
              {String(dict[ALL_PAPER_ORDER.find((t) => t.id === recipe.paperTone)?.labelKey ?? 'toneWarmCotton'])}
            </span>
          </div>

          <div className="space-y-1">
            <span className="block font-mono-ui text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {dict.paperGroupNeutral}
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {NEUTRAL_PAPER_ORDER.map((tone) => {
                const palette = PAPER_TONES[tone.id];
                const active = recipe.paperTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    title={String(dict[tone.labelKey])}
                    aria-label={String(dict[tone.labelKey])}
                    aria-pressed={active}
                    onClick={() => onUpdateRecipe({ paperTone: tone.id })}
                    className="flex h-7 cursor-pointer items-center justify-center rounded-md border detent-transition detent-press"
                    style={{
                      borderColor: active ? 'var(--text-primary)' : 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-input)',
                    }}
                  >
                    <span
                      className="h-4 w-4 rounded-sm border"
                      style={{
                        backgroundColor: palette.swatchHex,
                        borderColor: palette.isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(0, 0, 0, 0.16)',
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <span className="block font-mono-ui text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {dict.paperGroupHalftone}
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {HALFTONE_PAPER_ORDER.map((tone) => {
                const palette = PAPER_TONES[tone.id];
                const active = recipe.paperTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    title={String(dict[tone.labelKey])}
                    aria-label={String(dict[tone.labelKey])}
                    aria-pressed={active}
                    onClick={() =>
                      onUpdateRecipe({
                        paperTone: tone.id,
                        paperTexture:
                          recipe.paperTexture === 'solid' ? 'halftone-wave' : recipe.paperTexture,
                      })
                    }
                    className="flex h-7 cursor-pointer items-center justify-center rounded-md border p-1 detent-transition detent-press"
                    style={{
                      borderColor: active ? 'var(--text-primary)' : 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-input)',
                    }}
                  >
                    <span className="grid h-4 w-full grid-cols-3 overflow-hidden rounded-[3px] border border-black/15">
                      <span style={{ backgroundColor: palette.halftone.stops[0] }} />
                      <span style={{ backgroundColor: palette.halftone.stops[2] }} />
                      <span style={{ backgroundColor: palette.halftone.stops[3] }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1 pt-0.5">
            <span className="block font-mono-ui text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {dict.paperTextureLabel}
            </span>
            <SegmentedDetent
              layoutId="paper-texture-pill"
              size="xs"
              className="w-full"
              value={recipe.paperTexture}
              onChange={(paperTexture: PaperTexture) => onUpdateRecipe({ paperTexture })}
              options={[
                { value: 'solid', label: dict.textureSolid },
                { value: 'halftone-fine', label: dict.textureFine },
                { value: 'halftone-wave', label: dict.textureWave },
              ]}
            />
          </div>
        </div>

        {/* Control 3: Editorial Font Character */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">{dict.recipeFont}</div>
          <SegmentedDetent
            layoutId="font-family-pill"
            value={recipe.fontFamily}
            onChange={(fontFamily) => onUpdateRecipe({ fontFamily })}
            className="w-full"
            options={[
              { value: 'sans', label: dict.fontSans },
              { value: 'serif', label: dict.fontSerif },
              { value: 'mono', label: dict.fontMono },
            ]}
          />
        </div>

        {/* Control 4: Plate Metadata Visibility Toggles */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">{dict.recipeFields}</div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['cameraBody', dict.fieldCamera],
                ['lens', dict.fieldLens],
                ['focalLength', dict.fieldFocal],
                ['exposure', dict.fieldExposure],
                ['captureDate', dict.fieldDate],
                ['brandEmblem', dict.fieldBrandEmblem],
                ['signature', dict.fieldSignature],
              ] as const
            ).map(([key, label]) => (
              <StrokeCheckRow
                key={key}
                label={label}
                checked={recipe.visibleFields[key]}
                onToggle={() =>
                  onUpdateRecipe({
                    visibleFields: {
                      ...recipe.visibleFields,
                      [key]: !recipe.visibleFields[key],
                    },
                  })
                }
              />
            ))}
          </div>
        </div>

        {/* Control 5: Photographer Signature & Monochrome Mark */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">{dict.recipeSignature}</div>
          <input
            type="text"
            value={recipe.signatureText}
            placeholder={dict.signaturePlaceholder}
            onChange={(e) => onUpdateRecipe({ signatureText: e.target.value })}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-active)] focus:outline-none"
          />

          <input
            ref={markInputRef}
            type="file"
            accept=".svg,.png,image/svg+xml,image/png"
            className="sr-only"
            onChange={(e) => {
              handleMarkUpload(e.target.files?.[0]);
              if (markInputRef.current) markInputRef.current.value = '';
            }}
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => markInputRef.current?.click()}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
            >
              <Upload size={11} />
              <span>{dict.signatureUploadMark}</span>
            </button>
            {recipe.signatureMarkDataUrl && (
              <button
                type="button"
                onClick={() => onUpdateRecipe({ signatureMarkDataUrl: undefined })}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] detent-transition detent-press hover:border-[var(--accent-shutter)] hover:text-[var(--accent-shutter)]"
              >
                <X size={11} />
                <span>{dict.signatureClearMark}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="h-[1px] bg-[var(--border-hairline)]" />

      {/* Layer 2 Collapsed: Manual EXIF & Technical Info */}
      <section>
        <button
          type="button"
          onClick={() => setExifOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between py-1 text-left font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)] detent-transition hover:text-[var(--text-primary)]"
        >
          <span>{dict.inspectorManualExif}</span>
          {exifOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>

        {exifOpen && (
          <div className="mt-3 space-y-2.5">
            {(
              [
                ['cameraBody', dict.cameraBody, 'Leica M11'],
                ['lens', dict.lens, '35mm f/2'],
                ['watermarkTitle', dict.coverTitle, dict.coverTitlePlaceholder],
                ['captureDate', dict.captureDate, '2026.10.18 17:42'],
              ] as const
            ).map(([field, label, placeholder]) => (
              <label key={field} className="block space-y-1">
                <span className="block font-mono-ui text-[10px] text-[var(--text-muted)]">{label}</span>
                <input
                  type="text"
                  value={exifData[field] ?? ''}
                  placeholder={placeholder}
                  onChange={(e) => onChangeExif(field, e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-active)] focus:outline-none"
                />
              </label>
            ))}

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['focalLength', dict.focalLength, '35mm'],
                  ['aperture', dict.aperture, 'f/2'],
                  ['shutter', dict.shutter, '1/1000s'],
                  ['iso', dict.iso, 'ISO 100'],
                ] as const
              ).map(([field, label, placeholder]) => (
                <label key={field} className="block space-y-1">
                  <span className="block font-mono-ui text-[10px] text-[var(--text-muted)]">{label}</span>
                  <input
                    type="text"
                    value={exifData[field]}
                    placeholder={placeholder}
                    onChange={(e) => onChangeExif(field, e.target.value)}
                    className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2 py-1.5 font-mono-ui text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-active)] focus:outline-none"
                  />
                </label>
              ))}
            </div>

            {/* Read-only engineering metadata tucked cleanly out of primary flow */}
            <div className="mt-2 space-y-1 border-t border-[var(--border-hairline)] pt-2.5">
              {[
                [dict.techColorSpace, exifData.colorSpace],
                [dict.techResolution, exifData.resolution],
                [dict.techFileSize, exifData.fileSize],
                [dict.techBitDepth, exifData.bitDepth],
                [dict.techMetering, exifData.metering],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2 font-mono-ui text-[10px]">
                  <span className="text-[var(--text-muted)]">{k}</span>
                  <span className="truncate text-[var(--text-secondary)]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed 296px Inspector */}
      <aside
        className="darkroom-scroll hidden h-full w-[296px] shrink-0 overflow-y-auto border-l lg:block"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {content}
      </aside>

      {/* Mobile / Tablet Restraint Fallback Trigger & Drawer */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="fixed bottom-20 right-3 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium shadow-lg detent-press"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-active)',
            color: 'var(--text-primary)',
          }}
        >
          <SlidersHorizontal size={12} />
          <span>{dict.inspectorRecipe}</span>
        </button>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex flex-col justify-end bg-black/50" onClick={() => setMobileOpen(false)}>
            <div
              className="darkroom-scroll max-h-[72dvh] overflow-y-auto rounded-t-xl border-t"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-active)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] px-4 py-2.5">
                <span className="font-mono-ui text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)]">
                  {dict.inspectorRecipe}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="cursor-pointer rounded p-1 text-[var(--text-secondary)]"
                >
                  <X size={14} />
                </button>
              </div>
              {content}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
