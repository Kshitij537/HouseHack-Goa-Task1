import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Backdrop from './components/Backdrop';
import LockOverlay from './components/LockOverlay';
import Masthead from './components/Masthead';
import { MotifRule } from './components/Ornaments';
import RevealOverlay from './components/RevealOverlay';
import SharePanel from './components/SharePanel';
import Toast, { type ToastMessage } from './components/Toast';
import type { FormValues } from './components/BuilderForm';
import Home from './pages/Home';
import Generator from './pages/Generator';
import Editor from './pages/Editor';
import Result from './pages/Result';
import { useIdentityRender } from './hooks/useIdentityRender';
import { DEFAULT_THEME } from './data/frameThemes';
import { DEFAULT_VIBE, inferVibe } from './data/builderVibes';
import type { Format, IdentityInput, LoadedPhoto, PhotoAdjust } from './types';
import { loadPhoto, PhotoError, releasePhoto } from './utils/imageProcessing';
import { generateBuilderId, generateBuilderTitle } from './utils/titleGenerator';
import { NO_ADJUST, clampAdjust } from './utils/photoAdjust';
import { downloadBlob } from './utils/download';
import { exportFilename, shareToX, willShareNatively } from './utils/shareGenerator';
import { ensureFonts } from './utils/canvasRenderer';

type Stage = 'home' | 'build' | 'result' | 'edit';

const EMPTY_FORM: FormValues = {
  name: '',
  stack: '',
  role: '',
  handle: '',
  vibeId: DEFAULT_VIBE,
  vibeChosen: false,
  titleOverride: '',
  taglineOverride: '',
  location: '',
  github: '',
  linkedin: '',
};

