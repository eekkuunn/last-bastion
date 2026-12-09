import { useEffect, useState } from 'react';
import { Moon, Sunrise } from 'lucide-react';
import {
  subscribePhaseTransition,
  type PhaseTransitionEvent,
} from '../engine/vfx';

/**
 * Readable cinematic Dusk (2.4s) and Dawn (1.15s) phase sweep & tactical banner.
 * Clicking anywhere on the banner dismisses it early; backdrop stays non-blocking.
 */
export function PhaseOverlay() {
  const [active, setActive] = useState<PhaseTransitionEvent | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = subscribePhaseTransition((evt) => {
      // Only show full banner for fresh Dusk/Dawn transitions (not single Co-op surge placements)
      if (
        evt.kind === 'DUSK' &&
        evt.spawnedZombieIds.length === 1 &&
        active?.kind === 'DUSK'
      ) {
        return;
      }
      setActive(evt);
      if (timer !== undefined) window.clearTimeout(timer);
      const durationMs = evt.kind === 'DUSK' ? 2420 : 1170;
      timer = window.setTimeout(() => {
        setActive((curr) => (curr?.id === evt.id ? null : curr));
      }, durationMs);
    });

    return () => {
      unsubscribe();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [active?.kind]);

  if (!active) return null;

  const isDusk = active.kind === 'DUSK';
  const hostileCount = active.hostileCount ?? active.spawnedZombieIds.length;
  const duskHeadline =
    hostileCount > 0
      ? `NIGHT ${active.round} // DUSK FALLS — ${hostileCount} ${
          hostileCount === 1 ? 'HOSTILE' : 'HOSTILES'
        } APPROACHING`
      : `NIGHT ${active.round} // DUSK FALLS — HORDE APPROACHING`;

  return (
    <div
      key={active.id}
      aria-live="polite"
      id="phase-transition-overlay"
      className="pointer-events-none fixed inset-0 z-[75] flex items-center justify-center overflow-hidden px-3"
    >
      {/* Atmospheric Sky Color Sweep */}
      <div
        className={`absolute inset-0 ${
          isDusk
            ? 'animate-phase-backdrop-dusk bg-gradient-to-b from-[#2b0c0c]/65 via-[#1c1a17]/45 to-transparent'
            : 'animate-phase-backdrop-dawn bg-gradient-to-b from-[#c86d1f]/30 via-[#1c1a17]/20 to-transparent'
        }`}
      />

      {/* Horizontal Tactical Banner — Clickable to dismiss early */}
      <button
        type="button"
        id="phase-transition-banner"
        onClick={() => setActive(null)}
        title="Click to dismiss"
        className={`pointer-events-auto relative w-full max-w-3xl px-6 py-4 border-y-2 shadow-[6px_6px_0px_#000] text-center cursor-pointer transition-opacity hover:brightness-110 ${
          isDusk
            ? 'animate-phase-banner-dusk border-[#9b1c1c] bg-[#1c1a17]/96'
            : 'animate-phase-banner-dawn border-[#c86d1f] bg-[#1c1a17]/96'
        }`}
      >
        <div
          className={`absolute inset-y-0 left-0 w-2.5 ${
            isDusk ? 'bg-[#9b1c1c]' : 'bg-[#c86d1f]'
          }`}
        />
        <div
          className={`absolute inset-y-0 right-0 w-2.5 ${
            isDusk ? 'bg-[#9b1c1c]' : 'bg-[#c86d1f]'
          }`}
        />

        <div className="flex items-center justify-center gap-3">
          {isDusk ? (
            <Moon className="h-6 w-6 shrink-0 text-[#d9534f]" />
          ) : (
            <Sunrise className="h-6 w-6 shrink-0 text-[#c86d1f]" />
          )}

          <div>
            <p
              className={`font-mono-num text-[11px] font-bold uppercase tracking-[0.26em] ${
                isDusk ? 'text-[#d9534f]' : 'text-[#c86d1f]'
              }`}
            >
              {isDusk
                ? `NIGHT ${active.round} // PERIMETER ALERT`
                : `DAY ${active.round} // EXTRACTION COUNTDOWN`}
            </p>
            <h2 className="mt-0.5 font-display text-xl sm:text-3xl font-bold uppercase tracking-[0.11em] text-[#e5dcc8] leading-tight">
              {isDusk ? duskHeadline : `DAY ${active.round} // DAWN BREAKS`}
            </h2>
            <p className="mt-1 font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#9c9484]">
              CLICK BANNER TO DISMISS
            </p>
          </div>
        </div>
      </button>
    </div>
  );
}
