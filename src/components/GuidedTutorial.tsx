import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Radio } from 'lucide-react';
import { CARDS } from '../data/cards';
import { useGameStore } from '../engine/store';
import type { PendingUiAction } from './uiTypes';

type TutorialStep = 1 | 2 | 3 | 4 | 5 | 6;
type CalloutSide = 'top' | 'bottom' | 'left' | 'right';

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

interface CalloutPosition {
  top: number;
  left: number;
  width: number;
  side: CalloutSide;
  /** Offset in px from the callout's left (for top/bottom) or top (for left/right) edge. */
  arrowOffset: number;
}

interface GuidedTutorialProps {
  pendingAction: PendingUiAction;
  drawerOpen?: boolean;
}

const STEP_META: Record<TutorialStep, { tag: string; text: string }> = {
  1: {
    tag: 'DISPATCH 1/6 // SCAVENGE',
    text: 'Send your Daily Volunteer to Town to scavenge Scrap for tomorrow.',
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

function findVisibleTargetElement(selectors: string[]): HTMLElement | null {
  for (const selector of selectors) {
    const nodes = document.querySelectorAll<HTMLElement>(selector);
    for (const node of nodes) {
      const r = node.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) {
        return node;
      }
    }
  }
  return null;
}

function toPaddedTargetRect(el: HTMLElement): TargetRect {
  const r = el.getBoundingClientRect();
  const pad = 4;
  const top = r.top - pad;
  const left = r.left - pad;
  const width = r.width + pad * 2;
  const height = r.height + pad * 2;
  return {
    top,
    left,
    width,
    height,
    right: left + width,
    bottom: top + height,
  };
}

function computeAnchoredCallout(
  target: TargetRect | null,
  measuredHeight: number,
): CalloutPosition {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  const gap = 14;
  const width = Math.min(320, vw - margin * 2);
  const height = Math.max(108, measuredHeight);

  // Fallback centered near top if target isn't mounted yet
  if (!target) {
    return {
      top: Math.min(vh - height - margin, 64),
      left: Math.max(margin, Math.round((vw - width) / 2)),
      width,
      side: 'bottom',
      arrowOffset: Math.round(width / 2),
    };
  }

  const targetCx = target.left + target.width / 2;
  const targetCy = target.top + target.height / 2;

  const spaceAbove = target.top - margin;
  const spaceBelow = vh - target.bottom - margin;
  const spaceRight = vw - target.right - margin;
  const spaceLeft = target.left - margin;

  const isDesktop = vw >= 1024;
  let side: CalloutSide;

  // Prefer above for lower-half targets (cards in hand), below for upper-half targets (HUD),
  // or beside on desktop when vertical space is tight (e.g., tall Zombie Lane).
  if (targetCy > vh * 0.5 && spaceAbove >= height + gap) {
    side = 'top';
  } else if (targetCy <= vh * 0.5 && spaceBelow >= height + gap) {
    side = 'bottom';
  } else if (isDesktop && spaceRight >= width + gap) {
    side = 'right';
  } else if (isDesktop && spaceLeft >= width + gap) {
    side = 'left';
  } else if (spaceAbove >= spaceBelow) {
    side = 'top';
  } else {
    side = 'bottom';
  }

  let top = margin;
  let left = margin;
  let arrowOffset = Math.round(width / 2);

  if (side === 'top') {
    top = target.top - height - gap;
    left = targetCx - width / 2;
  } else if (side === 'bottom') {
    top = target.bottom + gap;
    left = targetCx - width / 2;
  } else if (side === 'right') {
    left = target.right + gap;
    top = targetCy - height / 2;
  } else {
    left = target.left - width - gap;
    top = targetCy - height / 2;
  }

  // Clamp strictly inside the visible viewport
  left = Math.max(margin, Math.min(vw - width - margin, Math.round(left)));
  top = Math.max(margin, Math.min(vh - height - margin, Math.round(top)));

  if (side === 'top' || side === 'bottom') {
    arrowOffset = Math.max(
      22,
      Math.min(width - 22, Math.round(targetCx - left)),
    );
  } else {
    arrowOffset = Math.max(
      22,
      Math.min(height - 22, Math.round(targetCy - top)),
    );
  }

  return { top, left, width, side, arrowOffset };
}

/**
 * Interactive, non-blocking, play-along Day 1 & Night 1 Guided Tutorial.
 * Renders a pulsing hazard-ochre outline around the live target element plus a
 * compact viewport-clamped anchored callout box with a directional arrow.
 */
export function GuidedTutorial({
  pendingAction,
  drawerOpen = false,
}: GuidedTutorialProps) {
  const active = useGameStore((s) => s.guidedTutorialActive);
  const outcome = useGameStore((s) => s.outcome);
  const round = useGameStore((s) => s.round);
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const dayCardsPlayedThisCycle = useGameStore(
    (s) => s.dayCardsPlayedThisCycle,
  );
  const zombieDamageEventsCount = useGameStore(
    (s) => s.zombieDamageEventsCount,
  );
  const cycleReportOpen = useGameStore((s) => s.cycleReportOpen);
  const pendingScoutChoice = useGameStore((s) => s.pendingScoutChoice);
  const pendingMilitaryCrateChoice = useGameStore(
    (s) => s.pendingMilitaryCrateChoice,
  );
  const completeGuidedTutorial = useGameStore((s) => s.completeGuidedTutorial);

  const [step, setStep] = useState<TutorialStep>(1);
  const [rect, setRect] = useState<TargetRect | null>(null);
  const [calloutHeight, setCalloutHeight] = useState<number>(138);
  const calloutRef = useRef<HTMLElement | null>(null);

  const player = players[activePlayerIndex] ?? players[0];
  const modalBlocking =
    drawerOpen ||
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

  // On mobile viewports, gently scroll off-screen targets into view when a step changes
  useEffect(() => {
    if (!active || outcome !== 'ONGOING' || modalBlocking) return;
    if (window.innerWidth >= 1024) return;
    const el = findVisibleTargetElement(getTargetSelectors());
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 16 || r.bottom > window.innerHeight - 16) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [active, outcome, modalBlocking, step, pendingAction?.type, getTargetSelectors]);

  // Measure target highlight continuously (handles responsive resize, scroll, & hand animations)
  useEffect(() => {
    if (!active || outcome !== 'ONGOING' || modalBlocking) {
      setRect(null);
      return;
    }

    const measure = () => {
      const el = findVisibleTargetElement(getTargetSelectors());
      setRect(el ? toPaddedTargetRect(el) : null);
    };

    measure();
    const raf = window.requestAnimationFrame(measure);
    const interval = window.setInterval(measure, 200);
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

  // Measure rendered callout height so vertical clamping is exact
  useLayoutEffect(() => {
    if (!calloutRef.current) return;
    const h = calloutRef.current.getBoundingClientRect().height;
    if (h > 40 && Math.abs(h - calloutHeight) > 2) {
      setCalloutHeight(h);
    }
  });

  if (!active || outcome !== 'ONGOING' || modalBlocking) return null;

  const meta = STEP_META[step];

  // Fallback on Step 4 if player has no Night weapons/attack cards left in hand
  const hasNightAttackCard = Boolean(
    player?.hand.some((c) => {
      const def = CARDS[c.defId];
      return (
        def.category === 'WEAPON' ||
        def.id === 'survivor' ||
        def.id === 'sharpshooter'
      );
    }),
  );

  // Only show the highlight outline if at least part of the target is in the viewport
  const targetInViewport =
    rect !== null &&
    rect.bottom > 0 &&
    rect.top < window.innerHeight &&
    rect.right > 0 &&
    rect.left < window.innerWidth;

  const pos = computeAnchoredCallout(
    targetInViewport ? rect : null,
    calloutHeight,
  );

  // Directional diamond arrow pointing directly at the highlighted element
  const renderArrow = () => {
    if (!targetInViewport) return null;
    if (pos.side === 'top') {
      return (
        <span
          aria-hidden="true"
          data-callout-arrow="bottom"
          style={{ left: pos.arrowOffset - 7 }}
          className="pointer-events-none absolute -bottom-[8px] h-3.5 w-3.5 rotate-45 border-r-2 border-b-2 border-[#c86d1f] bg-[#1c1a17]"
        />
      );
    }
    if (pos.side === 'bottom') {
      return (
        <span
          aria-hidden="true"
          data-callout-arrow="top"
          style={{ left: pos.arrowOffset - 7 }}
          className="pointer-events-none absolute -top-[8px] h-3.5 w-3.5 rotate-45 border-t-2 border-l-2 border-[#c86d1f] bg-[#1c1a17]"
        />
      );
    }
    if (pos.side === 'right') {
      return (
        <span
          aria-hidden="true"
          data-callout-arrow="left"
          style={{ top: pos.arrowOffset - 7 }}
          className="pointer-events-none absolute -left-[8px] h-3.5 w-3.5 rotate-45 border-b-2 border-l-2 border-[#c86d1f] bg-[#1c1a17]"
        />
      );
    }
    return (
      <span
        aria-hidden="true"
        data-callout-arrow="right"
        style={{ top: pos.arrowOffset - 7 }}
        className="pointer-events-none absolute -right-[8px] h-3.5 w-3.5 rotate-45 border-t-2 border-r-2 border-[#c86d1f] bg-[#1c1a17]"
      />
    );
  };

  return (
    <>
      {/* Non-Blocking Pulsing Hazard-Ochre Highlight Outline */}
      {targetInViewport && rect && (
        <div
          id="guided-tutorial-highlight"
          aria-hidden="true"
          style={{
            top: Math.max(2, rect.top),
            left: Math.max(2, rect.left),
            width: Math.min(window.innerWidth - 4, rect.width),
            height: Math.min(window.innerHeight - 4, rect.height),
          }}
          className="pointer-events-none fixed z-[45] border-2 border-[#c86d1f] animate-tutorial-pulse transition-all duration-150"
        >
          <span className="absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-[#e5dcc8]" />
          <span className="absolute -top-1 -right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-[#e5dcc8]" />
          <span className="absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#e5dcc8]" />
          <span className="absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#e5dcc8]" />
        </div>
      )}

      {/* Anchored, Viewport-Clamped Tactical Callout Box (z-[65] above HUD popovers) */}
      <aside
        ref={calloutRef}
        id="guided-tutorial-callout"
        role="status"
        aria-live="polite"
        data-tutorial-step={step}
        data-callout-side={pos.side}
        style={{
          top: pos.top,
          left: pos.left,
          width: pos.width,
        }}
        className="fixed z-[65] rounded-none border-2 border-[#c86d1f] bg-[#1c1a17] text-[#e5dcc8] shadow-[6px_6px_0px_#000] transition-all duration-150"
      >
        {renderArrow()}

        {/* Left Hazard Stripe Accent */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2 hazard-stripes border-r border-[#12110f]"
        />

        <div className="relative pl-4 pr-3 py-2.5 space-y-2">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 border-b border-[#35312b] pb-1">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#c86d1f]">
              <Radio className="h-3.5 w-3.5 shrink-0" />
              {meta.tag}
            </span>
            <span className="font-mono-num text-[9px] font-bold uppercase text-[#9c9484]">
              {step}/6
            </span>
          </div>

          {/* Concise Body Copy */}
          <p className="font-typewriter text-xs text-[#e5dcc8] leading-snug">
            {meta.text}
          </p>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              id="tutorial-skip-btn"
              onClick={completeGuidedTutorial}
              className="rounded-none border-2 border-[#35312b] bg-[#12110f] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8] transition-colors cursor-pointer"
            >
              SKIP TUTORIAL
            </button>

            <div className="flex items-center gap-1.5">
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
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
