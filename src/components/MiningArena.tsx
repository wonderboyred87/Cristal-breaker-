import React, { useEffect, useRef, useState } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  Flame,
  RefreshCw,
  Shield,
  Skull,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import {
  EnvironmentDef,
  FloatingText,
  GameState,
  ImpactVfx,
  ItemId,
  MaterialDef,
  PlayerStats,
  SecretWallEvent,
  ShardPickup,
  WeaponDef,
} from '../types/game';
import { ITEM_BY_ID, ITEMS } from '../data/items';
import { HorrorMonsterDef } from '../data/monsters';
import { formatNum, RARITY_STYLE } from '../utils/format';
import {
  MIN_SPOT_SEPARATION_PCT,
  pickNonOverlappingSpot,
  spotsOverlap,
} from '../utils/spotPlacement';
import { CrackOverlay } from './CrackOverlay';
import { ParticleCanvas, ParticleCanvasHandle } from './ParticleCanvas';

export interface HorrorThreatState {
  noiseLevel: number;
  monsterProximity: number;
  activeMonster: HorrorMonsterDef | null;
  phase: 'calm' | 'stalking' | 'critical' | 'resting';
  restSecondsLeft: number;
  restTotalSeconds: number;
}

interface MiningArenaProps {
  state: GameState;
  env: EnvironmentDef;
  material: MaterialDef;
  currentHp: number;
  maxHp: number;
  armorPct: number;
  isBossVein: boolean;
  bossSecondsLeft: number;
  weapon: WeaponDef;
  stats: PlayerStats;
  floatingTexts: FloatingText[];
  pickups: ShardPickup[];
  vfxList: ImpactVfx[];
  hitNonce: number;
  lastHitCrit: boolean;
  lastHitWeakSpot: boolean;
  isBreaking: boolean;
  nodeNonce: number;
  comboCount: number;
  horror: HorrorThreatState;
  isMenuOpen: boolean;
  nowMs: number;
  itemEffectEvent?: { itemId: ItemId; nonce: number } | null;
  secretWall?: SecretWallEvent | null;
  onStrike: (clientX?: number, clientY?: number, isWeakSpot?: boolean) => void;
  onTriggerCursedCrack: () => void;
  onOpenSecretWall?: () => void;
  onCollectPickup: (id: number) => void;
  onNextNode: () => void;
  onUseItem: (itemId: ItemId) => void;
}

const VFX_SPRITE: Record<string, string> = {
  crystal: '/assets/game/vfx/burst_crystal.png',
  fire: '/assets/game/vfx/burst_fire.png',
  void: '/assets/game/vfx/burst_void.png',
  wind: '/assets/game/vfx/slash_wind.png',
};

const ENERGY_VFX_FILTER: Record<string, string> = {
  crystal: 'brightness(1.15)',
  fire: 'hue-rotate(165deg) saturate(1.45) brightness(1.1)',
  void: 'hue-rotate(78deg) saturate(1.45) brightness(1.15)',
  wind: 'hue-rotate(-55deg) saturate(1.4) brightness(1.1)',
};

