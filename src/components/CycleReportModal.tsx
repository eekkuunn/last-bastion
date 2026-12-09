import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Compass,
  Heart,
  ShieldAlert,
  Swords,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { useGameStore } from '../engine/store';
import type { DawnScavengeOutcome } from '../engine/types';

function getOutcomeBadge(o: DawnScavengeOutcome): {
  label: string;
  className: string;
} {
  if (o.outcome === 'LOST') {
    return {
      label: 'KILLED BY HAZARD — LOST',
      className: 'border-[#9b1c1c] bg-[#9b1c1c]/35 text-[#f2a6a4]',
    };
  }
  if (o.outcome === 'SAVED_BY_FIELD_HOSPITAL') {
    return {
      label: 'SAVED BY FIELD HOSPITAL',
      className: 'border-[#c86d1f] bg-[#c86d1f]/25 text-[#e5dcc8]',
    };
  }
  if (o.scavengeCardCategory === 'HAZARD') {
    if (o.hazardCheckType === 'ARMED') {
      return {
        label: o.usedArmoryAutoArm
          ? 'ARMORY AUTO-ARM PASSED'
          : 'ARMED CHECK PASSED',
        className: 'border-[#4d5d42] bg-[#4d5d42]/30 text-[#c6d6b0]',
      };
    }
    if (o.hazardCheckType === 'PAIRED') {
      return {
        label: 'PAIRED CHECK PASSED',
        className: 'border-[#4d5d42] bg-[#4d5d42]/30 text-[#c6d6b0]',
      };
    }
  }
  return {
    label: o.isDailyVolunteer
      ? 'RETURNED SAFE • SHIFT ENDED'
      : 'RETURNED SAFE',
    className: 'border-[#4d5d42] bg-[#4d5d42]/30 text-[#c6d6b0]',
  };
}

function getCategoryStamp(cat: DawnScavengeOutcome['scavengeCardCategory']): {
  label: string;
  className: string;
} {
  if (cat === 'HAZARD') {
    return {
      label: 'TOWN HAZARD',
      className: 'border-[#9b1c1c] bg-[#9b1c1c]/25 text-[#f2a6a4]',
    };
  }
  if (cat === 'SUPPLY_FIND') {
    return {
      label: 'SUPPLY FIND',
      className: 'border-[#4d5d42] bg-[#4d5d42]/25 text-[#c6d6b0]',
    };
  }
  return {
    label: 'TOWN LOOT',
    className: 'border-[#c86d1f] bg-[#c86d1f]/20 text-[#e5dcc8]',
  };
}

/**
 * Weathered survival After-Action Report clipboard modal shown automatically at Dawn
 * once any interactive Scout / Military Crate choices resolve.
 * Leads with TOWN SCAVENGE RESULTS showing every flipped Town card & outcome.
 */
