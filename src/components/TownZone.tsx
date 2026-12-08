import { useEffect, useState } from 'react';
import {
  Compass,
  Eye,
  ShieldCheck,
  Swords,
  UserCheck,
  Users,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { SCAVENGE_CARDS } from '../data/scavengeDeck';
import { useGameStore } from '../engine/store';
import type { PlayerState } from '../engine/types';
import { subscribeScavengeFlip } from '../engine/vfx';
import { DeckPile } from './DeckPile';

interface TownZoneProps {
  player: PlayerState;
}

export function TownZone({ player }: TownZoneProps) {
  const phase = useGameStore((s) => s.phase);
  const playersCount = useGameStore((s) => s.players.length);
  const compound = useGameStore((s) => s.compound);
  const scavengeDeckCount = useGameStore((s) => s.scavengeDeck.length);
  const sendToScavenge = useGameStore((s) => s.sendToScavenge);

  const [selectedAllyId, setSelectedAllyId] = useState<string>('');
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>('');
  const [isFlipping, setIsFlipping] = useState<boolean>(false);

  // Brief card-flip pulse on the physical Town Scavenge Deck when Dawn resolves returning scavengers
  useEffect(() => {
    let timer: number | undefined;
    const unsub = subscribeScavengeFlip(() => {
      setIsFlipping(false);
      window.requestAnimationFrame(() => {
        setIsFlipping(true);
      });
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsFlipping(false), 700);
    });
    return () => {
      unsub();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  const scavengingAlliesInHand = player.hand.filter(
    (c) => CARDS[c.defId].canScavenge,
  );
  const armableWeaponsInHand = player.hand.filter(
    (c) => CARDS[c.defId].canArmScavenge,
  );

  // Keep selections valid as hand changes
  const effectiveAllyId = scavengingAlliesInHand.some(
    (c) => c.instanceId === selectedAllyId,
  )
    ? selectedAllyId
    : (scavengingAlliesInHand[0]?.instanceId ?? '');

  const effectiveWeaponId = armableWeaponsInHand.some(
    (c) => c.instanceId === selectedWeaponId,
  )
    ? selectedWeaponId
    : '';

  const pairedActive = player.scavengeZone.length >= 2;
  const hasArmory = compound.buildings.includes('compound_armory');
  const hasFieldHospital = compound.buildings.includes('field_hospital');
  const peekedCard = compound.peekedScavengeCard
    ? SCAVENGE_CARDS[compound.peekedScavengeCard]
    : null;

  const handleQuickSend = () => {
    if (!effectiveAllyId || phase !== 'DAY') return;
    sendToScavenge(player.id, effectiveAllyId, effectiveWeaponId || undefined);
    setSelectedWeaponId('');
  };

  return (
    <section
      data-tour="town"
      className="flex h-full min-h-0 flex-col justify-between gap-2 rounded-sm border border-[#262c36] bg-[#13161b]/92 p-3 shadow-lg tactical-corners"
    >
      {/* Top: Header + Physical Stacked Town Scavenge Deck & Status */}
      <div className="shrink-0 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Compass className="h-4 w-4 shrink-0 text-amber-500" />
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#e6e2d8] truncate">
              {playersCount > 1
                ? `${player.name}'s Town Zone`
                : 'Town Scavenge Zone'}
            </h2>
          </div>

          {/* Status Badges */}
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            <span
              className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono-num font-bold border ${
                pairedActive
                  ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-300'
                  : 'bg-[#0b0d10] border-[#262c36] text-slate-400'
              }`}
            >
              <Users className="h-3 w-3" />
              PAIRED {player.scavengeZone.length}/2
            </span>

            {hasArmory && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-cyan-950/40 border border-cyan-500/45 px-2 py-0.5 font-semibold text-cyan-200">
                <ShieldCheck className="h-3 w-3" />
                Armory Ready
              </span>
            )}

            {hasFieldHospital && (
              <span
                className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-semibold ${
                  player.fieldHospitalUsed
                    ? 'bg-[#0b0d10] border-[#262c36] text-zinc-500 line-through'
                    : 'bg-emerald-950/40 border-emerald-500/45 text-emerald-300'
                }`}
              >
                Hospital {player.fieldHospitalUsed ? '(Used)' : '(Ready)'}
              </span>
            )}
          </div>

          {/* Radio Dish Intel — Peeked Top Scavenge Card */}
          {peekedCard && (
            <div className="rounded-sm border border-cyan-500/40 bg-cyan-950/25 p-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 font-display text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                  <Eye className="h-3 w-3" />
                  Next Card
                </span>
                <span
                  className={`rounded-sm px-1 py-0.5 text-[8px] font-bold uppercase ${
                    peekedCard.category === 'HAZARD'
                      ? 'bg-rose-600/25 text-rose-300'
                      : peekedCard.category === 'SUPPLY_FIND'
                        ? 'bg-emerald-600/25 text-emerald-300'
                        : 'bg-amber-600/25 text-amber-300'
                  }`}
                >
                  {peekedCard.category.replace('_', ' ')}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-bold text-[#e6e2d8] leading-tight">
                {peekedCard.name}
              </p>
            </div>
          )}
        </div>

        {/* Physical Stacked Town Scavenge Deck */}
        <div className="shrink-0 pt-1 pr-1">
          <DeckPile
            id="town-scavenge-deck-pile"
            variant="scavenge"
            count={scavengeDeckCount}
            flipping={isFlipping}
          />
        </div>
      </div>

      {/* Middle: Scrollable Deployed Survivors Zone (Marked Playmat Outline) */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="shrink-0 mb-1 flex items-center justify-between">
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Deployed ({player.scavengeZone.length})
          </p>
          {/* Smart Paired Check hint: ONLY suggests pairing if another Scavenger is actually in hand! */}
          {phase === 'DAY' && player.scavengeZone.length === 1 && (
            <span className="text-[10px] font-semibold text-amber-300/90">
              {scavengingAlliesInHand.length > 0
                ? '1 more Ally in hand for Paired Check'
                : 'No extra Allies in hand'}
            </span>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          {player.scavengeZone.length === 0 ? (
            <div className="flex h-full min-h-[60px] flex-col items-center justify-center rounded-sm border border-dashed border-[#2c3340] bg-[#0b0d10]/55 px-3 py-2 text-center text-[11px] text-slate-500">
              <p>No Survivors deployed to Town.</p>
              <p className="mt-0.5 text-[10px] text-slate-500/80">
                Scavengers return at next Dawn with Loot or Hazards.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {player.scavengeZone.map((assignment) => {
                const allyDef = CARDS[assignment.allyCard.defId];
                const isDuty = Boolean(assignment.allyCard.isDutySurvivor);
                const weaponDef = assignment.attachedWeapon
                  ? CARDS[assignment.attachedWeapon.defId]
                  : null;
                return (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between gap-2 rounded-sm border border-emerald-500/30 bg-[#0b0d10]/85 px-2.5 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#e6e2d8] truncate">
                          {isDuty ? 'Duty Survivor' : allyDef.name}
                          {isDuty && (
                            <span className="ml-1.5 rounded-sm bg-amber-500/20 border border-amber-400/50 px-1 py-0.5 text-[8px] font-extrabold uppercase text-amber-200">
                              FREE
                            </span>
                          )}
                          {assignment.flipCount >= 2 && (
                            <span className="ml-1.5 text-[10px] font-semibold text-cyan-300">
                              (Flip 2, Pick 1)
                            </span>
                          )}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {weaponDef ? (
                            <span className="inline-flex items-center gap-1 rounded-sm bg-rose-700/20 border border-rose-500/35 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                              <Swords className="h-2.5 w-2.5" />
                              Armed: {weaponDef.name}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500">
                              Unarmed
                            </span>
                          )}
                          {assignment.bonusScrap > 0 && (
                            <span className="rounded-sm bg-amber-600/20 px-1.5 py-0.5 text-[10px] font-mono-num font-semibold text-amber-300">
                              +{assignment.bonusScrap} Scrap
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Pinned Quick Send to Town Control (Day Only) */}
      {phase === 'DAY' && (
        <div className="shrink-0 rounded-sm border border-[#2c3340] bg-[#0b0d10]/85 p-2 space-y-1.5">
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Quick Deploy to Town
          </p>

          {scavengingAlliesInHand.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              No scavenging Allies left in hand — ready to End Day.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="block">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Scavenger
                  </span>
                  <select
                    value={effectiveAllyId}
                    onChange={(e) => setSelectedAllyId(e.target.value)}
                    className="mt-0.5 w-full rounded-sm border border-[#323a47] bg-[#13161b] px-2 py-1 text-xs text-[#e6e2d8] focus:border-amber-500 focus:outline-none"
                  >
                    {scavengingAlliesInHand.map((card) => (
                      <option key={card.instanceId} value={card.instanceId}>
                        {card.isDutySurvivor
                          ? 'Duty Survivor (FREE)'
                          : CARDS[card.defId].name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Weapon (Armed)
                  </span>
                  <select
                    value={effectiveWeaponId}
                    onChange={(e) => setSelectedWeaponId(e.target.value)}
                    className="mt-0.5 w-full rounded-sm border border-[#323a47] bg-[#13161b] px-2 py-1 text-xs text-[#e6e2d8] focus:border-amber-500 focus:outline-none"
                  >
                    <option value="">Unarmed</option>
                    {armableWeaponsInHand.map((card) => (
                      <option key={card.instanceId} value={card.instanceId}>
                        {CARDS[card.defId].name}
                        {CARDS[card.defId].scavengeBonusScrap
                          ? ` (+${CARDS[card.defId].scavengeBonusScrap})`
                          : ''}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="button"
                id="quick-send-town-btn"
                onClick={handleQuickSend}
                className="w-full rounded-sm bg-amber-600/20 border border-amber-500/50 px-3 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-amber-200 hover:bg-amber-600/35 transition-colors cursor-pointer"
              >
                Send to Town {effectiveWeaponId ? '(Armed)' : '(Unarmed)'}
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
