import BuilderForm, { type FormValues } from '../components/BuilderForm';
import UploadZone from '../components/UploadZone';
import { Leaf, MotifRule, PalmTree } from '../components/Ornaments';
import type { LoadedPhoto } from '../types';

interface Props {
  photo: LoadedPhoto | null;
  photoBusy: boolean;
  values: FormValues;
  nameError: string | null;
  canGenerate: boolean;
  onPickPhoto: (file: File) => void;
  onClearPhoto: () => void;
  onChange: (patch: Partial<FormValues>) => void;
  onGenerate: () => void;
  onBack: () => void;
}

/** A numbered plate on the poster rather than a card in a form. */
function Step({
  n,
  title,
  hint,
  children,
}: {
  n: string;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <section className="relative border-[3px] border-ink bg-paper p-5 shadow-[8px_8px_0_#111111] sm:p-8">
      <span
        aria-hidden
        className="u-eyebrow absolute -top-4 left-5 border-2 border-ink bg-sun px-2.5 py-1 text-[0.6rem] text-ink"
      >
        STEP {n}
      </span>

      <header className="mt-2 mb-6 flex items-end justify-between gap-4">
        <h2 className="u-display text-[clamp(1.7rem,5vw,2.6rem)] text-goa">{title}</h2>
        <span aria-hidden className="p-x-ink hidden h-5 w-24 opacity-30 sm:block" />
      </header>
      <p className="sr-only">{hint}</p>
      {children}
    </section>
  );
}

/** Both steps live on one screen: the brief asks for a two-step *feeling*
 *  without a wizard the user can get stuck halfway through. */
export default function Generator(props: Props) {
  const {
    photo,
    photoBusy,
    values,
    nameError,
    canGenerate,
    onPickPhoto,
    onClearPhoto,
    onChange,
    onGenerate,
    onBack,
  } = props;

  return (
    <main className="relative z-20">
      {/* --------------------------------------------------------- title band */}
      <section className="u-grid-bg relative overflow-hidden bg-goa px-5 pt-8 pb-14 sm:px-8 sm:pt-10 sm:pb-16">
        <PalmTree className="pointer-events-none absolute -right-10 -bottom-6 hidden h-64 origin-bottom animate-sway lg:block" />
        <Leaf className="pointer-events-none absolute top-6 right-1/3 hidden h-24 rotate-12 opacity-70 xl:block" />

        <div className="relative mx-auto w-full max-w-4xl">
          <button
            type="button"
            onClick={onBack}
            className="u-eyebrow inline-flex items-center gap-2 border-b-2 border-transparent pb-1 text-sun transition hover:border-sun"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M16 10H5m0 0 4-4m-4 4 4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            BACK TO COVER
          </button>

          <h1 className="u-display mt-7 text-[clamp(2.6rem,11vw,6rem)] text-paper">
            Build your
            <br />
            <span className="text-sun italic">identity.</span>
          </h1>

          <p className="u-eyebrow mt-6 text-[0.6rem] text-olive">
            TWO STEPS · PHOTO IN · IDENTITY OUT
          </p>
        </div>
      </section>

      <MotifRule pattern="x-paper" className="bg-goa-deep" height="2.2rem" />

      {/* ------------------------------------------------------------ plates */}
      <div className="mx-auto w-full max-w-4xl px-5 pt-12 pb-44 sm:px-8">
        <div className="space-y-12">
          <Step n="01" title="Upload your photo" hint="Choose or drop a photo of yourself.">
            <UploadZone photo={photo} busy={photoBusy} onPick={onPickPhoto} onClear={onClearPhoto} />
          </Step>

          <Step n="02" title="Customise your builder identity" hint="Tell us who you are.">
            <BuilderForm values={values} onChange={onChange} nameError={nameError} />
          </Step>
        </div>
      </div>

      {/* Thumb-reachable on phones, out of the way on desktop. A printed strip
          rather than a floating blurred bar. Sits above the page footer, which
          scrolls underneath it. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-ink bg-paper px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-4xl items-center gap-5">
          <p className="u-eyebrow hidden flex-1 text-[0.6rem] leading-[1.9] text-ink/70 sm:block">
            {canGenerate ? 'EVERYTHING WE NEED. LET’S GO.' : 'ADD A PHOTO, YOUR NAME AND YOUR STACK.'}
          </p>
          <button
            type="button"
            className="u-btn u-btn-primary w-full sm:w-auto"
            disabled={!canGenerate}
            onClick={onGenerate}
          >
            Generate My Identity
          </button>
        </div>
      </div>
    </main>
  );
}
