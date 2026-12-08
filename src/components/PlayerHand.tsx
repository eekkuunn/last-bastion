import { useEffect, useState } from 'react';
import {
  Archive,
  Crosshair,
  Heart,
  Layers,
  Shield,
  Skull,
  Swords,
  Trash2,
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

  // Clear local card popover whenever switching defenders or changing phase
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

    // If attaching a Weapon from hand to a scavenging Ally:
    if (pendingAction?.type === 'SEND_WITH_WEAPON') {
      if (def.canArmScavenge && card.instanceId !== pendingAction.allyInstanceId) {
        sendToScavenge(player.id, pendingAction.allyInstanceId, card.instanceId);
        onSetPendingAction(null);
        setExpandedCardId(null);
      }
      return;
    }

    if (!isCardPlayableInPhase(card)) return;

    // Multi-option cards toggle a floating choice popover above the lifted card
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

    // Salvage Kit (Day): open starter culling modal
    if (isDay && def.id === 'salvage_kit') {
      setExpandedCardId(null);
      onSetPendingAction({
        type: 'SALVAGE_CULL',
        cardInstanceId: card.instanceId,
      });
      return;
    }

    // Mechanic (Night): choose Barricade +2 or Trap +2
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

    // Cross-lane Tower Healing in Co-op (Field Medic Day +3, Emergency Medkit Day/Night +4)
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

    // Single-action Day cards
    if (isDay) {
      setExpandedCardId(null);
      playDayCard(player.id, card.instanceId, {
        targetPlayerId: effectiveOrigin?.id ?? player.id,
      });
      return;
    }

    // Night cards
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

  const handCount = player.hand.length;
  const overlapClass =
    handCount <= 5
      ? '-ml-2 sm:-ml-2.5'
      : handCount <= 7
        ? '-ml-4 sm:-ml-5'
        : '-ml-8 sm:-ml-10';

  return (
    <>
      <section
        data-tour="hand"
        className="relative z-20 shrink-0 border-t border-[#262c36] bg-[#0b0d10]/96 backdrop-blur-md overflow-visible"
      >
        <div className="mx-auto max-w-[1680px] px-3 pt-1.5 pb-1.5 overflow-visible">
          {/* Compact Hand Header + Pile Counters */}
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#e6e2d8]">
                {isCoop ? `${player.name}'s Hand` : 'Your Hand'} ({handCount})
              </h2>

              {player.tower.fallen && effectiveOrigin && (
                <span className="rounded-sm bg-cyan-950/50 border border-cyan-500/45 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  Evacuated &rarr; Defending {effectiveOrigin.name}&apos;s Tower
                </span>
              )}

              {pendingAction?.type === 'SEND_WITH_WEAPON' ? (
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-sm bg-amber-600/20 border border-amber-500/50 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                    <Swords className="h-3 w-3" />
                    Select a Weapon in hand to arm {pendingAction.allyName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSetPendingAction(null)}
                    className="rounded-sm border border-[#323a47] bg-[#191e26] px-2 py-0.5 text-[10px] font-bold uppercase text-[#e6e2d8] hover:border-amber-500/50 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <span className="hidden md:inline text-[11px] text-slate-400">
                  {isDay
                    ? 'Click playable cards to act — unused cards stay in hand for Night.'
                    : isNight
                      ? 'Click highlighted Night cards to fight zombies or boost Weapons.'
                      : 'Resolve phase prompt to continue.'}
                </span>
              )}
            </div>

            {/* Draw / Resting / Lost Pile Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="inspect-draw-pile-btn"
                onClick={() => setInspectPile('DRAW')}
                className="inline-flex items-center gap-1 rounded-sm border border-[#262c36] bg-[#13161b] px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:border-cyan-500/45 hover:text-[#e6e2d8] transition-colors cursor-pointer"
              >
                <Layers className="h-3 w-3 text-cyan-400" />
                <span>Draw</span>
                <span className="font-mono-num rounded-sm bg-[#0b0d10] px-1 text-[10px] text-cyan-300">
                  {player.deck.length}
                </span>
              </button>

              <button
                type="button"
                id="inspect-discard-pile-btn"
                onClick={() => setInspectPile('DISCARD')}
                className="inline-flex items-center gap-1 rounded-sm border border-[#262c36] bg-[#13161b] px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:border-amber-500/45 hover:text-[#e6e2d8] transition-colors cursor-pointer"
              >
                <Archive className="h-3 w-3 text-amber-400" />
                <span>Resting</span>
                <span className="font-mono-num rounded-sm bg-[#0b0d10] px-1 text-[10px] text-amber-300">
                  {player.discard.length}
                </span>
              </button>

              <button
                type="button"
                id="inspect-lost-pile-btn"
                onClick={() => setInspectPile('LOST')}
                className="inline-flex items-center gap-1 rounded-sm border border-[#262c36] bg-[#13161b] px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:border-rose-500/45 hover:text-[#e6e2d8] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3 text-rose-400" />
                <span>Lost</span>
                <span className="font-mono-num rounded-sm bg-[#0b0d10] px-1 text-[10px] text-rose-300">
                  {player.lost.length}
                </span>
              </button>
            </div>
          </div>

          {/* Fanned Tabletop Hand */}
          {handCount === 0 ? (
            <div className="flex h-[214px] sm:h-[224px] items-center justify-center rounded-sm border border-dashed border-[#262c36] bg-[#13161b]/50 text-center font-display text-xs font-bold uppercase tracking-widest text-slate-500">
              No cards remaining in {player.name}&apos;s hand.
            </div>
          ) : (
            <div className="relative flex h-[214px] sm:h-[224px] items-end justify-center pb-1 overflow-visible">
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

                  const canSurvivorAttack =
                    def.id === 'survivor' && hasTargetableZombieInRange('OWN');
                  const canSharpshooterAttack =
                    def.id === 'sharpshooter' &&
                    hasTargetableZombieInRange('ANY');

                  // Compute subtle fan angle and gentle arc drop
                  const centerOffset = idx - (handCount - 1) / 2;
                  const angleStep =
                    handCount <= 6 ? 2.2 : handCount <= 8 ? 1.6 : 1.1;
                  const fanAngle =
                    handCount <= 1 ? 0 : centerOffset * angleStep;
                  const arcDropY = Math.round(
                    centerOffset * centerOffset * (handCount <= 6 ? 1.2 : 0.9),
                  );

                  const isLifted =
                    isExpanded || isPendingTargetCard || isHovered;

                  const transformStyle = isLifted
                    ? 'translateY(-24px) scale(1.1) rotate(0deg)'
                    : `translateY(${arcDropY}px) rotate(${fanAngle}deg)`;

                  return (
                    <div
                      key={card.instanceId}
                      onMouseEnter={() => setHoveredCardId(card.instanceId)}
                      onMouseLeave={() =>
                        setHoveredCardId((prev) =>
                          prev === card.instanceId ? null : prev,
                        )
                      }
                      style={{
                        transform: transformStyle,
                        zIndex: isExpanded
                          ? 40
                          : isPendingTargetCard || isHovered
                            ? 30
                            : idx + 1,
                      }}
                      className={`relative shrink-0 origin-bottom transition-transform duration-200 ease-out first:ml-0 ${overlapClass}`}
                    >
                      {/* Floating Choice Popover anchored directly above lifted multi-option card */}
                      {isExpanded && (
                        <div
                          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 w-52 rounded-sm border border-amber-500/55 bg-[#13161b]/98 p-2.5 shadow-2xl backdrop-blur-md tactical-corners"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="mb-2 flex items-center justify-between border-b border-[#262c36] pb-1.5">
                            <span className="font-display text-[11px] font-extrabold uppercase tracking-wider text-[#e6e2d8]">
                              {def.name} — Action
                            </span>
                            <button
                              type="button"
                              onClick={() => setExpandedCardId(null)}
                              className="rounded-sm p-0.5 text-slate-400 hover:bg-[#1e242d] hover:text-[#e6e2d8] cursor-pointer"
                              aria-label="Cancel card choice"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {isDay && def.id === 'survivor' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sendToScavenge(player.id, card.instanceId);
                                    setExpandedCardId(null);
                                  }}
                                  className="w-full rounded-sm bg-amber-600/20 border border-amber-500/50 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-600/35 cursor-pointer"
                                >
                                  Send to Town (Unarmed)
                                </button>
                                <button
                                  type="button"
                                  disabled={armableWeaponsInHand.length === 0}
                                  onClick={() => {
                                    setExpandedCardId(null);
                                    onSetPendingAction({
                                      type: 'SEND_WITH_WEAPON',
                                      allyInstanceId: card.instanceId,
                                      allyName: def.name,
                                    });
                                  }}
                                  className={`w-full rounded-sm border px-2.5 py-1.5 text-[11px] font-bold ${
                                    armableWeaponsInHand.length > 0
                                      ? 'bg-rose-700/20 border-rose-500/50 text-rose-200 hover:bg-rose-700/35 cursor-pointer'
                                      : 'bg-[#0b0d10] border-[#262c36] text-zinc-600 cursor-not-allowed'
                                  }`}
                                >
                                  Send with Weapon
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playDayCard(player.id, card.instanceId, {
                                      effectIndex: 1,
                                      targetPlayerId:
                                        effectiveOrigin?.id ?? player.id,
                                    });
                                    setExpandedCardId(null);
                                  }}
                                  className="w-full inline-flex items-center justify-center gap-1 rounded-sm bg-emerald-700/20 border border-emerald-500/45 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-700/35 cursor-pointer"
                                >
                                  <Heart className="h-3 w-3" />
                                  Repair Tower (+1 HP)
                                </button>
                              </>
                            )}

                            {isDay && def.id === 'scout' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sendToScavenge(player.id, card.instanceId);
                                    setExpandedCardId(null);
                                  }}
                                  className="w-full rounded-sm bg-amber-600/20 border border-amber-500/50 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-600/35 cursor-pointer"
                                >
                                  Send to Town (Unarmed)
                                </button>
                                <button
                                  type="button"
                                  disabled={armableWeaponsInHand.length === 0}
                                  onClick={() => {
                                    setExpandedCardId(null);
                                    onSetPendingAction({
                                      type: 'SEND_WITH_WEAPON',
                                      allyInstanceId: card.instanceId,
                                      allyName: def.name,
                                    });
                                  }}
                                  className={`w-full rounded-sm border px-2.5 py-1.5 text-[11px] font-bold ${
                                    armableWeaponsInHand.length > 0
                                      ? 'bg-rose-700/20 border-rose-500/50 text-rose-200 hover:bg-rose-700/35 cursor-pointer'
                                      : 'bg-[#0b0d10] border-[#262c36] text-zinc-600 cursor-not-allowed'
                                  }`}
                                >
                                  Send with Weapon
                                </button>
                              </>
                            )}

                            {isDay && def.id === 'mechanic' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sendToScavenge(player.id, card.instanceId);
                                    setExpandedCardId(null);
                                  }}
                                  className="w-full rounded-sm bg-amber-600/20 border border-amber-500/50 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-600/35 cursor-pointer"
                                >
                                  Send to Town (+1 Scrap)
                                </button>
                                <button
                                  type="button"
                                  disabled={armableWeaponsInHand.length === 0}
                                  onClick={() => {
                                    setExpandedCardId(null);
                                    onSetPendingAction({
                                      type: 'SEND_WITH_WEAPON',
                                      allyInstanceId: card.instanceId,
                                      allyName: def.name,
                                    });
                                  }}
                                  className={`w-full rounded-sm border px-2.5 py-1.5 text-[11px] font-bold ${
                                    armableWeaponsInHand.length > 0
                                      ? 'bg-rose-700/20 border-rose-500/50 text-rose-200 hover:bg-rose-700/35 cursor-pointer'
                                      : 'bg-[#0b0d10] border-[#262c36] text-zinc-600 cursor-not-allowed'
                                  }`}
                                >
                                  Send with Weapon
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playDayCard(player.id, card.instanceId, {
                                      effectIndex: 1,
                                    });
                                    setExpandedCardId(null);
                                  }}
                                  className="w-full inline-flex items-center justify-center gap-1 rounded-sm bg-cyan-700/20 border border-cyan-500/45 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-700/35 cursor-pointer"
                                >
                                  <Wrench className="h-3 w-3" />
                                  Next Upgrade -2 Scrap
                                </button>
                              </>
                            )}

                            {isNight &&
                              (def.id === 'survivor' ||
                                def.id === 'sharpshooter') && (
                                <>
                                  <button
                                    type="button"
                                    disabled={
                                      def.id === 'sharpshooter'
                                        ? !canSharpshooterAttack
                                        : !canSurvivorAttack
                                    }
                                    onClick={() => {
                                      const dmg =
                                        def.id === 'sharpshooter' ? 3 : 1;
                                      setExpandedCardId(null);
                                      onSetPendingAction({
                                        type: 'TARGET_ZOMBIE',
                                        cardInstanceId: card.instanceId,
                                        effectIndex: 0,
                                        cardName: def.name,
                                        damagePreview: `${dmg} DMG`,
                                        range:
                                          def.id === 'sharpshooter'
                                            ? 'ANY'
                                            : 'OWN',
                                      });
                                    }}
                                    className={`w-full inline-flex items-center justify-center gap-1 rounded-sm border px-2.5 py-1.5 text-[11px] font-bold ${
                                      (
                                        def.id === 'sharpshooter'
                                          ? canSharpshooterAttack
                                          : canSurvivorAttack
                                      )
                                        ? 'bg-rose-700/25 border-rose-500/50 text-rose-200 hover:bg-rose-700/40 cursor-pointer'
                                        : 'bg-[#0b0d10] border-[#262c36] text-zinc-600 cursor-not-allowed'
                                    }`}
                                  >
                                    <Crosshair className="h-3 w-3" />
                                    Deal {def.id === 'sharpshooter' ? 3 : 1} DMG
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playNightCard(player.id, card.instanceId, {
                                        effectIndex: 1,
                                      });
                                      setExpandedCardId(null);
                                    }}
                                    className="w-full inline-flex items-center justify-center gap-1 rounded-sm bg-emerald-700/20 border border-emerald-500/45 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-700/35 cursor-pointer"
                                  >
                                    <Zap className="h-3 w-3" />
                                    Boost Next Weapon (+
                                    {def.id === 'sharpshooter' ? 3 : 1} DMG)
                                  </button>
                                </>
                              )}
                          </div>
                        </div>
                      )}

                      <GameCard
                        cardId={card.defId}
                        phaseContext={isDay ? 'DAY' : isNight ? 'NIGHT' : 'ALL'}
                        weaponBonus={weaponBonus}
                        playable={canInteract}
                        selected={isExpanded || isPendingTargetCard}
                        armTarget={isWeaponAttachTarget}
                        disabled={!canInteract}
                        size="hand"
                        onClick={() => handleCardClick(card)}
                        footer={
                          isWeaponAttachTarget ? (
                            <div className="rounded-sm bg-amber-600/25 border border-amber-400/50 py-0.5 text-center text-[9px] font-extrabold uppercase tracking-wider text-amber-200">
                              Attach Weapon
                            </div>
                          ) : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Pile Inspection Modal (Draw / Resting / Lost) */}
      {inspectPile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pileTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setInspectPile(null)}
        >
          <div
            className="w-full max-w-2xl rounded-sm border border-[#323a47] bg-[#13161b] p-5 shadow-2xl tactical-corners"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#262c36] pb-3">
              <div className="flex items-center gap-2">
                {inspectPile === 'DRAW' && (
                  <Layers className="h-4 w-4 text-cyan-400" />
                )}
                {inspectPile === 'DISCARD' && (
                  <Shield className="h-4 w-4 text-amber-400" />
                )}
                {inspectPile === 'LOST' && (
                  <Skull className="h-4 w-4 text-rose-400" />
                )}
                <h3 className="font-display text-base font-extrabold uppercase tracking-wider text-[#e6e2d8]">
                  {pileTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectPile(null)}
                className="rounded-sm p-1 text-slate-400 hover:bg-[#1e242d] hover:text-[#e6e2d8] cursor-pointer"
                aria-label="Close pile inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inspectPile === 'DRAW' && pileCards.length > 0 && (
              <p className="mt-2 text-[11px] text-slate-400">
                Cards shown sorted by name (draw order remains shuffled).
              </p>
            )}

            <div className="mt-3 max-h-[60vh] overflow-y-auto grid grid-cols-1 gap-2 sm:grid-cols-2 pr-1">
              {pileCards.length === 0 ? (
                <p className="col-span-full py-8 text-center text-xs text-slate-500">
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
                      className="rounded-sm border border-[#262c36] bg-[#0b0d10]/85 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold uppercase tracking-wide text-[#e6e2d8]">
                          {def.name}
                        </span>
                        <span
                          className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-400">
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
