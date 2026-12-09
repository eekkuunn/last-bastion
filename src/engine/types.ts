/**
 * Core domain types for the Zombie Tower Deckbuilder.
 * Pure TypeScript — zero React imports.
 */

// ============================================================================
// Card Definitions & Effects
// ============================================================================

export type CardTiming = 'DAY' | 'NIGHT' | 'DAY_OR_NIGHT';

export type CardCategory =
  | 'ALLY'
  | 'WEAPON'
  | 'BARRICADE'
  | 'TRAP'
  | 'PERMANENT_DEFENSE'
  | 'PROVISION';

export type CardPool = 'STARTER' | 'STAPLE' | 'MARKET' | 'SUPPLY_FIND';

export type CardId =
  // Starter Deck
  | 'survivor'
  | 'crowbar'
  | 'sidearm'
  | 'scrap_barricade'
  | 'tripwire_trap'
  // Always-Available Staples (survivor is also a staple)
  | 'reinforced_barricade'
  // Rotating Market Deck — Weapons
  | 'machete'
  | 'pump_shotgun'
  | 'hunting_rifle'
  | 'flamethrower'
  // Rotating Market Deck — Traps
  | 'spike_pit'
  | 'claymore_mine'
  // Rotating Market Deck — Permanent Defenses
  | 'auto_turret'
  // Rotating Market Deck — Allies
  | 'scout'
  | 'field_medic'
  | 'mechanic'
  | 'sharpshooter'
  // Rotating Market Deck — Provisions
  | 'ration_pack'
  | 'salvage_kit'
  // Scavenge Supply Find Cards (added directly to player discard)
  | 'molotov_cocktail'
  | 'emergency_medkit';

export type TargetScope =
  | 'SELF_TOWER'
  | 'SELF_OR_ADJACENT_TOWER'
  | 'OWN_LANE_SINGLE'
  | 'OWN_OR_ADJACENT_LANE_SINGLE'
  | 'ANY_LANE_SINGLE'
  | 'OWN_LANE_ALL'
  | 'OWN_LANE_SPLASH';

export type CardEffect =
  | {
      type: 'SCAVENGE';
      /** Number of scavenge cards flipped (default 1; Scout flips 2 and chooses 1). */
      flipCount: number;
      chooseCount: number;
      bonusScrapOnReturn?: number;
    }
  | {
      type: 'REPAIR_TOWER';
      amount: number;
      target: 'SELF_TOWER' | 'SELF_OR_ADJACENT_TOWER';
    }
  | {
      type: 'ADD_BARRICADE';
      amount: number;
    }
  | {
      type: 'PLACE_TRAP';
      damage: number;
      /** Number of attacking zombies this trap hits tonight (e.g. 1 for Tripwire/Claymore, 2 for Spike Pit). */
      triggers: number;
      /** If true, card is permanently LOST/removed from game when triggered. */
      lostOnTrigger: boolean;
    }
  | {
      type: 'INSTALL_PERMANENT_DEFENSE';
      /** Damage dealt to the lead zombie every Night before Horde Strike. */
      damagePerNight: number;
    }
  | {
      type: 'DEAL_DAMAGE';
      amount: number;
      target: 'OWN_LANE_SINGLE' | 'OWN_OR_ADJACENT_LANE_SINGLE' | 'ANY_LANE_SINGLE';
      ignoresArmor?: boolean;
    }
  | {
      type: 'DEAL_SPLASH_DAMAGE';
      primaryDamage: number;
      splashDamage: number;
      target: 'OWN_LANE_SPLASH';
    }
  | {
      type: 'DEAL_AOE_DAMAGE';
      amount: number;
      target: 'OWN_LANE_ALL';
    }
  | {
      type: 'BOOST_WEAPON';
      bonusDamage: number;
    }
  | {
      type: 'BOOST_TRAP_OR_BARRICADE';
      bonusAmount: number;
    }
  | {
      type: 'PREVENT_TOWER_DAMAGE';
      amount: number;
    }
  | {
      type: 'REDUCE_UPGRADE_COST';
      amount: number;
    }
  | {
      type: 'DRAW_CARDS';
      count: number;
    }
  | {
      type: 'SALVAGE_STARTER';
      scrapGain: number;
      cullStarterCount: number;
    };

