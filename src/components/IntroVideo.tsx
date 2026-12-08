import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, FastForward, Play, Volume2, VolumeX } from 'lucide-react';

interface IntroVideoProps {
  /** Called when the video finishes or the player skips it. */
  onFinish: () => void;
  /**
   * When true (e.g. clicking "Watch Intro" from the Start Screen),
   * bypass the Pre-Briefing Gate and immediately play unmuted.
   */
  skipGate?: boolean;
}

const MEDIA_ERROR_LABELS: Record<number, string> = {
  1: 'MEDIA_ERR_ABORTED — Video loading was aborted.',
  2: 'MEDIA_ERR_NETWORK — Network error while downloading /intro.mp4.',
  3: 'MEDIA_ERR_DECODE — Video decoding failed (corrupt or unsupported stream).',
  4: 'MEDIA_ERR_SRC_NOT_SUPPORTED — Video source /intro.mp4 not found or unsupported format.',
};

export function IntroVideo({
  onFinish,
  skipGate = false,
}: IntroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);
  const retriedRef = useRef(false);
  const skipGateRef = useRef(skipGate);

  const [gateOpen, setGateOpen] = useState<boolean>(() => !skipGate);
  const [fadingOut, setFadingOut] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showUnmutePill, setShowUnmutePill] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  const completeIntro = useCallback(
    (immediate = false) => {
      if (completedRef.current) return;
      completedRef.current = true;

      if (videoRef.current) {
        videoRef.current.pause();
      }

      if (immediate) {
        onFinish();
        return;
      }

      setFadingOut(true);
      window.setTimeout(() => {
        onFinish();
      }, 450);
    },
    [onFinish],
  );

  // If launched from "Watch Intro" (skipGate=true), immediately attempt unmuted playback.
  useEffect(() => {
    if (!skipGateRef.current) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    const attemptDirectPlay = async () => {
      try {
        video.muted = false;
        setIsMuted(false);
        setShowUnmutePill(false);
        await video.play();
      } catch {
        if (cancelled) return;
        try {
          video.muted = true;
          setIsMuted(true);
          setShowUnmutePill(true);
          await video.play();
        } catch (err) {
          if (cancelled) return;
          const msg =
            err instanceof Error
              ? err.message
              : 'Autoplay failed for /intro.mp4';
          console.error('[IntroVideo] Playback failed:', err);
          setVideoError(`Playback failed: ${msg}`);
        }
      }
    };

    void attemptDirectPlay();
    return () => {
      cancelled = true;
    };
  }, []);

  // Direct user-gesture click handler for Pre-Briefing Gate -> guaranteed unmuted playback from t=0.
  const handleBeginBriefing = () => {
    setGateOpen(false);
    setVideoError(null);
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    video.muted = false;
    setIsMuted(false);
    setShowUnmutePill(false);

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.error('[IntroVideo] Unmuted play rejected, retrying muted:', err);
        video.muted = true;
        setIsMuted(true);
        setShowUnmutePill(true);
        void video.play().catch((err2) => {
          const msg =
            err2 instanceof Error
              ? err2.message
              : 'Playback failed for /intro.mp4';
          setVideoError(`Playback failed: ${msg}`);
        });
      });
    }
  };

  // Escape or Space skips during playback (and Escape skips the Pre-Briefing Gate too)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        completeIntro(true);
      } else if (!gateOpen && (e.key === ' ' || e.code === 'Space')) {
        e.preventDefault();
        completeIntro(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [completeIntro, gateOpen]);

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      setShowUnmutePill(false);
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
    setShowUnmutePill(false);
    if (video.paused) {
      void video.play().catch(() => {});
    }
  };

  const handleVideoError = () => {
    const video = videoRef.current;
    const err = video?.error;
    const code = err?.code ?? 0;

    if (!retriedRef.current && video) {
      retriedRef.current = true;
      window.setTimeout(() => {
        if (completedRef.current || !videoRef.current) return;
        videoRef.current.load();
        if (!gateOpen) {
          void videoRef.current.play().catch(() => {});
        }
      }, 200);
      return;
    }

    const label =
      MEDIA_ERROR_LABELS[code] ??
      `Unknown MediaError (code=${code}, message=${err?.message || 'none'})`;
    console.error('[IntroVideo] <video> onError:', {
      code,
      message: err?.message,
      networkState: video?.networkState,
      readyState: video?.readyState,
      currentSrc: video?.currentSrc,
    });
    setVideoError(`MediaError ${code}: ${label}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Last Bastion Intro Video"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-screen letterboxed intro video (mounted eagerly so click gesture starts at t=0) */}
      <video
        ref={videoRef}
        src="/intro.mp4"
        playsInline
        preload="auto"
        onEnded={() => completeIntro(false)}
        onError={handleVideoError}
        onPlaying={() => setVideoError(null)}
        className={`h-full w-full object-contain bg-black transition-opacity duration-300 ${
          gateOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      />

      {/* Weathered Pre-Briefing Gate (Unlocks Unmuted Audio via User Gesture) */}
      {gateOpen && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#12110f] px-4 text-center overflow-hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 700"
            preserveAspectRatio="xMidYMax slice"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
          >
            <path
              d="M0 700 L0 560 L120 560 L140 430 L146 310 L124 282 L248 282 L226 310 L232 430 L254 560 L960 560 L982 440 L988 345 L970 322 L1068 322 L1050 345 L1056 440 L1076 560 L1200 560 L1200 700 Z"
              fill="#0b0a08"
            />
          </svg>

          <div className="relative z-10 flex w-full max-w-md flex-col items-center border-2 border-[#35312b] bg-[#1c1a17] px-6 py-8 sm:px-8 sm:py-10 shadow-[6px_6px_0px_#000]">
            <div className="absolute inset-x-0 top-0 h-1.5 hazard-stripes border-b-2 border-[#12110f]" />

            <p className="font-mono-num text-[10px] font-bold uppercase tracking-[0.26em] text-[#c86d1f]">
              INCOMING TRANSMISSION // SECTOR 09
            </p>

            <h1 className="mt-2 font-display text-5xl sm:text-6xl font-bold uppercase tracking-[-0.02em] text-[#e5dcc8] leading-none">
              LAST BASTION
            </h1>

            <div className="mt-2.5 flex items-center gap-1.5 w-44">
              <div className="h-1 flex-1 bg-[#9b1c1c]" />
              <div className="h-1 w-10 bg-[#c86d1f]" />
            </div>

            <p className="mt-4 font-typewriter text-xs sm:text-sm leading-relaxed text-[#9c9484]">
              Ten nights until extraction. Enable audio for the perimeter field briefing.
            </p>

            <button
              type="button"
              id="begin-briefing-btn"
              onClick={handleBeginBriefing}
              className="mt-7 w-full inline-flex items-center justify-center gap-2 rounded-none border-2 border-[#000] bg-[#c86d1f] px-6 py-3.5 font-display text-base sm:text-lg font-bold uppercase tracking-[0.14em] text-[#12110f] shadow-[4px_4px_0px_#000] hover:bg-[#d97b29] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#000] transition-all cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>BEGIN BRIEFING (WITH AUDIO)</span>
            </button>

            <button
              type="button"
              id="gate-skip-to-menu-btn"
              onClick={() => completeIntro(true)}
              className="mt-4 font-display text-xs font-bold uppercase tracking-[0.16em] text-[#9c9484] hover:text-[#e5dcc8] underline underline-offset-4 transition-colors cursor-pointer"
            >
              SKIP TO MENU
            </button>
          </div>
        </div>
      )}

      {/* Video Error Banner */}
      {!gateOpen && videoError && (
        <div
          role="alert"
          id="intro-video-error-banner"
          className="absolute top-6 left-1/2 -translate-x-1/2 z-30 flex max-w-xl items-center gap-2.5 rounded-none border-2 border-[#9b1c1c] bg-[#1c1a17] px-4 py-3 text-xs font-semibold text-[#e5dcc8] shadow-[4px_4px_0px_#000]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#d9534f]" />
          <span>{videoError}</span>
        </div>
      )}

      {/* Fallback Unmute Pill */}
      {!gateOpen && showUnmutePill && !videoError && (
        <button
          type="button"
          id="intro-unmute-pill"
          onClick={handleUnmuteFromPill}
          className="absolute top-6 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 rounded-none border-2 border-[#000] bg-[#c86d1f] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#12110f] shadow-[3px_3px_0px_#000] hover:bg-[#d97b29] transition-colors cursor-pointer"
        >
          <Volume2 className="h-4 w-4" />
          <span>CLICK TO UNMUTE</span>
        </button>
      )}

      {/* Bottom-Right Controls during active playback */}
      {!gateOpen && (
        <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2">
          <button
            type="button"
            id="intro-mute-toggle-btn"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute intro video' : 'Mute intro video'}
            className="inline-flex items-center gap-1.5 rounded-none border-2 border-[#35312b] bg-[#1c1a17]/95 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] transition-colors cursor-pointer shadow-[3px_3px_0px_#000]"
          >
            {isMuted ? (
              <>
                <VolumeX className="h-4 w-4 text-[#9c9484]" />
                <span>MUTED</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[#c86d1f]" />
                <span>SOUND ON</span>
              </>
            )}
          </button>

          <button
            type="button"
            id="skip-intro-btn"
            onClick={() => completeIntro(true)}
            className="inline-flex items-center gap-1.5 rounded-none border-2 border-[#000] bg-[#c86d1f] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#12110f] hover:bg-[#d97b29] transition-colors cursor-pointer shadow-[3px_3px_0px_#000]"
          >
            <span>SKIP INTRO</span>
            <FastForward className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
