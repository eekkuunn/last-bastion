import { create } from 'zustand';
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

export const useGameStore = create<GameStore>((set) => ({
  ...createEmptySetupState(),

  startNewGame: (config) => {
    set(createInitialGameState(config));
  },

  resetToSetup: () => {
    set(createEmptySetupState());
  },

  setActivePlayerIndex: (index) => {
    set((state) => {
      if (index < 0 || index >= state.players.length) return state;
      return { activePlayerIndex: index };
    });
  },

  resolveScoutChoice: (chosenScavengeInstanceId) => {
    set((state) =>
      applyResolveScoutChoice(extractGameState(state), chosenScavengeInstanceId),
    );
  },

  resolveMilitaryCrateChoice: (weaponInstanceId) => {
    set((state) =>
      applyResolveMilitaryCrateChoice(extractGameState(state), weaponInstanceId),
    );
  },

  dismissDawnReport: () => {
    set((state) => applyDismissDawnReport(extractGameState(state)));
  },

  sendToScavenge: (playerId, allyInstanceId, weaponInstanceId) => {
    set((state) =>
      applySendToScavenge(
        extractGameState(state),
        playerId,
        allyInstanceId,
        weaponInstanceId,
      ),
    );
  },

  playDayCard: (playerId, cardInstanceId, options) => {
    set((state) =>
      applyPlayDayCard(
        extractGameState(state),
        playerId,
        cardInstanceId,
        options,
      ),
    );
  },

  buyStapleCard: (playerId, cardId) => {
    set((state) => applyBuyStapleCard(extractGameState(state), playerId, cardId));
  },

  buyMarketCard: (playerId, tradeRowInstanceId) => {
    set((state) =>
      applyBuyMarketCard(extractGameState(state), playerId, tradeRowInstanceId),
    );
  },

  workshopSwapTradeRow: (playerId, tradeRowInstanceId) => {
    set((state) =>
      applyWorkshopSwapTradeRow(
        extractGameState(state),
        playerId,
        tradeRowInstanceId,
      ),
    );
  },

  buildTowerUpgrade: (playerId, upgradeId) => {
    set((state) =>
      applyBuildTowerUpgrade(extractGameState(state), playerId, upgradeId),
    );
  },

  contributeToCompoundPool: (playerId, amount) => {
    set((state) =>
      applyContributeToCompoundPool(extractGameState(state), playerId, amount),
    );
  },

  withdrawFromCompoundPool: (playerId, amount) => {
    set((state) =>
      applyWithdrawFromCompoundPool(extractGameState(state), playerId, amount),
    );
  },

  buildCompoundBuilding: (playerId, buildingId, contributions) => {
    set((state) =>
      applyBuildCompoundBuilding(
        extractGameState(state),
        playerId,
        buildingId,
        contributions,
      ),
    );
  },

  endDay: () => {
    set((state) => applyEndDay(extractGameState(state)));
  },

  assignSurgeZombie: (zombieInstanceId, targetPlayerId) => {
    set((state) =>
      applyAssignSurgeZombie(
        extractGameState(state),
        zombieInstanceId,
        targetPlayerId,
      ),
    );
  },

  playNightCard: (playerId, cardInstanceId, options) => {
    set((state) =>
      applyPlayNightCard(
        extractGameState(state),
        playerId,
        cardInstanceId,
        options,
      ),
    );
  },

  useSearchlights: (playerId, targetPlayerId, zombieInstanceId) => {
    set((state) =>
      applyUseSearchlights(
        extractGameState(state),
        playerId,
        targetPlayerId,
        zombieInstanceId,
      ),
    );
  },

  useFlareLauncher: (targetPlayerId) => {
    set((state) => applyUseFlareLauncher(extractGameState(state), targetPlayerId));
  },

  endNight: () => {
    set((state) => applyEndNight(extractGameState(state)));
  },
}));
