import { useEffect, useId, useRef, useState } from 'react';
import { Shield } from 'lucide-react';
import type { GamePhase, TowerState } from '../engine/types';

interface TowerVisualProps {
  tower: TowerState;
  phase: GamePhase;
  round: number;
  compact?: boolean;
  hostName?: string | null;
}

const EMBER_PARTICLES = [
  { cx: 52, cy: 122, r: 1.4, delay: '0s', dur: '5.1s' },
  { cx: 96, cy: 138, r: 1.8, delay: '1.1s', dur: '6.0s' },
  { cx: 145, cy: 118, r: 1.2, delay: '2.3s', dur: '4.8s' },
  { cx: 204, cy: 130, r: 1.6, delay: '0.6s', dur: '5.7s' },
  { cx: 256, cy: 124, r: 1.3, delay: '1.8s', dur: '6.3s' },
  { cx: 312, cy: 136, r: 1.7, delay: '2.9s', dur: '5.2s' },
  { cx: 365, cy: 120, r: 1.4, delay: '0.3s', dur: '5.9s' },
  { cx: 398, cy: 134, r: 1.2, delay: '2.1s', dur: '4.9s' },
];

const STARS = [
  { cx: 34, cy: 22, r: 0.9 },
  { cx: 78, cy: 14, r: 1.1 },
  { cx: 124, cy: 28, r: 0.8 },
  { cx: 188, cy: 18, r: 1.0 },
  { cx: 232, cy: 30, r: 0.8 },
  { cx: 274, cy: 16, r: 1.2 },
  { cx: 324, cy: 26, r: 0.9 },
  { cx: 388, cy: 19, r: 1.0 },
];

