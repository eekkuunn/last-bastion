import { CARDS } from '../data/cards';
import { FLARE_SHELL_COST } from '../data/upgrades';
import { ZOMBIES } from '../data/zombies';
import type {
  CardInstance,
  GameState,
  PlayNightCardOptions,
  PlayerState,
  ZombieInstance,
} from './types';
import {
  appendLog,
  areSeatsAdjacent,
  cloneState,
  drawCardsForPlayer,
  findNearestActivePlayer,
  getEffectiveTowerOwner,
  getPlayerById,
  hasCompoundBuilding,
  hasTowerUpgrade,
  isHealingBlocked,
  validateLaneTargeting,
} from './utils';

interface ZombieDamageOptions {
  ignoresArmor?: boolean;
  sourceName: string;
}

interface TowerDamageOptions {
  bypassBarricade?: boolean;
  doubleBarricadeDamage?: boolean;
  breach?: boolean;
  sourceName: string;
}

/**
 * Handle a Tower falling to <= 0 HP:
 * - Mark Tower fallen, clear defenses/traps
 * - Spill surviving lane zombies to nearest adjacent active Tower
 * - Player evacuates and retains their deck
 */
export function handleTowerFallen(
  state: GameState,
  fallenPlayer: PlayerState,
): void {
  if (fallenPlayer.tower.fallen) return;

  fallenPlayer.tower.fallen = true;
  fallenPlayer.tower.hp = 0;
  fallenPlayer.tower.barricadeHp = 0;
  fallenPlayer.tower.damagePrevention = 0;

  // Return any untriggered held trap cards (e.g. Claymore Mine) to discard.
  for (const trap of fallenPlayer.tower.placedTraps) {
    if (trap.heldCard) {
      fallenPlayer.discard.push(trap.heldCard);
    }
  }
  fallenPlayer.tower.placedTraps = [];

  // Destroyed permanent defenses are permanently lost.
  for (const defense of fallenPlayer.tower.permanentDefenses) {
    fallenPlayer.lost.push(defense.card);
  }
  fallenPlayer.tower.permanentDefenses = [];

  const spillTarget = findNearestActivePlayer(state, fallenPlayer);
  fallenPlayer.tower.hostPlayerId = spillTarget?.id ?? null;

  // Relocate any previously evacuated teammates who were stationed on this Tower.
  for (const p of state.players) {
    if (p.tower.fallen && p.tower.hostPlayerId === fallenPlayer.id) {
      p.tower.hostPlayerId = spillTarget?.id ?? null;
    }
  }

  appendLog(
    state,
    `TOWER FALLEN! ${fallenPlayer.name}'s Tower collapsed.${
      spillTarget
        ? ` ${fallenPlayer.name} evacuated to ${spillTarget.name}'s Tower with their deck.`
        : ''
    }`,
  );

  const survivors = fallenPlayer.tower.lane.filter((z) => z.currentHp > 0);
  fallenPlayer.tower.lane = [];

  if (survivors.length > 0 && spillTarget) {
    spillTarget.tower.lane.push(...survivors);
    const names = survivors.map((z) => ZOMBIES[z.defId].name).join(', ');
    appendLog(
      state,
      `${survivors.length} surviving zombie(s) (${names}) spilled into ${spillTarget.name}'s lane!`,
    );
  }
}

/**
 * Apply damage to a Tower, respecting Barricades, Acid bypass, Siegebreaker 2x Barricade damage,
 * Breach/Relentless Barricade destruction, Field Medic damage prevention, and Plaguebearer block.
 */
