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
import { CompoundVisual } from './CompoundVisual';

export type UpgradeSubTab = 'TOWER' | 'COMPOUND';

interface UpgradeDrawerProps {
  player: PlayerState;
  activeTab: UpgradeSubTab;
  onSelectTab: (tab: UpgradeSubTab) => void;
}

export function UpgradeDrawer({
  player,
  activeTab,
  onSelectTab,
}: UpgradeDrawerProps) {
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
    <div className="space-y-4">
      {/* Stamped Sub-Tab Switcher: Personal Tower vs Shared Compound */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#35312b] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="upgrade-subtab-tower"
            onClick={() => onSelectTab('TOWER')}
            className={`inline-flex items-center gap-1.5 rounded-none border-2 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'TOWER'
                ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                : 'border-[#35312b] bg-[#12110f] text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8]'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            TOWER UPGRADES ({player.tower.upgrades.length}/{MAX_TOWER_UPGRADES})
          </button>

          <button
            type="button"
            id="upgrade-subtab-compound"
            onClick={() => onSelectTab('COMPOUND')}
            className={`inline-flex items-center gap-1.5 rounded-none border-2 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'COMPOUND'
                ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                : 'border-[#35312b] bg-[#12110f] text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8]'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            SHARED COMPOUND ({compound.buildings.length}/
            {COMPOUND_BUILDING_LIST.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {discount > 0 && isDay && (
            <span className="border-2 border-[#4d5d42] bg-[#4d5d42]/25 px-2 py-0.5 font-mono-num text-[11px] font-bold uppercase text-[#c6d6b0]">
              MECHANIC DISCOUNT: -{discount} SCRAP
            </span>
          )}
          <span className="border-2 border-[#35312b] bg-[#12110f] px-2.5 py-0.5 font-mono-num text-xs font-bold text-[#c86d1f]">
            {player.scrap} SCRAP
          </span>
        </div>
      </div>

      {/* TAB 1: Personal Tower Upgrades */}
      {activeTab === 'TOWER' && (
        <div id="tower-upgrades-panel" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.15em] text-[#e5dcc8]">
              {player.name}&apos;S FORTIFICATION SLOTS (
              {player.tower.upgrades.length}/{MAX_TOWER_UPGRADES})
            </h3>
            {player.tower.fallen ? (
              <span className="border border-[#9b1c1c] bg-[#9b1c1c]/25 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#f2a6a4]">
                TOWER EVACUATED
              </span>
            ) : (
              <span className="font-typewriter text-[11px] text-[#9c9484]">
                Built upgrades mount directly onto your watchtower.
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {TOWER_UPGRADE_LIST.map((upgrade) => {
              const isBuilt = player.tower.upgrades.includes(upgrade.id);
              const isLocked = player.tower.fallen || (!isBuilt && slotsFull);
              const effectiveCost = Math.max(0, upgrade.cost - discount);
              const canBuild =
                isDay && !isBuilt && !isLocked && player.scrap >= effectiveCost;

              return (
                <div
                  key={upgrade.id}
                  className={`flex flex-col justify-between rounded-none border-2 p-3 shadow-[3px_3px_0px_#000] ${
                    isBuilt
                      ? 'border-[#4d5d42] bg-[#4d5d42]/15'
                      : isLocked
                        ? 'border-[#35312b]/70 bg-[#12110f]/55 opacity-60'
                        : 'border-[#35312b] bg-[#12110f]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold uppercase tracking-wide text-[#e5dcc8]">
                        {upgrade.name}
                      </h4>
                      {isBuilt ? (
                        <span className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#4d5d42]/30 px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase text-[#c6d6b0]">
                          <Check className="h-3 w-3" />
                          BUILT
                        </span>
                      ) : isLocked ? (
                        <span className="inline-flex items-center gap-1 border border-[#35312b] bg-[#1c1a17] px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase text-[#9c9484]">
                          <Lock className="h-3 w-3" />
                          {player.tower.fallen ? 'FALLEN' : 'MAX 3'}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 font-typewriter text-[11px] leading-snug text-[#9c9484]">
                      {upgrade.description}
                    </p>
                  </div>

                  {!isBuilt && (
                    <button
                      type="button"
                      disabled={!canBuild}
                      onClick={() => buildTowerUpgrade(player.id, upgrade.id)}
                      className={`mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-none border-2 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                        canBuild
                          ? 'border-[#000] bg-[#c86d1f] text-[#12110f] shadow-[2px_2px_0px_#000] hover:bg-[#d97b29] cursor-pointer'
                          : 'border-[#35312b] bg-[#1c1a17] text-[#5c564c] cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span className="font-mono-num">
                        BUILD ({effectiveCost} SCRAP
                        {effectiveCost < upgrade.cost
                          ? ` FROM ${upgrade.cost}`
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
      )}

      {/* TAB 2: Shared Compound Buildings + Co-op Scrap Pool */}
      {activeTab === 'COMPOUND' && (
        <div id="shared-compound-panel" className="space-y-3">
          <div className="border-2 border-[#35312b] bg-[#12110f] p-3">
            <CompoundVisual />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.15em] text-[#e5dcc8]">
              SHARED COMPOUND INFRASTRUCTURE ({compound.buildings.length}/
              {COMPOUND_BUILDING_LIST.length})
            </h3>
            <span className="font-typewriter text-[11px] text-[#9c9484]">
              {isCoop
                ? `Scaled Cost (+${(startingPlayerCount - 1) * 2} for ${startingPlayerCount}P)`
                : 'Permanent base-wide structures shared across the compound.'}
            </span>
          </div>

          {/* Shared Compound Scrap Pool (Co-op Only) */}
          {isCoop && (
            <div className="border-2 border-[#c86d1f] bg-[#12110f] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4 text-[#c86d1f]" />
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8]">
                    SHARED COMPOUND SCRAP POOL:
                  </span>
                  <span
                    id="compound-pool-total"
                    className="font-mono-num border border-[#c86d1f] bg-[#c86d1f]/20 px-2 py-0.5 text-xs font-bold text-[#c86d1f]"
                  >
                    {compound.sharedScrapPool} SCRAP
                  </span>
                </div>

                {isDay && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      id="pool-contribute-1"
                      disabled={player.scrap < 1}
                      onClick={() => contributeToCompoundPool(player.id, 1)}
                      className={`inline-flex items-center gap-1 rounded-none border-2 px-2 py-0.5 font-mono-num text-[11px] font-bold transition-colors ${
                        player.scrap >= 1
                          ? 'border-[#c86d1f] bg-[#c86d1f]/20 text-[#e5dcc8] hover:bg-[#c86d1f] hover:text-[#12110f] cursor-pointer'
                          : 'border-[#35312b] bg-[#1c1a17] text-[#5c564c] cursor-not-allowed'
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
                      className={`inline-flex items-center gap-1 rounded-none border-2 px-2 py-0.5 font-mono-num text-[11px] font-bold transition-colors ${
                        player.scrap >= 2
                          ? 'border-[#c86d1f] bg-[#c86d1f]/20 text-[#e5dcc8] hover:bg-[#c86d1f] hover:text-[#12110f] cursor-pointer'
                          : 'border-[#35312b] bg-[#1c1a17] text-[#5c564c] cursor-not-allowed'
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
                      className={`rounded-none border-2 px-2 py-0.5 font-mono-num text-[11px] font-bold transition-colors ${
                        player.scrap >= 1
                          ? 'border-[#c86d1f] bg-[#c86d1f]/20 text-[#e5dcc8] hover:bg-[#c86d1f] hover:text-[#12110f] cursor-pointer'
                          : 'border-[#35312b] bg-[#1c1a17] text-[#5c564c] cursor-not-allowed'
                      }`}
                    >
                      ALL ({player.scrap})
                    </button>
                    {playerPoolContribution > 0 && (
                      <button
                        type="button"
                        id="pool-withdraw-1"
                        onClick={() => withdrawFromCompoundPool(player.id, 1)}
                        className="inline-flex items-center gap-1 rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
                      >
                        <ArrowUpFromLine className="h-3 w-3" />
                        -1
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] text-[#9c9484]">
                {players.map((p) => {
                  const contrib = compound.poolContributions[p.id] ?? 0;
                  return (
                    <span
                      key={p.id}
                      className={`border px-2 py-0.5 font-mono-num ${
                        p.id === player.id
                          ? 'border-[#c86d1f] bg-[#1c1a17] text-[#e5dcc8]'
                          : 'border-[#35312b] bg-[#1c1a17]/60 text-[#9c9484]'
                      }`}
                    >
                      {p.name}:{' '}
                      <strong className="text-[#c86d1f]">{p.scrap}</strong> held
                      {contrib > 0 ? ` (${contrib} in pool)` : ''}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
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
                  className={`flex flex-col justify-between rounded-none border-2 p-3 shadow-[3px_3px_0px_#000] ${
                    isBuilt
                      ? 'border-[#4d5d42] bg-[#4d5d42]/15'
                      : 'border-[#35312b] bg-[#12110f]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold uppercase tracking-wide text-[#e5dcc8]">
                        {building.name}
                      </h4>
                      {isBuilt && (
                        <span className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#4d5d42]/30 px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase text-[#c6d6b0]">
                          <Check className="h-3 w-3" />
                          ONLINE
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 font-typewriter text-[11px] leading-snug text-[#9c9484]">
                      {building.description}
                    </p>
                  </div>

                  {!isBuilt && (
                    <button
                      type="button"
                      disabled={!canBuild}
                      onClick={() =>
                        buildCompoundBuilding(player.id, building.id)
                      }
                      className={`mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-none border-2 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                        canBuild
                          ? 'border-[#000] bg-[#c86d1f] text-[#12110f] shadow-[2px_2px_0px_#000] hover:bg-[#d97b29] cursor-pointer'
                          : 'border-[#35312b] bg-[#1c1a17] text-[#5c564c] cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span className="font-mono-num">
                        BUILD {effectiveCost}
                        {isCoop && fromPool > 0
                          ? ` (POOL ${fromPool}${fromPlayer > 0 ? `+${fromPlayer}` : ''})`
                          : ' SCRAP'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
