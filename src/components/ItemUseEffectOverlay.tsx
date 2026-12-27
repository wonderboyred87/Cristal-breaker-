import React, { useEffect, useMemo, useState } from 'react';
import { ItemId } from '../types/game';
import { ITEM_BY_ID } from '../data/items';
import { buildItemEffectParticles, ITEM_EFFECT_DEFS } from '../data/itemEffects';
import { resolveAssetUrl } from '../utils/assetUrl';

interface EffectCenter {
  xPct: number;
  yPct: number;
}

const DEFAULT_EFFECT_CENTER: EffectCenter = { xPct: 50, yPct: 41 };

function measureRockCenterPct(): EffectCenter {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return DEFAULT_EFFECT_CENTER;
  }
  const rock = document.querySelector('[data-tutorial-target="rock"]');
  if (!rock) return DEFAULT_EFFECT_CENTER;
  const rect = rock.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0 || window.innerWidth <= 0 || window.innerHeight <= 0) {
    return DEFAULT_EFFECT_CENTER;
  }
  const rawX = ((rect.left + rect.width / 2) / window.innerWidth) * 100;
  const rawY = ((rect.top + rect.height / 2) / window.innerHeight) * 100;
  return {
    xPct: Math.max(20, Math.min(80, rawX)),
    yPct: Math.max(22, Math.min(68, rawY)),
  };
}

export interface ActiveItemEffect {
  id: number;
  itemId: ItemId;
  nonce: number;
}

interface ItemUseEffectOverlayProps {
  effects: ActiveItemEffect[];
}

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

const OVERDRIVE_BOLTS = [
  'M200,200 L165,135 L188,125 L138,48',
  'M200,200 L248,142 L226,130 L278,52',
  'M200,200 L122,188 L112,212 L34,195',
  'M200,200 L276,208 L286,184 L366,204',
  'M200,200 L156,262 L176,274 L132,348',
  'M200,200 L246,258 L228,274 L276,348',
];

