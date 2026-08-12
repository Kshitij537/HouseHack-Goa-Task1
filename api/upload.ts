export const config = { runtime: 'edge' };

const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Vercel Blob's REST contract, called directly.
 *
 * The `@vercel/blob` SDK cannot run here: it imports `undici` and `node:stream`,
 * which the Edge runtime refuses to bundle. These are the same endpoint,
 * headers and API version the SDK sends — see `putOptionHeaderMap` and
 * `defaultVercelBlobApiUrl` in the package if this ever needs updating.
 */
const BLOB_API = 'https://vercel.com/api/blob';
const BLOB_API_VERSION = '12';

async function putBlob(
  token: string,
  pathname: string,
  body: BodyInit,
  contentType: string,
  maxAge: number,
): Promise<boolean> {
  const res = await fetch(`${BLOB_API}/?pathname=${encodeURIComponent(pathname)}`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${token}`,
      'x-api-version': BLOB_API_VERSION,
      'x-vercel-blob-access': 'public',
      'x-content-type': contentType,
      // Deterministic pathnames: /s/:id has to be able to find these again.
      // Overwrite stays off, so an id collision fails instead of clobbering
      // somebody else's card.
      'x-add-random-suffix': '0',
      'x-cache-control-max-age': String(maxAge),
    },
    body,
  });
  return res.ok;
}

/**
 * Optional share-page storage.
 *
 * Only reached when the user presses "Share to X" *and* the browser could not
 * attach the file natively. Without BLOB_READ_WRITE_TOKEN this returns 501 and
 * the client falls back to download-plus-intent, so a deployment that does not
 * want to store anything simply does not set the variable.
 *
 * The stored PNG is the finished graphic the user chose to publish — the
 * original upload never leaves the browser at any point.
 */
export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(req),
    });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, req);
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return json({ error: 'Share pages are not enabled on this deployment' }, 501, req);
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: 'Malformed upload' }, 400, req);
  }

  const image = form.get('image');
  if (!(image instanceof File)) return json({ error: 'No image supplied' }, 400, req);
  if (image.type !== 'image/png') return json({ error: 'Only PNG is accepted' }, 415, req);
  if (image.size === 0 || image.size > MAX_BYTES) return json({ error: 'Image out of range' }, 413, req);

  const id = newId();
  // Everything the public builder profile renders. Only what the user typed
  // into their own card is stored — there is no other source.
  const meta = {
    name: clip(form.get('name'), 40),
    title: clip(form.get('title'), 60),
    role: clip(form.get('role'), 40),
    stack: clip(form.get('stack'), 60),
    tagline: clip(form.get('tagline'), 80),
    location: clip(form.get('location'), 40),
    handle: clip(form.get('handle'), 20),
    github: clip(form.get('github'), 40),
    linkedin: clip(form.get('linkedin'), 60),
    format: form.get('format') === 'pfp' ? 'pfp' : 'card',
    builderId: clip(form.get('builderId'), 16),
    createdAt: new Date().toISOString(),
  };

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const MONTH = 60 * 60 * 24 * 30;

  try {
    const [imageOk, metaOk] = await Promise.all([
      putBlob(token, `identities/${id}.png`, image, 'image/png', MONTH),
      putBlob(token, `identities/${id}.json`, JSON.stringify(meta), 'application/json', MONTH),
    ]);
    if (!imageOk || !metaOk) {
      return json({ error: 'Could not create a share page' }, 502, req);
    }
  } catch {
    return json({ error: 'Could not create a share page' }, 502, req);
  }

  return json({ url: `/s/${id}` }, 200, req);
}

/** URL-safe, unguessable, and short enough to sit in a tweet. */
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return [...bytes].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 12);
}

function clip(value: FormDataEntryValue | null, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function json(body: unknown, status: number, req: Request): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      ...corsHeaders(req),
    },
  });
}

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin');
  return {
    'access-control-allow-origin': origin ?? '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    vary: 'origin',
  };
}
