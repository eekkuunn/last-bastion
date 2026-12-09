import { create } from 'zustand';
import { CARDS } from '../data/cards';
import { COMPOUND_BUILDINGS, TOWER_UPGRADES } from '../data/upgrades';
import {
  playNightCard as applyPlayNightCard,
  useFlareLauncher as applyUseFlareLauncher,
  useSearchlights as applyUseSearchlights,
} from './combat';
import {
  assignSurgeZombie as applyAssignSurgeZombie,
  buildCompoundBuilding as applyBuildCompoundBuilding,
  buildTowerUpgrade as applyBuildTowerUpgrade,
  buyMarketCard as applyBuyMarketCard,
  buyStapleCard as applyBuyStapleCard,
  contributeToCompoundPool as applyContributeToCompoundPool,
  createInitialGameState,
  dismissDawnReport as applyDismissDawnReport,
  endDay as applyEndDay,
  endNight as applyEndNight,
  playDayCard as applyPlayDayCard,
  resolveMilitaryCrateChoice as applyResolveMilitaryCrateChoice,
  resolveScoutChoice as applyResolveScoutChoice,
  sendToScavenge as applySendToScavenge,
  withdrawFromCompoundPool as applyWithdrawFromCompoundPool,
  workshopSwapTradeRow as applyWorkshopSwapTradeRow,
} from './phases';
import {
  playBuild,
  playBuy,
  playCard,
  playDawnChime,
  playDefeat,
  playExplosion,
  playGunshot,
  playHordeSiren,
  playMelee,
  playSurvivorLost,
  playTowerHit,
  playVictory,
  playZombieKill,
} from './sfx';
import type {
  CampaignTotals,
  CardId,
  CompoundBuildingId,
  CycleStats,
  GameState,
  PlayDayCardOptions,
  PlayNightCardOptions,
  StartGameConfig,
  TowerUpgradeId,
} from './types';
import {
  emitPhaseTransition,
  emitScavengeFlip,
  emitZombieHit,
  type CombatVfxType,
} from './vfx';

export const GUIDED_TUTORIAL_STORAGE_KEY = 'lb_tutorial_done';

export interface TelemetryState {
  currentCycleStats: CycleStats;
  lastCompletedCycleStats: CycleStats | null;
  campaignTotals: CampaignTotals;
  cycleReportOpen: boolean;
  guidedTutorialActive: boolean;
  dayCardsPlayedThisCycle: number;
  zombieDamageEventsCount: number;
}

export interface GameActions {
  // Lifecycle & navigation
  startNewGame: (config: StartGameConfig) => void;
  resetToSetup: () => void;
  setActivePlayerIndex: (index: number) => void;

  // Guided Tutorial controls
  completeGuidedTutorial: () => void;
  startGuidedTutorial: () => void;

  // Dawn & Cycle Report actions
  resolveScoutChoice: (chosenScavengeInstanceId: string) => void;
  resolveMilitaryCrateChoice: (weaponInstanceId: string) => void;
  dismissDawnReport: () => void;
  dismissCycleReport: () => void;

  // Day actions
  sendToScavenge: (
    playerId: string,
    allyInstanceId: string,
    weaponInstanceId?: string,
  ) => void;
  playDayCard: (
    playerId: string,
    cardInstanceId: string,
    options?: PlayDayCardOptions,
  ) => void;
  buyStapleCard: (playerId: string, cardId: CardId) => void;
  buyMarketCard: (playerId: string, tradeRowInstanceId: string) => void;
  workshopSwapTradeRow: (playerId: string, tradeRowInstanceId: string) => void;
  buildTowerUpgrade: (playerId: string, upgradeId: TowerUpgradeId) => void;
  contributeToCompoundPool: (playerId: string, amount: number) => void;
  withdrawFromCompoundPool: (playerId: string, amount: number) => void;
  buildCompoundBuilding: (
    playerId: string,
    buildingId: CompoundBuildingId,
    contributions?: Record<string, number>,
  ) => void;
  endDay: () => void;

