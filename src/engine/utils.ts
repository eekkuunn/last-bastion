import { CARDS, TRADE_ROW_SIZE, expandDeckEntries } from '../data/cards';
import {
  TIER_1_DECK_COMPOSITION,
  TIER_2_DECK_COMPOSITION,
  TIER_3_DECK_COMPOSITION,
  ZOMBIES,
} from '../data/zombies';
import type {
  CardId,
  CardInstance,
  CompoundBuildingId,
  GameState,
  PlayerState,
  ScavengeCardId,
  ScavengeCardInstance,
  TowerUpgradeId,
  ZombieId,
  ZombieInstance,
} from './types';

/** Deep-clone state for pure immutable transitions. */
export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

/** Generate a monotonic unique ID tracked inside GameState. */
export function allocateId(state: GameState, prefix: string): string {
  const id = `${prefix}_${state.nextIdCounter}`;
  state.nextIdCounter += 1;
  return id;
}

/** Fisher-Yates shuffle returning a new shuffled array. */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

/** Append an entry to the chronological combatLog. */
export function appendLog(state: GameState, message: string): void {
  const prefix = state.phase === 'SETUP' ? '[SETUP]' : `[R${state.round} ${state.phase}]`;
  state.combatLog.push(`${prefix} ${message}`);
}

export function createCardInstance(state: GameState, defId: CardId): CardInstance {
  return {
    instanceId: allocateId(state, 'card'),
    defId,
  };
}

export function createScavengeInstance(
  state: GameState,
  defId: ScavengeCardId,
): ScavengeCardInstance {
  return {
    instanceId: allocateId(state, 'scav'),
    defId,
  };
}

export function createZombieInstance(
  state: GameState,
  defId: ZombieId,
): ZombieInstance {
  const def = ZOMBIES[defId];
  return {
    instanceId: allocateId(state, 'zmb'),
    defId,
    currentHp: def.maxHp,
    maxHp: def.maxHp,
    damage: def.damage,
    armor: def.armor,
    armorStripped: false,
    ambushStripped: false,
  };
}

export function getPlayerById(
  state: GameState,
  playerId: string,
): PlayerState | undefined {
  return state.players.find((p) => p.id === playerId);
}

export function hasCompoundBuilding(
  state: GameState,
  buildingId: CompoundBuildingId,
): boolean {
  return state.compound.buildings.includes(buildingId);
}

export function hasTowerUpgrade(
  player: PlayerState,
  upgradeId: TowerUpgradeId,
): boolean {
  return !player.tower.fallen && player.tower.upgrades.includes(upgradeId);
}

/** Draw `count` cards for a player, reshuffling discard into deck whenever needed. */
export function drawCardsForPlayer(
  state: GameState,
  player: PlayerState,
  count: number,
): CardInstance[] {
  const drawn: CardInstance[] = [];

  for (let i = 0; i < count; i += 1) {
    if (player.deck.length === 0) {
      if (player.discard.length === 0) {
        break;
      }
      player.deck = shuffle(player.discard);
      player.discard = [];
      appendLog(state, `${player.name} reshuffled their discard pile into their deck.`);
    }

    const card = player.deck.shift();
    if (!card) break;
    player.hand.push(card);
    drawn.push(card);
  }

  if (drawn.length > 0) {
    const names = drawn.map((c) => CARDS[c.defId].name).join(', ');
    appendLog(state, `${player.name} drew ${drawn.length} card(s): ${names}.`);
  }

  return drawn;
}

/** Draw 1 Scavenge card from the Scavenge Deck, reshuffling discard when empty. */
export function drawScavengeCard(state: GameState): ScavengeCardInstance | null {
  if (state.scavengeDeck.length === 0) {
    if (state.scavengeDiscard.length === 0) {
      return null;
    }
    state.scavengeDeck = shuffle(state.scavengeDiscard);
    state.scavengeDiscard = [];
    appendLog(state, 'Scavenge Deck empty — reshuffled Scavenge Discard pile.');
  }
  return state.scavengeDeck.shift() ?? null;
}

/** Draw 1 Zombie ID from Tier 1, 2, or 3 deck, replenishing from composition if exhausted. */
export function drawZombieIdFromTier(state: GameState, tier: 1 | 2 | 3): ZombieId {
  const key = tier === 1 ? 'tier1' : tier === 2 ? 'tier2' : 'tier3';
  if (state.zombieDecks[key].length === 0) {
    const composition =
      tier === 1
        ? TIER_1_DECK_COMPOSITION
        : tier === 2
          ? TIER_2_DECK_COMPOSITION
          : TIER_3_DECK_COMPOSITION;
    state.zombieDecks[key] = shuffle(expandDeckEntries(composition));
    appendLog(state, `Tier ${tier} Zombie Deck exhausted — reshuffled fresh Tier ${tier} deck.`);
  }
  return state.zombieDecks[key].shift()!;
}

