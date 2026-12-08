import type { ReactNode } from 'react';
import {
  Bomb,
  Coins,
  Compass,
  Crosshair,
  Flame,
  HeartPulse,
  Package,
  Radar,
  Recycle,
  Shield,
  ShieldCheck,
  Swords,
  Target,
  TriangleAlert,
  UserCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import type { CardCategory, CardDef, CardId, CardTiming } from '../engine/types';

export interface GameCardProps {
  cardId: CardId;
  /** Optional Scrap cost displayed in Market Trade Row / Staples. */
  cost?: number;
  /** Optional original cost before Workshop discount (renders strikethrough). */
  originalCost?: number;
  /** Optional active phase context so DAY/NIGHT text can be prioritized cleanly. */
  phaseContext?: 'DAY' | 'NIGHT' | 'ALL';
  /** Active Night weapon bonus (+X DMG) pill. */
  weaponBonus?: number;
  /** Visual playability state. */
  playable?: boolean;
  /** Highlight card as selected / expanded / weapon-attachment target. */
  selected?: boolean;
  /** Highlight card with amber pulsing emphasis when attaching a Weapon to a Scavenger. */
  armTarget?: boolean;
  /** Marks the ephemeral Free Dawn Duty Survivor granted each round. */
  isDutySurvivor?: boolean;
  /** Optional footer slot (e.g. Market Buy / Swap buttons). */
  footer?: ReactNode;
  /** Click handler when the card itself is interactive. */
  onClick?: () => void;
  /** Disabled state for the card button. */
  disabled?: boolean;
  /** Compact variant for dense grids or default physical tabletop ratio (w-40 h-56). */
  size?: 'hand' | 'market';
  className?: string;
}

interface FrameTheme {
  frameBorder: string;
  activeBorder: string;
  cardBg: string;
  artBg: string;
  artGlow: string;
  artIconColor: string;
  typeBarBg: string;
  typeBarText: string;
  hoverGlow: string;
}

function getFrameTheme(category: CardCategory): FrameTheme {
  switch (category) {
    case 'ALLY':
      return {
        frameBorder: 'border-emerald-500/65',
        activeBorder: 'border-emerald-400 ring-1 ring-emerald-400/45',
        cardBg:
          'bg-gradient-to-b from-zinc-900 via-zinc-950 to-emerald-950/35',
        artBg: 'bg-zinc-950/90 border-emerald-500/25',
        artGlow:
          'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.28) 0%, rgba(16, 185, 129, 0.06) 52%, transparent 76%)',
        artIconColor: 'text-emerald-300',
        typeBarBg: 'bg-emerald-950/70 border-y border-emerald-500/30',
        typeBarText: 'text-emerald-300',
        hoverGlow: 'hover:shadow-[0_14px_30px_-8px_rgba(16,185,129,0.45)]',
      };
    case 'WEAPON':
      return {
        frameBorder: 'border-rose-500/65',
        activeBorder: 'border-rose-400 ring-1 ring-rose-400/45',
        cardBg: 'bg-gradient-to-b from-zinc-900 via-zinc-950 to-rose-950/35',
        artBg: 'bg-zinc-950/90 border-rose-500/25',
        artGlow:
          'radial-gradient(circle at 50% 50%, rgba(244, 63, 94, 0.30) 0%, rgba(244, 63, 94, 0.06) 52%, transparent 76%)',
        artIconColor: 'text-rose-300',
        typeBarBg: 'bg-rose-950/70 border-y border-rose-500/30',
        typeBarText: 'text-rose-300',
        hoverGlow: 'hover:shadow-[0_14px_30px_-8px_rgba(244,63,94,0.45)]',
      };
    case 'BARRICADE':
    case 'TRAP':
    case 'PERMANENT_DEFENSE':
      return {
        frameBorder: 'border-amber-500/65',
        activeBorder: 'border-amber-400 ring-1 ring-amber-400/45',
        cardBg: 'bg-gradient-to-b from-zinc-900 via-zinc-950 to-amber-950/35',
        artBg: 'bg-zinc-950/90 border-amber-500/25',
        artGlow:
          'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.30) 0%, rgba(245, 158, 11, 0.06) 52%, transparent 76%)',
        artIconColor: 'text-amber-300',
        typeBarBg: 'bg-amber-950/70 border-y border-amber-500/30',
        typeBarText: 'text-amber-300',
        hoverGlow: 'hover:shadow-[0_14px_30px_-8px_rgba(245,158,11,0.45)]',
      };
    case 'PROVISION':
      return {
        frameBorder: 'border-cyan-500/65',
        activeBorder: 'border-cyan-400 ring-1 ring-cyan-400/45',
        cardBg: 'bg-gradient-to-b from-zinc-900 via-zinc-950 to-cyan-950/35',
        artBg: 'bg-zinc-950/90 border-cyan-500/25',
        artGlow:
          'radial-gradient(circle at 50% 50%, rgba(6, 182, 212, 0.30) 0%, rgba(6, 182, 212, 0.06) 52%, transparent 76%)',
        artIconColor: 'text-cyan-300',
        typeBarBg: 'bg-cyan-950/70 border-y border-cyan-500/30',
        typeBarText: 'text-cyan-300',
        hoverGlow: 'hover:shadow-[0_14px_30px_-8px_rgba(6,182,212,0.45)]',
      };
  }
}

function getTimingPill(timing: CardTiming): {
  label: string;
  className: string;
} {
  switch (timing) {
    case 'DAY':
      return {
        label: 'DAY',
        className: 'bg-amber-500/20 text-amber-200 border border-amber-500/45',
      };
    case 'NIGHT':
      return {
        label: 'NIGHT',
        className: 'bg-rose-500/20 text-rose-200 border border-rose-500/45',
      };
    case 'DAY_OR_NIGHT':
      return {
        label: 'DAY/NIGHT',
        className: 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45',
      };
  }
}

function getTypeBarLabel(def: CardDef): string {
  switch (def.id) {
    case 'survivor':
      return 'ALLY • SCAVENGER';
    case 'scout':
      return 'ALLY • RECON';
    case 'field_medic':
      return 'ALLY • MEDIC';
    case 'mechanic':
      return 'ALLY • ENGINEER';
    case 'sharpshooter':
      return 'ALLY • ANY LANE';
    case 'crowbar':
      return 'WEAPON • MELEE';
    case 'sidearm':
      return 'WEAPON • CROSS-LANE';
    case 'machete':
      return 'WEAPON • SCAVENGE';
    case 'pump_shotgun':
      return 'WEAPON • SPLASH';
    case 'hunting_rifle':
      return 'WEAPON • CROSS-LANE';
    case 'flamethrower':
      return 'WEAPON • LANE AOE';
    case 'scrap_barricade':
      return 'BARRICADE • SHIELD';
    case 'reinforced_barricade':
      return 'BARRICADE • HEAVY';
    case 'tripwire_trap':
      return 'TRAP • LANE';
    case 'spike_pit':
      return 'TRAP • MULTI-HIT';
    case 'claymore_mine':
      return 'TRAP • SINGLE-USE';
    case 'auto_turret':
      return 'DEFENSE • PERMANENT';
    case 'ration_pack':
      return 'PROVISION • DRAW';
    case 'salvage_kit':
      return 'PROVISION • SALVAGE';
    case 'molotov_cocktail':
      return 'PROVISION • AOE';
    case 'emergency_medkit':
      return 'PROVISION • MEDKIT';
  }
}

/** Custom stylized SVG + Lucide emblem per card for instant tabletop recognition. */
function CardEmblem({ cardId, className }: { cardId: CardId; className: string }) {
  switch (cardId) {
    case 'crowbar':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`h-9 w-9 ${className}`}
          aria-hidden="true"
        >
          <path
            d="M12 38L31 19C34 16 37 16 39 18C41 20 40 23 37 25"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 38L8 42M12 38L15 35M9 35L14 40"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'pump_shotgun':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`h-9 w-9 ${className}`}
          aria-hidden="true"
        >
          <path
            d="M8 29L27 21L33 23L14 33L8 29Z"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M27 21L35 17M34 12L40 10M37 17L43 17M35 22L41 25"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'hunting_rifle':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`h-9 w-9 ${className}`}
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="14" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="2.2" />
          <path
            d="M24 6V14M24 34V42M6 24H14M34 24H42"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'spike_pit':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={`h-9 w-9 ${className}`}
          aria-hidden="true"
        >
          <path
            d="M8 36L14 14L20 36M18 36L24 12L30 36M28 36L34 14L40 36"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6 36H42"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'survivor':
      return <UserCheck className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'scout':
      return <Compass className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'field_medic':
      return <HeartPulse className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'mechanic':
      return <Wrench className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'sharpshooter':
      return <Target className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'sidearm':
      return <Crosshair className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'machete':
      return <Swords className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'flamethrower':
    case 'molotov_cocktail':
      return <Flame className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'scrap_barricade':
      return <Shield className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'reinforced_barricade':
      return <ShieldCheck className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'tripwire_trap':
      return <Zap className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'claymore_mine':
      return <Bomb className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'auto_turret':
      return <Radar className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'ration_pack':
      return <Package className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'salvage_kit':
      return <Recycle className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    case 'emergency_medkit':
      return <HeartPulse className={`h-8 w-8 ${className}`} strokeWidth={1.9} />;
    default:
      return (
        <TriangleAlert className={`h-8 w-8 ${className}`} strokeWidth={1.9} />
      );
  }
}

