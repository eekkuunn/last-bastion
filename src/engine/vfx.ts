/**
 * Lightweight pub/sub event bus for transient UI combat & phase animations.
 * Pure TypeScript — zero React imports.
 */

export type CombatVfxType = 'MELEE' | 'FIREARM' | 'EXPLOSIVE';

export interface PhaseTransitionEvent {
  id: string;
  kind: 'DUSK' | 'DAWN';
  round: number;
  /** Newly spawned zombie instanceIds to deal into lanes with stagger. */
  spawnedZombieIds: string[];
  /** Total hostiles approaching in this Dusk wave (including pending Co-op surge). */
  hostileCount?: number;
}

export interface ZombieHitVfx {
  id: string;
  laneOwnerId: string;
  zombieInstanceId: string;
  vfxType: CombatVfxType;
  floatingText: string;
  isKilled: boolean;
  delayMs: number;
}

export interface ScavengeFlipEvent {
  id: string;
  round: number;
  count: number;
}

type PhaseListener = (event: PhaseTransitionEvent) => void;
type HitListener = (event: ZombieHitVfx) => void;
type ScavengeFlipListener = (event: ScavengeFlipEvent) => void;

let vfxCounter = 1;
const phaseListeners = new Set<PhaseListener>();
const hitListeners = new Set<HitListener>();
const scavengeFlipListeners = new Set<ScavengeFlipListener>();

function nextVfxId(prefix: string): string {
  const id = `${prefix}_${vfxCounter}`;
  vfxCounter += 1;
  return id;
}

export function emitPhaseTransition(
  kind: 'DUSK' | 'DAWN',
  round: number,
  spawnedZombieIds: string[] = [],
  hostileCount?: number,
): void {
  const evt: PhaseTransitionEvent = {
    id: nextVfxId('phase'),
    kind,
    round,
    spawnedZombieIds,
    hostileCount: hostileCount ?? spawnedZombieIds.length,
  };
  for (const listener of phaseListeners) {
    listener(evt);
  }
}

export function subscribePhaseTransition(listener: PhaseListener): () => void {
  phaseListeners.add(listener);
  return () => {
    phaseListeners.delete(listener);
  };
}

export function emitZombieHit(
  payload: Omit<ZombieHitVfx, 'id'>,
): void {
  const evt: ZombieHitVfx = {
    id: nextVfxId('hit'),
    ...payload,
  };
  for (const listener of hitListeners) {
    listener(evt);
  }
}

export function subscribeZombieHit(listener: HitListener): () => void {
  hitListeners.add(listener);
  return () => {
    hitListeners.delete(listener);
  };
}

export function emitScavengeFlip(round: number, count: number): void {
  if (count <= 0) return;
  const evt: ScavengeFlipEvent = {
    id: nextVfxId('scav'),
    round,
    count,
  };
  for (const listener of scavengeFlipListeners) {
    listener(evt);
  }
}

export function subscribeScavengeFlip(
  listener: ScavengeFlipListener,
): () => void {
  scavengeFlipListeners.add(listener);
  return () => {
    scavengeFlipListeners.delete(listener);
  };
}
