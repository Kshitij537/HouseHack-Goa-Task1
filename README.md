# HH Goa 2026 — Builder Identity Generator

> HH Goa doesn't just give you a frame. It gives you a builder identity.

Upload a photo, get issued a **builder title**, and walk away with two social-ready
graphics: a PFP frame built for X's circular avatar crop, and a Builder ID card sized
for the timeline. No login, no signup, no cropping — start to finish in one pass.

```bash
npm install
npm run dev      # http://localhost:5173
```

---

## What it does

| | |
|---|---|
| **PFP Frame** | 1024 × 1024 PNG. Branding lives inside the inscribed circle so it survives X's avatar mask. |
| **Builder ID card** | 1080 × 1350 PNG (4:5 — the tallest ratio X shows uncropped in-timeline). |
| **Builder titles** | 90 titles across 14 disciplines, 46 two-discipline combos, deterministic per person. |
| **Plates** | 5 card themes — Goa Editorial, Builder Passport, Coastal Terminal, Tropical Archive, Night Builder. Ground, ink and ornament change; the lockup and reading order never do. |
| **Builder vibes** | 6 optional personalities, inferred from your stack when you skip the question. |
| **Live editor** | Name, role, title, tagline, location, stack, socials, vibe, plate, format, photo zoom and framing — every change reprints the card immediately. |
| **Builder ID** | `HH26-KSH729`. Deterministic from name + stack, printed on the card, the barcode, the profile page and the post. |
| **Post composer** | Three post templates, editable text, X-accurate character count, copy-to-clipboard. |
| **Builder profile** | `/s/:id` — a server-rendered public credential page with real OG tags, and one CTA back into the tool. |

Everything is composed on `<canvas>` in the browser. There is no render server, and the
uploaded photo is never transmitted during generation.

## The flow

```
land → upload → name + stack (+ optional vibe) → generate
     → reveal (photo · plate · title · credential · "welcome to the builder grid")
     → your identity is ready
     → edit card (identity · photo framing · plate) → lock my identity
     → download / share to X → post composer → public builder profile
```

Switching between PFP and ID card, between plates, or into the editor reuses the photo and
details already entered — there is no path that makes you start over. Editing an identity
after it is locked unlocks it again, because a credential that no longer matches its card
would be a lie.

---

## Notable implementation details

### Smart photo handling

Users upload group shots, ultra-wide panoramas, and 4032×3024 phone portraits with the
subject nowhere near the middle. The brief forbids asking them to crop first, so
`utils/focalPoint.ts` works out where to look, in four tiers:

1. **Native `FaceDetector`**, where the platform ships one.
2. **Skin-tone centroid** on a 64px thumbnail — YCbCr window plus an RGB rule, weighted
   toward the upper-middle of the frame. ~1ms, fully offline.
3. **Detail-density centroid** — a gradient-magnitude centroid for the cases skin tone
   cannot see: backlighting, sunglasses, monochrome, subjects in profile.
4. **Aspect-aware rule of thirds.** Not a rounding detail: a tall phone photo cropped to
   a wide panel shows only ~a third of the source height, so a 0.38 default puts the face
   against the top edge. Tall frames anchor higher than square ones.

The detected radius also drives **subject zoom** — a full-length shot pulls in until the
face actually reads at 48px avatar size, capped before resolution suffers. The DOM
previews apply the identical crop via `utils/previewStyle.ts`, so the reveal and the
finished PNG never disagree.

### HEIC

Safari decodes HEIC natively, so that path is tried first. Everywhere else the `heic2any`
decoder is **dynamically imported** — it is a 1.3MB chunk that the ~95% of users who
upload JPG or PNG never download.

### Builder titles

`utils/titleGenerator.ts` scores the stack text against 14 keyword sets, then resolves:
two strong disciplines → a combo title, one dominant → its pool, nothing recognised but a
vibe chosen → the vibe's pool, nothing at all → a general builder title. Selection is
seeded by FNV-1a over name + stack, so it is **deterministic**: the same person always
gets the same title back, but two React developers usually get different ones.

