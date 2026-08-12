import { useEffect, useRef, useState } from 'react';
import type { Format, IdentityInput, LoadedPhoto, PhotoAdjust } from '../types';
import { canvasToBlob, createCanvas } from '../utils/canvasRenderer';
import { renderPFP } from '../utils/renderPFP';
import { renderIDCard } from '../utils/renderIDCard';

export interface RenderState {
  url: string | null;
  blob: Blob | null;
  rendering: boolean;
  error: string | null;
}

/**
 * Renders the current identity into an offscreen canvas and keeps the PNG blob
 * around.
 *
 * Exporting eagerly rather than on click matters for two reasons: the download
 * is instantaneous, and `navigator.share` still counts as being inside the
 * user's gesture — awaiting a canvas export first breaks file sharing on iOS.
 */
export function useIdentityRender(
  photo: LoadedPhoto | null,
  identity: IdentityInput | null,
  format: Format,
  adjust: PhotoAdjust,
  enabled: boolean,
): RenderState {
  const [state, setState] = useState<RenderState>({
    url: null,
    blob: null,
    rendering: false,
    error: null,
  });

  const runId = useRef(0);
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !photo || !identity) return;

    const id = ++runId.current;
    let cancelled = false;

    setState((s) => ({ ...s, rendering: true, error: null }));

    (async () => {
      try {
        const canvas = createCanvas(1, 1);
        const job = { photo, identity, adjust };

        if (format === 'pfp') await renderPFP(job, canvas);
        else await renderIDCard(job, canvas);

        const blob = await canvasToBlob(canvas, 'image/png');
        if (cancelled || id !== runId.current) return;

        if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
        const url = URL.createObjectURL(blob);
        lastUrl.current = url;

        setState({ url, blob, rendering: false, error: null });
      } catch {
        if (cancelled || id !== runId.current) return;
        setState({
          url: null,
          blob: null,
          rendering: false,
          error: "We couldn't build that one. Try another photo or a different frame.",
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [photo, identity, format, adjust, enabled]);

  useEffect(
    () => () => {
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
    },
    [],
  );

  return state;
}