  // Dusk actions (MP Surge & Night 10 Apex lane assignment)
  assignSurgeZombie: (zombieInstanceId: string, targetPlayerId: string) => void;

  // Night actions
  playNightCard: (
    playerId: string,
    cardInstanceId: string,
    options?: PlayNightCardOptions,
  ) => void;
  useSearchlights: (
    playerId: string,
    targetPlayerId: string,
    zombieInstanceId: string,
  ) => void;
  useFlareLauncher: (targetPlayerId: string, payerPlayerId?: string) => void;
  endNight: () => void;
}

export type GameStore = GameState & TelemetryState & GameActions;

function createEmptyCycleStats(cycle: number): CycleStats {
  return {
    cycle,
    zombiesKilled: 0,
    scrapEarned: 0,
    scrapSpent: 0,
    towerDamageTaken: 0,
    barricadeDamageBlocked: 0,
    scavengersReturned: 0,
    scavengersLost: 0,
    upgradesBuilt: [],
  };
}

function createEmptyCampaignTotals(): CampaignTotals {
  return {
    completedCycles: 0,
    zombiesKilled: 0,
    scrapEarned: 0,
    scrapSpent: 0,
    towerDamageTaken: 0,
    barricadeDamageBlocked: 0,
    scavengersReturned: 0,
    scavengersLost: 0,
    upgradesBuilt: [],
  };
}

function createEmptyTelemetry(guidedTutorialActive = false): TelemetryState {
  return {
    currentCycleStats: createEmptyCycleStats(1),
    lastCompletedCycleStats: null,
    campaignTotals: createEmptyCampaignTotals(),
    cycleReportOpen: false,
    guidedTutorialActive,
    dayCardsPlayedThisCycle: 0,
    zombieDamageEventsCount: 0,
  };
}

function persistTutorialDone(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GUIDED_TUTORIAL_STORAGE_KEY, 'true');
    }
  } catch {
    // Ignore storage access errors
  }
}

function createEmptySetupState(): GameState {
  return {
    mode: 'SOLO',
    startingPlayerCount: 1,
    round: 1,
    maxRounds: 10,
    phase: 'SETUP',
    outcome: 'ONGOING',
    activePlayerIndex: 0,
    players: [],
    market: {
      tradeRow: [],
      marketDeck: [],
      workshopSwapUsedToday: false,
    },
    compound: {
      buildings: [],
      flareLauncherUsedTonight: false,
      apexRevealed: false,
      peekedScavengeCard: null,
      sharedScrapPool: 0,
      poolContributions: {},
    },
    scavengeDeck: [],
    scavengeDiscard: [],
    zombieDecks: {
      tier1: [],
      tier2: [],
      tier3: [],
    },
    apexDeck: [],
    activeApexIds: [],
    pendingSurgeZombies: [],
    pendingScoutChoice: null,
    pendingMilitaryCrateChoice: null,
    dawnReport: null,
    combatLog: [],
    nextIdCounter: 1,
  };
}

/** Extract pure GameState fields from the combined Zustand store object. */
function extractGameState(store: GameStore): GameState {
  return {
    mode: store.mode,
    startingPlayerCount: store.startingPlayerCount,
    round: store.round,
    maxRounds: store.maxRounds,
    phase: store.phase,
    outcome: store.outcome,
    activePlayerIndex: store.activePlayerIndex,
    players: store.players,
    market: store.market,
    compound: store.compound,
    scavengeDeck: store.scavengeDeck,
    scavengeDiscard: store.scavengeDiscard,
    zombieDecks: store.zombieDecks,
    apexDeck: store.apexDeck,
    activeApexIds: store.activeApexIds,
    pendingSurgeZombies: store.pendingSurgeZombies,
    pendingScoutChoice: store.pendingScoutChoice,
    pendingMilitaryCrateChoice: store.pendingMilitaryCrateChoice,
    dawnReport: store.dawnReport,
    combatLog: store.combatLog,
    nextIdCounter: store.nextIdCounter,
  };
}

