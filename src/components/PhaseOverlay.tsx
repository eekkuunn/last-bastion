import { useEffect, useState } from 'react';
import { Moon, Sunrise } from 'lucide-react';
import {
  subscribePhaseTransition,
  type PhaseTransitionEvent,
} from '../engine/vfx';

/**
 * Non-blocking cinematic Dusk (~1.2s) and Dawn (~1.0s) phase sweep & tactical banner.
 * Uses pointer-events-none so gameplay input is never blocked.
 */
export function PhaseOverlay() {
  const [active, setActive] = useState<PhaseTransitionEvent | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = subscribePhaseTransition((evt) => {
      // Only show full banner for fresh Dusk/Dawn transitions (not single Co-op surge placements)
      if (evt.kind === 'DUSK' && evt.spawnedZombieIds.length === 1 && active?.kind === 'DUSK') {
        return;
      }
      setActive(evt);
      if (timer !== undefined) window.clearTimeout(timer);
      const durationMs = evt.kind === 'DUSK' ? 1220 : 1020;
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

  return (
    <div
      key={active.id}
      aria-live="polite"
      id="phase-transition-overlay"
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
    >
      {/* Atmospheric Sky Color Sweep */}
      <div
        className={`absolute inset-0 ${
          isDusk
            ? 'animate-phase-backdrop-dusk bg-gradient-to-b from-[#2b0c0c]/60 via-[#1c1a17]/40 to-transparent'
            : 'animate-phase-backdrop-dawn bg-gradient-to-b from-[#c86d1f]/30 via-[#1c1a17]/20 to-transparent'
        }`}
      />

      {/* Horizontal Tactical Banner */}
      <div
        className={`relative w-full max-w-2xl px-6 py-4 border-y-2 shadow-[6px_6px_0px_#000] ${
          isDusk
            ? 'animate-phase-banner-dusk border-[#9b1c1c] bg-[#1c1a17]/96'
            : 'animate-phase-banner-dawn border-[#c86d1f] bg-[#1c1a17]/96'
        }`}
      >
        <div
          className={`absolute inset-y-0 left-0 w-2 ${
            isDusk ? 'bg-[#9b1c1c]' : 'bg-[#c86d1f]'
          }`}
        />
        <div
          className={`absolute inset-y-0 right-0 w-2 ${
            isDusk ? 'bg-[#9b1c1c]' : 'bg-[#c86d1f]'
          }`}
        />

        <div className="flex items-center justify-center gap-3 text-center">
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
            <h2 className="mt-0.5 font-display text-2xl sm:text-3xl font-bold uppercase tracking-[0.12em] text-[#e5dcc8] leading-none">
              {isDusk
                ? `NIGHT ${active.round} // DUSK FALLS — HORDE APPROACHING`
                : `DAY ${active.round} // DAWN BREAKS`}
            </h2>
          </div>
        </div>
      </div>
    </div>
  );
}
