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
      } shrink-0 flex-col justify-between overflow-visible rounded-sm border p-2 text-left transition-all ${motionAnimClass} ${
        isDying
          ? ''
          : clickable
            ? isBehemothGlobal
              ? 'border-cyan-400 bg-cyan-950/35 hover:bg-cyan-950/55 cursor-pointer'
              : 'border-rose-500 bg-[#18141a] hover:bg-rose-950/45 hover:-translate-y-0.5 cursor-pointer'
            : isApex
              ? 'border-rose-600/60 bg-[#171216] cursor-default'
              : 'border-[#2a313d] bg-[#13161b] cursor-default'
      }`}
    >
      {/* Combat Hit VFX Overlays */}
      {hitVfx && (
        <div
          key={hitVfx.id}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 overflow-visible"
        >
          {/* MELEE: Bright Diagonal Slash Streak */}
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
                stroke="#f8fafc"
                strokeWidth="5"
                strokeLinecap="round"
                className="animate-melee-slash"
                style={{ filter: 'drop-shadow(0 0 6px #f59e0b)' }}
              />
              <line
                x1="18"
                y1="14"
                x2="102"
                y2="86"
                stroke="#fbbf24"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="animate-melee-slash"
              />
            </svg>
          )}

          {/* FIREARM / TURRET: Muzzle Flash + Crosshair Reticle Burst */}
          {hitVfx.vfxType === 'FIREARM' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="animate-gunshot-flash relative flex h-16 w-16 items-center justify-center rounded-full bg-amber-400/25 ring-2 ring-amber-300/80 shadow-[0_0_24px_rgba(251,191,36,0.75)]">
                <Crosshair className="h-9 w-9 text-amber-100" />
              </div>
            </div>
          )}

          {/* FIRE / EXPLOSIVE: Expanding Shockwave Ring + Scorch Glow */}
          {hitVfx.vfxType === 'EXPLOSIVE' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="animate-explosion-ring h-20 w-20 rounded-full border-4 border-amber-400 bg-rose-600/35 shadow-[0_0_30px_rgba(244,63,94,0.85)]" />
            </div>
          )}

          {/* Floating Damage / Armor / Killed Number */}
          <div className="animate-float-dmg absolute left-1/2 top-2 z-40 whitespace-nowrap">
            <span
              className={`font-display rounded-sm border px-1.5 py-0.5 text-sm font-extrabold uppercase tracking-wider shadow-lg ${
                hitVfx.floatingText === 'ARMOR'
                  ? 'border-slate-400 bg-slate-900/95 text-slate-200'
                  : hitVfx.isKilled
                    ? 'border-rose-400 bg-rose-950/95 text-rose-200'
                    : 'border-amber-400 bg-zinc-950/95 text-amber-300'
              }`}
            >
              {hitVfx.floatingText}
            </span>
          </div>
        </div>
      )}

      {/* Red Death Flash Overlay */}
      {isDying && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-sm bg-rose-600/30 ring-2 ring-rose-500/80"
        />
      )}

      <div>
        <div className="flex items-center justify-between gap-1">
          <span
            className={`rounded-sm px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wider ${
              isApex
                ? 'bg-rose-700/35 text-rose-200 border border-rose-500/50'
                : def.tier === 3
                  ? 'bg-rose-600/20 text-rose-300'
                  : def.tier === 2
                    ? 'bg-amber-600/20 text-amber-300'
                    : 'bg-[#1f252f] text-slate-300'
            }`}
          >
            {isApex ? 'APEX' : `T${def.tier}`}
          </span>
          {index === 0 && !isDying && (
            <span className="font-display text-[9px] font-bold uppercase tracking-widest text-cyan-400">
              Lead
            </span>
          )}
        </div>

        <h3 className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#e6e2d8] truncate">
          {def.name}
        </h3>

        <div className="mt-1 flex items-center gap-1 font-mono-num text-[10px] font-bold">
          <span className="rounded-sm bg-[#0b0d10] border border-[#262c36] px-1.5 py-0.5 text-emerald-300">
            HP {isDying ? 0 : zombie.currentHp}/{zombie.maxHp}
          </span>
          <span className="rounded-sm bg-[#0b0d10] border border-[#262c36] px-1.5 py-0.5 text-rose-300">
            DMG {effectiveDmg}
            {def.attackCount > 1 ? `×${def.attackCount}` : ''}
          </span>
        </div>

        <div className="mt-1 h-1 w-full overflow-hidden bg-[#0b0d10]">
          <div
            className="h-full bg-rose-600 transition-all duration-200"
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
                  className={`rounded-sm px-1 py-0.5 text-[9px] font-bold uppercase ${badge.className}`}
                >
                  {badge.label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-1.5 pt-1 border-t border-[#262c36]">
        {clickable && !isDying ? (
          <span className="inline-flex items-center gap-1 font-display text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
            {isBehemothGlobal ? (
              <RadioTower className="h-3 w-3 text-cyan-300" />
            ) : (
              <Crosshair className="h-3 w-3" />
            )}
            {pendingAction?.type === 'SEARCHLIGHTS'
              ? 'Strip Keywords'
              : isBehemothGlobal
                ? 'Global Attack'
                : 'Attack'}
          </span>
        ) : (
          <p className="text-[10px] leading-tight text-slate-400 line-clamp-2">
            {def.description}
          </p>
        )}
      </div>
    </button>
  );
}
