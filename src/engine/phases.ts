import {
  CARDS,
  MARKET_DECK_COMPOSITION,
  STAPLE_CARD_IDS,
  STARTER_DECK_COMPOSITION,
  expandDeckEntries,
} from '../data/cards';
import { SCAVENGE_CARDS, SCAVENGE_DECK_COMPOSITION } from '../data/scavengeDeck';
import {
  COMPOUND_BUILDINGS,
  MAX_TOWER_UPGRADES,
  TOWER_UPGRADES,
  getCompoundBuildingCost,
} from '../data/upgrades';
import {
  APEX_DECK_IDS,
  TIER_1_DECK_COMPOSITION,
  TIER_2_DECK_COMPOSITION,
  TIER_3_DECK_COMPOSITION,
  ZOMBIES,
  getMpSurgeDraws,
  getWaveForNight,
} from '../data/zombies';
import { applyDamageToTower, resolveHordeStrikeInPlace } from './combat';
import type {
  CardId,
  CardInstance,
  CompoundBuildingId,
  DawnPlayerReport,
  DawnScavengeOutcome,
  GameState,
  PlayDayCardOptions,
  PlayerState,
  ScavengeAssignment,
  ScavengeCardInstance,
  StartGameConfig,
  TowerUpgradeId,
  ZombieInstance,
} from './types';
import {
  allocateId,
  appendLog,
  areSeatsAdjacent,
  cloneState,
  createCardInstance,
  createScavengeInstance,
  createZombieInstance,
  drawCardsForPlayer,
  drawScavengeCard,
  drawZombieIdFromTier,
  findNearestActivePlayer,
  getEffectiveTowerOwner,
  getPlayerById,
  hasCompoundBuilding,
  hasTowerUpgrade,
  refillTradeRow,
  refreshRadioDishPeek,
  shuffle,
} from './utils';

const STARTING_TOWER_HP = 15;
const BASE_HAND_SIZE = 6;
const MAX_ROUNDS = 10;

// ============================================================================
// Setup
// ============================================================================

/** Create a brand-new GameState ready for Round 1, Phase: DAY. */
export function createInitialGameState(config: StartGameConfig): GameState {
  const requestedNames = config.playerNames?.filter((n) => n.trim().length > 0) ?? [];
  let playerCount: number;
  if (config.mode === 'SOLO') {
    playerCount = 1;
  } else {
    playerCount = Math.min(4, Math.max(2, requestedNames.length || 2));
  }

  const names: string[] = Array.from({ length: playerCount }, (_, idx) => {
    const custom = requestedNames[idx]?.trim();
    if (custom) return custom;
    return config.mode === 'SOLO' ? 'Commander' : `Defender ${idx + 1}`;
  });

  const state: GameState = {
    mode: config.mode,
    startingPlayerCount: playerCount,
    round: 1,
    maxRounds: MAX_ROUNDS,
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
      tier1: shuffle(expandDeckEntries(TIER_1_DECK_COMPOSITION)),
      tier2: shuffle(expandDeckEntries(TIER_2_DECK_COMPOSITION)),
      tier3: shuffle(expandDeckEntries(TIER_3_DECK_COMPOSITION)),
    },
    apexDeck: shuffle(APEX_DECK_IDS),
    activeApexIds: [],
    pendingSurgeZombies: [],
    pendingScoutChoice: null,
    pendingMilitaryCrateChoice: null,
    dawnReport: null,
    combatLog: [],
    nextIdCounter: 1,
  };

  // Draw Active Apex(es): 1 for 1-2P, 2 for 3-4P (kept face-down until Night 10 or Radio Dish).
  const apexCount = playerCount >= 3 ? 2 : 1;
  state.activeApexIds = state.apexDeck.splice(0, apexCount);

  // Build & shuffle Market Deck, deal 5 face-up to Trade Row.
  const marketCardIds = shuffle(expandDeckEntries(MARKET_DECK_COMPOSITION));
  state.market.marketDeck = marketCardIds.map((defId) =>
    createCardInstance(state, defId),
  );
  refillTradeRow(state);

  // Build & shuffle Scavenge Deck (30 cards for 1-2P, doubled to 60 cards for 3-4P).
  const baseScavengeIds = expandDeckEntries(SCAVENGE_DECK_COMPOSITION);
  const fullScavengeIds =
    playerCount >= 3
      ? [...baseScavengeIds, ...baseScavengeIds]
      : [...baseScavengeIds];
  state.scavengeDeck = shuffle(fullScavengeIds).map((defId) =>
    createScavengeInstance(state, defId),
  );

  // Initialize Players and shuffle their 10-card starter decks.
  const starterIds = expandDeckEntries(STARTER_DECK_COMPOSITION);
  state.players = names.map((name, seatIndex) => {
    const deck = shuffle(starterIds).map((defId) =>
      createCardInstance(state, defId),
    );
    return {
      id: `player_${seatIndex + 1}`,
      name,
      seatIndex,
      scrap: 0,
      deck,
      hand: [],
      discard: [],
      lost: [],
      scavengeZone: [],
      tower: {
        hp: STARTING_TOWER_HP,
        maxHp: STARTING_TOWER_HP,
        barricadeHp: 0,
        damagePrevention: 0,
        upgrades: [],
        permanentDefenses: [],
        placedTraps: [],
        lane: [],
        searchlightsUsedTonight: false,
        pendingDuskRunners: 0,
        fallen: false,
        hostPlayerId: null,
      },
      pendingWeaponBoost: 0,
      nextUpgradeCostReductionToday: 0,
      fieldHospitalUsed: false,
      armoryAutoArmedUsedToday: false,
      readyForNextPhase: false,
    };
  });

  appendLog(
    state,
    `New ${config.mode} campaign started (${playerCount} player(s), ${state.scavengeDeck.length}-card Scavenge Deck, ${apexCount} hidden Apex threat(s)).`,
  );

  // Start directly on Round 1, Phase: DAY, drawing opening hand of 6 cards + 1 Daily Volunteer.
  state.phase = 'DAY';
  for (const player of state.players) {
    drawCardsForPlayer(state, player, BASE_HAND_SIZE);
    grantDutySurvivor(state, player);
  }
  appendLog(
    state,
    'Round 1 — DAY phase begins (+1 Daily Volunteer per defender).',
  );

  return state;
}

/** Grant 1 ephemeral Daily Volunteer (free each Dawn, exhausts at Night's end) to the start of a player's hand. */
function grantDutySurvivor(state: GameState, player: PlayerState): void {
  const volunteerCard: CardInstance = {
    instanceId: allocateId(state, 'duty'),
    defId: 'survivor',
    isDutySurvivor: true,
  };
  player.hand.unshift(volunteerCard);
}

// ============================================================================
// Phase 1: DAWN (Rounds 2–10)
// ============================================================================

