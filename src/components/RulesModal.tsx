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
  onReplayTour?: () => void;
}

type ManualTab = 'TURN_ORDER' | 'KEYWORDS' | 'COOP';

export function RulesModal({ open, onClose, onReplayTour }: RulesModalProps) {
  const [tab, setTab] = useState<ManualTab>('TURN_ORDER');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Field Manual"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-sm border border-[#323a47] bg-[#13161b] shadow-2xl overflow-hidden tactical-corners"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#262c36] bg-[#0b0d10] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-cyan-950/50 border border-cyan-500/40 text-cyan-400">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-[#e6e2d8] leading-none">
                Bastion Field Manual
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Tactical reference for turn order, keywords, and Co-op rules
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Field Manual"
            className="rounded-sm p-1.5 text-slate-400 hover:bg-[#1f252e] hover:text-[#e6e2d8] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-2 border-b border-[#262c36] bg-[#0e1116] px-5 py-2">
          <button
            type="button"
            id="manual-tab-turn-order"
            onClick={() => setTab('TURN_ORDER')}
            className={`rounded-sm px-3 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'TURN_ORDER'
                ? 'bg-amber-600/20 border border-amber-500/60 text-amber-200'
                : 'bg-[#13161b] border border-[#262c36] text-slate-400 hover:text-[#e6e2d8]'
            }`}
          >
            Turn Order
          </button>

          <button
            type="button"
            id="manual-tab-keywords"
            onClick={() => setTab('KEYWORDS')}
            className={`rounded-sm px-3 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'KEYWORDS'
                ? 'bg-red-700/25 border border-red-500/60 text-red-200'
                : 'bg-[#13161b] border border-[#262c36] text-slate-400 hover:text-[#e6e2d8]'
            }`}
          >
            Keywords
          </button>

          <button
            type="button"
            id="manual-tab-coop"
            onClick={() => setTab('COOP')}
            className={`rounded-sm px-3 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              tab === 'COOP'
                ? 'bg-cyan-600/20 border border-cyan-500/60 text-cyan-200'
                : 'bg-[#13161b] border border-[#262c36] text-slate-400 hover:text-[#e6e2d8]'
            }`}
          >
            Co-op Rules
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {tab === 'TURN_ORDER' && (
            <>
              <div className="rounded-sm border border-cyan-500/30 bg-[#0b0d10]/90 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-cyan-300">
                  <Sunrise className="h-4 w-4" />
                  1. Dawn (Rounds 2–10)
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-300 list-disc pl-4">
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

              <div className="rounded-sm border border-amber-600/35 bg-[#0b0d10]/90 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-amber-400">
                  <Sun className="h-4 w-4" />
                  2. Day — Build &amp; Scavenge
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-300 list-disc pl-4">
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

              <div className="rounded-sm border border-red-700/40 bg-[#0b0d10]/90 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-red-400">
                  <Swords className="h-4 w-4" />
                  3. Dusk — Wave Reveal
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-300 list-disc pl-4">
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

              <div className="rounded-sm border border-red-600/45 bg-[#0b0d10]/90 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-red-300">
                  <Moon className="h-4 w-4" />
                  4. Night — Combat &amp; Horde Strike
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-300 list-disc pl-4">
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
              <div className="rounded-sm border border-[#262c36] bg-[#0b0d10] p-3">
                <span className="inline-block rounded-sm bg-slate-700/80 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-slate-100">
                  Armor X
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Reduces damage from every hit by X. Ignored by{' '}
                  <strong className="text-[#e6e2d8]">Hunting Rifle</strong> or
                  stripped for the Night by{' '}
                  <strong className="text-cyan-300">Searchlights</strong>.
                </p>
              </div>

              <div className="rounded-sm border border-[#262c36] bg-[#0b0d10] p-3">
                <span className="inline-block rounded-sm bg-emerald-900/60 border border-emerald-500/40 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-emerald-300">
                  Acid
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Completely bypasses active{' '}
                  <strong className="text-amber-300">Barricades</strong> and
                  damages Tower HP directly (Spitter, Plaguebearer).
                </p>
              </div>

              <div className="rounded-sm border border-[#262c36] bg-[#0b0d10] p-3">
                <span className="inline-block rounded-sm bg-amber-900/50 border border-amber-500/40 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-amber-300">
                  Ambush
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Ignores placed <strong className="text-amber-300">Traps</strong>{' '}
                  during Horde Strike unless stripped by{' '}
                  <strong className="text-cyan-300">Searchlights</strong>.
                </p>
              </div>

              <div className="rounded-sm border border-[#262c36] bg-[#0b0d10] p-3">
                <span className="inline-block rounded-sm bg-orange-900/50 border border-orange-500/40 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-orange-300">
                  Volatile
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Explodes on death, dealing splash damage to other zombies in
                  the lane and/or direct damage to the Tower.
                </p>
              </div>

              <div className="rounded-sm border border-[#262c36] bg-[#0b0d10] p-3">
                <span className="inline-block rounded-sm bg-red-950/70 border border-red-500/40 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-red-300">
                  Breach / Relentless
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong>Breach</strong> shatters any remaining Barricade after
                  hitting. <strong>Relentless</strong> both ignores Traps and
                  destroys Barricades.
                </p>
              </div>

              <div className="rounded-sm border border-[#262c36] bg-[#0b0d10] p-3">
                <span className="inline-block rounded-sm bg-cyan-950/70 border border-cyan-500/40 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-cyan-300">
                  Armed &amp; Paired Checks
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong>Armed:</strong> Scavenger carries a Weapon (or uses
                  Compound Armory). <strong>Paired:</strong> 2+ Survivors sent by
                  the same player that Day.
                </p>
              </div>

              <div className="sm:col-span-2 rounded-sm border border-amber-600/40 bg-amber-950/15 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-amber-400">
                  <Compass className="h-4 w-4" />
                  Resting (Discard) vs. Lost (Removed)
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong className="text-amber-200">RESTING (Discard):</strong>{' '}
                  Normal played cards, purchased cards, and safely returning
                  scavengers cycle back into your deck when reshuffled.
                  <br />
                  <strong className="text-red-300">LOST (Removed):</strong>{' '}
                  Survivors killed by Town Hazards, detonated Claymore Mines,
                  culled starters, and 1-use Provisions are permanently removed
                  from the match.
                </p>
              </div>
            </div>
          )}

          {tab === 'COOP' && (
            <div className="space-y-3">
              <div className="rounded-sm border border-red-700/35 bg-[#0b0d10] p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-red-400">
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

              <div className="rounded-sm border border-cyan-600/35 bg-[#0b0d10] p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-cyan-300">
                  <Users className="h-4 w-4" />
                  Cross-Lane Support &amp; The Howler
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Towers sit in adjacent order (TOWER 1 &harr; TOWER 2 &harr;
                  TOWER 3 &harr; TOWER 4). Cards like <strong>Sidearm</strong>,{' '}
                  <strong>Hunting Rifle</strong>, <strong>Field Medic</strong>,{' '}
                  <strong>Emergency Medkit</strong>, and{' '}
                  <strong>Sniper Nest</strong> weapons can assist adjacent
                  teammates — unless <strong>The Howler</strong> is alive, which
                  jams all adjacent-lane targeting until killed.
                </p>
              </div>

              <div className="rounded-sm border border-amber-600/35 bg-[#0b0d10] p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-amber-400">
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

              <div className="rounded-sm border border-emerald-600/35 bg-[#0b0d10] p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-emerald-400">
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
        <div className="flex items-center justify-between border-t border-[#262c36] bg-[#0b0d10] px-5 py-3">
          {onReplayTour ? (
            <button
              type="button"
              id="replay-tour-from-manual-btn"
              onClick={() => {
                onClose();
                onReplayTour();
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#2a313d] bg-[#13161b] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-500/50 hover:text-[#e6e2d8] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Board Tour
            </button>
          ) : (
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-slate-500">
              Bastion Operations Manual
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-sm bg-amber-600 px-4 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-amber-500 transition-colors cursor-pointer"
          >
            Close Manual
          </button>
        </div>
      </div>
    </div>
  );
}
