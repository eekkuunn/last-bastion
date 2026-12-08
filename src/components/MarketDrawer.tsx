import { Coins, RefreshCw, ShoppingBag } from 'lucide-react';
import { CARDS, STAPLE_CARD_IDS } from '../data/cards';
import { useGameStore } from '../engine/store';
import type { PlayerState } from '../engine/types';
import { GameCard } from './GameCard';

interface MarketDrawerProps {
  player: PlayerState;
}

export function MarketDrawer({ player }: MarketDrawerProps) {
  const phase = useGameStore((s) => s.phase);
  const market = useGameStore((s) => s.market);
  const compound = useGameStore((s) => s.compound);
  const buyStapleCard = useGameStore((s) => s.buyStapleCard);
  const buyMarketCard = useGameStore((s) => s.buyMarketCard);
  const workshopSwapTradeRow = useGameStore((s) => s.workshopSwapTradeRow);

  const isDay = phase === 'DAY';
  const hasWorkshop = compound.buildings.includes('workshop');
  const canWorkshopSwap =
    isDay &&
    hasWorkshop &&
    !market.workshopSwapUsedToday &&
    market.marketDeck.length > 0;

  const getDisplayCost = (cardId: keyof typeof CARDS): number => {
    const def = CARDS[cardId];
    const isTrapOrBarricade =
      def.category === 'TRAP' || def.category === 'BARRICADE';
    if (isTrapOrBarricade && hasWorkshop) {
      return Math.max(1, def.cost - 1);
    }
    return def.cost;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        {/* Always-Available Staples */}
        <div className="shrink-0">
          <div className="mb-2 flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Staples
            </h3>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {STAPLE_CARD_IDS.map((cardId) => {
              const def = CARDS[cardId];
              const cost = getDisplayCost(cardId);
              const canBuy = isDay && player.scrap >= cost;

              return (
                <GameCard
                  key={cardId}
                  cardId={cardId}
                  cost={cost}
                  originalCost={def.cost}
                  playable={canBuy || isDay}
                  size="market"
                  footer={
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => buyStapleCard(player.id, cardId)}
                      className={`w-full inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider transition-colors ${
                        canBuy
                          ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3 w-3" />
                      <span className="font-mono-num">Buy {cost}</span>
                    </button>
                  }
                />
              );
            })}
          </div>
        </div>

        {/* Vertical Divider on XL */}
        <div className="hidden xl:block w-px self-stretch bg-zinc-800" />

        {/* Rotating Trade Row (5 Face-Up Tabletop Cards) */}
        <div className="flex-1 min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                Rotating Trade Row ({market.tradeRow.length}/5)
              </h3>
              <span className="font-mono-num rounded bg-zinc-950 border border-zinc-800 px-2 py-0.5 text-[11px] text-slate-400">
                Market Deck: {market.marketDeck.length}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              {hasWorkshop ? (
                <span className="font-semibold text-cyan-300">
                  Workshop: Traps/Barricades -1 Scrap (min 1)
                  {!market.workshopSwapUsedToday && isDay
                    ? ' • Free Swap Ready'
                    : ' • Swap Used'}
                </span>
              ) : (
                <span className="text-slate-400">
                  Purchased cards go to Resting (Discard)
                </span>
              )}
            </div>
          </div>

          {market.tradeRow.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/40 p-6 text-center text-xs text-zinc-500">
              Market Trade Row is empty.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {market.tradeRow.map((card) => {
                const def = CARDS[card.defId];
                const cost = getDisplayCost(card.defId);
                const canBuy = isDay && player.scrap >= cost;

                return (
                  <GameCard
                    key={card.instanceId}
                    cardId={card.defId}
                    cost={cost}
                    originalCost={def.cost}
                    playable={canBuy || isDay}
                    size="market"
                    className="hover:-translate-y-1"
                    footer={
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() =>
                            buyMarketCard(player.id, card.instanceId)
                          }
                          className={`flex-1 inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider transition-colors ${
                            canBuy
                              ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer'
                              : 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="h-3 w-3" />
                          <span className="font-mono-num">Buy {cost}</span>
                        </button>

                        {canWorkshopSwap && (
                          <button
                            type="button"
                            title="Workshop Free Swap: cycle this card out of the Trade Row"
                            onClick={() =>
                              workshopSwapTradeRow(player.id, card.instanceId)
                            }
                            className="inline-flex items-center justify-center rounded-md border border-cyan-500/45 bg-cyan-500/15 p-1 text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
