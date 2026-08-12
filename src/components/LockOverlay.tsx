import { useEffect, useState } from 'react';

interface Props {
  builderId: string;
  onDone: () => void;
}

/**
 * The lock moment.
 *
 * Three beats, 1.3s total: the difference between "Save Changes" and being
 * issued something. Any longer and it becomes a loading screen for work that
 * has, in fact, already finished.
 */
const BEATS = ['ENCODING IDENTITY', 'IDENTITY VERIFIED', 'BUILDER PASSPORT LOCKED'] as const;
const STEP_MS = 430;

export default function LockOverlay({ builderId, onDone }: Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      const t = setTimeout(onDone, 250);
      return () => clearTimeout(t);
    }

    const timers = BEATS.map((_, i) =>
      setTimeout(() => (i === BEATS.length - 1 ? onDone() : setStep(i + 1)), (i + 1) * STEP_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  return (
    <div
      className="u-grid-bg fixed inset-0 z-50 flex flex-col items-center justify-center bg-goa-deep px-6"
      role="status"
      aria-live="polite"
    >
      <div className="u-noise pointer-events-none absolute inset-0 opacity-[0.05]" />

      <div className="relative w-full max-w-sm border-[3px] border-ink bg-paper p-7 text-center shadow-[10px_10px_0_#111111]">
        <p className="u-eyebrow text-[0.55rem] text-ink/60">HACKER HOUSE GOA · 2026</p>

        <p className="u-display mt-4 text-4xl text-goa">{builderId}</p>

        <ul className="mt-6 space-y-2 text-left">
          {BEATS.map((beat, i) => (
            <li
              key={beat}
              className="flex items-center gap-2.5 font-mono text-[0.6rem] font-bold tracking-[0.16em] uppercase transition-opacity duration-200"
              style={{ opacity: step >= i ? 1 : 0.25 }}
            >
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center border-2 border-ink text-[0.5rem] ${
                  step >= i ? 'bg-sun' : 'bg-paper'
                }`}
              >
                {step >= i ? '✓' : ''}
              </span>
              {beat}
            </li>
          ))}
        </ul>

        {/* Progress bar drawn as a printed rule filling in. */}
        <div className="mt-6 h-3 border-2 border-ink">
          <div
            className="h-full bg-pink transition-[width] duration-300 ease-out"
            style={{ width: `${((step + 1) / BEATS.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
