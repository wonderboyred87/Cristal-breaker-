import React, { useMemo, useState } from 'react';
import { Award, Check, Gift, Lock } from 'lucide-react';
import { GameState, MaterialDef, MaterialFamily } from '../types/game';
import { MATERIALS } from '../data/materials';
import { ENVIRONMENT_BY_ID } from '../data/environments';
import { resolveAssetUrl } from '../utils/assetUrl';
import { formatNum, RARITY_STYLE } from '../utils/format';

interface TrophyRoomProps {
  state: GameState;
  onClaimCategoryReward: (family: MaterialFamily) => void;
}

const FAMILIES: ('All' | MaterialFamily)[] = [
  'All',
  'Ordinary',
  'Gemstone',
  'Elemental',
  'Exotic',
];

const CATEGORY_REWARD: Record<MaterialFamily, { points: number; shards: number }> = {
  Ordinary: { points: 1000, shards: 35 },
  Gemstone: { points: 4500, shards: 110 },
  Elemental: { points: 12000, shards: 250 },
  Exotic: { points: 40000, shards: 600 },
};

export const TrophyRoom: React.FC<TrophyRoomProps> = ({ state, onClaimCategoryReward }) => {
  const [familyFilter, setFamilyFilter] = useState<'All' | MaterialFamily>('All');
  const [inspected, setInspected] = useState<MaterialDef | null>(null);

  const discoveredTotal = useMemo(
    () => MATERIALS.filter((m) => state.trophies[m.id]?.discovered).length,
    [state.trophies]
  );

  const completionPct = Math.round((discoveredTotal / MATERIALS.length) * 100);

  const visibleMaterials = useMemo(
    () =>
      familyFilter === 'All'
        ? MATERIALS
        : MATERIALS.filter((m) => m.family === familyFilter),
    [familyFilter]
  );

  const familyStats = useMemo(() => {
    if (familyFilter === 'All') return null;
    const items = MATERIALS.filter((m) => m.family === familyFilter);
    const found = items.filter((m) => state.trophies[m.id]?.discovered).length;
    const complete = found === items.length;
    const claimed = state.claimedCategoryRewards.includes(familyFilter);
    return { items, found, total: items.length, complete, claimed };
  }, [familyFilter, state.trophies, state.claimedCategoryRewards]);

  return (
    <div className="mx-auto w-full max-w-6xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <img src={resolveAssetUrl('/assets/game/ui/btn_trophy.png')} alt="" className="h-11 w-14 object-contain" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Trophy Museum
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Inspect every rock, crystal, and cosmic relic discovered across your expeditions.
            </p>
          </div>
        </div>
        <div className="crystal-hud-bar rounded-xl px-3.5 py-2">
          <div className="font-mono-num text-sm font-extrabold text-amber-300">
            {discoveredTotal} / {MATERIALS.length} ({completionPct}%)
          </div>
          <div className="mt-1 h-2 w-32 overflow-hidden rounded-full bg-slate-950">
            <div
              className="h-full bg-amber-400 transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FAMILIES.map((fam) => (
          <button
            key={fam}
            type="button"
            onClick={() => setFamilyFilter(fam)}
            className={`crystal-btn min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
              familyFilter === fam
                ? 'crystal-btn-blue text-white'
                : 'crystal-btn-slate text-slate-300'
            }`}
          >
            {fam}
          </button>
        ))}
      </div>

      {/* Category Completion Bonus Banner */}
      {familyFilter !== 'All' && familyStats && (
        <div className="crystal-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-amber-400" />
            <div>
              <div className="text-sm font-extrabold text-white">
                {familyFilter} Collection ({familyStats.found}/{familyStats.total})
              </div>
              <div className="font-mono-num text-xs text-slate-300">
                Completion Bonus: +{formatNum(CATEGORY_REWARD[familyFilter].points)} Pts · +
                {CATEGORY_REWARD[familyFilter].shards} Shards
              </div>
            </div>
          </div>

          {familyStats.claimed ? (
            <div className="crystal-btn crystal-btn-green flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white">
              <Check className="h-4 w-4" />
              <span>Bonus Claimed</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!familyStats.complete}
              onClick={() => onClaimCategoryReward(familyFilter)}
              className={`crystal-btn flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold ${
                familyStats.complete
                  ? 'crystal-btn-gold'
                  : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
              }`}
            >
              <Gift className="h-4 w-4" />
              <span>{familyStats.complete ? 'Claim Collection Bonus' : 'Incomplete'}</span>
            </button>
          )}
        </div>
      )}

      {/* Museum Pedestal Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {visibleMaterials.map((mat) => {
          const rec = state.trophies[mat.id];
          const discovered = Boolean(rec?.discovered);
          const rarityStyle = RARITY_STYLE[mat.rarity];

          return (
            <button
              key={mat.id}
              type="button"
              onClick={() => setInspected(mat)}
              className={`group flex flex-col items-center rounded-2xl p-3.5 text-center transition active:scale-[0.98] ${
                discovered ? 'crystal-panel hover:brightness-110' : 'crystal-hud-bar opacity-80'
              }`}
            >
              <div className="relative flex h-24 w-24 items-center justify-center">
                {discovered && (
                  <div
                    className="pointer-events-none absolute inset-2 rounded-full blur-xl"
                    style={{ backgroundColor: rarityStyle.glow }}
                  />
                )}
                <img
                  src={resolveAssetUrl(mat.sprite)}
                  alt={discovered ? mat.name : 'Undiscovered Material'}
                  className={`relative z-10 h-20 w-20 object-contain transition-transform group-hover:scale-105 ${
                    discovered ? '' : 'brightness-0 contrast-150 opacity-35'
                  }`}
                  style={discovered && mat.tint ? { filter: mat.tint } : undefined}
                />
                {!discovered && <Lock className="absolute z-20 h-5 w-5 text-slate-400" />}
              </div>

              <div className="mt-2 w-full">
                <div className={`text-[11px] font-bold ${rarityStyle.text}`}>
                  {rarityStyle.symbol} {mat.rarity}
                </div>
                <div className="font-display mt-0.5 line-clamp-2 text-sm leading-tight font-extrabold text-white">
                  {discovered ? mat.name : '???'}
                </div>
                <div className="font-mono-num mt-0.5 text-[11px] text-slate-300">
                  {discovered ? `${formatNum(rec?.totalBroken ?? 0)} broken` : 'Undiscovered'}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inspection Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setInspected(null)}
        >
          <div
            className="crystal-panel relative w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInspected(null)}
              className="absolute top-4 right-4 flex min-h-[40px] min-w-[40px] items-center justify-center transition hover:scale-105"
              aria-label="Close inspection"
            >
              <img src={resolveAssetUrl('/assets/game/ui/btn_close.png')} alt="Close" className="h-9 w-11 object-contain" />
            </button>

            {(() => {
              const rec = state.trophies[inspected.id];
              const discovered = Boolean(rec?.discovered);
              const rarityStyle = RARITY_STYLE[inspected.rarity];
              return (
                <div className="flex flex-col items-center text-center">
                  <div className="relative my-2 flex h-36 w-36 items-center justify-center">
                    {discovered && (
                      <div
                        className="absolute inset-2 rounded-full blur-2xl"
                        style={{ backgroundColor: rarityStyle.glow }}
                      />
                    )}
                    <img
                      src={resolveAssetUrl(inspected.sprite)}
                      alt={discovered ? inspected.name : 'Undiscovered'}
                      className={`relative z-10 h-32 w-32 object-contain ${
                        discovered ? '' : 'brightness-0 opacity-35'
                      }`}
                      style={
                        discovered && inspected.tint ? { filter: inspected.tint } : undefined
                      }
                    />
                  </div>

                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className="text-slate-300">{inspected.family}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-bold ${rarityStyle.text}`}>
                      {rarityStyle.symbol} {inspected.rarity}
                    </span>
                  </div>

                  <h2 className="font-display mt-1 text-2xl font-extrabold text-white">
                    {discovered ? inspected.name : 'Undiscovered Specimen'}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-slate-200">
                    {discovered
                      ? inspected.description
                      : 'Mine deeper realms to uncover and break this mysterious material.'}
                  </p>

                  <div className="crystal-hud-bar mt-4 w-full rounded-2xl p-3.5 text-left text-xs">
                    <div className="flex justify-between gap-3 py-1">
                      <span className="shrink-0 text-slate-400">Found In</span>
                      <span className="text-right font-semibold text-slate-100">
                        {inspected.environments
                          .map((eid) => ENVIRONMENT_BY_ID[eid]?.name ?? eid)
                          .join(', ')}
                      </span>
                    </div>
                    {discovered && (
                      <>
                        <div className="flex justify-between gap-3 border-t border-slate-700/70 py-1.5">
                          <span className="shrink-0 text-slate-400">Total Broken</span>
                          <span className="font-mono-num text-right font-bold text-white">
                            {formatNum(rec.totalBroken)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3 border-t border-slate-700/70 py-1.5">
                          <span className="shrink-0 text-slate-400">Best Yield</span>
                          <span className="font-mono-num text-right font-bold text-amber-300">
                            {formatNum(rec.bestPoints)} Pts · {formatNum(rec.bestShards)} Shards
                          </span>
                        </div>
                        {rec.discoveredAt && (
                          <div className="flex justify-between gap-3 border-t border-slate-700/70 py-1.5">
                            <span className="shrink-0 text-slate-400">First Discovered</span>
                            <span className="font-mono-num text-right text-slate-200">
                              {new Date(rec.discoveredAt).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
