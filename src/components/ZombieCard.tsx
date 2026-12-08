import { Crosshair, RadioTower } from 'lucide-react';
import { ZOMBIES } from '../data/zombies';
import type { ZombieInstance } from '../engine/types';
import type { ZombieHitVfx } from '../engine/vfx';
import { getKeywordBadge, type PendingUiAction } from './uiTypes';

interface ZombieCardProps {
  zombie: ZombieInstance;
  index: number;
  otherCount: number;
  isMultiTower: boolean;
  clickable: boolean;
  isBehemothGlobal: boolean;
  pendingAction: PendingUiAction;
  /** Stagger index (0, 1, 2...) when newly dealt in at Dusk. */
  dealOrder?: number | null;
  /** Active combat hit VFX (slash, muzzle flash, explosive ring, floating damage). */
  hitVfx?: ZombieHitVfx | null;
  /** True when the zombie was just killed and is playing its brief red shatter fade. */
  isDying?: boolean;
  onClick: () => void;
}

export function ZombieCard({
  zombie,
  index,
  otherCount,
  isMultiTower,
  clickable,
  isBehemothGlobal,
  pendingAction,
  dealOrder = null,
  hitVfx = null,
  isDying = false,
  onClick,
}: ZombieCardProps) {
  const def = ZOMBIES[zombie.defId];
  const isApex = def.tier === 'APEX';
  const zHpPct = Math.max(
    0,
    Math.round((zombie.currentHp / Math.max(1, zombie.maxHp)) * 100),
  );
  const effectiveDmg =
    zombie.damage +
    (def.damagePerOtherZombieInLane
      ? def.damagePerOtherZombieInLane * otherCount
      : 0);

  const motionAnimClass = isDying
    ? 'animate-zombie-die pointer-events-none border-rose-500 bg-rose-950/60'
    : hitVfx?.vfxType === 'MELEE'
      ? 'animate-card-shake'
      : hitVfx?.vfxType === 'FIREARM' || hitVfx?.vfxType === 'EXPLOSIVE'
        ? 'animate-card-recoil'
        : dealOrder !== null && dealOrder >= 0
          ? 'animate-zombie-deal'
          : '';

  const dealStyle =
    dealOrder !== null && dealOrder >= 0 && !hitVfx && !isDying
      ? { animationDelay: `${dealOrder * 120}ms` }
      : undefined;

  return (
    <button
      type="button"
      disabled={!clickable || isDying}
      onClick={() => clickable && !isDying && onClick()}
      style={dealStyle}
      className={`group relative flex ${
        isMultiTower ? 'w-44' : 'w-48'
      } shrink-0 flex-col justify-between overflow-visible rounded-none border-2 p-2 text-left transition-all shadow-[3px_3px_0px_#000] ${motionAnimClass} ${
        isDying
          ? ''
          : clickable
            ? isBehemothGlobal
              ? 'border-[#c86d1f] bg-[#241b12] hover:bg-[#2d2216] cursor-pointer'
              : 'border-[#9b1c1c] bg-[#211514] hover:bg-[#2d1918] hover:-translate-y-0.5 cursor-pointer'
            : isApex
              ? 'border-[#9b1c1c] bg-[#1e1414] cursor-default'
              : 'border-[#35312b] bg-[#1c1a17] cursor-default'
      }`}
    >
      {/* Combat Hit VFX Overlays */}
      {hitVfx && (
        <div
          key={hitVfx.id}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 overflow-visible"
        >
          {hitVfx.vfxType === 'MELEE' && (
            <svg
              viewBox="0 0 120 100"
              className="absolute inset-0 h-full w-full overflow-visible"
            >
              <line
                x1="14"
                y1="10"
                x2="106"
                y2="90"
                stroke="#e5dcc8"
                strokeWidth="5"
                strokeLinecap="round"
                className="animate-melee-slash"
                style={{ filter: 'drop-shadow(0 0 6px #c86d1f)' }}
              />
              <line
                x1="18"
                y1="14"
                x2="102"
                y2="86"
                stroke="#c86d1f"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="animate-melee-slash"
              />
            </svg>
          )}

          {hitVfx.vfxType === 'FIREARM' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="animate-gunshot-flash relative flex h-16 w-16 items-center justify-center rounded-full bg-[#c86d1f]/30 ring-2 ring-[#c86d1f]">
                <Crosshair className="h-9 w-9 text-[#e5dcc8]" />
              </div>
            </div>
          )}

          {hitVfx.vfxType === 'EXPLOSIVE' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="animate-explosion-ring h-20 w-20 rounded-full border-4 border-[#c86d1f] bg-[#9b1c1c]/45" />
            </div>
          )}

          <div className="animate-float-dmg absolute left-1/2 top-2 z-40 whitespace-nowrap">
            <span
              className={`font-display rounded-none border-2 px-1.5 py-0.5 text-sm font-bold uppercase tracking-wider shadow-[2px_2px_0px_#000] ${
                hitVfx.floatingText === 'ARMOR'
                  ? 'border-[#9c9484] bg-[#1c1a17] text-[#e5dcc8]'
                  : hitVfx.isKilled
                    ? 'border-[#000] bg-[#9b1c1c] text-[#e5dcc8]'
                    : 'border-[#000] bg-[#c86d1f] text-[#12110f]'
              }`}
            >
              {hitVfx.floatingText}
            </span>
          </div>
        </div>
      )}

      {isDying && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-[#9b1c1c]/35 ring-2 ring-[#9b1c1c]"
        />
      )}

      <div>
        <div className="flex items-center justify-between gap-1">
          <span
            className={`px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wider ${
              isApex
                ? 'bg-[#9b1c1c] text-[#e5dcc8]'
                : def.tier === 3
                  ? 'bg-[#9b1c1c]/35 text-[#e5dcc8] border border-[#9b1c1c]'
                  : def.tier === 2
                    ? 'bg-[#c86d1f]/30 text-[#e5dcc8] border border-[#c86d1f]'
                    : 'bg-[#12110f] text-[#9c9484] border border-[#35312b]'
            }`}
          >
            {isApex ? 'APEX' : `T${def.tier}`}
          </span>
          {index === 0 && !isDying && (
            <span className="font-display text-[9px] font-bold uppercase tracking-widest text-[#c86d1f]">
              LEAD
            </span>
          )}
        </div>

        <h3 className="mt-1 font-display text-sm font-bold uppercase tracking-wide text-[#e5dcc8] truncate">
          {def.name}
        </h3>

        <div className="mt-1 flex items-center gap-1 font-mono-num text-[10px] font-bold">
          <span className="bg-[#12110f] border border-[#35312b] px-1.5 py-0.5 text-[#9db384]">
            HP {isDying ? 0 : zombie.currentHp}/{zombie.maxHp}
          </span>
          <span className="bg-[#12110f] border border-[#35312b] px-1.5 py-0.5 text-[#d9534f]">
            DMG {effectiveDmg}
            {def.attackCount > 1 ? `×${def.attackCount}` : ''}
          </span>
        </div>

        <div className="mt-1 h-1.5 w-full overflow-hidden bg-[#12110f] border border-[#35312b]">
          <div
            className="h-full bg-[#9b1c1c] transition-all duration-200"
            style={{ width: `${isDying ? 0 : zHpPct}%` }}
          />
        </div>

        {def.keywords.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {def.keywords.map((kw) => {
              const isStripped =
                (kw === 'ARMOR' && zombie.armorStripped) ||
                (kw === 'AMBUSH' && zombie.ambushStripped);
              const badge = getKeywordBadge(kw, zombie.armor, isStripped);
              return (
                <span
                  key={kw}
                  title={badge.tooltip}
                  className={`rounded-none px-1 py-0.5 font-mono-num text-[9px] font-bold uppercase ${badge.className}`}
                >
                  {badge.label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-1.5 pt-1 border-t border-[#35312b]">
        {clickable && !isDying ? (
          <span className="inline-flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#c86d1f]">
            {isBehemothGlobal ? (
              <RadioTower className="h-3 w-3" />
            ) : (
              <Crosshair className="h-3 w-3" />
            )}
            {pendingAction?.type === 'SEARCHLIGHTS'
              ? 'STRIP KEYWORDS'
              : isBehemothGlobal
                ? 'GLOBAL ATTACK'
                : 'ENGAGE TARGET'}
          </span>
        ) : (
          <p className="font-typewriter text-[10px] leading-tight text-[#9c9484] line-clamp-2">
            {def.description}
          </p>
        )}
      </div>
    </button>
  );
}