function countTotalZombies(state: GameState): number {
  return state.players.reduce((sum, p) => sum + p.tower.lane.length, 0);
}

function countTotalLost(state: GameState): number {
  return state.players.reduce((sum, p) => sum + p.lost.length, 0);
}

function sumTotalEconomyScrap(state: GameState): number {
  const playerScrap = state.players.reduce((sum, p) => sum + p.scrap, 0);
  return playerScrap + state.compound.sharedScrapPool;
}

function countKilledInLogs(newLogs: readonly string[]): number {
  let kills = 0;
  for (const line of newLogs) {
    if (line.includes('was killed!')) kills += 1;
  }
  return kills;
}

function countBarricadeBlockedInLogs(newLogs: readonly string[]): number {
  let blocked = 0;
  for (const line of newLogs) {
    const absorbedMatch = line.match(/Barricade absorbed (\d+) DMG/);
    if (absorbedMatch) {
      blocked += Number(absorbedMatch[1]);
      continue;
    }
    const doubleMatch = line.match(/deals double barricade damage \((\d+)\)/);
    if (doubleMatch) {
      blocked += Number(doubleMatch[1]);
    }
  }
  return blocked;
}

function countTowerHpLost(prev: GameState, next: GameState): number {
  let lost = 0;
  for (let i = 0; i < prev.players.length; i += 1) {
    const pp = prev.players[i];
    const np = next.players[i];
    if (!pp || !np) continue;
    if (np.tower.hp < pp.tower.hp) {
      lost += pp.tower.hp - np.tower.hp;
    }
  }
  return lost;
}

function anyTowerDamaged(prev: GameState, next: GameState): boolean {
  return next.players.some((np, idx) => {
    const pp = prev.players[idx];
    if (!pp) return false;
    return np.tower.hp < pp.tower.hp || np.tower.barricadeHp < pp.tower.barricadeHp;
  });
}

function hasDawnSurvivorLost(prev: GameState, next: GameState): boolean {
  if (
    next.dawnReport?.playerReports.some((r) =>
      r.scavengeOutcomes.some((o) => o.outcome === 'LOST'),
    )
  ) {
    return true;
  }
  return countTotalLost(next) > countTotalLost(prev);
}

function mergeCycleIntoTotals(
  totals: CampaignTotals,
  cycle: CycleStats,
): CampaignTotals {
  return {
    completedCycles: totals.completedCycles + 1,
    zombiesKilled: totals.zombiesKilled + cycle.zombiesKilled,
    scrapEarned: totals.scrapEarned + cycle.scrapEarned,
    scrapSpent: totals.scrapSpent + cycle.scrapSpent,
    towerDamageTaken: totals.towerDamageTaken + cycle.towerDamageTaken,
    barricadeDamageBlocked:
      totals.barricadeDamageBlocked + cycle.barricadeDamageBlocked,
    scavengersReturned: totals.scavengersReturned + cycle.scavengersReturned,
    scavengersLost: totals.scavengersLost + cycle.scavengersLost,
    upgradesBuilt: [...totals.upgradesBuilt, ...cycle.upgradesBuilt],
  };
}

/**
 * Update per-cycle telemetry from a state transition, and if Dawn resolution
 * just completed into the new Day, finalize the cycle report & roll into campaignTotals.
 */