/**
 * Begin DAWN resolution for Round 2–10 in place on a cloned GameState:
 * - Trigger Dawn passives (Triage Bay, Solar Grid)
 * - Snapshot Paired Check eligibility on yesterday's scavengeZone
 * - Resolve scavengeZone assignments (pausing if Scout or Military Crate requires player choice)
 * - Once all scavengers resolve, draw hands (6 or 7 with Supply Locker) and advance to DAY
 */
export function beginDawnInPlace(state: GameState): void {
  state.phase = 'DAWN';
  state.market.workshopSwapUsedToday = false;
  state.pendingScoutChoice = null;
  state.pendingMilitaryCrateChoice = null;

  appendLog(state, `--- Round ${state.round} DAWN Begins ---`);

  const playerReports: DawnPlayerReport[] = [];

  for (const player of state.players) {
    player.armoryAutoArmedUsedToday = false;
    player.nextUpgradeCostReductionToday = 0;
    player.readyForNextPhase = false;

    let triageHeal = 0;
    let solarGridScrap = 0;

    // Triage Bay: Dawn +2 HP on active Tower
    if (!player.tower.fallen && hasTowerUpgrade(player, 'triage_bay')) {
      const before = player.tower.hp;
      player.tower.hp = Math.min(player.tower.maxHp, player.tower.hp + 2);
      triageHeal = player.tower.hp - before;
      appendLog(
        state,
        `${player.name}'s Triage Bay repairs Tower +${triageHeal} HP (${player.tower.hp}/${player.tower.maxHp} HP).`,
      );
    }

    // Solar Grid: Dawn +1 Scrap per player
    if (hasCompoundBuilding(state, 'solar_grid')) {
      player.scrap += 1;
      solarGridScrap = 1;
      appendLog(
        state,
        `Solar Grid generates +1 Scrap for ${player.name} (total: ${player.scrap} Scrap).`,
      );
    }

    // Freeze Paired Check eligibility before assignments resolve one-by-one.
    const isPaired = player.scavengeZone.length >= 2;
    for (const assignment of player.scavengeZone) {
      assignment.sentWithPartner = isPaired;
      assignment.resolved = false;
    }

    playerReports.push({
      playerId: player.id,
      playerName: player.name,
      triageHeal,
      solarGridScrap,
      scavengeOutcomes: [],
      cardsDrawn: 0,
    });
  }

  state.dawnReport = {
    round: state.round,
    playerReports,
  };

  continueDawnResolutionInPlace(state);
}

/**
 * Resume resolving remaining scavengeZone assignments during DAWN.
 * Pauses immediately if a Scout flips 2 cards or a Military Crate requires a weapon choice.
 * Finalizes DAWN (draws hands, refreshes Radio Dish peek, transitions to DAY) when complete.
 */
export function continueDawnResolutionInPlace(state: GameState): void {
  if (state.pendingScoutChoice || state.pendingMilitaryCrateChoice) {
    return;
  }

  for (const player of state.players) {
    for (const assignment of player.scavengeZone) {
      if (assignment.resolved) continue;

      // Scout flips 2 cards and pauses for player choice.
      if (assignment.flipCount >= 2) {
        const first = drawScavengeCard(state);
        const second = drawScavengeCard(state);
        const options = [first, second].filter(
          (c): c is ScavengeCardInstance => c !== null,
        );

        if (options.length >= 2) {
          state.pendingScoutChoice = {
            playerId: player.id,
            assignmentId: assignment.id,
            allyName: CARDS[assignment.allyCard.defId].name,
            options,
          };
          appendLog(
            state,
            `${player.name}'s ${CARDS[assignment.allyCard.defId].name} scouted 2 locations (${options
              .map((o) => SCAVENGE_CARDS[o.defId].name)
              .join(' vs ')}) — awaiting player choice.`,
          );
          return;
        }

        if (options.length === 1) {
          resolveScavengeOutcomeInPlace(state, player, assignment, options[0]);
          if (state.pendingMilitaryCrateChoice) return;
          continue;
        }

        // Empty scavenge deck fallback: safe return.
        assignment.resolved = true;
        if (!assignment.allyCard.isDutySurvivor) {
          player.discard.push(assignment.allyCard);
        }
        if (assignment.attachedWeapon) {
          player.discard.push(assignment.attachedWeapon);
        }
        continue;
      }

      // Standard 1-card scavenge flip.
      const flipped = drawScavengeCard(state);
      if (!flipped) {
        assignment.resolved = true;
        if (!assignment.allyCard.isDutySurvivor) {
          player.discard.push(assignment.allyCard);
        }
        if (assignment.attachedWeapon) {
          player.discard.push(assignment.attachedWeapon);
        }
        continue;
      }

      resolveScavengeOutcomeInPlace(state, player, assignment, flipped);
      if (state.pendingMilitaryCrateChoice) {
        return;
      }
    }
  }

  // All scavenge assignments across all players are resolved — clear scavenge zones, draw hands, & grant 1 Daily Volunteer!
  for (const player of state.players) {
    player.scavengeZone = [];
    const targetHandSize =
      BASE_HAND_SIZE + (hasTowerUpgrade(player, 'supply_locker') ? 1 : 0);
    const drawn = drawCardsForPlayer(state, player, targetHandSize);
    grantDutySurvivor(state, player);
    const report = state.dawnReport?.playerReports.find(
      (r) => r.playerId === player.id,
    );
    if (report) {
      report.cardsDrawn = drawn.length + 1;
    }
  }

  refreshRadioDishPeek(state);
  state.phase = 'DAY';
  appendLog(
    state,
    `Round ${state.round} — DAY phase begins (+1 Daily Volunteer per defender).`,
  );
}

