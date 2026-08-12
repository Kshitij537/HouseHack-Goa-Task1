/** Filesystem-safe slug for the exported filename. */
export function slugify(input: string, fallback = 'builder'): string {
  const s = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || fallback;
}

export class DownloadError extends Error {}

/**
 * Saves a blob. The anchor-with-`download` path covers every desktop browser
 * and modern Android/iOS; if the browser refuses it we open the image in a new
 * tab so the user can still long-press or right-click to save rather than
 * hitting a dead end.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);

  try {
    const a = document.createElement('a');
    if (typeof a.download === 'undefined') throw new DownloadError('No download attribute support');

    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch {
    const win = window.open(url, '_blank');
    if (!win) {
      URL.revokeObjectURL(url);
      throw new DownloadError("Your browser blocked the download. Allow pop-ups and try again.");
    }
  } finally {
    // Give the browser a beat to start the transfer before releasing the URL.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
