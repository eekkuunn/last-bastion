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
    <section
      data-tour="town"
      className="flex h-full min-h-0 flex-col justify-between gap-2.5 rounded-sm border border-[#262c36] bg-[#13161b]/95 p-3 shadow-lg tactical-corners"
    >
      {/* Top: Header + Status + Peeked Card */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Compass className="h-4 w-4 shrink-0 text-amber-500" />
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#e6e2d8] truncate">
              {playersCount > 1
                ? `${player.name}'s Town Zone`
                : 'Town Scavenge Zone'}
            </h2>
          </div>
          <span className="font-mono-num shrink-0 rounded-sm bg-[#0b0d10] border border-[#262c36] px-2 py-0.5 text-[10px] font-bold text-slate-300">
            DECK {scavengeDeckCount}
          </span>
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
              Armory: 1 Free Armed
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
              Field Hospital {player.fieldHospitalUsed ? '(Used)' : '(Ready)'}
            </span>
          )}
        </div>

        {/* Radio Dish Intel — Peeked Top Scavenge Card */}
        {peekedCard && (
          <div className="rounded-sm border border-cyan-500/40 bg-cyan-950/25 p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-display text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                <Eye className="h-3 w-3" />
                Radio Dish Intel
              </span>
              <span
                className={`rounded-sm px-1.5 py-0.5 text-[9px] font-bold uppercase ${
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
            <p className="mt-0.5 text-xs font-bold text-[#e6e2d8]">
              {peekedCard.name}
            </p>
            <p className="text-[10px] leading-snug text-slate-300">
              {peekedCard.description}
            </p>
          </div>
        )}
      </div>

      {/* Middle: Scrollable Deployed Survivors List */}
      <div className="flex-1 min-h-0 flex flex-col">
        <p className="shrink-0 mb-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Deployed ({player.scavengeZone.length})
        </p>

        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          {player.scavengeZone.length === 0 ? (
            <div className="flex h-full min-h-[72px] flex-col items-center justify-center rounded-sm border border-dashed border-[#2c3340] bg-[#0b0d10]/50 px-3 py-3 text-center text-[11px] text-slate-500">
              <p>No Survivors deployed to Town.</p>
              <p className="mt-0.5 text-[10px] text-slate-500/80">
                Scavengers return at next Dawn with Loot or Hazards.
              </p>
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
                    className="flex items-center justify-between gap-2 rounded-sm border border-emerald-500/30 bg-[#0b0d10]/85 px-2.5 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#e6e2d8] truncate">
                          {allyDef.name}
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
        <div className="shrink-0 rounded-sm border border-[#2c3340] bg-[#0b0d10]/85 p-2.5 space-y-2">
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Quick Deploy to Town
          </p>

          {scavengingAlliesInHand.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              No scavenging Allies (Survivor / Scout / Mechanic) left in hand.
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
                        {CARDS[card.defId].name}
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
