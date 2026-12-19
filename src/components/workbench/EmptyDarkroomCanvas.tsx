import { Camera, ImagePlus, Sparkles } from 'lucide-react';
import type { Dictionary } from '../../i18n/translations';
import type { Theme, UploadError, UploadStatus } from '../../types/app';
import { HalftoneStageBackdrop } from '../ui/HalftoneStageBackdrop';

interface EmptyDarkroomCanvasProps {
  dict: Dictionary;
  theme: Theme;
  uploadStatus: UploadStatus;
  uploadError: UploadError;
  onPickFiles: () => void;
  onLoadSample: () => void;
  onOpenPoseGuide?: () => void;
}

export function EmptyDarkroomCanvas({
  dict,
  theme,
  uploadStatus,
  uploadError,
  onPickFiles,
  onLoadSample,
  onOpenPoseGuide,
}: EmptyDarkroomCanvasProps) {
  const isDragging = uploadStatus === 'dragging';
  const isLoading = uploadStatus === 'loading';

  const statusText =
    uploadError === 'invalid_type'
      ? dict.importInvalidType
      : uploadError === 'file_too_large'
        ? dict.importFileTooLarge
        : uploadError === 'import_failed'
          ? dict.importFailed
          : isLoading
            ? dict.importLoading
            : isDragging
              ? dict.dropActiveLabel
              : dict.emptyFormats;

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden p-6 sm:p-10">
      <HalftoneStageBackdrop theme={theme} subtle />
      <div
        className="relative z-10 flex w-full max-w-xl flex-col items-center justify-center rounded-lg border px-6 py-14 text-center backdrop-blur-sm detent-transition sm:px-12 sm:py-16"
        style={{
          borderColor: isDragging ? 'var(--text-primary)' : 'var(--border-hairline)',
          backgroundColor: isDragging ? 'var(--accent-soft)' : 'var(--bg-panel)',
        }}
      >
        {/* Optical viewfinder corner ticks */}
        <span className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l border-t border-[var(--border-active)]" />
        <span className="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r border-t border-[var(--border-active)]" />
        <span className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-[var(--border-active)]" />
        <span className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-[var(--border-active)]" />

        <div className="font-mono-ui text-[10px] tracking-[0.2em] text-[var(--text-secondary)]">
          {dict.emptyEyebrow}
        </div>

        <h1 className="mt-4 text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-2xl">
          {dict.emptyTitle}
        </h1>

        <p className="mt-3 max-w-md text-[12px] leading-relaxed text-[var(--text-secondary)]">
          {dict.emptySubtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={onPickFiles}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[12px] font-medium detent-transition detent-press disabled:opacity-60"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            <ImagePlus size={14} />
            <span>{dict.emptyActionPick}</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={onLoadSample}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border-hairline)] px-4 py-2 text-[12px] font-medium text-[var(--text-primary)] detent-transition detent-press hover:border-[var(--border-active)] disabled:opacity-60"
          >
            <Sparkles size={13} className="text-[var(--text-secondary)]" />
            <span>{dict.emptyActionSample}</span>
          </button>
        </div>

        <div
          className="mt-6 font-mono-ui text-[11px]"
          style={{
            color: uploadError ? 'var(--accent-shutter)' : 'var(--text-muted)',
          }}
        >
          {statusText}
        </div>

        {onOpenPoseGuide && (
          <button
            type="button"
            onClick={onOpenPoseGuide}
            className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] font-medium text-[var(--text-secondary)] underline-offset-4 detent-transition hover:text-[var(--text-primary)] hover:underline"
          >
            <Camera size={12} />
            <span>{dict.emptyActionPoseGuide}</span>
          </button>
        )}
      </div>
    </div>
  );
}
