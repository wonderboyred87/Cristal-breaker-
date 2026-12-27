import React from 'react';
import { ArrowUp } from 'lucide-react';
import { GameState, UpgradeKey } from '../types/game';
import { UPGRADES } from '../data/upgrades';
import { formatNum, getUpgradeCost } from '../utils/format';
import { resolveAssetUrl } from '../utils/assetUrl';

interface UpgradesPanelProps {
  state: GameState;
  onBuyUpgrade: (key: UpgradeKey) => void;
}

const UPGRADE_SPRITE: Record<UpgradeKey, string> = {
  miningPower: '/assets/game/ui/elem_earth.png',
  attackSpeed: '/assets/game/ui/elem_wind.png',
  critChance: '/assets/game/ui/elem_thunder.png',
  critDamage: '/assets/game/ui/elem_fire.png',
  shardMagnet: '/assets/game/ui/elem_water.png',
  shardBonus: '/assets/game/ui/elem_crystal.png',
  rareDiscovery: '/assets/game/ui/compass.png',
  materialLuck: '/assets/game/ui/crown_badge.png',
};

export const UpgradesPanel: React.FC<UpgradesPanelProps> = ({ state, onBuyUpgrade }) => {
  const firstAffordable =
    UPGRADES.find((u) => {
      const lv = state.upgrades[u.key] ?? 0;
      if (lv >= u.maxLevel) return false;
      const c = getUpgradeCost(u, lv);
      const bal = u.currency === 'points' ? state.points : state.shards;
      return bal >= c;
    })?.key ?? 'miningPower';

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <img src={resolveAssetUrl('/assets/game/ui/elem_thunder.png')} alt="" className="h-11 w-11 object-contain" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Miner Upgrades
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Power up your strikes, speed, critical hits, and shard luck permanently.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 font-mono-num text-sm font-extrabold">
          <span className="crystal-hud-bar rounded-xl px-3 py-1.5 text-amber-300">
            {formatNum(state.points)} Pts
          </span>
          <span className="crystal-hud-bar rounded-xl px-3 py-1.5 text-sky-300">
            {formatNum(state.shards)} Shards
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {UPGRADES.map((upg) => {
            const level = state.upgrades[upg.key] ?? 0;
            const isMax = level >= upg.maxLevel;
            const cost = getUpgradeCost(upg, level);
            const currencyBalance = upg.currency === 'points' ? state.points : state.shards;
            const canAfford = !isMax && currencyBalance >= cost;
            const currentBonus = Number((level * upg.effectPerLevel).toFixed(2));
            const nextBonus = Number(((level + 1) * upg.effectPerLevel).toFixed(2));

            return (
              <div
                key={upg.key}
                className="crystal-panel flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <div className="crystal-hud-bar flex h-14 w-14 shrink-0 items-center justify-center rounded-xl p-1.5">
                    <img
                      src={resolveAssetUrl(UPGRADE_SPRITE[upg.key])}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h2 className="font-display text-base font-extrabold text-white">
                        {upg.name}
                      </h2>
                      <span className="font-mono-num text-xs font-bold text-sky-300">
                        Lv.{level}/{upg.maxLevel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">{upg.description}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num text-xs font-bold">
                      <span className="text-emerald-300">
                        Current: +{currentBonus}
                        {upg.unit}
                      </span>
                      {!isMax && (
                        <>
                          <span aria-hidden="true" className="text-slate-500">→</span>
                          <span className="text-sky-300">
                            +{nextBonus}
                            {upg.unit}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-tutorial-target={upg.key === firstAffordable ? 'buy_upgrade_btn' : undefined}
                  disabled={!canAfford || isMax}
                  onClick={() => onBuyUpgrade(upg.key)}
                className={`crystal-btn flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold sm:min-w-[156px] ${
                  isMax
                    ? 'crystal-btn-slate cursor-default text-slate-400'
                    : canAfford
                    ? upg.currency === 'points'
                      ? 'crystal-btn-gold'
                      : 'crystal-btn-blue text-white'
                    : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
                }`}
              >
                {isMax ? (
                  <span>Maxed Out</span>
                ) : (
                  <>
                    <ArrowUp className="h-3.5 w-3.5" />
                    <span className="font-mono-num">
                      {formatNum(cost)} {upg.currency === 'points' ? 'Pts' : 'Shards'}
                    </span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
