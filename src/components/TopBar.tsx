import { useState } from 'react';
import {
  Building2,
  Coins,
  HelpCircle,
  Moon,
  Radio,
  RotateCcw,
  ScrollText,
  Skull,
  Sun,
  Sunrise,
  Swords,
} from 'lucide-react';
import { ZOMBIES } from '../data/zombies';
import { useGameStore } from '../engine/store';

interface TopBarProps {
  onToggleLog: () => void;
  logOpen: boolean;
  onOpenManual: () => void;
  onClearPendingAction: () => void;
}

export function TopBar({
  onToggleLog,
  logOpen,
  onOpenManual,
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
  const apexRevealed = useGameStore((s) => s.compound.apexRevealed);
  const sharedScrapPool = useGameStore((s) => s.compound.sharedScrapPool);
  const combatLogCount = useGameStore((s) => s.combatLog.length);
  const endDay = useGameStore((s) => s.endDay);
  const endNight = useGameStore((s) => s.endNight);
  const resetToSetup = useGameStore((s) => s.resetToSetup);

  const [apexOpen, setApexOpen] = useState(false);

  const activePlayer = players[activePlayerIndex] ?? players[0];
  const revealedApexes = activeApexIds.map((id) => ZOMBIES[id]);

  const handlePhaseAction = () => {
    onClearPendingAction();
    if (phase === 'DAY') {
      endDay();
    } else if (phase === 'NIGHT') {
      endNight();
    }
  };

  const handleNewGame = () => {
    onClearPendingAction();
    setApexOpen(false);
    resetToSetup();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 py-2">
        {/* Brand + Round Tracker + Phase Badge + Scrap */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 pr-2 border-r border-zinc-800">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-700 text-amber-400">
              <Skull className="h-3.5 w-3.5" />
            </div>
            <div className="leading-none">
              <h1 className="text-xs font-bold tracking-wider uppercase text-zinc-100">
                Last Bastion
              </h1>
              <p className="mt-0.5 text-[10px] text-slate-400 font-medium">
                {mode === 'SOLO' ? 'Solo' : `${startingPlayerCount}P Co-op`}
              </p>
            </div>
          </div>

          {/* Round 1-10 Tracker */}
          <div
            className="flex items-center gap-1.5 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1"
            aria-label={`Round ${round} of ${maxRounds}`}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Rd
            </span>
            <span className="font-mono-num text-xs font-bold text-zinc-100">
              {round}/{maxRounds}
            </span>
            <div className="hidden lg:flex items-center gap-0.5 ml-1">
              {Array.from({ length: maxRounds }, (_, idx) => {
                const r = idx + 1;
                const isPast = r < round;
                const isCurrent = r === round;
                const isApexRound = r === maxRounds;
                return (
                  <span
                    key={r}
                    title={`Night ${r}`}
                    className={`h-1.5 rounded-sm transition-all ${
                      isCurrent
                        ? phase === 'NIGHT'
                          ? 'w-3.5 bg-rose-500'
                          : 'w-3.5 bg-amber-400'
                        : isPast
                          ? 'w-1.5 bg-emerald-500/70'
                          : isApexRound
                            ? 'w-2 bg-rose-950 border border-rose-500/60'
                            : 'w-1.5 bg-zinc-800'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Phase Badge */}
          {phase === 'DAY' && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/35 px-2.5 py-1 text-xs font-bold tracking-wider uppercase text-amber-300">
              <Sun className="h-3.5 w-3.5" />
              Day
            </span>
          )}
          {phase === 'NIGHT' && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-500/40 px-2.5 py-1 text-xs font-bold tracking-wider uppercase text-rose-300">
              <Moon className="h-3.5 w-3.5" />
              Night
            </span>
          )}
          {phase === 'DAWN' && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 px-2.5 py-1 text-xs font-bold tracking-wider uppercase text-cyan-300">
              <Sunrise className="h-3.5 w-3.5" />
              Dawn
            </span>
          )}
          {phase === 'DUSK' && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-500/35 px-2.5 py-1 text-xs font-bold tracking-wider uppercase text-rose-300">
              <Swords className="h-3.5 w-3.5" />
              Dusk
            </span>
          )}

          {/* Active Player Scrap Counter */}
          {activePlayer && (
            <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 border border-amber-500/30 px-2.5 py-1">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono-num text-xs font-bold text-amber-300">
                {activePlayer.scrap}
              </span>
              <span className="text-[11px] font-medium text-amber-200/70">
                Scrap
              </span>
            </div>
          )}

          {/* Shared Compound Pool Readout (Co-op) */}
          {mode === 'MULTIPLAYER' && sharedScrapPool > 0 && (
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/10 border border-cyan-500/35 px-2.5 py-1"
              title="Shared Compound Scrap Pool"
            >
              <Building2 className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono-num text-xs font-bold text-cyan-200">
                {sharedScrapPool}
              </span>
              <span className="text-[11px] font-medium text-cyan-300/80">
                Pool
              </span>
            </div>
          )}
        </div>

        {/* Right Controls: Apex Intel + Phase Action + Log + New Game */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Apex Intel Badge with Hover/Click Popover */}
          <div
            className="relative"
            onMouseEnter={() => apexRevealed && setApexOpen(true)}
            onMouseLeave={() => setApexOpen(false)}
          >
            <button
              type="button"
              id="apex-intel-badge"
              onClick={() => setApexOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors ${
                apexRevealed
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/20 cursor-pointer'
                  : 'bg-zinc-900 border-zinc-800 text-slate-400 hover:border-zinc-700 cursor-pointer'
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 ${
                  apexRevealed ? 'text-cyan-400' : 'text-zinc-500'
                }`}
              />
              <span>
                Night 10 Apex:{' '}
                <strong
                  className={apexRevealed ? 'text-rose-300' : 'text-zinc-400'}
                >
                  {apexRevealed && revealedApexes.length > 0
                    ? revealedApexes.map((a) => a.name).join(' + ')
                    : 'UNKNOWN'}
                </strong>
              </span>
            </button>

            {apexOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-zinc-700 bg-zinc-900 p-4 shadow-2xl z-50">
                {apexRevealed && revealedApexes.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                      Confirmed Night 10 Apex Boss
                      {revealedApexes.length > 1 ? 'es' : ''}
                    </p>
                    {revealedApexes.map((apex) => (
                      <div
                        key={apex.id}
                        className="space-y-2 border-t border-zinc-800 pt-2.5 first:border-t-0 first:pt-0"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-rose-300">
                            {apex.name}
                          </h3>
                          <span className="rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                            APEX
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono-num text-xs">
                          <span className="rounded bg-zinc-950 px-2 py-0.5 text-emerald-300 border border-zinc-800">
                            HP {apex.maxHp}
                          </span>
                          <span className="rounded bg-zinc-950 px-2 py-0.5 text-rose-300 border border-zinc-800">
                            DMG {apex.damage}
                          </span>
                          {apex.armor > 0 && (
                            <span className="rounded bg-zinc-950 px-2 py-0.5 text-slate-300 border border-zinc-800">
                              ARMOR {apex.armor}
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-300">
                          {apex.description}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-zinc-200">
                      Apex Threat Unidentified ({activeApexIds.length} Hidden)
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Build the <strong className="text-cyan-300">Radio Dish</strong>{' '}
                      Compound Building during Day to intercept signals and reveal
                      the Night 10 Apex boss{activeApexIds.length > 1 ? 'es' : ''} early.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Primary Phase Transition Button */}
          {(phase === 'DAY' || phase === 'NIGHT') && (
            <button
              type="button"
              id="phase-action-btn"
              onClick={handlePhaseAction}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1 text-xs font-bold tracking-wide uppercase transition-all cursor-pointer shadow-sm ${
                phase === 'DAY'
                  ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400 active:scale-[0.98]'
                  : 'bg-rose-600 text-white hover:bg-rose-500 active:scale-[0.98]'
              }`}
            >
              {phase === 'DAY' ? (
                <span>End Day &rarr; Face Dusk</span>
              ) : (
                <>
                  <Swords className="h-3.5 w-3.5" />
                  <span>Resolve Horde Strike</span>
                </>
              )}
            </button>
          )}

          {/* Field Manual (?) Button */}
          <button
            type="button"
            id="open-field-manual-btn"
            onClick={onOpenManual}
            title="Open Field Manual (Turn Order, Keywords, Co-op Rules)"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-cyan-200 hover:border-cyan-500/40 hover:bg-cyan-500/10 transition-colors cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden xl:inline">Manual</span>
          </button>

          {/* Combat Log Toggle */}
          <button
            type="button"
            id="toggle-combat-log-btn"
            onClick={onToggleLog}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              logOpen
                ? 'bg-slate-800 border-slate-600 text-zinc-100'
                : 'bg-zinc-900 border-zinc-800 text-slate-300 hover:bg-zinc-800 hover:text-zinc-100'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5 text-slate-400" />
            <span>Log</span>
            <span className="font-mono-num rounded bg-zinc-950 px-1.5 py-0.5 text-[10px] text-slate-400">
              {combatLogCount}
            </span>
          </button>

          {/* New Game -> Setup Screen */}
          <button
            type="button"
            id="new-game-btn"
            onClick={handleNewGame}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>New Game</span>
          </button>
        </div>
      </div>
    </header>
  );
}
