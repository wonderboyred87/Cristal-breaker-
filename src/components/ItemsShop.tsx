import React from 'react';
import { Check, Lock, Shield, Sparkles, Timer } from 'lucide-react';
import { GameState, ItemId } from '../types/game';
import { ITEMS } from '../data/items';
import { formatNum, RARITY_STYLE } from '../utils/format';
import { resolveAssetUrl } from '../utils/assetUrl';

interface ItemsShopProps {
  state: GameState;
  nowMs: number;
  onBuyItem: (itemId: ItemId, qty: number) => void;
  onUseItem: (itemId: ItemId) => void;
}

export const ItemsShop: React.FC<ItemsShopProps> = ({
  state,
  nowMs,
  onBuyItem,
  onUseItem,
}) => {
  return (
    <div className="mx-auto w-full max-w-6xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <img
            src={resolveAssetUrl('/assets/game/items/velvet_padding.png')}
            alt=""
            className="h-12 w-12 object-contain"
          />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Expedition Supply Shop
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Stock up on noise-dampening padding, rest-time boosters, and mining tonics—or find them dropping from broken veins.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono-num text-sm font-extrabold">
          <span className="crystal-hud-bar rounded-xl px-3 py-1.5 text-amber-300">
            {formatNum(state.points)} Pts
          </span>
          <span className="crystal-hud-bar rounded-xl px-3 py-1.5 text-sky-300">
            {formatNum(state.shards)} Shards
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => {
          const owned = state.itemInventory?.[item.id] ?? 0;
          const balance = item.currency === 'points' ? state.points : state.shards;
          const canBuy1 = balance >= item.cost;
          const cost3 = item.cost * 3;
          const canBuy3 = balance >= cost3;
          const rarityStyle = RARITY_STYLE[item.rarity];
          const buffEnd = state.activeBuffs?.[item.id] ?? 0;
          const activeSecLeft = buffEnd > nowMs ? Math.ceil((buffEnd - nowMs) / 1000) : 0;
          const isWardActive = item.id === 'guardian_ward' && state.wardArmed;
          const isActive = activeSecLeft > 0 || isWardActive;

          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl p-4 transition ${
                isActive ? 'crystal-panel-active' : 'crystal-panel'
              }`}
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="crystal-hud-bar relative flex h-20 w-20 shrink-0 items-center justify-center rounded-xl p-2">
                    <img
                      src={resolveAssetUrl(item.sprite)}
                      alt={item.name}
                      className="h-full w-full object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-bold ${rarityStyle.text}`}>
                        {rarityStyle.symbol} {item.category}
                      </span>
                      <span className="font-mono-num font-bold text-slate-200">
                        Owned: <span className="text-white">{owned}</span>
                      </span>
                    </div>
                    <h2 className="font-display mt-0.5 text-lg leading-snug font-extrabold text-white">
                      {item.name}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2 border-y border-slate-700/70 py-2 text-xs">
                  <span className="font-semibold text-emerald-300">{item.effectSummary}</span>
                  {isWardActive ? (
                    <span className="inline-flex shrink-0 items-center gap-1 font-bold text-violet-300">
                      <Shield className="h-3.5 w-3.5" />
                      Armed
                    </span>
                  ) : activeSecLeft > 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono-num font-bold text-sky-300">
                      <Timer className="h-3.5 w-3.5" />
                      {activeSecLeft}s
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!canBuy1}
                  onClick={() => onBuyItem(item.id, 1)}
                  className={`crystal-btn flex min-h-[42px] min-w-[120px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap ${
                    canBuy1
                      ? item.currency === 'points'
                        ? 'crystal-btn-gold'
                        : 'crystal-btn-blue text-white'
                      : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
                  }`}
                >
                  {!canBuy1 && <Lock className="h-3.5 w-3.5 shrink-0" />}
                  <span className="font-mono-num">
                    Buy 1 · {formatNum(item.cost)} {item.currency === 'points' ? 'Pts' : 'Shards'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!canBuy3}
                  onClick={() => onBuyItem(item.id, 3)}
                  className={`crystal-btn flex min-h-[42px] items-center justify-center rounded-xl px-3 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap ${
                    canBuy3
                      ? 'crystal-btn-green text-white'
                      : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-65'
                  }`}
                  title={`Buy 3 for ${formatNum(cost3)} ${item.currency === 'points' ? 'Points' : 'Shards'}`}
                >
                  x3 ({formatNum(cost3)})
                </button>

                {owned > 0 && (
                  <button
                    type="button"
                    disabled={isWardActive}
                    onClick={() => onUseItem(item.id)}
                    className={`crystal-btn flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap ${
                      isWardActive
                        ? 'crystal-btn-slate cursor-default text-violet-300'
                        : 'crystal-btn-purple text-white'
                    }`}
                  >
                    {isWardActive ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Ward Armed</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{item.id === 'guardian_ward' ? 'Arm Ward' : 'Use Now'}</span>
                      </>
                    )}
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
