import type { Format } from '../types';
import { FRAME_THEMES } from '../data/frameThemes';
import { Boat, Burst, Flower, GoaHouse, Leaf, MotifRule, PalmTree, SunDisc, Surfboard, Waves } from '../components/Ornaments';

interface Props {
  onStart: (format: Format) => void;
}

const PROOF = [
  { k: '2', v: 'formats' },
  { k: '5', v: 'frames' },
  { k: '90+', v: 'builder titles' },
  { k: '0', v: 'logins' },
];

/**
 * The cover of the poster. One promise, two buttons, straight into the tool —
 * everything else here is a tax on someone standing in a queue at the venue,
 * so the extra weight goes into type and print, not into more copy.
 */
export default function Home({ onStart }: Props) {
  return (
    <main className="relative z-10">
      {/* ------------------------------------------------------------ cover */}
      <section className="u-grid-bg relative overflow-hidden bg-goa">
        {/* Illustrated margin, hidden on phones where the type needs the room. */}
        <PalmTree
          className="pointer-events-none absolute -left-10 bottom-8 h-72 origin-bottom animate-sway opacity-95 lg:h-[26rem] xl:left-4"
          style={{ animationDuration: '7s' }}
        />
        <SunDisc className="pointer-events-none absolute -top-10 right-4 hidden h-40 animate-spin-slow sm:block lg:h-56" />
        <Surfboard className="pointer-events-none absolute right-8 bottom-24 hidden h-64 rotate-12 lg:block" />
        <Leaf className="pointer-events-none absolute top-1/3 left-1/2 hidden h-28 -rotate-12 opacity-90 xl:block" />

        <div className="relative mx-auto w-full max-w-6xl px-5 pt-14 pb-20 sm:px-8 sm:pt-20 sm:pb-28">
          <p className="a-rise u-eyebrow flex items-center gap-3 text-sun">
            <span className="h-2.5 w-2.5 shrink-0 border-2 border-paper bg-pink" />
            GOA, INDIA · 28—31 OCT 2026
          </p>

          <h1
            className="a-rise u-display mt-6 text-paper"
            style={{ animationDelay: '60ms', fontSize: 'clamp(3.4rem,15vw,11rem)' }}
          >
            HACKER
            <br />
            <span className="inline-flex flex-wrap items-baseline gap-x-5">
              HOUSE
              <Burst className="hidden h-9 w-9 animate-spin-slow sm:inline-block lg:h-14 lg:w-14" />
            </span>
          </h1>

          <div
            className="a-rise mt-10 flex flex-col gap-8 border-t-[3px] border-paper/40 pt-8 lg:flex-row lg:items-end lg:justify-between"
            style={{ animationDelay: '140ms' }}
          >
            <p className="u-display max-w-md text-[clamp(1.8rem,5vw,3rem)] text-sun italic">
              Less noise.
              <br />
              More signal.
            </p>

            <dl className="grid max-w-md flex-1 grid-cols-2 gap-x-6 gap-y-5 lg:max-w-sm">
              {PROOF.map((item) => (
                <div key={item.v} className="border-l-2 border-olive pl-3">
                  <dt className="u-display text-3xl text-paper">{item.k}</dt>
                  <dd className="u-eyebrow mt-1 text-[0.6rem] text-olive">{item.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <Waves className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-40" />
      </section>

      <MotifRule pattern="x-paper" className="bg-goa-deep" height="2.6rem" />

      {/* --------------------------------------------------------- the tool */}
      <section className="relative overflow-hidden px-5 py-16 sm:px-8 sm:py-24">
        <GoaHouse className="pointer-events-none absolute -right-6 top-10 hidden h-40 opacity-90 lg:block" />
        <Flower className="pointer-events-none absolute bottom-10 left-2 hidden h-20 -rotate-12 lg:block" />

        <div className="relative mx-auto w-full max-w-6xl">
          <p className="u-eyebrow text-pink">THE BUILDER IDENTITY DESK — NO LOGIN, NO SIGNUP</p>

          <h2 className="u-display mt-5 max-w-4xl text-[clamp(2.6rem,10vw,6.5rem)] text-goa">
            Build your <span className="u-holo">identity.</span>
          </h2>

          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
            <div>
              <p className="max-w-xl text-[0.95rem] leading-relaxed text-ink/85">
                Your official HH Goa 2026 builder credential. Upload one photo, get an issued
                builder title, a framed profile picture and a shareable Builder ID — then edit,
                lock and share it. About five seconds.
              </p>

              <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                <button
                  type="button"
                  className="u-btn u-btn-primary"
                  onClick={() => onStart('card')}
                >
                  Create My Identity
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M4 10h11m0 0-4-4m4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button type="button" className="u-btn u-btn-secondary" onClick={() => onStart('pfp')}>
                  Try PFP Frame
                </button>
              </div>

              <a
                href="#plates"
                className="u-eyebrow mt-7 inline-block border-b-2 border-pink pb-1 text-[0.6rem] text-ink transition hover:text-pink"
              >
                EXPLORE BUILDER STYLES ↓
              </a>

              <p className="u-eyebrow mt-7 max-w-sm text-[0.6rem] leading-[1.9] text-ink/70">
                YOUR PHOTO IS PROCESSED IN YOUR BROWSER AND NEVER UPLOADED.
              </p>
            </div>

            {/* Printed spec sheet — the poster's caption block. */}
            <ul className="grid gap-4 sm:grid-cols-2 lg:mt-2">
              {[
                { t: 'PFP FRAME', d: '1024 × 1024 · masked for X', tone: 'sun' },
                { t: 'BUILDER ID', d: '1080 × 1350 · portrait card', tone: 'pink' },
                { t: '5 FRAMES', d: 'One lockup, five plates', tone: 'paper' },
                { t: '90+ TITLES', d: 'Issued from your stack', tone: 'paper' },
              ].map((item, i) => (
                <li
                  key={item.t}
                  className={`u-card p-4 ${i % 2 ? 'tilt-r' : 'tilt-l'} ${
                    item.tone === 'sun' ? 'u-card-sun' : item.tone === 'pink' ? 'u-card-pink' : ''
                  }`}
                >
                  <p className="u-display text-2xl">{item.t}</p>
                  <p className="u-eyebrow mt-2 text-[0.58rem] leading-[1.8] opacity-80">{item.d}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <MotifRule pattern="diamond-ink" height="2.4rem" />

      {/* ------------------------------------------------------ the plates */}
      <section id="plates" className="relative overflow-hidden bg-paper-2 px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto w-full max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="u-display text-[clamp(2rem,6vw,3.6rem)] text-goa">
              Five plates. <span className="text-pink italic">One credential.</span>
            </h2>
            <p className="u-eyebrow text-[0.58rem] text-ink/70">SWITCH ANY TIME · NOTHING TO REDO</p>
          </div>

          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {FRAME_THEMES.map((theme, i) => (
              <li
                key={theme.id}
                className={`border-[3px] border-ink bg-paper p-3 shadow-[6px_6px_0_#111111] ${
                  i % 2 ? 'tilt-r' : 'tilt-l'
                }`}
              >
                {/* Miniature of the plate, in the plate's own colours. */}
                <span
                  aria-hidden
                  className="block border-2 border-ink p-2"
                  style={{ background: theme.bg }}
                >
                  <span
                    className="block h-16 w-full border-2 border-ink"
                    style={{ background: theme.accent }}
                  />
                  <span className="mt-2 block h-2 w-4/5" style={{ background: theme.ink }} />
                  <span className="mt-1.5 block h-2 w-2/3" style={{ background: theme.accent }} />
                  <span
                    className="mt-2.5 block h-5 w-full border-2 border-ink"
                    style={{ background: theme.panel }}
                  />
                </span>

                <p className="u-eyebrow mt-3 text-[0.5rem] text-ink/60">{theme.code}</p>
                <p className="u-display text-xl text-goa">{theme.name}</p>
                <p className="u-eyebrow mt-1.5 text-[0.5rem] leading-[1.9] text-ink/70">
                  {theme.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <MotifRule pattern="x-ink" height="2.2rem" />

      {/* ------------------------------------------------------- the pitch */}
      <section className="relative overflow-hidden bg-goa-deep px-5 py-20 sm:px-8 sm:py-24">
        <Boat className="pointer-events-none absolute -bottom-4 -right-6 h-48 opacity-90 lg:h-64" />
        <div className="p-dot-paper absolute inset-x-0 top-0 h-24 opacity-20" />

        <div className="relative mx-auto w-full max-w-6xl">
          <p className="u-eyebrow text-olive">4 DAYS. ONE RHYTHM.</p>
          <blockquote className="u-display mt-6 max-w-3xl text-[clamp(2rem,7vw,4.5rem)] text-paper">
            HH Goa doesn’t just give you a frame.
            <br />
            <span className="text-sun italic">It gives you a builder identity.</span>
          </blockquote>

          <button
            type="button"
            className="u-btn u-btn-onGreen mt-12"
            onClick={() => onStart('card')}
          >
            Start at the desk
          </button>
        </div>
      </section>
    </main>
  );
}
