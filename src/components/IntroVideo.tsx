import { useCallback, useEffect, useRef, useState } from 'react';
import { SkipForward, Volume2, VolumeX } from 'lucide-react';

export const INTRO_SESSION_STORAGE_KEY = 'last_bastion_intro_played';

interface IntroVideoProps {
  onFinish: () => void;
}

export function IntroVideo({ onFinish }: IntroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const retriedMutedRef = useRef(false);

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

  // Attempt unmuted autoplay first; fall back to muted + prominent unmute pill if blocked.
  useEffect(() => {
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
        // Ignore StrictMode unmount/pause abort race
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
      video.pause();
    };
  }, []);

  // Keyboard shortcuts: Escape or Space skips immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        completeIntro(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [completeIntro]);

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

    // If unmuted playback triggered a renderer/decode error, attempt one muted reload
    // while still surfacing the diagnostic banner until playback actually recovers.
    if (video && !retriedMutedRef.current) {
      retriedMutedRef.current = true;
      setPlaybackError(detail);
      video.muted = true;
      setIsMuted(true);
      setNeedsUnmutePrompt(true);
      video.load();
      void video.play().catch(() => {});
      return;
    }

    setPlaybackError(detail);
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
      {/* Full-Screen Letterboxed Video */}
      <video
        ref={videoRef}
        src="/intro.mp4"
        playsInline
        preload="auto"
        onPlaying={() => setPlaybackError(null)}
        onEnded={() => completeIntro(false)}
        onError={handleVideoError}
        className="h-full w-full object-contain select-none"
      />

      {/* Visible Red Diagnostic Error Banner if /intro.mp4 fails to load or decode */}
      {playbackError && !isFadingOut && (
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

      {/* Top-Center Prominent Unmute Pill (shown when browser blocks unmuted autoplay) */}
      {needsUnmutePrompt && !playbackError && !isFadingOut && (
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

      {/* Bottom-Right Controls: Mute/Unmute Toggle + Skip Intro */}
      {!isFadingOut && (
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

      {/* Subtle Bottom-Left Keyboard Hint */}
      {!isFadingOut && (
        <div className="pointer-events-none fixed bottom-6 left-6 hidden sm:flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-sm">
          <span>
            Press <kbd className="font-mono-num rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200">Space</kbd> or{' '}
            <kbd className="font-mono-num rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200">Esc</kbd> to skip
          </span>
        </div>
      )}
    </div>
  );
}
