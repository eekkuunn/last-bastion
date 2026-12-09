import { useState } from 'react';
import {
  GUIDED_TUTORIAL_STORAGE_KEY,
  useGameStore,
} from '../engine/store';
import type { GameMode } from '../engine/types';
import { RulesModal } from './RulesModal';

const DEFAULT_NAMES = ['Commander', 'Vanguard', 'Warden', 'Sentinel'];

function getDefaultGuidedTutorialOn(): boolean {
  try {
    return window.localStorage.getItem(GUIDED_TUTORIAL_STORAGE_KEY) !== 'true';
  } catch {
    return true;
  }
}

const ASH_PARTICLES = [
  { cx: 140, cy: 260, r: 2.0, delay: '0s', dur: '7.5s' },
  { cx: 310, cy: 220, r: 1.5, delay: '1.2s', dur: '6.4s' },
  { cx: 495, cy: 290, r: 2.2, delay: '2.5s', dur: '8.2s' },
  { cx: 680, cy: 240, r: 1.6, delay: '0.6s', dur: '7.0s' },
  { cx: 880, cy: 270, r: 1.9, delay: '3.1s', dur: '6.8s' },
  { cx: 1060, cy: 210, r: 1.5, delay: '1.7s', dur: '7.9s' },
  { cx: 1260, cy: 255, r: 2.1, delay: '0.9s', dur: '6.6s' },
];

interface SetupScreenProps {
  onWatchIntro?: () => void;
}

