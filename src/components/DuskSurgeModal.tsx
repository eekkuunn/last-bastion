import { useState } from 'react';
import { AlertTriangle, Heart, Shield, Skull, Swords } from 'lucide-react';
import { ZOMBIES } from '../data/zombies';
import { useGameStore } from '../engine/store';
import { getKeywordBadge } from './uiTypes';

export function DuskSurgeModal() {
  const phase = useGameStore((s) => s.phase);
  const round = useGameStore((s) => s.round);
  const players = useGameStore((s) => s.players);
  const pendingSurgeZombies = useGameStore((s) => s.pendingSurgeZombies);
  const assignSurgeZombie = useGameStore((s) => s.assignSurgeZombie);

  const [selectedZombieId, setSelectedZombieId] = useState<string>('');

  if (phase !== 'DUSK' || pendingSurgeZombies.length === 0) {
    return null;
  }

  const activeZombie =
    pendingSurgeZombies.find((z) => z.instanceId === selectedZombieId) ??
    pendingSurgeZombies[0];
  const activeDef = ZOMBIES[activeZombie.defId];
  const activeTowers = players.filter((p) => !p.tower.fallen);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dusk Surge Lane Assignment"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl rounded-2xl border border-rose-500/45 bg-zinc-900 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-rose-400">
                Night {round} Dusk — Co-op Surge Assignment
              </p>
              <h2 className="text-lg font-bold text-zinc-100">
                Assign Incoming Threats ({pendingSurgeZombies.length} Remaining)
              </h2>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 px-2.5 py-1 text-xs font-semibold text-amber-200">
            <AlertTriangle className="h-3.5 w-3.5" />
            Team Decision
          </span>
        </div>

        {/* Pending Surge / Apex Queue */}
        <div className="mt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            1. Select Incoming Threat
          </p>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {pendingSurgeZombies.map((zombie) => {
              const def = ZOMBIES[zombie.defId];
              const isSelected = zombie.instanceId === activeZombie.instanceId;
              const isApex = def.tier === 'APEX';
              return (
                <button
                  key={zombie.instanceId}
                  type="button"
                  onClick={() => setSelectedZombieId(zombie.instanceId)}
                  className={`flex w-60 shrink-0 flex-col justify-between rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? isApex
                        ? 'border-rose-400 bg-rose-950/45 shadow-md'
                        : 'border-amber-400 bg-amber-950/25 shadow-md'
                      : 'border-zinc-800 bg-zinc-950/80 hover:border-zinc-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isApex
                            ? 'bg-rose-600/30 text-rose-200 border border-rose-500/50'
                            : 'bg-zinc-800 text-slate-300'
                        }`}
                      >
                        {isApex ? 'APEX BOSS' : `Tier ${def.tier} Surge`}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-rose-300">
                        {zombie.maxHp} HP &bull; {zombie.damage} DMG
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-zinc-100">
                      {def.name}
                    </h3>
                    {def.keywords.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {def.keywords.map((kw) => {
                          const badge = getKeywordBadge(kw, zombie.armor);
                          return (
                            <span
                              key={kw}
                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <p className="mt-1.5 text-[11px] leading-snug text-slate-300">
                      {def.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Active Tower Selector */}
        <div className="mt-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            2. Choose Active Tower Lane to Absorb{' '}
            <span className="text-rose-300">{activeDef.name}</span>
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {activeTowers.map((towerPlayer) => (
              <button
                key={towerPlayer.id}
                type="button"
                id={`assign-surge-to-${towerPlayer.id}`}
                onClick={() =>
                  assignSurgeZombie(activeZombie.instanceId, towerPlayer.id)
                }
                className="flex flex-col justify-between rounded-xl border border-zinc-700 bg-zinc-950/85 p-3.5 text-left hover:border-rose-400 hover:bg-rose-950/20 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                      T{towerPlayer.seatIndex + 1}
                    </span>
                    <span className="text-sm font-bold text-zinc-100">
                      {towerPlayer.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono-num text-xs">
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                      <Heart className="h-3 w-3" />
                      {towerPlayer.tower.hp}/{towerPlayer.tower.maxHp}
                    </span>
                    {towerPlayer.tower.barricadeHp > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                        <Shield className="h-3 w-3" />
                        {towerPlayer.tower.barricadeHp}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                  <Skull className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                  <span>
                    Current lane ({towerPlayer.tower.lane.length}):{' '}
                    {towerPlayer.tower.lane
                      .map((z) => ZOMBIES[z.defId].name)
                      .join(', ') || 'Empty'}
                  </span>
                </div>

                <div className="mt-3 pt-2 border-t border-zinc-800 text-xs font-bold text-rose-300">
                  Assign {activeDef.name} Here &rarr;
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
