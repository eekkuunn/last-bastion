import { useCallback, useEffect, useState } from 'react';
import { Radio } from 'lucide-react';
import { CARDS } from '../data/cards';
import { useGameStore } from '../engine/store';
import type { PendingUiAction } from './uiTypes';

type TutorialStep = 1 | 2 | 3 | 4 | 5 | 6;

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface GuidedTutorialProps {
  pendingAction: PendingUiAction;
}

const STEP_META: Record<
  TutorialStep,
  { tag: string; text: string }
> = {
  1: {
    tag: 'DISPATCH 1/6 // SCAVENGE',
    text: 'Send your Free Duty Survivor to Town to scavenge Scrap for tomorrow.',
  },
  2: {
    tag: 'DISPATCH 2/6 // ONE HAND RULE',
    text: 'You only draw ONE hand per cycle. Play a Barricade now—or save your Weapons for tonight.',
  },
  3: {
    tag: 'DISPATCH 3/6 // FACE DUSK',
    text: 'Ready for the wave? Hit End Day to advance to Dusk.',
  },
  4: {
    tag: 'DISPATCH 4/6 // COMBAT',
    text: 'Hostiles at the wall. Click a Weapon, then click a Zombie to strike.',
  },
  5: {
    tag: 'DISPATCH 5/6 // SURVIVE THE STRIKE',
    text: 'Use any remaining Weapons, then hit Resolve Horde Strike to end the night.',
  },
  6: {
    tag: 'DISPATCH 6/6 // UPGRADE & SCOUT',
    text: 'You made it to Day 2. Spend Scrap on better gear, and build the Radio Dish early to scout the Night 10 Apex Boss.',
  },
};

function findVisibleElementRect(selectors: string[]): HighlightRect | null {
  for (const selector of selectors) {
    const nodes = document.querySelectorAll(selector);
    for (const node of nodes) {
      const r = node.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) {
        const pad = 4;
        return {
          top: Math.max(2, r.top - pad),
          left: Math.max(2, r.left - pad),
          width: Math.min(window.innerWidth - 4, r.width + pad * 2),
          height: Math.min(window.innerHeight - 4, r.height + pad * 2),
        };
      }
    }
  }
  return null;
}

/**
 * Interactive, non-blocking, play-along Day 1 & Night 1 Guided Tutorial.
 * Renders as a compact weathered RADIO DISPATCH bar below the HUD with a
 * pulsing hazard-ochre outline around the live target element.
 */
