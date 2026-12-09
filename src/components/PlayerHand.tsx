import { useEffect, useState } from 'react';
import {
  Crosshair,
  Heart,
  Layers,
  Shield,
  Skull,
  Swords,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { ZOMBIES } from '../data/zombies';
import { useGameStore } from '../engine/store';
import type { CardInstance, PlayerState } from '../engine/types';
import {
  areSeatsAdjacent,
  getEffectiveTowerOwner,
  isAdjacentTargetingBlocked,
} from '../engine/utils';
import { DeckPile } from './DeckPile';
import { GameCard } from './GameCard';
import { getTimingBadge, type PendingUiAction, type TargetRange } from './uiTypes';

interface PlayerHandProps {
  player: PlayerState;
  pendingAction: PendingUiAction;
  onSetPendingAction: (action: PendingUiAction) => void;
}

type InspectPile = 'DRAW' | 'DISCARD' | 'LOST' | null;

export function PlayerHand({
  player,
  pendingAction,
  onSetPendingAction,
}: PlayerHandProps) {
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const sendToScavenge = useGameStore((s) => s.sendToScavenge);
  const playDayCard = useGameStore((s) => s.playDayCard);
  const playNightCard = useGameStore((s) => s.playNightCard);

  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [inspectPile, setInspectPile] = useState<InspectPile>(null);

  useEffect(() => {
    setExpandedCardId(null);
    setHoveredCardId(null);
  }, [player.id, phase]);

  const stateSnapshot = useGameStore.getState();
  const effectiveOrigin = getEffectiveTowerOwner(stateSnapshot, player);
  const howlerBlocked = isAdjacentTargetingBlocked(stateSnapshot);

  const isDay = phase === 'DAY';
  const isNight = phase === 'NIGHT';
  const isCoop = players.length > 1;
  const hasSniperNest =
    !player.tower.fallen && player.tower.upgrades.includes('sniper_nest');
  const armableWeaponsInHand = player.hand.filter(
    (c) => CARDS[c.defId].canArmScavenge,
  );

  const hasTargetableZombieInRange = (range: TargetRange): boolean => {
    if (!effectiveOrigin) return false;
    return players.some((p) => {
      if (p.tower.fallen || p.tower.lane.length === 0) return false;
      if (
        p.tower.lane.some((z) =>
          ZOMBIES[z.defId].keywords.includes('GLOBAL_TARGETABLE'),
        )
      ) {
        return true;
      }
      if (range === 'ANY') return true;
      if (p.id === effectiveOrigin.id) return true;
      if (
        range === 'OWN_OR_ADJACENT' &&
        areSeatsAdjacent(effectiveOrigin, p) &&
        !howlerBlocked
      ) {
        return true;
      }
      return false;
    });
  };

  const getNightAttackRange = (card: CardInstance): TargetRange => {
    const def = CARDS[card.defId];
    const effect = def.nightEffects[0];
    if (!effect) return 'OWN';
    if (effect.type === 'DEAL_DAMAGE') {
      if (effect.target === 'ANY_LANE_SINGLE') return 'ANY';
      if (
        effect.target === 'OWN_OR_ADJACENT_LANE_SINGLE' ||
        (def.category === 'WEAPON' && hasSniperNest)
      ) {
        return 'OWN_OR_ADJACENT';
      }
      return 'OWN';
    }
    if (
      (effect.type === 'DEAL_SPLASH_DAMAGE' ||
        effect.type === 'DEAL_AOE_DAMAGE') &&
      def.category === 'WEAPON' &&
      hasSniperNest
    ) {
      return 'OWN_OR_ADJACENT';
    }
    return 'OWN';
  };

  const isCardPlayableInPhase = (card: CardInstance): boolean => {
    const def = CARDS[card.defId];
    if (isDay) {
      return def.timing === 'DAY' || def.timing === 'DAY_OR_NIGHT';
    }
    if (isNight) {
      if (def.timing === 'DAY') return false;
      const onlyDealsDamage =
        def.nightEffects.length > 0 &&
        def.nightEffects.every(
          (e) =>
            e.type === 'DEAL_DAMAGE' ||
            e.type === 'DEAL_SPLASH_DAMAGE' ||
            e.type === 'DEAL_AOE_DAMAGE',
        );
      if (onlyDealsDamage) {
        return hasTargetableZombieInRange(getNightAttackRange(card));
      }
      return true;
    }
    return false;
  };

  const handleCardClick = (card: CardInstance) => {
    const def = CARDS[card.defId];

    if (pendingAction?.type === 'SEND_WITH_WEAPON') {
      if (def.canArmScavenge && card.instanceId !== pendingAction.allyInstanceId) {
        sendToScavenge(player.id, pendingAction.allyInstanceId, card.instanceId);
        onSetPendingAction(null);
        setExpandedCardId(null);
      }
      return;
    }

    if (!isCardPlayableInPhase(card)) return;

    if (
      (isDay &&
        (def.id === 'survivor' || def.id === 'scout' || def.id === 'mechanic')) ||
      (isNight && (def.id === 'survivor' || def.id === 'sharpshooter'))
    ) {
      setExpandedCardId((prev) =>
        prev === card.instanceId ? null : card.instanceId,
      );
      return;
    }

    if (isDay && def.id === 'salvage_kit') {
      setExpandedCardId(null);
      onSetPendingAction({
        type: 'SALVAGE_CULL',
        cardInstanceId: card.instanceId,
      });
      return;
    }

    if (isNight && def.id === 'mechanic') {
      setExpandedCardId(null);
      const trapCount = effectiveOrigin?.tower.placedTraps.length ?? 0;
      if (trapCount === 0) {
        playNightCard(player.id, card.instanceId, {
          mechanicBoostTarget: 'BARRICADE',
        });
      } else {
        onSetPendingAction({
          type: 'MECHANIC_NIGHT_BOOST',
          cardInstanceId: card.instanceId,
        });
      }
      return;
    }

    const activeEffect = isDay
      ? def.dayEffects.find((e) => e.type !== 'SCAVENGE') ?? def.dayEffects[0]
      : def.nightEffects[0];

    if (
      isCoop &&
      activeEffect?.type === 'REPAIR_TOWER' &&
      activeEffect.target === 'SELF_OR_ADJACENT_TOWER'
    ) {
      setExpandedCardId(null);
      onSetPendingAction({
        type: 'TARGET_TOWER',
        cardInstanceId: card.instanceId,
        cardName: def.name,
        healAmount: activeEffect.amount,
        phase: isDay ? 'DAY' : 'NIGHT',
      });
      return;
    }

    if (isDay) {
      setExpandedCardId(null);
      playDayCard(player.id, card.instanceId, {
        targetPlayerId: effectiveOrigin?.id ?? player.id,
      });
      return;
    }

    if (isNight && activeEffect) {
      setExpandedCardId(null);
      const range = getNightAttackRange(card);
      const bonus =
        def.category === 'WEAPON'
          ? player.pendingWeaponBoost + (hasSniperNest ? 1 : 0)
          : 0;

      if (activeEffect.type === 'DEAL_DAMAGE') {
        onSetPendingAction({
          type: 'TARGET_ZOMBIE',
          cardInstanceId: card.instanceId,
          effectIndex: 0,
          cardName: def.name,
          damagePreview: `${activeEffect.amount + bonus} DMG${activeEffect.ignoresArmor ? ' (Ignores Armor)' : ''}`,
          range,
        });
        return;
      }

      if (activeEffect.type === 'DEAL_SPLASH_DAMAGE') {
        onSetPendingAction({
          type: 'TARGET_ZOMBIE',
          cardInstanceId: card.instanceId,
          effectIndex: 0,
          cardName: def.name,
          damagePreview: `${activeEffect.primaryDamage + bonus} DMG + ${activeEffect.splashDamage} Splash`,
          range,
        });
        return;
      }

      if (
        activeEffect.type === 'DEAL_AOE_DAMAGE' &&
        isCoop &&
        range === 'OWN_OR_ADJACENT'
      ) {
        onSetPendingAction({
          type: 'TARGET_LANE_AOE',
          source: 'CARD',
          cardInstanceId: card.instanceId,
          cardName: def.name,
          damagePreview: `${activeEffect.amount + bonus} DMG to All`,
          range,
        });
        return;
      }

      playNightCard(player.id, card.instanceId, {
        effectIndex: 0,
        targetPlayerId: effectiveOrigin?.id ?? player.id,
      });
    }
  };

  const pileCards: CardInstance[] =
    inspectPile === 'DRAW'
      ? player.deck
      : inspectPile === 'DISCARD'
        ? player.discard
        : inspectPile === 'LOST'
          ? player.lost
          : [];

  const pileTitle =
    inspectPile === 'DRAW'
      ? `${player.name}'s Draw Pile (${player.deck.length})`
      : inspectPile === 'DISCARD'
        ? `${player.name}'s Resting / Discard (${player.discard.length})`
        : inspectPile === 'LOST'
          ? `${player.name}'s Lost / Removed (${player.lost.length})`
          : '';

  const topDiscardCardId =
    player.discard.length > 0
      ? player.discard[player.discard.length - 1].defId
      : null;

  const handCount = player.hand.length;
  const overlapClass =
    handCount <= 5
      ? '-ml-3 sm:-ml-4'
      : handCount <= 7
        ? '-ml-7 sm:-ml-8'
        : '-ml-10 sm:-ml-12';

  const renderCardChoicePopover = (card: CardInstance) => {
    const def = CARDS[card.defId];
    const displayName = card.isDutySurvivor ? 'Daily Volunteer' : def.name;
    const isDayScavengeCard =
      isDay &&
      (def.id === 'survivor' || def.id === 'scout' || def.id === 'mechanic');
    const canSurvivorAttack =
      def.id === 'survivor' && hasTargetableZombieInRange('OWN');
    const canSharpshooterAttack =
      def.id === 'sharpshooter' && hasTargetableZombieInRange('ANY');

    return (
      <div
        className={`${
          isDayScavengeCard ? 'w-72 max-w-[88vw]' : 'w-56'
        } rounded-none border-2 border-[#c86d1f] bg-[#1c1a17] p-2.5 shadow-[5px_5px_0px_#000]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-2 border-b-2 border-[#35312b] pb-1.5">
          <div className="min-w-0">
            <span className="block font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8]">
              {displayName}
            </span>
            {card.isDutySurvivor && (
              <span className="block font-mono-num text-[8px] font-bold uppercase tracking-wider text-[#c86d1f]">
                FREE EACH DAWN &bull; EXHAUSTS AT NIGHT&apos;S END
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpandedCardId(null)}
            className="p-0.5 text-[#9c9484] hover:text-[#e5dcc8] cursor-pointer"
            aria-label="Cancel card choice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {isDay && def.id === 'survivor' && (
            <>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    sendToScavenge(player.id, card.instanceId);
                    setExpandedCardId(null);
                  }}
                  className="w-full rounded-none border-2 border-[#c86d1f] bg-[#c86d1f]/20 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:bg-[#c86d1f] hover:text-[#12110f] cursor-pointer"
                >
                  Send to Town (Unarmed)
                </button>
                <p className="border-l-2 border-[#c86d1f] bg-[#12110f] px-2 py-1 font-typewriter text-[10px] leading-snug text-[#9c9484]">
                  <strong className="font-display uppercase text-[#c86d1f]">
                    UNARMED:
                  </strong>{' '}
                  Risky — keeps your Weapons for Night, but Lethal Town Hazards
                  will kill them (
                  <strong className="text-[#d9534f]">LOST</strong>).
                </p>
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  disabled={armableWeaponsInHand.length === 0}
                  onClick={() => {
                    setExpandedCardId(null);
                    onSetPendingAction({
                      type: 'SEND_WITH_WEAPON',
                      allyInstanceId: card.instanceId,
                      allyName: displayName,
                    });
                  }}
                  className={`w-full rounded-none border-2 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
                    armableWeaponsInHand.length > 0
                      ? 'border-[#9b1c1c] bg-[#9b1c1c]/25 text-[#e5dcc8] hover:bg-[#9b1c1c] cursor-pointer'
                      : 'border-[#35312b] bg-[#12110f] text-[#5c564c] cursor-not-allowed'
                  }`}
                >
                  Send with Weapon (Armed)
                </button>
                <p className="border-l-2 border-[#4d5d42] bg-[#12110f] px-2 py-1 font-typewriter text-[10px] leading-snug text-[#9c9484]">
                  <strong className="font-display uppercase text-[#9db384]">
                    ARMED (Recommended if solo):
                  </strong>{' '}
                  Safer — attach a Weapon to survive Armed Hazards (both return
                  to Resting at Dawn). Or send 2+ Survivors together for a
                  Paired Check.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  playDayCard(player.id, card.instanceId, {
                    effectIndex: 1,
                    targetPlayerId: effectiveOrigin?.id ?? player.id,
                  });
                  setExpandedCardId(null);
                }}
                className="w-full inline-flex items-center justify-center gap-1 rounded-none border-2 border-[#4d5d42] bg-[#4d5d42]/25 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:bg-[#4d5d42] cursor-pointer"
              >
                <Heart className="h-3 w-3" />
                Repair Tower (+1 HP)
              </button>
            </>
          )}

          {isDay && def.id === 'scout' && (
            <>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    sendToScavenge(player.id, card.instanceId);
                    setExpandedCardId(null);
                  }}
                  className="w-full rounded-none border-2 border-[#c86d1f] bg-[#c86d1f]/20 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:bg-[#c86d1f] hover:text-[#12110f] cursor-pointer"
                >
                  Send to Town (Unarmed)
                </button>
                <p className="border-l-2 border-[#c86d1f] bg-[#12110f] px-2 py-1 font-typewriter text-[10px] leading-snug text-[#9c9484]">
                  <strong className="font-display uppercase text-[#c86d1f]">
                    UNARMED:
                  </strong>{' '}
                  Risky — keeps your Weapons for Night, but Lethal Town Hazards
                  will kill them (
                  <strong className="text-[#d9534f]">LOST</strong>).
                </p>
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  disabled={armableWeaponsInHand.length === 0}
                  onClick={() => {
                    setExpandedCardId(null);
                    onSetPendingAction({
                      type: 'SEND_WITH_WEAPON',
                      allyInstanceId: card.instanceId,
                      allyName: displayName,
                    });
                  }}
                  className={`w-full rounded-none border-2 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
                    armableWeaponsInHand.length > 0
                      ? 'border-[#9b1c1c] bg-[#9b1c1c]/25 text-[#e5dcc8] hover:bg-[#9b1c1c] cursor-pointer'
                      : 'border-[#35312b] bg-[#12110f] text-[#5c564c] cursor-not-allowed'
                  }`}
                >
                  Send with Weapon (Armed)
                </button>
                <p className="border-l-2 border-[#4d5d42] bg-[#12110f] px-2 py-1 font-typewriter text-[10px] leading-snug text-[#9c9484]">
                  <strong className="font-display uppercase text-[#9db384]">
                    ARMED (Recommended if solo):
                  </strong>{' '}
                  Safer — attach a Weapon to survive Armed Hazards (both return
                  to Resting at Dawn). Or send 2+ Survivors together for a
                  Paired Check.
                </p>
              </div>
            </>
          )}

          {isDay && def.id === 'mechanic' && (
            <>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    sendToScavenge(player.id, card.instanceId);
                    setExpandedCardId(null);
                  }}
                  className="w-full rounded-none border-2 border-[#c86d1f] bg-[#c86d1f]/20 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:bg-[#c86d1f] hover:text-[#12110f] cursor-pointer"
                >
                  Send to Town (+1 Scrap, Unarmed)
                </button>
                <p className="border-l-2 border-[#c86d1f] bg-[#12110f] px-2 py-1 font-typewriter text-[10px] leading-snug text-[#9c9484]">
                  <strong className="font-display uppercase text-[#c86d1f]">
                    UNARMED:
                  </strong>{' '}
                  Risky — keeps your Weapons for Night, but Lethal Town Hazards
                  will kill them (
                  <strong className="text-[#d9534f]">LOST</strong>).
                </p>
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  disabled={armableWeaponsInHand.length === 0}
                  onClick={() => {
                    setExpandedCardId(null);
                    onSetPendingAction({
                      type: 'SEND_WITH_WEAPON',
                      allyInstanceId: card.instanceId,
                      allyName: displayName,
                    });
                  }}
                  className={`w-full rounded-none border-2 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
                    armableWeaponsInHand.length > 0
                      ? 'border-[#9b1c1c] bg-[#9b1c1c]/25 text-[#e5dcc8] hover:bg-[#9b1c1c] cursor-pointer'
                      : 'border-[#35312b] bg-[#12110f] text-[#5c564c] cursor-not-allowed'
                  }`}
                >
                  Send with Weapon (Armed)
                </button>
                <p className="border-l-2 border-[#4d5d42] bg-[#12110f] px-2 py-1 font-typewriter text-[10px] leading-snug text-[#9c9484]">
                  <strong className="font-display uppercase text-[#9db384]">
                    ARMED (Recommended if solo):
                  </strong>{' '}
                  Safer — attach a Weapon to survive Armed Hazards (both return
                  to Resting at Dawn). Or send 2+ Survivors together for a
                  Paired Check.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  playDayCard(player.id, card.instanceId, { effectIndex: 1 });
                  setExpandedCardId(null);
                }}
                className="w-full inline-flex items-center justify-center gap-1 rounded-none border-2 border-[#35312b] bg-[#12110f] px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] cursor-pointer"
              >
                <Wrench className="h-3 w-3" />
                Next Upgrade -2 Scrap
              </button>
            </>
          )}

          {isNight && (def.id === 'survivor' || def.id === 'sharpshooter') && (
            <>
              <button
                type="button"
                disabled={
                  def.id === 'sharpshooter'
                    ? !canSharpshooterAttack
                    : !canSurvivorAttack
                }
                onClick={() => {
                  const dmg = def.id === 'sharpshooter' ? 3 : 1;
                  setExpandedCardId(null);
                  onSetPendingAction({
                    type: 'TARGET_ZOMBIE',
                    cardInstanceId: card.instanceId,
                    effectIndex: 0,
                    cardName: displayName,
                    damagePreview: `${dmg} DMG`,
                    range: def.id === 'sharpshooter' ? 'ANY' : 'OWN',
                  });
                }}
                className={`w-full inline-flex items-center justify-center gap-1 rounded-none border-2 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
                  (
                    def.id === 'sharpshooter'
                      ? canSharpshooterAttack
                      : canSurvivorAttack
                  )
                    ? 'border-[#9b1c1c] bg-[#9b1c1c]/30 text-[#e5dcc8] hover:bg-[#9b1c1c] cursor-pointer'
                    : 'border-[#35312b] bg-[#12110f] text-[#5c564c] cursor-not-allowed'
                }`}
              >
                <Crosshair className="h-3 w-3" />
                Deal {def.id === 'sharpshooter' ? 3 : 1} DMG
              </button>
              <button
                type="button"
                onClick={() => {
                  playNightCard(player.id, card.instanceId, { effectIndex: 1 });
                  setExpandedCardId(null);
                }}
                className="w-full inline-flex items-center justify-center gap-1 rounded-none border-2 border-[#4d5d42] bg-[#4d5d42]/25 px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8] hover:bg-[#4d5d42] cursor-pointer"
              >
                <Zap className="h-3 w-3" />
                Boost Weapon (+{def.id === 'sharpshooter' ? 3 : 1} DMG)
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  const dutySurvivorId =
    player.hand.find((c) => c.isDutySurvivor)?.instanceId ?? null;
  const firstDayDefenseId =
    player.hand.find((c) => {
      const d = CARDS[c.defId];
      return (
        d.timing === 'DAY' &&
        (d.category === 'BARRICADE' ||
          d.category === 'TRAP' ||
          d.category === 'PERMANENT_DEFENSE')
      );
    })?.instanceId ?? null;
  const firstNightWeaponId =
    player.hand.find((c) => {
      const d = CARDS[c.defId];
      return d.category === 'WEAPON' && isCardPlayableInPhase(c);
    })?.instanceId ?? null;

  const getCardTutorialAttr = (card: CardInstance): string | undefined => {
    if (card.instanceId === dutySurvivorId) return 'duty-survivor';
    if (isDay && card.instanceId === firstDayDefenseId) return 'day-defense';
    if (isNight && card.instanceId === firstNightWeaponId) return 'night-weapon';
    return undefined;
  };

  const expandedCardObj = expandedCardId
    ? player.hand.find((c) => c.instanceId === expandedCardId) ?? null
    : null;

  return (
    <>
      <section
        data-tour="hand"
        className="relative z-20 shrink-0 border-t-2 border-[#35312b] bg-[#12110f] lg:overflow-visible"
      >
        <div className="mx-auto max-w-[1680px] px-2.5 pt-2 pb-2 lg:px-3 lg:pt-1.5 lg:pb-1.5 lg:overflow-visible">
          {/* Hand Context Bar */}
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#e5dcc8]">
                {isCoop ? `${player.name}'S HAND` : 'YOUR HAND'} ({handCount})
              </h2>

              {player.tower.fallen && effectiveOrigin && (
                <span className="border border-[#c86d1f] bg-[#1c1a17] px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#c86d1f]">
                  EVACUATED → {effectiveOrigin.name.toUpperCase()}
                </span>
              )}

              {pendingAction?.type === 'SEND_WITH_WEAPON' ? (
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 border-2 border-[#c86d1f] bg-[#c86d1f]/20 px-2 py-0.5 text-[11px] font-bold text-[#e5dcc8]">
                    <Swords className="h-3 w-3 text-[#c86d1f]" />
                    Tap a Weapon to arm {pendingAction.allyName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSetPendingAction(null)}
                    className="border-2 border-[#35312b] bg-[#1c1a17] px-2 py-0.5 font-display text-[10px] font-bold uppercase text-[#e5dcc8] cursor-pointer"
                  >
                    CANCEL
                  </button>
                </div>
              ) : (
                <span className="hidden md:inline font-typewriter text-[11px] text-[#9c9484]">
                  {isDay
                    ? 'Play Day cards or hold them for Night combat.'
                    : isNight
                      ? 'Tap highlighted Night cards to engage zombies or boost weapons.'
                      : 'Resolve phase prompt to continue.'}
                </span>
              )}
            </div>

            <span className="font-mono-num text-[10px] uppercase tracking-widest text-[#9c9484] lg:hidden">
              SWIPE CARDS →
            </span>
            <span className="hidden lg:inline font-mono-num text-[10px] uppercase tracking-widest text-[#9c9484]">
              CLICK CARD STACKS TO INSPECT
            </span>
          </div>

          {/* MOBILE (< 1024px): Horizontally Swipeable Card Strip + Stacked Piles Row */}
          <div className="lg:hidden space-y-3">
            {expandedCardObj && (
              <div className="flex justify-center pb-1">
                {renderCardChoicePopover(expandedCardObj)}
              </div>
            )}

            {handCount === 0 ? (
              <div className="flex h-36 items-center justify-center border-2 border-dashed border-[#35312b] bg-[#1c1a17] font-display text-xs font-bold uppercase tracking-widest text-[#9c9484]">
                No cards remaining in hand.
              </div>
            ) : (
              <div className="flex flex-nowrap items-end gap-3 overflow-x-auto px-2 pt-2 pb-3 snap-x snap-mandatory">
                {player.hand.map((card) => {
                  const def = CARDS[card.defId];
                  const playable = isCardPlayableInPhase(card);
                  const isExpanded = expandedCardId === card.instanceId;
                  const isWeaponAttachTarget =
                    pendingAction?.type === 'SEND_WITH_WEAPON' &&
                    def.canArmScavenge;
                  const isPendingTargetCard =
                    (pendingAction?.type === 'TARGET_ZOMBIE' ||
                      pendingAction?.type === 'TARGET_TOWER' ||
                      pendingAction?.type === 'TARGET_LANE_AOE') &&
                    pendingAction.cardInstanceId === card.instanceId;
                  const canInteract =
                    pendingAction?.type === 'SEND_WITH_WEAPON'
                      ? isWeaponAttachTarget
                      : playable;
                  const weaponBonus =
                    isNight && def.category === 'WEAPON'
                      ? player.pendingWeaponBoost + (hasSniperNest ? 1 : 0)
                      : 0;

                  return (
                    <div
                      key={card.instanceId}
                      data-tutorial={getCardTutorialAttr(card)}
                      className="snap-center shrink-0"
                    >
                      <GameCard
                        cardId={card.defId}
                        phaseContext={isDay ? 'DAY' : isNight ? 'NIGHT' : 'ALL'}
                        weaponBonus={weaponBonus}
                        playable={canInteract}
                        selected={isExpanded || isPendingTargetCard}
                        armTarget={isWeaponAttachTarget}
                        isDutySurvivor={Boolean(card.isDutySurvivor)}
                        disabled={!canInteract}
                        size="hand"
                        onClick={() => handleCardClick(card)}
                        footer={
                          isWeaponAttachTarget ? (
                            <div className="bg-[#c86d1f] py-0.5 text-center font-display text-[9px] font-bold uppercase tracking-wider text-[#12110f]">
                              ATTACH WEAPON
                            </div>
                          ) : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Mobile Physical Card Piles Strip */}
            <div className="flex items-end justify-around border-t-2 border-[#35312b] pt-3 pb-2">
              <DeckPile
                variant="draw"
                compact
                count={player.deck.length}
                onClick={() => setInspectPile('DRAW')}
              />
              <DeckPile
                variant="discard"
                compact
                count={player.discard.length}
                topCardId={topDiscardCardId}
                onClick={() => setInspectPile('DISCARD')}
              />
              <DeckPile
                variant="lost"
                compact
                count={player.lost.length}
                onClick={() => setInspectPile('LOST')}
              />
            </div>
          </div>

          {/* DESKTOP (>= 1024px): Left Draw Stack | Center Fanned Hand | Right Resting & Lost Stacks */}
          <div className="hidden lg:flex relative h-[224px] items-end justify-between gap-3 pb-1 overflow-visible">
            <div className="shrink-0 flex items-end pb-2 pl-1">
              <DeckPile
                id="inspect-draw-pile-btn"
                variant="draw"
                count={player.deck.length}
                onClick={() => setInspectPile('DRAW')}
              />
            </div>

            <div className="flex-1 min-w-0 flex items-end justify-center overflow-visible">
              {handCount === 0 ? (
                <div className="flex h-[180px] w-full max-w-xl items-center justify-center border-2 border-dashed border-[#35312b] bg-[#1c1a17]/60 text-center font-display text-xs font-bold uppercase tracking-widest text-[#9c9484]">
                  No cards remaining in {player.name}&apos;s hand.
                </div>
              ) : (
                <div className="flex items-end justify-center overflow-visible">
                  {player.hand.map((card, idx) => {
                    const def = CARDS[card.defId];
                    const playable = isCardPlayableInPhase(card);
                    const isExpanded = expandedCardId === card.instanceId;
                    const isHovered = hoveredCardId === card.instanceId;
                    const isWeaponAttachTarget =
                      pendingAction?.type === 'SEND_WITH_WEAPON' &&
                      def.canArmScavenge;
                    const isPendingTargetCard =
                      (pendingAction?.type === 'TARGET_ZOMBIE' ||
                        pendingAction?.type === 'TARGET_TOWER' ||
                        pendingAction?.type === 'TARGET_LANE_AOE') &&
                      pendingAction.cardInstanceId === card.instanceId;

                    const canInteract =
                      pendingAction?.type === 'SEND_WITH_WEAPON'
                        ? isWeaponAttachTarget
                        : playable;

                    const weaponBonus =
                      isNight && def.category === 'WEAPON'
                        ? player.pendingWeaponBoost + (hasSniperNest ? 1 : 0)
                        : 0;

                    const centerOffset = idx - (handCount - 1) / 2;
                    const angleStep =
                      handCount <= 6 ? 2.1 : handCount <= 8 ? 1.5 : 1.0;
                    const fanAngle =
                      handCount <= 1 ? 0 : centerOffset * angleStep;
                    const arcDropY = Math.round(
                      centerOffset * centerOffset * (handCount <= 6 ? 1.1 : 0.8),
                    );

                    const isLifted =
                      isExpanded || isPendingTargetCard || isHovered;

                    const transformStyle = isLifted
                      ? 'translateY(-24px) scale(1.1) rotate(0deg)'
                      : `translateY(${arcDropY}px) rotate(${fanAngle}deg)`;

                    return (
                      <div
                        key={card.instanceId}
                        data-tutorial={getCardTutorialAttr(card)}
                        onMouseEnter={() => setHoveredCardId(card.instanceId)}
                        onMouseLeave={() =>
                          setHoveredCardId((prev) =>
                            prev === card.instanceId ? null : prev,
                          )
                        }
                        style={{
                          transform: transformStyle,
                          zIndex: isExpanded
                            ? 70
                            : isPendingTargetCard || isHovered
                              ? 30
                              : idx + 1,
                        }}
                        className={`relative shrink-0 origin-bottom transition-transform duration-200 ease-out first:ml-0 ${overlapClass}`}
                      >
                        {isExpanded && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-[70]">
                            {renderCardChoicePopover(card)}
                          </div>
                        )}

                        <GameCard
                          cardId={card.defId}
                          phaseContext={isDay ? 'DAY' : isNight ? 'NIGHT' : 'ALL'}
                          weaponBonus={weaponBonus}
                          playable={canInteract}
                          selected={isExpanded || isPendingTargetCard}
                          armTarget={isWeaponAttachTarget}
                          isDutySurvivor={Boolean(card.isDutySurvivor)}
                          disabled={!canInteract}
                          size="hand"
                          onClick={() => handleCardClick(card)}
                          footer={
                            isWeaponAttachTarget ? (
                              <div className="bg-[#c86d1f] py-0.5 text-center font-display text-[9px] font-bold uppercase tracking-wider text-[#12110f]">
                                ATTACH WEAPON
                              </div>
                            ) : undefined
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="shrink-0 flex items-end gap-3 pb-2 pr-1">
              <DeckPile
                id="inspect-discard-pile-btn"
                variant="discard"
                count={player.discard.length}
                topCardId={topDiscardCardId}
                onClick={() => setInspectPile('DISCARD')}
              />
              <DeckPile
                id="inspect-lost-pile-btn"
                variant="lost"
                count={player.lost.length}
                onClick={() => setInspectPile('LOST')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Pile Inspection Modal (Draw / Resting / Lost) */}
      {inspectPile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pileTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6"
          onClick={() => setInspectPile(null)}
        >
          <div
            className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-none border-2 border-[#35312b] bg-[#1c1a17] p-4 sm:p-5 shadow-[6px_6px_0px_#000]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between border-b-2 border-[#35312b] pb-3">
              <div className="flex items-center gap-2">
                {inspectPile === 'DRAW' && (
                  <Layers className="h-4 w-4 text-[#c86d1f]" />
                )}
                {inspectPile === 'DISCARD' && (
                  <Shield className="h-4 w-4 text-[#c86d1f]" />
                )}
                {inspectPile === 'LOST' && (
                  <Skull className="h-4 w-4 text-[#d9534f]" />
                )}
                <h3 className="font-display text-base font-bold uppercase tracking-wider text-[#e5dcc8]">
                  {pileTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectPile(null)}
                className="rounded-none border-2 border-[#35312b] p-1 text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8] cursor-pointer"
                aria-label="Close pile inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inspectPile === 'DRAW' && pileCards.length > 0 && (
              <p className="mt-2 font-typewriter text-[11px] text-[#9c9484]">
                Cards shown sorted alphabetically (draw order remains shuffled).
              </p>
            )}

            <div className="mt-3 flex-1 min-h-0 overflow-y-auto grid grid-cols-1 gap-2 sm:grid-cols-2 pr-1">
              {pileCards.length === 0 ? (
                <p className="col-span-full py-8 text-center font-typewriter text-xs text-[#9c9484]">
                  This pile is currently empty.
                </p>
              ) : (
                (inspectPile === 'DRAW'
                  ? [...pileCards].sort((a, b) =>
                      CARDS[a.defId].name.localeCompare(CARDS[b.defId].name),
                    )
                  : pileCards
                ).map((c) => {
                  const def = CARDS[c.defId];
                  const badge = getTimingBadge(def.timing);
                  return (
                    <div
                      key={c.instanceId}
                      className="rounded-none border-2 border-[#35312b] bg-[#12110f] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold uppercase tracking-wide text-[#e5dcc8]">
                          {c.isDutySurvivor ? 'Daily Volunteer' : def.name}
                        </span>
                        <span
                          className={`rounded-none px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 font-typewriter text-[11px] leading-snug text-[#9c9484]">
                        {def.description}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
