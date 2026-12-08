import { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  Heart,
  Lock,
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
import {
  FLARE_SHELL_COST,
  MAX_TOWER_UPGRADES,
  TOWER_UPGRADES,
} from '../data/upgrades';
import { ZOMBIES, getWaveForNight } from '../data/zombies';
import { useGameStore } from '../engine/store';
import type { PlayerState, ZombieInstance } from '../engine/types';
import {
  areSeatsAdjacent,
  getEffectiveTowerOwner,
  isAdjacentTargetingBlocked,
} from '../engine/utils';
import {
  subscribePhaseTransition,
  subscribeZombieHit,
  type ZombieHitVfx,
} from '../engine/vfx';
import { TowerVisual } from './TowerVisual';
import { ZombieCard } from './ZombieCard';
import type { PendingUiAction } from './uiTypes';

interface TowerLaneProps {
  towerOwner: PlayerState;
  activePlayer: PlayerState;
  isMultiTower: boolean;
  isTourTarget?: boolean;
  pendingAction: PendingUiAction;
  onStartSearchlights: (playerId: string) => void;
  onStartFlareLauncher: () => void;
  onSelectZombie: (targetPlayerId: string, zombie: ZombieInstance) => void;
  onSelectLaneAoe: (targetPlayerId: string) => void;
  onSelectTowerHeal: (targetPlayerId: string) => void;
  onSelectActivePlayer?: (seatIndex: number) => void;
  onCancelPending: () => void;
}

interface DyingZombieEntry {
  zombie: ZombieInstance;
  vfx: ZombieHitVfx | null;
}

export function TowerLane({
  towerOwner,
  activePlayer,
  isMultiTower,
  isTourTarget = false,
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

  const [dealOrderMap, setDealOrderMap] = useState<Record<string, number>>({});
  const [hitVfxMap, setHitVfxMap] = useState<Record<string, ZombieHitVfx>>({});
  const [dyingZombies, setDyingZombies] = useState<DyingZombieEntry[]>([]);

  const prevLaneRef = useRef<ZombieInstance[]>(towerOwner.tower.lane);
  const latestHitRef = useRef<Record<string, ZombieHitVfx>>({});

  useEffect(() => {
    const timers: number[] = [];
    const unsub = subscribePhaseTransition((evt) => {
      if (evt.kind !== 'DUSK' || evt.spawnedZombieIds.length === 0) return;
      const map: Record<string, number> = {};
      evt.spawnedZombieIds.forEach((id, idx) => {
        map[id] = idx;
      });
      setDealOrderMap(map);
      const t = window.setTimeout(() => setDealOrderMap({}), 1400);
      timers.push(t);
    });
    return () => {
      unsub();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    const timers: number[] = [];
    const unsub = subscribeZombieHit((evt) => {
      if (evt.laneOwnerId !== towerOwner.id) return;
      latestHitRef.current[evt.zombieInstanceId] = evt;

      const trigger = () => {
        setHitVfxMap((prev) => ({ ...prev, [evt.zombieInstanceId]: evt }));
        const clearTimer = window.setTimeout(() => {
          setHitVfxMap((prev) => {
            if (prev[evt.zombieInstanceId]?.id !== evt.id) return prev;
            const copy = { ...prev };
            delete copy[evt.zombieInstanceId];
            return copy;
          });
        }, 620);
        timers.push(clearTimer);
      };

      if (evt.delayMs > 0) {
        timers.push(window.setTimeout(trigger, evt.delayMs));
      } else {
        trigger();
      }
    });
    return () => {
      unsub();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [towerOwner.id]);

  useEffect(() => {
    const prevLane = prevLaneRef.current;
    const currLane = towerOwner.tower.lane;
    prevLaneRef.current = currLane;

    if (towerOwner.tower.fallen) {
      setDyingZombies([]);
      return;
    }

    const currIds = new Set(currLane.map((z) => z.instanceId));
    const removed = prevLane.filter((z) => !currIds.has(z.instanceId));
    if (removed.length === 0) return;

    const newDying: DyingZombieEntry[] = removed.map((z) => ({
      zombie: z,
      vfx: latestHitRef.current[z.instanceId] ?? null,
    }));

    setDyingZombies((prev) => [...prev, ...newDying]);

    const removedIds = new Set(removed.map((z) => z.instanceId));
    const timer = window.setTimeout(() => {
      setDyingZombies((prev) =>
        prev.filter((entry) => !removedIds.has(entry.zombie.instanceId)),
      );
    }, 380);

    return () => window.clearTimeout(timer);
  }, [towerOwner.tower.lane, towerOwner.tower.fallen]);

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

  const hostedEvacuees = players.filter(
    (p) => p.tower.fallen && p.tower.hostPlayerId === towerOwner.id,
  );
  const hostPlayer = tower.hostPlayerId
    ? players.find((p) => p.id === tower.hostPlayerId)
    : null;

  if (tower.fallen) {
    return (
      <section
        id={`tower-card-${towerOwner.id}`}
        className={`flex flex-col justify-between rounded-none border-2 p-3 shadow-[4px_4px_0px_#000] ${
          isActivePlayersTower
            ? 'border-[#9b1c1c] bg-[#211514]'
            : 'border-[#35312b] bg-[#1c1a17]/80 opacity-85'
        }`}
      >
        <div
          data-tour={isTourTarget ? 'tower' : undefined}
          className="space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono-num bg-[#12110f] border border-[#35312b] px-1.5 py-0.5 text-[10px] font-bold text-[#9c9484]">
                T{towerOwner.seatIndex + 1}
              </span>
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#e5dcc8]">
                {towerOwner.name}
              </h2>
              <span className="bg-[#9b1c1c] px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#e5dcc8]">
                EVACUATED
              </span>
            </div>

            {onSelectActivePlayer && !isActivePlayersTower && !pendingAction && (
              <button
                type="button"
                onClick={() => onSelectActivePlayer(towerOwner.seatIndex)}
                className="border-2 border-[#35312b] bg-[#12110f] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
              >
                PLAY HAND
              </button>
            )}
          </div>

          <TowerVisual
            tower={tower}
            phase={phase}
            round={round}
            compact={isMultiTower}
            hostName={hostPlayer?.name ?? null}
          />
        </div>

        <div
          data-tour={isTourTarget ? 'lane' : undefined}
          className="mt-2 flex items-center justify-between border-t-2 border-[#35312b] pt-2 font-mono-num text-[11px] text-[#9c9484]"
        >
          <span>Hand: {towerOwner.hand.length}</span>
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
      ? 'bg-[#4d5d42]'
      : hpPercent > 30
        ? 'bg-[#c86d1f]'
        : 'bg-[#9b1c1c]';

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
  const showSoloFlareBtn =
    !isMultiTower &&
    phase === 'NIGHT' &&
    hasFlareLauncher &&
    !compound.flareLauncherUsedTonight &&
    tower.lane.length > 0;
  const canAffordFlare = activePlayer.scrap >= FLARE_SHELL_COST;

  const tonightWave = getWaveForNight(round);
  const isHighThreatWave = round === 4 || round >= 9;

  const hasVisibleLaneCards = tower.lane.length > 0 || dyingZombies.length > 0;

  return (
    <section
      id={`tower-card-${towerOwner.id}`}
      className={`flex flex-col gap-2 rounded-none border-2 p-2.5 shadow-[4px_4px_0px_#000] transition-colors ${
        !isMultiTower ? 'lg:h-full lg:min-h-0' : ''
      } ${
        isTowerValidForHeal
          ? 'border-[#4d5d42] bg-[#1c2119]'
          : isLockedByHowler
            ? 'border-[#9b1c1c] bg-[#211514]'
            : (isTargetingZombie && isLaneValidForTarget && tower.lane.length > 0) ||
                isLaneValidForAoe
              ? 'border-[#c86d1f] bg-[#221a14]'
              : isActivePlayersTower && isMultiTower
                ? 'border-[#c86d1f] bg-[#1c1a17]'
                : 'border-[#35312b] bg-[#1c1a17]'
      }`}
    >
      {/* Top Fortification Block — Spotlight Target: "tower" */}
      <div
        data-tour={isTourTarget ? 'tower' : undefined}
        className="shrink-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {isMultiTower && (
              <span
                className={`font-mono-num px-1.5 py-0.5 text-[10px] font-bold ${
                  isActivePlayersTower
                    ? 'bg-[#c86d1f] text-[#12110f]'
                    : 'bg-[#12110f] text-[#9c9484] border border-[#35312b]'
                }`}
              >
                T{towerOwner.seatIndex + 1}
              </span>
            )}
            <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#e5dcc8]">
              {isMultiTower ? `${towerOwner.name}'S TOWER` : 'BASTION TOWER'}
            </h2>

            {isMultiTower && isActivePlayersTower && (
              <span className="bg-[#c86d1f] px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#12110f]">
                ACTIVE
              </span>
            )}

            {isMultiTower &&
              isAdjacentToOrigin &&
              !isLockedByHowler &&
              (isTargetingZombie || isLaneValidForAoe || isTowerValidForHeal) && (
                <span className="bg-[#4d5d42] px-1.5 py-0.5 font-display text-[10px] font-bold uppercase text-[#e5dcc8]">
                  ADJACENT IN RANGE
                </span>
              )}

            {isLockedByHowler && (
              <span className="inline-flex items-center gap-1 bg-[#9b1c1c] px-1.5 py-0.5 font-display text-[10px] font-bold uppercase text-[#e5dcc8]">
                <Lock className="h-3 w-3" />
                HOWLER LOCKED
              </span>
            )}

            {hostedEvacuees.map((evac) => (
              <span
                key={evac.id}
                className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#12110f] px-1.5 py-0.5 text-[10px] font-bold text-[#9db384]"
              >
                <Users className="h-3 w-3" />
                HOSTING: {evac.name}
              </span>
            ))}

            {towerOwner.pendingWeaponBoost > 0 && phase === 'NIGHT' && (
              <span className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#4d5d42]/30 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#e5dcc8]">
                <Zap className="h-3 w-3 text-[#c86d1f]" />+
                {towerOwner.pendingWeaponBoost} WPN
              </span>
            )}

            {towerOwner.nextUpgradeCostReductionToday > 0 && phase === 'DAY' && (
              <span className="inline-flex items-center gap-1 border border-[#c86d1f] bg-[#12110f] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#c86d1f]">
                <Wrench className="h-3 w-3" />-
                {towerOwner.nextUpgradeCostReductionToday} UPG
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
                  className="border-2 border-[#35312b] bg-[#12110f] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
                >
                  CONTROL
                </button>
              )}

            <div className="flex items-center gap-1 font-mono-num text-xs font-bold">
              <Heart
                className={`h-3.5 w-3.5 ${
                  hpPercent <= 30 ? 'text-[#d9534f]' : 'text-[#9db384]'
                }`}
              />
              <span
                className={
                  hpPercent <= 30 ? 'text-[#d9534f]' : 'text-[#e5dcc8]'
                }
              >
                {tower.hp}
              </span>
              <span className="text-[#9c9484]">/{tower.maxHp}</span>
            </div>
          </div>
        </div>

        {/* Dynamic Layered Fortification Visual */}
        <div className="mt-1.5">
          <TowerVisual
            tower={tower}
            phase={phase}
            round={round}
            compact={isMultiTower}
          />
        </div>

        {/* Sharp Concrete HP Bar */}
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-none bg-[#12110f] border-2 border-[#35312b]">
          <div
            className={`h-full transition-all duration-300 ${hpBarColor}`}
            style={{ width: `${hpPercent}%` }}
          />
        </div>

        {/* Defenses, Traps, & 3 Tower Upgrade Slots */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <div
              className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-bold ${
                tower.barricadeHp > 0
                  ? 'border-[#c86d1f] bg-[#c86d1f]/20 text-[#e5dcc8]'
                  : 'border-[#35312b] bg-[#12110f] text-[#9c9484]'
              }`}
              title="Active Barricade Shield"
            >
              <Shield className="h-3 w-3 text-[#c86d1f]" />
              <span className="font-mono-num">{tower.barricadeHp}</span>
            </div>

            {tower.damagePrevention > 0 && (
              <div className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#4d5d42]/25 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#e5dcc8]">
                <Sparkles className="h-3 w-3 text-[#9db384]" />
                <span>-{tower.damagePrevention} DMG</span>
              </div>
            )}

            {tower.permanentDefenses.map((def) => (
              <div
                key={def.instanceId}
                className="inline-flex items-center gap-1 border border-[#c86d1f] bg-[#12110f] px-1.5 py-0.5 text-[10px] font-bold text-[#e5dcc8]"
                title={CARDS[def.cardDefId].description}
              >
                <Crosshair className="h-3 w-3 text-[#c86d1f]" />
                <span>{CARDS[def.cardDefId].name}</span>
              </div>
            ))}

            {tower.placedTraps.map((trap) => (
              <div
                key={trap.instanceId}
                className="inline-flex items-center gap-1 border border-[#c86d1f] bg-[#12110f] px-1.5 py-0.5 text-[10px] font-bold text-[#e5dcc8]"
                title={CARDS[trap.cardDefId].description}
              >
                <Zap className="h-3 w-3 text-[#c86d1f]" />
                <span>
                  {CARDS[trap.cardDefId].name} ({trap.damage}&times;
                  {trap.remainingTriggers})
                </span>
              </div>
            ))}

            {tower.pendingDuskRunners > 0 && (
              <div className="inline-flex items-center gap-1 border border-[#9b1c1c] bg-[#9b1c1c]/30 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#e5dcc8]">
                <Skull className="h-3 w-3 text-[#d9534f]" />+
                {tower.pendingDuskRunners} RUNNER
              </div>
            )}

            {isMultiTower && towerOwner.scavengeZone.length > 0 && (
              <div className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#12110f] px-1.5 py-0.5 text-[10px] font-bold text-[#9db384]">
                <UserCheck className="h-3 w-3" />
                {towerOwner.scavengeZone.length} IN TOWN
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
                  className={`border px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wider ${
                    upgrade
                      ? 'border-[#c86d1f] bg-[#12110f] text-[#e5dcc8]'
                      : 'border-dashed border-[#35312b] bg-[#12110f]/60 text-[#6e685d]'
                  }`}
                >
                  {upgrade ? upgrade.name : `SLOT ${slotIdx + 1}`}
                </span>
              );
            })}
          </div>
        </div>

        {/* Tower Heal Action Banner */}
        {isTowerValidForHeal && pendingAction?.type === 'TARGET_TOWER' && (
          <div className="mt-1.5 flex items-center justify-between gap-2 border-2 border-[#4d5d42] bg-[#12110f] px-2.5 py-1.5">
            <span className="text-[11px] font-bold text-[#e5dcc8]">
              {pendingAction.cardName}: Heal {towerOwner.name}&apos;s Tower (+
              {pendingAction.healAmount} HP)
            </span>
            <button
              type="button"
              id={`heal-tower-${towerOwner.id}`}
              onClick={() => onSelectTowerHeal(towerOwner.id)}
              className="border-2 border-[#000] bg-[#4d5d42] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#e5dcc8] cursor-pointer"
            >
              HEAL TOWER
            </button>
          </div>
        )}

        {/* Lane AOE Action Banner */}
        {isLaneValidForAoe && pendingAction?.type === 'TARGET_LANE_AOE' && (
          <div className="mt-1.5 flex items-center justify-between gap-2 border-2 border-[#9b1c1c] bg-[#12110f] px-2.5 py-1.5">
            <span className="text-[11px] font-bold text-[#e5dcc8]">
              {pendingAction.cardName} ({pendingAction.damagePreview}) on{' '}
              {towerOwner.name}&apos;s lane
            </span>
            <button
              type="button"
              id={`aoe-lane-${towerOwner.id}`}
              onClick={() => onSelectLaneAoe(towerOwner.id)}
              className="border-2 border-[#000] bg-[#9b1c1c] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#e5dcc8] cursor-pointer"
            >
              FIRE HERE
            </button>
          </div>
        )}

        {/* Active Night Hardware Buttons */}
        {phase === 'NIGHT' && (canUseSearchlights || showSoloFlareBtn) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {canUseSearchlights && (
              <button
                type="button"
                onClick={() => onStartSearchlights(towerOwner.id)}
                className={`inline-flex items-center gap-1 border-2 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  pendingAction?.type === 'SEARCHLIGHTS'
                    ? 'bg-[#c86d1f] text-[#12110f] border-[#000]'
                    : 'bg-[#12110f] border-[#c86d1f] text-[#e5dcc8] hover:bg-[#c86d1f] hover:text-[#12110f]'
                }`}
              >
                <Sun className="h-3 w-3" />
                SEARCHLIGHTS (STRIP ARMOR/AMBUSH)
              </button>
            )}

            {showSoloFlareBtn && (
              <button
                type="button"
                id="fire-flare-btn"
                disabled={!canAffordFlare}
                title={
                  canAffordFlare
                    ? 'Spend 2 Scrap to deal 2 DMG to all zombies in this lane & strip Ambush'
                    : 'Need 2 Scrap to load a Flare Shell'
                }
                onClick={onStartFlareLauncher}
                className={`inline-flex items-center gap-1 border-2 px-2.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  canAffordFlare
                    ? 'border-[#000] bg-[#9b1c1c] text-[#e5dcc8] hover:bg-[#b52222] shadow-[2px_2px_0px_#000] cursor-pointer'
                    : 'border-[#35312b] bg-[#12110f] text-[#5c564c] cursor-not-allowed'
                }`}
              >
                <Flame className="h-3 w-3 text-[#c86d1f]" />
                FIRE FLARE (-{FLARE_SHELL_COST} SCRAP)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Zombie Lane — Spotlight Target: "lane" */}
      <div
        data-tour={isTourTarget ? 'lane' : undefined}
        className="flex flex-1 min-h-0 flex-col rounded-none border-2 border-dashed border-[#35312b] bg-[#12110f] p-2"
      >
        <div className="mb-1.5 shrink-0 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <Skull
              className={`h-3.5 w-3.5 ${
                tower.lane.length > 0 ? 'text-[#d9534f]' : 'text-[#6e685d]'
              }`}
            />
            <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#e5dcc8]">
              ZOMBIE LANE
            </span>
            <span className="font-mono-num bg-[#1c1a17] border border-[#35312b] px-1.5 py-0.5 text-[10px] font-bold text-[#e5dcc8]">
              {tower.lane.length}
            </span>
          </div>

          {/* Dusk Threat Forecast (Day Phase Intel) */}
          {phase === 'DAY' && (
            <div
              id={isTourTarget ? 'dusk-threat-forecast' : undefined}
              title={tonightWave.description}
              className={`inline-flex flex-wrap items-center gap-1 border-l-4 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wider bg-[#1c1a17] ${
                isHighThreatWave
                  ? 'border-[#9b1c1c] text-[#e5dcc8]'
                  : 'border-[#c86d1f] text-[#e5dcc8]'
              }`}
            >
              <span
                className={
                  isHighThreatWave ? 'text-[#d9534f]' : 'text-[#c86d1f]'
                }
              >
                TONIGHT&apos;S INTEL:
              </span>
              <span>{tonightWave.threatTag}</span>
              {tower.pendingDuskRunners > 0 && (
                <span className="text-[#d9534f]">
                  +{tower.pendingDuskRunners} RUNNER
                </span>
              )}
            </div>
          )}

          {!isMultiTower && isTargetingZombie && (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 border border-[#9b1c1c] bg-[#9b1c1c]/25 px-2 py-0.5 text-[10px] font-bold text-[#e5dcc8]">
                <Crosshair className="h-3 w-3 text-[#c86d1f]" />
                {pendingAction.type === 'SEARCHLIGHTS'
                  ? 'Select zombie to strip'
                  : `Target for ${pendingAction.cardName} (${pendingAction.damagePreview})`}
              </span>
              <button
                type="button"
                onClick={onCancelPending}
                className="border border-[#35312b] bg-[#1c1a17] px-2 py-0.5 font-display text-[10px] font-bold uppercase text-[#e5dcc8] cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          )}
        </div>

        {!hasVisibleLaneCards ? (
          <div className="flex flex-1 min-h-[76px] items-center justify-center border border-dashed border-[#35312b] bg-[#161411] text-center font-typewriter text-xs text-[#9c9484] px-3">
            {phase === 'DAY'
              ? 'Perimeter clear — horde approaches at Dusk.'
              : 'Lane cleared.'}
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 items-stretch gap-2 overflow-x-auto overflow-y-visible pb-1 pt-1">
            {tower.lane.map((zombie, index) => {
              const def = ZOMBIES[zombie.defId];
              const clickable = isZombieClickable(zombie);
              const isBehemothGlobal =
                isTargetingZombie &&
                !isLaneValidForTarget &&
                def.keywords.includes('GLOBAL_TARGETABLE');
              return (
                <ZombieCard
                  key={zombie.instanceId}
                  zombie={zombie}
                  index={index}
                  otherCount={tower.lane.length - 1}
                  isMultiTower={isMultiTower}
                  clickable={clickable}
                  isBehemothGlobal={isBehemothGlobal}
                  pendingAction={pendingAction}
                  dealOrder={dealOrderMap[zombie.instanceId] ?? null}
                  hitVfx={hitVfxMap[zombie.instanceId] ?? null}
                  isDying={false}
                  onClick={() => onSelectZombie(towerOwner.id, zombie)}
                />
              );
            })}

            {dyingZombies.map((entry) => (
              <ZombieCard
                key={`dying-${entry.zombie.instanceId}`}
                zombie={entry.zombie}
                index={-1}
                otherCount={tower.lane.length}
                isMultiTower={isMultiTower}
                clickable={false}
                isBehemothGlobal={false}
                pendingAction={pendingAction}
                hitVfx={
                  hitVfxMap[entry.zombie.instanceId] ?? entry.vfx ?? null
                }
                isDying={true}
                onClick={() => {}}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