export function applyDamageToTower(
  state: GameState,
  targetPlayer: PlayerState,
  rawAmount: number,
  options: TowerDamageOptions,
): void {
  const tower = targetPlayer.tower;
  if (tower.fallen || rawAmount <= 0) return;

  let overflow = rawAmount;

  if (!options.bypassBarricade && tower.barricadeHp > 0) {
    if (options.doubleBarricadeDamage) {
      const barricadeDamage = rawAmount * 2;
      const absorbedBarricade = Math.min(tower.barricadeHp, barricadeDamage);
      tower.barricadeHp -= absorbedBarricade;
      const attackConsumed = Math.min(rawAmount, Math.ceil(absorbedBarricade / 2));
      overflow = Math.max(0, rawAmount - attackConsumed);
      appendLog(
        state,
        `${options.sourceName} deals double barricade damage (${absorbedBarricade}) to ${targetPlayer.name}'s Barricade (${tower.barricadeHp} remaining).`,
      );
    } else {
      const absorbed = Math.min(tower.barricadeHp, rawAmount);
      tower.barricadeHp -= absorbed;
      overflow = rawAmount - absorbed;
      appendLog(
        state,
        `${targetPlayer.name}'s Barricade absorbed ${absorbed} DMG from ${options.sourceName} (${tower.barricadeHp} remaining).`,
      );
    }
  } else if (options.bypassBarricade && tower.barricadeHp > 0) {
    appendLog(
      state,
      `${options.sourceName} bypasses ${targetPlayer.name}'s Barricade!`,
    );
  }

  if (options.breach && tower.barricadeHp > 0) {
    tower.barricadeHp = 0;
    appendLog(
      state,
      `${options.sourceName} triggers Breach and destroys ${targetPlayer.name}'s remaining Barricade!`,
    );
  }

  if (overflow > 0 && tower.damagePrevention > 0) {
    if (isHealingBlocked(state)) {
      appendLog(
        state,
        `Plaguebearer blocks ${targetPlayer.name}'s damage prevention!`,
      );
    } else {
      const prevented = Math.min(tower.damagePrevention, overflow);
      tower.damagePrevention -= prevented;
      overflow -= prevented;
      appendLog(
        state,
        `${targetPlayer.name} prevented ${prevented} Tower DMG (${tower.damagePrevention} prevention remaining).`,
      );
    }
  }

  if (overflow > 0) {
    tower.hp = Math.max(0, tower.hp - overflow);
    appendLog(
      state,
      `${options.sourceName} dealt ${overflow} DMG to ${targetPlayer.name}'s Tower (${tower.hp}/${tower.maxHp} HP).`,
    );
    if (tower.hp <= 0) {
      handleTowerFallen(state, targetPlayer);
    }
  }
}

/**
 * Deal damage to a specific zombie in a lane, accounting for Armor, armor ignore/strip,
 * kills, and Volatile on-death splash damage.
 */
export function applyDamageToZombie(
  state: GameState,
  laneOwner: PlayerState,
  zombieInstanceId: string,
  rawDamage: number,
  options: ZombieDamageOptions,
): { dealt: number; killed: boolean } {
  const index = laneOwner.tower.lane.findIndex(
    (z) => z.instanceId === zombieInstanceId,
  );
  if (index === -1) return { dealt: 0, killed: false };

  const zombie = laneOwner.tower.lane[index];
  if (zombie.currentHp <= 0) return { dealt: 0, killed: false };

  const def = ZOMBIES[zombie.defId];
  const effectiveArmor =
    options.ignoresArmor || zombie.armorStripped ? 0 : zombie.armor;
  const dealt = Math.max(0, rawDamage - effectiveArmor);

  zombie.currentHp = Math.max(0, zombie.currentHp - dealt);

  const armorNote =
    effectiveArmor > 0 ? ` (${effectiveArmor} blocked by Armor)` : '';
  appendLog(
    state,
    `${options.sourceName} hit ${def.name} in ${laneOwner.name}'s lane for ${dealt} DMG${armorNote} (${zombie.currentHp}/${zombie.maxHp} HP).`,
  );

  if (zombie.currentHp > 0) {
    return { dealt, killed: false };
  }

  // Zombie killed — remove from lane before triggering Volatile death effects.
  laneOwner.tower.lane.splice(index, 1);
  appendLog(state, `${def.name} in ${laneOwner.name}'s lane was killed!`);

  if (def.deathEffect?.type === 'VOLATILE') {
    const { laneDamage, towerDamage } = def.deathEffect;
    appendLog(
      state,
      `${def.name}'s Volatile explosion triggers! (${laneDamage} lane DMG, ${towerDamage} Tower DMG)`,
    );

    if (laneDamage > 0) {
      const otherIds = laneOwner.tower.lane
        .filter((z) => z.currentHp > 0)
        .map((z) => z.instanceId);
      for (const otherId of otherIds) {
        applyDamageToZombie(state, laneOwner, otherId, laneDamage, {
          sourceName: `${def.name} (Volatile)`,
        });
      }
    }

    if (towerDamage > 0 && !laneOwner.tower.fallen) {
      applyDamageToTower(state, laneOwner, towerDamage, {
        bypassBarricade: true,
        sourceName: `${def.name} (Volatile)`,
      });
    }
  }

  return { dealt, killed: true };
}