/** Resolve a single flipped Scavenge card for an assignment and append to dawnReport. */
function resolveScavengeOutcomeInPlace(
  state: GameState,
  player: PlayerState,
  assignment: ScavengeAssignment,
  scavengeCard: ScavengeCardInstance,
): void {
  assignment.resolved = true;
  state.scavengeDiscard.push(scavengeCard);

  const def = SCAVENGE_CARDS[scavengeCard.defId];
  const isDuty = Boolean(assignment.allyCard.isDutySurvivor);
  const allyName = isDuty
    ? 'Daily Volunteer'
    : CARDS[assignment.allyCard.defId].name;
  const weaponName = assignment.attachedWeapon
    ? CARDS[assignment.attachedWeapon.defId].name
    : null;
  const wasPaired = Boolean(assignment.sentWithPartner);

  const report = state.dawnReport?.playerReports.find(
    (r) => r.playerId === player.id,
  );

  let outcomeType: DawnScavengeOutcome['outcome'] = 'RETURNED';
  let scrapGained = 0;
  let towerHealed = 0;
  let cardGainedId: CardId | undefined;
  let runnerFollowedHome = false;
  let usedArmoryAutoArm = false;
  let summary = '';

  if (def.category === 'HAZARD' && def.hazard) {
    const hazard = def.hazard;
    let passed = true;

    if (hazard.checkType === 'ARMED') {
      if (assignment.attachedWeapon !== null) {
        passed = true;
      } else if (
        hasCompoundBuilding(state, 'compound_armory') &&
        !player.armoryAutoArmedUsedToday
      ) {
        passed = true;
        usedArmoryAutoArm = true;
        player.armoryAutoArmedUsedToday = true;
      } else {
        passed = false;
      }
    } else if (hazard.checkType === 'PAIRED') {
      passed = wasPaired;
    }

    if (passed) {
      scrapGained = hazard.scrapOnPass + assignment.bonusScrap;
      player.scrap += scrapGained;
      if (!isDuty) {
        player.discard.push(assignment.allyCard);
      }
      if (assignment.attachedWeapon) {
        player.discard.push(assignment.attachedWeapon);
      }

      if (hazard.spawnZombieAtDusk) {
        player.tower.pendingDuskRunners += hazard.spawnZombieAtDusk.count;
        runnerFollowedHome = true;
      }

      const armoryTag = usedArmoryAutoArm ? ' (Compound Armory auto-armed)' : '';
      const runnerTag = runnerFollowedHome
        ? ' — 1 Runner will spawn in lane at Dusk!'
        : '';
      summary = `${allyName} survived ${def.name}${armoryTag} and returned with +${scrapGained} Scrap${runnerTag}`;
    } else if (
      hazard.loseSurvivorOnFail &&
      hasCompoundBuilding(state, 'field_hospital') &&
      !player.fieldHospitalUsed
    ) {
      // Field Hospital safety net saves the first Lost Survivor per player (0 Scrap).
      player.fieldHospitalUsed = true;
      outcomeType = 'SAVED_BY_FIELD_HOSPITAL';
      if (!isDuty) {
        player.discard.push(assignment.allyCard);
      }
      if (assignment.attachedWeapon) {
        player.discard.push(assignment.attachedWeapon);
      }
      summary = `${allyName} failed ${def.name}, but Field Hospital saved them! ${
        isDuty ? 'Volunteer shift ended safely' : 'Returned to Resting'
      } with 0 Scrap.`;
    } else {
      outcomeType = 'LOST';
      player.lost.push(assignment.allyCard);
      if (assignment.attachedWeapon) {
        player.discard.push(assignment.attachedWeapon);
      }
      summary = `${allyName} failed ${def.name} and was permanently LOST!`;
    }
  } else {
    // LOOT or SUPPLY_FIND — safe return!
    scrapGained = def.scrapGain + assignment.bonusScrap;
    if (scrapGained > 0) {
      player.scrap += scrapGained;
    }

    if (def.towerHeal && !player.tower.fallen) {
      const before = player.tower.hp;
      player.tower.hp = Math.min(
        player.tower.maxHp,
        player.tower.hp + def.towerHeal,
      );
      towerHealed = player.tower.hp - before;
    }

    if (def.grantCardId) {
      const newCard = createCardInstance(state, def.grantCardId);
      player.discard.push(newCard);
      cardGainedId = def.grantCardId;
    }

    // Returning permanent Survivor & attached Weapon go to discard ("Resting"); Daily Volunteer exhausts cleanly.
    if (!isDuty) {
      player.discard.push(assignment.allyCard);
    }
    if (assignment.attachedWeapon) {
      player.discard.push(assignment.attachedWeapon);
    }

    const parts: string[] = [];
    if (scrapGained > 0) parts.push(`+${scrapGained} Scrap`);
    if (towerHealed > 0) parts.push(`+${towerHealed} Tower HP`);
    if (cardGainedId) parts.push(`added ${CARDS[cardGainedId].name} to Resting`);
    if (def.grantMarketWeaponMaxCost !== undefined) {
      parts.push(`claim Market Weapon (cost <= ${def.grantMarketWeaponMaxCost})`);
    }
    summary = `${allyName} scavenged ${def.name}: ${parts.join(', ') || 'returned safely'}.`;

    // Military Crate: pause for player to pick any Market Weapon costing <= 4 into Discard.
    if (def.grantMarketWeaponMaxCost !== undefined) {
      const maxCost = def.grantMarketWeaponMaxCost;
      const fromTradeRow = state.market.tradeRow
        .filter((c) => {
          const cDef = CARDS[c.defId];
          return cDef.category === 'WEAPON' && cDef.cost <= maxCost;
        })
        .map((c) => ({
          instanceId: c.instanceId,
          defId: c.defId,
          source: 'TRADE_ROW' as const,
        }));

      const fromDeck = state.market.marketDeck
        .filter((c) => {
          const cDef = CARDS[c.defId];
          return cDef.category === 'WEAPON' && cDef.cost <= maxCost;
        })
        .map((c) => ({
          instanceId: c.instanceId,
          defId: c.defId,
          source: 'MARKET_DECK' as const,
        }));

      const eligibleWeapons =
        fromTradeRow.length > 0 ? fromTradeRow : fromDeck;

      if (eligibleWeapons.length > 0) {
        state.pendingMilitaryCrateChoice = {
          playerId: player.id,
          eligibleWeapons,
        };
      }
    }
  }

  const entry: DawnScavengeOutcome = {
    playerId: player.id,
    allyName,
    isDailyVolunteer: isDuty,
    weaponName,
    wasArmed: assignment.attachedWeapon !== null || usedArmoryAutoArm,
    wasPaired,
    scavengeCardId: scavengeCard.defId,
    scavengeCardName: def.name,
    scavengeCardCategory: def.category,
    scavengeCardDescription: def.description,
    hazardCheckType: def.hazard?.checkType,
    outcome: outcomeType,
    scrapGained,
    towerHealed,
    cardGainedId,
    runnerFollowedHome,
    usedArmoryAutoArm,
    summary,
  };

  report?.scavengeOutcomes.push(entry);
  appendLog(state, `[Scavenge] ${player.name}: ${summary}`);
}

/** Resolve a paused Scout 2-card scavenge choice during DAWN. */
export function resolveScoutChoice(
  state: GameState,
  chosenScavengeInstanceId: string,
): GameState {
  if (state.phase !== 'DAWN' || !state.pendingScoutChoice) return state;

  const next = cloneState(state);
  const pending = next.pendingScoutChoice;
  if (!pending) return state;

  const chosen = pending.options.find(
    (c) => c.instanceId === chosenScavengeInstanceId,
  );
  if (!chosen) return state;

  const player = getPlayerById(next, pending.playerId);
  if (!player) return state;

  const assignment = player.scavengeZone.find(
    (a) => a.id === pending.assignmentId,
  );
  if (!assignment) return state;

  // Discard unchosen scout option(s).
  for (const option of pending.options) {
    if (option.instanceId !== chosen.instanceId) {
      next.scavengeDiscard.push(option);
    }
  }

  next.pendingScoutChoice = null;
  resolveScavengeOutcomeInPlace(next, player, assignment, chosen);
  continueDawnResolutionInPlace(next);
  return next;
}

