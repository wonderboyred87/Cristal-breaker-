import React, { useMemo, useState } from 'react';
import { Check, Gift, Skull, Trophy } from 'lucide-react';
import { AchievementAlignment, AchievementDef, GameState } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';
import { MATERIAL_BY_ID } from '../data/materials';
import { resolveAssetUrl } from '../utils/assetUrl';
import { formatNum, getAchievementProgress } from '../utils/format';

interface AchievementsPanelProps {
  state: GameState;
  onClaimAchievement: (achId: string) => void;
}

const ALIGNMENTS: { id: 'all' | AchievementAlignment; label: string }[] = [
  { id: 'all', label: 'All Trophies' },
  { id: 'good', label: 'Good Trophies' },
  { id: 'bad', label: 'Bad Trophies' },
];

const CATEGORIES: ('All' | AchievementDef['category'])[] = [
  'All',
  'Mining',
  'Collection',
  'Weapons',
  'Progression',
  'Survival',
  'Misfortune',
];

export const AchievementsPanel: React.FC<AchievementsPanelProps> = ({
  state,
  onClaimAchievement,
}) => {
  const [alignmentFilter, setAlignmentFilter] = useState<'all' | AchievementAlignment>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AchievementDef['category']>('All');

  const goodAll = ACHIEVEMENTS.filter((a) => a.alignment === 'good');
  const badAll = ACHIEVEMENTS.filter((a) => a.alignment === 'bad');
  const goodClaimed = goodAll.filter((a) => state.claimedAchievements.includes(a.id)).length;
  const badClaimed = badAll.filter((a) => state.claimedAchievements.includes(a.id)).length;
  const completedCount = state.claimedAchievements.length;

  const filtered = useMemo(() => {
    return ACHIEVEMENTS.filter((a) => {
      if (alignmentFilter !== 'all' && a.alignment !== alignmentFilter) return false;
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      return true;
    }).sort((a, b) => {
      const aClaimed = state.claimedAchievements.includes(a.id);
      const bClaimed = state.claimedAchievements.includes(b.id);
      const aReady = !aClaimed && getAchievementProgress(a, state) >= a.target;
      const bReady = !bClaimed && getAchievementProgress(b, state) >= b.target;
      if (aReady !== bReady) return aReady ? -1 : 1;
      if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
      return 0;
    });
  }, [alignmentFilter, categoryFilter, state]);

  return (
    <div className="mx-auto w-full max-w-5xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <img src={resolveAssetUrl('/assets/game/ui/crown_badge.png')} alt="" className="h-11 w-11 object-contain" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Achievement Trophies
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Earn Good trophies for mastery and Bad trophies for chaotic cavern blunders.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="crystal-hud-bar rounded-xl px-3 py-1.5 font-mono-num text-xs font-extrabold text-amber-300 sm:text-sm">
            {goodClaimed}/{goodAll.length} Good
          </div>
          <div className="crystal-hud-bar rounded-xl border-rose-500/45 px-3 py-1.5 font-mono-num text-xs font-extrabold text-rose-300 sm:text-sm">
            {badClaimed}/{badAll.length} Bad
          </div>
          <div className="crystal-hud-bar rounded-xl px-3 py-1.5 font-mono-num text-xs font-extrabold text-slate-200 sm:text-sm">
            {completedCount}/{ACHIEVEMENTS.length} Total
          </div>
        </div>
      </div>

      {/* Good vs Bad Alignment Filter */}
      <div className="mb-3 flex flex-wrap gap-2">
        {ALIGNMENTS.map((opt) => {
          const isActive = alignmentFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setAlignmentFilter(opt.id);
                if (opt.id === 'bad' && categoryFilter !== 'Misfortune') {
                  setCategoryFilter('All');
                }
              }}
              className={`crystal-btn flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
                isActive
                  ? opt.id === 'bad'
                    ? 'border-rose-400 bg-rose-700 text-white shadow-[0_0_16px_rgba(244,63,94,0.38)]'
                    : 'crystal-btn-gold'
                  : 'crystal-btn-slate text-slate-300'
              }`}
            >
              {opt.id === 'good' && <Trophy className="h-3.5 w-3.5" />}
              {opt.id === 'bad' && <Skull className="h-3.5 w-3.5" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Category Filter */}
      <div className="mb-5 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`crystal-btn min-h-[36px] rounded-xl px-3 py-1 text-xs font-bold ${
              categoryFilter === cat ? 'crystal-btn-blue text-white' : 'crystal-btn-slate text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((ach) => {
          const progress = Math.min(ach.target, getAchievementProgress(ach, state));
          const pct = Math.round((progress / ach.target) * 100);
          const ready = progress >= ach.target;
          const claimed = state.claimedAchievements.includes(ach.id);
          const isBad = ach.alignment === 'bad';
          const bonusMat = ach.rewardMaterialId ? MATERIAL_BY_ID[ach.rewardMaterialId] : null;

          return (
            <div
              key={ach.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center ${
                ready && !claimed
                  ? isBad
                    ? 'crystal-panel border-rose-400/85 bg-rose-950/35 shadow-[0_0_24px_rgba(244,63,94,0.28)]'
                    : 'crystal-panel-active'
                  : isBad
                  ? 'crystal-panel border-rose-900/60'
                  : 'crystal-panel'
              } ${claimed ? 'opacity-80' : ''}`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 ${
                    isBad
                      ? 'border-rose-500/60 bg-rose-950/75 text-rose-300'
                      : 'border-amber-400/55 bg-amber-950/60 text-amber-300'
                  }`}
                >
                  {isBad ? <Skull className="h-5 w-5" /> : <Trophy className="h-5 w-5" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-black tracking-wide uppercase ${
                        isBad ? 'text-rose-400' : 'text-amber-300'
                      }`}
                    >
                      {isBad ? 'Bad Trophy' : 'Good Trophy'}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-300">{ach.category}</span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="font-mono-num font-bold text-sky-200">
                      {formatNum(progress)} / {formatNum(ach.target)}
                    </span>
                  </div>
                  <h2 className="font-display mt-0.5 text-base font-extrabold text-white">
                    {ach.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300">{ach.description}</p>

                  {/* Progress Bar */}
                  <div className="mt-2.5 h-2.5 w-full max-w-md overflow-hidden rounded-full border border-slate-950 bg-slate-950">
                    <div
                      className={`h-full transition-all ${
                        isBad
                          ? claimed || ready
                            ? 'bg-rose-400'
                            : 'bg-rose-600'
                          : claimed || ready
                          ? 'bg-amber-400'
                          : 'bg-sky-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Reward line */}
                  <div className="mt-2 flex flex-wrap items-center gap-2 font-mono-num text-xs font-bold text-slate-200">
                    <span className="text-amber-300">+{formatNum(ach.rewardPoints)} Pts</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-sky-300">+{formatNum(ach.rewardShards)} Shards</span>
                    {bonusMat && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-300">
                          +{ach.rewardMaterialQty ?? 1} {bonusMat.name}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="shrink-0">
                {claimed ? (
                  <div className="crystal-btn crystal-btn-green flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white">
                    <Check className="h-4 w-4" />
                    <span>Claimed</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimAchievement(ach.id)}
                    className={`crystal-btn flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold sm:w-auto ${
                      ready
                        ? isBad
                          ? 'border-rose-300 bg-rose-600 text-white shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                          : 'crystal-btn-gold'
                        : 'crystal-btn-slate cursor-not-allowed text-slate-400 opacity-70'
                    }`}
                  >
                    <Gift className="h-4 w-4" />
                    <span>{ready ? 'Claim Reward' : `${pct}%`}</span>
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
