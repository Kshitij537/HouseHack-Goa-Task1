export const config = { runtime: 'edge' };

/**
 * Where a public blob lives, without asking.
 *
 * The `@vercel/blob` SDK cannot run here — it imports `undici` and
 * `node:stream`, which the Edge runtime refuses to bundle — and its `list()`
 * was only ever being used to look up two pathnames this function already
 * knows. Public blob URLs are deterministic: the store id is the fourth
 * underscore-delimited segment of the read-write token, exactly as the SDK's
 * own `constructBlobUrl` builds it.
 */
function publicBlobUrl(token: string, pathname: string): string {
  const storeId = token.split('_')[3] ?? '';
  return `https://${storeId}.public.blob.vercel-storage.com/${pathname}`;
}

interface Meta {
  name: string;
  title: string;
  role: string;
  stack: string;
  tagline: string;
  location: string;
  handle: string;
  github: string;
  linkedin: string;
  format: string;
  builderId: string;
}

const EMPTY: Meta = {
  name: 'A builder',
  title: 'THE NEXT-GEN BUILDER',
  role: '',
  stack: '',
  tagline: '',
  location: '',
  handle: '',
  github: '',
  linkedin: '',
  format: 'card',
  builderId: '',
};

/**
 * The public builder profile behind /s/:id.
 *
 * Two jobs. First, X's card crawler does not run JavaScript, so the OG tags —
 * including og:image pointing at the stored card — are rendered server-side
 * here; a link shared to X must preview the builder's actual credential, not a
 * generic site thumbnail. Second, it is the front door for everyone who sees
 * that post, which is why the page ends in one loud CTA and nothing else.
 */
export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const id = (url.searchParams.get('id') ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 16);
  const origin = url.origin;

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!id || !token) return notFound(origin);

  const imageUrl = publicBlobUrl(token, `identities/${id}.png`);
  const metaUrl = publicBlobUrl(token, `identities/${id}.json`);

  // The card has to exist before we promise X an og:image for it.
  try {
    const head = await fetch(imageUrl, { method: 'HEAD' });
    if (!head.ok) return notFound(origin);
  } catch {
    return notFound(origin);
  }

  let meta = EMPTY;
  try {
    const res = await fetch(metaUrl);
    if (res.ok) meta = { ...meta, ...(await res.json()) };
  } catch {
    /* metadata is a nicety; the image is the point */
  }

  const title = `${meta.name} — ${meta.title} | Hacker House Goa 2026`;
  const description = [
    `Verified builder passport${meta.builderId ? ` ${meta.builderId}` : ''}.`,
    meta.role,
    'Official Hacker House Goa 2026 digital builder identity. Build yours. #FrameInGoa',
  ]
    .filter(Boolean)
    .join(' · ');

  return html(page({ title, description, imageUrl, origin, pageUrl: `${origin}/s/${id}`, meta }), 200);
}

interface PageData {
  title: string;
  description: string;
  imageUrl: string;
  origin: string;
  /** Canonical address of this profile, which is what X unfurls. */
  pageUrl: string;
  meta: Meta;
}

