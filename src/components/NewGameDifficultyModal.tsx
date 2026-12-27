import React, { useEffect, useState } from 'react';
import { Flame, Shield, Skull, Sparkles, Swords, X } from 'lucide-react';
import { DifficultyMode } from '../types/game';
import { DIFFICULTY_ORDER, getDifficultyProfile } from '../utils/gameLogic';

interface NewGameDifficultyModalProps {
  title?: string;
  subtitle?: string;
  confirmLabel?: string;
  defaultDifficulty?: DifficultyMode;
  onSelect: (difficulty: DifficultyMode) => void;
  onCancel: () => void;
}

const MODE_META: Record<
  DifficultyMode,
  {
    tagline: string;
    icon: React.ReactNode;
    cardActive: string;
    cardIdle: string;
    badge: string;
    accentText: string;
    rewardText: string;
  }
> = {
  easy: {
    tagline: 'Relaxed mining, quieter echoes, forgiving rests.',
    icon: <Shield className="h-5 w-5 text-emerald-300" />,
    cardActive:
      'border-emerald-400 bg-emerald-950/70 shadow-[0_0_24px_rgba(52,211,153,0.28)]',
    cardIdle: 'border-slate-700/80 bg-slate-900/75 hover:border-emerald-400/50',
    badge: 'border-emerald-400/60 bg-emerald-400/15 text-emerald-200',
    accentText: 'text-emerald-300',
    rewardText: '0.9x Rewards',
  },
  medium: {
    tagline: 'Balanced veins, steady prowler pressure, fair risk.',
    icon: <Sparkles className="h-5 w-5 text-sky-300" />,
    cardActive:
      'border-sky-400 bg-sky-950/70 shadow-[0_0_24px_rgba(56,189,248,0.28)]',
    cardIdle: 'border-slate-700/80 bg-slate-900/75 hover:border-sky-400/50',
    badge: 'border-sky-400/60 bg-sky-400/15 text-sky-200',
    accentText: 'text-sky-300',
    rewardText: '1.0x Rewards',
  },
  hard: {
    tagline: 'Armored veins, sharp echoes, dangerous ambushes.',
    icon: <Swords className="h-5 w-5 text-amber-300" />,
    cardActive:
      'border-amber-400 bg-amber-950/70 shadow-[0_0_24px_rgba(251,191,36,0.28)]',
    cardIdle: 'border-slate-700/80 bg-slate-900/75 hover:border-amber-400/50',
    badge: 'border-amber-400/60 bg-amber-400/15 text-amber-200',
    accentText: 'text-amber-300',
    rewardText: '1.15x Rewards',
  },
  nightmare: {
    tagline: 'Brutal armor, relentless stalking, massive payouts.',
    icon: <Skull className="h-5 w-5 text-rose-300" />,
    cardActive:
      'border-rose-400 bg-rose-950/75 shadow-[0_0_24px_rgba(244,63,94,0.34)]',
    cardIdle: 'border-slate-700/80 bg-slate-900/75 hover:border-rose-400/50',
    badge: 'border-rose-400/60 bg-rose-400/15 text-rose-200',
    accentText: 'text-rose-300',
    rewardText: '1.5x Rewards',
  },
};

export const NewGameDifficultyModal: React.FC<NewGameDifficultyModalProps> = ({
  title = 'Choose Your Difficulty',
  subtitle = 'Pick how tough the caverns and prowlers will be. You can also adjust this later in Pause & Settings.',
  confirmLabel = 'Start Game',
  defaultDifficulty = 'medium',
  onSelect,
  onCancel,
}) => {
  const [selected, setSelected] = useState<DifficultyMode>(defaultDifficulty);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const activeProfile = getDifficultyProfile(selected);
  const activeMeta = MODE_META[selected];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="crystal-panel relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-600/70 shadow-[0_24px_70px_rgba(2,6,23,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-700/70 bg-slate-950/60 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-widest text-amber-300 uppercase sm:text-[11px]">
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>New Expedition</span>
            </div>
            <h2 className="font-display mt-0.5 text-xl font-extrabold text-white sm:text-2xl">
              {title}
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-slate-300 sm:text-sm">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-slate-300 transition hover:border-slate-500 hover:text-white"
            aria-label="Cancel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            {DIFFICULTY_ORDER.map((mode) => {
              const profile = getDifficultyProfile(mode);
              const meta = MODE_META[mode];
              const isSelected = selected === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  data-difficulty-option={mode}
                  aria-pressed={isSelected}
                  onClick={() => setSelected(mode)}
                  className={`flex w-full flex-col gap-2 rounded-2xl border-2 p-3.5 text-left transition active:scale-[0.99] sm:p-4 ${
                    isSelected ? meta.cardActive : meta.cardIdle
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/75">
                        {meta.icon}
                      </div>
                      <span className="font-display text-base font-extrabold text-white sm:text-lg">
                        {profile.label}
                      </span>
                    </div>
                    <span
                      className={`rounded-lg border px-2 py-0.5 font-mono-num text-[10px] font-black uppercase ${meta.badge}`}
                    >
                      {meta.rewardText}
                    </span>
                  </div>

                  <p className="text-xs leading-snug text-slate-200">
                    {meta.tagline}
                  </p>

                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800/80 bg-slate-950/60 p-2 text-[11px]">
                    <div>
                      <span className="text-slate-400">Vein HP</span>
                      <div className={`font-mono-num font-extrabold ${meta.accentText}`}>
                        {Math.round(profile.hpMult * 100)}%
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Noise Gain</span>
                      <div className={`font-mono-num font-extrabold ${meta.accentText}`}>
                        {Math.round(profile.noiseMult * 100)}%
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Ambush Buffer</span>
                      <div className="font-mono-num font-extrabold text-slate-100">
                        {profile.maxAmbushHits} hits
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Catch Loss</span>
                      <div className="font-mono-num font-extrabold text-slate-100">
                        {Math.round(profile.pointsLossPct * 100)}% pts
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-700/70 bg-slate-950/75 px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="text-xs text-slate-300">
            Selected:{' '}
            <span className={`font-extrabold ${activeMeta.accentText}`}>
              {activeProfile.label}
            </span>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <button
              type="button"
              onClick={onCancel}
              className="crystal-btn crystal-btn-slate min-h-[44px] flex-1 rounded-xl px-4 text-xs font-extrabold text-slate-200 sm:flex-initial sm:text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              data-difficulty-confirm="true"
              onClick={() => onSelect(selected)}
              className="crystal-btn crystal-btn-blue min-h-[44px] flex-[1.6] rounded-xl px-6 text-xs font-extrabold text-white sm:flex-initial sm:text-sm"
            >
              {confirmLabel} ({activeProfile.label})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
