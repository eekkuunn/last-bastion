import { useEffect, useState } from 'react';
import {
  Compass,
  HelpCircle,
  Radio,
  RotateCcw,
  ScrollText,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  COMPOUND_BUILDINGS,
  COMPOUND_EXTRA_PLAYER_COST_STEP,
} from '../data/upgrades';
import { ZOMBIES } from '../data/zombies';
import {
  isSfxMuted,
  subscribeSfxMuted,
  toggleSfxMuted,
} from '../engine/sfx';
import { useGameStore } from '../engine/store';
import type { CompoundBuildingId } from '../engine/types';
import { CompoundVisual } from './CompoundVisual';

export type HudDrawerTab = 'MARKET' | 'UPGRADES' | 'COMPOUND';

interface TopBarProps {
  activeDrawer: HudDrawerTab | null;
  onToggleDrawer: (tab: HudDrawerTab) => void;
  onToggleLog: () => void;
  logOpen: boolean;
  onOpenManual: () => void;
  onOpenTour: () => void;
  onClearPendingAction: () => void;
}

const COMPOUND_BUILDING_IDS: readonly CompoundBuildingId[] = [
  'radio_dish',
  'workshop',
  'field_hospital',
  'solar_grid',
  'compound_armory',
  'flare_launcher',
];