export interface CardDef {
  id: CardId;
  name: string;
  category: CardCategory;
  timing: CardTiming;
  pool: CardPool;
  /** Scrap cost to purchase from Day Market (0 for starter-only or supply find cards). */
  cost: number;
  /** Whether this card counts as a starter card (eligible for Salvage Kit culling). */
  isStarter: boolean;
  /** Whether this card is always available in the Day Market Staples row. */
  isStaple: boolean;
  /** Whether this card can be sent to Town to scavenge as an expedition leader/member. */
  canScavenge: boolean;
  /** Whether this weapon can accompany a scavenging expedition to satisfy Armed Checks. */
  canArmScavenge: boolean;
  /** Extra Scrap awarded if this card accompanies a scavenging expedition that returns safely (e.g. Machete). */
  scavengeBonusScrap?: number;
  /** If true, card is permanently LOST/removed from the game after being played. */
  lostOnPlay?: boolean;
  /** Structured Day action options (if multiple, player chooses one). */
  dayEffects: readonly CardEffect[];
  /** Structured Night action options (if multiple, player chooses one). */
  nightEffects: readonly CardEffect[];
  /** Short human-readable Day rules text. */
  dayText?: string;
  /** Short human-readable Night rules text. */
  nightText?: string;
  /** Complete rules summary. */
  description: string;
}

export interface DeckEntry<TId extends string> {
  id: TId;
  count: number;
}

export interface CardInstance {
  instanceId: string;
  defId: CardId;
  /** Daily Volunteer granted free each Dawn — exhausts at Night's end rather than entering permanent discard/deck. */
  isDutySurvivor?: boolean;
}

// ============================================================================
// Scavenge Deck
// ============================================================================

export type ScavengeCategory = 'LOOT' | 'SUPPLY_FIND' | 'HAZARD';

export type HazardCheckType = 'ARMED' | 'PAIRED' | 'NONE';

export type ScavengeCardId =
  // Loot
  | 'scrap_yard'
  | 'hardware_store'
  | 'abandoned_convoy'
  | 'pharmacy_cache'
  // Supply Finds
  | 'stranded_survivor'
  | 'military_crate'
  | 'molotov_cocktail_find'
  | 'emergency_medkit_find'
  // Town Hazards
  | 'feral_dog_pack'
  | 'rival_scavengers'
  | 'trapped_in_the_ruins'
  | 'followed_home';

export interface ScavengeHazardDef {
  checkType: HazardCheckType;
  /** Minimum number of Survivors sent together to pass a PAIRED check. */
  requiredSurvivors?: number;
  /** Scrap earned if the expedition survives / passes the check. */
  scrapOnPass: number;
  /** If true and check fails, the scavenging Survivor is LOST (removed from game). */
  loseSurvivorOnFail: boolean;
  /** Optional zombie added to the player's lane at Dusk tonight (e.g. Followed Home). */
  spawnZombieAtDusk?: {
    zombieId: ZombieId;
    count: number;
  };
}

export interface ScavengeCardDef {
  id: ScavengeCardId;
  name: string;
  category: ScavengeCategory;
  copies: number;
  /** Immediate Scrap gained on resolution (for Loot & Supply Finds; 0 for check-based Hazards). */
  scrapGain: number;
  /** Optional Tower HP healed immediately (e.g. Pharmacy Cache). */
  towerHeal?: number;
  /** Optional card added directly to the scavenging player's Discard pile. */
  grantCardId?: CardId;
  /** Optional free Market Weapon pick up to this Scrap cost into Discard (e.g. Military Crate). */
  grantMarketWeaponMaxCost?: number;
  /** Hazard resolution rules, present only when category === 'HAZARD'. */
  hazard?: ScavengeHazardDef;
  description: string;
}

export interface ScavengeCardInstance {
  instanceId: string;
  defId: ScavengeCardId;
}

export interface ScavengeExpedition {
  playerId: string;
  survivorInstanceIds: string[];
  weaponInstanceIds: string[];
  autoArmedByArmory: boolean;
  bonusScrap: number;
  flipCount: number;
  chooseCount: number;
}

// ============================================================================
// Zombies, Apex Bosses & Waves
// ============================================================================

export type ZombieTier = 1 | 2 | 3 | 'APEX';

export type ZombieId =
  // Tier 1
  | 'shambler'
  | 'runner'
  | 'crawler'
  | 'lurker'
  // Tier 2
  | 'riot_zombie'
  | 'spitter'
  | 'screamer'
  | 'bruiser'
  // Tier 3
  | 'juggernaut'
  | 'bloater'
  | 'stalker'
  | 'alpha_screamer'
  // Night 10 Apex Bosses (10 unique)
  | 'apex_tyrant'
  | 'broodmother'
  | 'the_howler'
  | 'plaguebearer'
  | 'alpha_stalker'
  | 'siegebreaker'
  | 'acid_matriarch'
  | 'the_mimic'
  | 'packmaster'
  | 'the_behemoth';

