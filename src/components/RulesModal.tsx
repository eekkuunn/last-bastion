import { useState } from 'react';
import {
  BookOpen,
  Building2,
  Compass,
  Moon,
  RotateCcw,
  Shield,
  Skull,
  Sun,
  Sunrise,
  Swords,
  Users,
  X,
} from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  onReplayOnboarding: () => void;
}

type ManualTab = 'TURN_ORDER' | 'KEYWORDS' | 'COOP';

export function RulesModal({
  open,
  onClose,
  onReplayOnboarding,
}: RulesModalProps) {
  const [tab, setTab] = useState<ManualTab>('TURN_ORDER');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Field Manual"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/80 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-100">
                Bastion Field Manual
              </h2>
              <p className="text-[11px] text-slate-400">
                Quick tactical reference for turn phases, keywords, and Co-op rules
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Field Manual"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-2 border-b border-zinc-800 bg-zinc-950/40 px-5 py-2.5">
          <button
            type="button"
            id="manual-tab-turn-order"
            onClick={() => setTab('TURN_ORDER')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'TURN_ORDER'
                ? 'bg-amber-500/20 border border-amber-500/45 text-amber-200'
                : 'bg-zinc-900 border border-zinc-800 text-slate-400 hover:text-zinc-200'
            }`}
          >
            Turn Order
          </button>

          <button
            type="button"
            id="manual-tab-keywords"
            onClick={() => setTab('KEYWORDS')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'KEYWORDS'
                ? 'bg-rose-500/20 border border-rose-500/45 text-rose-200'
                : 'bg-zinc-900 border border-zinc-800 text-slate-400 hover:text-zinc-200'
            }`}
          >
            Keywords
          </button>

          <button
            type="button"
            id="manual-tab-coop"
            onClick={() => setTab('COOP')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'COOP'
                ? 'bg-cyan-500/20 border border-cyan-500/45 text-cyan-200'
                : 'bg-zinc-900 border border-zinc-800 text-slate-400 hover:text-zinc-200'
            }`}
          >
            Co-op Rules
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {tab === 'TURN_ORDER' && (
            <>
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                  <Sunrise className="h-4 w-4" />
                  1. Dawn (Rounds 2–10)
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc pl-4">
                  <li>
                    Trigger Dawn passives (<strong>Triage Bay</strong> +2 HP,{' '}
                    <strong>Solar Grid</strong> +1 Scrap per player).
                  </li>
                  <li>
                    Resolve deployed scavengers: flip 1 Scavenge card per
                    Survivor (<strong>Scout</strong> flips 2, choose 1).
                    Returning scavengers &amp; attached Weapons go to{' '}
                    <strong>Resting (Discard)</strong>.
                  </li>
                  <li>
                    Draw <strong>6 cards</strong> (7 with{' '}
                    <strong>Supply Locker</strong>), reshuffling Discard when
                    needed.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Sun className="h-4 w-4" />
                  2. Day — Build &amp; Scavenge
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc pl-4">
                  <li>
                    Send Survivors/Allies to Town (optionally attaching 1 Weapon
                    from hand to pass Armed Checks).
                  </li>
                  <li>
                    Play Day cards: Repair Towers, erect Barricades, lay Traps,
                    install Auto-Turrets, or spend Provisions.
                  </li>
                  <li>
                    Spend Scrap in the Day Market (purchased cards go to
                    Discard), install Tower Upgrades (max 3), or fund Shared
                    Compound Buildings.
                  </li>
                  <li>
                    <strong>Unused cards stay in hand for Night!</strong>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  <Swords className="h-4 w-4" />
                  3. Dusk — Wave Reveal
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc pl-4">
                  <li>
                    Spawn zombies into each active Tower&apos;s lane per the
                    Night 1–10 schedule (plus any <strong>Followed Home</strong>{' '}
                    Runners).
                  </li>
                  <li>
                    Night 10 reveals and deploys the{' '}
                    <strong>Active Apex Boss(es)</strong>.
                  </li>
                  <li>
                    Resolve Dusk abilities (<strong>Alert</strong>, Apex Dusk
                    effects) and Co-op Surge lane assignments.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-rose-500/40 bg-zinc-950/80 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  <Moon className="h-4 w-4" />
                  4. Night — Combat &amp; Horde Strike
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc pl-4">
                  <li>
                    Play Weapons (with optional Survivor/Sharpshooter boosts),
                    Allies, Searchlights, and Flare Launcher.
                  </li>
                  <li>
                    On <strong>Resolve Horde Strike</strong>: Auto-Turrets fire
                    first &rarr; Placed Traps trigger &rarr; Surviving zombies
                    strike Barricades then Tower HP (Barbed Wire deals 1 DMG
                    back).
                  </li>
                  <li>
                    Surviving zombies stay in lane with current HP. Remaining
                    hand is discarded, temporary Barricades/Traps clear, and the
                    next Dawn begins.
                  </li>
                </ul>
              </div>
            </>
          )}

          {tab === 'KEYWORDS' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-600/40 bg-zinc-950/80 p-3">
                <span className="inline-block rounded bg-slate-700/80 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-100">
                  Armor X
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Reduces damage from every hit by X. Ignored by{' '}
                  <strong className="text-zinc-100">Hunting Rifle</strong> or
                  stripped for the Night by{' '}
                  <strong className="text-cyan-300">Searchlights</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-zinc-950/80 p-3">
                <span className="inline-block rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-300">
                  Acid
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Completely bypasses active{' '}
                  <strong className="text-amber-300">Barricades</strong> and
                  damages Tower HP directly (Spitter, Plaguebearer).
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/35 bg-zinc-950/80 p-3">
                <span className="inline-block rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                  Ambush
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Ignores placed <strong className="text-amber-300">Traps</strong>{' '}
                  during Horde Strike unless stripped by{' '}
                  <strong className="text-cyan-300">Searchlights</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-orange-500/35 bg-zinc-950/80 p-3">
                <span className="inline-block rounded bg-orange-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-orange-300">
                  Volatile
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Explodes on death, dealing splash damage to other zombies in
                  the lane and/or direct damage to the Tower.
                </p>
              </div>

              <div className="rounded-xl border border-rose-500/35 bg-zinc-950/80 p-3">
                <span className="inline-block rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-rose-300">
                  Breach / Relentless
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong>Breach</strong> shatters any remaining Barricade after
                  hitting. <strong>Relentless</strong> both ignores Traps and
                  destroys Barricades.
                </p>
              </div>

              <div className="rounded-xl border border-cyan-500/35 bg-zinc-950/80 p-3">
                <span className="inline-block rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-cyan-300">
                  Armed &amp; Paired Checks
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong>Armed:</strong> Scavenger carries a Weapon (or uses
                  Compound Armory). <strong>Paired:</strong> 2+ Survivors sent by
                  the same player that Day.
                </p>
              </div>

              <div className="sm:col-span-2 rounded-xl border border-amber-500/35 bg-amber-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Compass className="h-4 w-4" />
                  Resting (Discard) vs. Lost (Removed)
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong className="text-amber-200">RESTING (Discard):</strong>{' '}
                  Normal played cards, purchased cards, and safely returning
                  scavengers cycle back into your deck when reshuffled.
                  <br />
                  <strong className="text-rose-300">LOST (Removed):</strong>{' '}
                  Survivors killed by Town Hazards, detonated Claymore Mines,
                  culled starters, and 1-use Provisions (Ration Pack, Molotov,
                  Emergency Medkit) are permanently removed from the match.
                </p>
              </div>
            </div>
          )}

          {tab === 'COOP' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-rose-500/35 bg-rose-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  <Skull className="h-4 w-4" />
                  Dusk Surge &amp; Night 10 Apex Assignment
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  At Dusk in 2–4P Co-op, extra <strong>Surge zombies</strong>{' '}
                  (and Night 10 <strong>Apex Bosses</strong> — 1 for 2P, 2 for
                  3–4P) pause in the Dusk Assignment Modal so the team decides
                  which active Tower lane absorbs each threat before Night
                  combat starts.
                </p>
              </div>

              <div className="rounded-xl border border-cyan-500/35 bg-cyan-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                  <Users className="h-4 w-4" />
                  Cross-Lane Support &amp; The Howler
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Towers sit in adjacent order (T1 &harr; T2 &harr; T3 &harr;
                  T4). Cards like <strong>Sidearm</strong>,{' '}
                  <strong>Hunting Rifle</strong>, <strong>Field Medic</strong>,{' '}
                  <strong>Emergency Medkit</strong>, and{' '}
                  <strong>Sniper Nest</strong> weapons can assist adjacent
                  teammates — unless <strong>The Howler</strong> is alive, which
                  jams all adjacent-lane targeting until killed.
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Building2 className="h-4 w-4" />
                  Shared Compound Pool &amp; Scaling
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Shared Compound Buildings scale by{' '}
                  <strong className="text-amber-200">
                    Base Cost + 2 per extra player
                  </strong>
                  . Any defender can contribute Scrap into the{' '}
                  <strong>Shared Compound Scrap Pool</strong> during Day to
                  jointly fund Radio Dish, Workshop, Field Hospital, Solar Grid,
                  Compound Armory, or Flare Launcher.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  <Shield className="h-4 w-4" />
                  Fallen Tower Evacuation
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  If a Tower hits 0 HP, it is marked <strong>EVACUATED</strong>{' '}
                  and any surviving zombies spill into the nearest active
                  neighbor&apos;s lane. The evacuated defender keeps their deck,
                  relocates to their host teammate&apos;s Tower, and continues
                  playing cards to help defend until extraction!
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950/70 px-5 py-3">
          <button
            type="button"
            id="replay-onboarding-btn"
            onClick={() => {
              onClose();
              onReplayOnboarding();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-zinc-700 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay Quick Briefing
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-zinc-100 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-white transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
