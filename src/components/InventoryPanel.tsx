import React, { useMemo, useState } from 'react';
import { Check, Coins, ShoppingBag, Sparkles } from 'lucide-react';
import { GameState, ItemId, MaterialFamily } from '../types/game';
import { MATERIALS } from '../data/materials';
import { ITEMS } from '../data/items';
import { resolveAssetUrl } from '../utils/assetUrl';
import { formatNum, RARITY_STYLE } from '../utils/format';

interface InventoryPanelProps {
  state: GameState;
  nowMs: number;
  onSellMaterial: (materialId: string, amount: number) => void;
  onUseItem: (itemId: ItemId) => void;
  onOpenItemShop: () => void;
}

const FILTERS: ('All' | MaterialFamily)[] = ['All', 'Ordinary', 'Gemstone', 'Elemental', 'Exotic'];

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  state,
  nowMs,
  onSellMaterial,
  onUseItem,
  onOpenItemShop,
}) => {
  const [filter, setFilter] = useState<'All' | MaterialFamily>('All');

  const items = useMemo(() => {
    return MATERIALS.filter((m) => {
      const qty = state.inventory[m.id] ?? 0;
      if (qty <= 0) return false;
      return filter === 'All' || m.family === filter;
    });
  }, [state.inventory, filter]);

  const ownedUtilityItems = useMemo(
    () => ITEMS.filter((it) => (state.itemInventory?.[it.id] ?? 0) > 0),
    [state.itemInventory]
  );

  const totalCount = useMemo(
    () => Object.values(state.inventory).reduce((s, n) => s + n, 0),
    [state.inventory]
  );

  const totalUtilityCount = useMemo(
    () =>
      Object.values(state.itemInventory ?? {}).reduce(
        (sum: number, n) => sum + (Number(n) || 0),
        0
      ),
    [state.itemInventory]
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <img src={resolveAssetUrl('/assets/game/ui/chest_royal.png')} alt="" className="h-11 w-12 object-contain" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Expedition Bag
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Use mining &amp; noise gear here, keep ores for the Crystal Forge, or sell extras for Points.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono-num text-xs font-extrabold sm:text-sm">
          <span className="crystal-hud-bar rounded-xl px-3 py-1.5 text-sky-300">
            {formatNum(totalUtilityCount)} Gear
          </span>
          <span className="crystal-hud-bar rounded-xl px-3 py-1.5 text-violet-300">
            {formatNum(totalCount)} Ores
          </span>
        </div>
      </div>

      {/* Utility Items & Gear Section */}
      <div className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-white">
            Utility Gear &amp; Tonics
          </h2>
          <button
            type="button"
            onClick={onOpenItemShop}
            className="crystal-btn crystal-btn-blue flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold text-white"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Visit Item Shop</span>
          </button>
        </div>

        {ownedUtilityItems.length === 0 ? (
          <div className="crystal-panel rounded-2xl p-4 text-center text-xs text-slate-300">
            No utility items in your bag yet. Break veins for random drops or buy padding, noise tonics, and hourglasses in the Item Shop!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ownedUtilityItems.map((item) => {
              const qty = state.itemInventory?.[item.id] ?? 0;
              const buffEnd = state.activeBuffs?.[item.id] ?? 0;
              const secLeft = buffEnd > nowMs ? Math.ceil((buffEnd - nowMs) / 1000) : 0;
              const isWardActive = item.id === 'guardian_ward' && state.wardArmed;

              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 ${
                    secLeft > 0 || isWardActive ? 'crystal-panel-active' : 'crystal-panel'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="crystal-hud-bar flex h-14 w-14 shrink-0 items-center justify-center rounded-xl p-1.5">
                      <img
                        src={resolveAssetUrl(item.sprite)}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-emerald-300">
                        {item.category} · <span className="font-mono-num text-white">x{qty}</span>
                      </div>
                      <h3 className="font-display truncate text-sm font-extrabold text-white">
                        {item.name}
                      </h3>
                      <p className="truncate text-[11px] text-slate-300">
                        {secLeft > 0 ? `Active (${secLeft}s)` : isWardActive ? 'Ward Armed' : item.effectSummary}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isWardActive}
                    onClick={() => onUseItem(item.id)}
                    className={`crystal-btn flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                      isWardActive
                        ? 'crystal-btn-slate cursor-default text-violet-300'
                        : 'crystal-btn-purple text-white'
                    }`}
                  >
                    {isWardActive ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Armed</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{item.id === 'guardian_ward' ? 'Arm' : 'Use'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <h2 className="font-display mb-3 text-lg font-extrabold text-white">
        Collected Ores &amp; Crystals
      </h2>

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`crystal-btn min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
              filter === f ? 'crystal-btn-purple text-white' : 'crystal-btn-slate text-slate-300'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="crystal-panel rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-slate-300">
            No collected materials in this category yet. Break rocks and crystals to gather materials!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((mat) => {
            const qty = state.inventory[mat.id] ?? 0;
            const sellValueEach = Math.max(8, Math.round(mat.basePoints * 0.45));
            const rarityStyle = RARITY_STYLE[mat.rarity];

            return (
              <div
                key={mat.id}
                className="crystal-panel flex flex-col justify-between gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="crystal-hud-bar flex h-14 w-14 shrink-0 items-center justify-center rounded-xl p-1.5 sm:h-16 sm:w-16">
                    <img
                      src={resolveAssetUrl(mat.sprite)}
                      alt={mat.name}
                      className="h-full w-full object-contain"
                      style={mat.tint ? { filter: mat.tint } : undefined}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[11px] font-bold ${rarityStyle.text}`}>
                      {rarityStyle.symbol} {mat.rarity}
                    </div>
                    <h2 className="font-display text-base leading-snug font-extrabold text-white">
                      {mat.name}
                    </h2>
                    <div className="font-mono-num text-xs text-slate-300">
                      Owned: <span className="font-extrabold text-white">{formatNum(qty)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSellMaterial(mat.id, 1)}
                    className="crystal-btn crystal-btn-gold flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg px-2.5 py-1 font-mono-num text-[11px] font-extrabold whitespace-nowrap sm:flex-initial"
                  >
                    <Coins className="h-3 w-3 shrink-0" />
                    <span>Sell 1 (+{formatNum(sellValueEach)})</span>
                  </button>
                  {qty > 1 && (
                    <button
                      type="button"
                      onClick={() => onSellMaterial(mat.id, Math.max(1, Math.floor(qty / 2)))}
                      className="crystal-btn crystal-btn-slate flex min-h-[38px] flex-1 items-center justify-center rounded-lg px-2.5 py-1 font-mono-num text-[11px] font-bold whitespace-nowrap text-slate-200 sm:min-h-[34px] sm:flex-initial"
                    >
                      Sell Half
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
