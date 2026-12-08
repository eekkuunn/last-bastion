import { useState } from 'react';
import {
  BookOpen,
  Compass,
  Film,
  Flag,
  Play,
  Shield,
  Skull,
  User,
  Users,
} from 'lucide-react';
import { useGameStore } from '../engine/store';
import type { GameMode } from '../engine/types';
import { RulesModal } from './RulesModal';

const DEFAULT_NAMES = ['Commander', 'Vanguard', 'Warden', 'Sentinel'];

interface SetupScreenProps {
  onWatchIntro?: () => void;
}

export function SetupScreen({ onWatchIntro }: SetupScreenProps) {
  const startNewGame = useGameStore((s) => s.startNewGame);

  const [playerCount, setPlayerCount] = useState<1 | 2 | 3 | 4>(1);
  const [names, setNames] = useState<string[]>([...DEFAULT_NAMES]);
  const [manualOpen, setManualOpen] = useState<boolean>(false);

  const mode: GameMode = playerCount === 1 ? 'SOLO' : 'MULTIPLAYER';
  const scavengeCards = playerCount >= 3 ? 60 : 30;
  const apexCount = playerCount >= 3 ? 2 : 1;

  const handleNameChange = (index: number, value: string) => {
    setNames((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const activeNames = names
      .slice(0, playerCount)
      .map((name, idx) => name.trim() || DEFAULT_NAMES[idx]);
    startNewGame({ mode, playerNames: activeNames });
  };

  return (
    <main className="relative min-h-screen w-screen overflow-hidden bg-[#0b0d10] text-[#e6e2d8] flex items-center justify-center p-4 sm:p-6">
      {/* Full-Screen Atmospheric Watchtower & Tactical Radar Backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none fixed inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="setupSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090b0f" />
            <stop offset="55%" stopColor="#12151d" />
            <stop offset="85%" stopColor="#261812" />
            <stop offset="100%" stopColor="#180d0b" />
          </linearGradient>
          <radialGradient id="setupSunGlow" cx="50%" cy="76%" r="52%">
            <stop offset="0%" stopColor="#d97706" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#991b1b" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0b0d10" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1440" height="900" fill="url(#setupSky)" />
        <rect width="1440" height="900" fill="url(#setupSunGlow)" />

        {/* Subtle Tactical Radar Rings & Crosshairs */}
        <g opacity="0.24">
          <circle cx="720" cy="450" r="220" fill="none" stroke="#475569" strokeWidth="1" strokeDasharray="3 8" />
          <circle cx="720" cy="450" r="370" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="6 12" />
          <circle cx="720" cy="450" r="520" fill="none" stroke="#1e293b" strokeWidth="1" />
          <line x1="0" y1="450" x2="1440" y2="450" stroke="#1e293b" strokeWidth="1" />
          <line x1="720" y1="0" x2="720" y2="900" stroke="#1e293b" strokeWidth="1" />
        </g>

        {/* Distant Ruined Skyline & Twin Watchtower Silhouettes */}
        <path
          d="M0 900 L0 740 L75 740 L75 685 L125 685 L125 755 L205 755 L220 635 L226 520 L205 495 L325 495 L304 520 L310 635 L328 755 L520 755 L520 715 L590 715 L590 745 L895 745 L895 710 L960 710 L960 755 L1115 755 L1132 645 L1138 545 L1120 522 L1232 522 L1214 545 L1220 645 L1238 755 L1360 755 L1360 705 L1440 705 L1440 900 Z"
          fill="#07090c"
          opacity="0.92"
        />
        {/* Faint Lit Watchtower Slits */}
        <rect x="234" y="505" width="22" height="5" fill="#d97706" opacity="0.55" />
        <rect x="272" y="505" width="22" height="5" fill="#d97706" opacity="0.55" />
        <rect x="1146" y="531" width="20" height="4" fill="#d97706" opacity="0.45" />
        <rect x="1182" y="531" width="20" height="4" fill="#d97706" opacity="0.45" />
      </svg>

      {/* Main Tactical Command Frame */}
      <div className="relative z-10 w-full max-w-2xl border border-[#2a313d] bg-[#13161b]/95 p-6 sm:p-7 shadow-2xl rounded-sm tactical-corners backdrop-blur-sm">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-600/80 via-amber-500/40 to-transparent" />

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#262c36] pb-4">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-[#0b0d10] border border-amber-600/50 text-amber-500">
              <Skull className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-500">
                SECTOR 09 // PERIMETER COMMAND
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wider text-[#e6e2d8] leading-none mt-0.5">
                LAST BASTION
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Scavenge by Day. Fortify your Towers. Survive 10 Nights to extraction.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="how-to-play-btn"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-sm border border-cyan-500/45 bg-cyan-950/35 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-400 hover:bg-cyan-900/40 transition-colors cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
              <span>How to Play</span>
            </button>

            {onWatchIntro && (
              <button
                type="button"
                id="watch-intro-btn"
                onClick={onWatchIntro}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#323a47] bg-[#0b0d10] px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#e6e2d8] hover:border-amber-500/60 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <Film className="h-3.5 w-3.5 text-amber-500" />
                <span>Watch Intro</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleStart} className="mt-5 space-y-5">
          {/* Mode & Tower Count Selector */}
          <div>
            <label className="block font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-300 mb-2">
              Select Mission Mode
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {([1, 2, 3, 4] as const).map((count) => {
                const selected = playerCount === count;
                const isSolo = count === 1;
                return (
                  <button
                    key={count}
                    type="button"
                    id={`mode-select-${count}p`}
                    onClick={() => setPlayerCount(count)}
                    className={`flex flex-col items-center justify-center rounded-sm border p-3 text-center transition-all cursor-pointer ${
                      selected
                        ? isSolo
                          ? 'border-amber-500 bg-amber-600/15 text-amber-200'
                          : 'border-cyan-500 bg-cyan-600/15 text-cyan-200'
                        : 'border-[#262c36] bg-[#0b0d10]/85 text-slate-400 hover:border-[#3c4657] hover:text-[#e6e2d8]'
                    }`}
                  >
                    {isSolo ? (
                      <User className="h-4 w-4 mb-1" />
                    ) : (
                      <Users className="h-4 w-4 mb-1" />
                    )}
                    <span className="font-display text-base font-bold uppercase tracking-wider leading-tight">
                      {isSolo ? 'Solo' : `${count}P Co-op`}
                    </span>
                    <span className="font-mono-num mt-0.5 text-[10px] opacity-80">
                      {count} Tower{count > 1 ? 's' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable Defender Names with Clear TOWER 1..4 Badges */}
          <div>
            <label className="block font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-300 mb-2">
              {playerCount === 1
                ? 'Tower Defender'
                : 'Tower Defenders (Adjacent Seat Order)'}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Array.from({ length: playerCount }, (_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-sm border border-[#262c36] bg-[#0b0d10] px-2.5 py-2 focus-within:border-amber-500/60"
                >
                  <span className="font-mono-num shrink-0 rounded-sm border border-amber-600/35 bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    TOWER {idx + 1}
                  </span>
                  <input
                    type="text"
                    id={`player-name-input-${idx + 1}`}
                    value={names[idx] ?? ''}
                    maxLength={20}
                    placeholder={DEFAULT_NAMES[idx]}
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-[#e6e2d8] placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>
              ))}
            </div>
            {playerCount > 1 && (
              <p className="mt-1.5 text-[11px] text-slate-400">
                Adjacent towers (TOWER 1 &harr; TOWER 2
                {playerCount >= 3 ? ' ↔ TOWER 3' : ''}
                {playerCount === 4 ? ' ↔ TOWER 4' : ''}) can support each other with cross-lane weapons and medics.
              </p>
            )}
          </div>

          {/* Plain-English Mission Info Cards */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-sm border border-[#262c36] bg-[#0b0d10]/90 p-2.5">
              <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                <Flag className="h-3 w-3" />
                OBJECTIVE
              </div>
              <p className="mt-1 font-display text-sm font-bold uppercase tracking-wide text-[#e6e2d8]">
                Survive 10 Nights
              </p>
            </div>

            <div className="rounded-sm border border-[#262c36] bg-[#0b0d10]/90 p-2.5">
              <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                <Shield className="h-3 w-3" />
                DEFENSE
              </div>
              <p className="mt-1 font-mono-num text-xs font-semibold text-[#e6e2d8]">
                {playerCount} Tower{playerCount > 1 ? 's' : ''} (15 HP)
              </p>
            </div>

            <div className="rounded-sm border border-[#262c36] bg-[#0b0d10]/90 p-2.5">
              <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                <Compass className="h-3 w-3" />
                SCAVENGE DECK
              </div>
              <p className="mt-1 font-mono-num text-xs font-semibold text-[#e6e2d8]">
                {scavengeCards} Cards
              </p>
            </div>

            <div className="rounded-sm border border-[#262c36] bg-[#0b0d10]/90 p-2.5">
              <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-red-400">
                <Skull className="h-3 w-3" />
                FINAL THREAT
              </div>
              <p className="mt-1 font-mono-num text-xs font-semibold text-[#e6e2d8]">
                {apexCount} Apex Boss{apexCount > 1 ? 'es' : ''}
              </p>
            </div>
          </div>

          <button
            type="submit"
            id="start-mission-btn"
            className="w-full inline-flex items-center justify-center gap-2 rounded-sm bg-amber-600 px-6 py-3 font-display text-lg font-extrabold uppercase tracking-[0.12em] text-zinc-950 hover:bg-amber-500 active:scale-[0.99] transition-all cursor-pointer shadow-lg"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              Start{' '}
              {playerCount === 1
                ? 'Solo Mission'
                : `${playerCount}-Player Co-op Mission`}
            </span>
          </button>
        </form>
      </div>

      {/* Quick-Reference Field Manual Modal opened via HOW TO PLAY */}
      <RulesModal open={manualOpen} onClose={() => setManualOpen(false)} />
    </main>
  );
}
