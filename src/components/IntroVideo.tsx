import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Skull, SkipForward, Volume2, VolumeX } from 'lucide-react';

interface IntroVideoProps {
  onFinish: () => void;
  /** Skip the pre-briefing splash gate (used when replaying via "Watch Intro" click). */
  skipGate?: boolean;
}

export function IntroVideo({ onFinish, skipGate = false }: IntroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const retriedRef = useRef(false);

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

  // Direct user-gesture handler: unlocks unmuted audio from second 0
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

    if (video && hasStarted && !retriedRef.current) {
      retriedRef.current = true;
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
      {/* Pre-mounted Full-Screen Letterboxed Video */}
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
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b0d10] p-6 text-center overflow-hidden"
        >
          {/* Atmospheric Watchtower & Radar Silhouette Backdrop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 700"
            preserveAspectRatio="xMidYMax slice"
            className="pointer-events-none fixed inset-0 h-full w-full opacity-35"
          >
            <defs>
              <radialGradient id="gateGlow" cx="50%" cy="62%" r="48%">
                <stop offset="0%" stopColor="#d97706" stopOpacity="0.22" />
                <stop offset="60%" stopColor="#7f1d1d" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#0b0d10" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="1200" height="700" fill="url(#gateGlow)" />
            <circle cx="600" cy="360" r="190" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="4 8" />
            <circle cx="600" cy="360" r="310" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="6 10" />
            <line x1="0" y1="360" x2="1200" y2="360" stroke="#1e293b" strokeWidth="1" />
            <line x1="600" y1="0" x2="600" y2="700" stroke="#1e293b" strokeWidth="1" />
            {/* Watchtower Horizon Silhouette */}
            <path
              d="M0 700 L0 615 L90 615 L90 580 L145 580 L145 620 L495 620 L515 530 L525 410 L505 380 L695 380 L675 410 L685 530 L705 620 L1020 620 L1020 575 L1085 575 L1085 605 L1200 605 L1200 700 Z"
              fill="#07090c"
            />
          </svg>

          <div className="relative z-10 w-full max-w-md border border-[#2a313d] bg-[#13161b]/95 p-8 shadow-2xl rounded-sm tactical-corners">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-sm border border-amber-600/50 bg-[#0b0d10] text-amber-500">
              <Skull className="h-7 w-7" />
            </div>

            <p className="mt-5 font-mono-num text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-500">
              SECTOR 09 // EMERGENCY TRANSMISSION
            </p>

            <h1 className="mt-2 font-display text-5xl sm:text-6xl font-extrabold tracking-[0.12em] uppercase text-[#e6e2d8] leading-none">
              LAST BASTION
            </h1>

            <p className="mt-3 text-xs sm:text-sm text-slate-400 leading-relaxed">
              Ten nights until extraction. Engage audio for the tactical mission briefing.
            </p>

            <button
              type="button"
              id="begin-briefing-btn"
              onClick={handleBeginBriefing}
              className="mt-7 w-full inline-flex items-center justify-center gap-2.5 rounded-sm bg-amber-600 px-6 py-3.5 font-display text-lg font-extrabold uppercase tracking-[0.1em] text-zinc-950 shadow-xl hover:bg-amber-500 active:scale-[0.99] transition-all cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>BEGIN BRIEFING (WITH AUDIO)</span>
            </button>

            <button
              type="button"
              id="skip-to-menu-link"
              onClick={() => completeIntro(true)}
              className="mt-4 font-mono-num text-xs font-semibold uppercase tracking-wider text-slate-400 underline-offset-4 hover:text-[#e6e2d8] hover:underline transition-colors cursor-pointer"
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
          className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,36rem)] rounded-sm border-2 border-red-600 bg-red-950/95 px-4 py-3 text-left text-red-100 shadow-2xl backdrop-blur-md"
        >
          <p className="font-display text-sm font-extrabold uppercase tracking-wider text-red-300">
            Intro Video Playback Error
          </p>
          <p className="mt-1 font-mono-num text-xs leading-relaxed text-red-100 break-words">
            {playbackError}
          </p>
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => completeIntro(true)}
              className="rounded-sm bg-red-700 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-600 cursor-pointer"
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
          className="fixed top-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-sm border border-amber-500/70 bg-[#13161b]/95 px-5 py-2 font-display text-sm font-bold uppercase tracking-wider text-amber-300 shadow-2xl backdrop-blur-md hover:border-amber-400 hover:bg-[#191e25] transition-all cursor-pointer"
        >
          <span aria-hidden="true">🔊</span>
          <span>Click to Unmute</span>
        </button>
      )}

      {/* Bottom-Right Controls during Playback */}
      {hasStarted && !isFadingOut && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2">
          <button
            type="button"
            id="intro-mute-toggle-btn"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute intro video' : 'Mute intro video'}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#323a47] bg-[#13161b]/90 text-[#e6e2d8] backdrop-blur-md hover:border-amber-500/60 transition-colors cursor-pointer shadow-lg"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-red-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            id="intro-skip-btn"
            onClick={() => completeIntro(true)}
            className="inline-flex h-10 items-center gap-2 rounded-sm border border-[#323a47] bg-[#13161b]/90 px-4 font-display text-sm font-bold uppercase tracking-wider text-[#e6e2d8] backdrop-blur-md hover:border-amber-500 hover:text-amber-300 transition-all cursor-pointer shadow-lg"
          >
            <span>Skip Intro</span>
            <SkipForward className="h-4 w-4 text-amber-500" />
          </button>
        </div>
      )}

      {/* Subtle Bottom-Left Keyboard Hint during Playback */}
      {hasStarted && !isFadingOut && (
        <div className="pointer-events-none fixed bottom-6 left-6 hidden sm:flex items-center gap-2 rounded-sm border border-[#262c36] bg-[#13161b]/80 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-sm">
          <span>
            Press{' '}
            <kbd className="font-mono-num rounded-sm bg-[#1f252e] px-1.5 py-0.5 text-[10px] text-[#e6e2d8]">
              Space
            </kbd>{' '}
            or{' '}
            <kbd className="font-mono-num rounded-sm bg-[#1f252e] px-1.5 py-0.5 text-[10px] text-[#e6e2d8]">
              Esc
            </kbd>{' '}
            to skip
          </span>
        </div>
      )}
    </div>
  );
}
