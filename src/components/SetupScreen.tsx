import { useState } from 'react';
import {
  BookOpen,
  Building2,
  Compass,
  Film,
  Play,
  Shield,
  Skull,
  User,
  Users,
} from 'lucide-react';
import { useGameStore } from '../engine/store';
import type { GameMode } from '../engine/types';
import {
  ONBOARDING_STORAGE_KEY,
  OnboardingModal,
} from './OnboardingModal';

const DEFAULT_NAMES = ['Commander', 'Vanguard', 'Warden', 'Sentinel'];

interface SetupScreenProps {
  onWatchIntro?: () => void;
}

function isOnboardingAlreadyDismissed(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function SetupScreen({ onWatchIntro }: SetupScreenProps) {
  const startNewGame = useGameStore((s) => s.startNewGame);

  const [playerCount, setPlayerCount] = useState<1 | 2 | 3 | 4>(1);
  const [names, setNames] = useState<string[]>([...DEFAULT_NAMES]);
  const [howToPlayOpen, setHowToPlayOpen] = useState<boolean>(false);

  const mode: GameMode = playerCount === 1 ? 'SOLO' : 'MULTIPLAYER';
  const scavengeCards = playerCount >= 3 ? 60 : 30;
  const apexCount = playerCount >= 3 ? 2 : 1;
  const compoundExtraCost = (playerCount - 1) * 2;

  const handleNameChange = (index: number, value: string) => {
    setNames((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleCloseHowToPlay = (dontShowAgain: boolean) => {
    setHowToPlayOpen(false);
    try {
      if (dontShowAgain) {
        window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const activeNames = names
      .slice(0, playerCount)
      .map((name, idx) => name.trim() || DEFAULT_NAMES[idx]);
    startNewGame({ mode, playerNames: activeNames });
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900/95 p-6 sm:p-8 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-5">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-950 border border-zinc-700 text-amber-400">
              <Skull className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                Tactical Survival Deckbuilder
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100">
                Last Bastion
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                Scavenge by Day. Fortify your Towers. Survive 10 Nights and the Apex Assault.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="how-to-play-btn"
              onClick={() => setHowToPlayOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-400 hover:bg-cyan-500/20 transition-colors cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
              <span>How to Play</span>
            </button>

            {onWatchIntro && (
              <button
                type="button"
                id="watch-intro-btn"
                onClick={onWatchIntro}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950/90 px-3 py-2 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-amber-500/50 hover:text-amber-200 transition-colors cursor-pointer"
              >
                <Film className="h-3.5 w-3.5 text-amber-400" />
                <span>Watch Intro</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleStart} className="mt-6 space-y-6">
          {/* Mode & Tower Count Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
              Select Mission Mode
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {([1, 2, 3, 4] as const).map((count) => {
                const selected = playerCount === count;
                const isSolo = count === 1;
                return (
                  <button
                    key={count}
                    type="button"
                    id={`mode-select-${count}p`}
                    onClick={() => setPlayerCount(count)}
                    className={`flex flex-col items-center justify-center rounded-xl border p-3.5 text-center transition-all cursor-pointer ${
                      selected
                        ? isSolo
                          ? 'border-amber-400 bg-amber-500/15 text-amber-200 shadow-sm'
                          : 'border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-sm'
                        : 'border-zinc-800 bg-zinc-950/75 text-slate-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {isSolo ? (
                      <User className="h-5 w-5 mb-1.5" />
                    ) : (
                      <Users className="h-5 w-5 mb-1.5" />
                    )}
                    <span className="text-sm font-bold">
                      {isSolo ? 'Solo' : `${count}P Co-op`}
                    </span>
                    <span className="mt-0.5 text-[11px] opacity-80">
                      {count} Tower{count > 1 ? 's' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable Defender Names */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
              {playerCount === 1 ? 'Defender Name' : 'Tower Defenders (Adjacent Seat Order)'}
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Array.from({ length: playerCount }, (_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2"
                >
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-[11px] font-bold text-slate-300">
                    T{idx + 1}
                  </span>
                  <input
                    type="text"
                    id={`player-name-input-${idx + 1}`}
                    value={names[idx] ?? ''}
                    maxLength={20}
                    placeholder={DEFAULT_NAMES[idx]}
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>
              ))}
            </div>
            {playerCount > 1 && (
              <p className="mt-1.5 text-[11px] text-slate-400">
                Seats are adjacent in order (T1 &harr; T2{playerCount >= 3 ? ' ↔ T3' : ''}
                {playerCount === 4 ? ' ↔ T4' : ''}) for Sidearm, Hunting Rifle, Field Medic, and Sniper Nest support.
              </p>
            )}
          </div>

          {/* Mission Parameters Summary */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                <Shield className="h-3.5 w-3.5" />
                Towers
              </div>
              <p className="mt-1 font-mono-num text-sm font-bold text-zinc-100">
                {playerCount} &times; 15 HP
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                <Compass className="h-3.5 w-3.5" />
                Scavenge Deck
              </div>
              <p className="mt-1 font-mono-num text-sm font-bold text-zinc-100">
                {scavengeCards} Cards
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-400">
                <Skull className="h-3.5 w-3.5" />
                Night 10 Apex
              </div>
              <p className="mt-1 font-mono-num text-sm font-bold text-zinc-100">
                {apexCount} Boss{apexCount > 1 ? 'es' : ''}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                <Building2 className="h-3.5 w-3.5" />
                Compound Cost
              </div>
              <p className="mt-1 font-mono-num text-sm font-bold text-zinc-100">
                {compoundExtraCost === 0 ? 'Base' : `Base +${compoundExtraCost}`}
              </p>
            </div>
          </div>

          <button
            type="submit"
            id="start-mission-btn"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-zinc-950 hover:bg-amber-400 active:scale-[0.99] transition-all cursor-pointer shadow-lg"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              Start {playerCount === 1 ? 'Solo Mission' : `${playerCount}-Player Co-op Mission`}
            </span>
          </button>
        </form>
      </div>

      <OnboardingModal
        open={howToPlayOpen}
        onClose={handleCloseHowToPlay}
        defaultDontShowAgain={isOnboardingAlreadyDismissed()}
      />
    </main>
  );
}
