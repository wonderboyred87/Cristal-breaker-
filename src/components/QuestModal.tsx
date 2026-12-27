import React from 'react';
import { CheckCircle2, Gift, Sparkles } from 'lucide-react';
import { GameState, QuestDef } from '../types/game';
import { MATERIAL_BY_ID } from '../data/materials';
import { QUESTS } from '../data/quests';
import { formatNum } from '../utils/format';
import { resolveAssetUrl } from '../utils/assetUrl';

interface QuestsPanelProps {
  state: GameState;
  quest: QuestDef;
  progress: number;
  isRepeatableBounty: boolean;
  onClaim: () => void;
  onClose: () => void;
}

export const QuestsPanel: React.FC<QuestsPanelProps> = ({
  state,
  quest,
  progress,
  isRepeatableBounty,
  onClaim,
  onClose,
}) => {
  const clamped = Math.min(quest.target, progress);
  const pct = Math.round((clamped / Math.max(1, quest.target)) * 100);
  const ready = progress >= quest.target;
  const matReward = quest.rewardMaterialId ? MATERIAL_BY_ID[quest.rewardMaterialId] : null;

  return (
    <div className="mx-auto w-full max-w-2xl px-3 pt-3 pb-5 sm:px-5">
      <div className="crystal-panel rounded-2xl p-4 sm:p-5">
        {/* Character Portrait Header */}
        <div className="flex items-center gap-4">
          <div className="crystal-panel-active h-20 w-20 shrink-0 overflow-hidden rounded-2xl p-0.5 sm:h-24 sm:w-24">
            <img
              src={resolveAssetUrl('/assets/game/ui/npc_flint.jpg')}
              alt="Master Flint"
              className="h-full w-full rounded-[14px] object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold tracking-wide text-amber-300 uppercase">
              {isRepeatableBounty
                ? 'Master Flint · Guild Bounty'
                : `Master Flint · Story Quest ${Math.min(QUESTS.length, state.questIndex + 1)}/${QUESTS.length}`}
            </div>
            <h3 className="font-display text-xl font-extrabold text-white sm:text-2xl">
              {quest.title}
            </h3>
          </div>
        </div>

        {/* Speech Bubble */}
        <div className="crystal-hud-bar mt-4 rounded-2xl p-4">
          <p className="text-sm leading-relaxed text-slate-100 italic">
            &ldquo;{quest.dialogue}&rdquo;
          </p>
        </div>

        {/* Objective & Progress */}
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="flex items-center gap-1.5 text-sky-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
              {quest.objectiveText}
            </span>
            <span className="font-mono-num shrink-0 text-amber-300">
              {formatNum(clamped)} / {formatNum(quest.target)}
            </span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full border border-slate-950 bg-slate-950">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${pct}%`,
                background: ready
                  ? 'linear-gradient(90deg, #f59e0b, #fde047)'
                  : 'linear-gradient(90deg, #0284c7, #38bdf8)',
              }}
            />
          </div>
        </div>

        {/* Rewards Box */}
        <div className="crystal-hud-bar mt-4 rounded-2xl p-3.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-slate-300 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Quest Rewards</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs font-extrabold">
            <span className="flex items-center gap-1 text-amber-300">
              <img src={resolveAssetUrl('/assets/game/ui/coin_icon.png')} alt="" className="h-4 w-4 object-contain" />
              +{formatNum(quest.rewardPoints)} Pts
            </span>
            <span className="flex items-center gap-1 text-sky-300">
              <img src={resolveAssetUrl('/assets/game/ui/shard_cluster.png')} alt="" className="h-4 w-4 object-contain" />
              +{formatNum(quest.rewardShards)} Shards
            </span>
            {matReward && (
              <span className="flex items-center gap-1 text-emerald-300">
                <img
                  src={resolveAssetUrl(matReward.sprite)}
                  alt=""
                  className="h-4 w-4 object-contain"
                  style={matReward.tint ? { filter: matReward.tint } : undefined}
                />
                +{quest.rewardMaterialQty ?? 1} {matReward.name}
              </span>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-4">
          {ready ? (
            <button
              type="button"
              onClick={onClaim}
              className="crystal-btn crystal-btn-gold flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold"
            >
              <Gift className="h-4 w-4" />
              <span>Claim Quest Reward</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="crystal-btn crystal-btn-blue flex min-h-[46px] w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-extrabold text-white"
            >
              Back to Mining
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const QuestModal: React.FC<QuestsPanelProps> = (props) => {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={props.onClose}
    >
      <div className="relative w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <QuestsPanel {...props} />
      </div>
    </div>
  );
};