/**
 * Play a Night card from a player's hand during the NIGHT phase.
 * Returns a new immutable GameState.
 */
export function playNightCard(
  state: GameState,
  playerId: string,
  cardInstanceId: string,
  options: PlayNightCardOptions = {},
): GameState {
  if (state.phase !== 'NIGHT') return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  if (!player) return state;

  const cardIdx = player.hand.findIndex((c) => c.instanceId === cardInstanceId);
  if (cardIdx === -1) return state;

  const card = player.hand[cardIdx];
  const cardDef = CARDS[card.defId];

  if (cardDef.timing === 'DAY' || cardDef.nightEffects.length === 0) {
    return state;
  }

  const effectIdx = options.effectIndex ?? 0;
  const effect = cardDef.nightEffects[effectIdx];
  if (!effect) return state;

  // Validate and consume optional inline boost cards (Survivor +1 / Sharpshooter +3) for Weapons.
  const inlineBoostCards: CardInstance[] = [];
  let inlineBoostDamage = 0;

  if (cardDef.category === 'WEAPON' && options.boostCardInstanceIds?.length) {
    for (const boostId of options.boostCardInstanceIds) {
      if (boostId === cardInstanceId) continue;
      const bCard = player.hand.find((c) => c.instanceId === boostId);
      if (!bCard) return state;
      const boostEffect = CARDS[bCard.defId].nightEffects.find(
        (e) => e.type === 'BOOST_WEAPON',
      );
      if (!boostEffect || boostEffect.type !== 'BOOST_WEAPON') return state;
      inlineBoostCards.push(bCard);
      inlineBoostDamage += boostEffect.bonusDamage;
    }
  }

  const isWeapon = cardDef.category === 'WEAPON';
  const sniperNestActive = isWeapon && hasTowerUpgrade(player, 'sniper_nest');
  const weaponBonus = isWeapon
    ? player.pendingWeaponBoost + inlineBoostDamage + (sniperNestActive ? 1 : 0)
    : 0;

  // Resolve target player & validate targeting where applicable.
  const targetPlayer = options.targetPlayerId
    ? getPlayerById(next, options.targetPlayerId)
    : player.tower.fallen
      ? findNearestActivePlayer(next, player) ?? undefined
      : player;

  switch (effect.type) {
    case 'BOOST_WEAPON': {
      player.hand.splice(cardIdx, 1);
      player.discard.push(card);
      player.pendingWeaponBoost += effect.bonusDamage;
      appendLog(
        next,
        `${player.name} played ${cardDef.name} to boost their next Weapon this Night by +${effect.bonusDamage} DMG (total queued boost: +${player.pendingWeaponBoost}).`,
      );
      return next;
    }

    case 'DEAL_DAMAGE': {
      if (!targetPlayer) return state;
      const targetZombie = options.targetZombieInstanceId
        ? targetPlayer.tower.lane.find(
            (z) => z.instanceId === options.targetZombieInstanceId,
          )
        : targetPlayer.tower.lane[0];
      if (!targetZombie) return state;

      const baseRange: 'OWN' | 'OWN_OR_ADJACENT' | 'ANY' =
        effect.target === 'ANY_LANE_SINGLE'
          ? 'ANY'
          : effect.target === 'OWN_OR_ADJACENT_LANE_SINGLE' || sniperNestActive
            ? 'OWN_OR_ADJACENT'
            : 'OWN';

      const check = validateLaneTargeting(
        next,
        player,
        targetPlayer,
        baseRange,
        targetZombie,
      );
      if (!check.valid) return state;

      // Consume played card & any inline boost cards.
      removeCardFromHandToPile(player, card.instanceId, Boolean(cardDef.lostOnPlay));
      for (const bCard of inlineBoostCards) {
        removeCardFromHandToPile(player, bCard.instanceId, false);
        appendLog(
          next,
          `${player.name} boosted ${cardDef.name} with ${CARDS[bCard.defId].name}.`,
        );
      }
      if (isWeapon) {
        player.pendingWeaponBoost = 0;
      }

      const totalDamage = effect.amount + weaponBonus;
      applyDamageToZombie(next, targetPlayer, targetZombie.instanceId, totalDamage, {
        ignoresArmor: Boolean(effect.ignoresArmor),
        sourceName: `${player.name}'s ${cardDef.name}`,
      });
      return next;
    }

    case 'DEAL_SPLASH_DAMAGE': {
      if (!targetPlayer) return state;
      const targetZombie = options.targetZombieInstanceId
        ? targetPlayer.tower.lane.find(
            (z) => z.instanceId === options.targetZombieInstanceId,
          )
        : targetPlayer.tower.lane[0];
      if (!targetZombie) return state;

      const range: 'OWN' | 'OWN_OR_ADJACENT' = sniperNestActive
        ? 'OWN_OR_ADJACENT'
        : 'OWN';
      const check = validateLaneTargeting(
        next,
        player,
        targetPlayer,
        range,
        targetZombie,
      );
      if (!check.valid) return state;

      removeCardFromHandToPile(player, card.instanceId, Boolean(cardDef.lostOnPlay));
      for (const bCard of inlineBoostCards) {
        removeCardFromHandToPile(player, bCard.instanceId, false);
        appendLog(
          next,
          `${player.name} boosted ${cardDef.name} with ${CARDS[bCard.defId].name}.`,
        );
      }
      if (isWeapon) {
        player.pendingWeaponBoost = 0;
      }

      const otherIds = targetPlayer.tower.lane
        .filter((z) => z.instanceId !== targetZombie.instanceId && z.currentHp > 0)
        .map((z) => z.instanceId);

      applyDamageToZombie(
        next,
        targetPlayer,
        targetZombie.instanceId,
        effect.primaryDamage + weaponBonus,
        { sourceName: `${player.name}'s ${cardDef.name}` },
      );

      for (const otherId of otherIds) {
        applyDamageToZombie(next, targetPlayer, otherId, effect.splashDamage, {
          sourceName: `${player.name}'s ${cardDef.name} (Splash)`,
        });
      }
      return next;
    }

    case 'DEAL_AOE_DAMAGE': {
      if (!targetPlayer || targetPlayer.tower.lane.length === 0) return state;

      const range: 'OWN' | 'OWN_OR_ADJACENT' = sniperNestActive
        ? 'OWN_OR_ADJACENT'
        : 'OWN';
      const check = validateLaneTargeting(next, player, targetPlayer, range);
      if (!check.valid) return state;

      removeCardFromHandToPile(player, card.instanceId, Boolean(cardDef.lostOnPlay));
      for (const bCard of inlineBoostCards) {
        removeCardFromHandToPile(player, bCard.instanceId, false);
        appendLog(
          next,
          `${player.name} boosted ${cardDef.name} with ${CARDS[bCard.defId].name}.`,
        );
      }
      if (isWeapon) {
        player.pendingWeaponBoost = 0;
      }

      const totalDamage = effect.amount + weaponBonus;
      const zombieIds = targetPlayer.tower.lane
        .filter((z) => z.currentHp > 0)
        .map((z) => z.instanceId);

      appendLog(
        next,
        `${player.name} unleashed ${cardDef.name} across ${targetPlayer.name}'s lane for ${totalDamage} DMG to ${zombieIds.length} zombie(s)!`,
      );
      for (const zId of zombieIds) {
        applyDamageToZombie(next, targetPlayer, zId, totalDamage, {
          sourceName: `${player.name}'s ${cardDef.name}`,
        });
      }
      return next;
    }

    case 'PREVENT_TOWER_DAMAGE': {
      const hostTowerOwner = getEffectiveTowerOwner(next, player);
      if (!hostTowerOwner) return state;
      if (isHealingBlocked(next)) {
        appendLog(
          next,
          `${player.name} cannot use ${cardDef.name} to prevent damage while Plaguebearer is alive.`,
        );
        return state;
      }

      removeCardFromHandToPile(player, card.instanceId, Boolean(cardDef.lostOnPlay));
      hostTowerOwner.tower.damagePrevention += effect.amount;
      appendLog(
        next,
        `${player.name} played ${cardDef.name} on ${hostTowerOwner.name}'s Tower — prevents up to ${effect.amount} Tower DMG tonight (total: ${hostTowerOwner.tower.damagePrevention}).`,
      );
      return next;
    }

    case 'BOOST_TRAP_OR_BARRICADE': {
      const hostTowerOwner = getEffectiveTowerOwner(next, player);
      if (!hostTowerOwner) return state;

      const boostTarget = options.mechanicBoostTarget ?? 'BARRICADE';
      if (boostTarget === 'TRAP') {
        const trap = options.targetTrapInstanceId
          ? hostTowerOwner.tower.placedTraps.find(
              (t) => t.instanceId === options.targetTrapInstanceId,
            )
          : hostTowerOwner.tower.placedTraps[0];
        if (!trap) return state;

        removeCardFromHandToPile(player, card.instanceId, false);
        trap.damage += effect.bonusAmount;
        appendLog(
          next,
          `${player.name} played ${cardDef.name} to boost ${CARDS[trap.cardDefId].name} on ${hostTowerOwner.name}'s Tower by +${effect.bonusAmount} DMG (now ${trap.damage} DMG).`,
        );
        return next;
      }

      removeCardFromHandToPile(player, card.instanceId, false);
      hostTowerOwner.tower.barricadeHp += effect.bonusAmount;
      appendLog(
        next,
        `${player.name} played ${cardDef.name} to reinforce ${hostTowerOwner.name}'s Barricade by +${effect.bonusAmount} HP (now ${hostTowerOwner.tower.barricadeHp} HP).`,
      );
      return next;
    }

    case 'REPAIR_TOWER': {
      const originOwner = getEffectiveTowerOwner(next, player);
      if (!originOwner || !targetPlayer || targetPlayer.tower.fallen) return state;
      if (
        effect.target === 'SELF_TOWER' &&
        targetPlayer.id !== originOwner.id
      ) {
        return state;
      }
      if (
        effect.target === 'SELF_OR_ADJACENT_TOWER' &&
        targetPlayer.id !== originOwner.id &&
        !areSeatsAdjacent(originOwner, targetPlayer)
      ) {
        return state;
      }
      if (isHealingBlocked(next)) {
        appendLog(
          next,
          `${player.name} cannot heal with ${cardDef.name} while Plaguebearer is alive.`,
        );
        return state;
      }

      removeCardFromHandToPile(player, card.instanceId, Boolean(cardDef.lostOnPlay));
      const before = targetPlayer.tower.hp;
      targetPlayer.tower.hp = Math.min(
        targetPlayer.tower.maxHp,
        targetPlayer.tower.hp + effect.amount,
      );
      const healed = targetPlayer.tower.hp - before;
      appendLog(
        next,
        `${player.name} used ${cardDef.name} on ${targetPlayer.name}'s Tower (+${healed} HP -> ${targetPlayer.tower.hp}/${targetPlayer.tower.maxHp} HP)${cardDef.lostOnPlay ? ' [LOST]' : ''}.`,
      );
      return next;
    }

    case 'DRAW_CARDS': {
      removeCardFromHandToPile(player, card.instanceId, Boolean(cardDef.lostOnPlay));
      appendLog(
        next,
        `${player.name} consumed ${cardDef.name} to draw ${effect.count} cards${cardDef.lostOnPlay ? ' [LOST]' : ''}.`,
      );
      drawCardsForPlayer(next, player, effect.count);
      return next;
    }

    default:
      return state;
  }
}