export type ZombieKeyword =
  | 'ARMOR'
  | 'AMBUSH'
  | 'ACID'
  | 'ALERT'
  | 'BREACH'
  | 'VOLATILE'
  | 'RELENTLESS'
  | 'TRAP_IMMUNE'
  | 'DOUBLE_BARRICADE_DAMAGE'
  | 'DOUBLE_STRIKE'
  | 'EARTHSHAKER'
  | 'GLOBAL_TARGETABLE'
  | 'BLOCK_ADJACENT_TARGETING'
  | 'BLOCK_HEALING';

export type ZombieDuskEffect =
  | {
      type: 'DRAW_ZOMBIES_IN_LANE';
      tier: 1 | 2 | 3;
      count: number;
    }
  | {
      type: 'ALL_TOWERS_DRAW_ZOMBIES';
      tier: 1 | 2 | 3;
      count: number;
    }
  | {
      type: 'SPAWN_SPECIFIC_ZOMBIES_IN_LANE';
      zombieId: ZombieId;
      count: number;
    }
  | {
      type: 'DEFENDER_DISCARD_RANDOM';
      count: number;
    }
  | {
      type: 'DESTROY_PERMANENT_DEFENSE_OR_DAMAGE_TOWER';
      fallbackDamage: number;
    }
  | {
      type: 'MIMIC_REVEAL_DECK';
      revealCount: number;
      hpPerAlly: number;
      damagePerAlly: number;
    };

export interface ZombieDeathEffect {
  type: 'VOLATILE';
  laneDamage: number;
  towerDamage: number;
}

export interface ZombieDef {
  id: ZombieId;
  name: string;
  tier: ZombieTier;
  copies: number;
  maxHp: number;
  damage: number;
  /** Flat damage reduction applied per hit unless ignored or stripped. */
  armor: number;
  keywords: readonly ZombieKeyword[];
  /** Number of attacks performed during Horde Strike (default 1; Packmaster attacks twice). */
  attackCount: number;
  /** Dynamic bonus damage per other living zombie in the same lane (Broodmother: +1). */
  damagePerOtherZombieInLane?: number;
  duskEffect?: ZombieDuskEffect;
  deathEffect?: ZombieDeathEffect;
  description: string;
}

export interface ZombieInstance {
  instanceId: string;
  defId: ZombieId;
  currentHp: number;
  maxHp: number;
  damage: number;
  armor: number;
  armorStripped: boolean;
  ambushStripped: boolean;
}

export interface WaveDraws {
  tier1: number;
  tier2: number;
  tier3: number;
}

export interface WaveConfig {
  night: number;
  name: string;
  /** Guaranteed hostiles spawned per active Tower before random tier draws. */
  guaranteedSpawns?: readonly ZombieId[];
  drawsPerTower: WaveDraws;
  spawnApex: boolean;
  /** Compact Dusk Threat Forecast banner shown during the Day phase. */
  threatTag: string;
  description: string;
}

export interface CycleStats {
  cycle: number;
  zombiesKilled: number;
  scrapEarned: number;
  scrapSpent: number;
  towerDamageTaken: number;
  barricadeDamageBlocked: number;
  scavengersReturned: number;
  scavengersLost: number;
  upgradesBuilt: string[];
}

export interface CampaignTotals {
  completedCycles: number;
  zombiesKilled: number;
  scrapEarned: number;
  scrapSpent: number;
  towerDamageTaken: number;
  barricadeDamageBlocked: number;
  scavengersReturned: number;
  scavengersLost: number;
  upgradesBuilt: string[];
}

// ============================================================================
// Tower Upgrades & Shared Compound Buildings
// ============================================================================

export type TowerUpgradeId =
  | 'reinforced_concrete'
  | 'barbed_wire_perimeter'
  | 'searchlights'
  | 'triage_bay'
  | 'sniper_nest'
  | 'supply_locker';

export type TowerUpgradeEffect =
  | {
      type: 'MAX_HP_AND_HEAL';
      maxHpBonus: number;
      healAmount: number;
    }
  | {
      type: 'THORNS_ON_ATTACK';
      damage: number;
    }
  | {
      type: 'STRIP_KEYWORDS_ONCE_PER_NIGHT';
      keywords: readonly ('ARMOR' | 'AMBUSH')[];
    }
  | {
      type: 'DAWN_HEAL';
      amount: number;
    }
  | {
      type: 'WEAPON_BOOST_AND_ADJACENT_RANGE';
      bonusDamage: number;
    }
  | {
      type: 'DAWN_HAND_SIZE_BONUS';
      extraCards: number;
    };