/** Resolve a paused Military Crate weapon selection during DAWN. */
export function resolveMilitaryCrateChoice(
  state: GameState,
  weaponInstanceId: string,
): GameState {
  if (state.phase !== 'DAWN' || !state.pendingMilitaryCrateChoice) return state;

  const next = cloneState(state);
  const pending = next.pendingMilitaryCrateChoice;
  if (!pending) return state;

  const choice = pending.eligibleWeapons.find(
    (w) => w.instanceId === weaponInstanceId,
  );
  if (!choice) return state;

  const player = getPlayerById(next, pending.playerId);
  if (!player) return state;

  let claimed: CardInstance | undefined;
  if (choice.source === 'TRADE_ROW') {
    const idx = next.market.tradeRow.findIndex(
      (c) => c.instanceId === weaponInstanceId,
    );
    if (idx !== -1) {
      [claimed] = next.market.tradeRow.splice(idx, 1);
      refillTradeRow(next);
    }
  } else {
    const idx = next.market.marketDeck.findIndex(
      (c) => c.instanceId === weaponInstanceId,
    );
    if (idx !== -1) {
      [claimed] = next.market.marketDeck.splice(idx, 1);
    }
  }

  if (claimed) {
    player.discard.push(claimed);
    const weaponName = CARDS[claimed.defId].name;
    appendLog(
      next,
      `${player.name} claimed ${weaponName} from Military Crate into Discard.`,
    );
    const report = next.dawnReport?.playerReports.find(
      (r) => r.playerId === player.id,
    );
    const lastOutcome = report?.scavengeOutcomes[report.scavengeOutcomes.length - 1];
    if (lastOutcome && lastOutcome.scavengeCardId === 'military_crate') {
      lastOutcome.cardGainedId = claimed.defId;
    }
  }

  next.pendingMilitaryCrateChoice = null;
  continueDawnResolutionInPlace(next);
  return next;
}

/** Clear the Dawn summary modal payload once the UI dismisses it. */
export function dismissDawnReport(state: GameState): GameState {
  if (!state.dawnReport) return state;
  const next = cloneState(state);
  next.dawnReport = null;
  return next;
}

// ============================================================================
// Phase 2: DAY (Build & Scavenge)
// ============================================================================

/** Send a scavenging Survivor/Ally from hand to scavengeZone, optionally attaching 1 Weapon from hand. */
export function sendToScavenge(
  state: GameState,
  playerId: string,
  allyInstanceId: string,
  weaponInstanceId?: string,
): GameState {
  if (state.phase !== 'DAY') return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const allyIdx = player.hand.findIndex((c) => c.instanceId === allyInstanceId);
  if (allyIdx === -1) return state;

  const allyCard = player.hand[allyIdx];
  const allyDef = CARDS[allyCard.defId];
  if (!allyDef.canScavenge) return state;

  const scavengeEffect = allyDef.dayEffects.find((e) => e.type === 'SCAVENGE');
  if (!scavengeEffect || scavengeEffect.type !== 'SCAVENGE') return state;

  let attachedWeapon: CardInstance | null = null;
  if (weaponInstanceId) {
    if (weaponInstanceId === allyInstanceId) return state;
    const weaponIdx = player.hand.findIndex(
      (c) => c.instanceId === weaponInstanceId,
    );
    if (weaponIdx === -1) return state;
    const weaponCard = player.hand[weaponIdx];
    if (!CARDS[weaponCard.defId].canArmScavenge) return state;
    attachedWeapon = weaponCard;
  }

  // Remove ally and optional attached weapon from hand.
  player.hand = player.hand.filter(
    (c) =>
      c.instanceId !== allyInstanceId &&
      c.instanceId !== attachedWeapon?.instanceId,
  );

  const bonusScrap =
    (scavengeEffect.bonusScrapOnReturn ?? 0) +
    (attachedWeapon ? (CARDS[attachedWeapon.defId].scavengeBonusScrap ?? 0) : 0);

  const assignment: ScavengeAssignment = {
    id: allocateId(next, 'exped'),
    allyCard,
    attachedWeapon,
    flipCount: scavengeEffect.flipCount,
    bonusScrap,
  };
  player.scavengeZone.push(assignment);

  const deployedName = allyCard.isDutySurvivor
    ? 'Daily Volunteer'
    : allyDef.name;
  const weaponNote = attachedWeapon
    ? ` armed with ${CARDS[attachedWeapon.defId].name}`
    : ' (unarmed)';
  appendLog(
    next,
    `${player.name} sent ${deployedName} to Town to scavenge${weaponNote}.`,
  );

  return next;
}

