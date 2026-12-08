import { Compass, Package, Swords } from 'lucide-react';
import { CARDS } from '../data/cards';
import { SCAVENGE_CARDS } from '../data/scavengeDeck';
import { useGameStore } from '../engine/store';

/**
 * Interactive Dawn decision prompts (Scout 2-Card Choice & Military Crate Weapon Claim).
 * Once interactive Dawn choices complete, CycleReportModal displays the full After-Action Report.
 */
export function DawnModal() {
  const players = useGameStore((s) => s.players);
  const pendingScoutChoice = useGameStore((s) => s.pendingScoutChoice);
  const pendingMilitaryCrateChoice = useGameStore(
    (s) => s.pendingMilitaryCrateChoice,
  );
  const resolveScoutChoice = useGameStore((s) => s.resolveScoutChoice);
  const resolveMilitaryCrateChoice = useGameStore(
    (s) => s.resolveMilitaryCrateChoice,
  );

  // 1. Scout 2-Card Choice Modal
  if (pendingScoutChoice) {
    const scoutOwner = players.find(
      (p) => p.id === pendingScoutChoice.playerId,
    );
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scout Scavenge Choice"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-2xl rounded-sm border border-cyan-500/50 bg-[#13161b] p-5 shadow-2xl tactical-corners">
          <div className="flex items-center gap-2.5 border-b border-[#262c36] pb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-cyan-950/60 border border-cyan-500/45 text-cyan-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono-num text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                DAWN RECON // {scoutOwner?.name ?? 'DEFENDER'}&apos;S SCOUT
              </p>
              <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-[#e6e2d8]">
                {pendingScoutChoice.allyName} Flipped 2 Locations — Choose 1
              </h2>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-slate-400">
            Select which Scavenge card to resolve. The other card is discarded safely.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {pendingScoutChoice.options.map((opt) => {
              const def = SCAVENGE_CARDS[opt.defId];
              const isHazard = def.category === 'HAZARD';
              const isSupply = def.category === 'SUPPLY_FIND';
              return (
                <button
                  key={opt.instanceId}
                  type="button"
                  onClick={() => resolveScoutChoice(opt.instanceId)}
                  className={`flex flex-col justify-between rounded-sm border p-4 text-left transition-all cursor-pointer hover:-translate-y-0.5 ${
                    isHazard
                      ? 'border-rose-500/50 bg-rose-950/25 hover:bg-rose-950/45'
                      : isSupply
                        ? 'border-emerald-500/50 bg-emerald-950/20 hover:bg-emerald-950/40'
                        : 'border-amber-500/50 bg-amber-950/20 hover:bg-amber-950/35'
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block rounded-sm px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wider ${
                        isHazard
                          ? 'bg-rose-600/25 text-rose-300'
                          : isSupply
                            ? 'bg-emerald-600/25 text-emerald-300'
                            : 'bg-amber-600/25 text-amber-300'
                      }`}
                    >
                      {def.category.replace('_', ' ')}
                    </span>
                    <h3 className="mt-2 font-display text-base font-extrabold uppercase tracking-wide text-[#e6e2d8]">
                      {def.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {def.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-[#262c36] font-display text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                    Choose This Location &rarr;
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. Military Crate Free Weapon Claim Modal
  if (pendingMilitaryCrateChoice) {
    const crateOwner = players.find(
      (p) => p.id === pendingMilitaryCrateChoice.playerId,
    );
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Military Crate Weapon Selection"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-2xl rounded-sm border border-emerald-500/50 bg-[#13161b] p-5 shadow-2xl tactical-corners">
          <div className="flex items-center gap-2.5 border-b border-[#262c36] pb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-emerald-950/60 border border-emerald-500/45 text-emerald-300">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono-num text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                SUPPLY FIND // {crateOwner?.name ?? 'DEFENDER'}&apos;S MILITARY CRATE
              </p>
              <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-[#e6e2d8]">
                Claim a Free Market Weapon (Cost &le; 4)
              </h2>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-slate-400">
            The chosen weapon is added directly to {crateOwner?.name ?? 'your'}{' '}
            Resting (Discard) pile.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 max-h-80 overflow-y-auto pr-1">
            {pendingMilitaryCrateChoice.eligibleWeapons.map((item) => {
              const def = CARDS[item.defId];
              return (
                <button
                  key={item.instanceId}
                  type="button"
                  onClick={() => resolveMilitaryCrateChoice(item.instanceId)}
                  className="flex flex-col justify-between rounded-sm border border-[#2c3340] bg-[#0b0d10]/85 p-3.5 text-left hover:border-emerald-500/60 hover:bg-emerald-950/25 transition-all cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#e6e2d8]">
                        <Swords className="h-3.5 w-3.5 text-rose-400" />
                        {def.name}
                      </span>
                      <span className="font-mono-num rounded-sm bg-[#13161b] border border-[#262c36] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        Cost {def.cost}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-snug text-slate-300">
                      {def.description}
                    </p>
                  </div>
                  <div className="mt-3 font-display text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Claim into Resting &rarr;
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
