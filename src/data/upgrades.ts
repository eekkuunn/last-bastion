import type {
  CompoundBuildingDef,
  CompoundBuildingId,
  TowerUpgradeDef,
  TowerUpgradeId,
} from '../engine/types';

/** Maximum number of Tower Upgrades a single Tower can install. */
export const MAX_TOWER_UPGRADES = 3;

/** Additional Scrap cost added to Shared Compound Buildings per extra player beyond 1. */
export const COMPOUND_EXTRA_PLAYER_COST_STEP = 2;

/** Active Night Scrap cost to fire a Flare Shell from the Flare Launcher. */
export const FLARE_SHELL_COST = 2;

/** 6 individual Tower Upgrades (max 3 per Tower). */
export const TOWER_UPGRADES: Record<TowerUpgradeId, TowerUpgradeDef> = {
  reinforced_concrete: {
    id: 'reinforced_concrete',
    name: 'Reinforced Concrete',
    cost: 4,
    effect: {
      type: 'MAX_HP_AND_HEAL',
      maxHpBonus: 5,
      healAmount: 5,
    },
    description: '+5 max HP & immediately heal +5 HP.',
  },

  barbed_wire_perimeter: {
    id: 'barbed_wire_perimeter',
    name: 'Barbed Wire Perimeter',
    cost: 5,
    effect: {
      type: 'THORNS_ON_ATTACK',
      damage: 1,
    },
    description: 'Attacking zombies take 1 DMG.',
  },

  searchlights: {
    id: 'searchlights',
    name: 'Searchlights',
    cost: 5,
    effect: {
      type: 'STRIP_KEYWORDS_ONCE_PER_NIGHT',
      keywords: ['ARMOR', 'AMBUSH'],
    },
    description: 'Once per Night, strip Armor & Ambush from 1 zombie.',
  },

  triage_bay: {
    id: 'triage_bay',
    name: 'Triage Bay',
    cost: 5,
    effect: {
      type: 'DAWN_HEAL',
      amount: 2,
    },
    description: 'Dawn: repair this Tower +2 HP.',
  },

  sniper_nest: {
    id: 'sniper_nest',
    name: 'Sniper Nest',
    cost: 8,
    effect: {
      type: 'WEAPON_BOOST_AND_ADJACENT_RANGE',
      bonusDamage: 1,
    },
    description: 'Weapons deal +1 DMG & can target adjacent lanes.',
  },

  supply_locker: {
    id: 'supply_locker',
    name: 'Supply Locker',
    cost: 8,
    effect: {
      type: 'DAWN_HAND_SIZE_BONUS',
      extraCards: 1,
    },
    description: 'Dawn hand size +1.',
  },
};

/** Ordered list of all Tower Upgrades. */
export const TOWER_UPGRADE_LIST: readonly TowerUpgradeDef[] = Object.values(
  TOWER_UPGRADES,
);

/** 6 Shared Compound Buildings (cost scales by baseCost + 2 per extra player). */
export const COMPOUND_BUILDINGS: Record<CompoundBuildingId, CompoundBuildingDef> = {
  radio_dish: {
    id: 'radio_dish',
    name: 'Radio Dish',
    baseCost: 4,
    effect: {
      type: 'INTEL_AND_SCAVENGE_PEEK',
      revealNight10Apex: true,
      peekTopScavengeEachDay: true,
    },
    description: 'Reveal the Night 10 Apex & peek the top Scavenge card each Day.',
  },

  workshop: {
    id: 'workshop',
    name: 'Workshop',
    baseCost: 5,
    effect: {
      type: 'WORKSHOP_DISCOUNT_AND_SWAP',
      trapAndBarricadeDiscount: 1,
      minCost: 1,
      freeTradeRowSwapsPerDay: 1,
    },
    description:
      'Traps & Barricades cost -1 Scrap (min 1); free Trade Row swap once per Day.',
  },

  field_hospital: {
    id: 'field_hospital',
    name: 'Field Hospital',
    baseCost: 5,
    effect: {
      type: 'FIRST_LOST_SURVIVOR_SAVED',
      savesPerPlayer: 1,
    },
    description:
      'First Lost Survivor per player returns to Discard with 0 Scrap instead.',
  },

  solar_grid: {
    id: 'solar_grid',
    name: 'Solar Grid',
    baseCost: 8,
    effect: {
      type: 'DAWN_SCRAP_PER_PLAYER',
      scrapPerPlayer: 1,
    },
    description: 'Dawn: +1 Scrap per player.',
  },

  compound_armory: {
    id: 'compound_armory',
    name: 'Compound Armory',
    baseCost: 8,
    effect: {
      type: 'AUTO_ARMED_SURVIVOR_PER_DAY',
      countPerPlayerPerDay: 1,
    },
    description: '1 Survivor per player per Day auto-counts as Armed.',
  },

  flare_launcher: {
    id: 'flare_launcher',
    name: 'Flare Launcher',
    baseCost: 12,
    effect: {
      type: 'TEAM_FLARE_AOE_ONCE_PER_NIGHT',
      damage: 2,
      scrapCost: FLARE_SHELL_COST,
      stripsAmbush: true,
    },
    description:
      'Active Night ability (once/Night, -2 Scrap): deal 2 DMG to all zombies in 1 target lane & strip Ambush.',
  },
};

/** Ordered list of all Shared Compound Buildings. */
export const COMPOUND_BUILDING_LIST: readonly CompoundBuildingDef[] =
  Object.values(COMPOUND_BUILDINGS);

/** Compute a Shared Compound Building's Scrap cost for the given player count. */
export function getCompoundBuildingCost(
  building: CompoundBuildingDef,
  playerCount: number,
): number {
  const extraPlayers = Math.max(0, playerCount - 1);
  return building.baseCost + extraPlayers * COMPOUND_EXTRA_PLAYER_COST_STEP;
}
