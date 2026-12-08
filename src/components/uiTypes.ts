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
        className: 'bg-[#c86d1f] text-[#12110f]',
      };
    case 'NIGHT':
      return {
        label: 'NIGHT',
        className: 'bg-[#9b1c1c] text-[#e5dcc8]',
      };
    case 'DAY_OR_NIGHT':
      return {
        label: 'BOTH',
        className: 'bg-[#4d5d42] text-[#e5dcc8]',
      };
  }
}

export function getCategoryLabel(category: CardCategory): {
  label: string;
  className: string;
} {
  switch (category) {
    case 'ALLY':
      return { label: 'Ally', className: 'text-[#9db384]' };
    case 'WEAPON':
      return { label: 'Weapon', className: 'text-[#d9534f]' };
    case 'BARRICADE':
      return { label: 'Barricade', className: 'text-[#c86d1f]' };
    case 'TRAP':
      return { label: 'Trap', className: 'text-[#c86d1f]' };
    case 'PERMANENT_DEFENSE':
      return { label: 'Defense', className: 'text-[#e5dcc8]' };
    case 'PROVISION':
      return { label: 'Provision', className: 'text-[#9c9484]' };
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
      className: 'bg-[#12110f] text-[#5c564c] line-through border border-[#35312b]',
      tooltip: 'Stripped for the Night.',
    };
  }
  switch (keyword) {
    case 'ARMOR':
      return {
        label: `Armor ${armorValue ?? 1}`,
        className: 'bg-[#2a2722] text-[#e5dcc8] border border-[#5c5549]',
        tooltip: `Reduces each incoming hit by ${armorValue ?? 1} (ignored by Hunting Rifle or Searchlights).`,
      };
    case 'AMBUSH':
      return {
        label: 'Ambush',
        className: 'bg-[#2d2013] text-[#c86d1f] border border-[#c86d1f]',
        tooltip: 'Ignores placed Traps unless stripped by Searchlights or Flare.',
      };
    case 'ACID':
      return {
        label: 'Acid',
        className: 'bg-[#262d21] text-[#9db384] border border-[#4d5d42]',
        tooltip: 'Bypasses Barricades and hits Tower HP directly.',
      };
    case 'ALERT':
      return {
        label: 'Alert',
        className: 'bg-[#2e1414] text-[#d9534f] border border-[#9b1c1c]',
        tooltip: 'Summons reinforcements at Dusk.',
      };
    case 'BREACH':
      return {
        label: 'Breach',
        className: 'bg-[#9b1c1c]/35 text-[#e5dcc8] border border-[#9b1c1c]',
        tooltip: 'Destroys remaining Barricade after hitting.',
      };
    case 'VOLATILE':
      return {
        label: 'Volatile',
        className: 'bg-[#c86d1f]/25 text-[#e5dcc8] border border-[#c86d1f]',
        tooltip: 'Explodes on death, dealing splash damage.',
      };
    case 'RELENTLESS':
      return {
        label: 'Relentless',
        className: 'bg-[#9b1c1c] text-[#e5dcc8] border border-[#000]',
        tooltip: 'Ignores Traps and destroys Barricade after hitting.',
      };
    case 'TRAP_IMMUNE':
      return {
        label: 'Trap Immune',
        className: 'bg-[#2d2013] text-[#e5dcc8] border border-[#c86d1f]',
        tooltip: 'Completely immune to Traps.',
      };
    case 'DOUBLE_BARRICADE_DAMAGE':
      return {
        label: '2x Barricade',
        className: 'bg-[#9b1c1c]/35 text-[#e5dcc8] border border-[#9b1c1c]',
        tooltip: 'Deals double damage to Barricades.',
      };
    case 'DOUBLE_STRIKE':
      return {
        label: '2x Strike',
        className: 'bg-[#9b1c1c] text-[#e5dcc8]',
        tooltip: 'Attacks twice during Horde Strike.',
      };
    case 'EARTHSHAKER':
      return {
        label: 'Earthshaker',
        className: 'bg-[#9b1c1c] text-[#e5dcc8]',
        tooltip: 'Deals damage to ALL active Towers.',
      };
    case 'GLOBAL_TARGETABLE':
      return {
        label: 'Global Target',
        className: 'bg-[#4d5d42] text-[#e5dcc8]',
        tooltip: 'Any player can attack this Apex from any lane.',
      };
    case 'BLOCK_ADJACENT_TARGETING':
      return {
        label: 'Jams Lanes',
        className: 'bg-[#9b1c1c]/40 text-[#e5dcc8] border border-[#9b1c1c]',
        tooltip: 'Blocks adjacent-lane targeting while alive.',
      };
    case 'BLOCK_HEALING':
      return {
        label: 'Anti-Heal',
        className: 'bg-[#9b1c1c] text-[#e5dcc8]',
        tooltip: 'Blocks Tower healing and damage prevention while alive.',
      };
  }
}