export function GuidedTutorial({ pendingAction }: GuidedTutorialProps) {
  const active = useGameStore((s) => s.guidedTutorialActive);
  const outcome = useGameStore((s) => s.outcome);
  const round = useGameStore((s) => s.round);
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const dayCardsPlayedThisCycle = useGameStore((s) => s.dayCardsPlayedThisCycle);
  const zombieDamageEventsCount = useGameStore((s) => s.zombieDamageEventsCount);
  const cycleReportOpen = useGameStore((s) => s.cycleReportOpen);
  const pendingScoutChoice = useGameStore((s) => s.pendingScoutChoice);
  const pendingMilitaryCrateChoice = useGameStore(
    (s) => s.pendingMilitaryCrateChoice,
  );
  const completeGuidedTutorial = useGameStore((s) => s.completeGuidedTutorial);

  const [step, setStep] = useState<TutorialStep>(1);
  const [rect, setRect] = useState<HighlightRect | null>(null);

  const player = players[activePlayerIndex] ?? players[0];
  const modalBlocking =
    cycleReportOpen ||
    Boolean(pendingScoutChoice) ||
    Boolean(pendingMilitaryCrateChoice);

  // Reset step to appropriate stage if tutorial is toggled back on
  useEffect(() => {
    if (!active) return;
    if (round >= 2 && phase === 'DAY') {
      setStep(6);
    } else if (phase === 'NIGHT') {
      setStep(zombieDamageEventsCount > 0 ? 5 : 4);
    } else {
      setStep(1);
    }
  }, [active]);

  // Auto-advance play-along steps as the player performs real game actions
  useEffect(() => {
    if (!active || outcome !== 'ONGOING' || !player) return;

    if (step === 1) {
      if (player.scavengeZone.length >= 1) {
        setStep(2);
      } else if (phase === 'NIGHT') {
        setStep(4);
      } else if (round >= 2 && phase === 'DAY' && !modalBlocking) {
        setStep(6);
      }
      return;
    }

    if (step === 2) {
      if (dayCardsPlayedThisCycle > 0) {
        setStep(3);
      } else if (phase === 'NIGHT') {
        setStep(4);
      } else if (round >= 2 && phase === 'DAY' && !modalBlocking) {
        setStep(6);
      }
      return;
    }

    if (step === 3) {
      if (phase === 'NIGHT') {
        setStep(4);
      } else if (round >= 2 && phase === 'DAY' && !modalBlocking) {
        setStep(6);
      }
      return;
    }

    if (step === 4) {
      if (zombieDamageEventsCount > 0) {
        setStep(5);
      } else if (round >= 2 && phase === 'DAY' && !modalBlocking) {
        setStep(6);
      }
      return;
    }

    if (step === 5) {
      if (round >= 2 && phase === 'DAY' && !modalBlocking) {
        setStep(6);
      }
    }
  }, [
    active,
    outcome,
    player,
    step,
    phase,
    round,
    dayCardsPlayedThisCycle,
    zombieDamageEventsCount,
    modalBlocking,
  ]);

  const getTargetSelectors = useCallback((): string[] => {
    switch (step) {
      case 1:
        return ['[data-tutorial="duty-survivor"]', '#quick-send-town-btn'];
      case 2:
        return ['[data-tutorial="day-defense"]', '[data-tour="hand"]'];
      case 3:
        return ['#phase-action-btn'];
      case 4:
        if (
          pendingAction?.type === 'TARGET_ZOMBIE' ||
          pendingAction?.type === 'TARGET_LANE_AOE'
        ) {
          return ['[data-tour="lane"]'];
        }
        return ['[data-tutorial="night-weapon"]', '[data-tour="hand"]'];
      case 5:
        return phase === 'NIGHT' ? ['#phase-action-btn'] : [];
      case 6:
        return ['[data-tour="market"]'];
    }
  }, [step, pendingAction, phase]);

  // Measure target highlight continuously (handles responsive resize, scroll, & hand animations)
  useEffect(() => {
    if (!active || outcome !== 'ONGOING' || modalBlocking) {
      setRect(null);
      return;
    }

    const measure = () => {
      setRect(findVisibleElementRect(getTargetSelectors()));
    };

    measure();
    const raf = window.requestAnimationFrame(measure);
    const interval = window.setInterval(measure, 250);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(interval);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [
    active,
    outcome,
    modalBlocking,
    getTargetSelectors,
    player?.hand.length,
    player?.scavengeZone.length,
  ]);

  if (!active || outcome !== 'ONGOING' || modalBlocking) return null;

  const meta = STEP_META[step];

  // Fallback on Step 4 if player has no Night weapons/attack cards left in hand
  const hasNightAttackCard = Boolean(
    player?.hand.some((c) => {
      const def = CARDS[c.defId];
      return def.category === 'WEAPON' || def.id === 'survivor' || def.id === 'sharpshooter';
    }),
  );

  return (
    <>
      {/* Non-Blocking Pulsing Hazard-Ochre Highlight Outline */}
      {rect && (
        <div
          id="guided-tutorial-highlight"
          aria-hidden="true"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          }}
          className="pointer-events-none fixed z-30 border-2 border-[#c86d1f] animate-tutorial-pulse transition-all duration-200"
        >
          <span className="absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-[#e5dcc8]" />
          <span className="absolute -top-1 -right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-[#e5dcc8]" />
          <span className="absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#e5dcc8]" />
          <span className="absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#e5dcc8]" />
        </div>
      )}

      {/* Compact Weathered RADIO DISPATCH Bar (Sticky on Mobile, Slim Inline Below HUD on Desktop) */}
      <aside
        id="guided-tutorial-bar"
        role="status"
        aria-live="polite"
        data-tutorial-step={step}
        className="sticky top-0 z-30 shrink-0 border-b-2 border-[#c86d1f] bg-[#1c1a17] text-[#e5dcc8] shadow-[0_3px_0px_#000]"
      >
        <div className="relative mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pl-4 pr-2.5 py-1.5 sm:pl-5 sm:pr-3">
          {/* Left Hazard Stripe Accent */}
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-2 hazard-stripes border-r border-[#12110f]"
          />

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 shrink-0 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#c86d1f]">
              <Radio className="h-3.5 w-3.5" />
              {meta.tag}
            </span>
            <p className="font-typewriter text-xs text-[#e5dcc8] leading-snug">
              {meta.text}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {step === 2 && (
              <button
                type="button"
                id="tutorial-got-it-btn"
                onClick={() => setStep(3)}
                className="rounded-none border-2 border-[#000] bg-[#c86d1f] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#12110f] shadow-[2px_2px_0px_#000] hover:bg-[#d97b29] transition-colors cursor-pointer"
              >
                GOT IT &rarr;
              </button>
            )}

            {step === 4 && !hasNightAttackCard && (
              <button
                type="button"
                id="tutorial-skip-combat-step-btn"
                onClick={() => setStep(5)}
                className="rounded-none border-2 border-[#000] bg-[#c86d1f] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#12110f] shadow-[2px_2px_0px_#000] hover:bg-[#d97b29] transition-colors cursor-pointer"
              >
                GOT IT &rarr;
              </button>
            )}

            {step === 6 && (
              <button
                type="button"
                id="tutorial-finish-btn"
                onClick={completeGuidedTutorial}
                className="rounded-none border-2 border-[#000] bg-[#4d5d42] px-3 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#e5dcc8] shadow-[2px_2px_0px_#000] hover:bg-[#5c704f] transition-colors cursor-pointer"
              >
                FINISH TUTORIAL
              </button>
            )}

            <button
              type="button"
              id="tutorial-skip-btn"
              onClick={completeGuidedTutorial}
              className="rounded-none border-2 border-[#35312b] bg-[#12110f] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8] transition-colors cursor-pointer"
            >
              SKIP TUTORIAL
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