function page(d: PageData): string {
  const { meta } = d;
  const stack = meta.stack
    .split(/[,|•·/]+|\s+\+\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);

  const links = [
    meta.handle && { label: `X/${meta.handle.replace(/^@/, '')}`, href: `https://x.com/${meta.handle.replace(/^@/, '')}` },
    meta.github && { label: `GH/${meta.github.replace(/^@/, '')}`, href: `https://github.com/${meta.github.replace(/^@/, '')}` },
    meta.linkedin && {
      label: `IN/${meta.linkedin.replace(/^@/, '').replace(/^.*linkedin\.com\/in\//, '')}`,
      href: `https://linkedin.com/in/${meta.linkedin.replace(/^@/, '').replace(/^.*linkedin\.com\/in\//, '')}`,
    },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  // 4:5 cards and 1:1 frames both preview best as a large summary card.
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#08713F">
<title>${esc(d.title)}</title>
<meta name="description" content="${esc(d.description)}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="Hacker House Goa 2026 — Builder Identity">
<meta property="og:title" content="${esc(d.title)}">
<meta property="og:description" content="${esc(d.description)}">
<meta property="og:url" content="${esc(d.pageUrl)}">
<meta property="og:image" content="${esc(d.imageUrl)}">
<meta property="og:image:alt" content="${esc(meta.name)}'s Hacker House Goa 2026 builder passport">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(d.title)}">
<meta name="twitter:description" content="${esc(d.description)}">
<meta name="twitter:image" content="${esc(d.imageUrl)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..900;1,6..96,400..900&family=IBM+Plex+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<style>
  :root{--goa:#08713F;--deep:#005C35;--paper:#FFF9E8;--sun:#FFD900;--pink:#FF007A;--ink:#111111;--olive:#A8C94A;color-scheme:light}
  *{box-sizing:border-box}
  body{margin:0;background:var(--goa);color:var(--paper);
    font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace;
    background-image:linear-gradient(rgba(255,249,232,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,249,232,.06) 1px,transparent 1px);
    background-size:54px 54px}
  .band{height:34px;background-repeat:repeat-x;background-position:center;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28'%3E%3Cg stroke='%23FFF9E8' stroke-width='2.4' stroke-linecap='round'%3E%3Cpath d='M9 9l10 10M19 9L9 19'/%3E%3C/g%3E%3C/svg%3E")}
  header{border-bottom:3px solid var(--ink);background:var(--paper);color:var(--ink);
    display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:.9rem 1.25rem;
    font-size:.62rem;letter-spacing:.24em;text-transform:uppercase;font-weight:700}
  main{max-width:60rem;margin:0 auto;padding:2.5rem 1.25rem 4rem}
  .grid{display:grid;gap:2.5rem}
  @media(min-width:56rem){.grid{grid-template-columns:minmax(0,22rem) minmax(0,1fr);align-items:start}}
  figure{margin:0}
  img{width:100%;height:auto;display:block;border:3px solid var(--ink);box-shadow:10px 10px 0 var(--ink)}
  .eyebrow{font-size:.62rem;letter-spacing:.26em;text-transform:uppercase;color:var(--sun);margin:0 0 1rem}
  h1{font-family:'Bodoni Moda',Georgia,serif;font-weight:700;line-height:.9;letter-spacing:-.015em;
    font-size:clamp(2.4rem,8vw,4.4rem);margin:0 0 .4rem;color:var(--paper)}
  .title{font-family:'Bodoni Moda',Georgia,serif;font-style:italic;font-weight:700;color:var(--sun);
    font-size:clamp(1.6rem,5vw,2.6rem);line-height:1;margin:0 0 1.5rem}
  .role{font-size:.7rem;letter-spacing:.2em;text-transform:uppercase;color:var(--olive);margin:0 0 1.75rem}
  .tagline{border-left:3px solid var(--sun);padding-left:1rem;margin:0 0 2rem;font-size:.8rem;line-height:1.9}
  ul.stack{list-style:none;display:flex;flex-wrap:wrap;gap:.6rem;padding:0;margin:0 0 2rem}
  ul.stack li{border:2px solid var(--ink);background:var(--paper);color:var(--ink);padding:.5rem .8rem;
    font-size:.62rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;box-shadow:3px 3px 0 var(--ink)}
  .cred{border:3px solid var(--ink);background:var(--paper);color:var(--ink);box-shadow:6px 6px 0 var(--ink);
    padding:1.1rem 1.25rem;display:flex;flex-wrap:wrap;gap:1rem;justify-content:space-between;align-items:center;margin:0 0 2rem}
  .cred b{display:block;font-family:'Bodoni Moda',Georgia,serif;font-size:1.6rem;letter-spacing:.02em}
  .cred span{font-size:.58rem;letter-spacing:.24em;text-transform:uppercase;opacity:.75}
  .verified{background:var(--sun);border:2px solid var(--ink);padding:.5rem .75rem;font-size:.6rem;
    font-weight:700;letter-spacing:.16em;text-transform:uppercase}
  .links{display:flex;flex-wrap:wrap;gap:.75rem;margin:0 0 2.5rem;padding:0;list-style:none}
  .links a{color:var(--paper);font-size:.64rem;letter-spacing:.16em;text-transform:uppercase;
    border-bottom:2px solid var(--sun);text-decoration:none;padding-bottom:.15rem}
  a.cta{display:inline-flex;align-items:center;gap:.6rem;min-height:3.4rem;padding:0 1.6rem;
    background:var(--sun);color:var(--goa);border:2px solid var(--ink);box-shadow:6px 6px 0 var(--ink);
    font-weight:700;font-size:.78rem;letter-spacing:.16em;text-transform:uppercase;text-decoration:none;
    transition:transform .12s ease,box-shadow .12s ease}
  a.cta:hover{transform:translate(-3px,-3px);box-shadow:9px 9px 0 var(--ink)}
  footer{border-top:3px solid var(--ink);background:var(--deep);padding:1.25rem;text-align:center;
    font-size:.58rem;letter-spacing:.24em;text-transform:uppercase;color:var(--olive)}
</style>
</head>
<body>
<header><span>Hacker House Goa · 2026</span><span>Builder Passport</span></header>
<div class="band"></div>
<main>
  <div class="grid">
    <figure>
      <img src="${esc(d.imageUrl)}" alt="${esc(meta.name)}'s Hacker House Goa 2026 builder passport" width="1080" height="1350">
    </figure>
    <div>
      <p class="eyebrow">Verified builder identity${meta.location ? ` · ${esc(meta.location)}` : ''}</p>
      <h1>${esc(meta.name)}</h1>
      <p class="title">${esc(meta.title)}</p>
      ${meta.role ? `<p class="role">${esc(meta.role)}</p>` : ''}
      ${meta.tagline ? `<p class="tagline">${esc(meta.tagline)}</p>` : ''}
      ${stack.length ? `<ul class="stack">${stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
      <div class="cred">
        <div><span>Builder ID</span><b>${esc(meta.builderId || 'HH26-GOA000')}</b></div>
        <div class="verified">✓ Verified Builder</div>
      </div>
      ${links.length ? `<ul class="links">${links.map((l) => `<li><a href="${esc(l.href)}" rel="nofollow noopener">${esc(l.label)}</a></li>`).join('')}</ul>` : ''}
      <a class="cta" href="${esc(d.origin)}/">Build your own card →</a>
    </div>
  </div>
</main>
<div class="band"></div>
<footer>Build · Ship · Connect — #FrameInGoa</footer>
</body>
</html>`;
}

function notFound(origin: string): Response {
  return html(
    `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Identity not found — Hacker House Goa 2026</title>
<meta http-equiv="refresh" content="3;url=${esc(origin)}/"></head>
<body style="margin:0;min-height:100svh;display:grid;place-items:center;background:#08713F;color:#FFF9E8;font-family:ui-monospace,Menlo,monospace;text-align:center;padding:2rem">
<div><h1 style="font-family:Georgia,serif;margin:0 0 .5rem;font-size:2rem">That identity has expired.</h1>
<p style="color:#A8C94A;font-size:.7rem;letter-spacing:.2em;text-transform:uppercase">Taking you somewhere you can build a new one…</p>
<a style="color:#FFD900" href="${esc(origin)}/">Build your identity</a></div>
</body></html>`,
    404,
  );
}

function html(body: string, status: number): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Long enough that the X crawler and the first visitors hit cache.
      'cache-control': status === 200 ? 'public, max-age=300, s-maxage=86400' : 'no-store',
    },
  });
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
