/**
 * The paper the poster is printed on.
 *
 * Cream ground, an almost-invisible screen-print grain and a faint motif
 * watermark at the edges. Purely decorative, pointer-transparent, and static —
 * the ground should never compete with the type sitting on it.
 */
export default function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-paper" />

      {/* Motif watermark, barely there. */}
      <div className="p-x-ink absolute inset-x-0 top-0 h-40 opacity-[0.05]" />
      <div className="p-diamond-ink absolute inset-x-0 bottom-0 h-40 opacity-[0.05]" />

      <div className="u-noise absolute inset-0 opacity-[0.045] mix-blend-multiply" />
    </div>
  );
}
