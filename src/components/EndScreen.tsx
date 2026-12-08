import {
  Building2,
  RotateCcw,
  Settings2,
  Shield,
  Skull,
  Swords,
  Trophy,
  UserX,
} from 'lucide-react';
import { CARDS } from '../data/cards';
import { ZOMBIES } from '../data/zombies';
import { useGameStore } from '../engine/store';

export function EndScreen() {
  const mode = useGameStore((s) => s.mode);
  const phase = useGameStore((s) => s.phase);
  const outcome = useGameStore((s) => s.outcome);
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const activeApexIds = useGameStore((s) => s.activeApexIds);
  const compoundBuildings = useGameStore((s) => s.compound.buildings);
  const combatLog = useGameStore((s) => s.combatLog);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const resetToSetup = useGameStore((s) => s.resetToSetup);

  if (phase !== 'GAME_OVER') return null;

  const isVictory = outcome === 'VICTORY';
  const standingTowers = players.filter((p) => !p.tower.fallen).length;

  const zombiesKilled = combatLog.filter((line) =>
    line.includes('was killed!'),
  ).length;

  const survivorsLost = players.reduce(
    (sum, p) =>
      sum + p.lost.filter((c) => CARDS[c.defId].category === 'ALLY').length,
    0,
  );

  const totalUpgrades =
    players.reduce((sum, p) => sum + p.tower.upgrades.length, 0) +
    compoundBuildings.length;

  const roundsSurvived = isVictory ? round : Math.max(0, round - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Victory Summary' : 'Defeat Summary'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 backdrop-blur-md"
    >
      <div
        className={`w-full max-w-xl rounded-2xl border bg-zinc-900 p-7 shadow-2xl ${
          isVictory ? 'border-emerald-500/50' : 'border-rose-500/50'
        }`}
      >
        {/* Banner */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${
              isVictory
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            {isVictory ? (
              <Trophy className="h-7 w-7" />
            ) : (
              <Skull className="h-7 w-7" />
            )}
          </div>

          <p
            className={`mt-3 text-xs font-bold uppercase tracking-widest ${
              isVictory ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isVictory ? 'Bastion Secured' : 'Bastion Overrun'}
          </p>

          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-zinc-100">
            {isVictory ? 'VICTORY' : 'DEFEAT'}
          </h2>

          <p className="mt-2 text-sm text-slate-400 max-w-md">
            {isVictory
              ? `Survived all 10 Nights and the Apex Assault with ${standingTowers}/${players.length} Tower${players.length > 1 ? 's' : ''} standing.`
              : `All Towers fell on Round ${round}. The horde overwhelmed the perimeter.`}
          </p>
        </div>

        {/* Run Stats Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
            <Shield className="mx-auto h-4 w-4 text-emerald-400" />
            <p className="mt-1.5 font-mono-num text-xl font-bold text-zinc-100">
              {roundsSurvived}/10
            </p>
            <p className="text-[11px] text-slate-400">Nights Survived</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
            <Swords className="mx-auto h-4 w-4 text-rose-400" />
            <p className="mt-1.5 font-mono-num text-xl font-bold text-zinc-100">
              {zombiesKilled}
            </p>
            <p className="text-[11px] text-slate-400">Zombies Killed</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
            <UserX className="mx-auto h-4 w-4 text-amber-400" />
            <p className="mt-1.5 font-mono-num text-xl font-bold text-zinc-100">
              {survivorsLost}
            </p>
            <p className="text-[11px] text-slate-400">Survivors Lost</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
            <Building2 className="mx-auto h-4 w-4 text-cyan-400" />
            <p className="mt-1.5 font-mono-num text-xl font-bold text-zinc-100">
              {totalUpgrades}
            </p>
            <p className="text-[11px] text-slate-400">Upgrades Built</p>
          </div>
        </div>

        {/* Apex Boss(es) Faced */}
        {activeApexIds.length > 0 && (
          <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/75 p-4 space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400">
              Night 10 Apex Threat{activeApexIds.length > 1 ? 's' : ''}
            </p>
            {activeApexIds.map((apexId) => {
              const apex = ZOMBIES[apexId];
              return (
                <div
                  key={apexId}
                  className="border-t border-zinc-800/80 pt-2 first:border-t-0 first:pt-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-zinc-100">
                      {apex.name}
                    </span>
                    <span className="font-mono-num text-xs text-slate-300">
                      {apex.maxHp} HP &bull; {apex.damage} DMG
                      {apex.armor > 0 ? ` • Armor ${apex.armor}` : ''}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                    {apex.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            id="play-again-btn"
            onClick={() =>
              startNewGame({
                mode,
                playerNames: players.map((p) => p.name),
              })
            }
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              isVictory
                ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            id="change-mode-btn"
            onClick={resetToSetup}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            <Settings2 className="h-4 w-4" />
            <span>Change Mode</span>
          </button>
        </div>
      </div>
    </div>
  );
}