function computeUpdatedTelemetry(
  state: GameStore,
  prev: GameState,
  next: GameState,
  extra?: {
    upgradeBuiltName?: string;
    finalizeOnDawnComplete?: boolean;
  },
): Partial<TelemetryState> {
  const newLogs = next.combatLog.slice(prev.combatLog.length);
  const scrapDelta = sumTotalEconomyScrap(next) - sumTotalEconomyScrap(prev);
  const scrapEarnedDelta = scrapDelta > 0 ? scrapDelta : 0;
  const scrapSpentDelta = scrapDelta < 0 ? Math.abs(scrapDelta) : 0;
  const killsDelta = countKilledInLogs(newLogs);
  const towerDmgDelta = countTowerHpLost(prev, next);
  const barricadeBlockedDelta = countBarricadeBlockedInLogs(newLogs);

  const updatedCycle: CycleStats = {
    ...state.currentCycleStats,
    zombiesKilled: state.currentCycleStats.zombiesKilled + killsDelta,
    scrapEarned: state.currentCycleStats.scrapEarned + scrapEarnedDelta,
    scrapSpent: state.currentCycleStats.scrapSpent + scrapSpentDelta,
    towerDamageTaken: state.currentCycleStats.towerDamageTaken + towerDmgDelta,
    barricadeDamageBlocked:
      state.currentCycleStats.barricadeDamageBlocked + barricadeBlockedDelta,
    upgradesBuilt: extra?.upgradeBuiltName
      ? [...state.currentCycleStats.upgradesBuilt, extra.upgradeBuiltName]
      : state.currentCycleStats.upgradesBuilt,
  };

  // If Dawn just finished (no pending Scout or Military Crate choices, now in DAY with dawnReport)
  if (
    extra?.finalizeOnDawnComplete &&
    next.outcome === 'ONGOING' &&
    next.phase === 'DAY' &&
    next.dawnReport !== null &&
    !next.pendingScoutChoice &&
    !next.pendingMilitaryCrateChoice
  ) {
    let returned = 0;
    let lost = 0;
    for (const pr of next.dawnReport.playerReports) {
      for (const o of pr.scavengeOutcomes) {
        if (o.outcome === 'LOST') {
          lost += 1;
        } else {
          returned += 1;
        }
      }
    }

    const completedCycle: CycleStats = {
      ...updatedCycle,
      cycle: Math.max(1, next.round - 1),
      scavengersReturned: updatedCycle.scavengersReturned + returned,
      scavengersLost: updatedCycle.scavengersLost + lost,
    };

    return {
      currentCycleStats: createEmptyCycleStats(next.round),
      lastCompletedCycleStats: completedCycle,
      campaignTotals: mergeCycleIntoTotals(state.campaignTotals, completedCycle),
      cycleReportOpen: true,
    };
  }

  // If the campaign ended (Victory or Defeat), roll final cycle into campaignTotals
  if (
    extra?.finalizeOnDawnComplete &&
    (next.outcome === 'VICTORY' || next.outcome === 'DEFEAT')
  ) {
    return {
      currentCycleStats: updatedCycle,
      lastCompletedCycleStats: updatedCycle,
      campaignTotals: mergeCycleIntoTotals(state.campaignTotals, updatedCycle),
      cycleReportOpen: false,
    };
  }

  return {
    currentCycleStats: updatedCycle,
  };
}

function getAllZombieIds(state: GameState): Set<string> {
  const ids = new Set<string>();
  for (const p of state.players) {
    for (const z of p.tower.lane) {
      ids.add(z.instanceId);
    }
  }
  return ids;
}

function getCardCombatVfxType(cardId: CardId | undefined): CombatVfxType {
  if (
    cardId === 'flamethrower' ||
    cardId === 'molotov_cocktail' ||
    cardId === 'claymore_mine'
  ) {
    return 'EXPLOSIVE';
  }
  if (
    cardId === 'sidearm' ||
    cardId === 'pump_shotgun' ||
    cardId === 'hunting_rifle' ||
    cardId === 'sharpshooter' ||
    cardId === 'auto_turret'
  ) {
    return 'FIREARM';
  }
  return 'MELEE';
}

