import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  Moon,
  Radio,
  Shield,
  Skull,
  Sun,
  Swords,
  Trophy,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';

export const ONBOARDING_STORAGE_KEY = 'last_bastion_onboarding_dismissed';

interface OnboardingModalProps {
  open: boolean;
  onClose: (dontShowAgain: boolean) => void;
  /** Default checked state of "Don't show again" when modal opens. */
  defaultDontShowAgain?: boolean;
}

const TOTAL_SLIDES = 4;

export function OnboardingModal({
  open,
  onClose,
  defaultDontShowAgain = true,
}: OnboardingModalProps) {
  const [slide, setSlide] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(defaultDontShowAgain);

  useEffect(() => {
    if (open) {
      setSlide(0);
      setDontShowAgain(defaultDontShowAgain);
    }
  }, [open, defaultDontShowAgain]);

  if (!open) return null;

  const handleFinish = () => {
    onClose(dontShowAgain);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New Player Onboarding"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-xl rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl overflow-hidden">
        {/* Top Header Strip */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/70 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="rounded bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
              Field Briefing
            </span>
            <span className="font-mono-num text-xs font-semibold text-slate-400">
              {slide + 1} / {TOTAL_SLIDES}
            </span>
          </div>

          <button
            type="button"
            id="onboarding-skip-btn"
            onClick={handleFinish}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-slate-400 hover:border-zinc-700 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <span>Skip Tutorial</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Slide Body */}
        <div className="p-6">
          {slide === 0 && (
            <div className="space-y-4">
              {/* Mini Diagram: 10 Nights -> Extraction */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
                <div className="flex flex-col items-center gap-1 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300">
                    <Shield className="h-5 w-5" />
                  </div>
                  <span className="font-mono-num text-[10px] font-bold uppercase text-slate-300">
                    Nights 1–9
                  </span>
                </div>

                <ArrowRight className="h-4 w-4 text-zinc-600 shrink-0" />

                <div className="flex flex-col items-center gap-1 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-500/45 text-rose-300">
                    <Skull className="h-5 w-5" />
                  </div>
                  <span className="font-mono-num text-[10px] font-bold uppercase text-rose-300">
                    Night 10 Apex
                  </span>
                </div>

                <ArrowRight className="h-4 w-4 text-zinc-600 shrink-0" />

                <div className="flex flex-col items-center gap-1 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/45 text-emerald-300">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <span className="font-mono-num text-[10px] font-bold uppercase text-emerald-300">
                    Extraction
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-zinc-100">
                  Survive 10 Nights
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Hold the Last Bastion until the Extraction Chopper arrives
                  after <strong className="text-rose-300">Night 10</strong>. In
                  Co-op, if even <strong className="text-emerald-300">one Tower</strong>{' '}
                  survives, everyone wins.
                </p>
              </div>
            </div>
          )}

          {slide === 1 && (
            <div className="space-y-4">
              {/* Mini Diagram: One Hand Split Across Day & Night */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
                <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-300">
                    <Sun className="h-4 w-4" />
                    Day Phase
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Scavenge, repair, lay Traps, build Barricades &amp; buy gear.
                  </p>
                </div>

                <div className="rounded-lg border border-rose-500/35 bg-rose-950/20 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-rose-300">
                    <Moon className="h-4 w-4" />
                    Night Phase
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Fight incoming waves using whatever cards remain in hand.
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-zinc-100">
                  Day vs. Night (One Hand)
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  You draw <strong className="text-amber-300">ONE hand of 6 cards</strong>{' '}
                  at Dawn. Cards you spend during Day leave you with fewer
                  weapons when the horde hits at Night.
                </p>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div className="space-y-4">
              {/* Mini Diagram: Safe Return vs Lost */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
                <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <Swords className="h-3.5 w-3.5" />
                    <span>Armed</span>
                    <span className="text-zinc-500">/</span>
                    <Users className="h-3.5 w-3.5" />
                    <span>Paired (2+)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-200">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Returns <strong className="text-amber-300">RESTING</strong>{' '}
                      (Discard) with Scrap
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-rose-500/35 bg-rose-950/25 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                    <Compass className="h-3.5 w-3.5" />
                    <span>Solo Unarmed Hazard</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-rose-200">
                    <Skull className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    <span>
                      Survivor permanently{' '}
                      <strong className="text-rose-300">LOST</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-zinc-100">
                  The Scavenge Gamble
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Send Survivors to town during Day to bring back Scrap at next
                  Dawn—but Town Hazards can kill them permanently (
                  <strong className="text-rose-300">LOST</strong>). Arm them with
                  a <strong className="text-zinc-100">Weapon</strong> or send
                  them in <strong className="text-emerald-300">Pairs</strong> to
                  bring them home safely (
                  <strong className="text-amber-300">RESTING</strong> in Discard).
                </p>
              </div>
            </div>
          )}

          {slide === 3 && (
            <div className="space-y-4">
              {/* Mini Diagram: Scrap -> Upgrades + Radio Dish */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
                <div className="flex flex-col items-center gap-1 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300">
                    <Coins className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase text-amber-300">
                    Spend Scrap
                  </span>
                </div>

                <ArrowRight className="h-4 w-4 text-zinc-600 shrink-0" />

                <div className="flex flex-col items-center gap-1 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                    <Wrench className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase text-emerald-300">
                    Market &amp; Tower
                  </span>
                </div>

                <ArrowRight className="h-4 w-4 text-zinc-600 shrink-0" />

                <div className="flex flex-col items-center gap-1 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/45 text-cyan-300">
                    <Radio className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase text-cyan-300">
                    Radio Dish Intel
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-zinc-100">
                  Upgrade &amp; Adapt
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Spend Scrap to buy stronger weapons and allies, fortify your
                  Tower (max 3 upgrades), and build the{' '}
                  <strong className="text-cyan-300">Radio Dish</strong> early to
                  scout the <strong className="text-rose-300">Night 10 Apex Boss</strong>{' '}
                  and peek upcoming Scavenge cards.
                </p>
              </div>
            </div>
          )}

          {/* Slide Dots */}
          <div className="mt-5 flex items-center justify-center gap-2">
            {Array.from({ length: TOTAL_SLIDES }, (_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setSlide(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === slide
                    ? 'w-7 bg-amber-400'
                    : 'w-2 bg-zinc-700 hover:bg-zinc-600'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950/60 px-5 py-3.5">
          <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              id="onboarding-dont-show-checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-900 accent-amber-500 cursor-pointer"
            />
            <span>Don&apos;t show again</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={slide === 0}
              onClick={() => setSlide((s) => Math.max(0, s - 1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                slide === 0
                  ? 'border-zinc-800 bg-zinc-900/50 text-zinc-600 cursor-not-allowed'
                  : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700 cursor-pointer'
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Back
            </button>

            {slide < TOTAL_SLIDES - 1 ? (
              <button
                type="button"
                id="onboarding-next-btn"
                onClick={() => setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                id="onboarding-finish-btn"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                Enter the Bastion
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
