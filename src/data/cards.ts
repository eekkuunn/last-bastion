import type { CardDef, CardId, DeckEntry } from '../engine/types';

/** Number of face-up cards maintained in the Rotating Trade Row. */
export const TRADE_ROW_SIZE = 5;

/** Complete registry of all player deck cards (Starter, Staples, Market, and Supply Finds). */
export const CARDS: Record<CardId, CardDef> = {
  // ==========================================================================
  // Starter Deck (10 cards per player)
  // ==========================================================================
  survivor: {
    id: 'survivor',
    name: 'Survivor',
    category: 'ALLY',
    timing: 'DAY_OR_NIGHT',
    pool: 'STARTER',
    cost: 3,
    isStarter: true,
    isStaple: true,
    canScavenge: true,
    canArmScavenge: false,
    dayEffects: [
      { type: 'SCAVENGE', flipCount: 1, chooseCount: 1 },
      { type: 'REPAIR_TOWER', amount: 1, target: 'SELF_TOWER' },
    ],
    nightEffects: [
      { type: 'DEAL_DAMAGE', amount: 1, target: 'OWN_LANE_SINGLE' },
      { type: 'BOOST_WEAPON', bonusDamage: 1 },
    ],
    dayText: 'Send to Town to scavenge OR Repair Tower +1 HP.',
    nightText: 'Deal 1 DMG OR boost a Weapon played this Night by +1 DMG.',
    description:
      'Day: Send to Town to scavenge OR Repair Tower +1 HP. Night: Deal 1 DMG OR boost a Weapon played this Night by +1 DMG.',
  },

  crowbar: {
    id: 'crowbar',
    name: 'Crowbar',
    category: 'WEAPON',
    timing: 'NIGHT',
    pool: 'STARTER',
    cost: 0,
    isStarter: true,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: true,
    dayEffects: [],
    nightEffects: [
      { type: 'DEAL_DAMAGE', amount: 2, target: 'OWN_LANE_SINGLE' },
    ],
    nightText: 'Deal 2 DMG to a zombie in your lane.',
    description: 'Night: Deal 2 DMG to a zombie in your lane.',
  },

  sidearm: {
    id: 'sidearm',
    name: 'Sidearm',
    category: 'WEAPON',
    timing: 'NIGHT',
    pool: 'STARTER',
    cost: 0,
    isStarter: true,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: true,
    dayEffects: [],
    nightEffects: [
      { type: 'DEAL_DAMAGE', amount: 2, target: 'OWN_OR_ADJACENT_LANE_SINGLE' },
    ],
    nightText: "Deal 2 DMG to a zombie in your lane OR an adjacent player's lane.",
    description:
      "Night: Deal 2 DMG to a zombie in your lane OR an adjacent player's lane.",
  },

  scrap_barricade: {
    id: 'scrap_barricade',
    name: 'Scrap Barricade',
    category: 'BARRICADE',
    timing: 'DAY',
    pool: 'STARTER',
    cost: 0,
    isStarter: true,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [{ type: 'ADD_BARRICADE', amount: 3 }],
    nightEffects: [],
    dayText: 'Add 3 Barricade HP to your Tower for tonight.',
    description: 'Day: Add 3 Barricade HP to your Tower for tonight.',
  },

  tripwire_trap: {
    id: 'tripwire_trap',
    name: 'Tripwire Trap',
    category: 'TRAP',
    timing: 'DAY',
    pool: 'STARTER',
    cost: 0,
    isStarter: true,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [
      { type: 'PLACE_TRAP', damage: 3, triggers: 1, lostOnTrigger: false },
    ],
    nightEffects: [],
    dayText: 'Place in lane; deals 3 DMG to the first zombie that attacks tonight.',
    description:
      'Day: Place in lane; deals 3 DMG to the first zombie that attacks tonight.',
  },

  // ==========================================================================
  // Always-Available Day Market Staples
  // (Survivor is also a Staple at Cost 3 Scrap)
  // ==========================================================================
  reinforced_barricade: {
    id: 'reinforced_barricade',
    name: 'Reinforced Barricade',
    category: 'BARRICADE',
    timing: 'DAY',
    pool: 'STAPLE',
    cost: 2,
    isStarter: false,
    isStaple: true,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [{ type: 'ADD_BARRICADE', amount: 4 }],
    nightEffects: [],
    dayText: 'Add 4 Barricade HP to your Tower for tonight.',
    description: 'Day: Add 4 Barricade HP to your Tower for tonight.',
  },

  // ==========================================================================
  // Rotating Trade Row Market Deck — Weapons
  // ==========================================================================
  machete: {
    id: 'machete',
    name: 'Machete',
    category: 'WEAPON',
    timing: 'NIGHT',
    pool: 'MARKET',
    cost: 3,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: true,
    scavengeBonusScrap: 1,
    dayEffects: [],
    nightEffects: [
      { type: 'DEAL_DAMAGE', amount: 3, target: 'OWN_LANE_SINGLE' },
    ],
    nightText:
      '3 DMG in lane; if sent scavenging, counts as Weapon and grants +1 bonus Scrap on safe return.',
    description:
      'Night: 3 DMG in lane; if sent scavenging, counts as Weapon and grants +1 bonus Scrap on safe return.',
  },

  pump_shotgun: {
    id: 'pump_shotgun',
    name: 'Pump Shotgun',
    category: 'WEAPON',
    timing: 'NIGHT',
    pool: 'MARKET',
    cost: 4,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: true,
    dayEffects: [],
    nightEffects: [
      {
        type: 'DEAL_SPLASH_DAMAGE',
        primaryDamage: 3,
        splashDamage: 1,
        target: 'OWN_LANE_SPLASH',
      },
    ],
    nightText: '3 DMG to one zombie + 1 DMG to all other zombies in lane.',
    description:
      'Night: 3 DMG to one zombie + 1 DMG to all other zombies in lane.',
  },

  hunting_rifle: {
    id: 'hunting_rifle',
    name: 'Hunting Rifle',
    category: 'WEAPON',
    timing: 'NIGHT',
    pool: 'MARKET',
    cost: 5,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: true,
    dayEffects: [],
    nightEffects: [
      {
        type: 'DEAL_DAMAGE',
        amount: 4,
        target: 'OWN_OR_ADJACENT_LANE_SINGLE',
        ignoresArmor: true,
      },
    ],
    nightText: '4 DMG to lane or adjacent lane; ignores Armor.',
    description: 'Night: 4 DMG to lane or adjacent lane; ignores Armor.',
  },

  flamethrower: {
    id: 'flamethrower',
    name: 'Flamethrower',
    category: 'WEAPON',
    timing: 'NIGHT',
    pool: 'MARKET',
    cost: 7,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: true,
    dayEffects: [],
    nightEffects: [
      { type: 'DEAL_AOE_DAMAGE', amount: 3, target: 'OWN_LANE_ALL' },
    ],
    nightText: '3 DMG to all zombies in lane.',
    description: 'Night: 3 DMG to all zombies in lane.',
  },

  // ==========================================================================
  // Rotating Trade Row Market Deck — Traps
  // ==========================================================================
  spike_pit: {
    id: 'spike_pit',
    name: 'Spike Pit',
    category: 'TRAP',
    timing: 'DAY',
    pool: 'MARKET',
    cost: 3,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [
      { type: 'PLACE_TRAP', damage: 2, triggers: 2, lostOnTrigger: false },
    ],
    nightEffects: [],
    dayText: 'Deals 2 DMG to the first two zombies that attack tonight.',
    description: 'Day: Deals 2 DMG to the first two zombies that attack tonight.',
  },

  claymore_mine: {
    id: 'claymore_mine',
    name: 'Claymore Mine',
    category: 'TRAP',
    timing: 'DAY',
    pool: 'MARKET',
    cost: 4,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [
      { type: 'PLACE_TRAP', damage: 5, triggers: 1, lostOnTrigger: true },
    ],
    nightEffects: [],
    dayText: 'Deals 5 DMG to first attacking zombie, then LOST/removed from game.',
    description:
      'Day: Deals 5 DMG to first attacking zombie, then LOST/removed from game.',
  },

  // ==========================================================================
  // Rotating Trade Row Market Deck — Permanent Defenses
  // ==========================================================================
  auto_turret: {
    id: 'auto_turret',
    name: 'Auto-Turret',
    category: 'PERMANENT_DEFENSE',
    timing: 'DAY',
    pool: 'MARKET',
    cost: 8,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [{ type: 'INSTALL_PERMANENT_DEFENSE', damagePerNight: 2 }],
    nightEffects: [],
    dayText:
      'Stays on Tower; deals 2 DMG to lead zombie every Night before Horde Strike.',
    description:
      'Day: Stays on Tower; deals 2 DMG to lead zombie every Night before Horde Strike.',
  },

  // ==========================================================================
  // Rotating Trade Row Market Deck — Allies
  // ==========================================================================
  scout: {
    id: 'scout',
    name: 'Scout',
    category: 'ALLY',
    timing: 'DAY_OR_NIGHT',
    pool: 'MARKET',
    cost: 4,
    isStarter: false,
    isStaple: false,
    canScavenge: true,
    canArmScavenge: false,
    dayEffects: [{ type: 'SCAVENGE', flipCount: 2, chooseCount: 1 }],
    nightEffects: [
      { type: 'DEAL_DAMAGE', amount: 1, target: 'OWN_LANE_SINGLE' },
    ],
    dayText: 'Scavenge flipping 2 cards and choosing 1.',
    nightText: '1 DMG.',
    description: 'Day: Scavenge flipping 2 cards and choosing 1. Night: 1 DMG.',
  },

  field_medic: {
    id: 'field_medic',
    name: 'Field Medic',
    category: 'ALLY',
    timing: 'DAY_OR_NIGHT',
    pool: 'MARKET',
    cost: 4,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [
      { type: 'REPAIR_TOWER', amount: 3, target: 'SELF_OR_ADJACENT_TOWER' },
    ],
    nightEffects: [{ type: 'PREVENT_TOWER_DAMAGE', amount: 2 }],
    dayText: 'Repair your or adjacent Tower +3 HP.',
    nightText: 'Prevent 2 DMG to your Tower tonight.',
    description:
      'Day: Repair your or adjacent Tower +3 HP. Night: Prevent 2 DMG to your Tower tonight.',
  },

  mechanic: {
    id: 'mechanic',
    name: 'Mechanic',
    category: 'ALLY',
    timing: 'DAY_OR_NIGHT',
    pool: 'MARKET',
    cost: 5,
    isStarter: false,
    isStaple: false,
    canScavenge: true,
    canArmScavenge: false,
    dayEffects: [
      {
        type: 'SCAVENGE',
        flipCount: 1,
        chooseCount: 1,
        bonusScrapOnReturn: 1,
      },
      { type: 'REDUCE_UPGRADE_COST', amount: 2 },
    ],
    nightEffects: [{ type: 'BOOST_TRAP_OR_BARRICADE', bonusAmount: 2 }],
    dayText: 'Scavenge for +1 bonus Scrap OR reduce next upgrade cost today by 2.',
    nightText: 'Boost a Trap or Barricade by +2.',
    description:
      'Day: Scavenge for +1 bonus Scrap OR reduce next upgrade cost today by 2. Night: Boost a Trap or Barricade by +2.',
  },

  sharpshooter: {
    id: 'sharpshooter',
    name: 'Sharpshooter',
    category: 'ALLY',
    timing: 'NIGHT',
    pool: 'MARKET',
    cost: 6,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [],
    nightEffects: [
      { type: 'DEAL_DAMAGE', amount: 3, target: 'ANY_LANE_SINGLE' },
      { type: 'BOOST_WEAPON', bonusDamage: 3 },
    ],
    nightText: 'Cannot scavenge. 3 DMG to any lane OR boost a Weapon +3 DMG.',
    description:
      'Cannot scavenge. Night: 3 DMG to any lane OR boost a Weapon +3 DMG.',
  },

  // ==========================================================================
  // Rotating Trade Row Market Deck — Provisions
  // ==========================================================================
  ration_pack: {
    id: 'ration_pack',
    name: 'Ration Pack',
    category: 'PROVISION',
    timing: 'DAY_OR_NIGHT',
    pool: 'MARKET',
    cost: 3,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    lostOnPlay: true,
    dayEffects: [{ type: 'DRAW_CARDS', count: 2 }],
    nightEffects: [{ type: 'DRAW_CARDS', count: 2 }],
    dayText: 'Draw 2 cards, then LOST.',
    nightText: 'Draw 2 cards, then LOST.',
    description: 'Day/Night: Draw 2 cards, then LOST.',
  },

  salvage_kit: {
    id: 'salvage_kit',
    name: 'Salvage Kit',
    category: 'PROVISION',
    timing: 'DAY',
    pool: 'MARKET',
    cost: 3,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    dayEffects: [{ type: 'SALVAGE_STARTER', scrapGain: 2, cullStarterCount: 1 }],
    nightEffects: [],
    dayText:
      'Gain +2 Scrap and permanently LOST/remove 1 starter card from hand or discard.',
    description:
      'Day: Gain +2 Scrap and permanently LOST/remove 1 starter card from hand or discard.',
  },

  // ==========================================================================
  // Scavenge Supply Find Cards (acquired via Scavenge Deck into Discard)
  // ==========================================================================
  molotov_cocktail: {
    id: 'molotov_cocktail',
    name: 'Molotov Cocktail',
    category: 'PROVISION',
    timing: 'NIGHT',
    pool: 'SUPPLY_FIND',
    cost: 0,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    lostOnPlay: true,
    dayEffects: [],
    nightEffects: [
      { type: 'DEAL_AOE_DAMAGE', amount: 2, target: 'OWN_LANE_ALL' },
    ],
    nightText: '2 DMG to all zombies in lane, then LOST.',
    description: 'Night: 2 DMG to all zombies in lane, then LOST.',
  },

  emergency_medkit: {
    id: 'emergency_medkit',
    name: 'Emergency Medkit',
    category: 'PROVISION',
    timing: 'DAY_OR_NIGHT',
    pool: 'SUPPLY_FIND',
    cost: 0,
    isStarter: false,
    isStaple: false,
    canScavenge: false,
    canArmScavenge: false,
    lostOnPlay: true,
    dayEffects: [
      { type: 'REPAIR_TOWER', amount: 4, target: 'SELF_OR_ADJACENT_TOWER' },
    ],
    nightEffects: [
      { type: 'REPAIR_TOWER', amount: 4, target: 'SELF_OR_ADJACENT_TOWER' },
    ],
    dayText: '+4 HP to your or adjacent Tower, then LOST.',
    nightText: '+4 HP to your or adjacent Tower, then LOST.',
    description: 'Day/Night: +4 HP to your or adjacent Tower, then LOST.',
  },
};

