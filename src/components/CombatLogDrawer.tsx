import { useEffect, useRef } from 'react';
import { ScrollText, X } from 'lucide-react';
import { useGameStore } from '../engine/store';

interface CombatLogDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CombatLogDrawer({ open, onClose }: CombatLogDrawerProps) {
  const combatLog = useGameStore((s) => s.combatLog);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, combatLog.length]);

  if (!open) return null;

  return (
    <aside
      aria-label="Combat Log"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950/98 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-100">
            Combat Log
          </h2>
          <span className="font-mono-num rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[11px] text-slate-400">
            {combatLog.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors cursor-pointer"
          aria-label="Close combat log"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {combatLog.length === 0 ? (
          <p className="text-xs text-slate-500 p-2">No events recorded yet.</p>
        ) : (
          combatLog.map((entry, idx) => {
            const isDanger =
              entry.includes('TOWER FALLEN') ||
              entry.includes('DEFEAT') ||
              entry.includes('LOST') ||
              entry.includes('APEX ARRIVAL') ||
              entry.includes('dealt ') && entry.includes('Tower');
            const isKill =
              entry.includes('was killed!') || entry.includes('VICTORY');
            const isHeader = entry.includes('---');
            const isScavenge = entry.includes('[Scavenge]');

            return (
              <div
                key={`${idx}-${entry.slice(0, 16)}`}
                className={`rounded-md px-2.5 py-1.5 text-xs leading-relaxed border ${
                  isHeader
                    ? 'bg-zinc-900 border-zinc-700 font-semibold text-zinc-100'
                    : isDanger
                      ? 'bg-rose-950/40 border-rose-900/50 text-rose-200'
                      : isKill
                        ? 'bg-emerald-950/40 border-emerald-900/50 text-emerald-200'
                        : isScavenge
                          ? 'bg-amber-950/30 border-amber-900/40 text-amber-200'
                          : 'bg-zinc-900/60 border-zinc-800/80 text-slate-300'
                }`}
              >
                {entry}
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
    </aside>
  );
}