function emitZombieHitDiffVfx(
  prev: GameState,
  next: GameState,
  vfxType: CombatVfxType,
  fallbackTarget?: { laneOwnerId: string; zombieInstanceId: string },
  baseDelayMs = 0,
): void {
  const newLogs = next.combatLog.slice(prev.combatLog.length);
  const volatileTriggered = newLogs.some((line) =>
    line.includes('Volatile explosion'),
  );

  let emittedAny = false;
  let stagger = 0;

  for (let i = 0; i < prev.players.length; i += 1) {
    const pp = prev.players[i];
    const np = next.players[i];
    if (!pp || !np) continue;

    for (const pz of pp.tower.lane) {
      const nz = np.tower.lane.find((z) => z.instanceId === pz.instanceId);
      if (!nz) {
        const hitVfxType =
          volatileTriggered && stagger > 0 ? 'EXPLOSIVE' : vfxType;
        emitZombieHit({
          laneOwnerId: pp.id,
          zombieInstanceId: pz.instanceId,
          vfxType: hitVfxType,
          floatingText: `-${pz.currentHp} KILLED!`,
          isKilled: true,
          delayMs: baseDelayMs + stagger,
        });
        emittedAny = true;
        stagger += 60;
      } else if (nz.currentHp < pz.currentHp) {
        const dmg = pz.currentHp - nz.currentHp;
        emitZombieHit({
          laneOwnerId: pp.id,
          zombieInstanceId: pz.instanceId,
          vfxType,
          floatingText: `-${dmg} DMG`,
          isKilled: false,
          delayMs: baseDelayMs + stagger,
        });
        emittedAny = true;
        stagger += 60;
      }
    }
  }

  if (!emittedAny && fallbackTarget) {
    const blockedByArmor = newLogs.some((line) =>
      line.includes('blocked by Armor'),
    );
    if (blockedByArmor) {
      emitZombieHit({
        laneOwnerId: fallbackTarget.laneOwnerId,
        zombieInstanceId: fallbackTarget.zombieInstanceId,
        vfxType,
        floatingText: 'ARMOR',
        isKilled: false,
        delayMs: baseDelayMs,
      });
    }
  }
}

function triggerNightCardEffects(
  prev: GameState,
  next: GameState,
  cardId: CardId | undefined,
  options?: PlayNightCardOptions,
): void {
  if (!cardId) {
    playCard();
    return;
  }

  const effectIdx = options?.effectIndex ?? 0;

  if (cardId === 'crowbar' || cardId === 'machete') {
    playMelee();
  } else if (cardId === 'sidearm') {
    playGunshot(false);
  } else if (cardId === 'pump_shotgun' || cardId === 'hunting_rifle') {
    playGunshot(true);
  } else if (cardId === 'flamethrower' || cardId === 'molotov_cocktail') {
    playExplosion();
  } else if (cardId === 'sharpshooter') {
    if (effectIdx === 0) {
      playGunshot(true);
    } else {
      playCard();
    }
  } else if (cardId === 'survivor') {
    if (effectIdx === 0) {
      playMelee();
    } else {
      playCard();
    }
  } else if (cardId === 'mechanic') {
    playBuild();
  } else {
    playCard();
  }

  const fallbackTarget =
    options?.targetPlayerId && options?.targetZombieInstanceId
      ? {
          laneOwnerId: options.targetPlayerId,
          zombieInstanceId: options.targetZombieInstanceId,
        }
      : undefined;
  emitZombieHitDiffVfx(prev, next, getCardCombatVfxType(cardId), fallbackTarget);

  const newLogs = next.combatLog.slice(prev.combatLog.length);
  const volatileTriggered = newLogs.some((line) =>
    line.includes('Volatile explosion'),
  );
  const zombiesKilled = countTotalZombies(prev) - countTotalZombies(next);

  if (volatileTriggered) {
    playExplosion(115);
  } else if (zombiesKilled > 0) {
    playZombieKill(105);
  }

  if (anyTowerDamaged(prev, next)) {
    playTowerHit(volatileTriggered ? 190 : 140);
  }
}

