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
      ? 'border-[#35312b] bg-[#12110f] text-[#e5dcc8]'
      : variant === 'discard'
        ? 'border-[#c86d1f] bg-[#12110f] text-[#c86d1f]'
        : variant === 'lost'
          ? 'border-[#9b1c1c] bg-[#12110f] text-[#d9534f]'
          : 'border-[#c86d1f] bg-[#12110f] text-[#c86d1f]';

  const edgeColor =
    variant === 'draw'
      ? 'border-[#35312b] bg-[#1c1a17]'
      : variant === 'discard'
        ? 'border-[#4a3928] bg-[#211c16]'
        : variant === 'lost'
          ? 'border-[#4d1c1c] bg-[#1c1212]'
          : 'border-[#543a1f] bg-[#211a12]';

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
              className={`pointer-events-none absolute inset-0 rounded-none border-2 shadow-sm ${edgeColor}`}
            />
          );
        })}

        {/* Top Card Surface (or Empty Dashed Playmat Card Slot) */}
        {count === 0 ? (
          <div
            className={`relative flex h-full w-full flex-col items-center justify-center rounded-none border-2 border-dashed bg-[#12110f]/80 p-1.5 text-center ${
              variant === 'lost'
                ? 'border-[#4d1c1c] text-[#9b1c1c]'
                : variant === 'discard'
                  ? 'border-[#35312b] text-[#9c9484]'
                  : variant === 'scavenge'
                    ? 'border-[#543a1f] text-[#c86d1f]'
                    : 'border-[#35312b] text-[#9c9484]'
            }`}
          >
            {variant === 'lost' ? (
              <Flame className="h-4 w-4 opacity-60" />
            ) : variant === 'discard' ? (
              <Shield className="h-4 w-4 opacity-50" />
            ) : variant === 'scavenge' ? (
              <Compass className="h-4 w-4 opacity-50" />
            ) : (
              <Skull className="h-4 w-4 opacity-50" />
            )}
            <span className="mt-1 font-display text-[9px] font-bold uppercase tracking-widest opacity-80">
              EMPTY
            </span>
          </div>
        ) : variant === 'discard' && topCard && topAccent ? (
          /* Resting Pile: Top Discarded Card Face-Up */
          <div
            className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-none border-2 bg-[#1c1a17] p-1.5 text-left shadow-[3px_3px_0px_#000] ${topAccent.border}`}
          >
            <div className="relative z-10">
              <p className="font-display text-[10px] font-bold uppercase leading-tight text-[#e5dcc8] line-clamp-2">
                {topCard.name}
              </p>
              <span className="mt-0.5 inline-block bg-[#12110f] border border-[#35312b] px-1 py-[1px] font-mono-num text-[7px] font-bold uppercase text-[#c86d1f]">
                {topCard.category.replace('_', ' ')}
              </span>
            </div>
            <div className="relative z-10 flex items-center justify-center border border-[#35312b] bg-[#12110f] py-2">
              <span className="font-display text-[9px] font-bold uppercase tracking-widest text-[#e5dcc8]">
                TOP CARD
              </span>
            </div>
            <p className="relative z-10 font-typewriter text-[7px] leading-tight text-[#9c9484] line-clamp-2">
              {topCard.description}
            </p>
          </div>
        ) : variant === 'lost' ? (
          /* Lost Pile: Charred Crimson Card Stack */
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-none border-2 border-[#9b1c1c] bg-[#1d1212] p-2 shadow-[3px_3px_0px_#000]">
            <div className="pointer-events-none absolute inset-[3px] border border-[#9b1c1c]/40" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="relative flex h-8 w-8 items-center justify-center border border-[#9b1c1c] bg-[#12110f]">
                <Skull className="h-4 w-4 text-[#d9534f]" />
                <Flame className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 text-[#c86d1f]" />
              </div>
              <span className="mt-1.5 font-display text-[9px] font-bold uppercase tracking-widest text-[#d9534f]">
                LOST
              </span>
            </div>
          </div>
        ) : variant === 'scavenge' ? (
          /* Town Scavenge Deck: Weathered Ochre / Hazard-Striped Stack */
          <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-none border-2 border-[#c86d1f] bg-[#1c1813] shadow-[3px_3px_0px_#000]">
            <div className="h-2 w-full hazard-stripes border-b border-[#12110f]" />
            <div className="relative flex flex-1 flex-col items-center justify-center px-1 text-center">
              <Compass className="h-5 w-5 text-[#c86d1f]" />
              <span className="mt-1 font-display text-[9px] font-bold uppercase tracking-widest text-[#e5dcc8] leading-none">
                TOWN
              </span>
            </div>
            <div className="h-2 w-full hazard-stripes border-t border-[#12110f]" />
          </div>
        ) : (
          /* Draw Pile: Weathered Card Back with Watchtower Crest */
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-none border-2 border-[#35312b] bg-[#1c1a17] p-2 shadow-[3px_3px_0px_#000] group-hover:border-[#c86d1f] transition-colors">
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, rgba(229,220,200,0.16) 0 1px, transparent 1px 6px)',
              }}
            />
            <div className="pointer-events-none absolute inset-[3px] border border-[#35312b]" />
            <div className="relative z-10 flex flex-col items-center">
              <svg
                viewBox="0 0 32 32"
                className="h-7 w-7 text-[#c86d1f]"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M9 27 L11 12 L21 12 L23 27 Z"
                  fill="currentColor"
                  fillOpacity="0.18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="M8 12 L10 6 L22 6 L24 12 Z"
                  fill="currentColor"
                  fillOpacity="0.3"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <rect x="13" y="8" width="6" height="2" fill="#e5dcc8" />
                <line
                  x1="6"
                  y1="27"
                  x2="26"
                  y2="27"
                  stroke="#e5dcc8"
                  strokeWidth="1.5"
                />
              </svg>
              <span className="mt-1 font-display text-[9px] font-bold uppercase tracking-[0.2em] text-[#e5dcc8]">
                BASTION
              </span>
            </div>
          </div>
        )}

        {/* Corner Count Badge */}
        <span
          className={`font-mono-num absolute -top-2 -right-2 z-20 flex min-w-[22px] items-center justify-center rounded-none border-2 px-1 py-0.5 text-[10px] font-bold shadow-[2px_2px_0px_#000] ${badgeColors}`}
        >
          {count}
        </span>
      </div>

      {/* Micro Pile Label */}
      <span className="mt-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-[#9c9484] group-hover:text-[#e5dcc8] transition-colors">
        {label}
      </span>
    </InteractiveTag>
  );
}