/** Play a Day card (Repair, Barricade, Trap, Auto-Turret, Mechanic discount, Ration Pack, Salvage Kit). */
export function playDayCard(
  state: GameState,
  playerId: string,
  cardInstanceId: string,
  options: PlayDayCardOptions = {},
): GameState {
  if (state.phase !== 'DAY') return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const cardIdx = player.hand.findIndex((c) => c.instanceId === cardInstanceId);
  if (cardIdx === -1) return state;

  const card = player.hand[cardIdx];
  const cardDef = CARDS[card.defId];
  if (cardDef.timing === 'NIGHT' || cardDef.dayEffects.length === 0) {
    return state;
  }

  // Choose Day effect (skip SCAVENGE by default since sendToScavenge handles town runs).
  let effect =
    options.effectIndex !== undefined
      ? cardDef.dayEffects[options.effectIndex]
      : cardDef.dayEffects.find((e) => e.type !== 'SCAVENGE') ??
        cardDef.dayEffects[0];

  if (!effect || effect.type === 'SCAVENGE') return state;

  switch (effect.type) {
    case 'REPAIR_TOWER': {
      const originOwner = getEffectiveTowerOwner(next, player);
      if (!originOwner) return state;
      const targetPlayer = options.targetPlayerId
        ? getPlayerById(next, options.targetPlayerId)
        : originOwner;
      if (!targetPlayer || targetPlayer.tower.fallen) return state;
      if (effect.target === 'SELF_TOWER' && targetPlayer.id !== originOwner.id) {
        return state;
      }
      if (
        effect.target === 'SELF_OR_ADJACENT_TOWER' &&
        targetPlayer.id !== originOwner.id &&
        !areSeatsAdjacent(originOwner, targetPlayer)
      ) {
        return state;
      }

      player.hand.splice(cardIdx, 1);
      if (cardDef.lostOnPlay) {
        player.lost.push(card);
      } else if (!card.isDutySurvivor) {
        player.discard.push(card);
      }

      const before = targetPlayer.tower.hp;
      targetPlayer.tower.hp = Math.min(
        targetPlayer.tower.maxHp,
        targetPlayer.tower.hp + effect.amount,
      );
      const healed = targetPlayer.tower.hp - before;
      appendLog(
        next,
        `${player.name} played ${cardDef.name} to repair ${targetPlayer.name}'s Tower (+${healed} HP -> ${targetPlayer.tower.hp}/${targetPlayer.tower.maxHp} HP)${cardDef.lostOnPlay ? ' [LOST]' : ''}.`,
      );
      return next;
    }

    case 'ADD_BARRICADE': {
      const hostTowerOwner = getEffectiveTowerOwner(next, player);
      if (!hostTowerOwner) return state;
      player.hand.splice(cardIdx, 1);
      player.discard.push(card);
      hostTowerOwner.tower.barricadeHp += effect.amount;
      appendLog(
        next,
        `${player.name} built ${cardDef.name} on ${hostTowerOwner.name}'s Tower (+${effect.amount} Barricade HP -> ${hostTowerOwner.tower.barricadeHp} HP).`,
      );
      return next;
    }

    case 'PLACE_TRAP': {
      const hostTowerOwner = getEffectiveTowerOwner(next, player);
      if (!hostTowerOwner) return state;
      player.hand.splice(cardIdx, 1);
      // Hold card instance on trap if it may become LOST upon trigger (Claymore Mine); else discard immediately.
      const heldCard = effect.lostOnTrigger ? card : null;
      if (!heldCard) {
        player.discard.push(card);
      }
      hostTowerOwner.tower.placedTraps.push({
        instanceId: allocateId(next, 'trap'),
        cardDefId: card.defId,
        heldCard,
        damage: effect.damage,
        remainingTriggers: effect.triggers,
        lostOnTrigger: effect.lostOnTrigger,
        triggered: false,
      });
      appendLog(
        next,
        `${player.name} placed ${cardDef.name} in ${hostTowerOwner.name}'s lane (${effect.damage} DMG x ${effect.triggers} trigger(s)).`,
      );
      return next;
    }

    case 'INSTALL_PERMANENT_DEFENSE': {
      const hostTowerOwner = getEffectiveTowerOwner(next, player);
      if (!hostTowerOwner) return state;
      player.hand.splice(cardIdx, 1);
      hostTowerOwner.tower.permanentDefenses.push({
        instanceId: allocateId(next, 'def'),
        cardDefId: card.defId,
        card,
        damagePerNight: effect.damagePerNight,
      });
      appendLog(
        next,
        `${player.name} permanently installed ${cardDef.name} on ${hostTowerOwner.name}'s Tower (${effect.damagePerNight} DMG every Night).`,
      );
      return next;
    }

    case 'REDUCE_UPGRADE_COST': {
      player.hand.splice(cardIdx, 1);
      player.discard.push(card);
      player.nextUpgradeCostReductionToday += effect.amount;
      appendLog(
        next,
        `${player.name} used ${cardDef.name} — next upgrade cost today reduced by ${effect.amount} Scrap.`,
      );
      return next;
    }

    case 'DRAW_CARDS': {
      player.hand.splice(cardIdx, 1);
      if (cardDef.lostOnPlay) {
        player.lost.push(card);
      } else {
        player.discard.push(card);
      }
      appendLog(
        next,
        `${player.name} used ${cardDef.name} to draw ${effect.count} cards${cardDef.lostOnPlay ? ' [LOST]' : ''}.`,
      );
      drawCardsForPlayer(next, player, effect.count);
      return next;
    }

    case 'SALVAGE_STARTER': {
      player.hand.splice(cardIdx, 1);
      player.discard.push(card);
      player.scrap += effect.scrapGain;

      let culledName: string | null = null;
      if (options.cullCardInstanceId) {
        const handCullIdx = player.hand.findIndex(
          (c) =>
            c.instanceId === options.cullCardInstanceId &&
            CARDS[c.defId].isStarter &&
            !c.isDutySurvivor,
        );
        if (handCullIdx !== -1) {
          const [culled] = player.hand.splice(handCullIdx, 1);
          player.lost.push(culled);
          culledName = CARDS[culled.defId].name;
        } else {
          const discardCullIdx = player.discard.findIndex(
            (c) =>
              c.instanceId === options.cullCardInstanceId &&
              CARDS[c.defId].isStarter,
          );
          if (discardCullIdx !== -1) {
            const [culled] = player.discard.splice(discardCullIdx, 1);
            player.lost.push(culled);
            culledName = CARDS[culled.defId].name;
          }
        }
      }

      const cullNote = culledName
        ? ` and permanently removed ${culledName} from game`
        : '';
      appendLog(
        next,
        `${player.name} played ${cardDef.name} (+${effect.scrapGain} Scrap${cullNote}).`,
      );
      return next;
    }

    default:
      return state;
  }
}

/** Calculate effective Scrap cost of a Market/Staple card (respecting Workshop discount). */
export function getEffectiveCardCost(state: GameState, cardId: CardId): number {
  const def = CARDS[cardId];
  const isTrapOrBarricade =
    def.category === 'TRAP' || def.category === 'BARRICADE';
  if (isTrapOrBarricade && hasCompoundBuilding(state, 'workshop')) {
    return Math.max(1, def.cost - 1);
  }
  return def.cost;
}

/** Buy an Always-Available Day Market Staple (Survivor or Reinforced Barricade) into Discard. */
export function buyStapleCard(
  state: GameState,
  playerId: string,
  cardId: CardId,
): GameState {
  if (state.phase !== 'DAY') return state;
  if (!STAPLE_CARD_IDS.includes(cardId)) return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const cost = getEffectiveCardCost(next, cardId);
  if (player.scrap < cost) return state;

  player.scrap -= cost;
  const purchased = createCardInstance(next, cardId);
  player.discard.push(purchased);

  appendLog(
    next,
    `${player.name} bought Staple ${CARDS[cardId].name} for ${cost} Scrap (added to Discard).`,
  );
  return next;
}

/** Buy a face-up card from the Rotating Trade Row into Discard and refill the slot. */
export function buyMarketCard(
  state: GameState,
  playerId: string,
  tradeRowInstanceId: string,
): GameState {
  if (state.phase !== 'DAY') return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const rowIdx = next.market.tradeRow.findIndex(
    (c) => c.instanceId === tradeRowInstanceId,
  );
  if (rowIdx === -1) return state;

  const card = next.market.tradeRow[rowIdx];
  const cost = getEffectiveCardCost(next, card.defId);
  if (player.scrap < cost) return state;

  player.scrap -= cost;
  next.market.tradeRow.splice(rowIdx, 1);
  player.discard.push(card);
  refillTradeRow(next);

  appendLog(
    next,
    `${player.name} bought ${CARDS[card.defId].name} from Trade Row for ${cost} Scrap (added to Discard).`,
  );
  return next;
}