export function CycleReportModal() {
  const round = useGameStore((s) => s.round);
  const maxRounds = useGameStore((s) => s.maxRounds);
  const players = useGameStore((s) => s.players);
  const dawnReport = useGameStore((s) => s.dawnReport);
  const pendingScoutChoice = useGameStore((s) => s.pendingScoutChoice);
  const pendingMilitaryCrateChoice = useGameStore(
    (s) => s.pendingMilitaryCrateChoice,
  );
  const cycleReportOpen = useGameStore((s) => s.cycleReportOpen);
  const lastCycle = useGameStore((s) => s.lastCompletedCycleStats);
  const totals = useGameStore((s) => s.campaignTotals);
  const dismissCycleReport = useGameStore((s) => s.dismissCycleReport);

  if (
    !cycleReportOpen ||
    !lastCycle ||
    pendingScoutChoice ||
    pendingMilitaryCrateChoice
  ) {
    return null;
  }

  const isCoop = players.length > 1;
  const nightsRemaining = Math.max(0, maxRounds - totals.completedCycles);
  const progressPct = Math.min(
    100,
    Math.round((totals.completedCycles / Math.max(1, maxRounds)) * 100),
  );
  const activeTotalScrap = players.reduce((sum, p) => sum + p.scrap, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`After-Action Report — Cycle ${lastCycle.cycle} Complete`}
      id="cycle-report-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-none border-2 border-[#35312b] bg-[#1c1a17] text-[#e5dcc8] shadow-[6px_6px_0px_#000]">
        {/* Hazard Top Strip */}
        <div className="h-2 w-full shrink-0 hazard-stripes border-b-2 border-[#12110f]" />

        {/* Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b-2 border-[#35312b] bg-[#12110f] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="font-mono-num text-[10px] font-bold uppercase tracking-[0.2em] text-[#c86d1f]">
              AFTER-ACTION REPORT // CYCLE {lastCycle.cycle} COMPLETE
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider text-[#e5dcc8] leading-tight">
              DAWN BREAKS — DAY {round} BRIEFING
            </h2>
          </div>

          <div className="shrink-0 border-2 border-[#35312b] bg-[#1c1a17] px-2.5 py-1 text-right">
            <p className="font-mono-num text-[9px] font-bold uppercase tracking-widest text-[#9c9484]">
              SCRAP BANKED
            </p>
            <p
              id="cycle-report-scrap-total"
              className="font-mono-num text-sm font-bold uppercase text-[#c86d1f]"
            >
              {activeTotalScrap} SCRAP
            </p>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-5 space-y-5">
          {/* SECTION 0 (TOP): TOWN SCAVENGE RESULTS — Flipped Town Cards & Outcomes */}
          {dawnReport && (
            <section
              id="town-scavenge-results"
              aria-label="Town Scavenge Results"
              className="border-2 border-[#c86d1f] bg-[#12110f] p-3.5 space-y-3 shadow-[3px_3px_0px_#000]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#35312b] pb-1.5">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#c86d1f]" />
                  <h3 className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#c86d1f]">
                    TOWN SCAVENGE RESULTS
                  </h3>
                </div>
                <span className="font-mono-num text-[10px] font-bold uppercase text-[#9c9484]">
                  FLIPPED TOWN CARDS
                </span>
              </div>

              {dawnReport.playerReports.map((pr) => {
                const owner = players.find((p) => p.id === pr.playerId);
                return (
                  <div key={pr.playerId} className="space-y-2">
                    {isCoop && (
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8]">
                          {pr.playerName}
                        </p>
                        {owner && (
                          <span className="font-mono-num text-[10px] font-bold text-[#c86d1f]">
                            {owner.scrap} SCRAP TOTAL
                          </span>
                        )}
                      </div>
                    )}

                    {(pr.triageHeal > 0 || pr.solarGridScrap > 0) && (
                      <div className="flex flex-wrap gap-2 text-[11px]">
                        {pr.triageHeal > 0 && (
                          <span className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#1c1a17] px-2 py-0.5 font-mono-num font-bold text-[#9db384]">
                            <Heart className="h-3 w-3" />
                            TRIAGE BAY +{pr.triageHeal} HP
                          </span>
                        )}
                        {pr.solarGridScrap > 0 && (
                          <span className="inline-flex items-center gap-1 border border-[#c86d1f] bg-[#1c1a17] px-2 py-0.5 font-mono-num font-bold text-[#c86d1f]">
                            <Coins className="h-3 w-3" />
                            SOLAR GRID +{pr.solarGridScrap} SCRAP
                          </span>
                        )}
                      </div>
                    )}

                    {pr.scavengeOutcomes.length === 0 ? (
                      <p className="border-2 border-dashed border-[#35312b] bg-[#1c1a17]/60 px-3 py-2 font-typewriter text-xs text-[#9c9484]">
                        No Survivors deployed to Town last cycle.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {pr.scavengeOutcomes.map((o, idx) => {
                          const isLost = o.outcome === 'LOST';
                          const isSaved =
                            o.outcome === 'SAVED_BY_FIELD_HOSPITAL';
                          const catStamp = getCategoryStamp(
                            o.scavengeCardCategory,
                          );
                          const outcomeBadge = getOutcomeBadge(o);

                          return (
                            <div
                              key={`${pr.playerId}-${idx}`}
                              data-scavenge-outcome={o.outcome}
                              className={`border-l-4 border-y border-r border-y-[#35312b] border-r-[#35312b] bg-[#1c1a17] p-2.5 space-y-1.5 ${
                                isLost
                                  ? 'border-l-[#9b1c1c]'
                                  : isSaved
                                    ? 'border-l-[#c86d1f]'
                                    : 'border-l-[#4d5d42]'
                              }`}
                            >
                              {/* Row 1: Deployed Survivor + Flipped Town Card */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {isLost ? (
                                    <ShieldAlert className="h-4 w-4 shrink-0 text-[#d9534f]" />
                                  ) : isSaved ? (
                                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#c86d1f]" />
                                  ) : (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#9db384]" />
                                  )}
                                  <span className="font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8]">
                                    {o.allyName}
                                  </span>
                                  {o.weaponName ? (
                                    <span className="inline-flex items-center gap-1 border border-[#9b1c1c] bg-[#9b1c1c]/20 px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase text-[#e5dcc8]">
                                      <Swords className="h-2.5 w-2.5" />
                                      ARMED: {o.weaponName}
                                    </span>
                                  ) : (
                                    <span className="border border-[#35312b] bg-[#12110f] px-1.5 py-0.5 font-mono-num text-[9px] uppercase text-[#9c9484]">
                                      {o.wasPaired ? 'PAIRED' : 'UNARMED'}
                                    </span>
                                  )}
                                </div>

                                <span
                                  className={`border px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wider ${catStamp.className}`}
                                >
                                  {catStamp.label}
                                </span>
                              </div>

                              {/* Row 2: Flipped Card Title & Description */}
                              <div className="border border-[#35312b] bg-[#12110f] px-2.5 py-1.5">
                                <p className="font-display text-sm font-bold uppercase tracking-wide text-[#e5dcc8]">
                                  FLIPPED: {o.scavengeCardName}
                                </p>
                                <p className="mt-0.5 font-typewriter text-[11px] leading-snug text-[#9c9484]">
                                  {o.scavengeCardDescription}
                                </p>
                              </div>

                              {/* Row 3: Clear Outcome Badges */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                {o.scrapGained > 0 && (
                                  <span className="inline-flex items-center gap-1 border border-[#c86d1f] bg-[#c86d1f] px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#12110f]">
                                    <Coins className="h-3 w-3" />+{o.scrapGained}{' '}
                                    SCRAP
                                  </span>
                                )}
                                {o.towerHealed > 0 && (
                                  <span className="inline-flex items-center gap-1 border border-[#4d5d42] bg-[#4d5d42] px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#e5dcc8]">
                                    <Heart className="h-3 w-3" />+{o.towerHealed}{' '}
                                    TOWER HP
                                  </span>
                                )}
                                {o.cardGainedId && (
                                  <span className="border border-[#4d5d42] bg-[#12110f] px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#c6d6b0]">
                                    + {CARDS[o.cardGainedId].name} (RESTING)
                                  </span>
                                )}
                                <span
                                  className={`border px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wider ${outcomeBadge.className}`}
                                >
                                  {outcomeBadge.label}
                                </span>
                                {o.runnerFollowedHome && (
                                  <span className="border border-[#9b1c1c] bg-[#9b1c1c]/30 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#f2a6a4]">
                                    +1 RUNNER AT DUSK
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {/* SECTION 1: THIS CYCLE (DAY/NIGHT X) */}
          <section aria-label={`This Cycle (Day/Night ${lastCycle.cycle})`}>
            <div className="mb-2 flex items-center justify-between border-b border-[#35312b] pb-1">
              <h3 className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#c86d1f]">
                THIS CYCLE (DAY/NIGHT {lastCycle.cycle})
              </h3>
              <span className="font-mono-num text-[10px] uppercase text-[#9c9484]">
                FIELD DEBRIEF
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="border-2 border-[#35312b] bg-[#12110f] p-2.5">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                  ZOMBIES KILLED
                </p>
                <p className="mt-1 font-mono-num text-xl font-bold text-[#e5dcc8]">
                  {lastCycle.zombiesKilled}
                </p>
              </div>

              <div className="border-2 border-[#35312b] bg-[#12110f] p-2.5">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                  SCRAP EARNED / SPENT
                </p>
                <p className="mt-1 font-mono-num text-base font-bold">
                  <span className="text-[#9db384]">
                    +{lastCycle.scrapEarned}
                  </span>
                  <span className="mx-1.5 text-[#5c564c]">/</span>
                  <span className="text-[#c86d1f]">
                    -{lastCycle.scrapSpent}
                  </span>
                </p>
              </div>

              <div className="border-2 border-[#35312b] bg-[#12110f] p-2.5">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                  TOWER IMPACT
                </p>
                <p className="mt-1 font-mono-num text-base font-bold">
                  <span
                    className={
                      lastCycle.towerDamageTaken > 0
                        ? 'text-[#d9534f]'
                        : 'text-[#9db384]'
                    }
                  >
                    -{lastCycle.towerDamageTaken} HP
                  </span>
                </p>
                <p className="font-mono-num text-[9px] uppercase text-[#9c9484]">
                  {lastCycle.barricadeDamageBlocked} BLOCKED
                </p>
              </div>

              <div className="border-2 border-[#35312b] bg-[#12110f] p-2.5">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                  TOWN RUNS
                </p>
                <p className="mt-1 font-mono-num text-base font-bold">
                  <span className="text-[#9db384]">
                    {lastCycle.scavengersReturned} RET
                  </span>
                  <span className="mx-1.5 text-[#5c564c]">/</span>
                  <span
                    className={
                      lastCycle.scavengersLost > 0
                        ? 'text-[#d9534f]'
                        : 'text-[#9c9484]'
                    }
                  >
                    {lastCycle.scavengersLost} LOST
                  </span>
                </p>
              </div>

              <div className="col-span-2 border-2 border-[#35312b] bg-[#12110f] p-2.5">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                  UPGRADES CONSTRUCTED ({lastCycle.upgradesBuilt.length})
                </p>
                <p className="mt-1 font-typewriter text-xs text-[#e5dcc8] truncate">
                  {lastCycle.upgradesBuilt.length > 0
                    ? lastCycle.upgradesBuilt.join(' • ')
                    : 'None constructed this cycle.'}
                </p>
              </div>
            </div>
          </section>

          {/* SECTION 2: CAMPAIGN TOTALS (SO FAR) + EXTRACTION COUNTDOWN */}
          <section
            aria-label="Campaign Totals"
            className="border-2 border-[#35312b] bg-[#12110f] p-3.5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#e5dcc8]">
                CAMPAIGN TOTALS (SO FAR)
              </h3>
              <span className="font-mono-num text-[10px] font-bold uppercase text-[#c86d1f]">
                {nightsRemaining} {nightsRemaining === 1 ? 'NIGHT' : 'NIGHTS'}{' '}
                UNTIL EXTRACTION
              </span>
            </div>

            {/* Extraction Countdown Bar */}
            <div>
              <div className="h-2.5 w-full overflow-hidden rounded-none border-2 border-[#35312b] bg-[#1c1a17]">
                <div
                  className="h-full bg-[#c86d1f] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between font-mono-num text-[9px] uppercase text-[#9c9484]">
                <span>
                  {totals.completedCycles} / {maxRounds} CYCLES SURVIVED
                </span>
                <span>{progressPct}% TO EXTRACTION</span>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-center">
              <div className="border border-[#35312b] bg-[#1c1a17] px-1.5 py-1.5">
                <p className="font-mono-num text-sm font-bold text-[#e5dcc8]">
                  {totals.zombiesKilled}
                </p>
                <p className="font-display text-[9px] font-bold uppercase tracking-wider text-[#9c9484]">
                  KILLS
                </p>
              </div>
              <div className="border border-[#35312b] bg-[#1c1a17] px-1.5 py-1.5">
                <p className="font-mono-num text-sm font-bold text-[#9db384]">
                  +{totals.scrapEarned}
                </p>
                <p className="font-display text-[9px] font-bold uppercase tracking-wider text-[#9c9484]">
                  EARNED
                </p>
              </div>
              <div className="border border-[#35312b] bg-[#1c1a17] px-1.5 py-1.5">
                <p className="font-mono-num text-sm font-bold text-[#c86d1f]">
                  -{totals.scrapSpent}
                </p>
                <p className="font-display text-[9px] font-bold uppercase tracking-wider text-[#9c9484]">
                  SPENT
                </p>
              </div>
              <div className="border border-[#35312b] bg-[#1c1a17] px-1.5 py-1.5">
                <p className="font-mono-num text-sm font-bold text-[#d9534f]">
                  -{totals.towerDamageTaken}
                </p>
                <p className="font-display text-[9px] font-bold uppercase tracking-wider text-[#9c9484]">
                  TOWER DMG
                </p>
              </div>
              <div className="border border-[#35312b] bg-[#1c1a17] px-1.5 py-1.5">
                <p className="font-mono-num text-sm font-bold text-[#e5dcc8]">
                  {totals.barricadeDamageBlocked}
                </p>
                <p className="font-display text-[9px] font-bold uppercase tracking-wider text-[#9c9484]">
                  BLOCKED
                </p>
              </div>
              <div className="border border-[#35312b] bg-[#1c1a17] px-1.5 py-1.5">
                <p className="font-mono-num text-sm font-bold text-[#e5dcc8]">
                  {totals.upgradesBuilt.length}
                </p>
                <p className="font-display text-[9px] font-bold uppercase tracking-wider text-[#9c9484]">
                  UPGRADES
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#35312b] bg-[#12110f] px-4 py-3 sm:px-5">
          <span className="font-typewriter text-[11px] text-[#9c9484]">
            Fresh hand drawn + 1 Daily Volunteer ready (free each Dawn).
          </span>

          <button
            type="button"
            id="proceed-next-day-btn"
            onClick={dismissCycleReport}
            className="rounded-none border-2 border-[#000] bg-[#c86d1f] px-5 py-2 font-display text-sm font-bold uppercase tracking-[0.14em] text-[#12110f] shadow-[3px_3px_0px_#000] hover:bg-[#d97b29] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
          >
            PROCEED TO DAY {round}
          </button>
        </div>
      </div>
    </div>
  );
}
