import type { DeckEntry, WaveConfig, ZombieDef, ZombieId } from '../engine/types';

/** Complete registry of all Tier 1–3 zombies and the 10 unique Night 10 Apex bosses. */
export const ZOMBIES: Record<ZombieId, ZombieDef> = {
  // ==========================================================================
  // Tier 1 (16 cards)
  // ==========================================================================
  shambler: {
    id: 'shambler',
    name: 'Shambler',
    tier: 1,
    copies: 6,
    maxHp: 2,
    damage: 1,
    armor: 0,
    keywords: [],
    attackCount: 1,
    description: 'Slow, relentless walker. No special abilities.',
  },

  runner: {
    id: 'runner',
    name: 'Runner',
    tier: 1,
    copies: 4,
    maxHp: 2,
    damage: 2,
    armor: 0,
    keywords: [],
    attackCount: 1,
    description: 'Fast sprinter that hits hard for a Tier 1 threat.',
  },

  crawler: {
    id: 'crawler',
    name: 'Crawler',
    tier: 1,
    copies: 4,
    maxHp: 3,
    damage: 1,
    armor: 0,
    keywords: [],
    attackCount: 1,
    description: 'Low-profile infected that takes extra punishment to put down.',
  },

  lurker: {
    id: 'lurker',
    name: 'Lurker',
    tier: 1,
    copies: 2,
    maxHp: 3,
    damage: 2,
    armor: 0,
    keywords: ['AMBUSH'],
    attackCount: 1,
    description: 'Ambush: ignores Traps.',
  },

  // ==========================================================================
  // Tier 2 (14 cards)
  // ==========================================================================
  riot_zombie: {
    id: 'riot_zombie',
    name: 'Riot Zombie',
    tier: 2,
    copies: 4,
    maxHp: 4,
    damage: 2,
    armor: 1,
    keywords: ['ARMOR'],
    attackCount: 1,
    description: 'Armor 1: reduces incoming damage from each hit by 1.',
  },

  spitter: {
    id: 'spitter',
    name: 'Spitter',
    tier: 2,
    copies: 4,
    maxHp: 3,
    damage: 2,
    armor: 0,
    keywords: ['ACID'],
    attackCount: 1,
    description: 'Acid: bypasses Barricades and damages Tower directly.',
  },

  screamer: {
    id: 'screamer',
    name: 'Screamer',
    tier: 2,
    copies: 3,
    maxHp: 3,
    damage: 1,
    armor: 0,
    keywords: ['ALERT'],
    attackCount: 1,
    duskEffect: {
      type: 'DRAW_ZOMBIES_IN_LANE',
      tier: 1,
      count: 1,
    },
    description: 'Alert: at Dusk, draw 1 Tier 1 zombie into this lane.',
  },

  bruiser: {
    id: 'bruiser',
    name: 'Bruiser',
    tier: 2,
    copies: 3,
    maxHp: 6,
    damage: 3,
    armor: 0,
    keywords: [],
    attackCount: 1,
    description: 'Hulking brute with high health and heavy melee strikes.',
  },

  // ==========================================================================
  // Tier 3 (11 cards)
  // ==========================================================================
  juggernaut: {
    id: 'juggernaut',
    name: 'Juggernaut',
    tier: 3,
    copies: 3,
    maxHp: 8,
    damage: 4,
    armor: 1,
    keywords: ['ARMOR', 'BREACH'],
    attackCount: 1,
    description: 'Armor 1. Breach: destroys remaining Barricade after hitting.',
  },

  bloater: {
    id: 'bloater',
    name: 'Bloater',
    tier: 3,
    copies: 3,
    maxHp: 5,
    damage: 2,
    armor: 0,
    keywords: ['VOLATILE'],
    attackCount: 1,
    deathEffect: {
      type: 'VOLATILE',
      laneDamage: 1,
      towerDamage: 1,
    },
    description:
      'Volatile: on death, deals 1 DMG to all other zombies in lane & 1 DMG to Tower.',
  },

  stalker: {
    id: 'stalker',
    name: 'Stalker',
    tier: 3,
    copies: 3,
    maxHp: 4,
    damage: 3,
    armor: 0,
    keywords: ['AMBUSH'],
    attackCount: 1,
    description: 'Ambush: ignores Traps.',
  },

  alpha_screamer: {
    id: 'alpha_screamer',
    name: 'Alpha Screamer',
    tier: 3,
    copies: 2,
    maxHp: 5,
    damage: 2,
    armor: 0,
    keywords: ['ALERT'],
    attackCount: 1,
    duskEffect: {
      type: 'DRAW_ZOMBIES_IN_LANE',
      tier: 1,
      count: 2,
    },
    description: 'Alert: at Dusk, draw 2 Tier 1 zombies into this lane.',
  },

  // ==========================================================================
  // Apex Deck — 10 Unique Night 10 Bosses
  // ==========================================================================
  apex_tyrant: {
    id: 'apex_tyrant',
    name: 'Apex Tyrant',
    tier: 'APEX',
    copies: 1,
    maxHp: 12,
    damage: 5,
    armor: 1,
    keywords: ['ARMOR', 'RELENTLESS', 'AMBUSH', 'BREACH'],
    attackCount: 1,
    description:
      'Armor 1. Relentless: ignores Traps & destroys Barricade after hitting.',
  },

  broodmother: {
    id: 'broodmother',
    name: 'Broodmother',
    tier: 'APEX',
    copies: 1,
    maxHp: 10,
    damage: 2,
    armor: 0,
    keywords: ['ALERT'],
    attackCount: 1,
    damagePerOtherZombieInLane: 1,
    duskEffect: {
      type: 'DRAW_ZOMBIES_IN_LANE',
      tier: 1,
      count: 3,
    },
    description:
      'Dusk: draw 3 Tier 1 zombies into this lane. Gains +1 DMG per other living zombie in lane.',
  },

  the_howler: {
    id: 'the_howler',
    name: 'The Howler',
    tier: 'APEX',
    copies: 1,
    maxHp: 9,
    damage: 3,
    armor: 0,
    keywords: ['ALERT', 'BLOCK_ADJACENT_TARGETING'],
    attackCount: 1,
    duskEffect: {
      type: 'ALL_TOWERS_DRAW_ZOMBIES',
      tier: 2,
      count: 1,
    },
    description:
      'Dusk: every Tower draws 1 Tier 2 zombie. Blocks adjacent-lane targeting while alive.',
  },

  plaguebearer: {
    id: 'plaguebearer',
    name: 'Plaguebearer',
    tier: 'APEX',
    copies: 1,
    maxHp: 11,
    damage: 4,
    armor: 0,
    keywords: ['ACID', 'BLOCK_HEALING'],
    attackCount: 1,
    description:
      'Acid: bypasses Barricades. Blocks Tower healing and damage prevention while alive.',
  },

  alpha_stalker: {
    id: 'alpha_stalker',
    name: 'Alpha Stalker',
    tier: 'APEX',
    copies: 1,
    maxHp: 10,
    damage: 4,
    armor: 0,
    keywords: ['AMBUSH'],
    attackCount: 1,
    duskEffect: {
      type: 'DEFENDER_DISCARD_RANDOM',
      count: 2,
    },
    description:
      'Ambush: ignores Traps. Dusk: defender discards 2 random cards.',
  },

  siegebreaker: {
    id: 'siegebreaker',
    name: 'Siegebreaker',
    tier: 'APEX',
    copies: 1,
    maxHp: 16,
    damage: 6,
    armor: 2,
    keywords: ['ARMOR', 'TRAP_IMMUNE', 'DOUBLE_BARRICADE_DAMAGE'],
    attackCount: 1,
    description:
      'Armor 2. Immune to Traps. Deals double damage to Barricades.',
  },

  acid_matriarch: {
    id: 'acid_matriarch',
    name: 'Acid Matriarch',
    tier: 'APEX',
    copies: 1,
    maxHp: 10,
    damage: 3,
    armor: 0,
    keywords: ['VOLATILE'],
    attackCount: 1,
    duskEffect: {
      type: 'DESTROY_PERMANENT_DEFENSE_OR_DAMAGE_TOWER',
      fallbackDamage: 2,
    },
    deathEffect: {
      type: 'VOLATILE',
      laneDamage: 0,
      towerDamage: 3,
    },
    description:
      'Dusk: destroys 1 permanent Defense or deals 2 DMG to Tower. Volatile: on death, deals 3 DMG to Tower.',
  },

  the_mimic: {
    id: 'the_mimic',
    name: 'The Mimic',
    tier: 'APEX',
    copies: 1,
    maxHp: 11,
    damage: 3,
    armor: 0,
    keywords: [],
    attackCount: 1,
    duskEffect: {
      type: 'MIMIC_REVEAL_DECK',
      revealCount: 2,
      hpPerAlly: 2,
      damagePerAlly: 1,
    },
    description:
      "Dusk: reveal top 2 cards of defender's deck: +2 HP & +1 DMG per Survivor/Ally.",
  },

  packmaster: {
    id: 'packmaster',
    name: 'Packmaster',
    tier: 'APEX',
    copies: 1,
    maxHp: 9,
    damage: 2,
    armor: 0,
    keywords: ['DOUBLE_STRIKE'],
    attackCount: 2,
    duskEffect: {
      type: 'SPAWN_SPECIFIC_ZOMBIES_IN_LANE',
      zombieId: 'runner',
      count: 2,
    },
    description:
      'Dusk: add 2 Runners to this lane. Attacks twice during Horde Strike.',
  },

  the_behemoth: {
    id: 'the_behemoth',
    name: 'The Behemoth',
    tier: 'APEX',
    copies: 1,
    maxHp: 15,
    damage: 4,
    armor: 1,
    keywords: ['ARMOR', 'EARTHSHAKER', 'GLOBAL_TARGETABLE'],
    attackCount: 1,
    description:
      'Armor 1. Earthshaker: deals damage to ALL active Towers. Any player can attack it from any lane.',
  },
};

