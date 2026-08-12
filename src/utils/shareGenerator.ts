import type { Format, IdentityInput } from '../types';
import { downloadBlob, slugify } from './download';
import { buildPost } from './sharePost';

/** Outcome of a share attempt, so the UI can explain what actually happened
 *  instead of pretending every platform behaves the same. */
export type ShareOutcome =
  | { kind: 'native'; message: string }
  | { kind: 'share-page'; url: string; message: string }
  | { kind: 'intent-with-download'; message: string }
  | { kind: 'cancelled' };

export class ShareError extends Error {}

const PROD_FALLBACK_ORIGIN = 'https://hhgoa2026.vercel.app';

/* ---------------------------------------------------------------- caption */

/** The default post, used when the share panel has not supplied edited text. */
export function buildCaption(identity: IdentityInput, profileUrl?: string | null): string {
  return buildPost('official', { identity, profileUrl, appUrl: appOrigin() });
}

export function appOrigin(): string {
  const configured = import.meta.env.VITE_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      /* Ignore invalid env and fall back below. */
    }
  }

  if (typeof window === 'undefined') return PROD_FALLBACK_ORIGIN;

  const { origin, hostname } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0') {
    return PROD_FALLBACK_ORIGIN;
  }
  return origin;
}

export function buildIntentUrl(text: string, url?: string): string {
  const params = new URLSearchParams({ text });
  if (url) params.set('url', url);
  return `https://x.com/intent/post?${params.toString()}`;
}

/* ------------------------------------------------------------ share flows */

/**
 * Whether this browser will take the native-share route, answerable
 * synchronously so the caller can skip pre-opening a pop-up it will never use.
 * Without this, phones — where native share is the path that actually works —
 * flash a blank tab open and closed on every share.
 */
export function willShareNatively(blob: Blob, identity: IdentityInput, format: Format): boolean {
  const file = new File([blob], exportFilename(identity, format), { type: 'image/png' });
  return canShareFiles([file]);
}

function canShareFiles(files: File[]): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    navigator.canShare({ files }) &&
    sheetLeadsToX()
  );
}

/**
 * Whether the OS share sheet is actually a route *to X*.
 *
 * Desktop Chrome reports `canShare({ files })` happily, but the sheet it opens
 * is AirDrop, Mail and Messages — X is not in it. Taking that route on a button
 * labelled "Share to X" means the user dismisses a sheet they did not ask for
 * and lands nowhere, so on anything with a mouse we go straight to the
 * composer. On phones and tablets the sheet does contain X, and it is the only
 * route that attaches the actual PNG.
 */
function sheetLeadsToX(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
}

/**
 * Uploads the PNG so a real, crawlable share page exists.
 *
 * The endpoint only exists when the project is deployed with blob storage
 * configured; locally and on a pure static host it 404s and we fall back. That
 * is deliberate — no photo leaves the browser unless the user presses share
 * AND the deployment opted into storage.
 */
export async function createSharePage(
  blob: Blob,
  identity: IdentityInput,
  format: Format,
): Promise<string | null> {
  try {
    const body = new FormData();
    body.append('image', blob, 'identity.png');
    body.append('name', identity.name);
    body.append('title', identity.title);
    body.append('format', format);
    body.append('builderId', identity.builderId);
    // The share page renders a real builder profile, so it needs the profile.
    body.append('role', identity.role);
    body.append('stack', identity.stack);
    body.append('tagline', identity.tagline);
    body.append('location', identity.location);
    body.append('handle', identity.handle);
    body.append('github', identity.github);
    body.append('linkedin', identity.linkedin);

    const res = await fetch(new URL('/api/upload', appOrigin()).toString(), {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { url?: string };
    if (!data.url) return null;

    return new URL(data.url, appOrigin()).toString();
  } catch {
    // Offline, blocked, timed out, or not deployed — the caller degrades.
    return null;
  }
}

export interface ShareOptions {
  blob: Blob;
  identity: IdentityInput;
  format: Format;
  /** Opened synchronously by the click handler so pop-up blockers stay happy. */
  popup?: Window | null;
  /** Post text from the share panel. Falls back to the default post. */
  text?: string;
  /**
   * Share page created earlier — the panel needs the URL before the user
   * presses share so the post can quote it, so it is passed back in rather
   * than uploaded twice.
   */
  shareUrl?: string | null;
}

/**
 * Share to X, best available route first.
 *
 *   1. Web Share Level 2 — the only path that attaches the actual PNG to the
 *      post. This is what fires on iOS and Android, i.e. most attendees.
 *   2. Share page + intent — desktop. The image is stored, a page with correct
 *      og:image is created, and X unfurls a card showing the real graphic.
 *   3. Download + intent — last resort. The file is saved and the composer
 *      opens pre-filled; the user attaches it themselves.
 */
export async function shareToX(opts: ShareOptions): Promise<ShareOutcome> {
  const { blob, identity, format, popup } = opts;
  const filename = exportFilename(identity, format);

  // Reused if the panel already created a share page while the user was
  // editing their post; only uploaded here when it did not.
  const shareUrl = opts.shareUrl ?? (await createSharePage(blob, identity, format));
  const caption = opts.text ?? buildCaption(identity, shareUrl);

  // 1. Native share, which is the only route that attaches the actual PNG.
  //    Reached synchronously when the panel prepared the URL, so the call is
  //    still inside the user's gesture — iOS rejects it otherwise.
  const file = new File([blob], filename, { type: 'image/png' });
  if (canShareFiles([file])) {
    try {
      await navigator.share({ files: [file], text: caption });
      return { kind: 'native', message: 'Shared. Your card went with it.' };
    } catch (err) {
      // A dismissed share sheet is a decision, not a failure — falling through
      // to open x.com would be overriding it.
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { kind: 'cancelled' };
      }
    }
  }

  // 2. Share page + intent: X unfurls the profile page's og:image.
  if (shareUrl) {
    // The post already quotes the profile URL, so passing it again as `url`
    // would append the same link twice.
    const intent = caption.includes(shareUrl)
      ? buildIntentUrl(caption)
      : buildIntentUrl(caption, shareUrl);
    openUrl(intent, popup);
    return {
      kind: 'share-page',
      url: shareUrl,
      message: 'Share page created — X will show your card in the preview.',
    };
  }

  // 3. Download the PNG, open the composer pre-filled on x.com.
  try {
    downloadBlob(blob, filename);
  } catch {
    /* The composer is still worth opening even if the save failed. */
  }
  openUrl(buildIntentUrl(caption), popup);

  return {
    kind: 'intent-with-download',
    message: 'Your PNG is saved — attach it in the X composer that just opened.',
  };
}

function openUrl(url: string, popup?: Window | null) {
  if (popup && !popup.closed) {
    popup.location.href = url;
    popup.focus?.();
    return;
  }
  // `noopener` makes window.open return null even when it succeeded, which
  // made the "pop-up was blocked" fallback fire every time and navigate the
  // builder's own tab away as well. Take the handle, then sever the opener by
  // hand — same protection, and a result we can actually test.
  const win = window.open(url, '_blank');
  if (win) win.opener = null;
  else window.location.href = url;
}

export function exportFilename(identity: IdentityInput, format: Format): string {
  const who = slugify(identity.name, 'builder');
  const kind = format === 'pfp' ? 'pfp' : 'id-card';
  return `hhgoa2026-${kind}-${who}.png`;
}

/** Copies the PNG to the clipboard where supported — handy on desktop for
 *  pasting straight into the X composer. */
export async function copyImageToClipboard(blob: Blob): Promise<boolean> {
  try {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}
