import { create } from 'zustand';
import { CARDS } from '../data/cards';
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
  CardId,
  CompoundBuildingId,
  GameState,
  PlayDayCardOptions,
  PlayNightCardOptions,
  StartGameConfig,
  TowerUpgradeId,
} from './types';

export interface GameActions {
  // Lifecycle & navigation
  startNewGame: (config: StartGameConfig) => void;
  resetToSetup: () => void;
  setActivePlayerIndex: (index: number) => void;

  // Dawn actions
  resolveScoutChoice: (chosenScavengeInstanceId: string) => void;
  resolveMilitaryCrateChoice: (weaponInstanceId: string) => void;
  dismissDawnReport: () => void;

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
  useFlareLauncher: (targetPlayerId: string) => void;
  endNight: () => void;
}

export type GameStore = GameState & GameActions;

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

/** Trigger crisp SFX for a Night attack/card play plus any kills or Volatile chain reactions. */
function triggerNightCardSfx(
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

  // Primary card sound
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

  // Secondary combat consequences (staggered slightly so nothing clips)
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

/**
 * Trigger staggered Horde Strike + Outcome / Dawn transition SFX from combatLog diff.
 * Caps impact bursts with 95ms spacing so large Co-op waves stay punchy and clean.
 */
function triggerEndNightSfx(prev: GameState, next: GameState): void {
  const newLogs = next.combatLog.slice(prev.combatLog.length);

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

  // If no zombies attacked (clean lane), give a subtle card/sweep confirmation before Dawn
  if (scheduledCount === 0 && next.outcome === 'ONGOING') {
    playCard(0);
    delay = 80;
  }

  // Victory / Defeat / Dawn resolution sting
  if (next.outcome === 'VICTORY') {
    playVictory(delay + 120);
  } else if (next.outcome === 'DEFEAT') {
    playDefeat(delay + 120);
  } else if (next.phase === 'DAWN' || next.round > prev.round) {
    if (hasDawnSurvivorLost(prev, next)) {
      playSurvivorLost(delay + 150);
    } else {
      playDawnChime(delay + 120);
    }
  }
}

export const useGameStore = create<GameStore>((set) => ({
  ...createEmptySetupState(),

  startNewGame: (config) => {
    playDawnChime();
    set(createInitialGameState(config));
  },

  resetToSetup: () => {
    playCard();
    set(createEmptySetupState());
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

  resolveScoutChoice: (chosenScavengeInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyResolveScoutChoice(prev, chosenScavengeInstanceId);
      if (next === prev) return state;

      if (hasDawnSurvivorLost(prev, next)) {
        playSurvivorLost();
      } else if (next.phase === 'DAY' && prev.phase !== 'DAY') {
        playDawnChime();
      } else {
        playCard();
      }
      return next;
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
      return next;
    });
  },

  dismissDawnReport: () => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyDismissDawnReport(prev);
      if (next !== prev) {
        playCard();
      }
      return next;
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
      return next;
    });
  },

  buyStapleCard: (playerId, cardId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyBuyStapleCard(prev, playerId, cardId);
      if (next !== prev) {
        playBuy();
      }
      return next;
    });
  },

  buyMarketCard: (playerId, tradeRowInstanceId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyBuyMarketCard(prev, playerId, tradeRowInstanceId);
      if (next !== prev) {
        playBuy();
      }
      return next;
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
      if (next !== prev) {
        playBuild();
      }
      return next;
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
      if (next !== prev) {
        playBuild();
      }
      return next;
    });
  },

  endDay: () => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyEndDay(prev);
      if (next !== prev) {
        playHordeSiren();
      }
      return next;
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

      triggerNightCardSfx(prev, next, cardInst?.defId, options);
      return next;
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

  useFlareLauncher: (targetPlayerId) => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyUseFlareLauncher(prev, targetPlayerId);
      if (next === prev) return state;

      playExplosion();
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
      return next;
    });
  },

  endNight: () => {
    set((state) => {
      const prev = extractGameState(state);
      const next = applyEndNight(prev);
      if (next === prev) return state;

      triggerEndNightSfx(prev, next);
      return next;
    });
  },
}));