/** Use the Shared Workshop's once-per-Day free Trade Row swap. */
export function workshopSwapTradeRow(
  state: GameState,
  playerId: string,
  tradeRowInstanceId: string,
): GameState {
  if (state.phase !== 'DAY') return state;
  if (!hasCompoundBuilding(state, 'workshop')) return state;
  if (state.market.workshopSwapUsedToday) return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const rowIdx = next.market.tradeRow.findIndex(
    (c) => c.instanceId === tradeRowInstanceId,
  );
  if (rowIdx === -1) return state;

  const [swappedOut] = next.market.tradeRow.splice(rowIdx, 1);
  next.market.marketDeck.push(swappedOut);
  refillTradeRow(next);
  next.market.workshopSwapUsedToday = true;

  appendLog(
    next,
    `${player.name} used Workshop free swap to cycle ${CARDS[swappedOut.defId].name} out of the Trade Row.`,
  );
  return next;
}

/** Build an individual Tower Upgrade (max 3 per Tower). */
export function buildTowerUpgrade(
  state: GameState,
  playerId: string,
  upgradeId: TowerUpgradeId,
): GameState {
  if (state.phase !== 'DAY') return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player || player.tower.fallen) return state;
  if (player.tower.upgrades.length >= MAX_TOWER_UPGRADES) return state;
  if (player.tower.upgrades.includes(upgradeId)) return state;

  const def = TOWER_UPGRADES[upgradeId];
  const cost = Math.max(0, def.cost - player.nextUpgradeCostReductionToday);
  if (player.scrap < cost) return state;

  player.scrap -= cost;
  player.nextUpgradeCostReductionToday = 0;
  player.tower.upgrades.push(upgradeId);

  if (def.effect.type === 'MAX_HP_AND_HEAL') {
    player.tower.maxHp += def.effect.maxHpBonus;
    player.tower.hp = Math.min(
      player.tower.maxHp,
      player.tower.hp + def.effect.healAmount,
    );
  }

  appendLog(
    next,
    `${player.name} built Tower Upgrade: ${def.name} for ${cost} Scrap (${player.tower.upgrades.length}/${MAX_TOWER_UPGRADES} slots).`,
  );
  return next;
}

/** Contribute personal Scrap into the Shared Compound Scrap Pool during DAY. */
export function contributeToCompoundPool(
  state: GameState,
  playerId: string,
  amount: number,
): GameState {
  if (state.phase !== 'DAY' || amount <= 0) return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const actual = Math.min(player.scrap, Math.floor(amount));
  if (actual <= 0) return state;

  player.scrap -= actual;
  next.compound.sharedScrapPool += actual;
  next.compound.poolContributions[player.id] =
    (next.compound.poolContributions[player.id] ?? 0) + actual;

  appendLog(
    next,
    `${player.name} contributed ${actual} Scrap to the Compound Pool (Pool: ${next.compound.sharedScrapPool} Scrap).`,
  );
  return next;
}

/** Withdraw previously contributed Scrap back from the Shared Compound Scrap Pool during DAY. */
export function withdrawFromCompoundPool(
  state: GameState,
  playerId: string,
  amount: number,
): GameState {
  if (state.phase !== 'DAY' || amount <= 0) return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const contributed = next.compound.poolContributions[player.id] ?? 0;
  const actual = Math.min(
    contributed,
    next.compound.sharedScrapPool,
    Math.floor(amount),
  );
  if (actual <= 0) return state;

  player.scrap += actual;
  next.compound.sharedScrapPool -= actual;
  next.compound.poolContributions[player.id] = contributed - actual;

  appendLog(
    next,
    `${player.name} withdrew ${actual} Scrap from the Compound Pool (Pool: ${next.compound.sharedScrapPool} Scrap).`,
  );
  return next;
}

/**
 * Build a Shared Compound Building.
 * Cost = baseCost + 2 * (startingPlayerCount - 1) minus optional Mechanic reduction.
 * Uses explicit contributions if supplied, otherwise draws from sharedScrapPool first
 * and covers any remaining cost from the buyer's personal Scrap.
 */
export function buildCompoundBuilding(
  state: GameState,
  playerId: string,
  buildingId: CompoundBuildingId,
  contributions?: Record<string, number>,
): GameState {
  if (state.phase !== 'DAY') return state;
  if (hasCompoundBuilding(state, buildingId)) return state;

  const next = cloneState(state);
  const buyer = getPlayerById(next, playerId);
  if (!buyer) return state;

  const def = COMPOUND_BUILDINGS[buildingId];
  const scaledCost = getCompoundBuildingCost(def, next.startingPlayerCount);
  const cost = Math.max(0, scaledCost - buyer.nextUpgradeCostReductionToday);

  if (contributions && Object.keys(contributions).length > 0) {
    let totalContributed = 0;
    for (const [contribPlayerId, amount] of Object.entries(contributions)) {
      if (amount < 0) return state;
      const contributor = getPlayerById(next, contribPlayerId);
      if (!contributor || contributor.scrap < amount) return state;
      totalContributed += amount;
    }
    if (totalContributed !== cost) return state;

    for (const [contribPlayerId, amount] of Object.entries(contributions)) {
      const contributor = getPlayerById(next, contribPlayerId)!;
      contributor.scrap -= amount;
    }
  } else {
    const availableTotal = next.compound.sharedScrapPool + buyer.scrap;
    if (availableTotal < cost) return state;

    const fromPool = Math.min(next.compound.sharedScrapPool, cost);
    const fromBuyer = cost - fromPool;

    next.compound.sharedScrapPool -= fromPool;
    buyer.scrap -= fromBuyer;

    // Proportionally/sequentially reduce tracked withdrawable contributions when pool is spent.
    if (fromPool > 0) {
      let remainingToDeduct = fromPool;
      for (const id of Object.keys(next.compound.poolContributions)) {
        if (remainingToDeduct <= 0) break;
        const held = next.compound.poolContributions[id] ?? 0;
        const take = Math.min(held, remainingToDeduct);
        next.compound.poolContributions[id] = held - take;
        remainingToDeduct -= take;
      }
    }
  }

  buyer.nextUpgradeCostReductionToday = 0;
  next.compound.buildings.push(buildingId);

  appendLog(
    next,
    `Shared Compound Building constructed: ${def.name} for ${cost} Scrap!`,
  );

  // Radio Dish immediately reveals the Night 10 Apex(es) and peeks the top Scavenge card.
  if (buildingId === 'radio_dish') {
    next.compound.apexRevealed = true;
    refreshRadioDishPeek(next);
    const apexNames = next.activeApexIds
      .map((id) => ZOMBIES[id].name)
      .join(', ');
    appendLog(
      next,
      `Radio Dish online! Detected incoming Night 10 Apex threat(s): ${apexNames}.`,
    );
  }

  return next;
}

// ============================================================================
// Phase 3: DUSK (Wave Reveal & Surge Assignment)
// ============================================================================