const SingleItemEffectLayer: React.FC<{
  effect: ActiveItemEffect;
  center: EffectCenter;
}> = ({ effect, center }) => {
  const def = ITEM_EFFECT_DEFS[effect.itemId];
  const item = ITEM_BY_ID[effect.itemId];
  const particles = useMemo(
    () => buildItemEffectParticles(effect.itemId, effect.nonce),
    [effect.itemId, effect.nonce]
  );

  return (
    <div
      data-item-effect={def.kind}
      data-item-id={effect.itemId}
      data-center-x={center.xPct.toFixed(2)}
      data-center-y={center.yPct.toFixed(2)}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[75] overflow-clip"
    >
      {/* Full-viewport tint flash centered directly on the rock */}
      <div
        className="item-fx-flash absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${center.xPct}% ${center.yPct}%, ${def.arenaFlashRgba} 0%, transparent 72%)`,
          animationDuration: `${Math.min(1300, def.overlayDurationMs)}ms`,
        }}
      />

      {/* Edge energy vignette for dramatic items */}
      {(def.kind === 'fury_overdrive' ||
        def.kind === 'silence_wave' ||
        def.kind === 'aegis_ward' ||
        def.kind === 'chrono_vortex') && (
        <div
          className="item-fx-vignette absolute inset-0"
          style={{
            boxShadow: `inset 0 0 120px ${def.primaryColor}, inset 0 0 42px ${def.secondaryColor}`,
            animationDuration: `${def.overlayDurationMs}ms`,
          }}
        />
      )}

      {/* Bespoke Centerpiece Animation anchored precisely on the rock center */}
      <div
        data-item-effect-center="true"
        className="absolute flex items-center justify-center"
        style={{
          left: `${center.xPct}%`,
          top: `${center.yPct}%`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* 1. VELVET PICK PADDING — Soft silky cyan cushion waves & woven veil */}
        {def.kind === 'velvet_cushion' && (
          <div className="relative flex h-[340px] w-[340px] items-center justify-center sm:h-[440px] sm:w-[440px]">
            {[0, 1, 2].map((r) => (
              <div
                key={r}
                className="item-fx-cushion absolute rounded-full border-[5px] border-sky-200/80 bg-sky-400/10"
                style={{
                  width: `${170 + r * 72}px`,
                  height: `${170 + r * 72}px`,
                  boxShadow: `0 0 36px ${def.primaryColor}`,
                  animationDelay: `${r * 130}ms`,
                }}
              />
            ))}
            <svg viewBox="0 0 240 240" className="item-fx-spin-slow absolute h-56 w-56 opacity-90 sm:h-72 sm:w-72">
              <circle
                cx="120"
                cy="120"
                r="92"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="3"
                strokeDasharray="16 12"
              />
              <circle
                cx="120"
                cy="120"
                r="70"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeDasharray="8 10"
              />
            </svg>
          </div>
        )}

        {/* 2. ECHO SILENCE TONIC — Concentric sonar cancellation rings & horizontal hush sweep */}
        {def.kind === 'silence_wave' && (
          <div className="relative flex h-[360px] w-[360px] items-center justify-center sm:h-[480px] sm:w-[480px]">
            {[0, 1, 2, 3].map((r) => (
              <div
                key={r}
                className="item-fx-sonar absolute rounded-full border-[3px] border-teal-200"
                style={{
                  width: '120px',
                  height: '120px',
                  boxShadow: `0 0 28px ${def.primaryColor}, inset 0 0 18px ${def.primaryColor}`,
                  animationDelay: `${r * 180}ms`,
                }}
              />
            ))}
            <div
              className="item-fx-hush-bar absolute h-1.5 w-[90vw] max-w-3xl rounded-full bg-gradient-to-r from-transparent via-teal-200 to-transparent"
              style={{ boxShadow: '0 0 24px #2dd4bf' }}
            />
          </div>
        )}

        {/* 3. CHRONO SANDGLASS — Spinning golden clockwork dial, ticks & rushing hands */}
        {def.kind === 'chrono_vortex' && (
          <div className="relative flex h-[360px] w-[360px] items-center justify-center sm:h-[460px] sm:w-[460px]">
            <svg
              viewBox="0 0 320 320"
              className="item-fx-clock-ring absolute h-72 w-72 sm:h-96 sm:w-96"
            >
              <circle
                cx="160"
                cy="160"
                r="134"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="4"
                strokeDasharray="18 8"
                opacity="0.92"
              />
              <circle
                cx="160"
                cy="160"
                r="108"
                fill="rgba(251,191,36,0.08)"
                stroke="#fef3c7"
                strokeWidth="2.5"
              />
              {CLOCK_TICKS.map((deg) => (
                <line
                  key={deg}
                  x1="160"
                  y1="34"
                  x2="160"
                  y2={deg % 90 === 0 ? '58' : '48'}
                  stroke={deg % 90 === 0 ? '#fffbeb' : '#fbbf24'}
                  strokeWidth={deg % 90 === 0 ? '4.5' : '2.5'}
                  strokeLinecap="round"
                  transform={`rotate(${deg} 160 160)`}
                />
              ))}
              {/* Fast clock hands */}
              <line
                x1="160"
                y1="160"
                x2="160"
                y2="68"
                stroke="#fffbeb"
                strokeWidth="5"
                strokeLinecap="round"
                className="item-fx-hand-fast"
                style={{ transformOrigin: '160px 160px' }}
              />
              <line
                x1="160"
                y1="160"
                x2="218"
                y2="160"
                stroke="#f59e0b"
                strokeWidth="6"
                strokeLinecap="round"
                className="item-fx-hand-slow"
                style={{ transformOrigin: '160px 160px' }}
              />
              <circle cx="160" cy="160" r="8" fill="#fef3c7" stroke="#b45309" strokeWidth="3" />
            </svg>
          </div>
        )}

        {/* 4. FURY CRYSTAL BREW — Explosive crimson shock rings & crackling jagged lightning */}
        {def.kind === 'fury_overdrive' && (
          <div className="relative flex h-[380px] w-[380px] items-center justify-center sm:h-[480px] sm:w-[480px]">
            {[0, 1].map((r) => (
              <div
                key={r}
                className="item-fx-fury-ring absolute rounded-full border-[6px]"
                style={{
                  width: '130px',
                  height: '130px',
                  borderColor: r === 0 ? '#fde047' : '#f43f5e',
                  boxShadow: `0 0 42px #f43f5e, inset 0 0 28px #fb923c`,
                  animationDelay: `${r * 140}ms`,
                }}
              />
            ))}
            <svg viewBox="0 0 400 400" className="item-fx-bolt-burst absolute h-80 w-80 sm:h-[440px] sm:w-[440px]">
              {OVERDRIVE_BOLTS.map((d, i) => (
                <g key={i}>
                  <path
                    d={d}
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.7"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ))}
            </svg>
          </div>
        )}

        {/* 5. PROSPECTOR'S PRISM — Rotating rainbow prism refraction rays & radiant star halo */}
        {def.kind === 'fortune_prism' && (
          <div className="relative flex h-[440px] w-[440px] items-center justify-center sm:h-[580px] sm:w-[580px]">
            <div
              className="item-fx-prism-rays absolute h-[110vmax] w-[110vmax] rounded-full mix-blend-screen"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(52,211,153,0.48) 18deg, transparent 40deg, rgba(56,189,248,0.46) 66deg, transparent 92deg, rgba(251,191,36,0.52) 124deg, transparent 152deg, rgba(192,132,252,0.48) 190deg, transparent 220deg, rgba(251,113,133,0.44) 260deg, transparent 294deg, rgba(52,211,153,0.44) 330deg, transparent 360deg)',
              }}
            />
            <div
              className="item-fx-sonar absolute h-40 w-40 rounded-full border-4 border-emerald-200"
              style={{
                boxShadow: '0 0 46px #34d399, 0 0 92px #fbbf24',
              }}
            />
            <svg viewBox="0 0 240 240" className="item-fx-spin-slow absolute h-56 w-56 opacity-95 sm:h-72 sm:w-72">
              <path
                d="M120 12 L140 94 L228 120 L140 146 L120 228 L100 146 L12 120 L100 94 Z"
                fill="rgba(254,240,138,0.28)"
                stroke="#fef08a"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path
                d="M120 44 L134 106 L196 120 L134 134 L120 196 L106 134 L44 120 L106 106 Z"
                fill="rgba(52,211,153,0.26)"
                stroke="#6ee7b7"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}

        {/* 6. AEGIS SHADOW WARD — Locking hexagonal amethyst rune barrier shield */}
        {def.kind === 'aegis_ward' && (
          <div className="relative flex h-[360px] w-[360px] items-center justify-center sm:h-[460px] sm:w-[460px]">
            <svg
              viewBox="0 0 320 320"
              className="item-fx-ward-shield absolute h-72 w-72 sm:h-96 sm:w-96"
            >
              <polygon
                points="160,22 276,88 276,232 160,298 44,232 44,88"
                fill="rgba(168,85,247,0.18)"
                stroke="#f5d0fe"
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <polygon
                points="160,48 252,102 252,218 160,272 68,218 68,102"
                fill="none"
                stroke="#c084fc"
                strokeWidth="3.5"
                strokeDasharray="18 10"
                strokeLinejoin="round"
              />
              <circle
                cx="160"
                cy="160"
                r="64"
                fill="rgba(192,132,252,0.16)"
                stroke="#e879f9"
                strokeWidth="3"
              />
              {/* Inner crest centered at (160, 160) */}
              <path
                d="M160,113 L194,131 L190,173 L160,207 L130,173 L126,131 Z"
                fill="rgba(245,208,254,0.32)"
                stroke="#fdf4ff"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Unique Per-Item Particles centered relative to the rock */}
      {particles.map((p) => {
        const styleVars = {
          left: `calc(${center.xPct}% + ${p.leftPct - 50}%)`,
          top: `calc(${center.yPct}% + ${p.topPct - 50}%)`,
          width: `${p.sizePx}px`,
          height:
            p.shape === 'feather'
              ? `${Math.round(p.sizePx * 1.9)}px`
              : p.shape === 'ember'
              ? `${Math.round(p.sizePx * 1.45)}px`
              : `${p.sizePx}px`,
          '--item-dx': `${p.dxPx}px`,
          '--item-dy': `${p.dyPx}px`,
          '--item-rot': `${p.rotationDeg}deg`,
          animationDelay: `${p.delayMs}ms`,
          animationDuration: `${p.durationMs}ms`,
          color: p.color,
        } as React.CSSProperties;

        if (p.shape === 'bubble') {
          return (
            <span
              key={p.id}
              style={{
                ...styleVars,
                borderColor: p.color,
                boxShadow: `0 0 12px ${p.color}, inset 0 0 8px rgba(255,255,255,0.65)`,
              }}
              className="item-fx-particle absolute rounded-full border-2 bg-teal-200/20"
            />
          );
        }

        if (p.shape === 'diamond') {
          return (
            <span
              key={p.id}
              style={styleVars}
              className="item-fx-particle absolute flex items-center justify-center"
            >
              <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_0_8px_currentColor]">
                <path
                  d="M12 1 L15 9 L23 12 L15 15 L12 23 L9 15 L1 12 L9 9 Z"
                  fill="currentColor"
                />
              </svg>
            </span>
          );
        }

        if (p.shape === 'rune') {
          return (
            <span
              key={p.id}
              style={styleVars}
              className="item-fx-particle absolute flex items-center justify-center"
            >
              <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_0_9px_currentColor]">
                <polygon
                  points="12,2 21,7 21,17 12,22 3,17 3,7"
                  fill="currentColor"
                  fillOpacity="0.45"
                  stroke="#fdf4ff"
                  strokeWidth="2"
                />
              </svg>
            </span>
          );
        }

        if (p.shape === 'feather') {
          return (
            <span
              key={p.id}
              style={{
                ...styleVars,
                background: `linear-gradient(135deg, #ffffff 0%, ${p.color} 60%, transparent 100%)`,
                boxShadow: `0 0 10px ${p.color}`,
              }}
              className="item-fx-particle absolute rounded-[70%_30%_70%_30%]"
            />
          );
        }

        if (p.shape === 'ember') {
          return (
            <span
              key={p.id}
              style={{
                ...styleVars,
                background: `radial-gradient(circle at 50% 65%, #fff7ed 0%, ${p.color} 62%, transparent 100%)`,
                boxShadow: `0 0 14px ${p.color}`,
              }}
              className="item-fx-particle absolute rounded-[50%_50%_50%_50%/70%_70%_30%_30%]"
            />
          );
        }

        // Golden Chrono Sand grain
        return (
          <span
            key={p.id}
            style={{
              ...styleVars,
              backgroundColor: p.color,
              boxShadow: `0 0 10px ${p.color}`,
            }}
            className="item-fx-particle absolute rotate-45 rounded-[2px]"
          />
        );
      })}

      {/* Floating Crest Callout */}
      <div className="absolute inset-x-0 top-[13%] flex justify-center px-4 sm:top-[15%]">
        <div
          className="item-fx-callout flex items-center gap-3 rounded-2xl border-2 bg-slate-950/88 px-4 py-2.5 shadow-2xl backdrop-blur-md sm:px-5 sm:py-3"
          style={{
            borderColor: def.primaryColor,
            boxShadow: `0 0 38px ${def.arenaFlashRgba}, 0 12px 30px rgba(2,6,23,0.75)`,
            animationDuration: `${def.overlayDurationMs}ms`,
          }}
        >
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-slate-900/90 p-1 sm:h-12 sm:w-12"
            style={{ borderColor: def.secondaryColor, boxShadow: `0 0 16px ${def.primaryColor}` }}
          >
            <img src={resolveAssetUrl(item.sprite)} alt="" className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0 text-left">
            <div
              className="font-display text-sm font-black tracking-wide uppercase sm:text-lg"
              style={{ color: def.secondaryColor }}
            >
              {def.callout}
            </div>
            <div className="text-[11px] font-bold text-slate-200 sm:text-xs">{def.subline}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ItemUseEffectOverlay: React.FC<ItemUseEffectOverlayProps> = ({ effects }) => {
  const [center, setCenter] = useState<EffectCenter>(() => measureRockCenterPct());

  useEffect(() => {
    if (effects.length === 0) return;
    const syncCenter = () => setCenter(measureRockCenterPct());
    syncCenter();
    window.addEventListener('resize', syncCenter);
    return () => {
      window.removeEventListener('resize', syncCenter);
    };
  }, [effects.length, effects[effects.length - 1]?.id]);

  if (effects.length === 0) return null;

  return (
    <>
      <style>{`
        @keyframes itemFxFlash {
          0% { opacity: 0; }
          14% { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes itemFxVignette {
          0% { opacity: 0; }
          16% { opacity: 0.92; }
          65% { opacity: 0.4; }
          100% { opacity: 0; }
        }
        @keyframes itemFxCushion {
          0% { transform: scale(0.45); opacity: 0; }
          25% { opacity: 0.9; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes itemFxSonar {
          0% { transform: scale(0.35); opacity: 0; }
          18% { opacity: 0.95; }
          100% { transform: scale(4.8); opacity: 0; }
        }
        @keyframes itemFxHushBar {
          0% { transform: scaleX(0.08) scaleY(3.2); opacity: 0; }
          22% { transform: scaleX(1) scaleY(1.2); opacity: 1; }
          100% { transform: scaleX(1.35) scaleY(0.1); opacity: 0; }
        }
        @keyframes itemFxClockRing {
          0% { transform: scale(0.35) rotate(-90deg); opacity: 0; }
          22% { transform: scale(1.02) rotate(25deg); opacity: 1; }
          80% { transform: scale(1.12) rotate(190deg); opacity: 0.78; }
          100% { transform: scale(1.32) rotate(260deg); opacity: 0; }
        }
        @keyframes itemFxHandSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(1080deg); }
        }
        @keyframes itemFxHandSlow {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(240deg); }
        }
        @keyframes itemFxFuryRing {
          0% { transform: scale(0.3); opacity: 0; }
          16% { opacity: 1; }
          100% { transform: scale(4.2); opacity: 0; }
        }
        @keyframes itemFxBoltBurst {
          0% { transform: scale(0.4) rotate(-8deg); opacity: 0; }
          14% { transform: scale(1.06) rotate(4deg); opacity: 1; }
          32% { transform: scale(1.1) rotate(-3deg); opacity: 0.4; }
          48% { transform: scale(1.16) rotate(5deg); opacity: 0.95; }
          100% { transform: scale(1.35) rotate(8deg); opacity: 0; }
        }
        @keyframes itemFxPrismRays {
          0% { transform: scale(0.35) rotate(0deg); opacity: 0; }
          22% { opacity: 0.95; }
          100% { transform: scale(1.15) rotate(180deg); opacity: 0; }
        }
        @keyframes itemFxWardShield {
          0% { transform: scale(1.65) rotate(-18deg); opacity: 0; }
          26% { transform: scale(0.96) rotate(0deg); opacity: 1; }
          72% { transform: scale(1.03) rotate(0deg); opacity: 0.92; }
          100% { transform: scale(1.18) rotate(0deg); opacity: 0; }
        }
        @keyframes itemFxParticleMove {
          0% { transform: translate(-50%, -50%) translate3d(0, 0, 0) scale(0.3) rotate(0deg); opacity: 0; }
          16% { opacity: 1; }
          80% { opacity: 0.88; }
          100% { transform: translate(-50%, -50%) translate3d(var(--item-dx), var(--item-dy), 0) scale(0.65) rotate(var(--item-rot)); opacity: 0; }
        }
        @keyframes itemFxCallout {
          0% { transform: translateY(20px) scale(0.84); opacity: 0; }
          14% { transform: translateY(0) scale(1.03); opacity: 1; }
          24% { transform: translateY(0) scale(1); opacity: 1; }
          78% { transform: translateY(-4px) scale(1); opacity: 1; }
          100% { transform: translateY(-18px) scale(0.94); opacity: 0; }
        }
        .item-fx-flash { animation: itemFxFlash 1.2s ease-out forwards; }
        .item-fx-vignette { animation: itemFxVignette 1.9s ease-out forwards; }
        .item-fx-cushion { animation: itemFxCushion 1.25s ease-out forwards; opacity: 0; }
        .item-fx-spin-slow { animation: itemFxPrismRays 1.65s ease-out forwards; }
        .item-fx-sonar { animation: itemFxSonar 1.15s cubic-bezier(0.16,1,0.3,1) forwards; opacity: 0; }
        .item-fx-hush-bar { animation: itemFxHushBar 1.1s ease-out forwards; }
        .item-fx-clock-ring { animation: itemFxClockRing 1.75s cubic-bezier(0.22,1,0.36,1) forwards; }
        .item-fx-hand-fast { animation: itemFxHandSpin 1.65s cubic-bezier(0.22,1,0.36,1) forwards; }
        .item-fx-hand-slow { animation: itemFxHandSlow 1.65s ease-out forwards; }
        .item-fx-fury-ring { animation: itemFxFuryRing 1.05s cubic-bezier(0.16,1,0.3,1) forwards; opacity: 0; }
        .item-fx-bolt-burst { animation: itemFxBoltBurst 1.15s ease-out forwards; }
        .item-fx-prism-rays { animation: itemFxPrismRays 1.9s ease-out forwards; }
        .item-fx-ward-shield { animation: itemFxWardShield 1.8s cubic-bezier(0.22,1,0.36,1) forwards; }
        .item-fx-particle { animation: itemFxParticleMove 1.2s cubic-bezier(0.16,1,0.3,1) forwards; opacity: 0; }
        .item-fx-callout { animation: itemFxCallout 1.85s cubic-bezier(0.16,1,0.3,1) forwards; }
        @media (prefers-reduced-motion: reduce) {
          .item-fx-flash, .item-fx-vignette, .item-fx-cushion, .item-fx-spin-slow,
          .item-fx-sonar, .item-fx-hush-bar, .item-fx-clock-ring, .item-fx-hand-fast,
          .item-fx-hand-slow, .item-fx-fury-ring, .item-fx-bolt-burst, .item-fx-prism-rays,
          .item-fx-ward-shield, .item-fx-particle {
            animation: none !important;
            opacity: 0 !important;
          }
          .item-fx-callout {
            animation-duration: 1.5s !important;
          }
        }
      `}</style>
      {effects.map((fx) => (
        <SingleItemEffectLayer key={fx.id} effect={fx} center={center} />
      ))}
    </>
  );
};