/** Use a Tower's Searchlights upgrade once per Night to strip Armor & Ambush from 1 zombie. */
export function useSearchlights(
  state: GameState,
  playerId: string,
  targetPlayerId: string,
  zombieInstanceId: string,
): GameState {
  if (state.phase !== 'NIGHT') return state;

  const next = cloneState(state);
  const player = getPlayerById(next, playerId);
  const targetPlayer = getPlayerById(next, targetPlayerId);
  if (!player || !targetPlayer) return state;
  if (!hasTowerUpgrade(player, 'searchlights')) return state;
  if (player.tower.searchlightsUsedTonight) return state;

  const zombie = targetPlayer.tower.lane.find(
    (z) => z.instanceId === zombieInstanceId && z.currentHp > 0,
  );
  if (!zombie) return state;

  const check = validateLaneTargeting(
    next,
    player,
    targetPlayer,
    'OWN_OR_ADJACENT',
    zombie,
  );
  if (!check.valid) return state;

  zombie.armorStripped = true;
  zombie.ambushStripped = true;
  player.tower.searchlightsUsedTonight = true;

  appendLog(
    next,
    `${player.name} activated Searchlights on ${ZOMBIES[zombie.defId].name} in ${targetPlayer.name}'s lane — Armor & Ambush stripped!`,
  );
  return next;
}

