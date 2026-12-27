import React from 'react';
import { Flame, ShieldCheck, Sparkles, X } from 'lucide-react';
import { EnvironmentDef, GameState, SecretWallChoice, SecretWallEvent } from '../types/game';
import { computeSecretWallRewards } from '../utils/secretWallLogic';
import { formatNum } from '../utils/format';
import { resolveAssetUrl } from '../utils/assetUrl';

interface SecretWallModalProps {
  wall: SecretWallEvent;
  env: EnvironmentDef;
  state: GameState;
  rewardMult: number;
  onChoose: (choice: SecretWallChoice) => void;
  onClose: () => void;
}

const CHAMBER_ART = resolveAssetUrl('/src/assets/images/secret_wall_chamber_1798202850806.jpg');

export const SecretWallModal: React.FC<SecretWallModalProps> = ({
  wall,
  env,
  state,
  rewardMult,
  onChoose,
  onClose,
}) => {
  const sealReward = computeSecretWallRewards(env, 'restore_seal', rewardMult);
  const forbidReward = computeSecretWallRewards(env, 'crack_forbidden', rewardMult);
  const wallsOpened = state.secretWallsBroken ?? 0;
  const seals = state.secretWallSeals ?? 0;
  const marks = state.secretWallMarks ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Secret Wall: ${wall.title}`}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/82 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="crystal-panel relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-cyan-300/55 bg-slate-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Painted Split-Path Chamber Header */}
        <div className="relative h-44 w-full overflow-hidden sm:h-52">
          <img
            src={CHAMBER_ART}
            alt="Hidden cavern chamber with a glowing turquoise harmony shrine on the left and a forbidden crimson crystal seam on the right"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-slate-950/35" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Leave secret wall for now"
            className="absolute top-3 right-3 flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-400/50 bg-slate-950/80 text-white transition hover:border-cyan-300"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute right-4 bottom-3 left-4">
            <div className="flex items-center gap-1.5 text-[10px] font-black tracking-[0.18em] text-cyan-200 uppercase">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">Secret Wall · {env.name}</span>
            </div>
            <h2 className="font-display mt-0.5 text-xl font-black text-white drop-shadow sm:text-2xl">
              {wall.title}
            </h2>
          </div>
        </div>

        {/* Lore & Current Path Standing */}
        <div className="space-y-4 p-4 sm:p-5">
          <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">{wall.lore}</p>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/70 bg-slate-900/75 px-3 py-2 text-[11px] font-bold">
            <span className="text-slate-300">
              Walls Found: <span className="font-mono-num text-white">{wallsOpened}</span>
            </span>
            <span className="text-emerald-300">
              Harmony Seals: <span className="font-mono-num">{seals}/3</span>
            </span>
            <span className="text-rose-300">
              Forbidden Marks: <span className="font-mono-num">{marks}/3</span>
            </span>
          </div>

          {/* Two Meaningful Choices */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Good Path: Restore Seal */}
            <button
              type="button"
              data-secret-choice="restore_seal"
              onClick={() => onChoose('restore_seal')}
              className="group flex flex-col justify-between gap-3 rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-b from-emerald-950/65 to-slate-950 p-4 text-left transition hover:border-emerald-300 hover:brightness-110 active:scale-[0.98]"
            >
              <div>
                <div className="flex items-center gap-2 text-emerald-300">
                  <ShieldCheck className="h-5 w-5 shrink-0" />
                  <span className="text-[11px] font-black tracking-wider uppercase">
                    Path of Dawn
                  </span>
                </div>
                <div className="font-display mt-1 text-base font-extrabold text-white">
                  {wall.sealLabel}
                </div>
                <p className="mt-1 text-xs text-emerald-100/85">
                  Calms cavern noise to 0% and unlocks progress toward the <strong>Good Ending</strong>.
                </p>
              </div>
              <div className="border-t border-emerald-500/30 pt-2 font-mono-num text-xs font-extrabold text-emerald-200">
                +{formatNum(sealReward.points)} Pts · +{formatNum(sealReward.shards)} Shards · +1 Seal
              </div>
            </button>

            {/* Bad Path: Crack Forbidden Seam */}
            <button
              type="button"
              data-secret-choice="crack_forbidden"
              onClick={() => onChoose('crack_forbidden')}
              className="group flex flex-col justify-between gap-3 rounded-2xl border-2 border-rose-500/65 bg-gradient-to-b from-rose-950/65 to-slate-950 p-4 text-left transition hover:border-rose-400 hover:brightness-110 active:scale-[0.98]"
            >
              <div>
                <div className="flex items-center gap-2 text-rose-300">
                  <Flame className="h-5 w-5 shrink-0" />
                  <span className="text-[11px] font-black tracking-wider uppercase">
                    Path of Ruin
                  </span>
                </div>
                <div className="font-display mt-1 text-base font-extrabold text-white">
                  {wall.forbiddenLabel}
                </div>
                <p className="mt-1 text-xs text-rose-100/85">
                  Spikes noise (+45%) for massive loot and pushes toward the <strong>Bad Ending</strong>.
                </p>
              </div>
              <div className="border-t border-rose-500/30 pt-2 font-mono-num text-xs font-extrabold text-rose-200">
                +{formatNum(forbidReward.points)} Pts · +{formatNum(forbidReward.shards)} Shards · +1 Mark
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
