import type { DeckEntry, ScavengeCardDef, ScavengeCardId } from '../engine/types';

/** Complete 30-card Scavenge Deck registry (Loot, Supply Finds, and Town Hazards). */
export const SCAVENGE_CARDS: Record<ScavengeCardId, ScavengeCardDef> = {
  // ==========================================================================
  // Loot (16 cards)
  // ==========================================================================
  scrap_yard: {
    id: 'scrap_yard',
    name: 'Scrap Yard',
    category: 'LOOT',
    copies: 6,
    scrapGain: 3,
    description: '+3 Scrap.',
  },

  hardware_store: {
    id: 'hardware_store',
    name: 'Hardware Store',
    category: 'LOOT',
    copies: 5,
    scrapGain: 4,
    description: '+4 Scrap.',
  },

  abandoned_convoy: {
    id: 'abandoned_convoy',
    name: 'Abandoned Convoy',
    category: 'LOOT',
    copies: 3,
    scrapGain: 5,
    description: '+5 Scrap.',
  },

  pharmacy_cache: {
    id: 'pharmacy_cache',
    name: 'Pharmacy Cache',
    category: 'LOOT',
    copies: 2,
    scrapGain: 3,
    towerHeal: 2,
    description: '+3 Scrap & +2 Tower HP.',
  },

  // ==========================================================================
  // Supply Finds (8 cards)
  // ==========================================================================
  stranded_survivor: {
    id: 'stranded_survivor',
    name: 'Stranded Survivor',
    category: 'SUPPLY_FIND',
    copies: 2,
    scrapGain: 1,
    grantCardId: 'survivor',
    description: '+1 Scrap & add a free Survivor to your Discard.',
  },

  military_crate: {
    id: 'military_crate',
    name: 'Military Crate',
    category: 'SUPPLY_FIND',
    copies: 2,
    scrapGain: 2,
    grantMarketWeaponMaxCost: 4,
    description: '+2 Scrap & take any Market Weapon costing <=4 into Discard.',
  },

  molotov_cocktail_find: {
    id: 'molotov_cocktail_find',
    name: 'Molotov Cocktail',
    category: 'SUPPLY_FIND',
    copies: 2,
    scrapGain: 0,
    grantCardId: 'molotov_cocktail',
    description: 'Add Molotov Cocktail to Discard (Night: 2 DMG to all zombies in lane, then LOST).',
  },

  emergency_medkit_find: {
    id: 'emergency_medkit_find',
    name: 'Emergency Medkit',
    category: 'SUPPLY_FIND',
    copies: 2,
    scrapGain: 0,
    grantCardId: 'emergency_medkit',
    description:
      'Add Emergency Medkit to Discard (Day/Night: +4 HP to your or adjacent Tower, then LOST).',
  },

  // ==========================================================================
  // Town Hazards (6 cards)
  // ==========================================================================
  feral_dog_pack: {
    id: 'feral_dog_pack',
    name: 'Feral Dog Pack',
    category: 'HAZARD',
    copies: 2,
    scrapGain: 0,
    hazard: {
      checkType: 'ARMED',
      scrapOnPass: 2,
      loseSurvivorOnFail: true,
    },
    description:
      'Armed Check: if carrying Weapon, return to Discard with +2 Scrap; else Survivor is LOST.',
  },

  rival_scavengers: {
    id: 'rival_scavengers',
    name: 'Rival Scavengers',
    category: 'HAZARD',
    copies: 1,
    scrapGain: 0,
    hazard: {
      checkType: 'ARMED',
      scrapOnPass: 4,
      loseSurvivorOnFail: true,
    },
    description:
      'Armed Check: if carrying Weapon, return to Discard with +4 Scrap; else Survivor is LOST.',
  },

  trapped_in_the_ruins: {
    id: 'trapped_in_the_ruins',
    name: 'Trapped in the Ruins',
    category: 'HAZARD',
    copies: 1,
    scrapGain: 0,
    hazard: {
      checkType: 'PAIRED',
      requiredSurvivors: 2,
      scrapOnPass: 3,
      loseSurvivorOnFail: true,
    },
    description:
      'Paired Check: if 2+ Survivors sent together, return to Discard with +3 Scrap; else Survivor is LOST.',
  },

  followed_home: {
    id: 'followed_home',
    name: 'Followed Home',
    category: 'HAZARD',
    copies: 2,
    scrapGain: 0,
    hazard: {
      checkType: 'NONE',
      scrapOnPass: 3,
      loseSurvivorOnFail: false,
      spawnZombieAtDusk: {
        zombieId: 'runner',
        count: 1,
      },
    },
    description:
      'Return to Discard with +3 Scrap; add 1 Runner zombie to your lane at Dusk tonight.',
  },
};

/** Full 30-card Scavenge Deck composition list. */
export const SCAVENGE_DECK_COMPOSITION: readonly DeckEntry<ScavengeCardId>[] =
  (Object.values(SCAVENGE_CARDS) as ScavengeCardDef[]).map((card) => ({
    id: card.id,
    count: card.copies,
  }));

/** Total number of cards in a fresh Scavenge Deck (30). */
export const SCAVENGE_DECK_TOTAL = SCAVENGE_DECK_COMPOSITION.reduce(
  (sum, entry) => sum + entry.count,
  0,
);
