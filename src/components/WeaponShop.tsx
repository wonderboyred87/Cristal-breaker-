import React from 'react';
import { Check, Flame, ArrowUp, Lock } from 'lucide-react';
import { GameState } from '../types/game';
import { WEAPONS } from '../data/weapons';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  formatNum,
  getWeaponDamageAtLevel,
  getWeaponUpgradeCost,
  RARITY_STYLE,
} from '../utils/format';

interface WeaponShopProps {
  state: GameState;
  onBuyWeapon: (weaponId: string) => void;
  onEquipWeapon: (weaponId: string) => void;
  onUpgradeWeapon: (weaponId: string) => void;
  onOpenForge: () => void;
}

export const WeaponShop: React.FC<WeaponShopProps> = ({
  state,
  onBuyWeapon,
  onEquipWeapon,
  onUpgradeWeapon,
  onOpenForge,
}) => {
  return (
    <div className="mx-auto w-full max-w-6xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <img src={resolveAssetUrl('/assets/game/ui/btn_shop.png')} alt="" className="h-11 w-14 object-contain" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Weapon Arsenal
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Buy, upgrade, and equip mining tools. Mythic relics are crafted in the Crystal Forge.
            </p>
          </div>
        </div>
        <div className="crystal-hud-bar rounded-xl px-3.5 py-2 font-mono-num text-sm font-extrabold text-amber-300">
          {formatNum(state.points)} Pts
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {WEAPONS.map((weapon) => {
          const owned = state.ownedWeapons[weapon.id];
          const isEquipped = state.equippedWeaponId === weapon.id;
          const level = owned?.level ?? 1;
          const isMax = level >= weapon.maxLevel;
          const currentDmg = getWeaponDamageAtLevel(weapon, level);
          const nextDmg = getWeaponDamageAtLevel(weapon, level + 1);
          const upgradeCost = getWeaponUpgradeCost(weapon, level);
          const canBuy = !owned && !weapon.forgeOnly && state.points >= weapon.cost;
          const canUpgrade = Boolean(owned) && !isMax && state.points >= upgradeCost;
          const rarityStyle = RARITY_STYLE[weapon.rarity];

          return (
            <div
              key={weapon.id}
              className={`flex flex-col justify-between rounded-2xl p-4 transition ${
                isEquipped ? 'crystal-panel-active' : 'crystal-panel'
              }`}
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="crystal-hud-bar flex h-20 w-20 shrink-0 items-center justify-center rounded-xl p-2">
                    <img
                      src={resolveAssetUrl(weapon.sprite)}
                      alt={weapon.name}
                      className="h-full w-full object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-bold ${rarityStyle.text}`}>
                        {rarityStyle.symbol} {weapon.rarity}
                      </span>
                      {owned && (
                        <span className="font-mono-num font-bold text-sky-200">
                          Lv.{level}/{weapon.maxLevel}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display mt-0.5 text-lg leading-snug font-extrabold text-white">
                      {weapon.name}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {weapon.specialDesc}
                    </p>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="mt-4 grid grid-cols-4 gap-1.5 border-y border-slate-700/70 py-2.5 text-center sm:gap-2">
                  <div>
                    <div className="text-[10px] font-semibold text-slate-400">Damage</div>
                    <div className="font-mono-num text-xs font-extrabold text-amber-300">
                      {formatNum(currentDmg)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-400">Speed</div>
                    <div className="font-mono-num text-xs font-extrabold text-sky-300">
                      {weapon.attackSpeed}/s
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-400">Crit</div>
                    <div className="font-mono-num text-xs font-extrabold text-rose-300">
                      +{weapon.critChanceBonus}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-400">Shards</div>
                    <div className="font-mono-num text-xs font-extrabold text-emerald-300">
                      +{Math.round(weapon.shardBonusMultiplier * 100)}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {owned ? (
                  <>
                    <button
                      type="button"
                      disabled={isEquipped}
                      onClick={() => onEquipWeapon(weapon.id)}
                      className={`crystal-btn flex min-h-[44px] min-w-[110px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap ${
                        isEquipped
                          ? 'crystal-btn-slate cursor-default text-sky-300'
                          : 'crystal-btn-blue text-white'
                      }`}
                    >
                      {isEquipped && <Check className="h-4 w-4 shrink-0" />}
                      <span>{isEquipped ? 'Equipped' : 'Equip'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={!canUpgrade || isMax}
                      onClick={() => onUpgradeWeapon(weapon.id)}
                      className={`crystal-btn flex min-h-[44px] min-w-[130px] flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap ${
                        isMax
                          ? 'crystal-btn-slate cursor-default text-slate-400'
                          : canUpgrade
                          ? 'crystal-btn-green text-white'
                          : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
                      }`}
                    >
                      {isMax ? (
                        <span>Max Level</span>
                      ) : (
                        <>
                          <ArrowUp className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            +{formatNum(nextDmg - currentDmg)} ({formatNum(upgradeCost)})
                          </span>
                        </>
                      )}
                    </button>
                  </>
                ) : weapon.forgeOnly ? (
                  <button
                    type="button"
                    onClick={onOpenForge}
                    className="crystal-btn crystal-btn-purple flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
                  >
                    <Flame className="h-4 w-4" />
                    <span>Craft in Crystal Forge</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuyWeapon(weapon.id)}
                    className={`crystal-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold ${
                      canBuy
                        ? 'crystal-btn-gold'
                        : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-75'
                    }`}
                  >
                    {!canBuy && <Lock className="h-3.5 w-3.5" />}
                    <span>Buy for {formatNum(weapon.cost)} Points</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
