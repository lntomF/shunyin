import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';

const DAMPED_EASE = [0.2, 0, 0, 1] as const;

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  title?: string;
}

interface SegmentedDetentProps<T extends string> {
  layoutId: string;
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  size?: 'xs' | 'sm';
  className?: string;
}

/**
 * Critically damped segmented pill control inspired by ui-moments Detent / Leaf controls.
 * Zero overshoot, 150ms physical glide.
 */
export function SegmentedDetent<T extends string>({
  layoutId,
  options,
  value,
  onChange,
  size = 'sm',
  className = '',
}: SegmentedDetentProps<T>) {
  const padClass = size === 'xs' ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-[11px]';

  return (
    <div
      className={`inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] p-0.5 ${className}`}
      role="tablist"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            title={option.title ?? option.label}
            onClick={() => onChange(option.value)}
            className={`relative flex-1 cursor-pointer whitespace-nowrap rounded-[5px] font-medium detent-press ${padClass}`}
            style={{
              color: active ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
            }}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: 0.16, ease: DAMPED_EASE }}
                className="absolute inset-0 rounded-[5px]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              />
            )}
            <span className="relative z-10">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface NotchTrackProps<T extends string> {
  layoutId: string;
  stops: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}

/**
 * Aperture-ring notch slider inspired by ui-moments Notch Slider / Detent Dial.
 * Discrete stops with etched tick marks and damped indicator travel.
 */
export function NotchTrack<T extends string>({
  layoutId,
  stops,
  value,
  onChange,
}: NotchTrackProps<T>) {
  const activeIdx = Math.max(
    0,
    stops.findIndex((stop) => stop.value === value),
  );

  return (
    <div className="space-y-1.5">
      <div className="relative grid grid-cols-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] p-0.5">
        {stops.map((stop, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={stop.value}
              type="button"
              onClick={() => onChange(stop.value)}
              className="relative flex cursor-pointer flex-col items-center justify-center py-1.5 text-[11px] font-medium detent-press"
              style={{
                color: isActive ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
              }}
            >
              {isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ duration: 0.16, ease: DAMPED_EASE }}
                  className="absolute inset-0 rounded-[5px]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <span
                  className="h-1.5 w-[1px]"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-on-primary)' : 'var(--text-muted)',
                    opacity: isActive ? 0.55 : 0.7,
                  }}
                />
                {stop.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface StrokeCheckRowProps {
  checked: boolean;
  label: string;
  onToggle: () => void;
  disabled?: boolean;
}

/**
 * Stroke-drawn checklist toggle inspired by ui-moments Stroke Checklist.
 */
export function StrokeCheckRow({
  checked,
  label,
  onToggle,
  disabled = false,
}: StrokeCheckRowProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={checked}
      className="group flex cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-[11px] detent-transition detent-press disabled:cursor-not-allowed disabled:opacity-45"
      style={{
        borderColor: checked ? 'var(--border-active)' : 'var(--border-hairline)',
        backgroundColor: checked ? 'var(--accent-soft)' : 'transparent',
        color: checked ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}
    >
      <span className="truncate font-medium">{label}</span>
      <span
        className="ml-2 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border detent-transition"
        style={{
          borderColor: checked ? 'var(--accent-primary)' : 'var(--border-active)',
          backgroundColor: checked ? 'var(--accent-primary)' : 'transparent',
        }}
      >
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
          <motion.path
            d="M2.5 6.2L5 8.6L9.5 3.4"
            stroke="var(--accent-on-primary)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ duration: 0.14, ease: DAMPED_EASE }}
          />
        </svg>
      </span>
    </button>
  );
}

interface ExportProgressRingProps {
  status: 'idle' | 'rendering' | 'done' | 'error';
  progress: { done: number; total: number } | null;
  idleIcon: ReactNode;
}

/**
 * Action-feedback icon morph inspired by ui-moments Download Ring.
 */
export function ExportProgressRing({
  status,
  progress,
  idleIcon,
}: ExportProgressRingProps) {
  if (status === 'rendering') {
    const ratio = progress && progress.total > 0 ? progress.done / progress.total : 0.35;
    const radius = 6;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - Math.max(0.15, ratio));

    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 -rotate-90" fill="none">
        <circle
          cx="8"
          cy="8"
          r={radius}
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="1.75"
        />
        <motion.circle
          cx="8"
          cy="8"
          r={radius}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.16, ease: DAMPED_EASE }}
        />
      </svg>
    );
  }

  if (status === 'done') {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
        <motion.path
          d="M3.5 8.2L6.6 11.2L12.6 4.8"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.18, ease: DAMPED_EASE }}
        />
      </svg>
    );
  }

  return <>{idleIcon}</>;
}

interface OdometerNumberProps {
  value: number;
  className?: string;
}

/**
 * Subtle vertical odometer counter for frame indices and batch counts.
 */
export function OdometerNumber({ value, className = '' }: OdometerNumberProps) {
  return (
    <span className={`relative inline-flex h-[1.2em] items-center overflow-hidden font-mono-ui ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '55%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-55%', opacity: 0 }}
          transition={{ duration: 0.14, ease: DAMPED_EASE }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface TactileActionPillProps {
  confirmed: boolean;
  label: string;
  confirmedLabel: string;
  shortcut?: string;
  idleIcon: ReactNode;
  onClick: () => void;
  className?: string;
}

/**
 * Confirmation-feedback action pill inspired by ui-moments Copy Button.
 * Smoothly morphs the leading icon to a stroke-drawn checkmark on confirmation.
 */
export function TactileActionPill({
  confirmed,
  label,
  confirmedLabel,
  shortcut,
  idleIcon,
  onClick,
  className = '',
}: TactileActionPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-medium detent-transition detent-press ${className}`}
      style={{
        borderColor: confirmed ? 'var(--text-primary)' : 'var(--border-active)',
        backgroundColor: confirmed ? 'var(--accent-primary)' : 'var(--bg-elevated)',
        color: confirmed ? 'var(--accent-on-primary)' : 'var(--text-primary)',
      }}
    >
      <span className="flex h-3.5 w-3.5 items-center justify-center">
        {confirmed ? (
          <svg viewBox="0 0 14 14" className="h-3 w-3" fill="none">
            <motion.path
              d="M2.8 7.2L5.6 10L11.2 4"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.16, ease: DAMPED_EASE }}
            />
          </svg>
        ) : (
          idleIcon
        )}
      </span>
      <span className="hidden sm:inline">{confirmed ? confirmedLabel : label}</span>
      {shortcut && !confirmed && (
        <span className="hidden font-mono-ui text-[9px] opacity-65 md:inline">{shortcut}</span>
      )}
    </button>
  );
}
