import { useId } from 'react';
import { Building2 } from 'lucide-react';
import { COMPOUND_BUILDINGS } from '../data/upgrades';
import { useGameStore } from '../engine/store';
import type { CompoundBuildingId } from '../engine/types';

const BUILDING_ORDER: readonly CompoundBuildingId[] = [
  'radio_dish',
  'workshop',
  'field_hospital',
  'solar_grid',
  'compound_armory',
  'flare_launcher',
];

export function CompoundVisual() {
  const uid = useId().replace(/:/g, '');
  const phase = useGameStore((s) => s.phase);
  const compound = useGameStore((s) => s.compound);

  const isNight = phase === 'NIGHT' || phase === 'DUSK';
  const built = new Set(compound.buildings);
  const builtCount = compound.buildings.length;

  const skyId = `compound-sky-${uid}`;

  return (
    <section
      aria-label="Shared Compound Skyline"
      className="relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 shadow-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left Label */}
        <div className="flex items-center gap-2 shrink-0">
          <Building2 className="h-4 w-4 text-cyan-400" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 leading-none">
              Compound Skyline
            </p>
            <p className="mt-0.5 font-mono-num text-xs font-bold text-zinc-200 leading-none">
              {builtCount}/6 Online
            </p>
          </div>
        </div>

        {/* Center Compact SVG Skyline Silhouette */}
        <div className="flex-1 min-w-[260px] max-w-3xl h-11 overflow-hidden rounded-lg border border-zinc-800/90">
          <svg
            viewBox="0 0 600 56"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full block"
            role="img"
            aria-label={`Compound skyline: ${builtCount} of 6 shared buildings online`}
          >
            <defs>
              <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                {isNight ? (
                  <>
                    <stop offset="0%" stopColor="#090a19" />
                    <stop offset="100%" stopColor="#26101c" />
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="#1e293b" />
                    <stop offset="100%" stopColor="#452711" />
                  </>
                )}
              </linearGradient>
            </defs>

            <rect width="600" height="56" fill={`url(#${skyId})`} />
            <rect x="0" y="48" width="600" height="8" fill="#09090b" />

            {/* 1. Radio Dish (x=28..92) */}
            <g
              opacity={built.has('radio_dish') ? 1 : 0.22}
              className="transition-opacity duration-500"
            >
              <title>
                {COMPOUND_BUILDINGS.radio_dish.name}:{' '}
                {COMPOUND_BUILDINGS.radio_dish.description}
              </title>
              <path
                d="M46 48 L54 24 L62 48 Z"
                fill="#334155"
                stroke={built.has('radio_dish') ? '#38bdf8' : '#52525b'}
                strokeWidth="1.2"
              />
              <path
                d="M40 16 Q54 32 70 18"
                fill="none"
                stroke={built.has('radio_dish') ? '#67e8f9' : '#71717a'}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <line
                x1="54"
                y1="24"
                x2="62"
                y2="13"
                stroke={built.has('radio_dish') ? '#a5f3fc' : '#71717a'}
                strokeWidth="1.4"
              />
              {built.has('radio_dish') && (
                <>
                  <circle
                    cx="63"
                    cy="12"
                    r="5"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="1.2"
                    className="animate-radar-ping"
                  />
                  <circle
                    cx="63"
                    cy="12"
                    r="2.2"
                    fill="#22d3ee"
                    className="animate-beacon-pulse"
                  />
                </>
              )}
            </g>

            {/* 2. Workshop (x=122..196) */}
            <g
              opacity={built.has('workshop') ? 1 : 0.22}
              className="transition-opacity duration-500"
            >
              <title>
                {COMPOUND_BUILDINGS.workshop.name}:{' '}
                {COMPOUND_BUILDINGS.workshop.description}
              </title>
              <rect x="176" y="14" width="7" height="34" fill="#3f3f46" />
              <path
                d="M126 48 L126 28 L142 20 L142 28 L158 20 L158 28 L176 28 L176 48 Z"
                fill="#27272a"
                stroke={built.has('workshop') ? '#f59e0b' : '#52525b'}
                strokeWidth="1.2"
              />
              <rect
                x="133"
                y="34"
                width="10"
                height="6"
                fill={built.has('workshop') ? '#fbbf24' : '#3f3f46'}
              />
              <rect
                x="151"
                y="34"
                width="12"
                height="6"
                fill={built.has('workshop') ? '#f59e0b' : '#3f3f46'}
              />
            </g>

            {/* 3. Field Hospital (x=222..294) */}
            <g
              opacity={built.has('field_hospital') ? 1 : 0.22}
              className="transition-opacity duration-500"
            >
              <title>
                {COMPOUND_BUILDINGS.field_hospital.name}:{' '}
                {COMPOUND_BUILDINGS.field_hospital.description}
              </title>
              <path
                d="M226 48 C226 22, 290 22, 290 48 Z"
                fill="#1e293b"
                stroke={built.has('field_hospital') ? '#34d399' : '#52525b'}
                strokeWidth="1.2"
              />
              <rect
                x="255.5"
                y="29"
                width="5"
                height="13"
                rx="0.6"
                fill={built.has('field_hospital') ? '#34d399' : '#52525b'}
              />
              <rect
                x="251.5"
                y="33"
                width="13"
                height="5"
                rx="0.6"
                fill={built.has('field_hospital') ? '#34d399' : '#52525b'}
              />
            </g>

            {/* 4. Solar Grid (x=318..392) */}
            <g
              opacity={built.has('solar_grid') ? 1 : 0.22}
              className="transition-opacity duration-500"
            >
              <title>
                {COMPOUND_BUILDINGS.solar_grid.name}:{' '}
                {COMPOUND_BUILDINGS.solar_grid.description}
              </title>
              {[324, 348, 372].map((x) => (
                <g key={x}>
                  <line x1={x + 8} y1="36" x2={x + 8} y2="48" stroke="#64748b" strokeWidth="2" />
                  <polygon
                    points={`${x},38 ${x + 6},24 ${x + 22},24 ${x + 16},38`}
                    fill={built.has('solar_grid') ? '#0e7490' : '#27272a'}
                    stroke={built.has('solar_grid') ? '#38bdf8' : '#52525b'}
                    strokeWidth="1.1"
                  />
                </g>
              ))}
            </g>

            {/* 5. Compound Armory (x=418..486) */}
            <g
              opacity={built.has('compound_armory') ? 1 : 0.22}
              className="transition-opacity duration-500"
            >
              <title>
                {COMPOUND_BUILDINGS.compound_armory.name}:{' '}
                {COMPOUND_BUILDINGS.compound_armory.description}
              </title>
              <path
                d="M422 48 L428 24 L478 24 L484 48 Z"
                fill="#27272a"
                stroke={built.has('compound_armory') ? '#fbbf24' : '#52525b'}
                strokeWidth="1.3"
              />
              <rect
                x="444"
                y="33"
                width="18"
                height="15"
                fill="#18181b"
                stroke="#71717a"
                strokeWidth="1"
              />
              <circle
                cx="453"
                cy="29"
                r="2"
                fill={built.has('compound_armory') ? '#fbbf24' : '#52525b'}
              />
            </g>

            {/* 6. Flare Launcher (x=516..576) */}
            <g
              opacity={built.has('flare_launcher') ? 1 : 0.22}
              className="transition-opacity duration-500"
            >
              <title>
                {COMPOUND_BUILDINGS.flare_launcher.name}:{' '}
                {COMPOUND_BUILDINGS.flare_launcher.description}
              </title>
              <rect
                x="526"
                y="40"
                width="34"
                height="8"
                rx="1"
                fill="#334155"
                stroke={built.has('flare_launcher') ? '#f43f5e' : '#52525b'}
                strokeWidth="1.1"
              />
              {/* Angled Multi-Tube Launcher Rack */}
              <g transform="rotate(-32 544 40)">
                <rect
                  x="536"
                  y="16"
                  width="6"
                  height="24"
                  rx="1"
                  fill="#475569"
                  stroke="#94a3b8"
                  strokeWidth="1"
                />
                <rect
                  x="544"
                  y="16"
                  width="6"
                  height="24"
                  rx="1"
                  fill="#475569"
                  stroke="#94a3b8"
                  strokeWidth="1"
                />
                {built.has('flare_launcher') &&
                  !compound.flareLauncherUsedTonight && (
                    <circle
                      cx="543"
                      cy="14"
                      r="3.2"
                      fill="#fb7185"
                      className="animate-beacon-pulse"
                    />
                  )}
              </g>
            </g>
          </svg>
        </div>

        {/* Right Built Pills */}
        <div className="hidden lg:flex items-center gap-1 shrink-0 justify-end">
          {BUILDING_ORDER.map((id) => {
            const isOnline = built.has(id);
            return (
              <span
                key={id}
                title={`${COMPOUND_BUILDINGS[id].name}: ${COMPOUND_BUILDINGS[id].description}`}
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border ${
                  isOnline
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                    : 'border-zinc-800/80 bg-zinc-950/60 text-zinc-600'
                }`}
              >
                {COMPOUND_BUILDINGS[id].name.split(' ')[0]}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