/** 10-card Starter Deck composition for each player. */
export const STARTER_DECK_COMPOSITION: readonly DeckEntry<CardId>[] = [
  { id: 'survivor', count: 4 },
  { id: 'crowbar', count: 2 },
  { id: 'sidearm', count: 2 },
  { id: 'scrap_barricade', count: 1 },
  { id: 'tripwire_trap', count: 1 },
];

/** Always-available Day Market Staple card IDs (unlimited supply). */
export const STAPLE_CARD_IDS: readonly CardId[] = [
  'survivor',
  'reinforced_barricade',
];

/** Rotating Trade Row Market Deck composition. */
export const MARKET_DECK_COMPOSITION: readonly DeckEntry<CardId>[] = [
  { id: 'machete', count: 3 },
  { id: 'pump_shotgun', count: 3 },
  { id: 'hunting_rifle', count: 2 },
  { id: 'flamethrower', count: 1 },
  { id: 'spike_pit', count: 3 },
  { id: 'claymore_mine', count: 2 },
  { id: 'auto_turret', count: 2 },
  { id: 'scout', count: 2 },
  { id: 'field_medic', count: 2 },
  { id: 'mechanic', count: 2 },
  { id: 'sharpshooter', count: 2 },
  { id: 'ration_pack', count: 2 },
  { id: 'salvage_kit', count: 2 },
];

/** Helper to expand a DeckEntry list into an ordered array of CardIds. */
export function expandDeckEntries<TId extends string>(
  entries: readonly DeckEntry<TId>[],
): TId[] {
  const result: TId[] = [];
  for (const entry of entries) {
    for (let i = 0; i < entry.count; i += 1) {
      result.push(entry.id);
    }
  }
  return result;
}
