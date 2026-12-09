import { useState } from 'react';
import { X } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  onReplayTour?: () => void;
}

type ManualTab = 'TURN_ORDER' | 'KEYWORDS' | 'COOP';

/**
 * Concise, scannable weathered Field Manual cheat-sheet modal.
 * Mobile-safe with fixed header & close button and smooth internal body scroll.
 */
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
        <div className="h-1.5 w-full shrink-0 hazard-stripes border-b-2 border-[#12110f]" />

        {/* Guaranteed-Visible Header + Close Button */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b-2 border-[#35312b] bg-[#12110f] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="font-mono-num text-[10px] font-bold uppercase tracking-[0.22em] text-[#c86d1f]">
              QUICK REFERENCE // SECTOR 09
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

        {/* Stamped Metal Tabs */}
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

        {/* Crisp Scannable Cheat-Sheet Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {tab === 'TURN_ORDER' && (
            <div className="space-y-4">
              <section className="border-l-4 border-[#4d5d42] pl-3.5 pb-3 border-b border-[#35312b]">
                <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-[#9db384]">
                  01 // DAWN (ROUNDS 2–10)
                </h3>
                <ul className="mt-1.5 space-y-1 font-typewriter text-xs text-[#e5dcc8]/90 list-disc pl-4">
                  <li>Base passives fire (Triage Bay +2 HP, Solar Grid +1 Scrap).</li>
                  <li>Returning Scavengers flip Town cards for Scrap, Loot, or Hazards.</li>
                  <li>
                    Draw 6 cards (+1 Supply Locker) plus 1 Daily Volunteer (free
                    each Dawn, exhausts at Night&apos;s end).
                  </li>
                </ul>
              </section>

              <section className="border-l-4 border-[#c86d1f] pl-3.5 pb-3 border-b border-[#35312b]">
                <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-[#c86d1f]">
                  02 // DAY — BUILD &amp; SCAVENGE
                </h3>
                <ul className="mt-1.5 space-y-1 font-typewriter text-xs text-[#e5dcc8]/90 list-disc pl-4">
                  <li>Check Tonight&apos;s Intel above the lane before spending cards.</li>
                  <li>Send Survivors to Town—arm with a Weapon or pair 2+ to survive Hazards.</li>
                  <li>Buy gear in Market, install Tower Upgrades, or fund Compound Buildings.</li>
                  <li>One Hand per Cycle: unused Day cards stay for Night combat.</li>
                </ul>
              </section>

              <section className="border-l-4 border-[#9b1c1c] pl-3.5 pb-3 border-b border-[#35312b]">
                <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-[#d9534f]">
                  03 // DUSK — WAVE REVEAL
                </h3>
                <ul className="mt-1.5 space-y-1 font-typewriter text-xs text-[#e5dcc8]/90 list-disc pl-4">
                  <li>Zombies spawn per Night 1–10 schedule plus any Followed Home Runners.</li>
                  <li>Night 4 triggers a Mini-Surge; Night 10 deploys the Apex Boss(es).</li>
                  <li>Resolve Alert/Dusk abilities and Co-op Surge lane assignments.</li>
                </ul>
              </section>

              <section className="border-l-4 border-[#9b1c1c] pl-3.5">
                <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-[#e5dcc8]">
                  04 // NIGHT — COMBAT &amp; HORDE STRIKE
                </h3>
                <ul className="mt-1.5 space-y-1 font-typewriter text-xs text-[#e5dcc8]/90 list-disc pl-4">
                  <li>Fire Weapons, trigger Searchlights, or burn 2 Scrap for a Flare Shell.</li>
                  <li>Horde Strike order: Auto-Turrets &rarr; Traps &rarr; Zombies hit Barricade then Tower.</li>
                  <li>Unkilled zombies stay in lane; surviving Night 10 wins extraction.</li>
                </ul>
              </section>
            </div>
          )}

          {tab === 'KEYWORDS' && (
            <div className="space-y-3">
              {[
                {
                  term: 'ARMOR X',
                  bar: 'border-[#9c9484]',
                  desc: 'Blocks X damage per hit (ignored by Hunting Rifle or Searchlights).',
                },
                {
                  term: 'ACID',
                  bar: 'border-[#4d5d42]',
                  desc: 'Bypasses Barricades and damages Tower HP directly.',
                },
                {
                  term: 'AMBUSH',
                  bar: 'border-[#c86d1f]',
                  desc: 'Ignores Traps unless stripped by Searchlights or Flare Shell.',
                },
                {
                  term: 'VOLATILE',
                  bar: 'border-[#9b1c1c]',
                  desc: 'Explodes on death, damaging other zombies in lane and the Tower.',
                },
                {
                  term: 'BREACH / RELENTLESS',
                  bar: 'border-[#9b1c1c]',
                  desc: 'Breach shatters Barricades; Relentless also ignores Traps.',
                },
                {
                  term: 'ARMED & PAIRED',
                  bar: 'border-[#c86d1f]',
                  desc: 'Armed = carries Weapon (or Armory); Paired = 2+ Survivors sent same Day.',
                },
                {
                  term: 'RESTING VS. LOST',
                  bar: 'border-[#35312b]',
                  desc: 'Resting reshuffles into your deck; Lost is removed permanently.',
                },
              ].map((item) => (
                <div
                  key={item.term}
                  className={`border-l-4 ${item.bar} pl-3 pb-2.5 border-b border-[#35312b] last:border-b-0`}
                >
                  <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#e5dcc8]">
                    {item.term}
                  </span>
                  <span className="mx-2 text-[#c86d1f]">—</span>
                  <span className="font-typewriter text-xs text-[#9c9484]">
                    {item.desc}
                  </span>
                </div>
              ))}
            </div>
          )}

          {tab === 'COOP' && (
            <div className="space-y-3.5">
              <div className="border-l-4 border-[#9b1c1c] pl-3 pb-3 border-b border-[#35312b]">
                <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#d9534f]">
                  DUSK SURGE &amp; APEX ASSIGNMENT
                </p>
                <p className="mt-1 font-typewriter text-xs text-[#e5dcc8]/90">
                  Team assigns extra Surge zombies (and Night 10 Apex Bosses) to any active Tower lane.
                </p>
              </div>

              <div className="border-l-4 border-[#c86d1f] pl-3 pb-3 border-b border-[#35312b]">
                <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#c86d1f]">
                  ADJACENT SUPPORT &amp; THE HOWLER
                </p>
                <p className="mt-1 font-typewriter text-xs text-[#e5dcc8]/90">
                  Cross-lane weapons &amp; medics cover adjacent Towers unless The Howler jams lanes.
                </p>
              </div>

              <div className="border-l-4 border-[#4d5d42] pl-3 pb-3 border-b border-[#35312b]">
                <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#9db384]">
                  SHARED COMPOUND POOL
                </p>
                <p className="mt-1 font-typewriter text-xs text-[#e5dcc8]/90">
                  Compound costs scale +2 Scrap per extra player; pool Scrap together during Day.
                </p>
              </div>

              <div className="border-l-4 border-[#9c9484] pl-3">
                <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#e5dcc8]">
                  EVACUATION (0 HP TOWER)
                </p>
                <p className="mt-1 font-typewriter text-xs text-[#e5dcc8]/90">
                  Fallen lane spills to nearest neighbor; evacuated defender relocates and keeps playing.
                </p>
              </div>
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
              FIELD CHEAT-SHEET // REV. 09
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