export default function App() {
  const [stage, setStage] = useState<Stage>('home');
  const [format, setFormat] = useState<Format>('card');
  const [themeId, setThemeId] = useState(DEFAULT_THEME);

  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [adjust, setAdjust] = useState<PhotoAdjust>(NO_ADJUST);
  const [nameError, setNameError] = useState<string | null>(null);

  const [titleVariant, setTitleVariant] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const [locking, setLocking] = useState(false);
  /** Snapshot of the identity at the moment it was locked. Any later edit
   *  changes the signature, which unlocks the card without extra bookkeeping. */
  const [lockedSignature, setLockedSignature] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const photoRef = useRef<LoadedPhoto | null>(null);
  photoRef.current = photo;

  const say = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  // Warm the webfonts while the user is still typing, so the first render of
  // the identity is never waiting on a font download.
  useEffect(() => {
    void ensureFonts();
  }, []);

  useEffect(() => () => releasePhoto(photoRef.current), []);

  /* ------------------------------------------------------------- identity */

  /** What the generator issued, before any override the builder typed. */
  const generated = useMemo(() => {
    const name = values.name.trim();
    const stack = values.stack.trim();
    if (!name || !stack) return null;

    const vibeId = values.vibeChosen ? values.vibeId : inferVibe(stack, values.role);
    return {
      vibeId,
      ...generateBuilderTitle(name, stack, values.role, vibeId, titleVariant),
    };
  }, [values.name, values.stack, values.role, values.vibeChosen, values.vibeId, titleVariant]);

  const identity: IdentityInput | null = useMemo(() => {
    if (!generated) return null;
    const name = values.name.trim();
    const stack = values.stack.trim();

    return {
      name,
      stack,
      role: values.role.trim() || 'Builder',
      handle: values.handle.trim(),
      github: values.github.trim(),
      linkedin: values.linkedin.trim(),
      location: values.location.trim(),
      vibeId: generated.vibeId,
      themeId,
      title: values.titleOverride.trim() || generated.title,
      tagline: values.taglineOverride.trim() || generated.tagline,
      builderId: generateBuilderId(name, stack),
    };
  }, [values, generated, themeId]);

  // Typing and dragging a slider both change the identity on every event. The
  // render is fast, but deferring it keeps the input itself at 60fps on a phone
  // while the card catches up a frame later.
  const deferredIdentity = useDeferredValue(identity);
  const deferredAdjust = useDeferredValue(adjust);

  const showing = stage === 'result' || stage === 'edit';
  const render = useIdentityRender(photo, deferredIdentity, format, deferredAdjust, showing);
  const canGenerate = Boolean(photo && values.name.trim() && values.stack.trim());

  const signature = useMemo(
    () => (identity ? JSON.stringify({ identity, adjust, format }) : ''),
    [identity, adjust, format],
  );
  const locked = Boolean(lockedSignature) && lockedSignature === signature;

  useEffect(() => {
    if (render.error) say(render.error, 'error');
  }, [render.error, say]);

  /* ---------------------------------------------------------------- photo */

  const handlePickPhoto = useCallback(
    async (file: File) => {
      setPhotoBusy(true);
      try {
        const next = await loadPhoto(file);
        setPhoto((prev) => {
          releasePhoto(prev);
          return next;
        });
        // A new photo invalidates framing chosen for the old one.
        setAdjust(NO_ADJUST);
      } catch (err) {
        say(
          err instanceof PhotoError
            ? err.message
            : "Looks like that image couldn't be processed. Try another photo.",
          'error',
        );
      } finally {
        setPhotoBusy(false);
      }
    },
    [say],
  );

  const handleClearPhoto = useCallback(() => {
    setPhoto((prev) => {
      releasePhoto(prev);
      return null;
    });
    setAdjust(NO_ADJUST);
  }, []);

  /* -------------------------------------------------------------- actions */

  const handleGenerate = useCallback(() => {
    if (!photo) {
      say('Add a photo first — it’s the whole point.', 'error');
      return;
    }
    if (!values.name.trim()) {
      setNameError('We need a name for your ID.');
      say('Add your name to get your builder title.', 'error');
      return;
    }
    if (!values.stack.trim()) {
      say('Add a stack or role — that’s what your title comes from.', 'error');
      return;
    }

    setNameError(null);
    setStage('result');
    setRevealing(true);
  }, [photo, values.name, values.stack, say]);

  const handleLock = useCallback(() => {
    if (locked) {
      setStage('result');
      window.scrollTo({ top: 0 });
      return;
    }
    setLocking(true);
  }, [locked]);

  const finishLock = useCallback(() => {
    setLocking(false);
    setLockedSignature(signature);
    setStage('result');
    window.scrollTo({ top: 0 });
    say('Identity locked. It’s yours now.', 'success');
  }, [signature, say]);

  const handleDownload = useCallback(() => {
    if (!render.blob || !identity) return;
    try {
      downloadBlob(render.blob, exportFilename(identity, format));
      say('Saved. Now put it on the timeline.', 'success');
    } catch {
      say("That download didn't go through. Try again, or long-press the image to save it.", 'error');
    }
  }, [render.blob, identity, format, say]);

  const handleShare = useCallback(
    (text: string, shareUrl: string | null) => {
      if (!identity) return;
      if (!render.blob) {
        // Pressing share while the card is still rasterising must say so
        // rather than look like a dead button.
        say('Your card is still printing — give it a second and try again.', 'error');
        return;
      }

      // A tab has to be opened inside the click for pop-up blockers to allow it,
      // and its URL is filled in once the async path knows where it is going.
      // Skipped entirely when the browser will attach the file natively instead.
      const popup = willShareNatively(render.blob, identity, format) ? null : window.open('', '_blank');
      setSharing(true);

      void (async () => {
        try {
          const outcome = await shareToX({
            blob: render.blob!,
            identity,
            format,
            popup,
            text,
            shareUrl,
          });
          if (outcome.kind === 'cancelled') popup?.close();
          else {
            say(outcome.message, 'success');
            setShareOpen(false);
          }
        } catch {
          popup?.close();
          say("Sharing didn't open. Download the PNG and post it manually.", 'error');
        } finally {
          setSharing(false);
        }
      })();
    },
    [render.blob, identity, format, say],
  );

  const handleStartOver = useCallback(() => {
    handleClearPhoto();
    setValues(EMPTY_FORM);
    setTitleVariant(0);
    setThemeId(DEFAULT_THEME);
    setLockedSignature(null);
    setNameError(null);
    setStage('build');
    window.scrollTo({ top: 0 });
  }, [handleClearPhoto]);

  const handleStart = useCallback((next: Format) => {
    setFormat(next);
    setStage('build');
    window.scrollTo({ top: 0 });
  }, []);

  const handleChange = useCallback((patch: Partial<FormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    if (patch.name !== undefined) setNameError(null);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  /* ----------------------------------------------------------------- view */

  return (
    <>
      <Backdrop />

      <Masthead
        onHome={() => {
          setStage('home');
          window.scrollTo({ top: 0 });
        }}
        onApply={stage === 'home' ? () => handleStart('card') : undefined}
      />

      {stage === 'home' && <Home onStart={handleStart} />}

      {stage === 'build' && (
        <Generator
          photo={photo}
          photoBusy={photoBusy}
          values={values}
          nameError={nameError}
          canGenerate={canGenerate}
          onPickPhoto={handlePickPhoto}
          onClearPhoto={handleClearPhoto}
          onChange={handleChange}
          onGenerate={handleGenerate}
          onBack={() => setStage('home')}
        />
      )}

      {stage === 'result' && identity && (
        <Result
          identity={identity}
          format={format}
          render={render}
          sharing={sharing}
          locked={locked}
          onFormat={setFormat}
          onTheme={setThemeId}
          onEdit={() => {
            setStage('edit');
            window.scrollTo({ top: 0 });
          }}
          onDownload={handleDownload}
          onShare={() => setShareOpen(true)}
          onStartOver={handleStartOver}
        />
      )}

      {stage === 'edit' && identity && generated && (
        <Editor
          identity={identity}
          values={values}
          format={format}
          adjust={adjust}
          render={render}
          locked={locked}
          generatedTitle={generated.title}
          onChange={handleChange}
          onAdjust={(next) => setAdjust(clampAdjust(next))}
          onTheme={setThemeId}
          onFormat={setFormat}
          onNewTitle={() => setTitleVariant((n) => n + 1)}
          onLock={handleLock}
          onBack={() => {
            setStage('result');
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      {revealing && photo && identity && (
        <RevealOverlay
          photo={photo}
          title={identity.title}
          builderId={identity.builderId}
          adjust={adjust}
          onDone={() => setRevealing(false)}
        />
      )}

      {locking && identity && <LockOverlay builderId={identity.builderId} onDone={finishLock} />}

      {shareOpen && identity && (
        <SharePanel
          identity={identity}
          format={format}
          blob={render.blob}
          previewUrl={render.url}
          sharing={sharing}
          onClose={() => setShareOpen(false)}
          onShare={handleShare}
          onToast={say}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />

      <footer className="relative z-10 border-t-[3px] border-ink bg-goa">
        <MotifRule pattern="x-paper" height="2rem" className="opacity-70" />
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-5 pt-2 pb-10 text-center sm:px-8">
          <p className="u-eyebrow text-[0.55rem] text-sun">HACKER HOUSE GOA · 28—31 OCT 2026</p>
          <p className="u-eyebrow text-[0.5rem] leading-[2] text-paper/70">
            BUILT FOR HACK HOUSE GOA 2026 · PHOTOS NEVER LEAVE YOUR DEVICE
          </p>
        </div>
      </footer>
    </>
  );
}
