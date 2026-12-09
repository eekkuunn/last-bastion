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
      className="flex lg:h-full lg:min-h-0 flex-col justify-between gap-2.5 rounded-none border-2 border-[#35312b] bg-[#1c1a17] p-3 shadow-[4px_4px_0px_#000]"
    >
      {/* Top: Header + Physical Stacked Town Scavenge Deck & Status */}
      <div className="shrink-0 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Compass className="h-4 w-4 shrink-0 text-[#c86d1f]" />
            <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#e5dcc8] truncate">
              {playersCount > 1
                ? `${player.name}'S TOWN`
                : 'TOWN SCAVENGE ZONE'}
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[10px]">
            <span
              className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono-num font-bold ${
                pairedActive
                  ? 'border-[#4d5d42] bg-[#4d5d42]/30 text-[#e5dcc8]'
                  : 'border-[#35312b] bg-[#12110f] text-[#9c9484]'
              }`}
            >
              <Users className="h-3 w-3" />
              PAIRED {player.scavengeZone.length}/2
            </span>

            {hasArmory && (
              <span className="inline-flex items-center gap-1 border border-[#c86d1f] bg-[#12110f] px-2 py-0.5 font-mono-num font-bold text-[#c86d1f]">
                <ShieldCheck className="h-3 w-3" />
                ARMORY READY
              </span>
            )}

            {hasFieldHospital && (
              <span
                className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono-num font-bold ${
                  player.fieldHospitalUsed
                    ? 'border-[#35312b] bg-[#12110f] text-[#5c564c] line-through'
                    : 'border-[#4d5d42] bg-[#4d5d42]/25 text-[#9db384]'
                }`}
              >
                HOSPITAL {player.fieldHospitalUsed ? '(USED)' : '(READY)'}
              </span>
            )}
          </div>

          {peekedCard && (
            <div className="border-l-4 border-[#c86d1f] bg-[#12110f] p-2">
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 font-display text-[10px] font-bold uppercase tracking-wider text-[#c86d1f]">
                  <Eye className="h-3 w-3" />
                  RADIO INTEL
                </span>
                <span className="font-mono-num text-[9px] font-bold uppercase text-[#9c9484]">
                  {peekedCard.category.replace('_', ' ')}
                </span>
              </div>
              <p className="mt-0.5 font-display text-xs font-bold uppercase text-[#e5dcc8]">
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

      {/* Middle: Deployed Survivors List */}
      <div className="lg:flex-1 lg:min-h-0 flex flex-col">
        <div className="shrink-0 mb-1 flex items-center justify-between gap-2">
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-[#9c9484]">
            DEPLOYED ({player.scavengeZone.length})
          </p>
          {phase === 'DAY' && player.scavengeZone.length === 1 && (
            <span className="font-typewriter text-[10px] text-[#c86d1f]">
              {scavengingAlliesInHand.length > 0
                ? '1+ Ally in hand for Paired Check'
                : 'No extra Allies in hand'}
            </span>
          )}
        </div>

        <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto pr-0.5">
          {player.scavengeZone.length === 0 ? (
            <div className="flex min-h-[60px] lg:h-full flex-col items-center justify-center border-2 border-dashed border-[#35312b] bg-[#12110f]/75 px-3 py-3 text-center font-typewriter text-[11px] text-[#9c9484]">
              <p>No Survivors deployed to Town.</p>
              <p className="mt-0.5 text-[10px] text-[#6e685d]">
                Scavengers return at Dawn with Loot or Hazards.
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
                    className="flex items-center justify-between gap-2 border-l-4 border-[#4d5d42] bg-[#12110f] px-2.5 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#9db384]" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#e5dcc8] truncate">
                          {isDuty ? 'Daily Volunteer' : allyDef.name}
                          {assignment.flipCount >= 2 && (
                            <span className="ml-1.5 text-[10px] font-semibold text-[#c86d1f]">
                              (Flip 2)
                            </span>
                          )}
                        </p>
                        {isDuty && (
                          <p className="font-mono-num text-[8px] font-bold uppercase tracking-wider text-[#c86d1f]">
                            FREE EACH DAWN &bull; EXHAUSTS AT NIGHT&apos;S END
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {weaponDef ? (
                            <span className="inline-flex items-center gap-1 border border-[#9b1c1c] bg-[#9b1c1c]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#e5dcc8]">
                              <Swords className="h-2.5 w-2.5" />
                              ARMED: {weaponDef.name}
                            </span>
                          ) : (
                            <span className="font-typewriter text-[10px] text-[#9c9484]">
                              Unarmed
                            </span>
                          )}
                          {assignment.bonusScrap > 0 && (
                            <span className="font-mono-num text-[10px] font-bold text-[#c86d1f]">
                              +{assignment.bonusScrap} SCRAP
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
        <div className="shrink-0 rounded-none border-2 border-[#35312b] bg-[#12110f] p-2.5 space-y-2">
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-[#c86d1f]">
            QUICK DEPLOY TO TOWN
          </p>

          {scavengingAlliesInHand.length === 0 ? (
            <p className="font-typewriter text-[11px] text-[#9c9484]">
              No scavenging Allies left in hand — ready to End Day.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="block">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                    SCAVENGER
                  </span>
                  <select
                    value={effectiveAllyId}
                    onChange={(e) => setSelectedAllyId(e.target.value)}
                    className="mt-0.5 w-full rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-2 py-1 text-xs text-[#e5dcc8] focus:border-[#c86d1f] focus:outline-none"
                  >
                    {scavengingAlliesInHand.map((card) => (
                      <option key={card.instanceId} value={card.instanceId}>
                        {card.isDutySurvivor
                          ? 'Daily Volunteer (FREE)'
                          : CARDS[card.defId].name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                    WEAPON (ARMED)
                  </span>
                  <select
                    value={effectiveWeaponId}
                    onChange={(e) => setSelectedWeaponId(e.target.value)}
                    className="mt-0.5 w-full rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-2 py-1 text-xs text-[#e5dcc8] focus:border-[#c86d1f] focus:outline-none"
                  >
                    <option value="">Unarmed (Risky)</option>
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

              {/* Plain-English Armed vs Unarmed Risk Guidance */}
              <div
                id="town-deploy-risk-note"
                className={`border-l-2 bg-[#1c1a17] px-2 py-1 text-[10px] leading-snug ${
                  effectiveWeaponId
                    ? 'border-[#4d5d42] text-[#e5dcc8]'
                    : 'border-[#c86d1f] text-[#e5dcc8]'
                }`}
              >
                {effectiveWeaponId ? (
                  <p>
                    <strong className="font-display uppercase tracking-wider text-[#9db384]">
                      ARMED (Recommended if solo):
                    </strong>{' '}
                    <span className="font-typewriter text-[#9c9484]">
                      Safer — survives Armed Hazards (Weapon returns to Resting
                      at Dawn).
                    </span>
                  </p>
                ) : (
                  <p>
                    <strong className="font-display uppercase tracking-wider text-[#c86d1f]">
                      UNARMED:
                    </strong>{' '}
                    <span className="font-typewriter text-[#9c9484]">
                      Risky — keeps Weapons for Night, but Lethal Hazards kill
                      them (<strong className="text-[#d9534f]">LOST</strong>).
                      Attach a Weapon or send 2+ for a Paired Check.
                    </span>
                  </p>
                )}
              </div>

              <button
                type="button"
                id="quick-send-town-btn"
                onClick={handleQuickSend}
                className="w-full rounded-none border-2 border-[#000] bg-[#c86d1f] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#12110f] shadow-[2px_2px_0px_#000] hover:bg-[#d97b29] transition-colors cursor-pointer"
              >
                SEND TO TOWN {effectiveWeaponId ? '(ARMED)' : '(UNARMED)'}
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