function triggerEndNightEffects(prev: GameState, next: GameState): void {
  const newLogs = next.combatLog.slice(prev.combatLog.length);

  const hasExplosive = newLogs.some(
    (l) => l.includes('Claymore Mine hit') || l.includes('Volatile explosion'),
  );
  const hasTurret = newLogs.some((l) => l.includes('Auto-Turret hit'));
  const strikeVfxType: CombatVfxType = hasExplosive
    ? 'EXPLOSIVE'
    : hasTurret
      ? 'FIREARM'
      : 'MELEE';
  emitZombieHitDiffVfx(prev, next, strikeVfxType, undefined, 0);

  let delay = 0;
  const STAGGER_MS = 95;
  let scheduledCount = 0;
  const MAX_IMPACTS = 7;

  const schedule = (fn: (d: number) => void) => {
    if (scheduledCount >= MAX_IMPACTS) return;
    fn(delay);
    delay += STAGGER_MS;
    scheduledCount += 1;
  };

  for (const line of newLogs) {
    if (line.includes('Auto-Turret hit')) {
      schedule((d) => playGunshot(false, d));
    } else if (
      line.includes('Claymore Mine hit') ||
      line.includes('Volatile explosion')
    ) {
      schedule((d) => playExplosion(d));
    } else if (
      line.includes('Tripwire Trap hit') ||
      line.includes('Spike Pit hit')
    ) {
      schedule((d) => playBuild(d));
    } else if (line.includes('was killed!')) {
      schedule((d) => playZombieKill(d));
    } else if (
      line.includes('Barricade absorbed') ||
      line.includes('deals double barricade damage') ||
      (line.includes('dealt ') && line.includes('Tower (')) ||
      line.includes('TOWER FALLEN!')
    ) {
      schedule((d) => playTowerHit(d));
    }
  }

  if (scheduledCount === 0 && next.outcome === 'ONGOING') {
    playCard(0);
    delay = 80;
  }

  if (next.outcome === 'VICTORY') {
    playVictory(delay + 120);
  } else if (next.outcome === 'DEFEAT') {
    playDefeat(delay + 120);
  } else if (next.phase === 'DAWN' || next.round > prev.round) {
    emitPhaseTransition('DAWN', next.round);
    const flippedCount = prev.scavengeDeck.length - next.scavengeDeck.length;
    if (flippedCount > 0) {
      emitScavengeFlip(next.round, flippedCount);
    }

    if (hasDawnSurvivorLost(prev, next)) {
      playSurvivorLost(delay + 150);
    } else {
      playDawnChime(delay + 120);
    }
  }
}

