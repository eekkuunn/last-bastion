import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Compass,
  Heart,
  Package,
  ShieldAlert,
  Skull,
  Sunrise,
  Swords,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { SCAVENGE_CARDS } from '../data/scavengeDeck';
import { useGameStore } from '../engine/store';

export function DawnModal() {
  const players = useGameStore((s) => s.players);
  const pendingScoutChoice = useGameStore((s) => s.pendingScoutChoice);
  const pendingMilitaryCrateChoice = useGameStore(
    (s) => s.pendingMilitaryCrateChoice,
  );
  const dawnReport = useGameStore((s) => s.dawnReport);
  const resolveScoutChoice = useGameStore((s) => s.resolveScoutChoice);
  const resolveMilitaryCrateChoice = useGameStore(
    (s) => s.resolveMilitaryCrateChoice,
  );
  const dismissDawnReport = useGameStore((s) => s.dismissDawnReport);

  const isCoop = players.length > 1;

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
        className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-2xl rounded-2xl border border-cyan-500/40 bg-zinc-900 p-6 shadow-2xl">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-400">
                Dawn Recon — {scoutOwner?.name ?? 'Defender'}&apos;s Scout
              </p>
              <h2 className="text-lg font-bold text-zinc-100">
                {pendingScoutChoice.allyName} Flipped 2 Locations — Choose 1
              </h2>
            </div>
          </div>

          <p className="mt-2 text-xs text-slate-400">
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
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer hover:-translate-y-0.5 ${
                    isHazard
                      ? 'border-rose-500/45 bg-rose-950/25 hover:bg-rose-950/45'
                      : isSupply
                        ? 'border-emerald-500/45 bg-emerald-950/20 hover:bg-emerald-950/40'
                        : 'border-amber-500/45 bg-amber-950/20 hover:bg-amber-950/35'
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isHazard
                          ? 'bg-rose-500/20 text-rose-300'
                          : isSupply
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {def.category.replace('_', ' ')}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-zinc-100">
                      {def.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {def.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-zinc-800 text-xs font-bold text-cyan-300">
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
        className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-2xl rounded-2xl border border-emerald-500/40 bg-zinc-900 p-6 shadow-2xl">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                Supply Find — {crateOwner?.name ?? 'Defender'}&apos;s Military Crate
              </p>
              <h2 className="text-lg font-bold text-zinc-100">
                Claim a Free Market Weapon (Cost &le; 4)
              </h2>
            </div>
          </div>

          <p className="mt-2 text-xs text-slate-400">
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
                  className="flex flex-col justify-between rounded-xl border border-zinc-700 bg-zinc-950/80 p-3.5 text-left hover:border-emerald-500/60 hover:bg-emerald-950/20 transition-all cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-zinc-100">
                        <Swords className="h-3.5 w-3.5 text-rose-400" />
                        {def.name}
                      </span>
                      <span className="font-mono-num rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        Cost {def.cost}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-snug text-slate-300">
                      {def.description}
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-emerald-300">
                    Claim into Discard &rarr;
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3. Dawn Summary Report Modal (Rounds 2-10)
  if (!dawnReport) return null;

  const totalScrapGained = dawnReport.playerReports.reduce(
    (sum, pr) =>
      sum +
      pr.solarGridScrap +
      pr.scavengeOutcomes.reduce((s, o) => s + o.scrapGained, 0),
    0,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dawn Summary Report"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-amber-500/35 bg-zinc-900 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300">
              <Sunrise className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                Dawn Report — Round {dawnReport.round}
              </p>
              <h2 className="text-xl font-bold text-zinc-100">
                The Sun Rises Over the Bastion
              </h2>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300/80">
              {isCoop ? 'Team Scrap Gained' : 'Total Scrap Gained'}
            </p>
            <p className="font-mono-num text-lg font-bold text-amber-300 flex items-center justify-end gap-1">
              <Coins className="h-4 w-4" />+{totalScrapGained}
            </p>
          </div>
        </div>

        {/* Report Body */}
        <div className="mt-5 max-h-[55vh] overflow-y-auto space-y-4 pr-1">
          {dawnReport.playerReports.map((pr) => (
            <div
              key={pr.playerId}
              className={`space-y-2.5 ${
                isCoop
                  ? 'rounded-xl border border-zinc-800 bg-zinc-950/40 p-3.5'
                  : ''
              }`}
            >
              {isCoop && (
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-100">
                    {pr.playerName}
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Drew <strong className="text-zinc-200">{pr.cardsDrawn}</strong>{' '}
                    cards
                  </span>
                </div>
              )}

              {/* Dawn Passives + Hand Draw */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {pr.triageHeal > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 font-semibold text-emerald-300">
                    <Heart className="h-3.5 w-3.5" />
                    Triage Bay: +{pr.triageHeal} HP
                  </span>
                )}
                {pr.solarGridScrap > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 border border-amber-500/35 px-2.5 py-1 font-semibold text-amber-300">
                    <Coins className="h-3.5 w-3.5" />
                    Solar Grid: +{pr.solarGridScrap} Scrap
                  </span>
                )}
                {!isCoop && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-950 border border-zinc-800 px-2.5 py-1 font-medium text-slate-300">
                    Drew <strong className="text-zinc-100">{pr.cardsDrawn}</strong>{' '}
                    cards for Day {dawnReport.round}
                  </span>
                )}
              </div>

              {/* Returning Scavengers */}
              {pr.scavengeOutcomes.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-xs text-slate-400">
                  No scavengers were deployed to Town yesterday.
                </div>
              ) : (
                <div className="space-y-2">
                  {pr.scavengeOutcomes.map((entry, idx) => {
                    const isLost = entry.outcome === 'LOST';
                    const isSaved = entry.outcome === 'SAVED_BY_FIELD_HOSPITAL';
                    return (
                      <div
                        key={`${entry.scavengeCardId}-${idx}`}
                        className={`rounded-xl border p-3.5 ${
                          isLost
                            ? 'border-rose-500/45 bg-rose-950/25'
                            : isSaved
                              ? 'border-cyan-500/45 bg-cyan-950/20'
                              : 'border-zinc-800 bg-zinc-950/75'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {isLost ? (
                              <Skull className="h-4 w-4 text-rose-400" />
                            ) : isSaved ? (
                              <ShieldAlert className="h-4 w-4 text-cyan-400" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            )}
                            <span className="text-sm font-bold text-zinc-100">
                              {entry.allyName}
                            </span>
                            {entry.weaponName && (
                              <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                                + {entry.weaponName}
                              </span>
                            )}
                            <span className="text-xs text-slate-500">&rarr;</span>
                            <span className="text-xs font-bold text-amber-300">
                              {entry.scavengeCardName}
                            </span>
                          </div>

                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              isLost
                                ? 'bg-rose-500/20 text-rose-300'
                                : isSaved
                                  ? 'bg-cyan-500/20 text-cyan-200'
                                  : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {isLost
                              ? 'LOST'
                              : isSaved
                                ? 'SAVED (FIELD HOSPITAL)'
                                : 'RETURNED'}
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                          {entry.summary}
                        </p>

                        {entry.runnerFollowedHome && (
                          <div className="mt-2 inline-flex items-center gap-1.5 rounded bg-rose-500/15 border border-rose-500/35 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Followed Home: +1 Runner will spawn at Dusk tonight
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end border-t border-zinc-800 pt-4">
          <button
            type="button"
            id="dismiss-dawn-report-btn"
            onClick={dismissDawnReport}
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Begin Day {dawnReport.round} &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
