import React, { useEffect, useState } from 'react';
import { Coffee, Compass, ExternalLink, Film, RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { EndingId, GameState } from '../types/game';
import { getPreferredEndingId, getUnlockedEndingCount } from '../data/endings';
import { MATERIALS } from '../data/materials';
import { formatNum } from '../utils/format';
import { resolveAssetUrl } from '../utils/assetUrl';

interface TitleMenuProps {
  state: GameState;
  hasSave: boolean;
  onStart: () => void;
  onStartTutorial: () => void;
  onWatchIntro: () => void;
  onWatchEnding?: (endingId?: EndingId) => void;
  onResetAndStart: () => void;
  onToggleSound: () => void;
}

export const TitleMenu: React.FC<TitleMenuProps> = ({
  state,
  hasSave,
  onStart,
  onStartTutorial,
  onWatchIntro,
  onWatchEnding,
  onResetAndStart,
  onToggleSound,
}) => {
  const discoveredCount = Object.values(state.trophies ?? {}).filter((t) => Boolean(t?.discovered)).length;
  const [donateOpen, setDonateOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (donateOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setDonateOpen(false);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'A') return;
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart, donateOpen]);

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-between overflow-x-hidden bg-slate-950 px-4 py-5 text-slate-100 sm:px-5 sm:py-6">
      {/* Panoramic Cavern Backdrop */}
      <img
        src={resolveAssetUrl('/assets/game/envs/env_1_cavern.png')}
        alt="Blue Crystal Cavern"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-65"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/35 to-slate-950/95" />

      {/* Top Bar */}
      <div className="relative z-10 flex w-full max-w-4xl items-center justify-between">
        <span className="text-xs font-bold tracking-wider text-sky-300 uppercase drop-shadow">
          2D Mining &amp; Collection Adventure
        </span>
        <button
          type="button"
          onClick={onToggleSound}
          className="crystal-hud-bar flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-3 text-slate-100 transition hover:brightness-110 active:scale-95"
          aria-label={state.settings.sfxEnabled ? 'Mute sound' : 'Unmute sound'}
        >
          {state.settings.sfxEnabled ? (
            <Volume2 className="h-5 w-5 text-sky-400" />
          ) : (
            <VolumeX className="h-5 w-5 text-slate-400" />
          )}
        </button>
      </div>

      {/* Hero Centerpiece */}
      <div className="relative z-10 my-auto flex w-full max-w-xl flex-col items-center py-2 text-center">
        <div className="relative mb-2.5 flex h-36 w-36 items-center justify-center min-[390px]:h-44 min-[390px]:w-44 sm:mb-4 sm:h-60 sm:w-60">
          <div className="absolute inset-4 rounded-full bg-sky-500/35 blur-3xl" />
          <img
            src={resolveAssetUrl('/assets/game/ores/blue_crystal.png')}
            alt="Blue Crystal Ore"
            className="animate-float-slow relative z-10 h-full w-full object-contain drop-shadow-[0_16px_32px_rgba(56,189,248,0.55)]"
          />
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_5px_18px_rgba(2,6,23,0.95)] min-[390px]:text-4xl sm:text-6xl">
          Crystal Breaker
        </h1>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-200 drop-shadow min-[390px]:mt-3 min-[390px]:text-sm sm:text-base">
          Crack ancient stones, harvest glowing crystal shards, forge mythic tools, and uncover rare relics across ten realms.
        </p>

        {/* Returning Save Summary */}
        {hasSave && (
          <div className="crystal-panel mt-3.5 flex flex-wrap items-center justify-center gap-3 rounded-2xl px-4 py-2 text-xs text-slate-200 min-[390px]:mt-5 min-[390px]:gap-4 min-[390px]:px-5 min-[390px]:py-2.5 sm:text-sm">
            <span className="font-mono-num font-bold text-amber-300">
              {formatNum(state.points)} Pts
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num font-bold text-sky-300">
              {formatNum(state.shards)} Shards
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num font-bold text-emerald-300">
              {discoveredCount} Discovered
            </span>
          </div>
        )}

        {/* Primary Crystal Play CTA */}
        <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-2.5 sm:mt-7 sm:w-auto sm:gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="crystal-btn crystal-btn-blue group flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl px-6 py-2.5 font-display text-base font-extrabold text-white sm:min-h-[58px] sm:w-auto sm:px-8 sm:py-3 sm:text-lg"
          >
            <img
              src={resolveAssetUrl('/assets/game/ui/btn_play.png')}
              alt=""
              className="h-8 w-12 object-contain transition-transform group-hover:scale-105 sm:h-9 sm:w-14"
            />
            <span>{hasSave ? 'Continue Mining' : 'Start Adventure'}</span>
          </button>

          <button
            type="button"
            onClick={onStartTutorial}
            className="crystal-btn crystal-btn-slate flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap text-amber-200 hover:text-white sm:min-h-[48px] sm:flex-initial sm:px-5 sm:py-3 sm:text-sm"
          >
            <Compass className="h-4 w-4 shrink-0 text-amber-300" />
            <span>Interactive Tutorial</span>
          </button>

          <button
            type="button"
            onClick={onWatchIntro}
            className="crystal-btn crystal-btn-slate flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap text-sky-200 hover:text-white sm:min-h-[48px] sm:flex-initial sm:px-5 sm:py-3 sm:text-sm"
          >
            <Film className="h-4 w-4 shrink-0 text-sky-300" />
            <span>Watch Intro</span>
          </button>

          {onWatchEnding && getUnlockedEndingCount(state) > 0 && (
            <button
              type="button"
              onClick={() => onWatchEnding(getPreferredEndingId(state))}
              data-watch-ending="title"
              className="crystal-btn crystal-btn-slate flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap text-amber-200 hover:text-white sm:min-h-[48px] sm:flex-initial sm:px-5 sm:py-3 sm:text-sm"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Endings ({getUnlockedEndingCount(state)}/3)</span>
            </button>
          )}

          {hasSave && (
            <button
              type="button"
              onClick={onResetAndStart}
              className="crystal-btn crystal-btn-slate flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap text-slate-200 hover:text-rose-200 sm:min-h-[48px] sm:flex-initial sm:px-5 sm:py-3 sm:text-sm"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>New Game</span>
            </button>
          )}

          <button
            type="button"
            data-donate="true"
            onClick={() => setDonateOpen(true)}
            className="crystal-btn crystal-btn-gold flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold tracking-wide whitespace-nowrap uppercase hover:brightness-105 sm:min-h-[48px] sm:flex-initial sm:px-5 sm:py-3 sm:text-sm"
          >
            <Coffee className="h-4 w-4 shrink-0" />
            <span>DONATE</span>
          </button>
        </div>
      </div>

      {/* Bottom Feature Highlights */}
      <div className="relative z-10 flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-300 sm:gap-x-6 sm:gap-y-2 sm:text-xs">
        <span>{MATERIALS.length} Unique Veins</span>
        <span aria-hidden="true">·</span>
        <span>10 Mining Realms</span>
        <span aria-hidden="true">·</span>
        <span>Crystal Forge Crafting</span>
        <span aria-hidden="true">·</span>
        <span>Auto-Saved Locally</span>
      </div>

      {/* Support Boy Wonder Blue Donation Modal */}
      {donateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="donate-modal-title"
          data-donate-modal="true"
          onClick={() => setDonateOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="crystal-panel relative w-full max-w-md rounded-3xl border-amber-300/60 p-6 text-center text-slate-100 sm:p-7"
          >
            <button
              type="button"
              onClick={() => setDonateOpen(false)}
              aria-label="Close donation dialog"
              className="crystal-btn crystal-btn-slate absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-amber-300/70 bg-amber-500/20 shadow-[0_0_24px_rgba(245,158,11,0.35)]">
              <Coffee className="h-7 w-7 text-amber-300" />
            </div>

            <h2
              id="donate-modal-title"
              className="font-display text-2xl font-extrabold tracking-tight text-white drop-shadow"
            >
              Support Boy Wonder Blue
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-200 sm:text-base">
              Enjoying the game? Help support Boy Wonder Blue and keep development going!
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <a
                href="https://ko-fi.com/boywonderblue"
                target="_blank"
                rel="noopener noreferrer"
                data-donate-link="true"
                onClick={() => {
                  window.setTimeout(() => setDonateOpen(false), 150);
                }}
                className="crystal-btn crystal-btn-gold flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold hover:brightness-105"
              >
                <Coffee className="h-4 w-4 shrink-0" />
                <span>Support on Ko-fi</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-85" />
              </a>

              <button
                type="button"
                onClick={() => setDonateOpen(false)}
                className="crystal-btn crystal-btn-slate flex min-h-[48px] items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold text-slate-200 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
