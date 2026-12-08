import { useState } from 'react';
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
    <section className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/90 p-4 shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-amber-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
            {playersCount > 1 ? `${player.name}'s Town Zone` : 'Town Scavenge Zone'}
          </h2>
        </div>
        <span className="font-mono-num rounded bg-zinc-950 border border-zinc-800 px-2 py-0.5 text-[11px] text-slate-400">
          Deck: {scavengeDeckCount}
        </span>
      </div>

      {/* Status Badges (Paired Check, Armory, Field Hospital) */}
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold border ${
            pairedActive
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-zinc-950 border-zinc-800 text-slate-400'
          }`}
        >
          <Users className="h-3 w-3" />
          Paired Check: {player.scavengeZone.length}/2
        </span>

        {hasArmory && (
          <span className="inline-flex items-center gap-1 rounded bg-cyan-500/15 border border-cyan-500/35 px-2 py-0.5 font-semibold text-cyan-200">
            <ShieldCheck className="h-3 w-3" />
            Armory: 1 Free Armed
          </span>
        )}

        {hasFieldHospital && (
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-semibold ${
              player.fieldHospitalUsed
                ? 'bg-zinc-950 border-zinc-800 text-zinc-500 line-through'
                : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
            }`}
          >
            Field Hospital {player.fieldHospitalUsed ? '(Used)' : '(Ready)'}
          </span>
        )}
      </div>

      {/* Radio Dish Intel — Peeked Top Scavenge Card */}
      {peekedCard && (
        <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/25 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              <Eye className="h-3.5 w-3.5" />
              Radio Dish — Next Scavenge Card
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                peekedCard.category === 'HAZARD'
                  ? 'bg-rose-500/20 text-rose-300'
                  : peekedCard.category === 'SUPPLY_FIND'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {peekedCard.category.replace('_', ' ')}
            </span>
          </div>
          <p className="mt-1 text-xs font-bold text-zinc-100">
            {peekedCard.name}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
            {peekedCard.description}
          </p>
        </div>
      )}

      {/* Currently Deployed Survivors */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Deployed ({player.scavengeZone.length})
        </p>

        {player.scavengeZone.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-3 py-5 text-center text-xs text-zinc-500">
            No Survivors deployed to Town yet.
            <br />
            Scavengers return at next Dawn with Loot or Hazards.
          </div>
        ) : (
          <div className="space-y-1.5">
            {player.scavengeZone.map((assignment) => {
              const allyDef = CARDS[assignment.allyCard.defId];
              const weaponDef = assignment.attachedWeapon
                ? CARDS[assignment.attachedWeapon.defId]
                : null;
              return (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-zinc-950/80 px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-100 truncate">
                        {allyDef.name}
                        {assignment.flipCount >= 2 && (
                          <span className="ml-1.5 text-[10px] font-semibold text-cyan-300">
                            (Flip 2, Pick 1)
                          </span>
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {weaponDef ? (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                            <Swords className="h-2.5 w-2.5" />
                            Armed: {weaponDef.name}
                          </span>
                        ) : (
                          <span className="text-[10px] text-zinc-500">
                            Unarmed
                          </span>
                        )}
                        {assignment.bonusScrap > 0 && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            +{assignment.bonusScrap} Bonus Scrap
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

      {/* Quick Send to Town Control (Day Only) */}
      {phase === 'DAY' && (
        <div className="mt-1 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Quick Deploy to Town
          </p>

          {scavengingAlliesInHand.length === 0 ? (
            <p className="text-xs text-zinc-500">
              No scavenging Allies (Survivor / Scout / Mechanic) left in hand.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Scavenger
                  </span>
                  <select
                    value={effectiveAllyId}
                    onChange={(e) => setSelectedAllyId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
                  >
                    {scavengingAlliesInHand.map((card) => (
                      <option key={card.instanceId} value={card.instanceId}>
                        {CARDS[card.defId].name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Weapon (Armed)
                  </span>
                  <select
                    value={effectiveWeaponId}
                    onChange={(e) => setSelectedWeaponId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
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
                className="w-full rounded-lg bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30 transition-colors cursor-pointer"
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
