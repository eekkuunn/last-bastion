import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Flame,
  Heart,
  Shield,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { FLARE_SHELL_COST } from '../data/upgrades';
import { useGameStore } from '../engine/store';
import type { ZombieInstance } from '../engine/types';
import {
  getEffectiveTowerOwner,
  isAdjacentTargetingBlocked,
} from '../engine/utils';
import { BOARD_TOUR_STORAGE_KEY, BoardTour } from './BoardTour';
import { CombatLogDrawer } from './CombatLogDrawer';
import { CycleReportModal } from './CycleReportModal';
import { DawnModal } from './DawnModal';
import { DuskSurgeModal } from './DuskSurgeModal';
import { EndScreen } from './EndScreen';
import { GuidedTutorial } from './GuidedTutorial';
import { MarketDrawer } from './MarketDrawer';
import { PhaseOverlay } from './PhaseOverlay';
import { PlayerHand } from './PlayerHand';
import { RulesModal } from './RulesModal';
import { TopBar, type HudDrawerTab } from './TopBar';
import { TowerLane } from './TowerLane';
import { TownZone } from './TownZone';
import { UpgradeDrawer } from './UpgradeDrawer';
import type { PendingUiAction } from './uiTypes';

export function BoardLayout() {
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const compound = useGameStore((s) => s.compound);
  const guidedTutorialActive = useGameStore((s) => s.guidedTutorialActive);
  const setActivePlayerIndex = useGameStore((s) => s.setActivePlayerIndex);
  const playDayCard = useGameStore((s) => s.playDayCard);
  const playNightCard = useGameStore((s) => s.playNightCard);
  const useSearchlights = useGameStore((s) => s.useSearchlights);
  const useFlareLauncher = useGameStore((s) => s.useFlareLauncher);

  const [activeDrawer, setActiveDrawer] = useState<HudDrawerTab | null>(null);
  const [logOpen, setLogOpen] = useState<boolean>(false);
  const [manualOpen, setManualOpen] = useState<boolean>(false);
  const [tourOpen, setTourOpen] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<PendingUiAction>(null);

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
      // Ignore storage errors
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
      useFlareLauncher(targetPlayerId, player.id);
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
    if (player.scrap < FLARE_SHELL_COST) return;
    if (isMultiTower) {
      setPendingAction((prev) =>
        prev?.type === 'TARGET_LANE_AOE' && prev.source === 'FLARE_LAUNCHER'
          ? null
          : {
              type: 'TARGET_LANE_AOE',
              source: 'FLARE_LAUNCHER',
              cardName: `Flare Shell (-${FLARE_SHELL_COST} Scrap)`,
              damagePreview: '2 DMG All + Strip Ambush',
              range: 'ANY',
            },
      );
    } else {
      useFlareLauncher(player.id, player.id);
    }
  };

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
    <div className="tabletop-mat flex min-h-[100dvh] w-full flex-col overflow-x-clip lg:h-screen lg:w-screen lg:overflow-hidden text-[#e5dcc8]">
      {/* Responsive Tactical HUD */}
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

      {/* Interactive Play-Along Day 1 & Night 1 Guided Tutorial (Anchored Callout) */}
      <GuidedTutorial
        pendingAction={pendingAction}
        drawerOpen={activeDrawer !== null || manualOpen || logOpen}
      />

      {/* Main Playfield: Vertical Stack on Mobile, Locked Single-Viewport Grid on Desktop */}
      <main className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-2.5 px-2.5 py-2.5 lg:min-h-0 lg:gap-2 lg:px-3 lg:py-2 lg:overflow-hidden">
        {/* Active-Player Switcher Bar (Co-op 2-4P) */}
        {isMultiTower && (
          <section
            aria-label="Active Defender Switcher"
            className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-2.5 py-1.5 shadow-[3px_3px_0px_#000]"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#9c9484] pr-1">
                DEFENDER:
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
                    className={`inline-flex items-center gap-1.5 rounded-none border-2 px-2 py-0.5 text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                        : 'border-[#35312b] bg-[#12110f] text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8]'
                    }`}
                  >
                    <span className="font-mono-num text-[10px]">
                      T{idx + 1}
                    </span>
                    <span className="font-display uppercase tracking-wide">
                      {p.name}
                    </span>
                    {p.tower.fallen ? (
                      <span className="font-mono-num text-[10px] uppercase text-[#d9534f]">
                        EVAC{hostName ? `→${hostName}` : ''}
                      </span>
                    ) : (
                      <span className="font-mono-num text-[10px]">
                        {p.tower.hp}HP
                      </span>
                    )}
                    <span className="font-mono-num text-[10px]">
                      {p.scrap}S
                    </span>
                  </button>
                );
              })}
            </div>

            {canUseTeamFlare && (
              <button
                type="button"
                id="team-flare-launcher-btn"
                disabled={player.scrap < FLARE_SHELL_COST}
                title={
                  player.scrap >= FLARE_SHELL_COST
                    ? 'Spend 2 Scrap to deal 2 DMG to all zombies in 1 target lane & strip Ambush'
                    : 'Active defender needs 2 Scrap to fire a Flare Shell'
                }
                onClick={handleStartFlareLauncher}
                className={`inline-flex items-center gap-1.5 rounded-none border-2 px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  player.scrap < FLARE_SHELL_COST
                    ? 'border-[#35312b] bg-[#12110f] text-[#5c564c] cursor-not-allowed'
                    : pendingAction?.type === 'TARGET_LANE_AOE' &&
                        pendingAction.source === 'FLARE_LAUNCHER'
                      ? 'border-[#000] bg-[#9b1c1c] text-[#e5dcc8] cursor-pointer'
                      : 'border-[#c86d1f] bg-[#9b1c1c]/35 text-[#e5dcc8] hover:bg-[#9b1c1c] cursor-pointer'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>FIRE FLARE (-{FLARE_SHELL_COST} SCRAP)</span>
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
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-none border-2 border-[#9b1c1c] bg-[#1c1a17] px-3 py-1.5 shadow-[3px_3px_0px_#000]">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {howlerActive && isMultiTower && phase === 'NIGHT' && (
                <span className="inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider text-[#d9534f]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  THE HOWLER ACTIVE — ADJACENT TARGETING LOCKED
                </span>
              )}

              {pendingAction?.type === 'TARGET_ZOMBIE' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#e5dcc8]">
                  <Crosshair className="h-3.5 w-3.5 text-[#c86d1f]" />
                  {player.name}: Select zombie for{' '}
                  <strong>{pendingAction.cardName}</strong> (
                  {pendingAction.damagePreview})
                </span>
              )}

              {pendingAction?.type === 'SEARCHLIGHTS' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#e5dcc8]">
                  <Crosshair className="h-3.5 w-3.5 text-[#c86d1f]" />
                  {player.name}: Select zombie to strip Armor &amp; Ambush
                </span>
              )}

              {pendingAction?.type === 'TARGET_LANE_AOE' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#e5dcc8]">
                  <Flame className="h-3.5 w-3.5 text-[#c86d1f]" />
                  Select lane for <strong>{pendingAction.cardName}</strong> (
                  {pendingAction.damagePreview})
                </span>
              )}

              {pendingAction?.type === 'TARGET_TOWER' && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#9db384]">
                  <Heart className="h-3.5 w-3.5" />
                  {player.name}: Select Tower to heal +{pendingAction.healAmount}{' '}
                  HP ({pendingAction.cardName})
                </span>
              )}
            </div>

            {pendingAction && (
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-none border-2 border-[#35312b] bg-[#12110f] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
              >
                CANCEL
              </button>
            )}
          </div>
        ) : null}

        {/* Battlefield Grid: Stacks Cleanly on Mobile, Side-by-Side on Desktop */}
        <div className="grid grid-cols-1 gap-3 lg:flex-1 lg:min-h-0 lg:grid-cols-12 lg:overflow-hidden">
          <div
            className={`${
              isMultiTower
                ? 'lg:col-span-9 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-0.5'
                : 'lg:col-span-8 lg:h-full lg:min-h-0'
            }`}
          >
            <div
              className={`grid gap-2.5 ${
                isMultiTower
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'lg:h-full lg:min-h-0 grid-cols-1'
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
            } lg:h-full lg:min-h-0`}
          >
            <TownZone player={player} />
          </div>
        </div>
      </main>

      {/* Bottom Dock: Swipeable Hand on Mobile, Tabletop Fan + Piles on Desktop */}
      <PlayerHand
        player={player}
        pendingAction={pendingAction}
        onSetPendingAction={setPendingAction}
      />

      {/* Anchored Tactical Overlay Drawer for Market & Upgrades */}
      {activeDrawer && (
        <div
          className="fixed inset-0 z-40 bg-black/75 flex justify-center items-start p-3 sm:p-4 lg:pt-14"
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
            className="w-full max-w-[1440px] max-h-[88dvh] flex flex-col rounded-none border-2 border-[#35312b] bg-[#1c1a17] shadow-[6px_6px_0px_#000] overflow-hidden"
          >
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#35312b] bg-[#12110f] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDrawer('MARKET')}
                  className={`rounded-none border-2 px-3 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    activeDrawer === 'MARKET'
                      ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                      : 'border-[#35312b] bg-[#1c1a17] text-[#9c9484] hover:text-[#e5dcc8]'
                  }`}
                >
                  DAY MARKET
                </button>

                <button
                  type="button"
                  onClick={() => setActiveDrawer('UPGRADES')}
                  className={`rounded-none border-2 px-3 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    activeDrawer === 'UPGRADES'
                      ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                      : 'border-[#35312b] bg-[#1c1a17] text-[#9c9484] hover:text-[#e5dcc8]'
                  }`}
                >
                  TOWER UPGRADES
                </button>

                <button
                  type="button"
                  onClick={() => setActiveDrawer('COMPOUND')}
                  className={`rounded-none border-2 px-3 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    activeDrawer === 'COMPOUND'
                      ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                      : 'border-[#35312b] bg-[#1c1a17] text-[#9c9484] hover:text-[#e5dcc8]'
                  }`}
                >
                  SHARED COMPOUND
                </button>

                {phase !== 'DAY' && (
                  <span className="font-mono-num text-[10px] font-bold uppercase text-[#9c9484]">
                    [LOCKED DURING {phase}]
                  </span>
                )}
              </div>

              <button
                type="button"
                id="close-hud-drawer-btn"
                onClick={() => setActiveDrawer(null)}
                className="inline-flex items-center gap-1 rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                CLOSE
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
              {activeDrawer === 'MARKET' ? (
                <MarketDrawer player={player} />
              ) : (
                <UpgradeDrawer
                  player={player}
                  activeTab={activeDrawer === 'COMPOUND' ? 'COMPOUND' : 'TOWER'}
                  onSelectTab={(tab) =>
                    setActiveDrawer(tab === 'COMPOUND' ? 'COMPOUND' : 'UPGRADES')
                  }
                />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6"
        >
          <div className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-none border-2 border-[#c86d1f] bg-[#1c1a17] p-5 shadow-[6px_6px_0px_#000]">
            <div className="shrink-0 flex items-center justify-between border-b-2 border-[#35312b] pb-3">
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-[#c86d1f]" />
                <h3 className="font-display text-base font-bold uppercase tracking-wider text-[#e5dcc8]">
                  SALVAGE KIT (+2 SCRAP)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-none border border-[#35312b] p-1 text-[#9c9484] hover:text-[#e5dcc8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 font-typewriter text-xs text-[#9c9484]">
              Choose 1 Starter card from {player.name}&apos;s Hand or Resting pile
              to permanently remove (LOST), or skip culling for +2 Scrap only.
            </p>

            <div className="mt-3 flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
              {salvageableStarters.length === 0 ? (
                <p className="border-2 border-[#35312b] bg-[#12110f] p-4 text-center text-xs text-[#9c9484]">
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
                    className="flex w-full items-center justify-between rounded-none border-2 border-[#35312b] bg-[#12110f] px-3 py-2 text-left hover:border-[#9b1c1c] transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#e5dcc8]">
                        {CARDS[card.defId].name}
                      </span>
                      <span className="ml-2 font-mono-num text-[10px] uppercase text-[#9c9484]">
                        [{location}]
                      </span>
                    </div>
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-[#d9534f]">
                      REMOVE (LOST)
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="mt-4 shrink-0 flex justify-end gap-2 border-t-2 border-[#35312b] pt-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-none border-2 border-[#35312b] bg-[#12110f] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  playDayCard(player.id, pendingAction.cardInstanceId);
                  setPendingAction(null);
                }}
                className="rounded-none border-2 border-[#000] bg-[#c86d1f] px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#12110f] shadow-[2px_2px_0px_#000] hover:bg-[#d97b29] cursor-pointer"
              >
                +2 SCRAP (SKIP CULL)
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6"
        >
          <div className="w-full max-w-md rounded-none border-2 border-[#c86d1f] bg-[#1c1a17] p-5 shadow-[6px_6px_0px_#000]">
            <div className="flex items-center justify-between border-b-2 border-[#35312b] pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#c86d1f]" />
                <h3 className="font-display text-base font-bold uppercase tracking-wider text-[#e5dcc8]">
                  MECHANIC — NIGHT BOOST (+2)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-none border border-[#35312b] p-1 text-[#9c9484] hover:text-[#e5dcc8] cursor-pointer"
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
                className="flex w-full items-center justify-between rounded-none border-2 border-[#c86d1f] bg-[#12110f] px-3.5 py-2.5 text-xs font-bold text-[#e5dcc8] hover:bg-[#c86d1f]/20 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#c86d1f]" />
                  Reinforce {effectiveOrigin.name}&apos;s Barricade (+2 HP)
                </span>
                <span className="font-mono-num text-[#c86d1f]">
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
                  className="flex w-full items-center justify-between rounded-none border-2 border-[#35312b] bg-[#12110f] px-3.5 py-2.5 text-xs font-bold text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Zap className="h-4 w-4 text-[#c86d1f]" />
                    Boost {CARDS[trap.cardDefId].name} (+2 DMG)
                  </span>
                  <span className="font-mono-num text-[#c86d1f]">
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

      {/* Interactive Dawn Modals (Scout / Military Crate) */}
      <DawnModal />

      {/* End-of-Cycle After-Action Report & Running Campaign Totals */}
      <CycleReportModal />

      {/* Victory / Defeat End Screen */}
      <EndScreen />

      {/* On-Demand 5-Step Spotlight Board Tour (suppressed while Guided Tutorial is active) */}
      <BoardTour
        open={tourOpen && !guidedTutorialActive}
        onFinish={handleFinishTour}
      />

      {/* Always-Available Field Manual */}
      <RulesModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onReplayTour={handleOpenTour}
      />
    </div>
  );
}