export const useGameStore = create<GameStore>((set) => ({
  ...createEmptySetupState(),
  ...createEmptyTelemetry(),

  startNewGame: (config) => {
    playDawnChime();
    set({
      ...createInitialGameState(config),
      ...createEmptyTelemetry(Boolean(config.guidedTutorial)),
    });
  },

  resetToSetup: () => {
    playCard();
    set({
      ...createEmptySetupState(),
      ...createEmptyTelemetry(false),
    });
  },

  setActivePlayerIndex: (index) => {
    set((state) => {
      if (index < 0 || index >= state.players.length) return state;
      if (index !== state.activePlayerIndex) {
        playCard();
      }
      return { activePlayerIndex: index };
    });
  },

  completeGuidedTutorial: () => {
    persistTutorialDone();
    playCard();
    set({ guidedTutorialActive: false });
  },

  startGuidedTutorial: () => {
    playCard();
    set({ guidedTutorialActive: true });
  },

  resolveScoutChoice: (chosenScavengeInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyResolveScoutChoice(prev, chosenScavengeInstanceId);
      if (next === prev) return state;

      emitScavengeFlip(next.round, 1);
      if (hasDawnSurvivorLost(prev, next)) {
        playSurvivorLost();
      } else if (next.phase === 'DAY' && prev.phase !== 'DAY') {
        playDawnChime();
      } else {
        playCard();
      }

      const telemetry = computeUpdatedTelemetry(state, prev, next, {
        finalizeOnDawnComplete: true,
      });
      return { ...next, ...telemetry };
    });
  },

  resolveMilitaryCrateChoice: (weaponInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyResolveMilitaryCrateChoice(prev, weaponInstanceId);
      if (next === prev) return state;

      if (hasDawnSurvivorLost(prev, next)) {
        playSurvivorLost();
      } else if (next.phase === 'DAY' && prev.phase !== 'DAY') {
        playDawnChime();
      } else {
        playBuy();
      }

      const telemetry = computeUpdatedTelemetry(state, prev, next, {
        finalizeOnDawnComplete: true,
      });
      return { ...next, ...telemetry };
    });
  },

  dismissDawnReport: () => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyDismissDawnReport(prev);
      if (next !== prev) {
        playCard();
      }
      return { ...next, cycleReportOpen: false };
    });
  },

  dismissCycleReport: () => {
    set((state) => {
      const prev = extractGameState(state);
      const next = prev.dawnReport ? applyDismissDawnReport(prev) : prev;
      playCard();
      return { ...next, cycleReportOpen: false };
    });
  },

  sendToScavenge: (playerId, allyInstanceId, weaponInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applySendToScavenge(
        prev,
        playerId,
        allyInstanceId,
        weaponInstanceId,
      );
      if (next !== prev) {
        playCard();
      }
      return next;
    });
  },

  playDayCard: (playerId, cardInstanceId, options) => {
    set((state) => {
      const prev = extractGameState(state);
      const player = prev.players.find((p) => p.id === playerId);
      const cardInst = player?.hand.find((c) => c.instanceId === cardInstanceId);
      const cardDef = cardInst ? CARDS[cardInst.defId] : null;

      const next = applyPlayDayCard(prev, playerId, cardInstanceId, options);
      if (next === prev) return state;

      if (
        cardDef &&
        (cardDef.category === 'BARRICADE' ||
          cardDef.category === 'TRAP' ||
          cardDef.category === 'PERMANENT_DEFENSE')
      ) {
        playBuild();
      } else if (cardDef?.id === 'salvage_kit') {
        playBuy();
      } else {
        playCard();
      }

      const telemetry = computeUpdatedTelemetry(state, prev, next, {
        upgradeBuiltName:
          cardDef?.category === 'PERMANENT_DEFENSE' ? cardDef.name : undefined,
      });
      return {
        ...next,
        ...telemetry,
        dayCardsPlayedThisCycle: state.dayCardsPlayedThisCycle + 1,
      };
    });
  },

  buyStapleCard: (playerId, cardId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyBuyStapleCard(prev, playerId, cardId);
      if (next === prev) return state;
      playBuy();
      const telemetry = computeUpdatedTelemetry(state, prev, next);
      return { ...next, ...telemetry };
    });
  },

  buyMarketCard: (playerId, tradeRowInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyBuyMarketCard(prev, playerId, tradeRowInstanceId);
      if (next === prev) return state;
      playBuy();
      const telemetry = computeUpdatedTelemetry(state, prev, next);
      return { ...next, ...telemetry };
    });
  },

  workshopSwapTradeRow: (playerId, tradeRowInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyWorkshopSwapTradeRow(prev, playerId, tradeRowInstanceId);
      if (next !== prev) {
        playCard();
      }
      return next;
    });
  },

  buildTowerUpgrade: (playerId, upgradeId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyBuildTowerUpgrade(prev, playerId, upgradeId);
      if (next === prev) return state;
      playBuild();
      const telemetry = computeUpdatedTelemetry(state, prev, next, {
        upgradeBuiltName: TOWER_UPGRADES[upgradeId].name,
      });
      return { ...next, ...telemetry };
    });
  },

  contributeToCompoundPool: (playerId, amount) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyContributeToCompoundPool(prev, playerId, amount);
      if (next !== prev) {
        playBuy();
      }
      return next;
    });
  },

  withdrawFromCompoundPool: (playerId, amount) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyWithdrawFromCompoundPool(prev, playerId, amount);
      if (next !== prev) {
        playCard();
      }
      return next;
    });
  },

  buildCompoundBuilding: (playerId, buildingId, contributions) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyBuildCompoundBuilding(
        prev,
        playerId,
        buildingId,
        contributions,
      );
      if (next === prev) return state;
      playBuild();
      const telemetry = computeUpdatedTelemetry(state, prev, next, {
        upgradeBuiltName: COMPOUND_BUILDINGS[buildingId].name,
      });
      return { ...next, ...telemetry };
    });
  },

  endDay: () => {
    set((state) => {
      const prev = extractGameState(state);
      const prevIds = getAllZombieIds(prev);
      const next = applyEndDay(prev);
      if (next === prev) return state;

      const spawnedIds: string[] = [];
      for (const p of next.players) {
        for (const z of p.tower.lane) {
          if (!prevIds.has(z.instanceId)) {
            spawnedIds.push(z.instanceId);
          }
        }
      }

      const totalHostiles = spawnedIds.length + next.pendingSurgeZombies.length;
      playHordeSiren();
      emitPhaseTransition('DUSK', next.round, spawnedIds, totalHostiles);
      const telemetry = computeUpdatedTelemetry(state, prev, next);
      return { ...next, ...telemetry };
    });
  },

  assignSurgeZombie: (zombieInstanceId, targetPlayerId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyAssignSurgeZombie(
        prev,
        zombieInstanceId,
        targetPlayerId,
      );
      if (next !== prev) {
        playCard();
        emitPhaseTransition('DUSK', next.round, [zombieInstanceId]);
      }
      return next;
    });
  },

  playNightCard: (playerId, cardInstanceId, options) => {
    set((state) => {
      const prev = extractGameState(state);
      const player = prev.players.find((p) => p.id === playerId);
      const cardInst = player?.hand.find((c) => c.instanceId === cardInstanceId);

      const next = applyPlayNightCard(prev, playerId, cardInstanceId, options);
      if (next === prev) return state;

      triggerNightCardEffects(prev, next, cardInst?.defId, options);
      const telemetry = computeUpdatedTelemetry(state, prev, next);
      const newLogs = next.combatLog.slice(prev.combatLog.length);
      const dealtZombieHit = newLogs.some(
        (line) => line.includes(' hit ') || line.includes('was killed!'),
      );
      return {
        ...next,
        ...telemetry,
        zombieDamageEventsCount:
          state.zombieDamageEventsCount + (dealtZombieHit ? 1 : 0),
      };
    });
  },

  useSearchlights: (playerId, targetPlayerId, zombieInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyUseSearchlights(
        prev,
        playerId,
        targetPlayerId,
        zombieInstanceId,
      );
      if (next !== prev) {
        playBuild();
      }
      return next;
    });
  },

  useFlareLauncher: (targetPlayerId, payerPlayerId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyUseFlareLauncher(prev, targetPlayerId, payerPlayerId);
      if (next === prev) return state;

      playExplosion();
      emitZombieHitDiffVfx(prev, next, 'EXPLOSIVE');

      const newLogs = next.combatLog.slice(prev.combatLog.length);
      const volatileTriggered = newLogs.some((line) =>
        line.includes('Volatile explosion'),
      );
      const zombiesKilled = countTotalZombies(prev) - countTotalZombies(next);

      if (volatileTriggered) {
        playExplosion(120);
      } else if (zombiesKilled > 0) {
        playZombieKill(110);
      }
      if (anyTowerDamaged(prev, next)) {
        playTowerHit(190);
      }

      const telemetry = computeUpdatedTelemetry(state, prev, next);
      return {
        ...next,
        ...telemetry,
        zombieDamageEventsCount: state.zombieDamageEventsCount + 1,
      };
    });
  },

  endNight: () => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyEndNight(prev);
      if (next === prev) return state;

      triggerEndNightEffects(prev, next);
      const telemetry = computeUpdatedTelemetry(state, prev, next, {
        finalizeOnDawnComplete: true,
      });
      return { ...next, ...telemetry };
    });
  },
}));
