import { useEffect, useState } from 'react';
import {
  Building2,
  Coins,
  Compass,
  HelpCircle,
  Moon,
  Radio,
  RotateCcw,
  ScrollText,
  ShoppingBag,
  Skull,
  Sun,
  Sunrise,
  Swords,
  Volume2,
  VolumeX,
  Wrench,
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

export type HudDrawerTab = 'MARKET' | 'UPGRADES';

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
  const endDay = useGameStore((s) => s.endDay);
  const endNight = useGameStore((s) => s.endNight);
  const resetToSetup = useGameStore((s) => s.resetToSetup);

  const [apexOpen, setApexOpen] = useState(false);
  const [compoundOpen, setCompoundOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => isSfxMuted());

  useEffect(() => subscribeSfxMuted(setSfxMuted), []);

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
    <header className="relative z-30 shrink-0 border-b border-[#262c36] bg-[#0b0d10]/98 backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-[1680px] items-center justify-between gap-2 px-3">
        {/* LEFT: Brand + Round + Phase + Scrap */}
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 pr-2 border-r border-[#262c36] shrink-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-[#13161b] border border-amber-600/45 text-amber-500">
              <Skull className="h-3.5 w-3.5" />
            </div>
            <div className="leading-none">
              <h1 className="font-display text-sm font-extrabold tracking-wider uppercase text-[#e6e2d8]">
                Last Bastion
              </h1>
              <p className="font-mono-num text-[9px] text-slate-400 uppercase tracking-wider">
                {mode === 'SOLO' ? 'Solo' : `${startingPlayerCount}P Co-op`}
              </p>
            </div>
          </div>

          {/* Round 1-10 */}
          <div
            className="flex items-center gap-1.5 rounded-sm bg-[#13161b] border border-[#262c36] px-2 py-1 shrink-0"
            aria-label={`Round ${round} of ${maxRounds}`}
          >
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-400">
              RD
            </span>
            <span className="font-mono-num text-xs font-bold text-[#e6e2d8]">
              {round}/{maxRounds}
            </span>
            <div className="hidden 2xl:flex items-center gap-0.5 ml-0.5">
              {Array.from({ length: maxRounds }, (_, idx) => {
                const r = idx + 1;
                const isPast = r < round;
                const isCurrent = r === round;
                const isApexRound = r === maxRounds;
                return (
                  <span
                    key={r}
                    title={`Night ${r}`}
                    className={`h-1.5 transition-all ${
                      isCurrent
                        ? phase === 'NIGHT'
                          ? 'w-3 bg-rose-600'
                          : 'w-3 bg-amber-500'
                        : isPast
                          ? 'w-1.5 bg-emerald-500/75'
                          : isApexRound
                            ? 'w-2 bg-rose-950 border border-rose-600/70'
                            : 'w-1.5 bg-[#262c36]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Phase Badge */}
          {phase === 'DAY' && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-amber-600/15 border border-amber-500/45 px-2 py-1 font-display text-xs font-bold tracking-wider uppercase text-amber-300 shrink-0">
              <Sun className="h-3.5 w-3.5" />
              Day
            </span>
          )}
          {phase === 'NIGHT' && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-rose-700/20 border border-rose-500/50 px-2 py-1 font-display text-xs font-bold tracking-wider uppercase text-rose-300 shrink-0">
              <Moon className="h-3.5 w-3.5" />
              Night
            </span>
          )}
          {phase === 'DAWN' && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-cyan-500/15 border border-cyan-500/45 px-2 py-1 font-display text-xs font-bold tracking-wider uppercase text-cyan-300 shrink-0">
              <Sunrise className="h-3.5 w-3.5" />
              Dawn
            </span>
          )}
          {phase === 'DUSK' && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-rose-700/20 border border-rose-500/45 px-2 py-1 font-display text-xs font-bold tracking-wider uppercase text-rose-300 shrink-0">
              <Swords className="h-3.5 w-3.5" />
              Dusk
            </span>
          )}

          {/* Active Player Scrap */}
          {activePlayer && (
            <div
              className="inline-flex items-center gap-1 rounded-sm bg-[#13161b] border border-amber-600/40 px-2 py-1 shrink-0"
              title="Active Defender Scrap"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono-num text-xs font-bold text-amber-300">
                {activePlayer.scrap}
              </span>
              <span className="hidden sm:inline font-display text-[10px] font-bold uppercase tracking-wider text-amber-200/75">
                Scrap
              </span>
            </div>
          )}

          {/* Shared Compound Pool (Co-op) */}
          {mode === 'MULTIPLAYER' && compound.sharedScrapPool > 0 && (
            <div
              className="inline-flex items-center gap-1 rounded-sm bg-cyan-950/40 border border-cyan-500/40 px-2 py-1 shrink-0"
              title="Shared Compound Scrap Pool"
            >
              <Building2 className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono-num text-xs font-bold text-cyan-200">
                {compound.sharedScrapPool}
              </span>
              <span className="hidden xl:inline font-display text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">
                Pool
              </span>
            </div>
          )}
        </div>

        {/* CENTER: Market, Upgrades, Compound (0/6) Popover — Spotlight Target */}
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
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeDrawer === 'MARKET'
                ? 'border-amber-400 bg-amber-600/25 text-amber-200'
                : 'border-[#2c3340] bg-[#13161b] text-[#e6e2d8] hover:border-amber-500/50 hover:text-amber-200'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
            <span>Market</span>
          </button>

          <button
            type="button"
            id="tab-upgrades-btn"
            onClick={() => {
              setCompoundOpen(false);
              onToggleDrawer('UPGRADES');
            }}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeDrawer === 'UPGRADES'
                ? 'border-cyan-400 bg-cyan-600/25 text-cyan-200'
                : 'border-[#2c3340] bg-[#13161b] text-[#e6e2d8] hover:border-cyan-500/50 hover:text-cyan-200'
            }`}
          >
            <Wrench className="h-3.5 w-3.5 text-cyan-400" />
            <span>Upgrades</span>
          </button>

          {/* Inline Compound (0/6) Indicator + Popover */}
          <div
            className="relative"
            onMouseEnter={() => setCompoundOpen(true)}
            onMouseLeave={() => setCompoundOpen(false)}
          >
            <button
              type="button"
              id="compound-status-btn"
              onClick={() => setCompoundOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                builtCount > 0
                  ? 'border-cyan-500/45 bg-cyan-950/30 text-cyan-200 hover:bg-cyan-950/50'
                  : 'border-[#2c3340] bg-[#13161b] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden md:inline">Compound</span>
              <span className="font-mono-num text-[11px] font-bold text-cyan-300">
                ({builtCount}/6)
              </span>
            </button>

            {compoundOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full pt-1.5 z-50 w-[440px] max-w-[92vw]">
                <div className="rounded-sm border border-[#323a47] bg-[#13161b] p-3 shadow-2xl tactical-corners">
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
                          className={`rounded-sm border px-2 py-1 text-[10px] ${
                            isBuilt
                              ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
                              : 'border-[#262c36] bg-[#0b0d10]/80 text-slate-400'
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
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Apex Intel + Primary CTA + Tour + Manual + Log + New Game */}
        <div className="flex items-center gap-1.5 shrink-0">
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
              className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                compound.apexRevealed
                  ? 'bg-cyan-950/40 border-cyan-500/45 text-cyan-200 hover:bg-cyan-950/60'
                  : 'bg-[#13161b] border-[#262c36] text-slate-400 hover:border-[#3c4554]'
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 ${
                  compound.apexRevealed ? 'text-cyan-400' : 'text-zinc-500'
                }`}
              />
              <span className="hidden lg:inline font-display uppercase tracking-wider text-[11px]">
                Apex:{' '}
                <strong
                  className={
                    compound.apexRevealed ? 'text-rose-300' : 'text-slate-300'
                  }
                >
                  {compound.apexRevealed && revealedApexes.length > 0
                    ? revealedApexes.map((a) => a.name).join(' + ')
                    : 'UNKNOWN'}
                </strong>
              </span>
            </button>

            {apexOpen && (
              <div className="absolute right-0 top-full pt-1.5 w-80 z-50">
                <div className="rounded-sm border border-[#323a47] bg-[#13161b] p-3.5 shadow-2xl tactical-corners">
                  {compound.apexRevealed && revealedApexes.length > 0 ? (
                    <div className="space-y-2.5">
                      <p className="font-display text-[11px] font-bold uppercase tracking-widest text-cyan-400">
                        Confirmed Night 10 Apex Boss
                        {revealedApexes.length > 1 ? 'es' : ''}
                      </p>
                      {revealedApexes.map((apex) => (
                        <div
                          key={apex.id}
                          className="space-y-1.5 border-t border-[#262c36] pt-2 first:border-t-0 first:pt-0"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-rose-300">
                              {apex.name}
                            </h3>
                            <span className="rounded-sm bg-rose-700/25 border border-rose-500/40 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-300">
                              APEX
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono-num text-[11px]">
                            <span className="rounded-sm bg-[#0b0d10] px-1.5 py-0.5 text-emerald-300 border border-[#262c36]">
                              HP {apex.maxHp}
                            </span>
                            <span className="rounded-sm bg-[#0b0d10] px-1.5 py-0.5 text-rose-300 border border-[#262c36]">
                              DMG {apex.damage}
                            </span>
                            {apex.armor > 0 && (
                              <span className="rounded-sm bg-[#0b0d10] px-1.5 py-0.5 text-slate-300 border border-[#262c36]">
                                ARMOR {apex.armor}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] leading-relaxed text-slate-300">
                            {apex.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="font-display text-xs font-bold uppercase tracking-wider text-[#e6e2d8]">
                        Apex Threat Unidentified ({activeApexIds.length} Hidden)
                      </p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Build the <strong className="text-cyan-300">Radio Dish</strong>{' '}
                        Compound Building during Day to scout the Night 10 Apex
                        boss{activeApexIds.length > 1 ? 'es' : ''} early.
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
              className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 font-display text-xs font-extrabold tracking-wider uppercase transition-all cursor-pointer shadow-sm ${
                phase === 'DAY'
                  ? 'bg-amber-600 text-zinc-950 hover:bg-amber-500 active:scale-[0.98]'
                  : 'bg-rose-700 text-[#e6e2d8] hover:bg-rose-600 active:scale-[0.98]'
              }`}
            >
              {phase === 'DAY' ? (
                <span>End Day &rarr; Face Dusk</span>
              ) : (
                <>
                  <Swords className="h-3.5 w-3.5" />
                  <span>Resolve Horde</span>
                </>
              )}
            </button>
          )}

          {/* SFX Mute Toggle */}
          <button
            type="button"
            id="toggle-sfx-btn"
            onClick={() => toggleSfxMuted()}
            aria-pressed={sfxMuted}
            title={sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
            className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              sfxMuted
                ? 'border-[#262c36] bg-[#0e1116] text-slate-500 hover:border-slate-500 hover:text-slate-300'
                : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:border-emerald-400/60 hover:bg-emerald-950/50'
            }`}
          >
            {sfxMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span className="hidden xl:inline">
              {sfxMuted ? 'SFX OFF' : 'SFX ON'}
            </span>
          </button>

          {/* Board Tour Replay */}
          <button
            type="button"
            id="open-board-tour-btn"
            onClick={onOpenTour}
            title="Replay Interactive 5-Step Board Tour"
            className="inline-flex items-center gap-1 rounded-sm border border-[#2c3340] bg-[#13161b] px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-amber-300 hover:border-amber-500/50 hover:bg-amber-600/15 transition-colors cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden xl:inline">Tour</span>
          </button>

          {/* Field Manual */}
          <button
            type="button"
            id="open-field-manual-btn"
            onClick={onOpenManual}
            title="Open Field Manual"
            className="inline-flex items-center gap-1 rounded-sm border border-[#2c3340] bg-[#13161b] px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-500/50 hover:bg-cyan-600/15 transition-colors cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden xl:inline">Manual</span>
          </button>

          {/* Combat Log */}
          <button
            type="button"
            id="toggle-combat-log-btn"
            onClick={onToggleLog}
            title="Toggle Combat Log"
            className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              logOpen
                ? 'bg-[#222833] border-slate-500 text-[#e6e2d8]'
                : 'bg-[#13161b] border-[#2c3340] text-slate-300 hover:bg-[#1a1f27] hover:text-[#e6e2d8]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5 text-slate-400" />
            <span className="hidden xl:inline">Log</span>
            <span className="font-mono-num rounded-sm bg-[#0b0d10] px-1 text-[10px] text-slate-400">
              {combatLogCount}
            </span>
          </button>

          {/* New Game */}
          <button
            type="button"
            id="new-game-btn"
            onClick={handleNewGame}
            title="Return to Setup Screen"
            className="inline-flex items-center gap-1 rounded-sm border border-[#2c3340] bg-[#13161b] px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:border-rose-500/45 hover:text-rose-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden 2xl:inline">New Game</span>
          </button>
        </div>
      </div>
    </header>
  );
}
