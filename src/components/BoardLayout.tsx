import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Crosshair,
  Flame,
  Heart,
  Shield,
  ShoppingBag,
  Trash2,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { useGameStore } from '../engine/store';
import type { ZombieInstance } from '../engine/types';
import {
  getEffectiveTowerOwner,
  isAdjacentTargetingBlocked,
} from '../engine/utils';
import { BOARD_TOUR_STORAGE_KEY, BoardTour } from './BoardTour';
import { CombatLogDrawer } from './CombatLogDrawer';
import { DawnModal } from './DawnModal';
import { DuskSurgeModal } from './DuskSurgeModal';
import { EndScreen } from './EndScreen';
import { MarketDrawer } from './MarketDrawer';
import { PhaseOverlay } from './PhaseOverlay';
import { PlayerHand } from './PlayerHand';
import { RulesModal } from './RulesModal';
import { TopBar, type HudDrawerTab } from './TopBar';
import { TowerLane } from './TowerLane';
import { TownZone } from './TownZone';
import { UpgradeDrawer } from './UpgradeDrawer';
import type { PendingUiAction } from './uiTypes';

function shouldAutoStartTour(): boolean {
  try {
    return window.localStorage.getItem(BOARD_TOUR_STORAGE_KEY) !== 'true';
  } catch {
    return false;
  }
}

