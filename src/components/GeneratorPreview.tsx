import type { Format } from '../types';
import { RegisterMark } from './Ornaments';

interface Props {
  url: string | null;
  format: Format;
  rendering: boolean;
  name: string;
  title: string;
  /** Credential serial, printed under the stage like a plate number. */
  builderId?: string;
  /** Locked cards get the issued stamp; unlocked ones stay in draft. */
  locked?: boolean;
  /**
   * CSS length capping the card's height — used where the preview has to share
   * the screen with controls, e.g. pinned to the top of a phone while the
   * builder drags the sliders below it.
   */
  maxHeight?: string;
}

/**
 * The credential on its stage.
 *
 * What you see here is the finished PNG — byte for byte what downloads, not a
 * DOM mock-up of it. The stage around it (register marks, plate rules, the
 * offset black shadow) is the only part that is decoration, and it exists so
 * the card reads as a physical object rather than an image in a container.
 */
export default function GeneratorPreview({
  url,
  format,
  rendering,
  name,
  title,
  builderId,
  locked,
  maxHeight,
}: Props) {
  const isPfp = format === 'pfp';

  // Capping height means capping width, since the card's shape is fixed: a
  // max-height alone would clip the aspect-ratio box rather than shrink it.
  const ratio = isPfp ? 1 : 1080 / 1350;
  const widest = isPfp ? '30rem' : '26rem';
  const maxWidth = maxHeight ? `min(${widest}, calc(${maxHeight} * ${ratio}))` : widest;

  return (
    <div className="relative">
      {/* Register marks pin the card to the sheet. */}
      <RegisterMark className="absolute -top-3 -left-3 hidden h-6 w-6 opacity-40 sm:block" />
      <RegisterMark className="absolute -right-3 -bottom-3 hidden h-6 w-6 opacity-40 sm:block" />

      <div
        className={`relative mx-auto border-[3px] border-ink bg-paper shadow-[12px_12px_0_#111111] transition-opacity duration-150 ${
          rendering ? 'opacity-75' : 'opacity-100'
        }`}
        style={{ aspectRatio: isPfp ? '1 / 1' : '1080 / 1350', maxWidth }}
      >
        {url ? (
          <img
            key={url}
            src={url}
            alt={`${name}'s HH Goa 2026 ${isPfp ? 'profile frame' : 'builder ID card'} — ${title}`}
            className="a-pop h-full w-full object-contain"
            // Without this the browser starts its own image drag and fires
            // pointercancel, ending a drag-to-frame gesture a few pixels in.
            draggable={false}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="u-eyebrow text-ink/60">Building your identity…</span>
          </div>
        )}

      </div>

      {/* Plate line — the caption under a printed exhibit. The issued stamp
          lives here rather than over the card, where it would cover the
          credential's own header. */}
      <div className="mx-auto mt-5 flex max-w-[26rem] flex-wrap items-center justify-between gap-2">
        <span className="u-eyebrow text-[0.55rem] text-ink/60">
          {isPfp ? 'PFP · 1024²' : 'BUILDER ID · 1080×1350'}
        </span>
        <span className="flex items-center gap-2">
          {locked && (
            <span className="a-stamp border-2 border-ink bg-sun px-2 py-1 font-mono text-[0.5rem] font-bold tracking-[0.18em] text-ink shadow-[2px_2px_0_#111111]">
              ✓ ISSUED
            </span>
          )}
          {builderId && <span className="u-eyebrow text-[0.55rem] text-ink/60">{builderId}</span>}
        </span>
      </div>

      {isPfp && url && (
        <figure className="absolute -right-2 -bottom-6 hidden text-center sm:block">
          <img
            src={url}
            alt=""
            aria-hidden
            draggable={false}
            className="h-24 w-24 rounded-full border-[3px] border-ink shadow-[4px_4px_0_#111111]"
          />
          <figcaption className="u-eyebrow mt-2 text-[0.5rem] text-ink/60">ON X</figcaption>
        </figure>
      )}
    </div>
  );
}