/** End DAY phase and trigger DUSK wave reveal. */
export function endDay(state: GameState): GameState {
  if (state.phase !== 'DAY') return state;

  const next = cloneState(state);
  next.dawnReport = null;
  next.phase = 'DUSK';
  next.pendingSurgeZombies = [];

  const wave = getWaveForNight(next.round);
  appendLog(
    next,
    `--- Night ${next.round} DUSK: ${wave.name} ---`,
  );

  const spawnedForDuskAbilities: { owner: PlayerState; zombie: ZombieInstance }[] =
    [];

  const activePlayers = next.players.filter((p) => !p.tower.fallen);

  // 1. Spawn zombies per Night 1-10 wave table into each active Tower's lane.
  for (const player of activePlayers) {
    const drawnNames: string[] = [];

    if (wave.guaranteedSpawns && wave.guaranteedSpawns.length > 0) {
      for (const zId of wave.guaranteedSpawns) {
        const tier = ZOMBIES[zId].tier;
        if (tier === 1 || tier === 2 || tier === 3) {
          const deckKey =
            tier === 1 ? 'tier1' : tier === 2 ? 'tier2' : 'tier3';
          const deckIdx = next.zombieDecks[deckKey].indexOf(zId);
          if (deckIdx !== -1) {
            next.zombieDecks[deckKey].splice(deckIdx, 1);
          }
        }
        const z = createZombieInstance(next, zId);
        player.tower.lane.push(z);
        spawnedForDuskAbilities.push({ owner: player, zombie: z });
        drawnNames.push(ZOMBIES[z.defId].name);
      }
    }

    for (let i = 0; i < wave.drawsPerTower.tier1; i += 1) {
      const z = createZombieInstance(next, drawZombieIdFromTier(next, 1));
      player.tower.lane.push(z);
      spawnedForDuskAbilities.push({ owner: player, zombie: z });
      drawnNames.push(ZOMBIES[z.defId].name);
    }
    for (let i = 0; i < wave.drawsPerTower.tier2; i += 1) {
      const z = createZombieInstance(next, drawZombieIdFromTier(next, 2));
      player.tower.lane.push(z);
      spawnedForDuskAbilities.push({ owner: player, zombie: z });
      drawnNames.push(ZOMBIES[z.defId].name);
    }
    for (let i = 0; i < wave.drawsPerTower.tier3; i += 1) {
      const z = createZombieInstance(next, drawZombieIdFromTier(next, 3));
      player.tower.lane.push(z);
      spawnedForDuskAbilities.push({ owner: player, zombie: z });
      drawnNames.push(ZOMBIES[z.defId].name);
    }

    if (drawnNames.length > 0) {
      appendLog(
        next,
        `Wave spawned in ${player.name}'s lane: ${drawnNames.join(', ')}.`,
      );
    }
  }

  // 2. Spawn pending "Followed Home" Runners into the affected player's lane (or nearest active).
  for (const player of next.players) {
    if (player.tower.pendingDuskRunners <= 0) continue;
    const count = player.tower.pendingDuskRunners;
    player.tower.pendingDuskRunners = 0;

    const target = player.tower.fallen
      ? findNearestActivePlayer(next, player)
      : player;
    if (!target) continue;

    for (let i = 0; i < count; i += 1) {
      const runner = createZombieInstance(next, 'runner');
      target.tower.lane.push(runner);
    }
    appendLog(
      next,
      `Followed Home! ${count} Runner(s) ambushed ${target.name}'s lane at Dusk.`,
    );
  }

  // 3. Night 10: Reveal Active Apex Boss(es).
  // In MP with 2+ active Towers, queue Apexes into pendingSurgeZombies for team lane assignment.
  if (wave.spawnApex && activePlayers.length > 0) {
    next.compound.apexRevealed = true;
    if (next.mode === 'MULTIPLAYER' && activePlayers.length > 1) {
      for (const apexId of next.activeApexIds) {
        const apex = createZombieInstance(next, apexId);
        next.pendingSurgeZombies.push(apex);
        appendLog(
          next,
          `APEX INCOMING! ${ZOMBIES[apexId].name} (${apex.maxHp} HP, ${apex.damage} DMG) awaits team lane assignment!`,
        );
      }
    } else {
      next.activeApexIds.forEach((apexId, index) => {
        const targetPlayer = activePlayers[index % activePlayers.length];
        const apex = createZombieInstance(next, apexId);
        targetPlayer.tower.lane.push(apex);
        spawnedForDuskAbilities.push({ owner: targetPlayer, zombie: apex });
        appendLog(
          next,
          `APEX ARRIVAL! ${ZOMBIES[apexId].name} (${apex.maxHp} HP, ${apex.damage} DMG) descended upon ${targetPlayer.name}'s lane!`,
        );
      });
    }
  }

  // 4. Trigger Dusk abilities for newly spawned wave & Apex zombies.
  for (const { owner, zombie } of spawnedForDuskAbilities) {
    triggerZombieDuskAbilityInPlace(next, owner, zombie);
  }

  // Check if Dusk abilities (e.g. Acid Matriarch) caused the last Tower to fall.
  if (next.players.every((p) => p.tower.fallen)) {
    next.phase = 'GAME_OVER';
    next.outcome = 'DEFEAT';
    appendLog(next, 'DEFEAT — All Towers fell during Dusk.');
    return next;
  }

  // 5. In Multiplayer, draw MP Surge zombies into pendingSurgeZombies for team lane assignment.
  if (next.mode === 'MULTIPLAYER' && activePlayers.length > 0) {
    const surgeDraws = getMpSurgeDraws(next.round, next.startingPlayerCount);
    const surgeNames: string[] = [];

    for (let i = 0; i < surgeDraws.tier1; i += 1) {
      const z = createZombieInstance(next, drawZombieIdFromTier(next, 1));
      next.pendingSurgeZombies.push(z);
      surgeNames.push(ZOMBIES[z.defId].name);
    }
    for (let i = 0; i < surgeDraws.tier2; i += 1) {
      const z = createZombieInstance(next, drawZombieIdFromTier(next, 2));
      next.pendingSurgeZombies.push(z);
      surgeNames.push(ZOMBIES[z.defId].name);
    }
    for (let i = 0; i < surgeDraws.tier3; i += 1) {
      const z = createZombieInstance(next, drawZombieIdFromTier(next, 3));
      next.pendingSurgeZombies.push(z);
      surgeNames.push(ZOMBIES[z.defId].name);
    }

    if (surgeNames.length > 0) {
      appendLog(
        next,
        `MP Surge drawn (${surgeNames.join(', ')}) — team must assign each Surge zombie to an active lane.`,
      );
    }
  }

  // If no Surge/Apex zombies await assignment (Solo or 0 surge), transition directly to NIGHT.
  if (next.pendingSurgeZombies.length === 0) {
    next.phase = 'NIGHT';
    appendLog(next, `Night ${next.round} — Combat phase begins!`);
  }

  return next;
}