export function BoardLayout() {
  const round = useGameStore((s) => s.round);
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const compound = useGameStore((s) => s.compound);
  const setActivePlayerIndex = useGameStore((s) => s.setActivePlayerIndex);
  const playDayCard = useGameStore((s) => s.playDayCard);
  const playNightCard = useGameStore((s) => s.playNightCard);
  const useSearchlights = useGameStore((s) => s.useSearchlights);
  const useFlareLauncher = useGameStore((s) => s.useFlareLauncher);

  const [activeDrawer, setActiveDrawer] = useState<HudDrawerTab | null>(null);
  const [logOpen, setLogOpen] = useState<boolean>(false);
  const [manualOpen, setManualOpen] = useState<boolean>(false);
  const [tourOpen, setTourOpen] = useState<boolean>(
    () => round === 1 && phase === 'DAY' && shouldAutoStartTour(),
  );
  const [pendingAction, setPendingAction] = useState<PendingUiAction>(null);

  // Close anchored HUD drawer on Escape
  useEffect(() => {
    if (!activeDrawer) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDrawer(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeDrawer]);

  const player = players[activePlayerIndex] ?? players[0];
  if (!player) return null;

  const handleFinishTour = () => {
    setTourOpen(false);
    try {
      window.localStorage.setItem(BOARD_TOUR_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  const handleOpenTour = () => {
    setActiveDrawer(null);
    setManualOpen(false);
    setPendingAction(null);
    setTourOpen(true);
  };

  const handleToggleDrawer = (tab: HudDrawerTab) => {
    setActiveDrawer((prev) => (prev === tab ? null : tab));
  };

  const isMultiTower = players.length > 1;
  const stateSnapshot = useGameStore.getState();
  const effectiveOrigin = getEffectiveTowerOwner(stateSnapshot, player);
  const howlerActive = isAdjacentTargetingBlocked(stateSnapshot);

  const hasFlareLauncher = compound.buildings.includes('flare_launcher');
  const canUseTeamFlare =
    isMultiTower &&
    phase === 'NIGHT' &&
    hasFlareLauncher &&
    !compound.flareLauncherUsedTonight &&
    players.some((p) => !p.tower.fallen && p.tower.lane.length > 0);

  const handleSwitchPlayer = (index: number) => {
    setPendingAction(null);
    setActivePlayerIndex(index);
  };

  const handleSelectZombie = (
    targetPlayerId: string,
    zombie: ZombieInstance,
  ) => {
    if (!pendingAction) return;

    if (pendingAction.type === 'SEARCHLIGHTS') {
      useSearchlights(player.id, targetPlayerId, zombie.instanceId);
      setPendingAction(null);
      return;
    }

    if (pendingAction.type === 'TARGET_ZOMBIE') {
      playNightCard(player.id, pendingAction.cardInstanceId, {
        effectIndex: pendingAction.effectIndex,
        targetPlayerId,
        targetZombieInstanceId: zombie.instanceId,
      });
      setPendingAction(null);
    }
  };

  const handleSelectLaneAoe = (targetPlayerId: string) => {
    if (pendingAction?.type !== 'TARGET_LANE_AOE') return;

    if (pendingAction.source === 'FLARE_LAUNCHER') {
      useFlareLauncher(targetPlayerId);
    } else if (pendingAction.cardInstanceId) {
      playNightCard(player.id, pendingAction.cardInstanceId, {
        effectIndex: 0,
        targetPlayerId,
      });
    }
    setPendingAction(null);
  };

  const handleSelectTowerHeal = (targetPlayerId: string) => {
    if (pendingAction?.type !== 'TARGET_TOWER') return;
    if (pendingAction.phase === 'DAY') {
      playDayCard(player.id, pendingAction.cardInstanceId, { targetPlayerId });
    } else {
      playNightCard(player.id, pendingAction.cardInstanceId, {
        effectIndex: 0,
        targetPlayerId,
      });
    }
    setPendingAction(null);
  };

  const handleStartFlareLauncher = () => {
    if (isMultiTower) {
      setPendingAction((prev) =>
        prev?.type === 'TARGET_LANE_AOE' && prev.source === 'FLARE_LAUNCHER'
          ? null
          : {
              type: 'TARGET_LANE_AOE',
              source: 'FLARE_LAUNCHER',
              cardName: 'Flare Launcher',
              damagePreview: '2 DMG to All',
              range: 'ANY',
            },
      );
    } else {
      useFlareLauncher(player.id);
    }
  };

  // Starter cards eligible for Salvage Kit culling (exclude ephemeral Duty Survivor)
  const salvageableStarters =
    pendingAction?.type === 'SALVAGE_CULL'
      ? [
          ...player.hand
            .filter(
              (c) =>
                c.instanceId !== pendingAction.cardInstanceId &&
                CARDS[c.defId].isStarter &&
                !c.isDutySurvivor,
            )
            .map((card) => ({ card, location: 'Hand' as const })),
          ...player.discard
            .filter((c) => CARDS[c.defId].isStarter && !c.isDutySurvivor)
            .map((card) => ({ card, location: 'Resting' as const })),
        ]
      : [];

  const mechanicTraps = effectiveOrigin?.tower.placedTraps ?? [];

  return (
    <div className="tabletop-mat flex h-screen w-screen flex-col overflow-hidden text-[#e6e2d8]">
      {/* Single Compact Tactical HUD Strip */}
      <TopBar
        activeDrawer={activeDrawer}
        onToggleDrawer={handleToggleDrawer}
        logOpen={logOpen}
        onToggleLog={() => setLogOpen((prev) => !prev)}
        onOpenManual={() => {
          setActiveDrawer(null);
          setManualOpen(true);
        }}
        onOpenTour={handleOpenTour}
        onClearPendingAction={() => {
          setPendingAction(null);
          setActiveDrawer(null);
        }}
      />

      {/* Main Single-Viewport Tactical Playfield */}
      <main className="mx-auto flex w-full max-w-[1680px] flex-1 min-h-0 flex-col gap-2 px-3 py-2 overflow-hidden">
        {/* Active-Player Switcher Bar (Co-op 2-4P) */}
        {isMultiTower && (
          <section
            aria-label="Active Defender Switcher"
            className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#262c36] bg-[#13161b]/95 px-2.5 py-1.5"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400 pr-1">
                <Users className="h-3.5 w-3.5 text-cyan-400" />
                Defender:
              </span>

              {players.map((p, idx) => {
                const isSelected = idx === activePlayerIndex;
                const hostName = p.tower.hostPlayerId
                  ? players.find((h) => h.id === p.tower.hostPlayerId)?.name
                  : null;
                return (
                  <button
                    key={p.id}
                    type="button"
                    id={`switch-player-${idx + 1}`}
                    onClick={() => handleSwitchPlayer(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-amber-500 bg-amber-600/20 text-amber-100'
                        : 'border-[#262c36] bg-[#0b0d10]/80 text-slate-300 hover:border-[#3c4554] hover:text-[#e6e2d8]'
                    }`}
                  >
                    <span
                      className={`font-mono-num rounded-sm px-1 py-0.5 text-[9px] font-bold ${
                        isSelected
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-[#1c2129] text-slate-400'
                      }`}
                    >
                      T{idx + 1}
                    </span>
                    <span className="font-display font-bold uppercase tracking-wide">
                      {p.name}
                    </span>
                    {p.tower.fallen ? (
                      <span className="rounded-sm bg-rose-700/25 px-1 py-0.5 text-[9px] font-bold uppercase text-rose-300">
                        EVAC{hostName ? ` → ${hostName}` : ''}
                      </span>
                    ) : (
                      <span className="font-mono-num inline-flex items-center gap-0.5 text-[10px] text-emerald-300">
                        <Heart className="h-2.5 w-2.5" />
                        {p.tower.hp}
                      </span>
                    )}
                    <span className="font-mono-num inline-flex items-center gap-0.5 text-[10px] text-amber-300">
                      <Coins className="h-2.5 w-2.5" />
                      {p.scrap}
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400">
                      ({p.hand.length})
                    </span>
                  </button>
                );
              })}
            </div>

            {canUseTeamFlare && (
              <button
                type="button"
                id="team-flare-launcher-btn"
                onClick={handleStartFlareLauncher}
                className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  pendingAction?.type === 'TARGET_LANE_AOE' &&
                  pendingAction.source === 'FLARE_LAUNCHER'
                    ? 'border-rose-400 bg-rose-700 text-white'
                    : 'border-rose-500/50 bg-rose-700/20 text-rose-200 hover:bg-rose-700/35'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Team Flare (2 DMG All in 1 Lane)</span>
              </button>
            )}
          </section>
        )}

        {/* Active Cross-Lane Targeting / Howler Jamming Status Strip */}
        {(howlerActive && isMultiTower && phase === 'NIGHT') ||
        (isMultiTower &&
          (pendingAction?.type === 'TARGET_ZOMBIE' ||
            pendingAction?.type === 'SEARCHLIGHTS' ||
            pendingAction?.type === 'TARGET_LANE_AOE' ||
            pendingAction?.type === 'TARGET_TOWER')) ? (
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#2c3340] bg-[#13161b] px-3 py-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {howlerActive && isMultiTower && phase === 'NIGHT' && (
                <span className="inline-flex items-center gap-1.5 rounded-sm bg-rose-700/25 border border-rose-500/55 px-2 py-0.5 font-bold text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  The Howler is Alive — Adjacent-lane targeting is LOCKED!
                </span>
              )}

              {pendingAction?.type === 'TARGET_ZOMBIE' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-200">
                  <Crosshair className="h-3.5 w-3.5 text-rose-400" />
                  {player.name}: Select a zombie in a highlighted lane for{' '}
                  <strong>{pendingAction.cardName}</strong> (
                  {pendingAction.damagePreview})
                </span>
              )}

              {pendingAction?.type === 'SEARCHLIGHTS' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
                  <Crosshair className="h-3.5 w-3.5 text-cyan-400" />
                  {player.name}: Select a zombie in your or an adjacent lane to
                  strip Armor &amp; Ambush
                </span>
              )}

              {pendingAction?.type === 'TARGET_LANE_AOE' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-200">
                  <Flame className="h-3.5 w-3.5 text-rose-400" />
                  Select a highlighted lane to fire{' '}
                  <strong>{pendingAction.cardName}</strong> (
                  {pendingAction.damagePreview})
                </span>
              )}

              {pendingAction?.type === 'TARGET_TOWER' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-200">
                  <Heart className="h-3.5 w-3.5 text-emerald-400" />
                  {player.name}: Select your or an adjacent Tower to heal +
                  {pendingAction.healAmount} HP with{' '}
                  <strong>{pendingAction.cardName}</strong>
                </span>
              )}
            </div>

            {pendingAction && (
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-sm border border-[#323a47] bg-[#191e26] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#e6e2d8] hover:border-amber-500/50 cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        ) : null}

        {/* Main Battlefield Grid: Left/Center Tower(s) + Right Town Scavenge Zone */}
        <div className="grid flex-1 min-h-0 grid-cols-1 gap-3 lg:grid-cols-12 overflow-hidden">
          <div
            className={`${
              isMultiTower
                ? 'lg:col-span-9 h-full min-h-0 overflow-y-auto pr-0.5'
                : 'lg:col-span-8 h-full min-h-0'
            }`}
          >
            <div
              className={`grid gap-2.5 ${
                isMultiTower
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'h-full min-h-0 grid-cols-1'
              }`}
            >
              {players.map((towerOwner) => (
                <TowerLane
                  key={towerOwner.id}
                  towerOwner={towerOwner}
                  activePlayer={player}
                  isMultiTower={isMultiTower}
                  isTourTarget={towerOwner.id === player.id}
                  pendingAction={pendingAction}
                  onStartSearchlights={() =>
                    setPendingAction((prev) =>
                      prev?.type === 'SEARCHLIGHTS'
                        ? null
                        : { type: 'SEARCHLIGHTS' },
                    )
                  }
                  onStartFlareLauncher={handleStartFlareLauncher}
                  onSelectZombie={handleSelectZombie}
                  onSelectLaneAoe={handleSelectLaneAoe}
                  onSelectTowerHeal={handleSelectTowerHeal}
                  onSelectActivePlayer={handleSwitchPlayer}
                  onCancelPending={() => setPendingAction(null)}
                />
              ))}
            </div>
          </div>

          <div
            className={`${
              isMultiTower ? 'lg:col-span-3' : 'lg:col-span-4'
            } h-full min-h-0`}
          >
            <TownZone player={player} />
          </div>
        </div>
      </main>

      {/* Bottom Dock: Active Player's Fanned Hand */}
      <PlayerHand
        player={player}
        pendingAction={pendingAction}
        onSetPendingAction={setPendingAction}
      />

      {/* Anchored Tactical Overlay Drawer for Market & Upgrades (Zero Board Scroll) */}
      {activeDrawer && (
        <div
          className="fixed inset-0 top-12 z-40 bg-black/65 backdrop-blur-[2px] flex justify-center items-start p-3"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              activeDrawer === 'MARKET'
                ? 'Day Market Trade Row'
                : 'Tower & Compound Upgrades'
            }
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1440px] max-h-[calc(100vh-72px)] flex flex-col rounded-sm border border-[#323a47] bg-[#13161b]/98 shadow-2xl tactical-corners overflow-hidden"
          >
            {/* Overlay Drawer Header */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#262c36] bg-[#0b0d10] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDrawer('MARKET')}
                  className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                    activeDrawer === 'MARKET'
                      ? 'border-amber-500 bg-amber-600/20 text-amber-200'
                      : 'border-[#262c36] bg-[#13161b] text-slate-400 hover:text-[#e6e2d8]'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
                  Day Market
                </button>

                <button
                  type="button"
                  onClick={() => setActiveDrawer('UPGRADES')}
                  className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                    activeDrawer === 'UPGRADES'
                      ? 'border-cyan-500 bg-cyan-600/20 text-cyan-200'
                      : 'border-[#262c36] bg-[#13161b] text-slate-400 hover:text-[#e6e2d8]'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5 text-cyan-400" />
                  Tower &amp; Compound Upgrades
                </button>

                {phase !== 'DAY' && (
                  <span className="ml-1 font-mono-num text-[11px] font-semibold uppercase text-slate-500">
                    [Purchasing locked during {phase}]
                  </span>
                )}
              </div>

              <button
                type="button"
                id="close-hud-drawer-btn"
                onClick={() => setActiveDrawer(null)}
                className="inline-flex items-center gap-1 rounded-sm border border-[#323a47] bg-[#191e26] px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-slate-300 hover:border-amber-500/50 hover:text-[#e6e2d8] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4">
              {activeDrawer === 'MARKET' ? (
                <MarketDrawer player={player} />
              ) : (
                <UpgradeDrawer player={player} />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Combat Log Drawer */}
      <CombatLogDrawer open={logOpen} onClose={() => setLogOpen(false)} />

      {/* Salvage Kit Culling Modal */}
      {pendingAction?.type === 'SALVAGE_CULL' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Salvage Kit — Cull Starter Card"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-sm border border-amber-500/50 bg-[#13161b] p-5 shadow-2xl tactical-corners">
            <div className="flex items-center justify-between border-b border-[#262c36] pb-3">
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-amber-400" />
                <h3 className="font-display text-base font-extrabold uppercase tracking-wider text-[#e6e2d8]">
                  Salvage Kit (+2 Scrap)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-sm p-1 text-slate-400 hover:bg-[#1e242d] hover:text-[#e6e2d8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs text-slate-300">
              Choose 1 Starter card from {player.name}&apos;s Hand or Resting pile
              to permanently remove from the game (LOST), or skip culling for +2
              Scrap only.
            </p>

            <div className="mt-3 max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {salvageableStarters.length === 0 ? (
                <p className="rounded-sm border border-[#262c36] bg-[#0b0d10]/70 p-4 text-center text-xs text-slate-500">
                  No starter cards currently in Hand or Resting pile.
                </p>
              ) : (
                salvageableStarters.map(({ card, location }) => (
                  <button
                    key={card.instanceId}
                    type="button"
                    onClick={() => {
                      playDayCard(player.id, pendingAction.cardInstanceId, {
                        cullCardInstanceId: card.instanceId,
                      });
                      setPendingAction(null);
                    }}
                    className="flex w-full items-center justify-between rounded-sm border border-[#262c36] bg-[#0b0d10]/85 px-3 py-2 text-left hover:border-rose-500/55 hover:bg-rose-950/25 transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#e6e2d8]">
                        {CARDS[card.defId].name}
                      </span>
                      <span className="ml-2 rounded-sm bg-[#1c2129] px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                        {location}
                      </span>
                    </div>
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-rose-300">
                      Remove (LOST)
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-[#262c36] pt-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-sm border border-[#323a47] bg-[#191e26] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e6e2d8] hover:border-amber-500/50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  playDayCard(player.id, pendingAction.cardInstanceId);
                  setPendingAction(null);
                }}
                className="rounded-sm bg-amber-600 px-3.5 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-amber-500 cursor-pointer"
              >
                Gain +2 Scrap (Skip Cull)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mechanic Night Boost Modal */}
      {pendingAction?.type === 'MECHANIC_NIGHT_BOOST' && effectiveOrigin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mechanic Night Boost"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-sm border border-cyan-500/50 bg-[#13161b] p-5 shadow-2xl tactical-corners">
            <div className="flex items-center justify-between border-b border-[#262c36] pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-cyan-400" />
                <h3 className="font-display text-base font-extrabold uppercase tracking-wider text-[#e6e2d8]">
                  Mechanic — Night Boost (+2)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-sm p-1 text-slate-400 hover:bg-[#1e242d] hover:text-[#e6e2d8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => {
                  playNightCard(player.id, pendingAction.cardInstanceId, {
                    mechanicBoostTarget: 'BARRICADE',
                  });
                  setPendingAction(null);
                }}
                className="flex w-full items-center justify-between rounded-sm border border-amber-500/45 bg-amber-600/15 px-3.5 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-600/25 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Reinforce {effectiveOrigin.name}&apos;s Barricade (+2 HP)
                </span>
                <span className="font-mono-num">
                  {effectiveOrigin.tower.barricadeHp} &rarr;{' '}
                  {effectiveOrigin.tower.barricadeHp + 2}
                </span>
              </button>

              {mechanicTraps.map((trap) => (
                <button
                  key={trap.instanceId}
                  type="button"
                  onClick={() => {
                    playNightCard(player.id, pendingAction.cardInstanceId, {
                      mechanicBoostTarget: 'TRAP',
                      targetTrapInstanceId: trap.instanceId,
                    });
                    setPendingAction(null);
                  }}
                  className="flex w-full items-center justify-between rounded-sm border border-cyan-500/45 bg-cyan-600/15 px-3.5 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-600/25 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    Boost {CARDS[trap.cardDefId].name} (+2 DMG)
                  </span>
                  <span className="font-mono-num">
                    {trap.damage} &rarr; {trap.damage + 2} DMG
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking Dusk / Dawn Cinematic Phase Banner */}
      <PhaseOverlay />

      {/* Dusk Surge & Night 10 Apex Assignment Modal (Co-op) */}
      <DuskSurgeModal />

      {/* Dawn Modal */}
      <DawnModal />

      {/* Victory / Defeat End Screen */}
      <EndScreen />

      {/* Interactive 5-Step Spotlight On-Board Tutorial */}
      <BoardTour open={tourOpen} onFinish={handleFinishTour} />

      {/* Always-Available Field Manual */}
      <RulesModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onReplayTour={handleOpenTour}
      />
    </div>
  );
}
