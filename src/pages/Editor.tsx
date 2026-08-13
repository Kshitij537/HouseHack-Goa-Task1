import { useCallback, useId, useRef } from 'react';
import FormatSwitcher from '../components/FormatSwitcher';
import GeneratorPreview from '../components/GeneratorPreview';
import PhotoAdjuster from '../components/PhotoAdjuster';
import ThemePicker from '../components/ThemePicker';
import { MotifRule } from '../components/Ornaments';
import { BUILDER_VIBES } from '../data/builderVibes';
import type { FormValues } from '../components/BuilderForm';
import type { Format, IdentityInput, PhotoAdjust } from '../types';
import type { RenderState } from '../hooks/useIdentityRender';

interface Props {
  identity: IdentityInput;
  values: FormValues;
  format: Format;
  adjust: PhotoAdjust;
  render: RenderState;
  locked: boolean;
  /** What the generator issued, shown as the placeholder behind any override. */
  generatedTitle: string;
  onChange: (patch: Partial<FormValues>) => void;
  onAdjust: (next: PhotoAdjust) => void;
  onTheme: (id: string) => void;
  onFormat: (format: Format) => void;
  onNewTitle: () => void;
  onLock: () => void;
  onBack: () => void;
}

/** A control panel for an identity, not a canvas editor. Every control here
 *  maps to one attribute of the credential; nothing can be dragged, layered or
 *  broken. */