export interface TowerUpgradeDef {
  id: TowerUpgradeId;
  name: string;
  cost: number;
  effect: TowerUpgradeEffect;
  description: string;
}

export type CompoundBuildingId =
  | 'radio_dish'
  | 'workshop'
  | 'field_hospital'
  | 'solar_grid'
  | 'compound_armory'
  | 'flare_launcher';

export type CompoundBuildingEffect =
  | {
      type: 'INTEL_AND_SCAVENGE_PEEK';
      revealNight10Apex: boolean;
      peekTopScavengeEachDay: boolean;
    }
  | {
      type: 'WORKSHOP_DISCOUNT_AND_SWAP';
      trapAndBarricadeDiscount: number;
      minCost: number;
      freeTradeRowSwapsPerDay: number;
    }
  | {
      type: 'FIRST_LOST_SURVIVOR_SAVED';
      savesPerPlayer: number;
    }
  | {
      type: 'DAWN_SCRAP_PER_PLAYER';
      scrapPerPlayer: number;
    }
  | {
      type: 'AUTO_ARMED_SURVIVOR_PER_DAY';
      countPerPlayerPerDay: number;
    }
  | {
      type: 'TEAM_FLARE_AOE_ONCE_PER_NIGHT';
      damage: number;
      scrapCost: number;
      stripsAmbush: boolean;
    };

export interface CompoundBuildingDef {
  id: CompoundBuildingId;
  name: string;
  /** Base Scrap cost for 1 player; actual cost is baseCost + 2 * (playerCount - 1). */
  baseCost: number;
  effect: CompoundBuildingEffect;
  description: string;
}

// ============================================================================
// Runtime Game State Interfaces (for Engine & Zustand Store)
// ============================================================================

export type GameMode = 'SOLO' | 'MULTIPLAYER';

export type GamePhase =
  | 'SETUP'
  | 'DAWN'
  | 'DAY'
  | 'DUSK'
  | 'NIGHT'
  | 'GAME_OVER';

export type GameOutcome = 'ONGOING' | 'VICTORY' | 'DEFEAT';

export interface ScavengeAssignment {
  id: string;
  allyCard: CardInstance;
  attachedWeapon: CardInstance | null;
  flipCount: number;
  bonusScrap: number;
  /** Set at start of Dawn if this player sent 2+ Survivors together. */
  sentWithPartner?: boolean;
  /** Set once this assignment has finished resolving during Dawn. */
  resolved?: boolean;
}

export interface PendingScoutChoice {
  playerId: string;
  assignmentId: string;
  allyName: string;
  options: ScavengeCardInstance[];
}

export interface PendingMilitaryCrateChoice {
  playerId: string;
  eligibleWeapons: {
    instanceId: string;
    defId: CardId;
    source: 'TRADE_ROW' | 'MARKET_DECK';
  }[];
}

export interface DawnScavengeOutcome {
  playerId: string;
  allyName: string;
  isDailyVolunteer?: boolean;
  weaponName: string | null;
  wasArmed: boolean;
  wasPaired: boolean;
  scavengeCardId: ScavengeCardId;
  scavengeCardName: string;
  scavengeCardCategory: ScavengeCategory;
  scavengeCardDescription: string;
  hazardCheckType?: HazardCheckType;
  outcome: 'RETURNED' | 'SAVED_BY_FIELD_HOSPITAL' | 'LOST';
  scrapGained: number;
  towerHealed: number;
  cardGainedId?: CardId;
  runnerFollowedHome: boolean;
  usedArmoryAutoArm: boolean;
  summary: string;
}

export interface DawnPlayerReport {
  playerId: string;
  playerName: string;
  triageHeal: number;
  solarGridScrap: number;
  scavengeOutcomes: DawnScavengeOutcome[];
  cardsDrawn: number;
}

export interface DawnReport {
  round: number;
  playerReports: DawnPlayerReport[];
}

export interface PlacedTrap {
  instanceId: string;
  cardDefId: CardId;
  /** Held card instance when trap must move to lost on trigger or discard if unused (e.g. Claymore Mine). */
  heldCard: CardInstance | null;
  damage: number;
  remainingTriggers: number;
  lostOnTrigger: boolean;
  triggered: boolean;
}

export interface InstalledDefense {
  instanceId: string;
  cardDefId: CardId;
  card: CardInstance;
  damagePerNight: number;
}

