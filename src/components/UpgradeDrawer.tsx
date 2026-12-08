import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Building2,
  Check,
  Coins,
  Lock,
  Wrench,
} from 'lucide-react';
import {
  COMPOUND_BUILDING_LIST,
  MAX_TOWER_UPGRADES,
  TOWER_UPGRADE_LIST,
  getCompoundBuildingCost,
} from '../data/upgrades';
import { useGameStore } from '../engine/store';
import type { PlayerState } from '../engine/types';

interface UpgradeDrawerProps {
  player: PlayerState;
}

export function UpgradeDrawer({ player }: UpgradeDrawerProps) {
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const startingPlayerCount = useGameStore((s) => s.startingPlayerCount);
  const compound = useGameStore((s) => s.compound);
  const buildTowerUpgrade = useGameStore((s) => s.buildTowerUpgrade);
  const buildCompoundBuilding = useGameStore((s) => s.buildCompoundBuilding);
  const contributeToCompoundPool = useGameStore(
    (s) => s.contributeToCompoundPool,
  );
  const withdrawFromCompoundPool = useGameStore(
    (s) => s.withdrawFromCompoundPool,
  );

  const isDay = phase === 'DAY';
  const isCoop = players.length > 1;
  const slotsFull = player.tower.upgrades.length >= MAX_TOWER_UPGRADES;
  const discount = player.nextUpgradeCostReductionToday;
  const playerPoolContribution = compound.poolContributions[player.id] ?? 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Personal Tower Upgrades */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-cyan-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              {player.name}&apos;s Tower Upgrades ({player.tower.upgrades.length}/
              {MAX_TOWER_UPGRADES})
            </h3>
          </div>
          {player.tower.fallen ? (
            <span className="rounded bg-rose-500/15 border border-rose-500/35 px-2 py-0.5 text-[11px] font-bold text-rose-300">
              Tower Evacuated
            </span>
          ) : discount > 0 && isDay ? (
            <span className="rounded bg-cyan-500/15 border border-cyan-500/35 px-2 py-0.5 text-[11px] font-bold text-cyan-300">
              Mechanic Discount: -{discount} Scrap
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TOWER_UPGRADE_LIST.map((upgrade) => {
            const isBuilt = player.tower.upgrades.includes(upgrade.id);
            const isLocked = player.tower.fallen || (!isBuilt && slotsFull);
            const effectiveCost = Math.max(0, upgrade.cost - discount);
            const canBuild =
              isDay && !isBuilt && !isLocked && player.scrap >= effectiveCost;

            return (
              <div
                key={upgrade.id}
                className={`flex flex-col justify-between rounded-xl border p-3 ${
                  isBuilt
                    ? 'border-cyan-500/40 bg-cyan-950/20'
                    : isLocked
                      ? 'border-zinc-800/70 bg-zinc-950/40 opacity-65'
                      : 'border-zinc-800 bg-zinc-950/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-zinc-100">
                      {upgrade.name}
                    </h4>
                    {isBuilt ? (
                      <span className="inline-flex items-center gap-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                        <Check className="h-3 w-3" />
                        Built
                      </span>
                    ) : isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold uppercase text-zinc-400">
                        <Lock className="h-3 w-3" />
                        {player.tower.fallen ? 'Fallen' : 'Max 3'}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">
                    {upgrade.description}
                  </p>
                </div>

                {!isBuilt && (
                  <button
                    type="button"
                    disabled={!canBuild}
                    onClick={() => buildTowerUpgrade(player.id, upgrade.id)}
                    className={`mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      canBuild
                        ? 'bg-cyan-500 text-zinc-950 hover:bg-cyan-400 cursor-pointer'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5" />
                    <span className="font-mono-num">
                      Build ({effectiveCost} Scrap
                      {effectiveCost < upgrade.cost
                        ? ` from ${upgrade.cost}`
                        : ''}
                      )
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Shared Compound Buildings + Co-op Scrap Pool */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Shared Compound Buildings ({compound.buildings.length}/
              {COMPOUND_BUILDING_LIST.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            {isCoop
              ? `Scaled Cost (+${(startingPlayerCount - 1) * 2} for ${startingPlayerCount}P)`
              : 'Permanent Compound Tech'}
          </span>
        </div>

        {/* Shared Compound Scrap Pool (Co-op Only) */}
        {isCoop && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-amber-200">
                  Shared Compound Scrap Pool:
                </span>
                <span
                  id="compound-pool-total"
                  className="font-mono-num rounded bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-xs font-bold text-amber-300"
                >
                  {compound.sharedScrapPool} Scrap
                </span>
              </div>

              {isDay && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    id="pool-contribute-1"
                    disabled={player.scrap < 1}
                    onClick={() => contributeToCompoundPool(player.id, 1)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold transition-colors ${
                      player.scrap >= 1
                        ? 'border-amber-500/45 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 cursor-pointer'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    <ArrowDownToLine className="h-3 w-3" />
                    +1
                  </button>
                  <button
                    type="button"
                    id="pool-contribute-2"
                    disabled={player.scrap < 2}
                    onClick={() => contributeToCompoundPool(player.id, 2)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold transition-colors ${
                      player.scrap >= 2
                        ? 'border-amber-500/45 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 cursor-pointer'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    +2
                  </button>
                  <button
                    type="button"
                    id="pool-contribute-all"
                    disabled={player.scrap < 1}
                    onClick={() =>
                      contributeToCompoundPool(player.id, player.scrap)
                    }
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold transition-colors ${
                      player.scrap >= 1
                        ? 'border-amber-500/45 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 cursor-pointer'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    All ({player.scrap})
                  </button>
                  {playerPoolContribution > 0 && (
                    <button
                      type="button"
                      id="pool-withdraw-1"
                      onClick={() => withdrawFromCompoundPool(player.id, 1)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-zinc-700 cursor-pointer"
                    >
                      <ArrowUpFromLine className="h-3 w-3" />
                      -1
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
              {players.map((p) => {
                const contrib = compound.poolContributions[p.id] ?? 0;
                return (
                  <span
                    key={p.id}
                    className={`rounded px-2 py-0.5 border ${
                      p.id === player.id
                        ? 'border-amber-500/35 bg-zinc-900 text-zinc-200'
                        : 'border-zinc-800 bg-zinc-950/60 text-slate-400'
                    }`}
                  >
                    {p.name}: <strong className="text-amber-300">{p.scrap}</strong>{' '}
                    held
                    {contrib > 0 ? ` (${contrib} in pool)` : ''}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {COMPOUND_BUILDING_LIST.map((building) => {
            const isBuilt = compound.buildings.includes(building.id);
            const scaledCost = getCompoundBuildingCost(
              building,
              startingPlayerCount,
            );
            const effectiveCost = Math.max(0, scaledCost - discount);
            const combinedFunds = compound.sharedScrapPool + player.scrap;
            const canBuild =
              isDay && !isBuilt && combinedFunds >= effectiveCost;
            const fromPool = Math.min(compound.sharedScrapPool, effectiveCost);
            const fromPlayer = Math.max(0, effectiveCost - fromPool);

            return (
              <div
                key={building.id}
                className={`flex flex-col justify-between rounded-xl border p-3 ${
                  isBuilt
                    ? 'border-emerald-500/40 bg-emerald-950/20'
                    : 'border-zinc-800 bg-zinc-950/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-zinc-100">
                      {building.name}
                    </h4>
                    {isBuilt && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                        <Check className="h-3 w-3" />
                        Online
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">
                    {building.description}
                  </p>
                </div>

                {!isBuilt && (
                  <button
                    type="button"
                    disabled={!canBuild}
                    onClick={() => buildCompoundBuilding(player.id, building.id)}
                    className={`mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      canBuild
                        ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5" />
                    <span className="font-mono-num">
                      Build {effectiveCost}
                      {isCoop && fromPool > 0
                        ? ` (Pool ${fromPool}${fromPlayer > 0 ? `+${fromPlayer}` : ''})`
                        : ' Scrap'}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