export function TowerVisual({
  tower,
  phase,
  round,
  compact = false,
  hostName = null,
}: TowerVisualProps) {
  const uid = useId().replace(/:/g, '');
  const prevHpRef = useRef(tower.hp);
  const [damageFlash, setDamageFlash] = useState(false);

  // Brief red shake/flash whenever Tower HP drops
  useEffect(() => {
    if (tower.hp < prevHpRef.current) {
      setDamageFlash(true);
      const timer = window.setTimeout(() => setDamageFlash(false), 520);
      prevHpRef.current = tower.hp;
      return () => window.clearTimeout(timer);
    }
    prevHpRef.current = tower.hp;
    return undefined;
  }, [tower.hp]);

  const isNight = phase === 'NIGHT' || phase === 'DUSK';
  const showLateNightEmbers = isNight && round >= 7;

  const hpPct =
    tower.fallen || tower.hp <= 0
      ? 0
      : Math.round((tower.hp / Math.max(1, tower.maxHp)) * 100);

  const damageTier: 'FALLEN' | 'CRITICAL' | 'DAMAGED' | 'INTACT' =
    hpPct <= 0
      ? 'FALLEN'
      : hpPct <= 34
        ? 'CRITICAL'
        : hpPct <= 69
          ? 'DAMAGED'
          : 'INTACT';

  const hasConcrete = tower.upgrades.includes('reinforced_concrete');
  const hasBarbedWire = tower.upgrades.includes('barbed_wire_perimeter');
  const hasSearchlights = tower.upgrades.includes('searchlights');
  const hasTriageBay = tower.upgrades.includes('triage_bay');
  const hasSniperNest = tower.upgrades.includes('sniper_nest');
  const hasSupplyLocker = tower.upgrades.includes('supply_locker');
  const turretCount = tower.permanentDefenses.length;

  const skyGradId = `sky-${uid}`;
  const horizonGlowId = `horizon-${uid}`;
  const coneGradId = `cone-${uid}`;
  const fireGlowId = `fire-${uid}`;
  const triageGlowId = `triage-${uid}`;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border transition-colors duration-700 ${
        damageFlash
          ? 'animate-tower-shake border-rose-500'
          : isNight
            ? 'border-rose-950/70'
            : 'border-amber-900/40'
      } ${compact ? 'h-28 sm:h-32' : 'h-40 sm:h-44'}`}
      style={{
        background: isNight
          ? 'linear-gradient(180deg, #090a1a 0%, #171126 48%, #3b1220 76%, #09090b 82%, #09090b 100%)'
          : 'linear-gradient(180deg, #1e293b 0%, #334155 42%, #78350f 72%, #92400e 80%, #09090b 82%, #09090b 100%)',
      }}
    >
      <svg
        viewBox="0 0 420 170"
        preserveAspectRatio="xMidYMax meet"
        className="h-full w-full block"
        role="img"
        aria-label={`Tower fortification (${damageTier.toLowerCase()}, ${tower.hp}/${tower.maxHp} HP)`}
      >
        <defs>
          {/* Dynamic Day / Night Sky Gradient */}
          <linearGradient id={skyGradId} x1="0" y1="0" x2="0" y2="1">
            {isNight ? (
              <>
                <stop offset="0%" stopColor="#090a1a" />
                <stop offset="52%" stopColor="#171126" />
                <stop offset="86%" stopColor="#3b1220" />
                <stop offset="100%" stopColor="#260c14" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="45%" stopColor="#334155" />
                <stop offset="78%" stopColor="#78350f" />
                <stop offset="100%" stopColor="#92400e" />
              </>
            )}
          </linearGradient>

          {/* Horizon Glow */}
          <radialGradient id={horizonGlowId} cx="75%" cy="80%" r="55%">
            {isNight ? (
              <>
                <stop offset="0%" stopColor="#e11d48" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#e11d48" stopOpacity="0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </>
            )}
          </radialGradient>

          {/* Searchlight Sweeping Cone */}
          <linearGradient id={coneGradId} x1="0" y1="0" x2="1" y2="0.45">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#a5f3fc" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#cffafe" stopOpacity="0" />
          </linearGradient>

          {/* Critical Fire Glow */}
          <radialGradient id={fireGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#ea580c" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
          </radialGradient>

          {/* Triage Bay Emerald Glow */}
          <radialGradient id={triageGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ================================================================
            1. Dynamic Sky Backdrop, Moon/Sun, Ruined Horizon, & Embers
            ================================================================ */}
        <rect width="420" height="170" fill={`url(#${skyGradId})`} />
        <rect width="420" height="170" fill={`url(#${horizonGlowId})`} />

        {isNight ? (
          <g>
            {/* Stars */}
            {STARS.map((star, idx) => (
              <circle
                key={idx}
                cx={star.cx}
                cy={star.cy}
                r={star.r}
                fill="#e2e8f0"
                opacity="0.55"
              />
            ))}
            {/* Crescent Moonlight */}
            <circle cx="356" cy="34" r="13" fill="#fecdd3" opacity="0.16" />
            <path
              d="M358 24 A10 10 0 1 0 364 41 A8 8 0 1 1 358 24 Z"
              fill="#f1f5f9"
              opacity="0.85"
            />
          </g>
        ) : (
          <g>
            {/* Low Warm Dusk-Amber Sun */}
            <circle cx="348" cy="112" r="34" fill="#fbbf24" opacity="0.15" />
            <circle cx="348" cy="112" r="18" fill="#fcd34d" opacity="0.32" />
          </g>
        )}

        {/* Distant Ruined Skyline Silhouette */}
        <path
          d="M0 142 L0 124 L18 124 L18 112 L34 112 L34 128 L54 128 L54 118 L76 118 L76 132 L166 132 L166 115 L184 115 L184 106 L196 106 L196 122 L218 122 L218 114 L236 114 L236 126 L264 126 L264 108 L280 108 L280 120 L304 120 L304 112 L322 112 L322 128 L354 128 L354 116 L378 116 L378 126 L402 126 L402 119 L420 119 L420 142 Z"
          fill={isNight ? '#110d1a' : '#1f2430'}
          opacity="0.85"
        />

        {/* Drifting Ash / Embers during Night 7-10 */}
        {showLateNightEmbers && (
          <g>
            {EMBER_PARTICLES.map((p, idx) => (
              <circle
                key={idx}
                cx={p.cx}
                cy={p.cy}
                r={p.r}
                fill={idx % 2 === 0 ? '#fb923c' : '#f43f5e'}
                className="animate-ember-drift"
                style={{
                  animationDelay: p.delay,
                  animationDuration: p.dur,
                }}
              />
            ))}
          </g>
        )}

        {/* ================================================================
            2. Ground Apron & Zombie Approach Lane
            ================================================================ */}
        <rect x="0" y="140" width="420" height="30" fill="#09090b" />
        <rect x="0" y="140" width="185" height="6" fill="#27272a" />
        <line
          x1="185"
          y1="143"
          x2="420"
          y2="143"
          stroke={isNight ? '#3f1d28' : '#3f3f46'}
          strokeWidth="2"
          strokeDasharray="10 8"
        />

        {/* ================================================================
            3. Supply Locker (Reinforced steel cargo crates beside Tower)
            ================================================================ */}
        {hasSupplyLocker && !tower.fallen && (
          <g>
            {/* Bottom Crate */}
            <rect
              x="20"
              y="122"
              width="34"
              height="20"
              rx="2"
              fill="#334155"
              stroke="#64748b"
              strokeWidth="1.2"
            />
            <line x1="20" y1="132" x2="54" y2="132" stroke="#1e293b" strokeWidth="1.5" />
            <rect x="24" y="125" width="7" height="3" fill="#06b6d4" opacity="0.85" />
            <line x1="42" y1="122" x2="42" y2="142" stroke="#1e293b" strokeWidth="1.2" />
            {/* Stacked Upper Crate */}
            <rect
              x="25"
              y="107"
              width="25"
              height="15"
              rx="2"
              fill="#475569"
              stroke="#94a3b8"
              strokeWidth="1.1"
            />
            <rect x="28" y="110" width="5" height="2.5" fill="#f59e0b" />
            <line x1="37" y1="107" x2="37" y2="122" stroke="#1e293b" strokeWidth="1.1" />
          </g>
        )}

        {/* ================================================================
            4. Tower Structure — Fallen vs Standing (Intact / Damaged / Critical)
            ================================================================ */}
        {damageTier === 'FALLEN' ? (
          <g>
            {/* Rising Dark Smoke Plumes from Rubble */}
            <circle
              cx="88"
              cy="108"
              r="14"
              fill="#27272a"
              className="animate-smoke-rise"
              style={{ animationDelay: '0s' }}
            />
            <circle
              cx="116"
              cy="112"
              r="12"
              fill="#18181b"
              className="animate-smoke-rise"
              style={{ animationDelay: '1.4s' }}
            />
            <circle
              cx="102"
              cy="104"
              r="11"
              fill="#3f3f46"
              className="animate-smoke-rise"
              style={{ animationDelay: '2.6s' }}
            />

            {/* Snapped Rebar Rods */}
            <path
              d="M72 122 L64 98 M92 114 L96 89 M124 118 L136 96 M108 112 L102 92"
              stroke="#52525b"
              strokeWidth="1.8"
              strokeLinecap="round"
            />

            {/* Collapsed Concrete Rubble Silhouette */}
            <path
              d="M44 142 L58 116 L76 122 L92 104 L112 114 L128 106 L146 124 L166 134 L172 142 Z"
              fill="#27272a"
              stroke="#52525b"
              strokeWidth="1.4"
            />
            <path
              d="M62 142 L74 126 L98 119 L118 128 L138 124 L152 142 Z"
              fill="#18181b"
            />
            {/* Darkened Shattered Window Frame in Debris */}
            <rect
              x="92"
              y="124"
              width="14"
              height="8"
              transform="rotate(-14 92 124)"
              fill="#09090b"
              stroke="#3f3f46"
              strokeWidth="1"
            />

            {/* Distressed Red EVACUATED Stencil Overlay */}
            <g transform="rotate(-8 210 86)">
              <rect
                x="118"
                y="62"
                width="184"
                height="36"
                rx="4"
                fill="#450a0a"
                fillOpacity="0.78"
                stroke="#f43f5e"
                strokeWidth="2"
                strokeDasharray="6 3"
              />
              <text
                x="210"
                y="86"
                textAnchor="middle"
                fill="#fda4af"
                fontSize="18"
                fontWeight="900"
                letterSpacing="4"
              >
                EVACUATED
              </text>
            </g>
            {hostName && (
              <text
                x="210"
                y="122"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
                fontWeight="600"
              >
                Relocated to {hostName}&apos;s Tower
              </text>
            )}
          </g>
        ) : (
          <g>
            {/* Searchlight Sweeping Cone (behind tower front edge, Night/Dusk only) */}
            {hasSearchlights && isNight && (
              <g className="animate-searchlight">
                <polygon
                  points="152,58 420,98 420,162 152,65"
                  fill={`url(#${coneGradId})`}
                />
              </g>
            )}

            {/* Critical State: Smoke Wisps Rising from Roof/Shaft */}
            {damageTier === 'CRITICAL' && (
              <g>
                <circle
                  cx="84"
                  cy="74"
                  r="11"
                  fill="#18181b"
                  className="animate-smoke-rise"
                  style={{ animationDelay: '0s' }}
                />
                <circle
                  cx="118"
                  cy="62"
                  r="13"
                  fill="#27272a"
                  className="animate-smoke-rise"
                  style={{ animationDelay: '1.3s' }}
                />
                <circle
                  cx="102"
                  cy="88"
                  r="10"
                  fill="#09090b"
                  className="animate-smoke-rise"
                  style={{ animationDelay: '2.5s' }}
                />
              </g>
            )}

            {/* Main Concrete Watchtower Base Bunker & Shaft */}
            <path
              d="M58 142 L64 114 L68 62 L136 62 L140 114 L148 142 Z"
              fill="#27272a"
              stroke="#52525b"
              strokeWidth="1.5"
            />
            {/* Concrete Panel Seam Lines */}
            <line x1="66" y1="88" x2="138" y2="88" stroke="#3f3f46" strokeWidth="1" />
            <line x1="64" y1="114" x2="140" y2="114" stroke="#3f3f46" strokeWidth="1" />

            {/* Reinforced Concrete: Thickened Armored Outer Plating */}
            {hasConcrete && (
              <g>
                <path
                  d="M52 142 L59 112 L63 66 L72 66 L69 114 L64 142 Z"
                  fill="#475569"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                />
                <path
                  d="M154 142 L147 112 L141 66 L132 66 L135 114 L140 142 Z"
                  fill="#475569"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                />
                {/* Armored Base Skirt + Rivets */}
                <rect
                  x="60"
                  y="124"
                  width="86"
                  height="18"
                  fill="#334155"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                />
                <circle cx="67" cy="133" r="1.4" fill="#cbd5e1" />
                <circle cx="139" cy="133" r="1.4" fill="#cbd5e1" />
                <circle cx="67" cy="80" r="1.3" fill="#cbd5e1" />
                <circle cx="137" cy="80" r="1.3" fill="#cbd5e1" />
              </g>
            )}

            {/* Cantilevered Observation Deck & Parapet */}
            <path
              d="M56 62 L62 46 L144 46 L150 62 Z"
              fill="#3f3f46"
              stroke="#71717a"
              strokeWidth="1.5"
            />
            {/* Parapet Crenellations / Guard Rail */}
            <rect
              x="54"
              y="41"
              width="98"
              height="6"
              rx="1"
              fill="#52525b"
              stroke="#71717a"
              strokeWidth="1"
            />

            {/* Interior Windows (Intact Steady vs Damaged Flicker vs Critical Fire/Dark) */}
            <g
              className={
                damageTier === 'DAMAGED' ? 'animate-window-flicker' : undefined
              }
            >
              {/* Observation Deck Slit Windows */}
              <rect
                x="69"
                y="51"
                width="18"
                height="6"
                rx="1"
                fill={
                  damageTier === 'CRITICAL'
                    ? '#ea580c'
                    : isNight
                      ? '#fbbf24'
                      : '#fde68a'
                }
                opacity={damageTier === 'CRITICAL' ? 0.5 : 0.9}
              />
              <rect
                x="94"
                y="51"
                width="18"
                height="6"
                rx="1"
                fill={
                  damageTier === 'CRITICAL'
                    ? '#18181b'
                    : isNight
                      ? '#fbbf24'
                      : '#fde68a'
                }
                opacity={damageTier === 'CRITICAL' ? 0.85 : 0.9}
              />
              <rect
                x="119"
                y="51"
                width="18"
                height="6"
                rx="1"
                fill={
                  damageTier === 'CRITICAL'
                    ? '#fb923c'
                    : isNight
                      ? '#fbbf24'
                      : '#fde68a'
                }
                opacity={damageTier === 'CRITICAL' ? 0.65 : 0.9}
              />

              {/* Mid-Shaft Bunker Slits */}
              <rect
                x="82"
                y="74"
                width="12"
                height="7"
                rx="1"
                fill={
                  damageTier === 'CRITICAL'
                    ? '#09090b'
                    : isNight
                      ? '#f59e0b'
                      : '#fcd34d'
                }
                opacity={damageTier === 'CRITICAL' ? 0.9 : 0.8}
              />
              <rect
                x="112"
                y="74"
                width="12"
                height="7"
                rx="1"
                fill={
                  damageTier === 'CRITICAL'
                    ? '#ea580c'
                    : isNight
                      ? '#f59e0b'
                      : '#fcd34d'
                }
                opacity={damageTier === 'CRITICAL' ? 0.6 : 0.8}
              />
            </g>

            {/* Damaged (35-69%) & Critical (1-34%) Cracks + Scorch Marks */}
            {(damageTier === 'DAMAGED' || damageTier === 'CRITICAL') && (
              <g>
                {/* Scorch Marks */}
                <ellipse
                  cx="84"
                  cy="102"
                  rx="13"
                  ry="8"
                  fill="#09090b"
                  opacity="0.55"
                />
                <ellipse
                  cx="126"
                  cy="86"
                  rx="10"
                  ry="7"
                  fill="#09090b"
                  opacity="0.5"
                />
                {/* Structural Wall Cracks */}
                <path
                  d="M78 64 L85 78 L79 90 L88 104"
                  fill="none"
                  stroke="#09090b"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M128 72 L120 84 L126 96 L118 108"
                  fill="none"
                  stroke="#09090b"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Critical (1-34% HP): Heavy Breach, Fire/Spark Glow, & Emergency Roof Beacon */}
            {damageTier === 'CRITICAL' && (
              <g>
                <path
                  d="M96 90 L106 105 L99 120 L110 136"
                  fill="none"
                  stroke="#09090b"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                {/* Orange Fire / Spark Glow inside Breach */}
                <circle
                  cx="104"
                  cy="106"
                  r="14"
                  fill={`url(#${fireGlowId})`}
                  className="animate-fire-glow"
                />
                <path
                  d="M99 112 Q104 96 108 112 Q104 106 99 112 Z"
                  fill="#fb923c"
                  className="animate-fire-glow"
                />

                {/* Pulsing Red Emergency Beacon on Roof */}
                <line
                  x1="64"
                  y1="41"
                  x2="64"
                  y2="29"
                  stroke="#71717a"
                  strokeWidth="2"
                />
                <circle
                  cx="64"
                  cy="27"
                  r="9"
                  fill="#f43f5e"
                  opacity="0.35"
                  className="animate-beacon-pulse"
                />
                <circle
                  cx="64"
                  cy="27"
                  r="3.5"
                  fill="#fb7185"
                  className="animate-beacon-pulse"
                />
              </g>
            )}

            {/* 5. Sniper Nest: Elevated Fortified Crow's-Nest Platform on Roof */}
            {hasSniperNest && (
              <g>
                {/* Steel Support Struts */}
                <line x1="84" y1="41" x2="88" y2="26" stroke="#94a3b8" strokeWidth="2" />
                <line x1="122" y1="41" x2="118" y2="26" stroke="#94a3b8" strokeWidth="2" />
                {/* Crow's Nest Armored Enclosure */}
                <rect
                  x="81"
                  y="16"
                  width="44"
                  height="11"
                  rx="1.5"
                  fill="#334155"
                  stroke="#38bdf8"
                  strokeWidth="1.2"
                />
                {/* Sniper Roof Canopy */}
                <path
                  d="M78 16 L103 9 L128 16 Z"
                  fill="#1e293b"
                  stroke="#64748b"
                  strokeWidth="1.1"
                />
                {/* Long-Barrel Rifle & Cyan Optic */}
                <line
                  x1="118"
                  y1="21"
                  x2="146"
                  y2="19"
                  stroke="#e2e8f0"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="122" cy="20" r="1.8" fill="#22d3ee" />
              </g>
            )}

            {/* 6. Auto-Turret(s): Mounted Sentry Gun on Parapet */}
            {turretCount > 0 && (
              <g>
                {Array.from({ length: Math.min(2, turretCount) }, (_, idx) => {
                  const yOffset = idx === 0 ? 0 : 28;
                  const xBase = idx === 0 ? 142 : 138;
                  return (
                    <g key={idx} transform={`translate(0, ${yOffset})`}>
                      {/* Pedestal & Turret Head */}
                      <rect
                        x={xBase}
                        y="35"
                        width="11"
                        height="7"
                        rx="1"
                        fill="#475569"
                        stroke="#94a3b8"
                        strokeWidth="1"
                      />
                      {/* Twin Barrels */}
                      <line
                        x1={xBase + 11}
                        y1="37"
                        x2={xBase + 24}
                        y2="37"
                        stroke="#cbd5e1"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <line
                        x1={xBase + 11}
                        y1="40"
                        x2={xBase + 22}
                        y2="40"
                        stroke="#94a3b8"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                      {/* Targeting Sensor Dot */}
                      <circle cx={xBase + 8} cy="37" r="1.5" fill="#22d3ee" />
                    </g>
                  );
                })}
              </g>
            )}

            {/* 7. Triage Bay: Illuminated Emerald Medical Cross Awning on Lower Bunker */}
            {hasTriageBay && (
              <g>
                <circle
                  cx="103"
                  cy="126"
                  r="24"
                  fill={`url(#${triageGlowId})`}
                />
                {/* Bunker Awning */}
                <path
                  d="M78 117 L128 117 L132 123 L74 123 Z"
                  fill="#065f46"
                  stroke="#34d399"
                  strokeWidth="1"
                />
                {/* Illuminated Medical Bay Door/Window */}
                <rect
                  x="84"
                  y="123"
                  width="38"
                  height="19"
                  fill="#064e3b"
                  stroke="#10b981"
                  strokeWidth="1.2"
                />
                {/* Crisp Emerald Medical Cross */}
                <rect x="100.5" y="126.5" width="5" height="12" rx="0.8" fill="#6ee7b7" />
                <rect x="97" y="130" width="12" height="5" rx="0.8" fill="#6ee7b7" />
              </g>
            )}

            {/* 8. Searchlights: Roof Floodlight Housing */}
            {hasSearchlights && (
              <g>
                <rect
                  x="144"
                  y="52"
                  width="10"
                  height="8"
                  rx="1.5"
                  fill="#334155"
                  stroke="#67e8f9"
                  strokeWidth="1.2"
                />
                <circle
                  cx="154"
                  cy="56"
                  r="2.6"
                  fill={isNight ? '#67e8f9' : '#64748b'}
                />
              </g>
            )}

            {/* 9. Barbed Wire Perimeter: Coiled Razor-Wire along Base Wall */}
            {hasBarbedWire && (
              <g>
                <line x1="150" y1="130" x2="150" y2="143" stroke="#71717a" strokeWidth="1.6" />
                <line x1="172" y1="130" x2="172" y2="143" stroke="#71717a" strokeWidth="1.6" />
                <line x1="196" y1="130" x2="196" y2="143" stroke="#71717a" strokeWidth="1.6" />
                <path
                  d="M148 138 C153 128, 162 128, 160 139 C158 144, 168 128, 174 139 C178 144, 184 128, 190 139 C194 144, 200 130, 204 140"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* 10. Active Barricade Wall (when barricadeHp > 0) */}
            {tower.barricadeHp > 0 && (
              <g>
                {/* Angled Steel & Timber Scrap Barricade */}
                <polygon
                  points="166,143 176,112 192,114 186,143"
                  fill="#78350f"
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                />
                <line x1="170" y1="122" x2="191" y2="124" stroke="#fbbf24" strokeWidth="2.2" />
                <line x1="168" y1="133" x2="189" y2="135" stroke="#d97706" strokeWidth="2.2" />
                {/* Diagonal Rear Brace */}
                <line
                  x1="156"
                  y1="143"
                  x2="175"
                  y2="117"
                  stroke="#a16207"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* 11. Active Placed Traps in Lane Foreground */}
            {tower.placedTraps.length > 0 && (
              <g>
                {tower.placedTraps.slice(0, 4).map((trap, idx) => {
                  const baseX = 228 + idx * 46;
                  if (trap.cardDefId === 'spike_pit') {
                    return (
                      <g key={trap.instanceId}>
                        <rect
                          x={baseX}
                          y="141"
                          width="30"
                          height="7"
                          rx="1"
                          fill="#020617"
                          stroke="#f59e0b"
                          strokeWidth="1"
                        />
                        <path
                          d={`M${baseX + 3} 145 L${baseX + 7} 135 L${baseX + 11} 145 M${baseX + 11} 145 L${baseX + 15} 134 L${baseX + 19} 145 M${baseX + 19} 145 L${baseX + 23} 135 L${baseX + 27} 145`}
                          fill="none"
                          stroke="#fcd34d"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                      </g>
                    );
                  }
                  if (trap.cardDefId === 'claymore_mine') {
                    return (
                      <g key={trap.instanceId}>
                        {/* Directional Claymore Mine */}
                        <rect
                          x={baseX + 4}
                          y="133"
                          width="16"
                          height="9"
                          rx="1.5"
                          fill="#365314"
                          stroke="#f59e0b"
                          strokeWidth="1.2"
                        />
                        <line
                          x1={baseX + 7}
                          y1="142"
                          x2={baseX + 5}
                          y2="146"
                          stroke="#a3e635"
                          strokeWidth="1.2"
                        />
                        <line
                          x1={baseX + 17}
                          y1="142"
                          x2={baseX + 19}
                          y2="146"
                          stroke="#a3e635"
                          strokeWidth="1.2"
                        />
                        <circle
                          cx={baseX + 12}
                          cy="137"
                          r="2"
                          fill="#f43f5e"
                          className="animate-beacon-pulse"
                        />
                      </g>
                    );
                  }
                  // Default: Tripwire Trap
                  return (
                    <g key={trap.instanceId}>
                      <line
                        x1={baseX + 2}
                        y1="131"
                        x2={baseX + 2}
                        y2="144"
                        stroke="#94a3b8"
                        strokeWidth="1.8"
                      />
                      <line
                        x1={baseX + 28}
                        y1="131"
                        x2={baseX + 28}
                        y2="144"
                        stroke="#94a3b8"
                        strokeWidth="1.8"
                      />
                      <line
                        x1={baseX + 2}
                        y1="135"
                        x2={baseX + 28}
                        y2="135"
                        stroke="#fbbf24"
                        strokeWidth="1.5"
                        strokeDasharray="3 2"
                      />
                      <circle cx={baseX + 15} cy="135" r="2" fill="#f59e0b" />
                    </g>
                  );
                })}
              </g>
            )}
          </g>
        )}
      </svg>

      {/* Red Flash Overlay on Damage */}
      {damageFlash && (
        <div
          className="pointer-events-none absolute inset-0 bg-rose-600/35 transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Floating Active Barricade Shield Badge */}
      {!tower.fallen && tower.barricadeHp > 0 && (
        <div className="pointer-events-none absolute bottom-2 left-[42%] inline-flex items-center gap-1 rounded-md border border-amber-400/70 bg-zinc-950/90 px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-amber-300 shadow-lg">
          <Shield className="h-3 w-3 text-amber-400" />
          <span>{tower.barricadeHp}</span>
        </div>
      )}

      {/* Subtle Structural Condition Pill (top-right) */}
      <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-1.5">
        {!tower.fallen && damageTier === 'CRITICAL' && (
          <span className="rounded bg-rose-600/85 border border-rose-400/60 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
            Critical
          </span>
        )}
        {!tower.fallen && damageTier === 'DAMAGED' && (
          <span className="rounded bg-amber-500/20 border border-amber-500/45 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur-sm">
            Damaged
          </span>
        )}
        {showLateNightEmbers && !tower.fallen && (
          <span className="rounded bg-rose-950/80 border border-rose-500/40 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-200">
            Ashfall
          </span>
        )}
      </div>
    </div>
  );
}