export function SetupScreen({ onWatchIntro }: SetupScreenProps) {
  const startNewGame = useGameStore((s) => s.startNewGame);

  const [playerCount, setPlayerCount] = useState<1 | 2 | 3 | 4>(1);
  const [names, setNames] = useState<string[]>([...DEFAULT_NAMES]);
  const [tutorialOn, setTutorialOn] = useState<boolean>(() =>
    getDefaultGuidedTutorialOn(),
  );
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
    startNewGame({
      mode,
      playerNames: activeNames,
      guidedTutorial: tutorialOn,
    });
  };

  return (
    <main className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#12110f] text-[#e5dcc8] flex flex-col">
      {/* Top Utility Bar — Cleanly Separated from Hero Title */}
      <nav
        aria-label="Title Screen Utilities"
        className="relative z-20 flex items-center justify-between gap-3 border-b-2 border-[#35312b] bg-[#12110f]/95 px-4 py-2.5 sm:px-6"
      >
        <span className="font-mono-num text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#9c9484]">
          SECTOR 09 // FIELD COMMAND
        </span>

        <div className="flex items-center gap-4">
          <button
            type="button"
            id="how-to-play-btn"
            onClick={() => setManualOpen(true)}
            className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#e5dcc8] underline decoration-[#c86d1f] decoration-2 underline-offset-4 hover:text-[#c86d1f] transition-colors cursor-pointer"
          >
            HOW TO PLAY
          </button>

          {onWatchIntro && (
            <button
              type="button"
              id="watch-intro-btn"
              onClick={onWatchIntro}
              className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#9c9484] hover:text-[#e5dcc8] transition-colors cursor-pointer"
            >
              WATCH INTRO
            </button>
          )}
        </div>
      </nav>

      {/* Atmospheric Watchtower & Barbed-Wire Skyline Hero Banner */}
      <div className="relative w-full overflow-hidden border-b-2 border-[#35312b] bg-[#161411]">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 310"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="zineSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12110f" />
              <stop offset="58%" stopColor="#1e1a15" />
              <stop offset="88%" stopColor="#3b2114" />
              <stop offset="100%" stopColor="#1c1a17" />
            </linearGradient>
            <radialGradient id="ochreHorizon" cx="50%" cy="92%" r="58%">
              <stop offset="0%" stopColor="#c86d1f" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#9b1c1c" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#12110f" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1440" height="310" fill="url(#zineSky)" />
          <rect width="1440" height="310" fill="url(#ochreHorizon)" />

          {/* Drifting Ash Particles */}
          {ASH_PARTICLES.map((p, i) => (
            <circle
              key={i}
              cx={p.cx}
              cy={p.cy}
              r={p.r}
              fill={i % 3 === 0 ? '#c86d1f' : '#9c9484'}
              className="animate-ember-drift"
              style={{ animationDelay: p.delay, animationDuration: p.dur }}
            />
          ))}

          {/* Distant Ruined Skyline & Weathered Watchtower Silhouette */}
          <path
            d="M0 310 L0 230 L68 230 L68 205 L118 205 L118 242 L205 242 L222 152 L228 74 L208 54 L318 54 L298 74 L304 152 L322 242 L465 242 L465 215 L535 215 L535 248 L910 248 L910 218 L975 218 L975 245 L1120 245 L1136 164 L1142 96 L1124 78 L1224 78 L1206 96 L1212 164 L1228 245 L1345 245 L1345 212 L1440 212 L1440 310 Z"
            fill="#0d0c0a"
          />
          {/* Watchtower Interior Slits */}
          <rect x="234" y="63" width="22" height="5" fill="#c86d1f" opacity="0.8" />
          <rect x="270" y="63" width="22" height="5" fill="#c86d1f" opacity="0.8" />
          <rect x="1150" y="86" width="18" height="4" fill="#c86d1f" opacity="0.55" />
          <rect x="1182" y="86" width="18" height="4" fill="#c86d1f" opacity="0.55" />

          {/* Perimeter Barbed-Wire Strands Along Lower Skyline */}
          <g stroke="#35312b" strokeWidth="1.6" fill="none" opacity="0.9">
            <path d="M0 282 Q120 272 240 284 T480 282 T720 285 T960 280 T1200 284 T1440 281" />
            <path d="M0 294 Q140 286 280 295 T560 292 T840 296 T1120 291 T1440 294" />
            {[95, 225, 365, 515, 675, 835, 995, 1145, 1305].map((x) => (
              <path
                key={x}
                d={`M${x - 4} 278 L${x + 4} 288 M${x + 4} 278 L${x - 4} 288`}
                stroke="#575046"
                strokeWidth="1.4"
              />
            ))}
          </g>
        </svg>

        {/* Stacked Mobile-First Hero Title Block */}
        <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-start px-4 py-8 sm:px-6 sm:py-11">
          <span className="font-mono-num text-[11px] font-bold uppercase tracking-[0.25em] text-[#c86d1f]">
            SURVIVAL DECKBUILDER // 10 NIGHTS TO EXTRACTION
          </span>

          <h1 className="mt-1.5 font-display text-5xl sm:text-6xl font-bold uppercase tracking-[-0.02em] text-[#e5dcc8] leading-[0.95] drop-shadow-[3px_3px_0px_#000]">
            LAST BASTION
          </h1>

          {/* Distressed Crimson / Ochre Underline Slash */}
          <div className="mt-2.5 flex items-center gap-1.5 w-full max-w-[260px]">
            <div className="h-1.5 flex-1 bg-[#9b1c1c]" />
            <div className="h-1.5 w-14 bg-[#c86d1f]" />
            <div className="h-1.5 w-4 bg-[#e5dcc8]/70" />
          </div>

          <p className="mt-3 font-typewriter text-xs sm:text-sm leading-relaxed text-[#e5dcc8]/90 max-w-lg">
            Scavenge the ruins by day. Hold the concrete wall by night. Survive ten nights until the extraction chopper clears the ridge.
          </p>
        </div>
      </div>

      {/* Tactile Dossier Deployment Panel */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-8">
        <form
          onSubmit={handleStart}
          className="w-full rounded-none border-2 border-[#35312b] bg-[#1c1a17] p-4 sm:p-6 shadow-[4px_4px_0px_#000] space-y-5"
        >
          {/* Stamped Military Metal Mode Tabs (SOLO | 2P | 3P | 4P) */}
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#9c9484] mb-2">
              01 // GARRISON ROSTER
            </p>
            <div
              role="radiogroup"
              aria-label="Select Mission Mode"
              className="grid grid-cols-4 border-2 border-[#35312b] bg-[#12110f]"
            >
              {([1, 2, 3, 4] as const).map((count, idx) => {
                const selected = playerCount === count;
                const label = count === 1 ? 'SOLO' : `${count}P`;
                return (
                  <button
                    key={count}
                    type="button"
                    id={`mode-select-${count}p`}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPlayerCount(count)}
                    className={`py-2.5 text-center font-display text-sm sm:text-base font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                      idx > 0 ? 'border-l-2 border-[#35312b]' : ''
                    } ${
                      selected
                        ? 'bg-[#c86d1f] text-[#12110f]'
                        : 'bg-[#12110f] text-[#9c9484] hover:bg-[#24211d] hover:text-[#e5dcc8]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Single Compact Stamped Briefing Strip (Replaces 4 SaaS KPI Boxes) */}
          <div
            id="mission-briefing-strip"
            className="border-y-2 border-[#35312b] bg-[#12110f] px-3 py-2.5 text-center font-mono-num text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#e5dcc8]"
          >
            <span>
              {playerCount} TOWER{playerCount > 1 ? 'S' : ''} (15 HP)
            </span>
            <span className="mx-2 text-[#c86d1f]">//</span>
            <span>{scavengeCards} SCAVENGE CARDS</span>
            <span className="mx-2 text-[#c86d1f]">//</span>
            <span className="text-[#d9534f]">
              {apexCount} APEX BOSS{apexCount > 1 ? 'ES' : ''}
            </span>
          </div>

          {/* Stamped Dog-Tag / Dossier Callsign Lines */}
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#9c9484] mb-2">
              02 // DEFENDER CALLSIGN{playerCount > 1 ? 'S' : ''}
            </p>
            <div className="space-y-2">
              {Array.from({ length: playerCount }, (_, idx) => (
                <label
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 border-2 border-[#35312b] bg-[#12110f] px-3 py-2 focus-within:border-[#c86d1f]"
                >
                  <span className="font-mono-num shrink-0 text-[11px] font-bold uppercase tracking-widest text-[#c86d1f]">
                    TOWER {idx + 1} CALLSIGN:
                  </span>
                  <input
                    type="text"
                    id={`player-name-input-${idx + 1}`}
                    value={names[idx] ?? ''}
                    maxLength={20}
                    placeholder={DEFAULT_NAMES[idx]}
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    className="w-full bg-transparent font-typewriter text-sm text-[#e5dcc8] placeholder:text-[#5c564c] focus:outline-none"
                  />
                </label>
              ))}
            </div>
            {playerCount > 1 && (
              <p className="mt-2 font-typewriter text-[11px] text-[#9c9484]">
                Adjacent order: TOWER 1 &harr; TOWER 2
                {playerCount >= 3 ? ' ↔ TOWER 3' : ''}
                {playerCount === 4 ? ' ↔ TOWER 4' : ''} for cross-lane fire &amp; medics.
              </p>
            )}
          </div>

          {/* Stamped Guided Tutorial Toggle */}
          <div className="flex items-center justify-between gap-3 border-2 border-[#35312b] bg-[#12110f] px-3 py-2">
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#e5dcc8]">
                GUIDED TUTORIAL
              </p>
              <p className="font-typewriter text-[11px] text-[#9c9484]">
                Play-along radio dispatch for Day 1 &amp; Night 1.
              </p>
            </div>

            <button
              type="button"
              id="guided-tutorial-toggle"
              role="switch"
              aria-checked={tutorialOn}
              onClick={() => setTutorialOn((prev) => !prev)}
              className={`shrink-0 rounded-none border-2 px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                tutorialOn
                  ? 'border-[#000] bg-[#4d5d42] text-[#e5dcc8] shadow-[2px_2px_0px_#000]'
                  : 'border-[#35312b] bg-[#1c1a17] text-[#9c9484] hover:text-[#e5dcc8]'
              }`}
            >
              {tutorialOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Heavy Stamped Deploy CTA with Hazard-Stripe Left Edge */}
          <button
            type="submit"
            id="start-mission-btn"
            className="group relative flex w-full items-center justify-center overflow-hidden rounded-none border-2 border-[#000] bg-[#c86d1f] pl-5 pr-4 py-3.5 font-display text-lg sm:text-xl font-bold uppercase tracking-[0.14em] text-[#12110f] shadow-[4px_4px_0px_#000] hover:bg-[#d97b29] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#000] transition-all cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-3.5 hazard-stripes border-r-2 border-[#12110f]"
            />
            <span>
              DEPLOY TO SECTOR 09
              {playerCount > 1 ? ` (${playerCount}P CO-OP)` : ''}
            </span>
          </button>
        </form>
      </div>

      {/* Weathered Survival Field Manual Modal */}
      <RulesModal open={manualOpen} onClose={() => setManualOpen(false)} />
    </main>
  );
}