/** Use the Shared Compound Flare Launcher once per Night (-2 Scrap) to deal 2 DMG to all zombies in 1 lane & strip Ambush. */
export function useFlareLauncher(
  state: GameState,
  targetPlayerId: string,
  payerPlayerId?: string,
): GameState {
  if (state.phase !== 'NIGHT') return state;

  const next = cloneState(state);
  if (!hasCompoundBuilding(next, 'flare_launcher')) return state;
  if (next.compound.flareLauncherUsedTonight) return state;

  const targetPlayer = getPlayerById(next, targetPlayerId);
  if (!targetPlayer || targetPlayer.tower.fallen) return state;

  const payer = payerPlayerId
    ? getPlayerById(next, payerPlayerId)
    : (next.players[next.activePlayerIndex] ?? targetPlayer);
  if (!payer || payer.scrap < FLARE_SHELL_COST) return state;

  payer.scrap -= FLARE_SHELL_COST;
  next.compound.flareLauncherUsedTonight = true;

  const liveZombies = targetPlayer.tower.lane.filter((z) => z.currentHp > 0);
  const zombieIds = liveZombies.map((z) => z.instanceId);

  // Flare illumination strips Ambush/stealth from every zombie in the target lane.
  for (const z of liveZombies) {
    z.ambushStripped = true;
  }

  appendLog(
    next,
    `${payer.name} spent ${FLARE_SHELL_COST} Scrap to fire a Flare Shell into ${targetPlayer.name}'s lane (2 DMG to ${zombieIds.length} zombie(s) & Ambush stripped)!`,
  );

  for (const zId of zombieIds) {
    applyDamageToZombie(next, targetPlayer, zId, 2, {
      sourceName: 'Flare Launcher',
    });
  }

  return next;
}

