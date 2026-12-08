import { useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Crosshair,
  Flame,
  Heart,
  Lightbulb,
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
import { CombatLogDrawer } from './CombatLogDrawer';
import { CompoundVisual } from './CompoundVisual';
import { DawnModal } from './DawnModal';
import { DuskSurgeModal } from './DuskSurgeModal';
import { EndScreen } from './EndScreen';
import { MarketDrawer } from './MarketDrawer';
import {
  ONBOARDING_STORAGE_KEY,
  OnboardingModal,
} from './OnboardingModal';
import { PlayerHand } from './PlayerHand';
import { RulesModal } from './RulesModal';
import { TopBar } from './TopBar';
import { TowerLane } from './TowerLane';
import { TownZone } from './TownZone';
import { UpgradeDrawer } from './UpgradeDrawer';
import type { PendingUiAction } from './uiTypes';

type DrawerTab = 'MARKET' | 'UPGRADES';

function shouldShowOnboardingOnMount(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'true';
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

  const [drawerTab, setDrawerTab] = useState<DrawerTab>('MARKET');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [logOpen, setLogOpen] = useState<boolean>(false);
  const [manualOpen, setManualOpen] = useState<boolean>(false);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() =>
    shouldShowOnboardingOnMount(),
  );
  const [day1TipDismissed, setDay1TipDismissed] = useState<boolean>(false);
  const [night1TipDismissed, setNight1TipDismissed] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<PendingUiAction>(null);

  const player = players[activePlayerIndex] ?? players[0];
  if (!player) return null;

  const handleCloseOnboarding = (dontShowAgain: boolean) => {
    setOnboardingOpen(false);
    try {
      if (dontShowAgain) {
        window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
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

  // Starter cards eligible for Salvage Kit culling
  const salvageableStarters =
    pendingAction?.type === 'SALVAGE_CULL'
      ? [
          ...player.hand
            .filter(
              (c) =>
                c.instanceId !== pendingAction.cardInstanceId &&
                CARDS[c.defId].isStarter,
            )
            .map((card) => ({ card, location: 'Hand' as const })),
          ...player.discard
            .filter((c) => CARDS[c.defId].isStarter)
            .map((card) => ({ card, location: 'Resting' as const })),
        ]
      : [];

  const mechanicTraps = effectiveOrigin?.tower.placedTraps ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <TopBar
        logOpen={logOpen}
        onToggleLog={() => setLogOpen((prev) => !prev)}
        onOpenManual={() => setManualOpen(true)}
        onClearPendingAction={() => setPendingAction(null)}
      />

      {/* Main Tactical Playfield */}
      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-3 px-4 py-3">
        {/* Contextual Day 1 & Night 1 Helper Banners (Dismissible) */}
        {!onboardingOpen &&
          round === 1 &&
          phase === 'DAY' &&
          !day1TipDismissed && (
            <div
              id="day1-helper-banner"
              className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-950/20 px-3.5 py-2 text-xs text-amber-100"
            >
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  <strong className="text-amber-300">Day 1 Tip:</strong>{' '}
                  {player.scavengeZone.length === 0
                    ? 'Click a Survivor in your hand to send them scavenging (or arm them with a Weapon), then click End Day → Face Dusk.'
                    : 'Scavenger deployed! Send a second Survivor for a Paired Check, place any Day defenses, or click End Day → Face Dusk.'}
                </span>
              </div>
              <button
                type="button"
                aria-label="Dismiss Day 1 tip"
                onClick={() => setDay1TipDismissed(true)}
                className="rounded p-1 text-amber-300/70 hover:bg-amber-500/20 hover:text-amber-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

        {!onboardingOpen &&
          round === 1 &&
          phase === 'NIGHT' &&
          !night1TipDismissed && (
            <div
              id="night1-helper-banner"
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-950/20 px-3.5 py-2 text-xs text-rose-100"
            >
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 shrink-0 text-rose-400" />
                <span>
                  <strong className="text-rose-300">Night 1 Tip:</strong> Click
                  a highlighted Weapon in your hand, then click a zombie in your
                  lane to strike. When done, click{' '}
                  <strong className="text-zinc-100">Resolve Horde Strike</strong>.
                </span>
              </div>
              <button
                type="button"
                aria-label="Dismiss Night 1 tip"
                onClick={() => setNight1TipDismissed(true)}
                className="rounded p-1 text-rose-300/70 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        {/* Active-Player Switcher Bar (Co-op 2-4P) */}
        {isMultiTower && (
          <section
            aria-label="Active Defender Switcher"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 pr-1">
                <Users className="h-3.5 w-3.5 text-cyan-400" />
                Active Defender:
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
                    className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/15 text-amber-100 shadow-sm'
                        : 'border-zinc-800 bg-zinc-950/75 text-slate-300 hover:border-zinc-700 hover:text-zinc-100'
                    }`}
                  >
                    <span
                      className={`font-mono-num rounded px-1 py-0.5 text-[10px] font-bold ${
                        isSelected
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-zinc-800 text-slate-400'
                      }`}
                    >
                      T{idx + 1}
                    </span>
                    <span>{p.name}</span>
                    {p.tower.fallen ? (
                      <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                        EVAC{hostName ? ` → ${hostName}` : ''}
                      </span>
                    ) : (
                      <span className="font-mono-num inline-flex items-center gap-0.5 text-[11px] text-emerald-300">
                        <Heart className="h-3 w-3" />
                        {p.tower.hp}
                      </span>
                    )}
                    <span className="font-mono-num inline-flex items-center gap-0.5 text-[11px] text-amber-300">
                      <Coins className="h-3 w-3" />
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
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  pendingAction?.type === 'TARGET_LANE_AOE' &&
                  pendingAction.source === 'FLARE_LAUNCHER'
                    ? 'border-rose-400 bg-rose-600 text-white'
                    : 'border-rose-500/45 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Team Flare Launcher (2 DMG All in 1 Lane)</span>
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {howlerActive && isMultiTower && phase === 'NIGHT' && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-600/25 border border-rose-500/50 px-2.5 py-1 font-bold text-rose-200">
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
                className="rounded-md border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        ) : null}

        {/* Market & Upgrades Tabbed Drawer (Always accessible right below TopBar/Switcher) */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/85 shadow-lg overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950/60 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="tab-market-btn"
                onClick={() => {
                  if (drawerOpen && drawerTab === 'MARKET') {
                    setDrawerOpen(false);
                  } else {
                    setDrawerTab('MARKET');
                    setDrawerOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  drawerOpen && drawerTab === 'MARKET'
                    ? 'bg-amber-500/20 border border-amber-500/45 text-amber-200'
                    : 'bg-zinc-900 border border-zinc-800 text-slate-300 hover:border-amber-500/35 hover:text-amber-200'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
                <span>Day Market</span>
              </button>

              <button
                type="button"
                id="tab-upgrades-btn"
                onClick={() => {
                  if (drawerOpen && drawerTab === 'UPGRADES') {
                    setDrawerOpen(false);
                  } else {
                    setDrawerTab('UPGRADES');
                    setDrawerOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  drawerOpen && drawerTab === 'UPGRADES'
                    ? 'bg-cyan-500/20 border border-cyan-500/45 text-cyan-200'
                    : 'bg-zinc-900 border border-zinc-800 text-slate-300 hover:border-cyan-500/35 hover:text-cyan-200'
                }`}
              >
                <Wrench className="h-3.5 w-3.5 text-cyan-400" />
                <span>
                  Tower &amp; Compound Upgrades
                  {isMultiTower && compound.sharedScrapPool > 0
                    ? ` (Pool: ${compound.sharedScrapPool})`
                    : ''}
                </span>
              </button>

              {phase !== 'DAY' ? (
                <span className="text-[11px] font-medium text-slate-500 ml-1">
                  (Purchasing locked during {phase})
                </span>
              ) : (
                !drawerOpen && (
                  <span className="text-[11px] text-slate-400 ml-1">
                    Open Day Market or Upgrades to spend Scrap
                    {isMultiTower ? ' & contribute to Compound Pool' : ''}
                  </span>
                )
              )}
            </div>

            {drawerOpen && (
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-3 w-3" />
                Close
              </button>
            )}
          </div>

          {drawerOpen && (
            <div className="border-t border-zinc-800 p-4">
              {drawerTab === 'MARKET' ? (
                <MarketDrawer player={player} />
              ) : (
                <UpgradeDrawer player={player} />
              )}
            </div>
          )}
        </section>

        {/* Shared Compound Skyline Strip */}
        <CompoundVisual />

        {/* Main Play Row: Left/Center Multi-Tower Grid + Right Active Player's Town Scavenge Zone */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className={isMultiTower ? 'xl:col-span-9' : 'xl:col-span-8'}>
            <div
              className={`grid gap-3 ${
                isMultiTower ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {players.map((towerOwner) => (
                <TowerLane
                  key={towerOwner.id}
                  towerOwner={towerOwner}
                  activePlayer={player}
                  isMultiTower={isMultiTower}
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

          <div className={isMultiTower ? 'xl:col-span-3' : 'xl:col-span-4'}>
            <TownZone player={player} />
          </div>
        </div>
      </main>

      {/* Bottom Dock: Active Player's Hand */}
      <PlayerHand
        player={player}
        pendingAction={pendingAction}
        onSetPendingAction={setPendingAction}
      />

      {/* Slide-Over Combat Log Drawer */}
      <CombatLogDrawer open={logOpen} onClose={() => setLogOpen(false)} />

      {/* Salvage Kit Culling Modal */}
      {pendingAction?.type === 'SALVAGE_CULL' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Salvage Kit — Cull Starter Card"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-amber-500/40 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-100">
                  Salvage Kit (+2 Scrap)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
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
                <p className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 text-center text-xs text-zinc-500">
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
                    className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-left hover:border-rose-500/50 hover:bg-rose-950/20 transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-zinc-100">
                        {CARDS[card.defId].name}
                      </span>
                      <span className="ml-2 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                        {location}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-rose-300">
                      Remove (LOST)
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-zinc-800 pt-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  playDayCard(player.id, pendingAction.cardInstanceId);
                  setPendingAction(null);
                }}
                className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 cursor-pointer"
              >
                Gain +2 Scrap (Skip Cull)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mechanic Night Boost Modal (Barricade +2 vs Trap +2) */}
      {pendingAction?.type === 'MECHANIC_NIGHT_BOOST' && effectiveOrigin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mechanic Night Boost"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-cyan-500/40 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-100">
                  Mechanic — Night Boost (+2)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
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
                className="flex w-full items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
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
                  className="flex w-full items-center justify-between rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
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

      {/* Dusk Surge & Night 10 Apex Assignment Modal (Co-op) */}
      <DuskSurgeModal />

      {/* Dawn Modal (Scout 2-Card Choice, Military Crate, Dawn Report) */}
      <DawnModal />

      {/* Victory / Defeat End Screen */}
      <EndScreen />

      {/* First-Run Onboarding Briefing */}
      <OnboardingModal
        open={onboardingOpen}
        onClose={handleCloseOnboarding}
      />

      {/* Always-Available Field Manual */}
      <RulesModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onReplayOnboarding={() => setOnboardingOpen(true)}
      />
    </div>
  );
}
