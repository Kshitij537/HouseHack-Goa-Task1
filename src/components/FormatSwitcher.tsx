import type { Format } from '../types';

interface Props {
  value: Format;
  onChange: (format: Format) => void;
}

const OPTIONS: Array<{ id: Format; label: string; hint: string }> = [
  { id: 'pfp', label: 'PFP Frame', hint: '1024 × 1024' },
  { id: 'card', label: 'Builder ID', hint: '1080 × 1350' },
];

/** Switching format reuses the same photo and details — never a restart.
 *  Printed as a two-cell control, not a segmented pill. */
export default function FormatSwitcher({ value, onChange }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Output format"
      className="grid grid-cols-2 border-[3px] border-ink bg-paper shadow-[5px_5px_0_#111111]"
    >
      {OPTIONS.map((opt, i) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`px-3 py-3.5 text-center transition-colors duration-150 ${
              i === 0 ? 'border-r-[3px] border-ink' : ''
            } ${active ? 'bg-sun text-ink' : 'bg-paper text-ink/60 hover:bg-paper-2'}`}
          >
            <span className="block font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase">
              {opt.label}
            </span>
            <span className="mt-1 block font-mono text-[0.55rem] tracking-[0.2em] opacity-70">
              {opt.hint}
            </span>
          </button>
        );
      })}
    </div>
  );
}
