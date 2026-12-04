import type { Dictionary } from '../../i18n/translations';
import type { StyleId, StyleTemplate } from '../../types/app';

interface TemplateSwatchesProps {
  dict: Dictionary;
  templates: StyleTemplate[];
  selectedId: StyleId;
  onSelect: (id: StyleId) => void;
}

function SwatchWireframe({ id, active }: { id: StyleId; active: boolean }) {
  const stroke = active ? 'var(--text-primary)' : 'var(--text-secondary)';
  const photoFill = active ? 'rgba(128,128,128,0.34)' : 'rgba(128,128,128,0.22)';
  const metaStroke = active ? 'var(--text-secondary)' : 'var(--text-muted)';

  switch (id) {
    case 'minimal-white-footer':
      return (
        <svg viewBox="0 0 64 44" className="h-9 w-12 shrink-0" fill="none">
          <rect x="4" y="3" width="56" height="38" rx="1.5" stroke={stroke} strokeWidth="1" />
          <rect x="6.5" y="5.5" width="51" height="26.5" fill={photoFill} />
          <line x1="7" y1="36" x2="21" y2="36" stroke={stroke} strokeWidth="1.5" />
          <line x1="42" y1="36" x2="57" y2="36" stroke={metaStroke} strokeWidth="1.2" />
        </svg>
      );
    case 'editorial-folio':
      return (
        <svg viewBox="0 0 64 44" className="h-9 w-12 shrink-0" fill="none">
          <rect x="4" y="3" width="56" height="38" rx="1.5" stroke={stroke} strokeWidth="1" />
          <line x1="9" y1="7" x2="28" y2="7" stroke={stroke} strokeWidth="1.4" />
          <line x1="9" y1="9.5" x2="55" y2="9.5" stroke={metaStroke} strokeWidth="0.6" />
          <rect x="9" y="11.5" width="46" height="21" fill={photoFill} />
          <line x1="9" y1="34.5" x2="55" y2="34.5" stroke={metaStroke} strokeWidth="0.6" />
          <line x1="9" y1="37.5" x2="24" y2="37.5" stroke={metaStroke} strokeWidth="1" />
          <line x1="41" y1="37.5" x2="55" y2="37.5" stroke={metaStroke} strokeWidth="1" />
        </svg>
      );
    case 'film-border':
      return (
        <svg viewBox="0 0 64 44" className="h-9 w-12 shrink-0" fill="none">
          <rect x="4" y="3" width="56" height="38" rx="1.5" stroke={stroke} strokeWidth="1" />
          <rect x="11" y="6" width="42" height="25" fill={photoFill} />
          {[9, 15, 21, 27].map((y) => (
            <g key={y}>
              <rect x="6.5" y={y} width="2" height="3" rx="0.5" fill={metaStroke} />
              <rect x="55.5" y={y} width="2" height="3" rx="0.5" fill={metaStroke} />
            </g>
          ))}
          <line x1="11" y1="35.5" x2="25" y2="35.5" stroke={stroke} strokeWidth="1.2" />
          <line x1="40" y1="35.5" x2="53" y2="35.5" stroke={metaStroke} strokeWidth="1" />
        </svg>
      );
    case 'portrait-gallery-card':
      return (
        <svg viewBox="0 0 64 44" className="h-9 w-12 shrink-0" fill="none">
          <rect x="4" y="3" width="56" height="38" rx="1.5" stroke={stroke} strokeWidth="1" />
          <rect x="14" y="7.5" width="36" height="22" fill={photoFill} stroke={metaStroke} strokeWidth="0.7" />
          <line x1="23" y1="33.5" x2="41" y2="33.5" stroke={stroke} strokeWidth="1.3" />
          <line x1="19" y1="37" x2="45" y2="37" stroke={metaStroke} strokeWidth="0.9" />
        </svg>
      );
    case 'white-footer-brand':
      return (
        <svg viewBox="0 0 64 44" className="h-9 w-12 shrink-0" fill="none">
          <rect x="4" y="3" width="56" height="38" rx="1.5" stroke={stroke} strokeWidth="1" />
          <rect x="6.5" y="5.5" width="51" height="26.5" fill={photoFill} />
          <line x1="7" y1="36" x2="18" y2="36" stroke={metaStroke} strokeWidth="1" />
          <line x1="25" y1="36" x2="39" y2="36" stroke={stroke} strokeWidth="1.6" />
          <line x1="46" y1="36" x2="57" y2="36" stroke={metaStroke} strokeWidth="1" />
        </svg>
      );
    case 'minimal-black-frame':
      return (
        <svg viewBox="0 0 64 44" className="h-9 w-12 shrink-0" fill="none">
          <rect x="4" y="3" width="56" height="38" rx="1.5" fill="rgba(128,128,128,0.14)" stroke={stroke} strokeWidth="1" />
          <rect x="8.5" y="7" width="47" height="24.5" fill={photoFill} stroke={stroke} strokeWidth="0.7" />
          <line x1="9" y1="36" x2="21" y2="36" stroke={metaStroke} strokeWidth="1" />
          <line x1="28" y1="36" x2="36" y2="36" stroke={stroke} strokeWidth="1.3" />
          <line x1="44" y1="36" x2="55" y2="36" stroke={metaStroke} strokeWidth="1" />
        </svg>
      );
    case 'polaroid-style':
      return (
        <svg viewBox="0 0 64 44" className="h-9 w-12 shrink-0" fill="none">
          <rect x="10" y="2.5" width="44" height="39" rx="1.5" stroke={stroke} strokeWidth="1" />
          <rect x="13.5" y="6" width="37" height="22" fill={photoFill} />
          <line x1="14" y1="33" x2="31" y2="33" stroke={stroke} strokeWidth="1.4" />
          <line x1="14" y1="37" x2="49" y2="37" stroke={metaStroke} strokeWidth="0.9" />
        </svg>
      );
  }
}

export function TemplateSwatches({
  dict,
  templates,
  selectedId,
  onSelect,
}: TemplateSwatchesProps) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {templates.map((tpl) => {
        const active = tpl.id === selectedId;
        return (
          <button
            key={tpl.id}
            type="button"
            title={dict[tpl.descriptionKey]}
            onClick={() => onSelect(tpl.id)}
            className="group relative flex cursor-pointer flex-col items-start gap-1.5 rounded-md border p-2 text-left detent-transition detent-press"
            style={{
              borderColor: active ? 'var(--border-active)' : 'var(--border-hairline)',
              backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
            }}
          >
            <div className="flex w-full items-start justify-between gap-1">
              <SwatchWireframe id={tpl.id} active={active} />
              <span
                className="rounded px-1 py-0.5 font-mono-ui text-[9px]"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  backgroundColor: 'var(--bg-input)',
                }}
              >
                {tpl.shortcutKey}
              </span>
            </div>
            <span
              className="w-full truncate text-[11px] font-medium"
              style={{
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              {dict[tpl.titleKey]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