/** Tier 1 zombie deck composition (16 cards). */
export const TIER_1_DECK_COMPOSITION: readonly DeckEntry<ZombieId>[] = [
  { id: 'shambler', count: 6 },
  { id: 'runner', count: 4 },
  { id: 'crawler', count: 4 },
  { id: 'lurker', count: 2 },
];

/** Tier 2 zombie deck composition (14 cards). */
export const TIER_2_DECK_COMPOSITION: readonly DeckEntry<ZombieId>[] = [
  { id: 'riot_zombie', count: 4 },
  { id: 'spitter', count: 4 },
  { id: 'screamer', count: 3 },
  { id: 'bruiser', count: 3 },
];

/** Tier 3 zombie deck composition (11 cards). */
export const TIER_3_DECK_COMPOSITION: readonly DeckEntry<ZombieId>[] = [
  { id: 'juggernaut', count: 3 },
  { id: 'bloater', count: 3 },
  { id: 'stalker', count: 3 },
  { id: 'alpha_screamer', count: 2 },
];

/** All 10 unique Night 10 Apex Boss IDs. */
export const APEX_DECK_IDS: readonly ZombieId[] = [
  'apex_tyrant',
  'broodmother',
  'the_howler',
  'plaguebearer',
  'alpha_stalker',
  'siegebreaker',
  'acid_matriarch',
  'the_mimic',
  'packmaster',
  'the_behemoth',
];

