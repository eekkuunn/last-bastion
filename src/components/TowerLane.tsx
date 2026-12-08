import {
  Crosshair,
  Flame,
  Heart,
  Lock,
  RadioTower,
  Shield,
  Skull,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { MAX_TOWER_UPGRADES, TOWER_UPGRADES } from '../data/upgrades';
import { ZOMBIES } from '../data/zombies';
import { useGameStore } from '../engine/store';
import type { PlayerState, ZombieInstance } from '../engine/types';
import {
  areSeatsAdjacent,
  getEffectiveTowerOwner,
  isAdjacentTargetingBlocked,
} from '../engine/utils';
import { TowerVisual } from './TowerVisual';
import { getKeywordBadge, type PendingUiAction } from './uiTypes';

interface TowerLaneProps {
  towerOwner: PlayerState;
  activePlayer: PlayerState;
  isMultiTower: boolean;
  pendingAction: PendingUiAction;
  onStartSearchlights: (playerId: string) => void;
  onStartFlareLauncher: () => void;
  onSelectZombie: (targetPlayerId: string, zombie: ZombieInstance) => void;
  onSelectLaneAoe: (targetPlayerId: string) => void;
  onSelectTowerHeal: (targetPlayerId: string) => void;
  onSelectActivePlayer?: (seatIndex: number) => void;
  onCancelPending: () => void;
}

export function TowerLane({
  towerOwner,
  activePlayer,
  isMultiTower,
  pendingAction,
  onStartSearchlights,
  onStartFlareLauncher,
  onSelectZombie,
  onSelectLaneAoe,
  onSelectTowerHeal,
  onSelectActivePlayer,
  onCancelPending,
}: TowerLaneProps) {
  const phase = useGameStore((s) => s.phase);
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const compound = useGameStore((s) => s.compound);

  const stateSnapshot = useGameStore.getState();
  const effectiveOrigin = getEffectiveTowerOwner(stateSnapshot, activePlayer);
  const howlerActive = isAdjacentTargetingBlocked(stateSnapshot);

  const { tower } = towerOwner;
  const isActivePlayersTower = towerOwner.id === activePlayer.id;
  const isOriginTower = effectiveOrigin?.id === towerOwner.id;
  const isAdjacentToOrigin =
    Boolean(effectiveOrigin) &&
    !isOriginTower &&
    areSeatsAdjacent(effectiveOrigin!, towerOwner);

  // Evacuated teammates currently hosted on this Tower
  const hostedEvacuees = players.filter(
    (p) => p.tower.fallen && p.tower.hostPlayerId === towerOwner.id,
  );
  const hostPlayer = tower.hostPlayerId
    ? players.find((p) => p.id === tower.hostPlayerId)
    : null;

  // Render Fallen / EVACUATED Tower State
  if (tower.fallen) {
    return (
      <section
        id={`tower-card-${towerOwner.id}`}
        className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
          isActivePlayersTower
            ? 'border-rose-500/50 bg-rose-950/15'
            : 'border-zinc-800 bg-zinc-900/50 opacity-85'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono-num rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
              T{towerOwner.seatIndex + 1}
            </span>
            <h2 className="text-sm font-bold text-zinc-300">
              {towerOwner.name}
            </h2>
            <span className="rounded bg-rose-500/20 border border-rose-500/45 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
              EVACUATED
            </span>
          </div>

          {onSelectActivePlayer && !isActivePlayersTower && !pendingAction && (
            <button
              type="button"
              onClick={() => onSelectActivePlayer(towerOwner.seatIndex)}
              className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
            >
              Play Hand
            </button>
          )}
        </div>

        <div className="my-2.5">
          <TowerVisual
            tower={tower}
            phase={phase}
            round={round}
            compact={isMultiTower}
            hostName={hostPlayer?.name ?? null}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Hand: {towerOwner.hand.length} cards</span>
          <span>Scrap: {towerOwner.scrap}</span>
        </div>
      </section>
    );
  }

  const hpPercent = Math.max(
    0,
    Math.min(100, Math.round((tower.hp / Math.max(1, tower.maxHp)) * 100)),
  );
  const hpBarColor =
    hpPercent > 60
      ? 'bg-emerald-500'
      : hpPercent > 30
        ? 'bg-amber-500'
        : 'bg-rose-500';

  // Determine targeting state for this specific lane/tower
  const isTargetingZombie =
    pendingAction?.type === 'TARGET_ZOMBIE' ||
    pendingAction?.type === 'SEARCHLIGHTS';

  const requiredRange =
    pendingAction?.type === 'TARGET_ZOMBIE'
      ? pendingAction.range
      : pendingAction?.type === 'SEARCHLIGHTS'
        ? 'OWN_OR_ADJACENT'
        : pendingAction?.type === 'TARGET_LANE_AOE'
          ? pendingAction.range
          : null;

  const isLockedByHowler =
    Boolean(requiredRange) &&
    requiredRange === 'OWN_OR_ADJACENT' &&
    isAdjacentToOrigin &&
    howlerActive;

  const isLaneValidForTarget =
    requiredRange === 'ANY'
      ? true
      : requiredRange === 'OWN'
        ? isOriginTower
        : requiredRange === 'OWN_OR_ADJACENT'
          ? isOriginTower || (isAdjacentToOrigin && !howlerActive)
          : false;

  const isTowerValidForHeal =
    pendingAction?.type === 'TARGET_TOWER' &&
    (isOriginTower || isAdjacentToOrigin);

  const isLaneValidForAoe =
    pendingAction?.type === 'TARGET_LANE_AOE' &&
    isLaneValidForTarget &&
    tower.lane.length > 0;

  // Individual zombie clickability (includes The Behemoth GLOBAL_TARGETABLE exception!)
  const isZombieClickable = (zombie: ZombieInstance): boolean => {
    if (!isTargetingZombie) return false;
    if (ZOMBIES[zombie.defId].keywords.includes('GLOBAL_TARGETABLE')) {
      return true;
    }
    return isLaneValidForTarget;
  };

  const hasSearchlights = tower.upgrades.includes('searchlights');
  const canUseSearchlights =
    phase === 'NIGHT' &&
    isActivePlayersTower &&
    hasSearchlights &&
    !tower.searchlightsUsedTonight &&
    players.some((p) => !p.tower.fallen && p.tower.lane.length > 0);

  const hasFlareLauncher = compound.buildings.includes('flare_launcher');
  const canUseFlareLauncher =
    !isMultiTower &&
    phase === 'NIGHT' &&
    hasFlareLauncher &&
    !compound.flareLauncherUsedTonight &&
    tower.lane.length > 0;

  return (
    <section
      id={`tower-card-${towerOwner.id}`}
      className={`flex flex-col gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${
        isTowerValidForHeal
          ? 'border-emerald-400 bg-emerald-950/20 shadow-emerald-950/30'
          : isLockedByHowler
            ? 'border-rose-500/60 bg-rose-950/15'
            : (isTargetingZombie && isLaneValidForTarget && tower.lane.length > 0) ||
                isLaneValidForAoe
              ? isAdjacentToOrigin
                ? 'border-cyan-400 bg-cyan-950/15 shadow-cyan-950/30'
                : 'border-rose-500/75 bg-rose-950/15'
              : isActivePlayersTower && isMultiTower
                ? 'border-amber-500/45 bg-zinc-900/95'
                : 'border-zinc-800 bg-zinc-900/85'
      }`}
    >
      {/* Tower Header + Status */}
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {isMultiTower && (
              <span
                className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  isActivePlayersTower
                    ? 'bg-amber-500 text-zinc-950'
                    : 'bg-zinc-800 text-slate-300'
                }`}
              >
                T{towerOwner.seatIndex + 1}
              </span>
            )}
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-100">
              {isMultiTower ? `${towerOwner.name}'s Tower` : 'Bastion Tower'}
            </h2>

            {isMultiTower && isActivePlayersTower && (
              <span className="rounded bg-amber-500/15 border border-amber-500/35 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                Active
              </span>
            )}

            {isMultiTower && isAdjacentToOrigin && !isLockedByHowler && (isTargetingZombie || isLaneValidForAoe || isTowerValidForHeal) && (
              <span className="rounded bg-cyan-500/20 border border-cyan-500/45 px-1.5 py-0.5 text-[10px] font-bold uppercase text-cyan-200">
                Adjacent In Range
              </span>
            )}

            {isLockedByHowler && (
              <span className="inline-flex items-center gap-1 rounded bg-rose-600/25 border border-rose-500/50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-200">
                <Lock className="h-3 w-3" />
                Howler Locked
              </span>
            )}

            {hostedEvacuees.map((evac) => (
              <span
                key={evac.id}
                className="inline-flex items-center gap-1 rounded bg-cyan-500/15 border border-cyan-500/40 px-2 py-0.5 text-[10px] font-bold text-cyan-200"
                title={`${evac.name} evacuated here after their Tower fell`}
              >
                <Users className="h-3 w-3 text-cyan-400" />
                Hosting: {evac.name}
              </span>
            ))}

            {towerOwner.pendingWeaponBoost > 0 && phase === 'NIGHT' && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 border border-emerald-500/35 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                <Zap className="h-3 w-3" />+{towerOwner.pendingWeaponBoost} Wpn
              </span>
            )}

            {towerOwner.nextUpgradeCostReductionToday > 0 && phase === 'DAY' && (
              <span className="inline-flex items-center gap-1 rounded bg-cyan-500/15 border border-cyan-500/35 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                <Wrench className="h-3 w-3" />-
                {towerOwner.nextUpgradeCostReductionToday} Upg
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onSelectActivePlayer &&
              isMultiTower &&
              !isActivePlayersTower &&
              !pendingAction && (
                <button
                  type="button"
                  onClick={() => onSelectActivePlayer(towerOwner.seatIndex)}
                  className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                >
                  Control
                </button>
              )}

            <div className="flex items-center gap-1 font-mono-num text-xs font-bold">
              <Heart className="h-3.5 w-3.5 text-emerald-400" />
              <span
                className={
                  hpPercent <= 30 ? 'text-rose-400' : 'text-emerald-300'
                }
              >
                {tower.hp}
              </span>
              <span className="text-zinc-500">/{tower.maxHp}</span>
            </div>
          </div>
        </div>

        {/* Dynamic Layered Fortification Visual */}
        <div className="mt-2">
          <TowerVisual
            tower={tower}
            phase={phase}
            round={round}
            compact={isMultiTower}
          />
        </div>

        {/* HP Bar */}
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-950 border border-zinc-800">
          <div
            className={`h-full transition-all duration-300 ${hpBarColor}`}
            style={{ width: `${hpPercent}%` }}
          />
        </div>

        {/* Defenses, Traps, Upgrades & Night Hardware */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                tower.barricadeHp > 0
                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                  : 'bg-zinc-950/70 border-zinc-800 text-zinc-500'
              }`}
            >
              <Shield className="h-3 w-3 text-amber-400" />
              <span className="font-mono-num">{tower.barricadeHp}</span>
            </div>

            {tower.damagePrevention > 0 && (
              <div className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                <Sparkles className="h-3 w-3 text-emerald-400" />
                <span>-{tower.damagePrevention} DMG</span>
              </div>
            )}

            {tower.permanentDefenses.map((def) => (
              <div
                key={def.instanceId}
                className="inline-flex items-center gap-1 rounded-md bg-cyan-500/15 border border-cyan-500/35 px-2 py-0.5 text-[11px] font-semibold text-cyan-200"
                title={CARDS[def.cardDefId].description}
              >
                <Crosshair className="h-3 w-3 text-cyan-400" />
                <span>{CARDS[def.cardDefId].name}</span>
              </div>
            ))}

            {tower.placedTraps.map((trap) => (
              <div
                key={trap.instanceId}
                className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold text-amber-200"
                title={CARDS[trap.cardDefId].description}
              >
                <Zap className="h-3 w-3 text-amber-400" />
                <span>
                  {CARDS[trap.cardDefId].name} ({trap.damage}&times;
                  {trap.remainingTriggers})
                </span>
              </div>
            ))}

            {tower.pendingDuskRunners > 0 && (
              <div className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 border border-rose-500/35 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                <Skull className="h-3 w-3" />+{tower.pendingDuskRunners} Runner
              </div>
            )}

            {isMultiTower && towerOwner.scavengeZone.length > 0 && (
              <div className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                <UserCheck className="h-3 w-3" />
                {towerOwner.scavengeZone.length} in Town
              </div>
            )}
          </div>

          {/* 3 Tower Upgrade Slots */}
          <div className="flex flex-wrap items-center gap-1">
            {Array.from({ length: MAX_TOWER_UPGRADES }, (_, slotIdx) => {
              const upgradeId = tower.upgrades[slotIdx];
              const upgrade = upgradeId ? TOWER_UPGRADES[upgradeId] : null;
              return (
                <span
                  key={slotIdx}
                  title={
                    upgrade
                      ? `${upgrade.name}: ${upgrade.description}`
                      : 'Empty Tower Upgrade Slot'
                  }
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                    upgrade
                      ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
                      : 'bg-zinc-950/60 border-dashed border-zinc-800 text-zinc-600'
                  }`}
                >
                  {upgrade ? upgrade.name : `Slot ${slotIdx + 1}`}
                </span>
              );
            })}
          </div>
        </div>

        {/* Tower Heal Action Banner (Cross-lane Field Medic / Emergency Medkit) */}
        {isTowerValidForHeal && pendingAction?.type === 'TARGET_TOWER' && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 py-2">
            <span className="text-xs font-semibold text-emerald-200">
              {pendingAction.cardName}: Heal {towerOwner.name}&apos;s Tower (+
              {pendingAction.healAmount} HP)
            </span>
            <button
              type="button"
              id={`heal-tower-${towerOwner.id}`}
              onClick={() => onSelectTowerHeal(towerOwner.id)}
              className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-bold text-zinc-950 hover:bg-emerald-400 cursor-pointer"
            >
              Heal Tower
            </button>
          </div>
        )}

        {/* Lane AOE Action Banner (Flare Launcher / Sniper Nest Flamethrower) */}
        {isLaneValidForAoe && pendingAction?.type === 'TARGET_LANE_AOE' && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-2">
            <span className="text-xs font-semibold text-rose-200">
              {pendingAction.cardName} ({pendingAction.damagePreview}) on{' '}
              {towerOwner.name}&apos;s lane
            </span>
            <button
              type="button"
              id={`aoe-lane-${towerOwner.id}`}
              onClick={() => onSelectLaneAoe(towerOwner.id)}
              className="rounded-md bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
            >
              Fire Here
            </button>
          </div>
        )}

        {/* Active Night Hardware Buttons (Searchlights for active owner, Flare Launcher in Solo) */}
        {phase === 'NIGHT' && (canUseSearchlights || canUseFlareLauncher) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {canUseSearchlights && (
              <button
                type="button"
                onClick={() => onStartSearchlights(towerOwner.id)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  pendingAction?.type === 'SEARCHLIGHTS'
                    ? 'bg-cyan-500 text-zinc-950 border-cyan-400'
                    : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/25'
                }`}
              >
                <Sun className="h-3 w-3" />
                Searchlights (Strip Armor/Ambush)
              </button>
            )}

            {canUseFlareLauncher && (
              <button
                type="button"
                onClick={onStartFlareLauncher}
                className="inline-flex items-center gap-1 rounded-md border border-rose-500/45 bg-rose-500/20 px-2 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
              >
                <Flame className="h-3 w-3" />
                Flare Launcher (2 DMG All)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Zombie Lane */}
      <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 p-2.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Skull
              className={`h-3.5 w-3.5 ${
                tower.lane.length > 0 ? 'text-rose-400' : 'text-zinc-600'
              }`}
            />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Lane
            </span>
            <span className="font-mono-num rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
              {tower.lane.length}
            </span>
          </div>

          {!isMultiTower && isTargetingZombie && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                <Crosshair className="h-3 w-3" />
                {pendingAction.type === 'SEARCHLIGHTS'
                  ? 'Select zombie to strip'
                  : `Target for ${pendingAction.cardName} (${pendingAction.damagePreview})`}
              </span>
              <button
                type="button"
                onClick={onCancelPending}
                className="rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {tower.lane.length === 0 ? (
          <div className="flex items-center justify-center rounded-md border border-dashed border-zinc-800/80 py-5 text-center text-xs text-zinc-500">
            {phase === 'DAY' ? 'Perimeter Clear' : 'Lane Eliminated'}
          </div>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {tower.lane.map((zombie, index) => {
              const def = ZOMBIES[zombie.defId];
              const isApex = def.tier === 'APEX';
              const clickable = isZombieClickable(zombie);
              const isBehemothGlobal =
                isTargetingZombie &&
                !isLaneValidForTarget &&
                def.keywords.includes('GLOBAL_TARGETABLE');
              const zHpPct = Math.max(
                0,
                Math.round((zombie.currentHp / Math.max(1, zombie.maxHp)) * 100),
              );
              const otherCount = tower.lane.length - 1;
              const effectiveDmg =
                zombie.damage +
                (def.damagePerOtherZombieInLane
                  ? def.damagePerOtherZombieInLane * otherCount
                  : 0);

              return (
                <button
                  key={zombie.instanceId}
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && onSelectZombie(towerOwner.id, zombie)}
                  className={`group relative flex ${
                    isMultiTower ? 'w-44' : 'w-52'
                  } shrink-0 flex-col justify-between rounded-lg border p-2.5 text-left transition-all ${
                    clickable
                      ? isBehemothGlobal
                        ? 'border-cyan-400 bg-cyan-950/30 hover:bg-cyan-950/50 cursor-pointer'
                        : 'border-rose-500/80 bg-zinc-900 hover:bg-rose-950/40 hover:-translate-y-0.5 cursor-pointer'
                      : isApex
                        ? 'border-rose-500/50 bg-zinc-900/95 cursor-default'
                        : 'border-zinc-800 bg-zinc-900/70 cursor-default'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          isApex
                            ? 'bg-rose-600/30 text-rose-200 border border-rose-500/50'
                            : def.tier === 3
                              ? 'bg-rose-500/15 text-rose-300'
                              : def.tier === 2
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-zinc-800 text-slate-300'
                        }`}
                      >
                        {isApex ? 'APEX' : `T${def.tier}`}
                      </span>
                      {index === 0 && (
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-cyan-400">
                          Lead
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1 text-xs font-bold text-zinc-100 truncate">
                      {def.name}
                    </h3>

                    <div className="mt-1.5 flex items-center gap-1.5 font-mono-num text-[11px] font-bold">
                      <span className="rounded bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 text-emerald-300">
                        HP {zombie.currentHp}/{zombie.maxHp}
                      </span>
                      <span className="rounded bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 text-rose-300">
                        DMG {effectiveDmg}
                        {def.attackCount > 1 ? `×${def.attackCount}` : ''}
                      </span>
                    </div>

                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full bg-rose-500 transition-all duration-200"
                        style={{ width: `${zHpPct}%` }}
                      />
                    </div>

                    {def.keywords.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {def.keywords.map((kw) => {
                          const isStripped =
                            (kw === 'ARMOR' && zombie.armorStripped) ||
                            (kw === 'AMBUSH' && zombie.ambushStripped);
                          const badge = getKeywordBadge(
                            kw,
                            zombie.armor,
                            isStripped,
                          );
                          return (
                            <span
                              key={kw}
                              title={badge.tooltip}
                              className={`rounded px-1 py-0.5 text-[9px] font-bold uppercase ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="mt-2 pt-1.5 border-t border-zinc-800/80">
                    {clickable ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-300">
                        {isBehemothGlobal ? (
                          <RadioTower className="h-3 w-3 text-cyan-300" />
                        ) : (
                          <Crosshair className="h-3 w-3" />
                        )}
                        {pendingAction?.type === 'SEARCHLIGHTS'
                          ? 'Strip Keywords'
                          : isBehemothGlobal
                            ? 'Global Attack'
                            : 'Attack'}
                      </span>
                    ) : (
                      <p className="text-[10px] leading-snug text-slate-400 line-clamp-2">
                        {def.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
