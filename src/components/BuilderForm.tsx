import { useId } from 'react';
import { BUILDER_VIBES } from '../data/builderVibes';

/**
 * The whole identity, in one bag of strings.
 *
 * The intake form asks for the four fields that produce a good card in ten
 * seconds; the rest are filled in later from the editor, which is why they all
 * live here together — there is only ever one source of truth for an identity.
 */
export interface FormValues {
  name: string;
  stack: string;
  role: string;
  handle: string;
  vibeId: string;
  /** Empty means "infer from my stack", which keeps the field optional. */
  vibeChosen: boolean;
  /** Editor-only. Empty means "keep what the generator issued". */
  titleOverride: string;
  taglineOverride: string;
  location: string;
  github: string;
  linkedin: string;
}

interface Props {
  values: FormValues;
  onChange: (patch: Partial<FormValues>) => void;
  nameError?: string | null;
}

const STACK_SUGGESTIONS = ['React • Node • AI', 'Python • ML', 'Rust • Systems', 'Figma • Design', 'Solidity • Web3'];

export default function BuilderForm({ values, onChange, nameError }: Props) {
  const nameId = useId();
  const stackId = useId();
  const roleId = useId();
  const handleId = useId();

  return (
    <div className="space-y-8">
      <div>
        <label htmlFor={nameId} className="u-label mb-2.5 text-goa">
          Name <span className="text-pink">*</span>
        </label>
        <input
          id={nameId}
          className="u-field"
          value={values.name}
          maxLength={40}
          autoComplete="name"
          placeholder="Example: Lewis Hamilton"
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? `${nameId}-err` : undefined}
          onChange={(e) => onChange({ name: e.target.value })}
        />
        {nameError && (
          <p
            id={`${nameId}-err`}
            role="alert"
            className="u-eyebrow mt-3 inline-block border-2 border-ink bg-pink px-2.5 py-1.5 text-[0.58rem] text-white"
          >
            {nameError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={stackId} className="u-label mb-2.5 text-goa">
          Stack / Role <span className="text-pink">*</span>
        </label>
        <input
          id={stackId}
          className="u-field"
          value={values.stack}
          maxLength={60}
          placeholder="React • Node • AI"
          onChange={(e) => onChange({ stack: e.target.value })}
        />
        <div className="mt-4 flex flex-wrap gap-2.5">
          {STACK_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange({ stack: s })}
              className="u-chip !min-h-9 !text-[0.6rem] !normal-case"
            >
              {s}
            </button>
          ))}
        </div>
        <p className="u-eyebrow mt-4 text-[0.55rem] leading-[2] text-ink/70">
          THIS IS WHAT YOUR BUILDER TITLE IS GENERATED FROM.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={roleId} className="u-label mb-2.5 text-goa">
            Title on the card <span className="text-ink/45">(optional)</span>
          </label>
          <input
            id={roleId}
            className="u-field"
            value={values.role}
            maxLength={34}
            placeholder="Builder / Developer"
            onChange={(e) => onChange({ role: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor={handleId} className="u-label mb-2.5 text-goa">
            X handle <span className="text-ink/45">(optional)</span>
          </label>
          <input
            id={handleId}
            className="u-field"
            value={values.handle}
            maxLength={20}
            placeholder="@yourhandle"
            onChange={(e) => onChange({ handle: e.target.value })}
          />
        </div>
      </div>

      <fieldset className="border-t-[3px] border-ink pt-6">
        <legend className="u-label bg-paper pr-3 text-goa">
          What kind of builder are you? <span className="text-ink/45">(optional)</span>
        </legend>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BUILDER_VIBES.map((vibe) => {
            const active = values.vibeChosen && values.vibeId === vibe.id;
            return (
              <button
                key={vibe.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange(
                    active
                      ? { vibeChosen: false }
                      : { vibeId: vibe.id, vibeChosen: true },
                  )
                }
                className={`u-chip justify-center !min-h-12 !text-[0.62rem] ${active ? 'u-chip-on' : ''}`}
              >
                <span aria-hidden>{vibe.emoji}</span>
                {vibe.label}
              </button>
            );
          })}
        </div>
        <p className="u-eyebrow mt-4 text-[0.55rem] leading-[2] text-ink/70">
          SKIP IT AND WE’LL READ YOUR VIBE FROM YOUR STACK.
        </p>
      </fieldset>
    </div>
  );
}
