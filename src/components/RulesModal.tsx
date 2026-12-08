import { useState } from 'react';
import { X } from 'lucide-react';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-none border-2 border-[#35312b] bg-[#1c1a17] text-[#e5dcc8] shadow-[6px_6px_0px_#000] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hazard Top Edge */}
        <div className="h-1.5 w-full shrink-0 hazard-stripes border-b-2 border-[#12110f]" />

        {/* Guaranteed-Visible Header + Close Button */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b-2 border-[#35312b] bg-[#12110f] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="font-mono-num text-[10px] font-bold uppercase tracking-[0.22em] text-[#c86d1f]">
              DOSSIER // SECTOR 09 OPERATIONS
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider text-[#e5dcc8] leading-tight">
              BASTION FIELD MANUAL
            </h2>
          </div>

          <button
            type="button"
            id="close-field-manual-btn"
            onClick={onClose}
            aria-label="Close Field Manual"
            className="shrink-0 flex h-8 w-8 items-center justify-center rounded-none border-2 border-[#35312b] bg-[#1c1a17] text-[#e5dcc8] hover:border-[#c86d1f] hover:text-[#c86d1f] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stamped Metal Tab Bar */}
        <div className="shrink-0 grid grid-cols-3 border-b-2 border-[#35312b] bg-[#12110f]">
          <button
            type="button"
            id="manual-tab-turn-order"
            onClick={() => setTab('TURN_ORDER')}
            className={`py-2 text-center font-display text-xs sm:text-sm font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
              tab === 'TURN_ORDER'
                ? 'bg-[#c86d1f] text-[#12110f]'
                : 'text-[#9c9484] hover:bg-[#24211d] hover:text-[#e5dcc8]'
            }`}
          >
            TURN ORDER
          </button>

          <button
            type="button"
            id="manual-tab-keywords"
            onClick={() => setTab('KEYWORDS')}
            className={`border-x-2 border-[#35312b] py-2 text-center font-display text-xs sm:text-sm font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
              tab === 'KEYWORDS'
                ? 'bg-[#9b1c1c] text-[#e5dcc8]'
                : 'text-[#9c9484] hover:bg-[#24211d] hover:text-[#e5dcc8]'
            }`}
          >
            KEYWORDS
          </button>

          <button
            type="button"
            id="manual-tab-coop"
            onClick={() => setTab('COOP')}
            className={`py-2 text-center font-display text-xs sm:text-sm font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
              tab === 'COOP'
                ? 'bg-[#4d5d42] text-[#e5dcc8]'
                : 'text-[#9c9484] hover:bg-[#24211d] hover:text-[#e5dcc8]'
            }`}
          >
            CO-OP RULES
          </button>
        </div>

        {/* Smoothly Scrolling Weathered Dossier Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-5">
          {tab === 'TURN_ORDER' && (
            <div className="space-y-5">
              {/* 01 // DAWN */}
              <section className="border-l-4 border-[#4d5d42] pl-3.5 pb-4 border-b border-[#35312b]">
                <h3 className="font-display text-base font-bold uppercase tracking-[0.12em] text-[#9db384]">
                  01 // DAWN (ROUNDS 2–10)
                </h3>
                <ul className="mt-2 space-y-1.5 font-typewriter text-xs sm:text-[13px] leading-relaxed text-[#e5dcc8]/90 list-disc pl-4">
                  <li>
                    Fire base passives (<strong>Triage Bay</strong> +2 HP,{' '}
                    <strong>Solar Grid</strong> +1 Scrap per defender).
                  </li>
                  <li>
                    Resolve Town scavengers: flip 1 Town card per Survivor (
                    <strong>Scout</strong> flips 2, pick 1). Returning permanent
                    Allies &amp; Weapons go to <strong>Resting</strong>.
                  </li>
                  <li>
                    Draw <strong>6 cards</strong> (7 with{' '}
                    <strong>Supply Locker</strong>) plus{' '}
                    <strong>1 Free Duty Survivor</strong> (exhausts at cycle
                    end so your deck stays lean).
                  </li>
                </ul>
              </section>

              {/* 02 // DAY */}
              <section className="border-l-4 border-[#c86d1f] pl-3.5 pb-4 border-b border-[#35312b]">
                <h3 className="font-display text-base font-bold uppercase tracking-[0.12em] text-[#c86d1f]">
                  02 // DAY — BUILD &amp; SCAVENGE
                </h3>
                <ul className="mt-2 space-y-1.5 font-typewriter text-xs sm:text-[13px] leading-relaxed text-[#e5dcc8]/90 list-disc pl-4">
                  <li>
                    Check <strong>Tonight&apos;s Intel</strong> above the Zombie
                    Lane to plan your counters before Dusk.
                  </li>
                  <li>
                    Send Survivors to Town (arm them with a Weapon or send 2+ in
                    a Pair to survive lethal Town Hazards).
                  </li>
                  <li>
                    Build Barricades, lay Traps, buy gear in the Market, or
                    invest Scrap in Tower Upgrades &amp; Compound Buildings.
                  </li>
                  <li>
                    <strong>One Hand per Cycle:</strong> every card you spend by
                    Day leaves fewer weapons when Dusk hits.
                  </li>
                </ul>
              </section>

              {/* 03 // DUSK */}
              <section className="border-l-4 border-[#9b1c1c] pl-3.5 pb-4 border-b border-[#35312b]">
                <h3 className="font-display text-base font-bold uppercase tracking-[0.12em] text-[#d9534f]">
                  03 // DUSK — WAVE REVEAL
                </h3>
                <ul className="mt-2 space-y-1.5 font-typewriter text-xs sm:text-[13px] leading-relaxed text-[#e5dcc8]/90 list-disc pl-4">
                  <li>
                    Zombies spawn into each active Tower&apos;s lane per the
                    Night 1–10 schedule (plus any <strong>Followed Home</strong>{' '}
                    Runners).
                  </li>
                  <li>
                    Night 4 triggers an early <strong>Mini-Surge</strong>; Night
                    10 unleashes the <strong>Apex Boss(es)</strong>.
                  </li>
                  <li>
                    Resolve Dusk abilities (<strong>Alert</strong>, Apex Dusk
                    effects) and Co-op Surge lane assignments.
                  </li>
                </ul>
              </section>

              {/* 04 // NIGHT */}
              <section className="border-l-4 border-[#9b1c1c] pl-3.5">
                <h3 className="font-display text-base font-bold uppercase tracking-[0.12em] text-[#e5dcc8]">
                  04 // NIGHT — COMBAT &amp; HORDE STRIKE
                </h3>
                <ul className="mt-2 space-y-1.5 font-typewriter text-xs sm:text-[13px] leading-relaxed text-[#e5dcc8]/90 list-disc pl-4">
                  <li>
                    Fire Weapons (boosted by Survivors/Sharpshooters), trigger
                    Searchlights, or burn 2 Scrap for a{' '}
                    <strong>Flare Shell</strong> (2 DMG all + strip Ambush).
                  </li>
                  <li>
                    On <strong>Resolve Horde</strong>: Auto-Turrets fire &rarr;
                    Placed Traps trigger &rarr; Surviving zombies hit Barricades
                    then Tower HP (Barbed Wire deals 1 DMG back).
                  </li>
                  <li>
                    Surviving zombies remain in lane at current HP. Unspent hand
                    moves to Resting and the After-Action Report opens at Dawn.
                  </li>
                </ul>
              </section>
            </div>
          )}

          {tab === 'KEYWORDS' && (
            <div className="space-y-4">
              {[
                {
                  term: 'ARMOR X',
                  bar: 'border-[#9c9484]',
                  desc: 'Reduces damage from every hit by X. Bypassed by Hunting Rifle or stripped for the Night by Searchlights.',
                },
                {
                  term: 'ACID',
                  bar: 'border-[#4d5d42]',
                  desc: 'Ignores active Barricades completely and damages Tower HP directly (Spitter, Plaguebearer).',
                },
                {
                  term: 'AMBUSH',
                  bar: 'border-[#c86d1f]',
                  desc: 'Bypasses placed Traps during Horde Strike unless stripped by Searchlights or a Flare Shell.',
                },
                {
                  term: 'VOLATILE',
                  bar: 'border-[#9b1c1c]',
                  desc: 'Detonates on death, dealing splash damage to other zombies in lane and direct damage to the Tower.',
                },
                {
                  term: 'BREACH / RELENTLESS',
                  bar: 'border-[#9b1c1c]',
                  desc: 'Breach shatters remaining Barricade after hitting. Relentless both ignores Traps and shatters Barricades.',
                },
                {
                  term: 'ARMED & PAIRED CHECKS',
                  bar: 'border-[#c86d1f]',
                  desc: 'Armed: Scavenger carries a Weapon (or Compound Armory auto-arms 1/Day). Paired: 2+ Survivors sent by the same player that Day.',
                },
                {
                  term: 'RESTING VS. LOST',
                  bar: 'border-[#35312b]',
                  desc: 'RESTING (Discard) cycles back into your Draw Pile when reshuffled. LOST removes the card permanently from the match.',
                },
              ].map((item) => (
                <div
                  key={item.term}
                  className={`border-l-4 ${item.bar} pl-3.5 pb-3 border-b border-[#35312b] last:border-b-0`}
                >
                  <p className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#e5dcc8]">
                    {item.term}
                  </p>
                  <p className="mt-1 font-typewriter text-xs leading-relaxed text-[#9c9484]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'COOP' && (
            <div className="space-y-4">
              <section className="border-l-4 border-[#9b1c1c] pl-3.5 pb-3.5 border-b border-[#35312b]">
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#d9534f]">
                  DUSK SURGE &amp; APEX ASSIGNMENT
                </h3>
                <p className="mt-1 font-typewriter text-xs leading-relaxed text-[#e5dcc8]/90">
                  In 2–4P Co-op, extra Surge zombies (and Night 10 Apex Bosses —
                  1 for 2P, 2 for 3–4P) pause at Dusk so the squad chooses which
                  Tower lane absorbs each threat.
                </p>
              </section>

              <section className="border-l-4 border-[#c86d1f] pl-3.5 pb-3.5 border-b border-[#35312b]">
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#c86d1f]">
                  CROSS-LANE SUPPORT &amp; THE HOWLER
                </h3>
                <p className="mt-1 font-typewriter text-xs leading-relaxed text-[#e5dcc8]/90">
                  Towers sit in order (TOWER 1 &harr; TOWER 2 &harr; TOWER 3
                  &harr; TOWER 4). Sidearms, Rifles, Medics, and Sniper Nest
                  weapons can cover adjacent teammates — unless{' '}
                  <strong>The Howler</strong> is alive, jamming cross-lane fire.
                </p>
              </section>

              <section className="border-l-4 border-[#4d5d42] pl-3.5 pb-3.5 border-b border-[#35312b]">
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#9db384]">
                  SHARED COMPOUND POOL
                </h3>
                <p className="mt-1 font-typewriter text-xs leading-relaxed text-[#e5dcc8]/90">
                  Shared Compound Buildings scale by{' '}
                  <strong>Base Cost + 2 per extra player</strong>. Deposit Scrap
                  into the Shared Pool during Day to jointly build Radio Dish,
                  Workshop, Field Hospital, Solar Grid, Armory, or Flare
                  Launcher.
                </p>
              </section>

              <section className="border-l-4 border-[#9c9484] pl-3.5">
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#e5dcc8]">
                  FALLEN TOWER EVACUATION
                </h3>
                <p className="mt-1 font-typewriter text-xs leading-relaxed text-[#e5dcc8]/90">
                  If a Tower hits 0 HP, it is marked <strong>EVACUATED</strong>{' '}
                  and surviving zombies spill into the nearest active lane. The
                  evacuated defender relocates with their deck to a host
                  teammate&apos;s Tower and keeps fighting until Night 10.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#35312b] bg-[#12110f] px-4 py-3 sm:px-5">
          {onReplayTour ? (
            <button
              type="button"
              id="replay-tour-from-manual-btn"
              onClick={() => {
                onClose();
                onReplayTour();
              }}
              className="rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8] transition-colors cursor-pointer"
            >
              REPLAY BOARD TOUR
            </button>
          ) : (
            <span className="font-mono-num text-[10px] uppercase tracking-widest text-[#9c9484]">
              FIELD MANUAL // REV. 09
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-none border-2 border-[#000] bg-[#c86d1f] px-4 py-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#12110f] shadow-[3px_3px_0px_#000] hover:bg-[#d97b29] transition-colors cursor-pointer"
          >
            CLOSE MANUAL
          </button>
        </div>
      </div>
    </div>
  );
}
