import { Compass, Flame, Skull, Shield } from 'lucide-react';
import { CARDS } from '../data/cards';
import type { CardId } from '../engine/types';

export type DeckPileVariant = 'draw' | 'discard' | 'lost' | 'scavenge';

interface DeckPileProps {
  variant: DeckPileVariant;
  count: number;
  /** Top card defId shown face-up on the Resting (Discard) pile. */
  topCardId?: CardId | null;
  /** Triggers a brief card-flip animation (used on Town Scavenge Deck at Dawn). */
  flipping?: boolean;
  onClick?: () => void;
  id?: string;
  compact?: boolean;
}

function getTopCardAccent(cardId: CardId): {
  border: string;
  bar: string;
  text: string;
} {
  const cat = CARDS[cardId].category;
  if (cat === 'ALLY') {
    return {
      border: 'border-emerald-500/70',
      bar: 'bg-emerald-500/20 text-emerald-300',
      text: 'text-emerald-200',
    };
  }
  if (cat === 'WEAPON') {
    return {
      border: 'border-rose-500/70',
      bar: 'bg-rose-500/20 text-rose-300',
      text: 'text-rose-200',
    };
  }
  if (cat === 'PROVISION') {
    return {
      border: 'border-cyan-500/70',
      bar: 'bg-cyan-500/20 text-cyan-300',
      text: 'text-cyan-200',
    };
  }
  return {
    border: 'border-amber-500/70',
    bar: 'bg-amber-500/20 text-amber-300',
    text: 'text-amber-200',
  };
}

/**
 * Physical stacked tabletop card pile component.
 * Renders layered 3D bottom/side edges scaling with remaining card count,
 * tactical card backs, face-up top Resting card, charred Lost stack,
 * or weathered hazard-striped Town Scavenge Deck.
 */
