import { Burst } from './Ornaments';

interface Props {
  /** Returns to the cover of the poster. */
  onHome: () => void;
  /** Shown only on the cover, where it is the one way in. */
  onApply?: () => void;
}

/**
 * The poster's masthead: a printed strip, not a floating navbar. No blur, no
 * pills, no rounded container — just cream stock, a rule, and mono type.
 */
export default function Masthead({ onHome, onApply }: Props) {
  return (
    <header className="relative z-30 border-b-[3px] border-ink bg-paper">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onHome}
          aria-label="Hack House Goa 2026 — back to start"
          className="group flex min-w-0 items-center gap-2.5 text-left"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-ink bg-goa transition-transform duration-150 group-hover:-rotate-6">
            <Burst className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="u-display block truncate text-[1.05rem] text-goa sm:text-xl">
              Hacker House
            </span>
            <span className="u-eyebrow block text-[0.55rem] text-ink/70">GOA · 2026</span>
          </span>
        </button>

        <span aria-hidden className="p-x-ink mx-2 hidden h-6 flex-1 opacity-25 md:block" />

        <span className="u-eyebrow ml-auto hidden text-[0.6rem] text-ink/70 md:block">
          BUILDER IDENTITY DESK
        </span>

        {onApply && (
          <button
            type="button"
            onClick={onApply}
            className="u-btn u-btn-primary ml-auto !min-h-10 !px-4 !text-[0.68rem] md:ml-6"
          >
            Apply
          </button>
        )}
      </div>
    </header>
  );
}