/** Refill the Market Trade Row up to TRADE_ROW_SIZE (5) face-up cards. */
export function refillTradeRow(state: GameState): void {
  while (
    state.market.tradeRow.length < TRADE_ROW_SIZE &&
    state.market.marketDeck.length > 0
  ) {
    const nextCard = state.market.marketDeck.shift();
    if (nextCard) {
      state.market.tradeRow.push(nextCard);
    }
  }
}

/** Update Radio Dish peeked top Scavenge card if Radio Dish is built. */
export function refreshRadioDishPeek(state: GameState): void {
  if (!hasCompoundBuilding(state, 'radio_dish')) {
    state.compound.peekedScavengeCard = null;
    return;
  }
  if (state.scavengeDeck.length === 0 && state.scavengeDiscard.length > 0) {
    state.scavengeDeck = shuffle(state.scavengeDiscard);
    state.scavengeDiscard = [];
  }
  state.compound.peekedScavengeCard = state.scavengeDeck[0]?.defId ?? null;
}

/** True if two players occupy immediately adjacent seats. */
export function areSeatsAdjacent(a: PlayerState, b: PlayerState): boolean {
  return Math.abs(a.seatIndex - b.seatIndex) === 1;
}

/** Find the nearest active (non-fallen) Tower to spill zombies into when a Tower falls. */
export function findNearestActivePlayer(
  state: GameState,
  origin: PlayerState,
): PlayerState | null {
  const candidates = state.players
    .filter((p) => p.id !== origin.id && !p.tower.fallen)
    .sort((a, b) => {
      const distA = Math.abs(a.seatIndex - origin.seatIndex);
      const distB = Math.abs(b.seatIndex - origin.seatIndex);
      if (distA !== distB) return distA - distB;
      return a.seatIndex - b.seatIndex;
    });
  return candidates[0] ?? null;
}

/** True if The Howler (or any zombie with BLOCK_ADJACENT_TARGETING) is currently alive. */
export function isAdjacentTargetingBlocked(state: GameState): boolean {
  return state.players.some((p) =>
    p.tower.lane.some(
      (z) =>
        z.currentHp > 0 &&
        ZOMBIES[z.defId].keywords.includes('BLOCK_ADJACENT_TARGETING'),
    ),
  );
}

/** True if Plaguebearer (or any zombie with BLOCK_HEALING) is currently alive. */
export function isHealingBlocked(state: GameState): boolean {
  return state.players.some((p) =>
    p.tower.lane.some(
      (z) =>
        z.currentHp > 0 && ZOMBIES[z.defId].keywords.includes('BLOCK_HEALING'),
    ),
  );
}

/**
 * Return the active Tower owner that `player` currently occupies:
 * themselves if their own Tower stands, or their host teammate if evacuated.
 */
export function getEffectiveTowerOwner(
  state: GameState,
  player: PlayerState,
): PlayerState | null {
  if (!player.tower.fallen) return player;
  if (player.tower.hostPlayerId) {
    const host = getPlayerById(state, player.tower.hostPlayerId);
    if (host && !host.tower.fallen) return host;
  }
  return findNearestActivePlayer(state, player);
}

/**
 * Validate whether `attacker` may target `targetPlayer`'s lane with an attack of `range`.
 * Handles Sniper Nest adjacent extension, The Behemoth's GLOBAL_TARGETABLE,
 * The Howler's BLOCK_ADJACENT_TARGETING, and evacuated players defending from their host Tower.
 */
export function validateLaneTargeting(
  state: GameState,
  attacker: PlayerState,
  targetPlayer: PlayerState,
  range: 'OWN' | 'OWN_OR_ADJACENT' | 'ANY',
  targetZombie?: ZombieInstance,
): { valid: boolean; reason?: string } {
  if (targetPlayer.tower.fallen) {
    return { valid: false, reason: `${targetPlayer.name}'s Tower has fallen.` };
  }

  // The Behemoth can be attacked by any player from any lane.
  if (
    targetZombie &&
    ZOMBIES[targetZombie.defId].keywords.includes('GLOBAL_TARGETABLE')
  ) {
    return { valid: true };
  }

  if (range === 'ANY') {
    return { valid: true };
  }

  const effectiveOrigin = getEffectiveTowerOwner(state, attacker);
  if (!effectiveOrigin) {
    return { valid: false, reason: 'No active Towers remain.' };
  }

  // Own lane (or host teammate's lane if evacuated) is always valid.
  if (targetPlayer.id === effectiveOrigin.id) {
    return { valid: true };
  }

  if (range === 'OWN') {
    return {
      valid: false,
      reason: `${attacker.name} can only target ${effectiveOrigin.name}'s lane with this card.`,
    };
  }

  // OWN_OR_ADJACENT targeting another lane
  if (!areSeatsAdjacent(effectiveOrigin, targetPlayer)) {
    return {
      valid: false,
      reason: `${targetPlayer.name}'s lane is not adjacent to ${effectiveOrigin.name}.`,
    };
  }

  if (isAdjacentTargetingBlocked(state)) {
    return {
      valid: false,
      reason: 'The Howler is alive and blocks adjacent-lane targeting.',
    };
  }

  return { valid: true };
}