export default function Editor(props: Props) {
  const {
    identity,
    values,
    format,
    adjust,
    render,
    locked,
    generatedTitle,
    onChange,
    onAdjust,
    onTheme,
    onFormat,
    onNewTitle,
    onLock,
    onBack,
  } = props;

  /* -------------------------------------------------------- drag to frame */

  const pan = useRef<{ id: number; x: number; y: number; fromX: number; fromY: number; w: number; h: number } | null>(
    null,
  );

  const startPan = useCallback(
    (e: React.PointerEvent) => {
      // Belt and braces with the image's draggable={false}: this also stops the
      // text-selection drag that would otherwise fight the gesture on desktop.
      e.preventDefault();
      const el = e.currentTarget as HTMLElement;
      const box = el.getBoundingClientRect();
      el.setPointerCapture(e.pointerId);
      pan.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        fromX: adjust.x,
        fromY: adjust.y,
        w: box.width || 1,
        h: box.height || 1,
      };
    },
    [adjust.x, adjust.y],
  );

  const movePan = useCallback(
    (e: React.PointerEvent) => {
      const p = pan.current;
      if (!p || p.id !== e.pointerId) return;

      // Measured from where the drag began rather than accumulated per event,
      // so a dropped frame cannot make the photo drift away from the finger.
      // 1.6 spans the useful range across one full swipe of the preview.
      onAdjust({
        ...adjust,
        x: p.fromX + ((e.clientX - p.x) / p.w) * 1.6,
        y: p.fromY + ((e.clientY - p.y) / p.h) * 1.6,
      });
    },
    [adjust, onAdjust],
  );

  const endPan = useCallback((e: React.PointerEvent) => {
    if (pan.current?.id === e.pointerId) pan.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  }, []);

  return (
    <main className="relative z-10 min-h-[100svh] bg-goa">
      <div className="u-grid-bg absolute inset-0" aria-hidden />

      <div className="relative mx-auto w-full max-w-7xl px-5 pt-8 pb-28 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="u-eyebrow inline-flex items-center gap-2 border-b-2 border-transparent pb-1 text-sun transition hover:border-sun"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M16 10H5m0 0 4-4m-4 4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          BACK TO MY IDENTITY
        </button>

        <header className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <h1 className="u-display text-[clamp(2.4rem,8vw,4.5rem)] text-paper">
            Edit your <span className="text-sun italic">identity.</span>
          </h1>
          <p className="u-eyebrow text-[0.58rem] text-olive">
            EVERY CHANGE REPRINTS THE CARD INSTANTLY
          </p>
        </header>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] lg:items-start">
          {/* ------------------------------------------------------ preview */}
          {/* Pinned on phones too: the controls sit below the fold, and
              adjusting a crop you cannot see is not adjusting anything. */}
          <div className="order-1 sticky top-0 z-20 [--preview-cap:38svh] lg:order-2 lg:top-8 lg:[--preview-cap:200vh]">
            <div className="-mx-5 border-b-[3px] border-ink bg-goa px-5 pt-3 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
              <div className="border-[3px] border-ink bg-paper p-3 shadow-[8px_8px_0_#111111] sm:p-5">
                <p className="u-eyebrow mb-3 text-center text-[0.55rem] text-ink/60 sm:mb-4">
                  LIVE PREVIEW · DRAG TO REPOSITION
                </p>

                {/* Drag anywhere on the card to reposition the photo — the
                    sliders below do the same thing for people who would rather
                    nudge it precisely. */}
                <div
                  className="touch-none select-none [cursor:grab] active:[cursor:grabbing]"
                  onPointerDown={startPan}
                  onPointerMove={movePan}
                  onPointerUp={endPan}
                  onPointerCancel={endPan}
                >
                  <GeneratorPreview
                    url={render.url}
                    format={format}
                    rendering={render.rendering}
                    name={identity.name}
                    title={identity.title}
                    builderId={identity.builderId}
                    locked={locked}
                    maxHeight="var(--preview-cap,200vh)"
                  />
                </div>

              </div>
            </div>

            <div className="mt-5 hidden lg:block">
              <button type="button" className="u-btn u-btn-primary w-full" onClick={onLock}>
                {locked ? '✓ Identity locked' : 'Lock my identity'}
              </button>
            </div>
          </div>

          {/* ----------------------------------------------------- controls */}
          <div className="order-2 space-y-7 lg:order-1">
            <Panel title="Identity" n="01">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Name"
                  value={values.name}
                  max={40}
                  placeholder="Kshitij Deshmukh"
                  onChange={(v) => onChange({ name: v })}
                />
                <Field
                  label="Role"
                  value={values.role}
                  max={34}
                  placeholder="Full Stack Developer"
                  onChange={(v) => onChange({ role: v })}
                />
              </div>

              <div className="mt-5">
                <Field
                  label="Builder title"
                  value={values.titleOverride}
                  max={42}
                  placeholder={generatedTitle}
                  onChange={(v) => onChange({ titleOverride: v })}
                  hint="LEAVE EMPTY TO KEEP THE TITLE WE ISSUED."
                />
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button type="button" className="u-chip !min-h-9" onClick={onNewTitle}>
                    ↻ Another title
                  </button>
                  {values.titleOverride && (
                    <button
                      type="button"
                      className="u-chip !min-h-9"
                      onClick={() => onChange({ titleOverride: '' })}
                    >
                      ↺ Use issued title
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field
                  label="Tagline"
                  value={values.taglineOverride}
                  max={60}
                  placeholder={identity.tagline}
                  onChange={(v) => onChange({ taglineOverride: v })}
                />
                <Field
                  label="Location"
                  value={values.location}
                  max={28}
                  placeholder="GOA, INDIA"
                  onChange={(v) => onChange({ location: v })}
                />
              </div>

              <div className="mt-5">
                <Field
                  label="Stack"
                  value={values.stack}
                  max={60}
                  placeholder="React • Node • AI"
                  onChange={(v) => onChange({ stack: v })}
                  hint="FIRST FOUR ITEMS ARE PRINTED AS CHIPS."
                />
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <Field
                  label="X handle"
                  value={values.handle}
                  max={20}
                  placeholder="@yourhandle"
                  onChange={(v) => onChange({ handle: v })}
                />
                <Field
                  label="GitHub"
                  value={values.github}
                  max={30}
                  placeholder="username"
                  onChange={(v) => onChange({ github: v })}
                />
                <Field
                  label="LinkedIn"
                  value={values.linkedin}
                  max={40}
                  placeholder="in/username"
                  onChange={(v) => onChange({ linkedin: v })}
                />
              </div>

              <fieldset className="mt-6 border-t-[3px] border-ink pt-5">
                <legend className="u-label bg-paper pr-3 text-goa">Builder vibe</legend>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {BUILDER_VIBES.map((vibe) => {
                    const active = values.vibeChosen && values.vibeId === vibe.id;
                    return (
                      <button
                        key={vibe.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onChange(active ? { vibeChosen: false } : { vibeId: vibe.id, vibeChosen: true })
                        }
                        className={`u-chip justify-center !min-h-11 !text-[0.6rem] ${active ? 'u-chip-on' : ''}`}
                      >
                        <span aria-hidden>{vibe.emoji}</span>
                        {vibe.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </Panel>

            <Panel title="Photo" n="02">
              <PhotoAdjuster value={adjust} onChange={onAdjust} />
            </Panel>

            <Panel title="Style" n="03">
              <p className="u-label mb-3 text-goa">Plate</p>
              <ThemePicker
                value={identity.themeId}
                onChange={onTheme}
                columns="grid-cols-2 sm:grid-cols-3"
              />

              <p className="u-label mt-7 mb-3 text-goa">Format</p>
              <FormatSwitcher value={format} onChange={onFormat} />
            </Panel>

            <div className="lg:hidden">
              <button type="button" className="u-btn u-btn-primary w-full" onClick={onLock}>
                {locked ? '✓ Identity locked' : 'Lock my identity'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <MotifRule pattern="x-paper" className="bg-goa-deep" height="2.2rem" />
    </main>
  );
}

/* ---------------------------------------------------------------- pieces */

function Panel({ title, n, children }: { title: string; n: string; children: React.ReactNode }) {
  return (
    <section className="relative border-[3px] border-ink bg-paper p-5 shadow-[8px_8px_0_#111111] sm:p-6">
      <span
        aria-hidden
        className="u-eyebrow absolute -top-4 left-5 border-2 border-ink bg-sun px-2.5 py-1 text-[0.55rem] text-ink"
      >
        {n}
      </span>
      <h2 className="u-display mt-2 mb-5 text-3xl text-goa">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  value,
  max,
  placeholder,
  hint,
  onChange,
}: {
  label: string;
  value: string;
  max: number;
  placeholder?: string;
  hint?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="u-label mb-2 text-goa">
        {label}
      </label>
      <input
        id={id}
        className="u-field"
        value={value}
        maxLength={max}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <p className="u-eyebrow mt-2 text-[0.5rem] leading-[2] text-ink/55">{hint}</p>}
    </div>
  );
}
