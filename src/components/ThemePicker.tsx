import { FRAME_THEMES } from '../data/frameThemes';

interface Props {
  value: string;
  onChange: (id: string) => void;
  /** Compact grid for the result rail; the editor gets the roomier one. */
  columns?: string;
}

/**
 * Plate picker. Each swatch is a miniature of the card it produces — same
 * ground, same panel, same accent, in the same places — so choosing a plate is
 * choosing something you can already see rather than reading five names.
 */
export default function ThemePicker({ value, onChange, columns }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Frame variation"
      className={`grid gap-3 ${columns ?? 'grid-cols-3 sm:grid-cols-5'}`}
    >
      {FRAME_THEMES.map((theme) => {
        const active = theme.id === value;
        return (
          <button
            key={theme.id}
            type="button"
            role="radio"
            aria-checked={active}
            title={`${theme.code} — ${theme.name}: ${theme.description}`}
            onClick={() => onChange(theme.id)}
            className={`border-[3px] border-ink p-1.5 text-left transition-[transform,box-shadow,background-color] duration-150 ${
              active
                ? 'translate-x-[-2px] translate-y-[-2px] bg-sun shadow-[6px_6px_0_#111111]'
                : 'bg-paper shadow-[3px_3px_0_#111111] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[5px_5px_0_#111111]'
            }`}
          >
            {/* Miniature of the plate: ground, photo block, title bar, panel. */}
            <span
              aria-hidden
              className="block border-2 border-ink p-1.5"
              style={{ background: theme.bg }}
            >
              <span className="block h-7 w-full border-2 border-ink" style={{ background: theme.accent }} />
              <span
                className="mt-1 block h-1.5 w-3/4 rounded-none"
                style={{ background: theme.ink }}
              />
              <span
                className="mt-1 block h-1.5 w-1/2"
                style={{ background: theme.accent }}
              />
              <span
                className="mt-1.5 block h-3 w-full border-2 border-ink"
                style={{ background: theme.panel }}
              />
            </span>

            <span className="mt-1.5 block font-mono text-[0.5rem] font-bold tracking-[0.18em] text-ink/60">
              {theme.code}
            </span>
            <span className="block truncate font-mono text-[0.58rem] font-bold tracking-[0.06em] uppercase">
              {theme.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
