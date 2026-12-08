import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Skull, SkipForward, Volume2, VolumeX } from 'lucide-react';

export const INTRO_SESSION_STORAGE_KEY = 'last_bastion_intro_played';

interface IntroVideoProps {
  onFinish: () => void;
  /** Skip the pre-briefing splash gate (used when replaying via "Watch Intro" click). */
  skipGate?: boolean;
}

export function IntroVideo({ onFinish, skipGate = false }: IntroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const retriedMutedRef = useRef(false);

  const [hasStarted, setHasStarted] = useState(skipGate);
  const [isMuted, setIsMuted] = useState(false);
  const [needsUnmutePrompt, setNeedsUnmutePrompt] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const completeIntro = useCallback(
    (immediate: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const video = videoRef.current;
      if (video) {
        video.pause();
      }

      if (immediate) {
        onFinish();
        return;
      }

      setIsFadingOut(true);
      window.setTimeout(() => {
        onFinish();
      }, 450);
    },
    [onFinish],
  );

  // When skipGate is true ("Watch Intro" clicked on Start Screen), start playback immediately.
  useEffect(() => {
    if (!skipGate) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;

    const startPlayback = async () => {
      try {
        video.muted = false;
        setIsMuted(false);
        setNeedsUnmutePrompt(false);
        await video.play();
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        try {
          video.muted = true;
          setIsMuted(true);
          setNeedsUnmutePrompt(true);
          await video.play();
        } catch {
          if (!cancelled) {
            setIsMuted(true);
            setNeedsUnmutePrompt(true);
          }
        }
      }
    };

    void startPlayback();

    return () => {
      cancelled = true;
    };
  }, [skipGate]);

  // Keyboard shortcuts: Escape skips anytime; Space skips during playback
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        completeIntro(true);
        return;
      }
      if (hasStarted && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault();
        completeIntro(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [completeIntro, hasStarted]);

  // Direct user-gesture handler: unlocks unmuted audio from second 0!
  const handleBeginBriefing = () => {
    setHasStarted(true);
    setPlaybackError(null);
    const video = videoRef.current;
    if (!video) return;

    video.muted = false;
    setIsMuted(false);
    setNeedsUnmutePrompt(false);

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fallback if browser still blocks unmuted play
        video.muted = true;
        setIsMuted(true);
        setNeedsUnmutePrompt(true);
        void video.play().catch(() => {});
      });
    }
  };

  const handleVideoError = () => {
    const video = videoRef.current;
    const err = video?.error;
    const code = err?.code ?? 0;
    const codeNames: Record<number, string> = {
      1: 'MEDIA_ERR_ABORTED',
      2: 'MEDIA_ERR_NETWORK',
      3: 'MEDIA_ERR_DECODE',
      4: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
    };
    const codeName = codeNames[code] ?? 'MEDIA_ERR_UNKNOWN';
    const detail = `MediaError ${code} (${codeName})${
      err?.message ? `: ${err.message}` : ''
    } [networkState=${video?.networkState ?? '?'}, readyState=${
      video?.readyState ?? '?'
    }]`;

    console.error('[IntroVideo] Video playback error:', {
      code,
      codeName,
      message: err?.message ?? '',
      networkState: video?.networkState,
      readyState: video?.readyState,
      currentSrc: video?.currentSrc,
    });

    // Retry once cleanly (preserving unmuted audio first, falling back to muted if blocked)
    // before surfacing the diagnostic red banner.
    if (video && hasStarted && !retriedMutedRef.current) {
      retriedMutedRef.current = true;
      window.setTimeout(() => {
        if (finishedRef.current || !videoRef.current) return;
        const v = videoRef.current;
        v.load();
        v.play().catch(() => {
          v.muted = true;
          setIsMuted(true);
          setNeedsUnmutePrompt(true);
          void v.play().catch(() => setPlaybackError(detail));
        });
      }, 200);
      return;
    }

    if (hasStarted) {
      setPlaybackError(detail);
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      setNeedsUnmutePrompt(false);
      if (video.paused) {
        void video.play().catch(() => {});
      }
    }
  };

  const handleUnmuteFromPill = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setIsMuted(false);
    setNeedsUnmutePrompt(false);
    if (video.paused) {
      void video.play().catch(() => {});
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Last Bastion Intro Video"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black transition-opacity duration-500 ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Pre-mounted Full-Screen Letterboxed Video so Begin Briefing click unlocks audio synchronously */}
      <video
        ref={videoRef}
        src="/intro.mp4"
        playsInline
        preload="auto"
        onPlaying={() => setPlaybackError(null)}
        onEnded={() => completeIntro(false)}
        onError={handleVideoError}
        className={`h-full w-full object-contain select-none transition-opacity duration-300 ${
          hasStarted ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Pre-Briefing Audio-Unlock Splash Gate */}
      {!hasStarted && !isFadingOut && (
        <div
          id="intro-prebriefing-gate"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950 p-6 text-center"
        >
          <div className="w-full max-w-md flex flex-col items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/40 bg-zinc-900 text-amber-400 shadow-2xl">
              <Skull className="h-8 w-8" />
            </div>

            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.28em] text-amber-400/90">
              Incoming Emergency Transmission
            </p>

            <h1 className="mt-2 text-4xl sm:text-5xl font-extrabold tracking-[0.14em] uppercase text-zinc-100">
              LAST BASTION
            </h1>

            <p className="mt-3 text-xs sm:text-sm text-slate-400 max-w-sm leading-relaxed">
              Ten nights until extraction. Enable audio for the mission briefing.
            </p>

            <button
              type="button"
              id="begin-briefing-btn"
              onClick={handleBeginBriefing}
              className="mt-7 inline-flex items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-zinc-950 shadow-xl hover:bg-amber-400 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>BEGIN BRIEFING (WITH AUDIO)</span>
            </button>

            <button
              type="button"
              id="skip-to-menu-link"
              onClick={() => completeIntro(true)}
              className="mt-4 text-xs font-semibold tracking-wide text-slate-400 underline-offset-4 hover:text-zinc-200 hover:underline transition-colors cursor-pointer"
            >
              Skip to Menu
            </button>
          </div>
        </div>
      )}

      {/* Visible Red Diagnostic Error Banner if /intro.mp4 fails to load or decode */}
      {hasStarted && playbackError && !isFadingOut && (
        <div
          id="intro-error-banner"
          role="alert"
          className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,36rem)] rounded-xl border-2 border-rose-500 bg-rose-950/95 px-4 py-3 text-left text-rose-100 shadow-2xl backdrop-blur-md"
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
            Intro Video Playback Error
          </p>
          <p className="mt-1 font-mono-num text-xs leading-relaxed text-rose-100 break-words">
            {playbackError}
          </p>
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => completeIntro(true)}
              className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-rose-500 cursor-pointer"
            >
              Continue to Start Screen
            </button>
          </div>
        </div>
      )}

      {/* Top-Center Prominent Unmute Pill (fallback if unmuted playback was blocked) */}
      {hasStarted && needsUnmutePrompt && !playbackError && !isFadingOut && (
        <button
          type="button"
          id="intro-unmute-pill"
          onClick={handleUnmuteFromPill}
          className="fixed top-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-full border border-amber-400/60 bg-zinc-950/90 px-5 py-2 text-xs font-bold uppercase tracking-wider text-amber-200 shadow-2xl backdrop-blur-md hover:border-amber-300 hover:bg-zinc-900 transition-all cursor-pointer"
        >
          <span aria-hidden="true">🔊</span>
          <span>Click to Unmute</span>
        </button>
      )}

      {/* Bottom-Right Controls during Playback: Mute/Unmute Toggle + Skip Intro */}
      {hasStarted && !isFadingOut && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5">
          <button
            type="button"
            id="intro-mute-toggle-btn"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute intro video' : 'Mute intro video'}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700/90 bg-zinc-950/85 text-zinc-200 backdrop-blur-md hover:border-zinc-500 hover:bg-zinc-900 transition-colors cursor-pointer shadow-lg"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            id="intro-skip-btn"
            onClick={() => completeIntro(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-950/85 px-4 text-xs font-bold uppercase tracking-wider text-zinc-100 backdrop-blur-md hover:border-amber-400/70 hover:bg-zinc-900 hover:text-amber-200 transition-all cursor-pointer shadow-lg"
          >
            <span>Skip Intro</span>
            <SkipForward className="h-4 w-4 text-amber-400" />
          </button>
        </div>
      )}

      {/* Subtle Bottom-Left Keyboard Hint during Playback */}
      {hasStarted && !isFadingOut && (
        <div className="pointer-events-none fixed bottom-6 left-6 hidden sm:flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-sm">
          <span>
            Press{' '}
            <kbd className="font-mono-num rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200">
              Space
            </kbd>{' '}
            or{' '}
            <kbd className="font-mono-num rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200">
              Esc
            </kbd>{' '}
            to skip
          </span>
        </div>
      )}
    </div>
  );
}
