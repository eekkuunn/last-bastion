import type { CardCategory, CardTiming, ZombieKeyword } from '../engine/types';

export type TargetRange = 'OWN' | 'OWN_OR_ADJACENT' | 'ANY';

export type PendingUiAction =
  | null
  | {
      type: 'TARGET_ZOMBIE';
      cardInstanceId: string;
      effectIndex: number;
      cardName: string;
      damagePreview: string;
      range: TargetRange;
    }
  | {
      type: 'TARGET_LANE_AOE';
      source: 'CARD' | 'FLARE_LAUNCHER';
      cardInstanceId?: string;
      cardName: string;
      damagePreview: string;
      range: TargetRange;
    }
  | {
      type: 'TARGET_TOWER';
      cardInstanceId: string;
      cardName: string;
      healAmount: number;
      phase: 'DAY' | 'NIGHT';
    }
  | {
      type: 'SEARCHLIGHTS';
    }
  | {
      type: 'SEND_WITH_WEAPON';
      allyInstanceId: string;
      allyName: string;
    }
  | {
      type: 'SALVAGE_CULL';
      cardInstanceId: string;
    }
  | {
      type: 'MECHANIC_NIGHT_BOOST';
      cardInstanceId: string;
    };

export function getTimingBadge(timing: CardTiming): {
  label: string;
  className: string;
} {
  switch (timing) {
    case 'DAY':
      return {
        label: 'DAY',
        className: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
      };
    case 'NIGHT':
      return {
        label: 'NIGHT',
        className: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
      };
    case 'DAY_OR_NIGHT':
      return {
        label: 'BOTH',
        className: 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30',
      };
  }
}

export function getCategoryLabel(category: CardCategory): {
  label: string;
  className: string;
} {
  switch (category) {
    case 'ALLY':
      return { label: 'Ally', className: 'text-emerald-400' };
    case 'WEAPON':
      return { label: 'Weapon', className: 'text-rose-400' };
    case 'BARRICADE':
      return { label: 'Barricade', className: 'text-amber-400' };
    case 'TRAP':
      return { label: 'Trap', className: 'text-amber-300' };
    case 'PERMANENT_DEFENSE':
      return { label: 'Defense', className: 'text-cyan-400' };
    case 'PROVISION':
      return { label: 'Provision', className: 'text-slate-300' };
  }
}

export function getKeywordBadge(
  keyword: ZombieKeyword,
  armorValue?: number,
  stripped?: boolean,
): { label: string; className: string; tooltip: string } {
  if (stripped) {
    return {
      label: `${keyword} (STRIPPED)`,
      className: 'bg-zinc-800 text-zinc-500 line-through border border-zinc-700',
      tooltip: 'Stripped by Searchlights.',
    };
  }
  switch (keyword) {
    case 'ARMOR':
      return {
        label: `Armor ${armorValue ?? 1}`,
        className: 'bg-slate-700/80 text-slate-200 border border-slate-500/40',
        tooltip: `Reduces each incoming hit by ${armorValue ?? 1} (ignored by Hunting Rifle or Searchlights).`,
      };
    case 'AMBUSH':
      return {
        label: 'Ambush',
        className: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
        tooltip: 'Ignores placed Traps.',
      };
    case 'ACID':
      return {
        label: 'Acid',
        className: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
        tooltip: 'Bypasses Barricades and hits Tower HP directly.',
      };
    case 'ALERT':
      return {
        label: 'Alert',
        className: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
        tooltip: 'Summons reinforcements at Dusk.',
      };
    case 'BREACH':
      return {
        label: 'Breach',
        className: 'bg-rose-600/20 text-rose-300 border border-rose-500/40',
        tooltip: 'Destroys remaining Barricade after hitting.',
      };
    case 'VOLATILE':
      return {
        label: 'Volatile',
        className: 'bg-orange-500/20 text-orange-300 border border-orange-500/40',
        tooltip: 'Explodes on death, dealing splash damage.',
      };
    case 'RELENTLESS':
      return {
        label: 'Relentless',
        className: 'bg-rose-600/25 text-rose-200 border border-rose-500/50',
        tooltip: 'Ignores Traps and destroys Barricade after hitting.',
      };
    case 'TRAP_IMMUNE':
      return {
        label: 'Trap Immune',
        className: 'bg-amber-600/20 text-amber-200 border border-amber-500/40',
        tooltip: 'Completely immune to Traps.',
      };
    case 'DOUBLE_BARRICADE_DAMAGE':
      return {
        label: '2x Barricade',
        className: 'bg-rose-600/20 text-rose-200 border border-rose-500/40',
        tooltip: 'Deals double damage to Barricades.',
      };
    case 'DOUBLE_STRIKE':
      return {
        label: '2x Strike',
        className: 'bg-rose-600/25 text-rose-200 border border-rose-500/50',
        tooltip: 'Attacks twice during Horde Strike.',
      };
    case 'EARTHSHAKER':
      return {
        label: 'Earthshaker',
        className: 'bg-rose-700/30 text-rose-100 border border-rose-400/50',
        tooltip: 'Deals damage to ALL active Towers.',
      };
    case 'GLOBAL_TARGETABLE':
      return {
        label: 'Global Target',
        className: 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30',
        tooltip: 'Any player can attack this Apex from any lane.',
      };
    case 'BLOCK_ADJACENT_TARGETING':
      return {
        label: 'Jams Lanes',
        className: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
        tooltip: 'Blocks adjacent-lane targeting while alive.',
      };
    case 'BLOCK_HEALING':
      return {
        label: 'Anti-Heal',
        className: 'bg-rose-600/25 text-rose-200 border border-rose-500/50',
        tooltip: 'Blocks Tower healing and damage prevention while alive.',
      };
  }
}
