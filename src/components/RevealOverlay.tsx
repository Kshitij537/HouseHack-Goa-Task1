import { useEffect, useState } from 'react';
import type { LoadedPhoto, PhotoAdjust } from '../types';
import { focalPhotoStyle } from '../utils/previewStyle';
import { Burst } from './Ornaments';

interface Props {
  photo: LoadedPhoto;
  title: string;
  builderId: string;
  adjust?: PhotoAdjust;
  onDone: () => void;
}

/**
 * The issue sequence: photo -> plate -> title -> credential -> welcome.
 *
 * Deliberately capped at ~2.2s. The actual render finishes in tens of
 * milliseconds, so this is theatre — and theatre that outstays its welcome is
 * just a loading screen. Reduced-motion users get the copy without the motion.
 */
const STEPS = [0, 360, 880, 1580, 2200] as const;

export default function RevealOverlay({ photo, title, builderId, adjust, onDone }: Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      const t = setTimeout(onDone, 350);
      return () => clearTimeout(t);
    }

    const timers = STEPS.map((delay, i) =>
      setTimeout(() => (i === STEPS.length - 1 ? onDone() : setStep(i + 1)), delay),
    );
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  return (
    <div
      className="u-grid-bg fixed inset-0 z-50 flex flex-col items-center justify-center bg-goa px-6"
      role="status"
      aria-live="polite"
    >
      <div className="u-noise pointer-events-none absolute inset-0 opacity-[0.05]" />

      <p className="sr-only">Building your identity. Your builder title is {title}.</p>

      <div className="relative">
        {/* Yellow plate slides out from behind the photo as the frame locks. */}
        <span
          aria-hidden
          className="absolute inset-0 bg-sun transition-transform duration-500"
          style={{ transform: step >= 1 ? 'translate(14px, 14px)' : 'translate(0, 0)' }}
        />
        <div className="relative h-56 w-56 overflow-hidden border-[3px] border-ink sm:h-64 sm:w-64">
          <img
            src={photo.previewUrl}
            alt=""
            className="h-full w-full"
            style={focalPhotoStyle(photo, 0.5, 2.2, adjust)}
          />
        </div>

        <span
          className="absolute -bottom-4 left-1/2 -translate-x-1/2 border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[0.58rem] font-bold tracking-[0.2em] text-goa transition-opacity duration-300"
          style={{ opacity: step >= 3 ? 1 : 0 }}
        >
          {builderId}
        </span>

        <Burst
          className="absolute -top-6 -right-6 h-10 w-10 transition-all duration-300"
          style={{ opacity: step >= 1 ? 1 : 0, transform: step >= 1 ? 'rotate(0deg)' : 'rotate(-40deg)' }}
        />
      </div>

      <div className="mt-14 min-h-[9rem] text-center">
        <p
          className="u-eyebrow text-[0.6rem] text-olive transition-opacity duration-300"
          style={{ opacity: step >= 1 ? 1 : 0.5 }}
        >
          {step >= 2 ? 'IDENTITY FOUND.' : 'BUILDING YOUR IDENTITY…'}
        </p>

        <h2
          className="u-display mt-4 max-w-3xl text-[clamp(2rem,8vw,4rem)] text-sun italic"
          style={{
            opacity: step >= 2 ? 1 : 0,
            transform: step >= 2 ? 'none' : 'translateY(16px)',
            transition: 'opacity 380ms ease, transform 460ms cubic-bezier(0.2,0.9,0.3,1.2)',
          }}
        >
          {title}
        </h2>

        <p
          className="u-eyebrow mt-6 text-[0.6rem] text-paper transition-all duration-500"
          style={{ opacity: step >= 3 ? 1 : 0, transform: step >= 3 ? 'none' : 'translateY(8px)' }}
        >
          ✓ CREDENTIAL ISSUED · WELCOME TO THE BUILDER GRID.
        </p>
      </div>
    </div>
  );
}
