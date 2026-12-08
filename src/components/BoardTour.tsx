import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, X } from 'lucide-react';

export const BOARD_TOUR_STORAGE_KEY = 'lb_tour_done';

interface TourStep {
  target: 'tower' | 'lane' | 'town' | 'market' | 'hand';
  title: string;
  body: string;
  preferredSide: 'bottom' | 'top' | 'left' | 'right';
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    target: 'tower',
    title: 'YOUR BASTION TOWER',
    body: 'Keep your Tower above 0 HP through Night 10 to reach extraction. Upgrades you build appear right here on your fortification.',
    preferredSide: 'bottom',
  },
  {
    target: 'lane',
    title: 'THE ZOMBIE LANE',
    body: "At Dusk, zombies spawn into this lane. Any zombie you don't kill at Night stays here and attacks again—clear them before they overwhelm you.",
    preferredSide: 'top',
  },
  {
    target: 'town',
    title: 'TOWN SCAVENGE ZONE',
    body: 'Send Survivors to town during the Day to bring back Scrap at next Dawn. Town Hazards can kill them permanently (LOST)—arm them with a Weapon or send them in Pairs to bring them home safely.',
    preferredSide: 'left',
  },
  {
    target: 'market',
    title: 'MARKET & UPGRADES',
    body: 'Spend Scrap here during the Day to draft stronger Weapons, Traps, and Allies, or build the Radio Dish early to reveal the Night 10 Apex Boss.',
    preferredSide: 'bottom',
  },
  {
    target: 'hand',
    title: 'ONE HAND PER CYCLE',
    body: 'You draw ONE hand every Dawn. Every card you spend or send to town during the Day leaves you with fewer defenses when Night falls. Try sending a Survivor to town now, then hit End Day.',
    preferredSide: 'top',
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

interface BoardTourProps {
  open: boolean;
  onFinish: () => void;
}

export function BoardTour({ open, onFinish }: BoardTourProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [viewport, setViewport] = useState({ w: 1280, h: 720 });

  const step = TOUR_STEPS[stepIdx];

  const measureTarget = useCallback(() => {
    if (!open) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    const top = Math.max(2, r.top - pad);
    const left = Math.max(2, r.left - pad);
    const right = Math.min(window.innerWidth - 2, r.right + pad);
    const bottom = Math.min(window.innerHeight - 2, r.bottom + pad);
    setRect({
      top,
      left,
      right,
      bottom,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    });
  }, [open, step.target]);

  useEffect(() => {
    if (open) {
      setStepIdx(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    measureTarget();
    const raf = window.requestAnimationFrame(measureTarget);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, stepIdx, measureTarget]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFinish();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (stepIdx < TOUR_STEPS.length - 1) {
          setStepIdx((i) => i + 1);
        } else {
          onFinish();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, stepIdx, onFinish]);

  if (!open) return null;

  // Compute clamped callout card position near the spotlight target
  const cardW = Math.min(368, viewport.w - 24);
  const cardH = 196;
  const gap = 14;
  let cardLeft = Math.round((viewport.w - cardW) / 2);
  let cardTop = Math.round((viewport.h - cardH) / 2);

  if (rect) {
    if (step.preferredSide === 'bottom' && rect.bottom + gap + cardH <= viewport.h - 12) {
      cardTop = rect.bottom + gap;
      cardLeft = rect.left + rect.width / 2 - cardW / 2;
    } else if (step.preferredSide === 'top' && rect.top - gap - cardH >= 12) {
      cardTop = rect.top - gap - cardH;
      cardLeft = rect.left + rect.width / 2 - cardW / 2;
    } else if (step.preferredSide === 'left' && rect.left - gap - cardW >= 12) {
      cardLeft = rect.left - gap - cardW;
      cardTop = rect.top + rect.height / 2 - cardH / 2;
    } else if (step.preferredSide === 'right' && rect.right + gap + cardW <= viewport.w - 12) {
      cardLeft = rect.right + gap;
      cardTop = rect.top + rect.height / 2 - cardH / 2;
    } else if (rect.top - gap - cardH >= 12) {
      cardTop = rect.top - gap - cardH;
      cardLeft = rect.left + rect.width / 2 - cardW / 2;
    } else if (rect.bottom + gap + cardH <= viewport.h - 12) {
      cardTop = rect.bottom + gap;
      cardLeft = rect.left + rect.width / 2 - cardW / 2;
    }

    cardLeft = Math.max(12, Math.min(viewport.w - cardW - 12, cardLeft));
    cardTop = Math.max(12, Math.min(viewport.h - cardH - 12, cardTop));
  }

  const isLast = stepIdx === TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Interactive Board Tour — Step ${stepIdx + 1} of ${TOUR_STEPS.length}`}
      id="board-tour-overlay"
      className="fixed inset-0 z-50"
    >
      {/* 4-Panel Dimming Cutout Mask */}
      {rect ? (
        <>
          <div
            className="fixed left-0 top-0 right-0 bg-black/75 transition-all duration-200"
            style={{ height: rect.top }}
          />
          <div
            className="fixed left-0 right-0 bottom-0 bg-black/75 transition-all duration-200"
            style={{ top: rect.bottom }}
          />
          <div
            className="fixed left-0 bg-black/75 transition-all duration-200"
            style={{
              top: rect.top,
              height: rect.height,
              width: rect.left,
            }}
          />
          <div
            className="fixed right-0 bg-black/75 transition-all duration-200"
            style={{
              top: rect.top,
              height: rect.height,
              left: rect.right,
            }}
          />

          {/* Glowing Hazard-Amber Tactical Spotlight Frame */}
          <div
            id="board-tour-spotlight"
            className="pointer-events-none fixed border-2 border-amber-500 shadow-[0_0_26px_rgba(217,119,6,0.6),inset_0_0_12px_rgba(217,119,6,0.2)] transition-all duration-200"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
          >
            <span className="absolute -top-1 -left-1 h-3 w-3 border-t-2 border-l-2 border-amber-300" />
            <span className="absolute -top-1 -right-1 h-3 w-3 border-t-2 border-r-2 border-amber-300" />
            <span className="absolute -bottom-1 -left-1 h-3 w-3 border-b-2 border-l-2 border-amber-300" />
            <span className="absolute -bottom-1 -right-1 h-3 w-3 border-b-2 border-r-2 border-amber-300" />
          </div>
        </>
      ) : (
        <div className="fixed inset-0 bg-black/75" />
      )}

      {/* Sharp Tactical Callout Card */}
      <div
        id="board-tour-card"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardW,
        }}
        className="fixed z-50 border border-amber-500/70 bg-[#13161b] shadow-2xl rounded-sm tactical-corners transition-all duration-200"
      >
        <div className="h-1 w-full bg-amber-600" />

        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Crosshair className="h-3.5 w-3.5 text-amber-500" />
              <span className="font-mono-num text-[10px] font-bold uppercase tracking-widest text-amber-400">
                BRIEFING {stepIdx + 1} / {TOUR_STEPS.length}
              </span>
            </div>

            <button
              type="button"
              id="board-tour-skip-btn"
              onClick={onFinish}
              className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-[#e6e2d8] transition-colors cursor-pointer"
            >
              <span>Skip Tour</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <h2 className="mt-1.5 font-display text-xl font-extrabold uppercase tracking-wider text-[#e6e2d8] leading-tight">
            {step.title}
          </h2>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {step.body}
          </p>

          {/* Progress Pips + Navigation */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#262c36] pt-3">
            <div className="flex items-center gap-1">
              {TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.target}
                  type="button"
                  aria-label={`Jump to step ${idx + 1}`}
                  onClick={() => setStepIdx(idx)}
                  className={`h-1.5 transition-all cursor-pointer ${
                    idx === stepIdx
                      ? 'w-5 bg-amber-500'
                      : idx < stepIdx
                        ? 'w-2 bg-amber-700'
                        : 'w-2 bg-zinc-700'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="board-tour-back-btn"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  stepIdx === 0
                    ? 'border-[#222730] bg-[#0e1116] text-zinc-600 cursor-not-allowed'
                    : 'border-[#323a47] bg-[#191e25] text-[#e6e2d8] hover:border-amber-500/50 cursor-pointer'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>

              {!isLast ? (
                <button
                  type="button"
                  id="board-tour-next-btn"
                  onClick={() =>
                    setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-sm bg-amber-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-amber-500 transition-colors cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  id="board-tour-finish-btn"
                  onClick={onFinish}
                  className="inline-flex items-center gap-1 rounded-sm bg-emerald-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-500 transition-colors cursor-pointer"
                >
                  Begin Defense
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