/**
 * Resolve the entire Night Horde Strike sequence in place on a cloned GameState:
 * 1. Permanent Auto-Turrets fire first.
 * 2. Placed Traps trigger against attacking zombies (respecting Ambush/Trap Immunity).
 * 3. Surviving zombies attack Towers (Barricades, Acid, Siegebreaker 2x, Breach, Barbed Wire, Earthshaker, Packmaster 2x, Broodmother bonus).
 * 4. Fallen Tower spill & evacuation.
 * 5. Defeat / Victory checks.
 * 6. Night-end cleanup (discard hands, clear temporary Barricades/Traps/bonuses).
 */
export function resolveHordeStrikeInPlace(state: GameState): void {
  appendLog(state, `--- Night ${state.round} Horde Strike Begins ---`);

  // 1. Permanent Auto-Turrets fire first (lead zombie in each active Tower's lane).
  for (const player of state.players) {
    if (player.tower.fallen) continue;
    for (const defense of player.tower.permanentDefenses) {
      const leadZombie = player.tower.lane.find((z) => z.currentHp > 0);
      if (!leadZombie) break;
      applyDamageToZombie(
        state,
        player,
        leadZombie.instanceId,
        defense.damagePerNight,
        {
          sourceName: `${player.name}'s ${CARDS[defense.cardDefId].name}`,
        },
      );
    }
  }

  // 2. Placed Traps trigger against attacking zombies.
  for (const player of state.players) {
    if (player.tower.fallen || player.tower.placedTraps.length === 0) continue;

    const attackingSnapshot = [...player.tower.lane];
    for (const zombie of attackingSnapshot) {
      if (zombie.currentHp <= 0) continue;

      const def = ZOMBIES[zombie.defId];
      const ignoresTraps =
        def.keywords.includes('TRAP_IMMUNE') ||
        def.keywords.includes('RELENTLESS') ||
        (def.keywords.includes('AMBUSH') && !zombie.ambushStripped);

      if (ignoresTraps) {
        appendLog(
          state,
          `${def.name} in ${player.name}'s lane ignores Traps!`,
        );
        continue;
      }

      for (const trap of player.tower.placedTraps) {
        if (trap.remainingTriggers <= 0 || zombie.currentHp <= 0) continue;
        trap.remainingTriggers -= 1;
        trap.triggered = true;
        applyDamageToZombie(state, player, zombie.instanceId, trap.damage, {
          sourceName: `${player.name}'s ${CARDS[trap.cardDefId].name}`,
        });
      }
    }

    // Finalize held trap cards (e.g. Claymore Mine: LOST if triggered, else return to discard).
    for (const trap of player.tower.placedTraps) {
      if (trap.heldCard) {
        if (trap.lostOnTrigger && trap.triggered) {
          player.lost.push(trap.heldCard);
          appendLog(
            state,
            `${player.name}'s ${CARDS[trap.cardDefId].name} detonated and was permanently LOST.`,
          );
        } else {
          player.discard.push(trap.heldCard);
        }
      }
    }
    player.tower.placedTraps = [];
  }

  // 3. Surviving zombies attack.
  for (const laneOwner of state.players) {
    if (laneOwner.tower.fallen) continue;

    const attackers: ZombieInstance[] = [...laneOwner.tower.lane];
    for (const zombie of attackers) {
      if (zombie.currentHp <= 0) continue;
      // If laneOwner's tower fell earlier in this lane's strikes, remaining zombies already spilled.
      if (laneOwner.tower.fallen) break;

      const def = ZOMBIES[zombie.defId];
      const isAcid = def.keywords.includes('ACID');
      const isDoubleBarricade = def.keywords.includes('DOUBLE_BARRICADE_DAMAGE');
      const isBreach =
        def.keywords.includes('BREACH') || def.keywords.includes('RELENTLESS');
      const isEarthshaker = def.keywords.includes('EARTHSHAKER');

      for (let strike = 0; strike < def.attackCount; strike += 1) {
        if (zombie.currentHp <= 0) break;
        if (!isEarthshaker && laneOwner.tower.fallen) break;

        const otherLivingCount = laneOwner.tower.lane.filter(
          (z) => z.instanceId !== zombie.instanceId && z.currentHp > 0,
        ).length;
        const attackDamage =
          zombie.damage +
          (def.damagePerOtherZombieInLane
            ? def.damagePerOtherZombieInLane * otherLivingCount
            : 0);

        const targets: PlayerState[] = isEarthshaker
          ? state.players.filter((p) => !p.tower.fallen)
          : [laneOwner];

        if (isEarthshaker && targets.length > 0) {
          appendLog(
            state,
            `${def.name} unleashes Earthshaker (${attackDamage} DMG to ALL ${targets.length} active Tower(s))!`,
          );
        }

        for (const target of targets) {
          if (target.tower.fallen) continue;
          const hadBarbedWire = hasTowerUpgrade(target, 'barbed_wire_perimeter');

          applyDamageToTower(state, target, attackDamage, {
            bypassBarricade: isAcid,
            doubleBarricadeDamage: isDoubleBarricade,
            breach: isBreach,
            sourceName: def.name,
          });

          if (hadBarbedWire && zombie.currentHp > 0) {
            applyDamageToZombie(state, laneOwner, zombie.instanceId, 1, {
              sourceName: `${target.name}'s Barbed Wire Perimeter`,
            });
          }
        }
      }
    }
  }

  // 4. Check DEFEAT (all Towers fallen) or VICTORY (survived Night 10 with >= 1 Tower standing).
  const activeTowers = state.players.filter((p) => !p.tower.fallen);
  if (activeTowers.length === 0) {
    state.phase = 'GAME_OVER';
    state.outcome = 'DEFEAT';
    appendLog(state, 'DEFEAT — All Towers have fallen to the horde.');
    return;
  }

  if (state.round >= state.maxRounds) {
    state.phase = 'GAME_OVER';
    state.outcome = 'VICTORY';
    appendLog(
      state,
      `VICTORY! Survived Round ${state.maxRounds} Horde Strike with ${activeTowers.length} Tower(s) standing!`,
    );
    return;
  }

  // 5. Night-end cleanup: discard remaining hand (exhausting unplayed Daily Volunteers; deployed scavengers resolve at Dawn first), clear temporary Barricades/Traps/bonuses.
  for (const player of state.players) {
    if (player.hand.length > 0) {
      const permanentRemaining = player.hand.filter((c) => !c.isDutySurvivor);
      if (permanentRemaining.length > 0) {
        player.discard.push(...permanentRemaining);
      }
      player.hand = [];
    }
    player.tower.barricadeHp = 0;
    player.tower.damagePrevention = 0;
    player.tower.placedTraps = [];
    player.tower.searchlightsUsedTonight = false;
    player.pendingWeaponBoost = 0;
    player.readyForNextPhase = false;
  }
  state.compound.flareLauncherUsedTonight = false;
}

function removeCardFromHandToPile(
  player: PlayerState,
  cardInstanceId: string,
  toLost: boolean,
): CardInstance | null {
  const idx = player.hand.findIndex((c) => c.instanceId === cardInstanceId);
  if (idx === -1) return null;
  const [removed] = player.hand.splice(idx, 1);
  if (toLost) {
    player.lost.push(removed);
  } else if (!removed.isDutySurvivor) {
    player.discard.push(removed);
  }
  return removed;
}