export function DeckPile({
  variant,
  count,
  topCardId = null,
  flipping = false,
  onClick,
  id,
  compact = false,
}: DeckPileProps) {
  // Compute visible 3D stack thickness (0 to 5 layered card edges)
  const stackLayers =
    count <= 0
      ? 0
      : count === 1
        ? 1
        : count <= 3
          ? 2
          : count <= 6
            ? 3
            : count <= 14
              ? 4
              : 5;

  const sizeClass =
    variant === 'scavenge'
      ? 'w-[70px] h-[98px]'
      : compact
        ? 'w-[74px] h-[106px]'
        : 'w-[80px] h-[114px] sm:w-[88px] sm:h-[126px]';

  const label =
    variant === 'draw'
      ? 'DRAW'
      : variant === 'discard'
        ? 'RESTING'
        : variant === 'lost'
          ? 'LOST'
          : 'TOWN DECK';

  const tiltClass =
    variant === 'discard'
      ? 'rotate-[2.5deg] hover:rotate-0'
      : variant === 'lost'
        ? '-rotate-[2deg] hover:rotate-0'
        : '';

  const badgeColors =
    variant === 'draw'
      ? 'border-cyan-500/65 bg-[#0b0d10] text-cyan-300'
      : variant === 'discard'
        ? 'border-amber-500/65 bg-[#0b0d10] text-amber-300'
        : variant === 'lost'
          ? 'border-rose-500/65 bg-[#0b0d10] text-rose-300'
          : 'border-amber-500/70 bg-[#0b0d10] text-amber-300';

  const edgeColor =
    variant === 'draw'
      ? 'border-cyan-900/70 bg-[#151b24]'
      : variant === 'discard'
        ? 'border-amber-900/65 bg-[#1b1814]'
        : variant === 'lost'
          ? 'border-rose-950 bg-[#1a1013]'
          : 'border-amber-900/75 bg-[#201911]';

  const InteractiveTag = onClick ? 'button' : 'div';
  const topCard = topCardId ? CARDS[topCardId] : null;
  const topAccent = topCardId ? getTopCardAccent(topCardId) : null;

  return (
    <InteractiveTag
      id={id}
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={`${label} pile (${count} cards)`}
      title={
        onClick
          ? `Inspect ${label} pile (${count} card${count === 1 ? '' : 's'})`
          : `${label}: ${count} cards remaining`
      }
      className={`group relative flex flex-col items-center shrink-0 select-none ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      <div
        className={`relative ${sizeClass} transition-transform duration-200 ${tiltClass} ${
          onClick ? 'group-hover:-translate-y-1' : ''
        } ${flipping ? 'animate-scavenge-flip' : ''}`}
      >
        {/* Layered 3D bottom/side stacked card edges */}
        {Array.from({ length: Math.max(0, stackLayers - 1) }, (_, idx) => {
          const depth = stackLayers - 1 - idx;
          return (
            <div
              key={idx}
              aria-hidden="true"
              style={{
                transform: `translate(${depth * 1.5}px, ${depth * 2}px)`,
              }}
              className={`pointer-events-none absolute inset-0 rounded-md border shadow-sm ${edgeColor}`}
            />
          );
        })}

        {/* Top Card Surface (or Empty Dashed Playmat Card Slot) */}
        {count === 0 ? (
          <div
            className={`relative flex h-full w-full flex-col items-center justify-center rounded-md border border-dashed bg-[#0b0d10]/70 p-1.5 text-center ${
              variant === 'lost'
                ? 'border-rose-900/60 text-rose-500/50'
                : variant === 'discard'
                  ? 'border-amber-900/55 text-amber-500/45'
                  : variant === 'scavenge'
                    ? 'border-amber-800/55 text-amber-500/50'
                    : 'border-cyan-900/55 text-cyan-500/50'
            }`}
          >
            {variant === 'lost' ? (
              <Flame className="h-4 w-4 opacity-50" />
            ) : variant === 'discard' ? (
              <Shield className="h-4 w-4 opacity-45" />
            ) : variant === 'scavenge' ? (
              <Compass className="h-4 w-4 opacity-45" />
            ) : (
              <Skull className="h-4 w-4 opacity-45" />
            )}
            <span className="mt-1 font-display text-[9px] font-bold uppercase tracking-widest opacity-70">
              Empty
            </span>
          </div>
        ) : variant === 'discard' && topCard && topAccent ? (
          /* Resting Pile: Top Discarded Card Face-Up */
          <div
            className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-md border-2 bg-gradient-to-b from-[#171b22] to-[#0e1116] p-1.5 text-left shadow-lg ${topAccent.border}`}
          >
            <div className="pointer-events-none absolute inset-[2px] rounded-[4px] border border-white/10" />
            <div className="relative z-10">
              <p className="font-display text-[10px] font-extrabold uppercase leading-tight text-[#e6e2d8] line-clamp-2">
                {topCard.name}
              </p>
              <span
                className={`mt-0.5 inline-block rounded-sm px-1 py-[1px] text-[7px] font-extrabold uppercase tracking-wider ${topAccent.bar}`}
              >
                {topCard.category.replace('_', ' ')}
              </span>
            </div>
            <div className="relative z-10 flex items-center justify-center rounded-sm border border-white/8 bg-black/35 py-2">
              <span className={`font-display text-[9px] font-bold uppercase tracking-widest ${topAccent.text}`}>
                TOP CARD
              </span>
            </div>
            <p className="relative z-10 text-[7px] leading-tight text-slate-400 line-clamp-2">
              {topCard.description}
            </p>
          </div>
        ) : variant === 'lost' ? (
          /* Lost Pile: Charred Crimson Card Stack with Skull/Burn Emblem */
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-md border-2 border-rose-700/75 bg-gradient-to-b from-[#241016] via-[#170b0f] to-[#0d0709] p-2 shadow-lg">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(225,29,72,0.45) 0%, transparent 72%)',
              }}
            />
            <div className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-rose-500/25" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-sm border border-rose-500/40 bg-rose-950/70">
                <Skull className="h-5 w-5 text-rose-400" />
                <Flame className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 text-amber-500" />
              </div>
              <span className="mt-1.5 font-display text-[9px] font-extrabold uppercase tracking-widest text-rose-300/90">
                PERMANENT
              </span>
            </div>
          </div>
        ) : variant === 'scavenge' ? (
          /* Town Scavenge Deck: Weathered Amber / Hazard-Striped Town Stack */
          <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-md border-2 border-amber-600/75 bg-gradient-to-b from-[#231b11] via-[#17130e] to-[#0f0c09] shadow-lg">
            <div className="h-2 w-full hazard-stripes border-b border-amber-500/40" />
            <div className="relative flex flex-1 flex-col items-center justify-center px-1 text-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-amber-500/45 bg-amber-950/60">
                <Compass className="h-4 w-4 text-amber-400" />
              </div>
              <span className="mt-1 font-display text-[9px] font-extrabold uppercase tracking-widest text-amber-200/90 leading-none">
                TOWN
              </span>
            </div>
            <div className="h-2 w-full hazard-stripes border-t border-amber-500/40" />
          </div>
        ) : (
          /* Draw Pile: Dark Tactical Card Back with Last Bastion Crest */
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-md border-2 border-[#394558] bg-gradient-to-b from-[#1a202b] via-[#12161e] to-[#0c0f15] p-2 shadow-lg group-hover:border-cyan-400/70 transition-colors">
            {/* Subtle diagonal tactical weave */}
            <div
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, rgba(148,163,184,0.16) 0 1px, transparent 1px 6px)',
              }}
            />
            <div className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-cyan-400/20" />
            {/* Last Bastion Watchtower/Skull Crest */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-cyan-500/40 bg-[#0b0d10]/85 shadow-inner">
                <svg
                  viewBox="0 0 32 32"
                  className="h-6 w-6 text-amber-400"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M9 27 L11 12 L21 12 L23 27 Z"
                    fill="currentColor"
                    fillOpacity="0.18"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M8 12 L10 6 L22 6 L24 12 Z"
                    fill="currentColor"
                    fillOpacity="0.3"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <rect x="13" y="8" width="6" height="2" fill="#67e8f9" />
                  <line
                    x1="6"
                    y1="27"
                    x2="26"
                    y2="27"
                    stroke="#67e8f9"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
              <span className="mt-1.5 font-display text-[8px] font-extrabold uppercase tracking-[0.2em] text-slate-300">
                BASTION
              </span>
            </div>
          </div>
        )}

        {/* Corner Count Badge */}
        <span
          className={`font-mono-num absolute -top-2 -right-2 z-20 flex min-w-[22px] items-center justify-center rounded-sm border px-1 py-0.5 text-[10px] font-extrabold shadow-md ${badgeColors}`}
        >
          {count}
        </span>
      </div>

      {/* Micro Pile Label */}
      <span className="mt-1.5 font-display text-[10px] font-extrabold uppercase tracking-widest text-slate-400 group-hover:text-[#e6e2d8] transition-colors">
        {label}
      </span>
    </InteractiveTag>
  );
}