/** Assign one pending MP Surge or Night 10 Apex zombie to an active Tower's lane during DUSK. */
export function assignSurgeZombie(
  state: GameState,
  zombieInstanceId: string,
  targetPlayerId: string,
): GameState {
  if (state.phase !== 'DUSK') return state;

  const next = cloneState(state);
  const idx = next.pendingSurgeZombies.findIndex(
    (z) => z.instanceId === zombieInstanceId,
  );
  if (idx === -1) return state;

  const targetPlayer = getPlayerById(next, targetPlayerId);
  if (!targetPlayer || targetPlayer.tower.fallen) return state;

  const [zombie] = next.pendingSurgeZombies.splice(idx, 1);
  targetPlayer.tower.lane.push(zombie);
  const isApex = ZOMBIES[zombie.defId].tier === 'APEX';
  appendLog(
    next,
    `${isApex ? 'APEX ASSIGNED' : 'MP Surge assigned'}: ${ZOMBIES[zombie.defId].name} entered ${targetPlayer.name}'s lane.`,
  );

  // Trigger Dusk ability of the assigned Surge/Apex zombie (e.g. Screamer, Broodmother, Acid Matriarch).
  triggerZombieDuskAbilityInPlace(next, targetPlayer, zombie);

  if (next.players.every((p) => p.tower.fallen)) {
    next.phase = 'GAME_OVER';
    next.outcome = 'DEFEAT';
    appendLog(next, 'DEFEAT — All Towers fell during Dusk.');
    return next;
  }

  if (next.pendingSurgeZombies.length === 0) {
    next.phase = 'NIGHT';
    appendLog(next, `Night ${next.round} — Combat phase begins!`);
  }

  return next;
}

/** Execute a zombie's Dusk ability (Alert, Broodmother, Howler, Alpha Stalker, Acid Matriarch, Mimic, Packmaster). */
function triggerZombieDuskAbilityInPlace(
  state: GameState,
  owner: PlayerState,
  zombie: ZombieInstance,
): void {
  const def = ZOMBIES[zombie.defId];
  const effect = def.duskEffect;
  if (!effect) return;

  switch (effect.type) {
    case 'DRAW_ZOMBIES_IN_LANE': {
      const spawnedNames: string[] = [];
      for (let i = 0; i < effect.count; i += 1) {
        const z = createZombieInstance(
          state,
          drawZombieIdFromTier(state, effect.tier),
        );
        owner.tower.lane.push(z);
        spawnedNames.push(ZOMBIES[z.defId].name);
      }
      appendLog(
        state,
        `${def.name}'s Dusk ability summoned ${spawnedNames.join(', ')} into ${owner.name}'s lane!`,
      );
      break;
    }

    case 'ALL_TOWERS_DRAW_ZOMBIES': {
      for (const player of state.players) {
        if (player.tower.fallen) continue;
        const spawnedNames: string[] = [];
        for (let i = 0; i < effect.count; i += 1) {
          const z = createZombieInstance(
            state,
            drawZombieIdFromTier(state, effect.tier),
          );
          player.tower.lane.push(z);
          spawnedNames.push(ZOMBIES[z.defId].name);
        }
        appendLog(
          state,
          `${def.name}'s howl drew ${spawnedNames.join(', ')} into ${player.name}'s lane!`,
        );
      }
      break;
    }

    case 'SPAWN_SPECIFIC_ZOMBIES_IN_LANE': {
      for (let i = 0; i < effect.count; i += 1) {
        owner.tower.lane.push(createZombieInstance(state, effect.zombieId));
      }
      appendLog(
        state,
        `${def.name}'s Dusk ability summoned ${effect.count}x ${ZOMBIES[effect.zombieId].name} into ${owner.name}'s lane!`,
      );
      break;
    }

    case 'DEFENDER_DISCARD_RANDOM': {
      const discardedNames: string[] = [];
      for (let i = 0; i < effect.count; i += 1) {
        if (owner.hand.length === 0) break;
        const randIdx = Math.floor(Math.random() * owner.hand.length);
        const [discarded] = owner.hand.splice(randIdx, 1);
        owner.discard.push(discarded);
        discardedNames.push(CARDS[discarded.defId].name);
      }
      appendLog(
        state,
        `${def.name}'s Dusk ambush forced ${owner.name} to randomly discard: ${discardedNames.join(', ') || 'nothing'}.`,
      );
      break;
    }

    case 'DESTROY_PERMANENT_DEFENSE_OR_DAMAGE_TOWER': {
      if (owner.tower.permanentDefenses.length > 0) {
        const [destroyed] = owner.tower.permanentDefenses.splice(0, 1);
        owner.lost.push(destroyed.card);
        appendLog(
          state,
          `${def.name} dissolved ${owner.name}'s permanent ${CARDS[destroyed.cardDefId].name}!`,
        );
      } else {
        applyDamageToTower(state, owner, effect.fallbackDamage, {
          bypassBarricade: true,
          sourceName: `${def.name} (Dusk Acid)`,
        });
      }
      break;
    }

    case 'MIMIC_REVEAL_DECK': {
      // Ensure top cards exist by reshuffling discard if needed.
      if (owner.deck.length < effect.revealCount && owner.discard.length > 0) {
        owner.deck.push(...shuffle(owner.discard));
        owner.discard = [];
      }
      const revealed = owner.deck.slice(0, effect.revealCount);
      const allyMatches = revealed.filter(
        (c) => CARDS[c.defId].category === 'ALLY',
      ).length;
      const hpBonus = allyMatches * effect.hpPerAlly;
      const dmgBonus = allyMatches * effect.damagePerAlly;

      zombie.maxHp += hpBonus;
      zombie.currentHp += hpBonus;
      zombie.damage += dmgBonus;

      const revealedNames =
        revealed.map((c) => CARDS[c.defId].name).join(', ') || 'none';
      appendLog(
        state,
        `${def.name} revealed top ${revealed.length} card(s) of ${owner.name}'s deck (${revealedNames}) — gained +${hpBonus} HP & +${dmgBonus} DMG (now ${zombie.currentHp} HP / ${zombie.damage} DMG)!`,
      );
      break;
    }
  }
}

// ============================================================================
// Phase 4 End: End Night / Resolve Horde Strike -> Transition to DAWN
// ============================================================================

/** End NIGHT phase: resolve Horde Strike, check win/loss, increment round, and run DAWN. */
export function endNight(state: GameState): GameState {
  if (state.phase !== 'NIGHT') return state;

  const next = cloneState(state);
  resolveHordeStrikeInPlace(next);

  if (next.phase === 'GAME_OVER') {
    return next;
  }

  next.round += 1;
  beginDawnInPlace(next);
  return next;
}
