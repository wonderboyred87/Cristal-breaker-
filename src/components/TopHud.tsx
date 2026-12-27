import React from 'react';
import { Globe2, Music } from 'lucide-react';
import { EnvironmentDef, GameState } from '../types/game';
import { getRealmMusicProfile } from '../data/realmMusic';
import { resolveAssetUrl } from '../utils/assetUrl';

interface TopHudProps {
  state: GameState;
  currentEnv: EnvironmentDef;
  onOpenZones: () => void;
  onToggleMusic: () => void;
  onOpenPause: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  currentEnv,
  onOpenZones,
  onToggleMusic,
  onOpenPause,
}) => {
  return (
    <div className="pointer-events-none fixed top-0 right-0 left-0 z-30 flex items-start justify-between gap-2 px-2 pt-1.5 sm:px-4 sm:pt-2.5">
      {/* Subtle Top-Left Realm & Difficulty Cluster */}
      <div className="pointer-events-auto flex max-w-[calc(100vw-96px)] items-center gap-1.5 sm:max-w-[340px]">
        <button
          type="button"
          onClick={onOpenZones}
          className="crystal-hud-bar flex min-h-[36px] min-w-0 items-center gap-1.5 rounded-xl px-2 py-0.5 text-[11px] font-bold text-slate-100 opacity-90 backdrop-blur-md transition hover:opacity-100 hover:brightness-110 active:scale-95 sm:min-h-[40px] sm:max-w-[230px] sm:px-2.5 sm:py-1 sm:text-xs"
          title="Switch Mining Realm"
        >
          <Globe2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <span className="truncate">{currentEnv.name}</span>
        </button>

        <button
          type="button"
          onClick={onOpenPause}
          className={`flex min-h-[30px] shrink-0 items-center rounded-lg border px-2 py-0.5 text-[10px] font-black tracking-wider uppercase backdrop-blur-md transition active:scale-95 sm:min-h-[32px] sm:text-[11px] ${
            state.settings.difficulty === 'easy'
              ? 'border-emerald-400/70 bg-emerald-950/80 text-emerald-200'
              : state.settings.difficulty === 'medium'
              ? 'border-sky-400/70 bg-sky-950/80 text-sky-200'
              : state.settings.difficulty === 'nightmare'
              ? 'border-rose-400/70 bg-rose-950/80 text-rose-200'
              : 'border-amber-400/60 bg-amber-950/75 text-amber-200'
          }`}
          title="Change Difficulty in Settings"
        >
          {state.settings.difficulty === 'easy'
            ? 'Easy'
            : state.settings.difficulty === 'medium'
            ? 'Medium'
            : state.settings.difficulty === 'nightmare'
            ? 'Nightmare'
            : 'Hard'}
        </button>
      </div>

      {/* Subtle Top-Right Audio & Pause Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleMusic}
          className={`relative flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl p-1 backdrop-blur-md transition active:scale-95 sm:min-h-[38px] sm:min-w-[38px] sm:p-1.5 ${
            state.settings.musicEnabled
              ? 'crystal-panel-active text-violet-300'
              : 'crystal-hud-bar text-slate-400 hover:text-slate-200'
          }`}
          aria-label={state.settings.musicEnabled ? 'Mute Music' : 'Enable Music'}
          title={
            state.settings.musicEnabled
              ? `Music: ${getRealmMusicProfile(currentEnv.id).trackTitle}`
              : 'Music: Off'
          }
        >
          <Music className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {!state.settings.musicEnabled && (
            <span className="pointer-events-none absolute h-0.5 w-4 rotate-45 rounded-full bg-rose-400 sm:w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenPause}
          className="crystal-hud-bar flex min-h-[36px] min-w-[38px] items-center justify-center rounded-xl p-1 backdrop-blur-md transition hover:brightness-110 active:scale-95 sm:min-h-[38px] sm:min-w-[40px]"
          aria-label="Pause and Settings"
          title="Pause & Settings"
        >
          <img
            src={resolveAssetUrl('/assets/game/ui/btn_pause.png')}
            alt="Pause"
            className="h-5 w-6 object-contain drop-shadow-[0_2px_4px_rgba(2,6,23,0.9)] sm:h-6 sm:w-7"
          />
        </button>
      </div>
    </div>
  );
};
