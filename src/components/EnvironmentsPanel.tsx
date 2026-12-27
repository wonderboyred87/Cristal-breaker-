import React from 'react';
import { Check, Lock, MapPin, Unlock } from 'lucide-react';
import { GameState } from '../types/game';
import { ENVIRONMENTS } from '../data/environments';
import { MATERIAL_BY_ID } from '../data/materials';
import { resolveAssetUrl } from '../utils/assetUrl';
import { formatNum } from '../utils/format';
import { RARITY_RANK } from '../utils/gameLogic';
import { Rarity } from '../types/game';

const RARITY_BADGE_STYLE: Record<Rarity, string> = {
  Common: 'border-slate-400/50 bg-slate-900/85 text-slate-200',
  Uncommon: 'border-emerald-400/50 bg-emerald-950/85 text-emerald-200',
  Rare: 'border-sky-400/60 bg-sky-950/85 text-sky-200',
  Epic: 'border-violet-400/60 bg-violet-950/85 text-violet-200',
  Legendary: 'border-amber-400/60 bg-amber-950/85 text-amber-200',
  Mythic: 'border-rose-400/60 bg-rose-950/85 text-rose-200',
  Secret: 'border-fuchsia-400/70 bg-fuchsia-950/85 text-fuchsia-200',
};

interface EnvironmentsPanelProps {
  state: GameState;
  onSelectEnvironment: (envId: string) => void;
  onUnlockEnvironment: (envId: string) => void;
}

export const EnvironmentsPanel: React.FC<EnvironmentsPanelProps> = ({
  state,
  onSelectEnvironment,
  onUnlockEnvironment,
}) => {
  return (
    <div className="mx-auto w-full max-w-6xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <img src={resolveAssetUrl('/assets/game/ui/compass.png')} alt="" className="h-11 w-12 object-contain" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Mining Realms
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Unlock ten distinct worlds with richer shard yields, tougher veins, and exotic materials.
            </p>
          </div>
        </div>
        <div className="crystal-hud-bar rounded-xl px-3.5 py-2 font-mono-num text-sm font-extrabold text-amber-300">
          {state.unlockedEnvironments.length} / {ENVIRONMENTS.length} Unlocked
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {ENVIRONMENTS.map((env) => {
          const unlocked = state.unlockedEnvironments.includes(env.id);
          const active = state.currentEnvironmentId === env.id;
          const prevEnv = ENVIRONMENTS.find((e) => e.order === env.order - 1);
          const prevUnlocked = !prevEnv || state.unlockedEnvironments.includes(prevEnv.id);
          const meetsBroken = state.totalMaterialsBroken >= env.unlockReqBroken;
          const meetsPoints = state.points >= env.unlockCostPoints;
          const canUnlock = !unlocked && prevUnlocked && meetsBroken && meetsPoints;

          const resolvedMaterials = env.materials
            .map((m) => MATERIAL_BY_ID[m.materialId])
            .filter(Boolean);
          const featuredMaterials = resolvedMaterials.slice(-4);
          const maxRarity = resolvedMaterials.reduce<Rarity>(
            (best, mat) => (RARITY_RANK[mat.rarity] > RARITY_RANK[best] ? mat.rarity : best),
            'Common'
          );

          return (
            <div
              key={env.id}
              className={`overflow-hidden rounded-2xl transition ${
                active ? 'crystal-panel-active' : 'crystal-panel'
              }`}
            >
              {/* Panoramic Preview Banner */}
              <div className="relative h-36 w-full overflow-hidden bg-slate-950">
                <img
                  src={resolveAssetUrl(env.background)}
                  alt={env.name}
                  className={`h-full w-full object-cover transition duration-300 ${
                    unlocked ? 'opacity-95' : 'opacity-40 grayscale'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                <div className="absolute right-4 bottom-3 left-4 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono-num text-[11px] font-extrabold text-sky-300">
                      Zone {env.order} · {env.shardMult}x Shards · +{env.rareBonusPct}% Rare Luck
                    </div>
                    <h2 className="font-display truncate text-lg font-extrabold text-white">
                      {env.name}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-black tracking-wide uppercase backdrop-blur-sm ${RARITY_BADGE_STYLE[maxRarity]}`}
                  >
                    Up to {maxRarity}
                  </span>
                </div>
              </div>

              {/* Details & Unlock/Travel */}
              <div className="p-4">
                <p className="text-xs text-slate-300">{env.subtitle}</p>

                {/* Featured Materials */}
                <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                  {featuredMaterials.map((mat) => (
                    <div
                      key={mat.id}
                      className="crystal-hud-bar flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1"
                    >
                      <img
                        src={resolveAssetUrl(mat.sprite)}
                        alt={mat.name}
                        className="h-5 w-5 object-contain"
                        style={mat.tint ? { filter: mat.tint } : undefined}
                      />
                      <span className="text-[11px] font-semibold text-slate-100">
                        {mat.name}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={active}
                      onClick={() => onSelectEnvironment(env.id)}
                      className={`crystal-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold ${
                        active
                          ? 'crystal-btn-slate cursor-default text-sky-300'
                          : 'crystal-btn-blue text-white'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Currently Mining Here</span>
                        </>
                      ) : (
                        <>
                          <MapPin className="h-4 w-4" />
                          <span>Travel to Zone</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-num text-xs font-bold">
                        <span className={meetsPoints ? 'text-emerald-300' : 'text-amber-300'}>
                          Cost: {formatNum(env.unlockCostPoints)} Pts
                        </span>
                        <span className={meetsBroken ? 'text-emerald-300' : 'text-slate-300'}>
                          Requires {formatNum(state.totalMaterialsBroken)}/{env.unlockReqBroken} Broken
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!canUnlock}
                        onClick={() => onUnlockEnvironment(env.id)}
                        className={`crystal-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold ${
                          canUnlock
                            ? 'crystal-btn-gold'
                            : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
                        }`}
                      >
                        {canUnlock ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                        <span>
                          {!prevUnlocked
                            ? `Unlock ${prevEnv?.name} First`
                            : canUnlock
                            ? `Unlock Zone (${formatNum(env.unlockCostPoints)} Pts)`
                            : 'Requirements Not Met'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