const KEYWORD_REGEX =
  /(\bLOST\b|\bARMOR\b|\bArmor\b|\bADJACENT\b|\badjacent\b|\bDay:|\bNight:|\bDay\/Night:|\bBarricade\b|\bWeapon\b|\bTrap\b|\bScrap\b|[+-]?\d+\s*(?:DMG|HP|Scrap|cards?)\b|[+-]\d+)/g;

/** Format card effect copy with crisp bolded numbers & semantic keyword styling. */
function renderFormattedRules(text: string): ReactNode[] {
  const parts = text.split(KEYWORD_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^LOST$/i.test(part)) {
      return (
        <strong
          key={idx}
          className="font-extrabold text-rose-300 tracking-wide"
        >
          LOST
        </strong>
      );
    }
    if (/^ARMOR$/i.test(part)) {
      return (
        <strong key={idx} className="font-bold text-slate-100 uppercase">
          ARMOR
        </strong>
      );
    }
    if (/^ADJACENT$/i.test(part)) {
      return (
        <strong key={idx} className="font-bold text-cyan-300 uppercase">
          ADJACENT
        </strong>
      );
    }
    if (/^(Day:|Night:|Day\/Night:)$/.test(part)) {
      return (
        <strong
          key={idx}
          className={
            part.startsWith('Night')
              ? 'font-bold text-rose-300'
              : part.startsWith('Day/')
                ? 'font-bold text-cyan-300'
                : 'font-bold text-amber-300'
          }
        >
          {part}
        </strong>
      );
    }
    if (/^[+-]?\d/.test(part)) {
      return (
        <strong key={idx} className="font-mono-num font-bold text-zinc-100">
          {part}
        </strong>
      );
    }
    if (/^(Barricade|Weapon|Trap|Scrap)$/.test(part)) {
      return (
        <strong key={idx} className="font-semibold text-zinc-200">
          {part}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function GameCard({
  cardId,
  cost,
  originalCost,
  phaseContext = 'ALL',
  weaponBonus = 0,
  playable = true,
  selected = false,
  armTarget = false,
  isDutySurvivor = false,
  footer,
  onClick,
  disabled = false,
  size = 'hand',
  className = '',
}: GameCardProps) {
  const def = CARDS[cardId];
  const theme = getFrameTheme(def.category);
  const timingPill = getTimingPill(def.timing);
  const typeBar = getTypeBarLabel(def);
  const isDiscounted =
    cost !== undefined && originalCost !== undefined && cost < originalCost;

  const rulesText =
    phaseContext === 'DAY' && def.dayText && def.timing !== 'DAY_OR_NIGHT'
      ? def.dayText
      : phaseContext === 'NIGHT' && def.nightText && def.timing !== 'DAY_OR_NIGHT'
        ? def.nightText
        : def.description;

  const dimensions =
    size === 'hand'
      ? 'w-36 h-52 sm:w-40 sm:h-56'
      : 'w-[156px] h-[228px]';

  const borderStyle = armTarget
    ? 'border-amber-400 ring-2 ring-amber-400/60 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
    : selected
      ? `${theme.activeBorder} shadow-2xl`
      : isDutySurvivor && playable
        ? 'border-amber-400/85 ring-1 ring-emerald-400/50 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
        : playable
          ? `${theme.frameBorder} ${theme.hoverGlow}`
          : 'border-zinc-700/80';

  const stateOpacity =
    armTarget || selected || playable
      ? 'opacity-100'
      : 'opacity-55 saturate-50 hover:opacity-90';

  const cardInner = (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl border-2 p-2 text-left select-none shadow-lg transition-all duration-200 ${dimensions} ${theme.cardBg} ${borderStyle} ${stateOpacity} ${className}`}
    >
      {/* Subtle metallic inner frame bevel */}
      <div
        className="pointer-events-none absolute inset-[3px] rounded-[9px] border border-white/8"
        aria-hidden="true"
      />

      {/* 1. Top Header: Name + Timing Pill + Optional Scrap Cost Medallion */}
      <div className="relative z-10 flex flex-col gap-0.5">
        <div className="flex items-start justify-between gap-1">
          <h3 className="text-[11px] font-extrabold tracking-tight text-zinc-100 leading-[1.15]">
            {isDutySurvivor ? 'Duty Survivor' : def.name}
          </h3>

          {cost !== undefined && (
            <span
              className="shrink-0 inline-flex items-center gap-0.5 rounded-md border border-amber-400/50 bg-zinc-950/95 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-300 shadow-sm"
              title={`Cost: ${cost} Scrap`}
            >
              <Coins className="h-2.5 w-2.5 text-amber-400" />
              {cost}
              {isDiscounted && (
                <span className="ml-0.5 text-[9px] line-through text-zinc-500">
                  {originalCost}
                </span>
              )}
            </span>
          )}

          {cost === undefined && weaponBonus > 0 && (
            <span className="shrink-0 rounded bg-emerald-500/25 border border-emerald-400/50 px-1 py-0.5 font-mono-num text-[9px] font-extrabold text-emerald-200">
              +{weaponBonus}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <span
              className={`inline-block rounded px-1.5 py-[1px] text-[8px] font-extrabold uppercase tracking-wider ${timingPill.className}`}
            >
              {timingPill.label}
            </span>
            {isDutySurvivor && (
              <span className="rounded bg-amber-500/25 border border-amber-400/65 px-1 py-[1px] text-[7.5px] font-extrabold uppercase tracking-wider text-amber-200">
                FREE • DAWN
              </span>
            )}
          </div>
          {def.lostOnPlay && (
            <span className="rounded bg-rose-950/90 border border-rose-500/40 px-1 py-[1px] text-[8px] font-extrabold uppercase tracking-wider text-rose-300">
              1-USE
            </span>
          )}
        </div>
      </div>

      {/* 2. Art Frame: Dark Emblem Bay with Radial Lighting */}
      <div
        className={`relative z-10 my-1 flex h-12 sm:h-[52px] w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border ${theme.artBg}`}
        style={{ backgroundImage: theme.artGlow }}
      >
        {/* Etched corner ticks */}
        <span className="pointer-events-none absolute top-1 left-1 h-1.5 w-1.5 border-t border-l border-white/20" />
        <span className="pointer-events-none absolute top-1 right-1 h-1.5 w-1.5 border-t border-r border-white/20" />
        <span className="pointer-events-none absolute bottom-1 left-1 h-1.5 w-1.5 border-b border-l border-white/20" />
        <span className="pointer-events-none absolute bottom-1 right-1 h-1.5 w-1.5 border-b border-r border-white/20" />

        <CardEmblem
          cardId={cardId}
          className={`${theme.artIconColor} scale-90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]`}
        />
      </div>

      {/* 3. Type Bar */}
      <div
        className={`relative z-10 -mx-2 shrink-0 px-2 py-[2px] text-center ${theme.typeBarBg}`}
      >
        <p
          className={`text-[8px] font-extrabold uppercase tracking-[0.12em] truncate ${theme.typeBarText}`}
        >
          {typeBar}
        </p>
      </div>

      {/* 4. Effect Box */}
      <div className="relative z-10 mt-1 flex-1 overflow-y-auto rounded-md bg-zinc-950/75 border border-zinc-800/80 px-1.5 py-1">
        <p className="text-[9.5px] leading-[1.24] text-slate-300">
          {renderFormattedRules(rulesText)}
        </p>
      </div>

      {/* Optional Footer (Market Buy / Swap buttons or Attach cue) */}
      {footer && <div className="relative z-10 mt-1 shrink-0">{footer}</div>}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        {cardInner}
      </button>
    );
  }

  return cardInner;
}