/** Night 1–10 Wave Table specifying per-tower zombie spawns, threat intel, and the Night 10 Apex assault. */
export const WAVE_TABLE: readonly WaveConfig[] = [
  {
    night: 1,
    name: 'First Contact',
    guaranteedSpawns: ['shambler', 'runner'],
    drawsPerTower: { tier1: 0, tier2: 0, tier3: 0 },
    spawnApex: false,
    threatTag: '2 HOSTILES • FAST RUNNER INBOUND',
    description:
      'Each active Tower faces 1 Shambler and 1 Runner (forces early arm-vs-defend decisions).',
  },
  {
    night: 2,
    name: 'Armored Advance',
    guaranteedSpawns: ['riot_zombie'],
    drawsPerTower: { tier1: 2, tier2: 0, tier3: 0 },
    spawnApex: false,
    threatTag: '3 HOSTILES • ARMORED SPOTTED',
    description:
      'Each active Tower faces 1 Armored Riot Zombie and 2 Tier 1 zombies.',
  },
  {
    night: 3,
    name: 'Toxic Escalation',
    guaranteedSpawns: ['spitter'],
    drawsPerTower: { tier1: 2, tier2: 1, tier3: 0 },
    spawnApex: false,
    threatTag: '4 HOSTILES • ACID SPITTER & SPECIALS',
    description:
      'Each active Tower faces 1 Acid Spitter, 2 Tier 1 zombies, and 1 Tier 2 threat.',
  },
  {
    night: 4,
    name: 'Mini-Surge',
    guaranteedSpawns: ['bruiser'],
    drawsPerTower: { tier1: 1, tier2: 2, tier3: 0 },
    spawnApex: false,
    threatTag: 'MINI-SURGE (4) • HEAVY BRUISER DETECTED',
    description:
      'Early skill-check Mini-Surge: 1 Bruiser (6 HP), 1 Tier 1, and 2 Tier 2 zombies per Tower.',
  },
  {
    night: 5,
    name: 'Escalation',
    drawsPerTower: { tier1: 2, tier2: 2, tier3: 0 },
    spawnApex: false,
    threatTag: '4 HOSTILES • MIXED TIER 2 WAVE',
    description: 'Each active Tower draws 2 Tier 1 and 2 Tier 2 zombies.',
  },
  {
    night: 6,
    name: 'Breach Pressure',
    drawsPerTower: { tier1: 0, tier2: 3, tier3: 0 },
    spawnApex: false,
    threatTag: '3 TIER 2 HOSTILES • BREACH PRESSURE',
    description: 'Each active Tower draws 3 Tier 2 zombies.',
  },
  {
    night: 7,
    name: 'Heavy Horrors',
    drawsPerTower: { tier1: 0, tier2: 2, tier3: 1 },
    spawnApex: false,
    threatTag: '3 HOSTILES • TIER 3 HORROR INBOUND',
    description: 'Each active Tower draws 2 Tier 2 and 1 Tier 3 zombie.',
  },
  {
    night: 8,
    name: 'Relentless Siege',
    drawsPerTower: { tier1: 0, tier2: 1, tier3: 2 },
    spawnApex: false,
    threatTag: '3 HOSTILES • HEAVY TIER 3 SIEGE',
    description: 'Each active Tower draws 1 Tier 2 and 2 Tier 3 zombies.',
  },
  {
    night: 9,
    name: 'Eve of Extinction',
    drawsPerTower: { tier1: 0, tier2: 0, tier3: 3 },
    spawnApex: false,
    threatTag: '3 TIER 3 ELITES • FINAL WAVE BEFORE APEX',
    description: 'Each active Tower draws 3 Tier 3 zombies.',
  },
  {
    night: 10,
    name: 'Apex Assault',
    drawsPerTower: { tier1: 0, tier2: 0, tier3: 2 },
    spawnApex: true,
    threatTag: 'APEX ASSAULT • EXTRACTION IMMINENT',
    description:
      'Each active Tower draws 2 Tier 3 zombies, and the Active Apex Boss(es) enter the battle.',
  },
];

/** Look up the WaveConfig for a given Night (1–10). */
export function getWaveForNight(night: number): WaveConfig {
  const wave = WAVE_TABLE.find((entry) => entry.night === night);
  if (!wave) {
    throw new RangeError(`No wave configured for night ${night} (expected 1-10).`);
  }
  return wave;
}

/**
 * Compute Multiplayer Surge zombie draws for a given Night and starting player count.
 * Solo games draw 0 surge zombies. Multiplayer draws (playerCount - 1) surge zombies
 * scaled to the current night's tier band for team lane assignment at Dusk.
 */
export function getMpSurgeDraws(
  night: number,
  playerCount: number,
): { tier1: number; tier2: number; tier3: number } {
  const surgeCount = Math.max(0, playerCount - 1);
  if (surgeCount === 0) {
    return { tier1: 0, tier2: 0, tier3: 0 };
  }
  if (night <= 3) {
    return { tier1: surgeCount, tier2: 0, tier3: 0 };
  }
  if (night <= 6) {
    return { tier1: 0, tier2: surgeCount, tier3: 0 };
  }
  return { tier1: 0, tier2: 0, tier3: surgeCount };
}