export const MiningArena: React.FC<MiningArenaProps> = ({
  state,
  env,
  material,
  currentHp,
  maxHp,
  armorPct,
  isBossVein,
  bossSecondsLeft,
  weapon,
  stats,
  floatingTexts,
  pickups,
  vfxList,
  hitNonce,
  lastHitCrit,
  lastHitWeakSpot,
  isBreaking,
  nodeNonce,
  comboCount,
  horror,
  isMenuOpen,
  nowMs,
  itemEffectEvent,
  secretWall,
  onStrike,
  onTriggerCursedCrack,
  onOpenSecretWall,
  onCollectPickup,
  onNextNode,
  onUseItem,
}) => {
  const arenaRef = useRef<HTMLDivElement>(null);
  const rockBtnRef = useRef<HTMLButtonElement>(null);
  const rockInnerRef = useRef<HTMLDivElement>(null);
  const weaponRef = useRef<HTMLDivElement>(null);
  const particleRef = useRef<ParticleCanvasHandle>(null);
  const lastTapNormRef = useRef<{ x: number; y: number } | null>(null);
  const prevBreakingRef = useRef(false);
  const onStrikeRef = useRef(onStrike);
  onStrikeRef.current = onStrike;
  const [holding, setHolding] = useState(false);
  const [weakSpotPos, setWeakSpotPos] = useState<{ x: number; y: number }>({ x: 58, y: 42 });
  const [cursedSpot, setCursedSpot] = useState<{
    id: number;
    x: number;
    y: number;
    armed: boolean;
  } | null>(null);
  const cursedSpotRef = useRef(cursedSpot);
  cursedSpotRef.current = cursedSpot;
  const weakSpotRef = useRef(weakSpotPos);
  weakSpotRef.current = weakSpotPos;

  const hpPct = Math.max(0, Math.min(100, (currentHp / Math.max(1, maxHp)) * 100));
  const stage: 1 | 2 | 3 | 4 | 5 =
    hpPct > 80 ? 1 : hpPct > 60 ? 2 : hpPct > 40 ? 3 : hpPct > 20 ? 4 : 5;

  const rarityStyle = RARITY_STYLE[material.rarity];

  const getRockCenterNorm = () => {
    const arena = arenaRef.current;
    const rock = rockBtnRef.current;
    if (!arena || !rock) return { x: 0.5, y: 0.5 };
    const aRect = arena.getBoundingClientRect();
    const rRect = rock.getBoundingClientRect();
    return {
      x: (rRect.left + rRect.width / 2 - aRect.left) / Math.max(1, aRect.width),
      y: (rRect.top + rRect.height / 2 - aRect.top) / Math.max(1, aRect.height),
    };
  };

  useEffect(() => {
    setWeakSpotPos(pickNonOverlappingSpot(null));
    setCursedSpot(null);
  }, [material.id, isBossVein, nodeNonce]);

  useEffect(() => {
    if (hitNonce > 0 && (lastHitWeakSpot || hitNonce % 3 === 0)) {
      setWeakSpotPos(pickNonOverlappingSpot(cursedSpotRef.current));
    }
  }, [hitNonce, lastHitWeakSpot]);

  useEffect(() => {
    if (isBreaking || isMenuOpen || horror.phase === 'resting') {
      setCursedSpot(null);
      return;
    }
    if (hitNonce < 3 || state.totalMaterialsBroken < 1) return;
    if (cursedSpotRef.current) return;

    const spawnChance = horror.noiseLevel >= 60 ? 0.22 : 0.14;
    if (Math.random() > spawnChance) return;

    const safe = pickNonOverlappingSpot(weakSpotRef.current);
    const spotId = Date.now() + Math.random();
    setCursedSpot({ id: spotId, x: safe.x, y: safe.y, armed: false });
  }, [
    hitNonce,
    isBreaking,
    isMenuOpen,
    horror.phase,
    horror.noiseLevel,
    state.totalMaterialsBroken,
  ]);

  useEffect(() => {
    if (!cursedSpot) return;
    const armTimer = window.setTimeout(() => {
      setCursedSpot((prev) => (prev && prev.id === cursedSpot.id ? { ...prev, armed: true } : prev));
    }, 520);
    const expireTimer = window.setTimeout(() => {
      setCursedSpot((prev) => (prev && prev.id === cursedSpot.id ? null : prev));
    }, 4300);
    return () => {
      window.clearTimeout(armTimer);
      window.clearTimeout(expireTimer);
    };
  }, [cursedSpot?.id]);

  useEffect(() => {
    if (hitNonce === 0) return;

    const rockEl = rockInnerRef.current;
    const heavyHit = lastHitCrit || lastHitWeakSpot;
    if (rockEl && !isBreaking && state.settings.screenShake) {
      rockEl.classList.remove('animate-hit-shake', 'animate-crit-shake');
      void rockEl.offsetWidth;
      rockEl.classList.add(heavyHit ? 'animate-crit-shake' : 'animate-hit-shake');
    }

    const arenaEl = arenaRef.current;
    if (arenaEl && state.settings.screenShake && heavyHit) {
      arenaEl.classList.remove('animate-arena-shake', 'animate-arena-crit-shake');
      void arenaEl.offsetWidth;
      arenaEl.classList.add('animate-arena-crit-shake');
    }

    const weaponEl = weaponRef.current;
    if (weaponEl) {
      weaponEl.classList.remove('animate-swing');
      void weaponEl.offsetWidth;
      weaponEl.classList.add('animate-swing');
    }

    const center = getRockCenterNorm();
    const pos = lastTapNormRef.current ?? center;
    lastTapNormRef.current = null;
    particleRef.current?.spawnBurst({
      normX: pos.x,
      normY: pos.y,
      color: material.glowColor,
      secondaryColor: lastHitWeakSpot ? '#38bdf8' : lastHitCrit ? '#fbbf24' : '#ffffff',
      count: 16,
      isCrit: lastHitCrit,
      isWeakSpot: lastHitWeakSpot,
      isShatter: false,
    });
  }, [
    hitNonce,
    isBreaking,
    lastHitCrit,
    lastHitWeakSpot,
    state.settings.screenShake,
    material.glowColor,
  ]);

  useEffect(() => {
    if (!itemEffectEvent) return;
    const center = getRockCenterNorm();
    particleRef.current?.spawnItemEffect(itemEffectEvent.itemId, center.x, center.y);

    const arenaEl = arenaRef.current;
    const punchy =
      itemEffectEvent.itemId === 'overdrive_elixir' ||
      itemEffectEvent.itemId === 'guardian_ward' ||
      itemEffectEvent.itemId === 'chrono_hourglass';
    if (arenaEl && state.settings.screenShake && punchy) {
      arenaEl.classList.remove('animate-arena-shake', 'animate-arena-crit-shake');
      void arenaEl.offsetWidth;
      arenaEl.classList.add(
        itemEffectEvent.itemId === 'overdrive_elixir'
          ? 'animate-arena-crit-shake'
          : 'animate-arena-shake'
      );
    }
  }, [itemEffectEvent?.nonce, itemEffectEvent?.itemId, state.settings.screenShake]);

  useEffect(() => {
    if (isBreaking && !prevBreakingRef.current) {
      const center = getRockCenterNorm();
      const rockSize = rockBtnRef.current?.getBoundingClientRect().width || 250;

      const arenaEl = arenaRef.current;
      if (arenaEl && state.settings.screenShake) {
        arenaEl.classList.remove('animate-arena-shake', 'animate-arena-crit-shake');
        void arenaEl.offsetWidth;
        arenaEl.classList.add('animate-arena-crit-shake');
      }

      particleRef.current?.spawnMaterialShatter({
        imageSrc: material.sprite,
        normX: center.x,
        normY: center.y,
        sizePx: rockSize,
        glowColor: material.glowColor,
        secondaryColor: env.accentColor,
        tint: material.tint,
      });

      particleRef.current?.spawnBurst({
        normX: center.x,
        normY: center.y,
        color: material.glowColor,
        secondaryColor: env.accentColor,
        isCrit: true,
        isWeakSpot: isBossVein,
        isShatter: true,
      });
    }
    prevBreakingRef.current = isBreaking;
  }, [
    isBreaking,
    material.sprite,
    material.glowColor,
    material.tint,
    env.accentColor,
    isBossVein,
    state.settings.screenShake,
  ]);

  useEffect(() => {
    if (horror.phase === 'resting' || isMenuOpen) {
      setHolding(false);
    }
  }, [horror.phase, isMenuOpen]);

  useEffect(() => {
    if (!holding) return;
    const stopHolding = () => setHolding(false);
    window.addEventListener('pointerup', stopHolding);
    window.addEventListener('pointercancel', stopHolding);
    window.addEventListener('blur', stopHolding);

    const intervalMs = Math.max(110, Math.round(1000 / Math.max(1, stats.attacksPerSecond)));
    const timer = window.setInterval(() => {
      onStrikeRef.current();
    }, intervalMs);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pointerup', stopHolding);
      window.removeEventListener('pointercancel', stopHolding);
      window.removeEventListener('blur', stopHolding);
    };
  }, [holding, stats.attacksPerSecond]);

  const recordTapNorm = (clientX: number, clientY: number) => {
    const arena = arenaRef.current;
    if (!arena) return;
    const rect = arena.getBoundingClientRect();
    const nx = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0.08, Math.min(0.92, (clientY - rect.top) / Math.max(1, rect.height)));
    lastTapNormRef.current = { x: nx, y: ny };
    particleRef.current?.setPointerLight(nx, ny);
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const arena = arenaRef.current;
    if (!arena) return;
    const rect = arena.getBoundingClientRect();
    particleRef.current?.setPointerLight(
      (e.clientX - rect.left) / Math.max(1, rect.width),
      (e.clientY - rect.top) / Math.max(1, rect.height)
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (isMenuOpen) return;
    recordTapNorm(e.clientX, e.clientY);
    setHolding(true);
    onStrike(e.clientX, e.clientY, false);
  };

  const handleWeakSpotPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    recordTapNorm(e.clientX, e.clientY);
    onStrike(e.clientX, e.clientY, true);
  };

  const handleCursedSpotPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cursedSpot?.armed) return;
    setCursedSpot(null);
    setHolding(false);
    onTriggerCursedCrack();
  };

  const handlePointerUp = () => {
    setHolding(false);
  };

  const handleCollectWithTrail = (pickup: ShardPickup) => {
    const center = getRockCenterNorm();
    particleRef.current?.spawnTrail(
      center.x + pickup.dx / 650,
      center.y + pickup.dy / 650,
      pickup.kind === 'cursed'
        ? '#f43f5e'
        : pickup.kind === 'point'
        ? '#fbbf24'
        : '#38bdf8'
    );
    onCollectPickup(pickup.id);
  };

  const lootMult = isBossVein ? 3 : 1;
  const isResting = horror.phase === 'resting' && horror.restSecondsLeft > 0;

  return (
    <div
      ref={arenaRef}
      onPointerMove={handleArenaPointerMove}
      onPointerLeave={() => particleRef.current?.setPointerLight(null, null)}
      className="relative flex h-dvh w-full select-none flex-col justify-between overflow-hidden"
    >
      {/* Full-Screen Panoramic Environment Background */}
      <img
        src={resolveAssetUrl(env.background)}
        alt={env.name}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-500"
        style={{
          opacity: 0.88,
          filter: 'saturate(0.95) contrast(1.06)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-slate-950/15 to-black/75" />

      {/* Neutral Atmospheric Framing Vignette (zero monster glow spoiler) */}
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          opacity: 0.45,
          background:
            'radial-gradient(circle at center, transparent 52%, rgba(2, 4, 12, 0.55) 86%, rgba(2, 2, 6, 0.9) 100%)',
        }}
      />

      {/* Full-Screen 60FPS Particle, Shatter & Dynamic Lighting Canvas */}
      <ParticleCanvas
        ref={particleRef}
        ambientColor={isBossVein ? '#f43f5e' : material.glowColor}
        paused={isMenuOpen}
      />

      {/* Interactive Secret Wall Fracture Hotspot (flank wall, never overlaps rock node or HUD) */}
      {secretWall && onOpenSecretWall && !isMenuOpen && !isBreaking && (
        <button
          type="button"
          data-secret-wall="true"
          data-secret-wall-side={secretWall.side}
          onClick={(e) => {
            e.stopPropagation();
            onOpenSecretWall();
          }}
          style={{ top: `${secretWall.topPct}%` }}
          className={`group absolute z-30 flex -translate-y-1/2 cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-cyan-300/80 bg-slate-950/80 px-2.5 py-2 text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.65)] transition hover:scale-105 hover:border-amber-300 hover:text-amber-100 active:scale-95 sm:px-3.5 sm:py-2.5 ${
            secretWall.side === 'left' ? 'left-2 sm:left-5' : 'right-2 sm:right-5'
          }`}
          title={`Hidden Chamber: ${secretWall.title}`}
          aria-label={`Inspect secret wall: ${secretWall.title}`}
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-200/70 bg-gradient-to-br from-cyan-500/35 to-rose-500/30 sm:h-11 sm:w-11">
            <svg viewBox="0 0 36 36" className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true">
              <path
                d="M18 3 L14 12 L21 17 L13 24 L19 33"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M14 12 L8 15 M21 17 L28 14 M13 24 L7 27"
                fill="none"
                stroke="#fda4af"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="text-[10px] font-black tracking-wide uppercase whitespace-nowrap">
            Secret Wall
          </span>
        </button>
      )}

      {/* Wide-Open Upper & Center Stage (Top reserved for scenery + horizontal scroll pop-ups) */}
      <div
        className={`relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-between px-2.5 pt-11 pb-[82px] sm:px-6 sm:pt-14 sm:pb-[88px] ${
          isMenuOpen ? 'pointer-events-none' : ''
        }`}
      >
        {/* Subtle Combo / Boss Pill Strip when active */}
        <div className="flex min-h-[22px] flex-wrap items-center justify-center gap-1.5 sm:min-h-[26px] sm:gap-2">
          {comboCount >= 3 && (
            <div className="flex items-center gap-1 rounded-lg border border-amber-400/50 bg-slate-950/75 px-2 py-0.5 text-[11px] font-bold tracking-wide text-amber-300 shadow backdrop-blur-xs sm:px-2.5 sm:text-xs">
              <Zap className="h-3 w-3 fill-amber-300 sm:h-3.5 sm:w-3.5" />
              <span className="font-mono-num">{comboCount}-Hit Combo</span>
            </div>
          )}
          {isBossVein && (
            <div className="flex items-center gap-1 rounded-lg border border-rose-400/80 bg-rose-950/85 px-2 py-0.5 text-[11px] font-extrabold text-rose-200 shadow backdrop-blur-xs sm:px-2.5 sm:text-xs">
              <Flame className="h-3 w-3 text-rose-400 sm:h-3.5 sm:w-3.5" />
              <span>Armored Boss Vein</span>
              <span className="font-mono-num text-rose-100">· {bossSecondsLeft}s</span>
            </div>
          )}
        </div>

        {/* Center Interactive Material Node */}
        <div className="relative my-auto flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            <div
              className="pointer-events-none absolute -bottom-3 h-10 w-44 rounded-full blur-xl transition-all duration-300 min-[390px]:h-12 min-[390px]:w-56 sm:h-14 sm:w-80 lg:w-96"
              style={{
                backgroundColor: isBossVein ? '#f43f5e' : material.glowColor,
                opacity: isBossVein ? 0.72 : 0.52,
              }}
            />
            <div className="pointer-events-none absolute -bottom-2 h-5 w-40 rounded-[100%] bg-slate-950/75 blur-sm min-[390px]:h-6 min-[390px]:w-52 sm:h-7 sm:w-72 lg:w-80" />

            <div
              className="pointer-events-none absolute h-56 w-56 rounded-full blur-3xl transition-all duration-300 min-[390px]:h-72 min-[390px]:w-72 sm:h-96 sm:w-96 lg:h-[440px] lg:w-[440px]"
              style={{
                backgroundColor: isBossVein ? 'rgba(244, 63, 94, 0.48)' : rarityStyle.glow,
              }}
            />

            <button
              ref={rockBtnRef}
              type="button"
              data-tutorial-target="rock"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-label={`Mine ${material.name}`}
              className="group relative flex h-56 w-56 cursor-pointer items-center justify-center rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-400 min-[390px]:h-[272px] min-[390px]:w-[272px] sm:h-[360px] sm:w-[360px] md:h-[400px] md:w-[400px] lg:h-[440px] lg:w-[440px]"
            >
              <div
                ref={rockInnerRef}
                className={`relative h-full w-full ${isBreaking ? 'animate-shatter' : ''}`}
              >
                <img
                  src={resolveAssetUrl(material.sprite)}
                  alt={material.name}
                  draggable={false}
                  className="h-full w-full scale-[1.06] object-contain drop-shadow-[0_22px_36px_rgba(2,6,23,0.94)] transition-transform duration-75 group-active:scale-[1.01]"
                  style={material.tint ? { filter: material.tint } : undefined}
                />

                <CrackOverlay stage={stage} glowColor={material.glowColor} />

                {hitNonce > 0 && !isBreaking && (
                  <div
                    key={`flash-${hitNonce}`}
                    className="animate-vfx-pop pointer-events-none absolute top-1/2 left-1/2 h-56 w-56 rounded-full blur-md sm:h-72 sm:w-72"
                    style={{
                      background: lastHitWeakSpot
                        ? 'radial-gradient(circle, rgba(125,211,252,0.92) 0%, rgba(14,165,233,0) 70%)'
                        : lastHitCrit
                        ? 'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(245,158,11,0) 70%)'
                        : 'radial-gradient(circle, rgba(255,255,255,0.68) 0%, rgba(56,189,248,0) 70%)',
                    }}
                  />
                )}
              </div>
            </button>

            {!isBreaking && (
              <button
                type="button"
                data-tutorial-target="weak_spot"
                onPointerDown={handleWeakSpotPointerDown}
                style={{ left: `${weakSpotPos.x}%`, top: `${weakSpotPos.y}%` }}
                className="animate-weak-spot absolute z-20 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-crosshair items-center justify-center rounded-full border-2 border-cyan-200 bg-sky-500/30 shadow-[0_0_20px_rgba(56,189,248,0.95)] backdrop-blur-[1px] transition-transform hover:scale-115 active:scale-90"
                title="Strike glowing weak spot for 2.6x armor-piercing damage!"
                aria-label="Strike glowing weak spot"
              >
                <span className="h-5 w-5 rounded-full border-2 border-white bg-cyan-300/75 shadow-[0_0_12px_#ffffff]" />
                <Target className="pointer-events-none absolute h-8 w-8 text-cyan-100/90" />
              </button>
            )}

            {!isBreaking &&
              cursedSpot &&
              !spotsOverlap(weakSpotPos, cursedSpot, MIN_SPOT_SEPARATION_PCT) && (
                <button
                  type="button"
                  data-cursed-spot="true"
                  onPointerDown={handleCursedSpotPointerDown}
                  style={{ left: `${cursedSpot.x}%`, top: `${cursedSpot.y}%` }}
                  className={`absolute z-20 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 backdrop-blur-[1px] transition ${
                    cursedSpot.armed
                      ? 'animate-weak-spot border-rose-400 bg-rose-950/75 shadow-[0_0_22px_rgba(244,63,94,0.95)] hover:scale-110 active:scale-90'
                      : 'border-dashed border-rose-400/60 bg-rose-950/35 opacity-65'
                  }`}
                  title="Volatile crimson fracture — do not strike!"
                  aria-label="Volatile crimson trap fracture"
                >
                  <Skull
                    className={`h-6 w-6 ${
                      cursedSpot.armed
                        ? 'text-rose-300 drop-shadow-[0_0_8px_#f43f5e]'
                        : 'text-rose-400/80'
                    }`}
                  />
                </button>
              )}

            <div
              ref={weaponRef}
              className="pointer-events-none absolute -right-1 -bottom-1 z-20 h-20 w-20 rotate-12 min-[390px]:-right-2 min-[390px]:h-24 min-[390px]:w-24 sm:-right-8 sm:-bottom-2 sm:h-36 sm:w-36 lg:-right-10 lg:h-40 lg:w-40"
            >
              <img
                src={resolveAssetUrl(weapon.sprite)}
                alt={weapon.name}
                draggable={false}
                className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(2,6,23,0.95)]"
              />
            </div>

            {vfxList.map((vfx) => (
              <React.Fragment key={vfx.id}>
                <img
                  src={resolveAssetUrl('/assets/game/vfx/hq_burst_energy.png')}
                  alt=""
                  aria-hidden="true"
                  className="animate-vfx-pop pointer-events-none absolute z-20 h-36 w-36 object-contain"
                  style={{
                    left: `${vfx.x}%`,
                    top: `${vfx.y}%`,
                    filter: ENERGY_VFX_FILTER[vfx.type] ?? ENERGY_VFX_FILTER.crystal,
                  }}
                />
                <img
                  src={resolveAssetUrl(VFX_SPRITE[vfx.type] ?? VFX_SPRITE.crystal)}
                  alt=""
                  aria-hidden="true"
                  className="animate-vfx-pop pointer-events-none absolute z-20 h-28 w-28 object-contain"
                  style={{ left: `${vfx.x}%`, top: `${vfx.y}%` }}
                />
              </React.Fragment>
            ))}

            {state.settings.showDamageNumbers &&
              floatingTexts.map((ft) => (
                <div
                  key={ft.id}
                  className={`animate-float-dmg pointer-events-none absolute z-20 font-mono-num font-extrabold whitespace-nowrap drop-shadow-[0_3px_6px_rgba(2,6,23,1)] ${
                    ft.isCrit ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
                  }`}
                  style={{ left: `${ft.x}%`, top: `${ft.y}%`, color: ft.color }}
                >
                  {ft.text}
                </div>
              ))}

            {pickups.map((p) => {
              const isCursed = p.kind === 'cursed';
              const isItem = p.kind === 'item' && p.itemId;
              const itemDef = isItem && p.itemId ? ITEM_BY_ID[p.itemId] : null;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCollectWithTrail(p);
                  }}
                  onPointerEnter={isCursed ? undefined : () => handleCollectWithTrail(p)}
                  style={
                    {
                      left: `${p.x}%`,
                      top: `${p.y}%`,
                      '--dx': `${p.dx}px`,
                      '--dy': `${p.dy}px`,
                    } as React.CSSProperties
                  }
                  className={`animate-shard-spawn absolute z-20 flex min-h-[46px] min-w-[46px] items-center justify-center rounded-full border p-1.5 backdrop-blur-xs transition-transform hover:scale-125 active:scale-90 ${
                    isCursed
                      ? 'border-rose-400/90 bg-rose-950/85 shadow-[0_0_18px_rgba(244,63,94,0.85)]'
                      : isItem
                      ? 'border-emerald-300/85 bg-emerald-950/80 shadow-[0_0_20px_rgba(52,211,153,0.75)]'
                      : 'border-sky-300/60 bg-slate-950/70 shadow-[0_0_16px_rgba(56,189,248,0.65)]'
                  }`}
                  title={
                    isCursed
                      ? 'Cursed Mimic Shard — Do not grab!'
                      : itemDef
                      ? `Collect ${itemDef.name}`
                      : p.label ?? 'Collect Shard'
                  }
                >
                  <img
                    src={resolveAssetUrl(
                      itemDef
                        ? itemDef.sprite
                        : p.kind === 'material' && p.materialId
                        ? material.sprite
                        : p.kind === 'point'
                        ? '/assets/game/ui/coin_icon.png'
                        : '/assets/game/ui/shard_cluster.png'
                    )}
                    alt={isCursed ? 'Cursed Shard' : itemDef?.name ?? p.label ?? 'Shard'}
                    className={`h-8 w-8 object-contain ${
                      isCursed
                        ? 'drop-shadow-[0_0_8px_rgba(244,63,94,0.95)]'
                        : isItem
                        ? 'drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]'
                        : 'drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                    }`}
                    style={
                      isCursed
                        ? { filter: 'hue-rotate(155deg) saturate(2.2) brightness(0.95)' }
                        : undefined
                    }
                  />
                  {isCursed ? (
                    <Skull className="-ml-1.5 h-3.5 w-3.5 text-rose-300 drop-shadow" />
                  ) : (
                    (p.amount > 1 || isItem) && (
                      <span className="font-mono-num -ml-1 text-xs font-extrabold text-white drop-shadow">
                        +{p.amount}
                      </span>
                    )
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick-Use Utility Item Belt & Active Buff Strip */}
        {(() => {
          const beltItems = ITEMS.filter((item) => {
            const qty = state.itemInventory?.[item.id] ?? 0;
            const buffEnd = state.activeBuffs?.[item.id] ?? 0;
            const activeSecs = buffEnd > nowMs ? Math.ceil((buffEnd - nowMs) / 1000) : 0;
            const armed = item.id === 'guardian_ward' && state.wardArmed;
            return qty > 0 || activeSecs > 0 || armed;
          });
          if (beltItems.length === 0) return null;
          return (
            <div
              aria-label="Quick Item Belt"
              className="no-scrollbar mb-1.5 flex w-full max-w-md flex-nowrap items-center justify-start gap-1.5 overflow-x-auto px-0.5 sm:flex-wrap sm:justify-center sm:overflow-visible"
            >
              {beltItems.map((item) => {
                const qty = state.itemInventory?.[item.id] ?? 0;
                const buffEnd = state.activeBuffs?.[item.id] ?? 0;
                const activeSecs = buffEnd > nowMs ? Math.ceil((buffEnd - nowMs) / 1000) : 0;
                const armed = item.id === 'guardian_ward' && state.wardArmed;
                const disabled =
                  qty <= 0 ||
                  armed ||
                  (item.id === 'silence_tonic' &&
                    horror.noiseLevel <= 0 &&
                    horror.monsterProximity <= 0 &&
                    horror.phase === 'calm');

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onUseItem(item.id)}
                    aria-label={`${item.name} (${qty} owned)`}
                    title={`${item.name}: ${item.effectSummary}`}
                    className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-extrabold backdrop-blur-md transition active:scale-95 ${
                      armed || activeSecs > 0
                        ? 'border-sky-400/80 bg-sky-950/80 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                        : disabled
                        ? 'border-slate-700/70 bg-slate-900/70 text-slate-400 opacity-65'
                        : 'border-amber-400/60 bg-slate-950/85 text-white hover:border-sky-300'
                    }`}
                  >
                    <img
                      src={resolveAssetUrl(item.sprite)}
                      alt=""
                      className="h-6 w-6 shrink-0 object-contain"
                    />
                    <span className="max-w-[82px] truncate hidden sm:inline">{item.name.split(' ')[0]}</span>
                    {armed ? (
                      <span className="font-mono-num text-[10px] text-violet-300">Armed</span>
                    ) : activeSecs > 0 ? (
                      <span className="font-mono-num text-[10px] text-emerald-300">{activeSecs}s</span>
                    ) : null}
                    {qty > 0 && (
                      <span className="font-mono-num text-[10px] text-amber-300">x{qty}</span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })()}

        {/* Sleek Floating Target Material Bar right above Bottom UI Dock */}
        <div
          className={`mb-1.5 w-full max-w-sm rounded-xl px-2.5 py-1.5 backdrop-blur-md sm:mb-2 sm:max-w-md sm:rounded-2xl sm:px-3.5 sm:py-2.5 ${
            isBossVein
              ? 'crystal-panel border-rose-400/80 shadow-[0_0_24px_rgba(244,63,94,0.35)]'
              : 'crystal-panel'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1 text-[10px] leading-tight text-slate-300">
                <span className={`font-bold ${rarityStyle.text}`}>
                  {rarityStyle.symbol} {material.rarity}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{material.family}</span>
                {armorPct > 0 && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded bg-slate-900/90 px-1 py-0.5 font-mono-num text-[10px] font-bold text-amber-200"
                    title="Reduces normal hits; Crits and Weak-Spot hits ignore Armor!"
                  >
                    <Shield className="h-2.5 w-2.5 text-amber-300" />
                    {armorPct}%
                  </span>
                )}
                {isBossVein && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-rose-950/90 px-1 py-0.5 font-mono-num text-[10px] font-extrabold text-rose-200">
                    <Timer className="h-2.5 w-2.5 text-rose-300" />
                    {bossSecondsLeft}s · 3x
                  </span>
                )}
              </div>
              <h2 className="font-display truncate text-sm leading-tight font-extrabold text-white sm:mt-0.5 sm:text-lg">
                {isBossVein ? `Overcharged ${material.name}` : material.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onNextNode}
              className="crystal-btn crystal-btn-blue flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-white sm:min-h-[38px] sm:gap-1.5 sm:rounded-xl sm:px-2.5 sm:py-1 sm:text-xs"
              title="Find another vein in this zone"
            >
              <RefreshCw className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span>New Vein</span>
            </button>
          </div>

          <div className="mt-1 sm:mt-1.5">
            <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px] sm:mb-1 sm:text-[11px]">
              <span className="font-mono-num font-bold whitespace-nowrap text-white">
                HP {formatNum(currentHp)}/{formatNum(maxHp)} · {stage}/5
              </span>
              <span className="font-mono-num truncate text-amber-200">
                +{formatNum(Math.round(material.basePoints * env.difficultyMult * lootMult))} Pts · +
                {formatNum(
                  Math.max(
                    1,
                    Math.round(material.baseShards * env.shardMult * stats.shardMultiplier * lootMult)
                  )
                )}{' '}
                Shards
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full border border-slate-950 bg-slate-950/90 sm:h-2.5">
              <div
                className="h-full rounded-full transition-[width] duration-150 ease-out"
                style={{
                  width: `${hpPct}%`,
                  background: isBossVein
                    ? 'linear-gradient(180deg, #fda4af 0%, #e11d48 55%, #9f1239 100%)'
                    : hpPct > 50
                    ? 'linear-gradient(180deg, #7dd3fc 0%, #0284c7 60%, #0369a1 100%)'
                    : hpPct > 25
                    ? 'linear-gradient(180deg, #fde047 0%, #f59e0b 60%, #b45309 100%)'
                    : 'linear-gradient(180deg, #fda4af 0%, #e11d48 60%, #9f1239 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
