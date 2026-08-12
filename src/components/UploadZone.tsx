import { useCallback, useId, useRef, useState } from 'react';
import { ACCEPT_ATTR } from '../utils/imageProcessing';
import type { LoadedPhoto } from '../types';
import { focalPhotoStyle } from '../utils/previewStyle';

interface Props {
  photo: LoadedPhoto | null;
  busy: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
}

/** A painted sign nailed to the wall, not a dashed grey drop zone. */
export default function UploadZone({ photo, busy, onPick, onClear }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const inputId = useId();

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (file) onPick(file);
    },
    [onPick],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  if (photo) {
    return (
      <div className="a-stamp flex flex-wrap items-center gap-4 border-[3px] border-ink bg-sun p-4 shadow-[6px_6px_0_#111111]">
        <div className="h-20 w-20 shrink-0 overflow-hidden border-[3px] border-ink bg-paper">
          <img
            src={photo.previewUrl}
            alt="The photo you uploaded, ready to be framed"
            className="h-full w-full"
            style={focalPhotoStyle(photo)}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="u-display text-2xl text-goa">Photo locked in.</p>
          <p className="u-eyebrow mt-1 text-[0.58rem] text-ink/75">
            {photo.width}×{photo.height}
            {photo.focal.source !== 'default' && ' · FOCAL POINT DETECTED'}
          </p>
        </div>
        <button type="button" className="u-btn u-btn-ghost !min-h-11 !px-4" onClick={onClear}>
          Replace
        </button>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`relative border-[3px] border-ink p-8 text-center transition-[background-color,box-shadow,transform] duration-150 sm:p-12 ${
        dragging
          ? 'translate-x-[-3px] translate-y-[-3px] bg-sun shadow-[9px_9px_0_#111111]'
          : 'bg-paper shadow-[6px_6px_0_#111111]'
      }`}
    >
      {/* Printed border motif inside the sign. */}
      <span aria-hidden className="p-x-ink pointer-events-none absolute inset-x-3 top-3 h-5 opacity-30" />
      <span aria-hidden className="p-x-ink pointer-events-none absolute inset-x-3 bottom-3 h-5 opacity-30" />

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPT_ATTR}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          handleFiles(e.target.files);
          // Reset so picking the same file twice still fires a change event.
          e.target.value = '';
        }}
      />

      <div
        aria-hidden
        className={`mx-auto mt-3 mb-5 grid h-16 w-16 place-items-center border-[3px] border-ink bg-pink shadow-[4px_4px_0_#111111] transition-transform duration-200 ${
          dragging ? 'scale-110 -rotate-6' : ''
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="#FFF9E8" strokeWidth="2.4">
          <path d="M12 16V4m0 0L7 9m5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" />
        </svg>
      </div>

      <p className="u-display text-[clamp(1.8rem,6vw,2.8rem)] text-goa">
        {dragging ? 'Let it go.' : 'Drop your photo.'}
      </p>
      <p className="u-eyebrow mx-auto mt-3 max-w-sm text-[0.58rem] leading-[2] text-ink/75">
        JPG · PNG · WEBP · IPHONE HEIC — ANY SHAPE. WE FIND THE FACE AND CROP IT FOR YOU.
      </p>

      <p className="u-eyebrow my-5 text-[0.6rem] text-pink">— OR —</p>

      <label htmlFor={inputId} className="u-btn u-btn-primary cursor-pointer">
        {busy ? 'Reading photo…' : 'Choose Photo'}
      </label>

      <p className="u-eyebrow mt-6 mb-3 text-[0.55rem] text-ink/60">
        PROCESSED IN YOUR BROWSER. NEVER UPLOADED.
      </p>
    </div>
  );
}