Keyword tokens are normalised and **deduped** per category — several corpus entries
collapse to the same token once punctuation is stripped (`ai` / `a.i`, `c++` / `cpp`), and
counting those twice inflates one category enough to suppress the combo titles.

### Sharing to X

X's web intent can pre-fill text but cannot attach a local file, so the share flow tries
three routes in order of quality:

1. **Web Share Level 2** — `navigator.share({ files })`. The only path that attaches the
   actual PNG to the post. This is what fires on iOS and Android, i.e. most attendees.
2. **Share page + intent** — the PNG is stored, `/s/:id` is rendered server-side with
   `og:image` pointing at it, and the intent opens with that URL. X's crawler does not run
   JavaScript, which is exactly why that page is server-rendered.
3. **Download + intent** — the PNG is saved and the composer opens pre-filled; the user
   attaches it. This is the fallback on a static deployment.

Route 2 needs blob storage (below). Without it the app silently uses route 1 or 3 — it is
never broken, only less convenient.

The post itself is composed in a panel before any of that: three templates (Official,
Short, Builder Flex), fully editable text, and a character count that charges 23 per URL
the way X actually does. Opening the panel publishes the finished card so the profile page
exists in time for the post to quote it — which is stated in the panel, and is still only
the graphic the builder chose to share.

### The public builder profile

`/s/:id` is the destination every shared post points at, so it is a real page: photo,
name, issued title, role, stack, builder ID, verified mark, links — and exactly one CTA,
*Build your own card*. That is the growth loop: every identity shared is a front door.

### Speed

Fonts are warmed while the user types. The identity renders to an offscreen canvas and is
exported to a PNG blob **eagerly**, which makes the download instant and — more
importantly — keeps `navigator.share` inside the user's gesture, since awaiting a canvas
export first breaks file sharing on iOS. Uploads are downscaled to a 1800px long edge by
successive halving. The reveal animation is capped at ~2.2s and is pure theatre over work
that finished in tens of milliseconds; `prefers-reduced-motion` skips it.

---

## Deploying

Any static host works, and the app is fully functional as a pure static build.

```bash
npm run build      # -> dist/
```

**Vercel** additionally picks up `api/` and `vercel.json`, which enable the share-page
route. To turn that on, create a Blob store and set:

```
BLOB_READ_WRITE_TOKEN=...
```

Without the variable, `/api/upload` returns `501` and the client falls back to
download-plus-intent. The stored object is the finished graphic the user chose to publish —
the original upload never reaches the server on any path.

## Privacy

No accounts, no analytics, no cookies. Photos are decoded, cropped and composed entirely
in the browser. The only bytes that can ever leave the device are the final PNG, only
after the user opens *Share to X*, and only when the share-page route is enabled on the
deployment.

## Verifying

`npm run verify` builds, then drives the real app in headless Chromium: injects synthetic
photos in portrait, landscape, ultra-wide, square and tiny shapes, walks the full flow,
exercises every frame in both formats, checks the mobile viewport and the unsupported-file
error, and writes both screenshots and the **actual exported PNGs** to `.verify/` for
inspection. It fails on any uncaught page error.

`npm run og` regenerates `public/og-default.png` (the landing page's link preview).

Both scripts use `playwright-core` against a locally installed Chromium and are dev-only.

## Layout

```
src/
  components/   UploadZone · BuilderForm · PhotoAdjuster · ThemePicker · FormatSwitcher
                GeneratorPreview · SharePanel · RevealOverlay · LockOverlay
                Masthead · Ornaments · Backdrop · Toast
  data/         builderTitles · builderVibes · frameThemes
  hooks/        useIdentityRender
  pages/        Home · Generator · Editor · Result
  utils/        canvasRenderer (drawing kernel) · renderPFP · renderIDCard
                palette · focalPoint · imageProcessing · titleGenerator
                shareGenerator · download · previewStyle
api/            upload · share      (optional, Vercel edge)
scripts/        verify · make-og    (dev only)
```

Rendering is deliberately decoupled from React: `renderPFP` and `renderIDCard` take a
plain `RenderJob` and a canvas. Adding a sixth frame variation means adding one entry to
`data/frameThemes.ts` and, if it needs new geometry, one `case` in the ornament switch.
