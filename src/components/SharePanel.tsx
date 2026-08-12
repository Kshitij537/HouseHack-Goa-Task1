import { useCallback, useEffect, useRef, useState } from 'react';
import type { Format, IdentityInput } from '../types';
import { buildPost, POST_LIMIT, POST_TEMPLATES, postLength, type PostTemplate } from '../utils/sharePost';
import { appOrigin, createSharePage } from '../utils/shareGenerator';
import { MotifRule } from './Ornaments';

interface Props {
  identity: IdentityInput;
  format: Format;
  blob: Blob | null;
  previewUrl: string | null;
  sharing: boolean;
  onClose: () => void;
  /** Fires inside the user's click so pop-up blockers stay happy. */
  onShare: (text: string, shareUrl: string | null) => void;
  onToast: (text: string, tone: 'info' | 'success' | 'error') => void;
}

/**
 * The post composer.
 *
 * The post is the product's front door — it is what everyone who has not used
 * the app actually sees — so it gets a real editor rather than a hardcoded
 * "check out my card". The default is the version we would want on the
 * timeline; the templates are three opinions, not a blank page.
 *
 * Opening this panel publishes the finished card to a public profile page, so
 * X has something with a real og:image to unfurl. That is stated in the panel:
 * the original upload still never leaves the browser, only the graphic the
 * builder chose to share.
 */
export default function SharePanel({
  identity,
  format,
  blob,
  previewUrl,
  sharing,
  onClose,
  onShare,
  onToast,
}: Props) {
  const [template, setTemplate] = useState<PostTemplate>('official');
  const [profileUrl, setProfileUrl] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(true);
  const [text, setText] = useState(() =>
    buildPost('official', { identity, profileUrl: null, appUrl: appOrigin() }),
  );
  /** Once the builder has typed, we stop rewriting their post underneath them. */
  const edited = useRef(false);

  const compose = useCallback(
    (tpl: PostTemplate, url: string | null) =>
      buildPost(tpl, { identity, profileUrl: url, appUrl: appOrigin() }),
    [identity],
  );

  // Publish the card up front: the post has to be able to quote the profile
  // link, and asking the user to press "create link" before "share" is a step
  // that exists only because of how the plumbing works.
  useEffect(() => {
    if (!blob) return;
    let cancelled = false;

    void (async () => {
      const url = await createSharePage(blob, identity, format);
      if (cancelled) return;
      setProfileUrl(url);
      setPreparing(false);
      if (url && !edited.current) setText(compose(template, url));
    })();

    return () => {
      cancelled = true;
    };
    // Intentionally runs once per opened panel: re-publishing on every keystroke
    // would create a new profile page for each character typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const chars = postLength(text);
  const over = chars > POST_LIMIT;

  const handleTemplate = (tpl: PostTemplate) => {
    setTemplate(tpl);
    edited.current = false;
    setText(compose(tpl, profileUrl));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('✓ Copied to clipboard. Paste it anywhere.', 'success');
    } catch {
      onToast('Clipboard blocked — select the text and copy it manually.', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-goa-deep/95 px-4 py-8 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Share to X"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="a-stamp w-full max-w-4xl border-[3px] border-ink bg-paper shadow-[12px_12px_0_#111111]">
        <header className="flex items-center justify-between gap-4 border-b-[3px] border-ink bg-sun px-5 py-3">
          <h2 className="u-display text-2xl text-goa sm:text-3xl">Share to X</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share panel"
            className="border-2 border-ink bg-paper px-2.5 py-1.5 font-mono text-[0.6rem] font-bold tracking-[0.16em] shadow-[3px_3px_0_#111111] transition hover:translate-x-[-2px] hover:translate-y-[-2px]"
          >
            CLOSE ✕
          </button>
        </header>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
          {/* What the timeline will show. */}
          <div>
            {previewUrl && (
              <img
                src={previewUrl}
                alt=""
                aria-hidden
                className="w-full border-[3px] border-ink shadow-[6px_6px_0_#111111]"
              />
            )}
            <p className="u-eyebrow mt-4 text-[0.55rem] leading-[2] text-ink/70">
              {preparing
                ? 'PUBLISHING YOUR PROFILE PAGE…'
                : profileUrl
                  ? 'PROFILE PAGE READY — X WILL PREVIEW YOUR CARD.'
                  : 'PROFILE PAGES ARE OFF ON THIS DEPLOYMENT — YOUR PNG WILL BE SAVED TO ATTACH BY HAND.'}
            </p>
          </div>

          <div>
            <fieldset>
              <legend className="u-label mb-3 text-goa">Post template</legend>
              <div className="flex flex-wrap gap-2.5">
                {POST_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={template === tpl.id}
                    title={tpl.hint}
                    onClick={() => handleTemplate(tpl.id)}
                    className={`u-chip !min-h-10 ${template === tpl.id ? 'u-chip-on' : ''}`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label htmlFor="share-post" className="u-label mt-6 mb-2.5 block text-goa">
              Post content
            </label>
            <textarea
              id="share-post"
              className="u-textarea"
              value={text}
              onChange={(e) => {
                edited.current = true;
                setText(e.target.value);
              }}
            />

            <div className="mt-3 flex items-center justify-between gap-3">
              <span
                className={`font-mono text-[0.6rem] font-bold tracking-[0.16em] ${
                  over ? 'text-pink' : 'text-ink/60'
                }`}
              >
                CHARACTERS: {chars} / {POST_LIMIT}
              </span>
              {over && (
                <span className="u-eyebrow text-[0.55rem] text-pink">
                  X WILL ASK YOU TO TRIM IT
                </span>
              )}
            </div>

            <MotifRule pattern="x-ink" height="1.6rem" className="my-5 opacity-30" />

            <div className="flex flex-col gap-3 sm:flex-row">
              {/* Never disabled for length. An over-long post is something X's
                  own composer shows you how to fix; a share button that does
                  nothing when pressed is not. */}
              <button
                type="button"
                className="u-btn u-btn-secondary flex-1"
                disabled={sharing || !blob}
                onClick={() => onShare(text, profileUrl)}
              >
                {sharing ? 'Opening X…' : over ? 'Share to X anyway →' : 'Share to X →'}
              </button>
              <button type="button" className="u-btn u-btn-ghost sm:w-auto" onClick={handleCopy}>
                Copy post
              </button>
            </div>

            <p className="u-eyebrow mt-4 text-[0.52rem] leading-[2] text-ink/60">
              YOUR ORIGINAL PHOTO NEVER LEAVES YOUR DEVICE — ONLY THE FINISHED CARD IS PUBLISHED.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
