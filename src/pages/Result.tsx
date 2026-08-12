import FormatSwitcher from '../components/FormatSwitcher';
import GeneratorPreview from '../components/GeneratorPreview';
import ThemePicker from '../components/ThemePicker';
import { Leaf, MotifRule, PalmTree } from '../components/Ornaments';
import type { Format, IdentityInput } from '../types';
import type { RenderState } from '../hooks/useIdentityRender';

interface Props {
  identity: IdentityInput;
  format: Format;
  render: RenderState;
  sharing: boolean;
  locked: boolean;
  onFormat: (format: Format) => void;
  onTheme: (id: string) => void;
  onEdit: () => void;
  onDownload: () => void;
  onShare: () => void;
  onStartOver: () => void;
}

export default function Result(props: Props) {
  const {
    identity,
    format,
    render,
    sharing,
    locked,
    onFormat,
    onTheme,
    onEdit,
    onDownload,
    onShare,
    onStartOver,
  } = props;

  return (
    <main className="relative z-10">
      {/* ------------------------------------------------------- issue band */}
      <section className="u-grid-bg relative overflow-hidden bg-goa px-5 pt-10 pb-14 text-center sm:px-8">
        <PalmTree className="pointer-events-none absolute -left-8 -bottom-4 hidden h-56 origin-bottom animate-sway lg:block" />
        <Leaf className="pointer-events-none absolute top-8 right-10 hidden h-24 rotate-12 opacity-70 lg:block" />

        <div className="relative mx-auto max-w-3xl">
          <p className="u-eyebrow text-[0.58rem] text-olive">
            {identity.builderId} · WELCOME TO THE BUILDER GRID
          </p>

          <h1 className="u-display mt-5 text-[clamp(2.2rem,7vw,4rem)] text-paper">
            Your builder identity is ready.
          </h1>

          <p
            key={identity.title}
            className="a-pop u-display mt-4 text-[clamp(1.8rem,6vw,3.4rem)] text-sun italic"
          >
            {identity.title}
          </p>
        </div>
      </section>

      <MotifRule pattern="x-paper" className="bg-goa-deep" height="2.2rem" />

      {/* ------------------------------------------------------- credential */}
      <section className="px-5 py-14 sm:px-8">
        <div className="mx-auto grid w-full max-w-6xl gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start">
          <div className="min-w-0">
            <GeneratorPreview
              url={render.url}
              format={format}
              rendering={render.rendering}
              name={identity.name}
              title={identity.title}
              builderId={identity.builderId}
              locked={locked}
            />
          </div>

          <div className="min-w-0 space-y-8">
            {/* Credential status — the thing that makes it feel issued. */}
            <div
              className={`border-[3px] border-ink p-4 shadow-[6px_6px_0_#111111] ${
                locked ? 'bg-sun' : 'bg-paper'
              }`}
            >
              <p className="u-eyebrow text-[0.55rem] text-ink/70">
                {locked ? '✓ IDENTITY LOCKED' : 'DRAFT — NOT YET LOCKED'}
              </p>
              <p className="u-display mt-2 text-3xl text-goa">{identity.builderId}</p>
              <p className="u-eyebrow mt-2 text-[0.5rem] leading-[2] text-ink/60">
                {locked
                  ? 'VERIFIED BUILDER · HACKER HOUSE GOA 2026'
                  : 'EDIT YOUR CARD, THEN LOCK IT TO ISSUE THE CREDENTIAL.'}
              </p>
            </div>

            <div className="space-y-3">
              {/* Editing is the differentiator, so it leads. */}
              <button type="button" className="u-btn u-btn-primary w-full" onClick={onEdit}>
                ✎ Edit card
              </button>
              <button
                type="button"
                className="u-btn u-btn-secondary w-full"
                onClick={onShare}
                disabled={!render.blob || sharing}
              >
                {sharing ? 'Opening X…' : 'Share to X'}
              </button>
              <button
                type="button"
                className="u-btn u-btn-ghost w-full"
                onClick={onDownload}
                disabled={!render.blob}
              >
                Download PNG
              </button>
              <button type="button" className="u-btn u-btn-ghost w-full !min-h-12" onClick={onStartOver}>
                Create another
              </button>
            </div>

            <div>
              <h2 className="u-label mb-3 text-goa">Format</h2>
              <FormatSwitcher value={format} onChange={onFormat} />
              <p className="u-eyebrow mt-3 text-[0.5rem] leading-[2] text-ink/60">
                SWITCHING KEEPS YOUR PHOTO AND DETAILS — NOTHING TO REDO.
              </p>
            </div>

            <div>
              <h2 className="u-label mb-3 text-goa">Plate</h2>
              <ThemePicker value={identity.themeId} onChange={onTheme} columns="grid-cols-3" />
            </div>

            <p className="u-eyebrow text-center text-[0.55rem] leading-[2] text-ink/60">
              PUT IT ON THE TIMELINE WITH <span className="text-pink">#FRAMEINGOA</span>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
