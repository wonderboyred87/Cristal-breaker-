import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Flame, FlaskConical, Lock, Sparkles, X } from 'lucide-react';
import { ForgeRecipeDef, GameState } from '../types/game';
import { FORGE_RECIPES } from '../data/recipes';
import { MATERIAL_BY_ID, MATERIALS } from '../data/materials';
import { resolveAssetUrl } from '../utils/assetUrl';
import { WEAPON_BY_ID } from '../data/weapons';
import { formatNum, RARITY_STYLE } from '../utils/format';

interface CrystalForgeProps {
  state: GameState;
  backLabel?: string;
  activeTab?: 'blueprints' | 'experiment';
  onTabChange?: (tab: 'blueprints' | 'experiment') => void;
  onBack: () => void;
  onCraftRecipe: (recipeId: string) => void;
  onExperimentDiscover: (materialIds: string[]) => {
    matched: boolean;
    alreadyKnown?: boolean;
    recipe?: ForgeRecipeDef;
    message: string;
  };
}

export const CrystalForge: React.FC<CrystalForgeProps> = ({
  state,
  backLabel = 'Back to Mine',
  activeTab,
  onTabChange,
  onBack,
  onCraftRecipe,
  onExperimentDiscover,
}) => {
  const [internalTab, setInternalTab] = useState<'blueprints' | 'experiment'>('blueprints');
  const tab = activeTab ?? internalTab;
  const setTab = (next: 'blueprints' | 'experiment') => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null]);
  const [experimentFeedback, setExperimentFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const ownedMaterials = useMemo(
    () => MATERIALS.filter((m) => (state.inventory[m.id] ?? 0) > 0),
    [state.inventory]
  );

  const handlePickMaterial = (matId: string) => {
    if (slots.includes(matId)) return;
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const next = [...slots];
    next[emptyIdx] = matId;
    setSlots(next);
    setExperimentFeedback(null);
  };

  const handleClearSlot = (idx: number) => {
    const next = [...slots];
    next[idx] = null;
    setSlots(next);
    setExperimentFeedback(null);
  };

  const handleCombine = () => {
    const chosen = slots.filter((s): s is string => Boolean(s));
    if (chosen.length !== 3) return;
    const res = onExperimentDiscover(chosen);
    setExperimentFeedback({ ok: res.matched, text: res.message });
    if (res.matched && !res.alreadyKnown) {
      setSlots([null, null, null]);
    }
  };

  return (
    <div className="relative min-h-full w-full overflow-hidden">
      <img
        src={resolveAssetUrl('/assets/game/envs/crystal_forge.jpg')}
        alt="Crystal Forge"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/65 to-slate-950/95" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-3 pt-3 pb-5 sm:px-5">
        <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-tutorial-target="forge_back_mine"
              onClick={onBack}
              className="crystal-btn crystal-btn-slate flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap text-slate-100"
              aria-label={backLabel}
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-sky-300" />
              <span>{backLabel}</span>
            </button>
            <img src={resolveAssetUrl('/assets/game/ui/elem_fire.png')} alt="" className="h-10 w-10 object-contain sm:h-11 sm:w-11" />
            <div>
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                The Crystal Forge
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                Smelt collected ores and crystals into mythic tools and permanent relics.
              </p>
            </div>
          </div>
          <div className="crystal-hud-bar rounded-xl px-3.5 py-2 font-mono-num text-sm font-extrabold text-sky-300">
            {formatNum(state.shards)} Shards
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="crystal-panel mb-5 flex w-full gap-1.5 rounded-2xl p-1.5 sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setTab('blueprints')}
            className={`crystal-btn flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap sm:flex-initial sm:px-4 ${
              tab === 'blueprints'
                ? 'crystal-btn-blue text-white'
                : 'crystal-btn-slate text-slate-300'
            }`}
          >
            <Flame className="h-4 w-4 shrink-0" />
            <span>Forge Blueprints</span>
          </button>
          <button
            type="button"
            data-tutorial-target="forge_experiment_tab"
            onClick={() => setTab('experiment')}
            className={`crystal-btn flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap sm:flex-initial sm:px-4 ${
              tab === 'experiment'
                ? 'crystal-btn-purple text-white'
                : 'crystal-btn-slate text-slate-300'
            }`}
          >
            <FlaskConical className="h-4 w-4 shrink-0" />
            <span>Experiment Anvil</span>
          </button>
        </div>

        {tab === 'blueprints' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {FORGE_RECIPES.map((recipe) => {
              const discovered = state.discoveredRecipes.includes(recipe.id);
              const alreadyCrafted =
                (recipe.rewardWeaponId && Boolean(state.ownedWeapons[recipe.rewardWeaponId])) ||
                (recipe.rewardRelicId && state.craftedRelics.includes(recipe.rewardRelicId));

              const hasAllIngredients = recipe.ingredients.every(
                (ing) => (state.inventory[ing.materialId] ?? 0) >= ing.amount
              );
              const hasShards = state.shards >= recipe.shardCost;
              const canCraft = discovered && !alreadyCrafted && hasAllIngredients && hasShards;

              const rewardWeapon = recipe.rewardWeaponId
                ? WEAPON_BY_ID[recipe.rewardWeaponId]
                : null;

              if (!discovered) {
                return (
                  <div
                    key={recipe.id}
                    className="crystal-panel flex flex-col justify-between rounded-2xl p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="crystal-hud-bar flex h-16 w-16 shrink-0 items-center justify-center rounded-xl">
                        <Lock className="h-7 w-7 text-violet-300" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-violet-300">
                          ✧ Undiscovered Secret Recipe
                        </div>
                        <h2 className="font-display mt-0.5 text-lg font-extrabold text-slate-100">
                          Mystery Blueprint
                        </h2>
                        <p className="mt-1 text-xs text-slate-300">Clue: {recipe.hint}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('experiment')}
                      className="crystal-btn crystal-btn-purple mt-4 flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
                    >
                      <FlaskConical className="h-4 w-4" />
                      <span>Discover in Experiment Anvil</span>
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={recipe.id}
                  className={`flex flex-col justify-between rounded-2xl p-4 ${
                    alreadyCrafted ? 'crystal-panel-active' : 'crystal-panel'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <div className="crystal-hud-bar flex h-16 w-16 shrink-0 items-center justify-center rounded-xl p-2">
                        {rewardWeapon ? (
                          <img
                            src={resolveAssetUrl(rewardWeapon.sprite)}
                            alt={recipe.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Sparkles className="h-8 w-8 text-amber-300" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs">
                          <span
                            className={
                              recipe.category === 'weapon'
                                ? 'font-bold text-amber-300'
                                : 'font-bold text-violet-300'
                            }
                          >
                            {recipe.category === 'weapon' ? 'Forged Weapon' : 'Permanent Relic'}
                          </span>
                          {recipe.relicBonusText && (
                            <span className="font-mono-num font-bold text-emerald-300">
                              {recipe.relicBonusText}
                            </span>
                          )}
                        </div>
                        <h2 className="font-display mt-0.5 text-lg leading-snug font-extrabold text-white">
                          {recipe.name}
                        </h2>
                        <p className="mt-1 text-xs text-slate-300">{recipe.description}</p>
                      </div>
                    </div>

                    {/* Ingredients List */}
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {recipe.ingredients.map((ing) => {
                        const mat = MATERIAL_BY_ID[ing.materialId];
                        const ownedQty = state.inventory[ing.materialId] ?? 0;
                        const enough = ownedQty >= ing.amount;
                        if (!mat) return null;
                        return (
                          <div
                            key={ing.materialId}
                            className={`crystal-hud-bar flex flex-col items-center rounded-xl p-2 text-center ${
                              enough ? 'border-emerald-400/70' : ''
                            }`}
                          >
                            <img
                              src={resolveAssetUrl(mat.sprite)}
                              alt={mat.name}
                              className="h-10 w-10 object-contain"
                              style={mat.tint ? { filter: mat.tint } : undefined}
                            />
                            <div className="mt-1 line-clamp-2 w-full text-[11px] leading-tight font-semibold text-slate-100">
                              {mat.name}
                            </div>
                            <div
                              className={`font-mono-num text-[11px] font-extrabold ${
                                enough ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {ownedQty}/{ing.amount}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Craft Action */}
                  <div className="mt-4">
                    {alreadyCrafted ? (
                      <div className="crystal-btn crystal-btn-green flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-extrabold text-white">
                        <Check className="h-4 w-4" />
                        <span>Crafted &amp; Active</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canCraft}
                        onClick={() => onCraftRecipe(recipe.id)}
                        className={`crystal-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold ${
                          canCraft
                            ? 'crystal-btn-purple text-white'
                            : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
                        }`}
                      >
                        <Flame className="h-4 w-4" />
                        <span className="font-mono-num">
                          Forge ({formatNum(recipe.shardCost)} Shards)
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Experiment Slots */}
            <div className="crystal-panel rounded-2xl p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-tutorial-target="forge_back_blueprints"
                  onClick={() => setTab('blueprints')}
                  className="crystal-btn crystal-btn-slate flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap text-slate-100"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-sky-300" />
                  <span>Back to Blueprints</span>
                </button>
              </div>
              <h2 className="font-display text-lg font-extrabold text-white">
                Combine Three Materials
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Select 3 distinct materials from your bag to test for hidden Forge recipes. Failed attempts keep your materials safe.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3">
                {slots.map((matId, idx) => {
                  const mat = matId ? MATERIAL_BY_ID[matId] : null;
                  return (
                    <div
                      key={idx}
                      className="crystal-hud-bar relative flex aspect-square flex-col items-center justify-center rounded-2xl p-2 text-center"
                    >
                      {mat ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleClearSlot(idx)}
                            className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-slate-200 hover:bg-rose-600"
                            aria-label={`Remove ${mat.name}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <img
                            src={resolveAssetUrl(mat.sprite)}
                            alt={mat.name}
                            className="h-12 w-12 object-contain"
                            style={mat.tint ? { filter: mat.tint } : undefined}
                          />
                          <span className="mt-1 line-clamp-2 w-full text-[11px] leading-tight font-bold text-white">
                            {mat.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">
                          Slot {idx + 1}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {experimentFeedback && (
                <div
                  className={`mt-4 rounded-xl border p-3 text-xs font-semibold ${
                    experimentFeedback.ok
                      ? 'border-emerald-400/60 bg-emerald-950/70 text-emerald-200'
                      : 'border-amber-400/50 bg-amber-950/60 text-amber-200'
                  }`}
                >
                  {experimentFeedback.text}
                </div>
              )}

              <button
                type="button"
                disabled={slots.some((s) => s === null)}
                onClick={handleCombine}
                className={`crystal-btn mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold ${
                  slots.every((s) => s !== null)
                    ? 'crystal-btn-purple text-white'
                    : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
                }`}
              >
                <FlaskConical className="h-4 w-4" />
                <span>Test Combination</span>
              </button>
            </div>

            {/* Material Picker Bag */}
            <div className="crystal-panel rounded-2xl p-5 lg:col-span-7">
              <h2 className="font-display text-lg font-extrabold text-white">
                Your Collected Materials
              </h2>
              {ownedMaterials.length === 0 ? (
                <p className="mt-4 text-sm text-slate-300">
                  Your bag is empty! Mine rocks and crystals first to gather crafting ingredients.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {ownedMaterials.map((mat) => {
                    const selected = slots.includes(mat.id);
                    const qty = state.inventory[mat.id] ?? 0;
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        disabled={selected}
                        onClick={() => handlePickMaterial(mat.id)}
                        className={`crystal-hud-bar flex min-h-[86px] flex-col items-center justify-center rounded-xl p-2 text-center transition ${
                          selected
                            ? 'border-violet-400 opacity-55'
                            : 'hover:border-sky-400 active:scale-95'
                        }`}
                      >
                        <img
                          src={resolveAssetUrl(mat.sprite)}
                          alt={mat.name}
                          className="h-10 w-10 object-contain"
                          style={mat.tint ? { filter: mat.tint } : undefined}
                        />
                        <span className="mt-1 line-clamp-2 w-full text-[11px] leading-tight font-bold text-slate-100">
                          {mat.name}
                        </span>
                        <span
                          className={`font-mono-num text-[10px] font-bold ${
                            RARITY_STYLE[mat.rarity].text
                          }`}
                        >
                          x{qty}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