export function TopBar({
  activeDrawer,
  onToggleDrawer,
  onToggleLog,
  logOpen,
  onOpenManual,
  onOpenTour,
  onClearPendingAction,
}: TopBarProps) {
  const mode = useGameStore((s) => s.mode);
  const startingPlayerCount = useGameStore((s) => s.startingPlayerCount);
  const round = useGameStore((s) => s.round);
  const maxRounds = useGameStore((s) => s.maxRounds);
  const phase = useGameStore((s) => s.phase);
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const activeApexIds = useGameStore((s) => s.activeApexIds);
  const compound = useGameStore((s) => s.compound);
  const combatLogCount = useGameStore((s) => s.combatLog.length);
  const guidedTutorialActive = useGameStore((s) => s.guidedTutorialActive);
  const endDay = useGameStore((s) => s.endDay);
  const endNight = useGameStore((s) => s.endNight);
  const resetToSetup = useGameStore((s) => s.resetToSetup);

  const [apexOpen, setApexOpen] = useState(false);
  const [compoundOpen, setCompoundOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => isSfxMuted());

  useEffect(() => subscribeSfxMuted(setSfxMuted), []);

  // Dismiss HUD hover popovers cleanly whenever a modal/drawer opens
  useEffect(() => {
    if (activeDrawer !== null) {
      setCompoundOpen(false);
      setApexOpen(false);
    }
  }, [activeDrawer]);

  const activePlayer = players[activePlayerIndex] ?? players[0];
  const revealedApexes = activeApexIds.map((id) => ZOMBIES[id]);
  const builtCount = compound.buildings.length;

  const handlePhaseAction = () => {
    onClearPendingAction();
    setApexOpen(false);
    setCompoundOpen(false);
    if (phase === 'DAY') {
      endDay();
    } else if (phase === 'NIGHT') {
      endNight();
    }
  };

  const handleNewGame = () => {
    onClearPendingAction();
    setApexOpen(false);
    setCompoundOpen(false);
    resetToSetup();
  };

  return (
    <header className="relative z-30 shrink-0 border-b-2 border-[#35312b] bg-[#12110f]">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-2.5 py-2 lg:h-12 lg:flex-nowrap lg:py-0 lg:px-3">
        {/* LEFT: Stenciled Title + Round + Phase + Scrap */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <div className="pr-2 border-r-2 border-[#35312b] shrink-0 leading-none">
            <h1 className="font-display text-sm sm:text-base font-bold tracking-wider uppercase text-[#e5dcc8]">
              LAST BASTION
            </h1>
            <p className="font-mono-num text-[9px] text-[#9c9484] uppercase tracking-widest">
              {mode === 'SOLO' ? 'SOLO' : `${startingPlayerCount}P CO-OP`}
            </p>
          </div>

          {/* Round 1-10 */}
          <div
            className="flex items-center gap-1.5 rounded-none bg-[#1c1a17] border-2 border-[#35312b] px-2 py-0.5 shrink-0"
            aria-label={`Round ${round} of ${maxRounds}`}
          >
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
              RD
            </span>
            <span className="font-mono-num text-xs font-bold text-[#e5dcc8]">
              {round}/{maxRounds}
            </span>
          </div>

          {/* Stamped Phase Tag */}
          <span
            className={`inline-flex items-center rounded-none border-2 px-2 py-0.5 font-display text-xs font-bold tracking-widest uppercase shrink-0 ${
              phase === 'DAY'
                ? 'border-[#c86d1f] bg-[#c86d1f]/20 text-[#e5dcc8]'
                : phase === 'NIGHT' || phase === 'DUSK'
                  ? 'border-[#9b1c1c] bg-[#9b1c1c]/30 text-[#e5dcc8]'
                  : 'border-[#4d5d42] bg-[#4d5d42]/30 text-[#e5dcc8]'
            }`}
          >
            {phase}
          </span>

          {/* Active Player Scrap */}
          {activePlayer && (
            <div
              className="inline-flex items-center gap-1 rounded-none bg-[#1c1a17] border-2 border-[#35312b] px-2 py-0.5 shrink-0"
              title="Active Defender Scrap"
            >
              <span className="font-mono-num text-xs font-bold text-[#c86d1f]">
                {activePlayer.scrap}
              </span>
              <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                SCRAP
              </span>
            </div>
          )}

          {/* Shared Compound Pool (Co-op) */}
          {mode === 'MULTIPLAYER' && compound.sharedScrapPool > 0 && (
            <div
              className="inline-flex items-center gap-1 rounded-none bg-[#1c1a17] border-2 border-[#4d5d42] px-2 py-0.5 shrink-0"
              title="Shared Compound Scrap Pool"
            >
              <span className="font-mono-num text-xs font-bold text-[#9db384]">
                {compound.sharedScrapPool}
              </span>
              <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9c9484]">
                POOL
              </span>
            </div>
          )}
        </div>

        {/* CENTER: Market, Upgrades, Compound (0/6) — Spotlight Target */}
        <div
          data-tour="market"
          className="flex items-center gap-1.5 shrink-0"
        >
          <button
            type="button"
            id="tab-market-btn"
            onClick={() => {
              setCompoundOpen(false);
              onToggleDrawer('MARKET');
            }}
            className={`rounded-none border-2 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeDrawer === 'MARKET'
                ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                : 'border-[#35312b] bg-[#1c1a17] text-[#e5dcc8] hover:border-[#c86d1f]'
            }`}
          >
            MARKET
          </button>

          <button
            type="button"
            id="tab-upgrades-btn"
            onClick={() => {
              setCompoundOpen(false);
              onToggleDrawer('UPGRADES');
            }}
            className={`rounded-none border-2 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeDrawer === 'UPGRADES'
                ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                : 'border-[#35312b] bg-[#1c1a17] text-[#e5dcc8] hover:border-[#c86d1f]'
            }`}
          >
            UPGRADES
          </button>

          {/* Inline Compound (0/6) Button -> Opens Shared Compound Tab + Hover Preview */}
          <div
            className="relative"
            onMouseEnter={() => {
              if (activeDrawer === null && !guidedTutorialActive) {
                setCompoundOpen(true);
              }
            }}
            onMouseLeave={() => setCompoundOpen(false)}
          >
            <button
              type="button"
              id="compound-status-btn"
              onClick={() => {
                setCompoundOpen(false);
                onToggleDrawer('COMPOUND');
              }}
              className={`rounded-none border-2 px-2 py-0.5 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                activeDrawer === 'COMPOUND'
                  ? 'border-[#c86d1f] bg-[#c86d1f] text-[#12110f]'
                  : builtCount > 0
                    ? 'border-[#4d5d42] bg-[#4d5d42]/25 text-[#e5dcc8] hover:border-[#c86d1f]'
                    : 'border-[#35312b] bg-[#1c1a17] text-[#9c9484] hover:border-[#c86d1f] hover:text-[#e5dcc8]'
              }`}
              title="Open Shared Compound Buildings"
            >
              <span className="hidden sm:inline">COMPOUND </span>
              <span
                className={`font-mono-num text-[11px] ${
                  activeDrawer === 'COMPOUND' ? 'text-[#12110f]' : 'text-[#e5dcc8]'
                }`}
              >
                ({builtCount}/6)
              </span>
            </button>

            {compoundOpen && activeDrawer === null && !guidedTutorialActive && (
              <div className="pointer-events-none absolute left-0 sm:left-1/2 sm:-translate-x-1/2 top-full pt-1.5 z-40 w-[330px] sm:w-[440px] max-w-[92vw]">
                <div className="rounded-none border-2 border-[#35312b] bg-[#1c1a17] p-3 shadow-[5px_5px_0px_#000]">
                  <CompoundVisual />
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    {COMPOUND_BUILDING_IDS.map((id) => {
                      const def = COMPOUND_BUILDINGS[id];
                      const isBuilt = compound.buildings.includes(id);
                      const scaledCost =
                        def.baseCost +
                        COMPOUND_EXTRA_PLAYER_COST_STEP *
                          Math.max(0, startingPlayerCount - 1);
                      return (
                        <div
                          key={id}
                          className={`rounded-none border px-2 py-1 text-[10px] ${
                            isBuilt
                              ? 'border-[#4d5d42] bg-[#4d5d42]/25 text-[#e5dcc8]'
                              : 'border-[#35312b] bg-[#12110f] text-[#9c9484]'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span className="truncate">{def.name}</span>
                            <span className="font-mono-num text-[9px] uppercase">
                              {isBuilt ? 'ONLINE' : `${scaledCost}S`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 border-t border-[#35312b] pt-1.5 text-center font-mono-num text-[9px] font-bold uppercase tracking-widest text-[#c86d1f]">
                    CLICK TO OPEN SHARED COMPOUND &rarr;
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Apex Intel + Primary CTA + Utilities */}
        <div className="flex flex-wrap items-center gap-1.5 w-full justify-between lg:w-auto lg:justify-end shrink-0">
          {/* Apex Intel Badge */}
          <div
            className="relative"
            onMouseEnter={() => setApexOpen(true)}
            onMouseLeave={() => setApexOpen(false)}
          >
            <button
              type="button"
              id="apex-intel-badge"
              onClick={() => setApexOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-none border-2 px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                compound.apexRevealed
                  ? 'border-[#9b1c1c] bg-[#9b1c1c]/25 text-[#e5dcc8]'
                  : 'border-[#35312b] bg-[#1c1a17] text-[#9c9484] hover:border-[#c86d1f]'
              }`}
            >
              <Radio className="h-3.5 w-3.5 text-[#c86d1f]" />
              <span className="hidden xl:inline font-display uppercase tracking-wider">
                APEX:{' '}
                <strong
                  className={
                    compound.apexRevealed ? 'text-[#d9534f]' : 'text-[#e5dcc8]'
                  }
                >
                  {compound.apexRevealed && revealedApexes.length > 0
                    ? revealedApexes.map((a) => a.name).join(' + ')
                    : 'UNKNOWN'}
                </strong>
              </span>
            </button>

            {apexOpen && (
              <div className="absolute left-0 lg:left-auto lg:right-0 top-full pt-1.5 w-72 sm:w-80 z-50">
                <div className="rounded-none border-2 border-[#35312b] bg-[#1c1a17] p-3.5 shadow-[5px_5px_0px_#000]">
                  {compound.apexRevealed && revealedApexes.length > 0 ? (
                    <div className="space-y-2.5">
                      <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[#c86d1f]">
                        CONFIRMED NIGHT 10 APEX
                      </p>
                      {revealedApexes.map((apex) => (
                        <div
                          key={apex.id}
                          className="space-y-1.5 border-t border-[#35312b] pt-2 first:border-t-0 first:pt-0"
                        >
                          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#d9534f]">
                            {apex.name}
                          </h3>
                          <div className="flex items-center gap-1.5 font-mono-num text-[11px]">
                            <span className="bg-[#12110f] px-1.5 py-0.5 text-[#9db384] border border-[#35312b]">
                              HP {apex.maxHp}
                            </span>
                            <span className="bg-[#12110f] px-1.5 py-0.5 text-[#d9534f] border border-[#35312b]">
                              DMG {apex.damage}
                            </span>
                            {apex.armor > 0 && (
                              <span className="bg-[#12110f] px-1.5 py-0.5 text-[#e5dcc8] border border-[#35312b]">
                                ARMOR {apex.armor}
                              </span>
                            )}
                          </div>
                          <p className="font-typewriter text-[11px] leading-relaxed text-[#9c9484]">
                            {apex.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="font-display text-xs font-bold uppercase tracking-wider text-[#e5dcc8]">
                        APEX UNIDENTIFIED ({activeApexIds.length} HIDDEN)
                      </p>
                      <p className="font-typewriter text-[11px] text-[#9c9484] leading-relaxed">
                        Build the <strong className="text-[#c86d1f]">Radio Dish</strong>{' '}
                        during Day to intercept Night 10 Apex telemetry early.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Primary Phase CTA */}
          {(phase === 'DAY' || phase === 'NIGHT') && (
            <button
              type="button"
              id="phase-action-btn"
              onClick={handlePhaseAction}
              className={`rounded-none border-2 border-[#000] px-3 py-1 font-display text-xs font-bold tracking-[0.1em] uppercase shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer ${
                phase === 'DAY'
                  ? 'bg-[#c86d1f] text-[#12110f] hover:bg-[#d97b29]'
                  : 'bg-[#9b1c1c] text-[#e5dcc8] hover:bg-[#b52222]'
              }`}
            >
              {phase === 'DAY' ? 'END DAY → DUSK' : 'RESOLVE HORDE'}
            </button>
          )}

          {/* Compact Utility Cluster */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              id="toggle-sfx-btn"
              onClick={() => toggleSfxMuted()}
              aria-pressed={sfxMuted}
              title={sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
              className={`inline-flex items-center gap-1 rounded-none border-2 px-1.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                sfxMuted
                  ? 'border-[#35312b] bg-[#12110f] text-[#9c9484]'
                  : 'border-[#4d5d42] bg-[#4d5d42]/25 text-[#e5dcc8]'
              }`}
            >
              {sfxMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#9db384]" />
              )}
              <span className="hidden xl:inline">
                {sfxMuted ? 'SFX OFF' : 'SFX ON'}
              </span>
            </button>

            <button
              type="button"
              id="open-board-tour-btn"
              onClick={onOpenTour}
              title="Replay Interactive 5-Step Board Tour"
              className="inline-flex items-center gap-1 rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-1.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] transition-colors cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#c86d1f]" />
              <span className="hidden xl:inline">TOUR</span>
            </button>

            <button
              type="button"
              id="open-field-manual-btn"
              onClick={onOpenManual}
              title="Open Field Manual"
              className="inline-flex items-center gap-1 rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-1.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#e5dcc8] hover:border-[#c86d1f] transition-colors cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#9c9484]" />
              <span className="hidden xl:inline">MANUAL</span>
            </button>

            <button
              type="button"
              id="toggle-combat-log-btn"
              onClick={onToggleLog}
              title="Toggle Combat Log"
              className={`inline-flex items-center gap-1 rounded-none border-2 px-1.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                logOpen
                  ? 'border-[#c86d1f] bg-[#24211d] text-[#e5dcc8]'
                  : 'border-[#35312b] bg-[#1c1a17] text-[#9c9484] hover:text-[#e5dcc8]'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span className="font-mono-num text-[10px]">{combatLogCount}</span>
            </button>

            <button
              type="button"
              id="new-game-btn"
              onClick={handleNewGame}
              title="Return to Title Screen"
              className="inline-flex items-center rounded-none border-2 border-[#35312b] bg-[#1c1a17] px-1.5 py-0.5 text-[#9c9484] hover:border-[#9b1c1c] hover:text-[#e5dcc8] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