export interface TowerState {
  hp: number;
  maxHp: number;
  barricadeHp: number;
  damagePrevention: number;
  upgrades: TowerUpgradeId[];
  permanentDefenses: InstalledDefense[];
  placedTraps: PlacedTrap[];
  lane: ZombieInstance[];
  searchlightsUsedTonight: boolean;
  pendingDuskRunners: number;
  fallen: boolean;
  /** When this Tower has fallen, ID of the active host teammate's Tower where this player evacuated. */
  hostPlayerId: string | null;
}

export interface PlayerState {
  id: string;
  name: string;
  seatIndex: number;
  scrap: number;
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  lost: CardInstance[];
  scavengeZone: ScavengeAssignment[];
  tower: TowerState;
  /** Queued weapon damage boost (from Survivor +1 / Sharpshooter +3) for the next Weapon played tonight. */
  pendingWeaponBoost: number;
  /** Queued upgrade cost reduction today (from Mechanic -2). */
  nextUpgradeCostReductionToday: number;
  /** Whether Field Hospital has already saved this player's first Lost Survivor. */
  fieldHospitalUsed: boolean;
  /** Whether Compound Armory's 1/Day free Armed slot has been used for this player's returning scavengers. */
  armoryAutoArmedUsedToday: boolean;
  readyForNextPhase: boolean;
}

export interface MarketState {
  tradeRow: CardInstance[];
  marketDeck: CardInstance[];
  workshopSwapUsedToday: boolean;
}

export interface CompoundState {
  buildings: CompoundBuildingId[];
  flareLauncherUsedTonight: boolean;
  apexRevealed: boolean;
  peekedScavengeCard: ScavengeCardId | null;
  /** Shared Scrap pool players can contribute to during Day to jointly buy Compound Buildings. */
  sharedScrapPool: number;
  /** Per-player contributed Scrap currently sitting in sharedScrapPool (allows withdrawing before spend). */
  poolContributions: Record<string, number>;
}

export interface StartGameConfig {
  mode: GameMode;
  playerNames?: string[];
  /** When true, starts the interactive Day 1 & Night 1 play-along Guided Tutorial. */
  guidedTutorial?: boolean;
}

export interface PlayDayCardOptions {
  /** Which dayEffect index to execute when a card has multiple options (e.g. Mechanic). */
  effectIndex?: number;
  /** Target player ID for healing own or adjacent Tower (Field Medic, Emergency Medkit). */
  targetPlayerId?: string;
  /** Starter card instance ID from hand or discard to permanently remove with Salvage Kit. */
  cullCardInstanceId?: string;
}

export interface PlayNightCardOptions {
  /** Which nightEffect index to execute when a card has multiple options (e.g. Survivor, Sharpshooter). */
  effectIndex?: number;
  /** Target lane owner's player ID (own lane, adjacent lane, or any lane). */
  targetPlayerId?: string;
  /** Target zombie instance ID within the target lane. */
  targetZombieInstanceId?: string;
  /** Optional Survivor/Sharpshooter card instance IDs from hand to immediately boost a Weapon. */
  boostCardInstanceIds?: string[];
  /** For Mechanic Night boost: choose 'BARRICADE' or 'TRAP'. */
  mechanicBoostTarget?: 'BARRICADE' | 'TRAP';
  /** For Mechanic Night boost on a trap: the PlacedTrap instanceId. */
  targetTrapInstanceId?: string;
}

export interface GameState {
  mode: GameMode;
  startingPlayerCount: number;
  round: number;
  maxRounds: number;
  phase: GamePhase;
  outcome: GameOutcome;
  activePlayerIndex: number;
  players: PlayerState[];
  market: MarketState;
  compound: CompoundState;
  scavengeDeck: ScavengeCardInstance[];
  scavengeDiscard: ScavengeCardInstance[];
  zombieDecks: {
    tier1: ZombieId[];
    tier2: ZombieId[];
    tier3: ZombieId[];
  };
  apexDeck: ZombieId[];
  activeApexIds: ZombieId[];
  pendingSurgeZombies: ZombieInstance[];
  /** Internal queue of players/assignments still resolving during Dawn when paused for Scout/Military Crate choice. */
  pendingScoutChoice: PendingScoutChoice | null;
  pendingMilitaryCrateChoice: PendingMilitaryCrateChoice | null;
  /** Dawn summary modal payload populated after Dawn finishes resolving. */
  dawnReport: DawnReport | null;
  /** Detailed chronological log of draws, scavenge outcomes, hits, kills, and phase events. */
  combatLog: string[];
  /** Monotonic counter for deterministic unique instance IDs. */
  nextIdCounter: number;
}
