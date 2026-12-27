import React, { useEffect, useState } from 'react';
import { Compass, Film, Home, Music, Play, RotateCcw, Shuffle, Skull, Sparkles, Trash2, Upload, Volume2 } from 'lucide-react';
import { EndingId, GameSettings, GameState } from '../types/game';
import { CustomSfxSlot, soundEngine } from '../utils/audio';
import { formatNum } from '../utils/format';
import { resolveAssetUrl } from '../utils/assetUrl';
import { DIFFICULTY_ORDER, getDifficultyProfile } from '../utils/gameLogic';
import { getRealmMusicProfile } from '../data/realmMusic';
import {
  ENDING_ORDER,
  evaluateEnding,
  getUnlockedJournalCount,
  getVisitedEnvironmentCount,
  TOTAL_JOURNAL_FOR_ENDING,
  TOTAL_REALMS_FOR_ENDING,
} from '../data/endings';

interface PauseSettingsModalProps {
  state: GameState;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onStartTutorial: () => void;
  onWatchIntro: () => void;
  onWatchEnding?: (endingId?: EndingId) => void;
  onReturnToTitle: () => void;
  onResetSave: () => void;
}

const SINGLE_SFX_SLOTS: { slot: Exclude<CustomSfxSlot, 'jumpscare'>; label: string }[] = [
  { slot: 'attack', label: 'Attack Strike' },
  { slot: 'growl', label: 'Monster Growl' },
];

export const PauseSettingsModal: React.FC<PauseSettingsModalProps> = ({
  state,
  onClose,
  onUpdateSettings,
  onStartTutorial,
  onWatchIntro,
  onWatchEnding,
  onReturnToTitle,
  onResetSave,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [customNames, setCustomNames] = useState(() => soundEngine.getCustomSfxNames());
  const [jumpScarePool, setJumpScarePool] = useState<{ id: string; name: string }[]>(() =>
    soundEngine.getCustomJumpScarePoolSync()
  );
  const [sfxStatus, setSfxStatus] = useState<string | null>(null);

  useEffect(() => {
    void soundEngine.ensureJumpScarePoolLoaded().then((items) => {
      setJumpScarePool(items);
    });
  }, []);

  const handleUploadSfx = async (slot: CustomSfxSlot, file?: File) => {
    if (!file) return;
    const res = await soundEngine.setCustomSfxFromFile(slot, file);
    if (res.ok) {
      setCustomNames(soundEngine.getCustomSfxNames());
      setSfxStatus(`Loaded "${file.name}" for ${slot}.`);
    } else {
      setSfxStatus(res.error ?? 'Unable to load audio file.');
    }
  };

  const handleUploadJumpScarePool = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const res = await soundEngine.addCustomJumpScareFiles(files);
    setJumpScarePool(soundEngine.getCustomJumpScarePoolSync());
    if (res.added > 0) {
      setSfxStatus(
        `Added ${res.added} sound${res.added === 1 ? '' : 's'} to the random Jump Scare pool.`
      );
    } else if (res.error) {
      setSfxStatus(res.error);
    }
  };

  const handlePreviewSfx = (slot: CustomSfxSlot) => {
    if (slot === 'attack') {
      soundEngine.playHit(state.settings, false, true, false);
    } else if (slot === 'growl') {
      soundEngine.playMonsterGrowl(state.settings, true);
    } else {
      soundEngine.playJumpScare(state.settings, 0);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="crystal-panel relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={resolveAssetUrl('/assets/game/ui/btn_settings.png')} alt="" className="h-8 w-10 object-contain" />
            <h2 className="font-display text-xl font-extrabold text-white">Pause &amp; Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center transition hover:scale-105"
            aria-label="Close settings"
          >
            <img src={resolveAssetUrl('/assets/game/ui/btn_close.png')} alt="Close" className="h-9 w-11 object-contain" />
          </button>
        </div>

        {/* Career Summary */}
        <div className="crystal-hud-bar mt-4 grid grid-cols-3 gap-2 rounded-2xl p-3 text-center">
          <div>
            <div className="text-[11px] font-semibold text-slate-400">Broken</div>
            <div className="font-mono-num text-sm font-extrabold text-white">
              {formatNum(state.totalMaterialsBroken)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-400">Crits</div>
            <div className="font-mono-num text-sm font-extrabold text-rose-300">
              {formatNum(state.totalCrits)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-400">Crafted</div>
            <div className="font-mono-num text-sm font-extrabold text-violet-300">
              {formatNum(state.craftedCount)}
            </div>
          </div>
        </div>

        {/* Difficulty Mode */}
        <div className="crystal-hud-bar mt-4 rounded-2xl p-3">
          {(() => {
            const activeProfile = getDifficultyProfile(state.settings.difficulty);
            return (
              <>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-rose-300 uppercase">
                    <Skull className="h-3.5 w-3.5" />
                    Challenge Difficulty
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-slate-300">
                    {activeProfile.rewardMult}x Rewards
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DIFFICULTY_ORDER.map((mode) => {
                    const prof = getDifficultyProfile(mode);
                    const active = state.settings.difficulty === mode;
                    const activeClass =
                      mode === 'easy'
                        ? 'border-2 border-slate-950 bg-emerald-500 text-slate-950 shadow-[0_3px_0_#064e3b]'
                        : mode === 'medium'
                        ? 'border-2 border-slate-950 bg-sky-400 text-slate-950 shadow-[0_3px_0_#0c4a6e]'
                        : mode === 'nightmare'
                        ? 'border-2 border-slate-950 bg-rose-600 text-white shadow-[0_3px_0_#4c0519]'
                        : 'crystal-btn-gold text-slate-950';
                    const idleClass =
                      mode === 'easy'
                        ? 'crystal-btn-slate text-emerald-200'
                        : mode === 'medium'
                        ? 'crystal-btn-slate text-sky-200'
                        : mode === 'nightmare'
                        ? 'crystal-btn-slate text-rose-200'
                        : 'crystal-btn-slate text-amber-200';
                    return (
                      <button
                        key={mode}
                        type="button"
                        data-settings-difficulty={mode}
                        onClick={() => onUpdateSettings({ difficulty: mode })}
                        className={`crystal-btn min-h-[40px] rounded-xl px-2 py-1.5 text-xs font-extrabold ${
                          active ? activeClass : idleClass
                        }`}
                      >
                        {prof.label}
                      </button>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>

        {/* Controls */}
        <div className="mt-3 space-y-2.5">
          <label className="crystal-hud-bar flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5">
            <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-100">
              <Volume2 className="h-4 w-4 text-sky-400" />
              Sound Effects
            </span>
            <input
              type="checkbox"
              checked={state.settings.sfxEnabled}
              onChange={(e) => onUpdateSettings({ sfxEnabled: e.target.checked })}
              className="h-5 w-5 accent-sky-500"
            />
          </label>

          <label className="crystal-hud-bar flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5">
            <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-100">
              <Music className="h-4 w-4 text-violet-400" />
              <span className="flex flex-col leading-tight">
                <span>Realm Music</span>
                <span className="text-[11px] font-medium text-violet-300/90">
                  {getRealmMusicProfile(state.currentEnvironmentId).trackTitle} ·{' '}
                  {getRealmMusicProfile(state.currentEnvironmentId).mood}
                </span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={state.settings.musicEnabled}
              onChange={(e) => onUpdateSettings({ musicEnabled: e.target.checked })}
              className="h-5 w-5 accent-sky-500"
            />
          </label>

          <div className="crystal-hud-bar rounded-xl px-3.5 py-2.5">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-200">
              <span>Master Volume</span>
              <span className="font-mono-num">{Math.round(state.settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={state.settings.sfxVolume}
              onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
              className="w-full accent-sky-500"
            />
          </div>

          <label className="crystal-hud-bar flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5">
            <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-100">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Impact Screen Shake
            </span>
            <input
              type="checkbox"
              checked={state.settings.screenShake}
              onChange={(e) => onUpdateSettings({ screenShake: e.target.checked })}
              className="h-5 w-5 accent-sky-500"
            />
          </label>

          <label className="crystal-hud-bar flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5">
            <span className="text-sm font-semibold text-slate-100">Floating Damage Numbers</span>
            <input
              type="checkbox"
              checked={state.settings.showDamageNumbers}
              onChange={(e) => onUpdateSettings({ showDamageNumbers: e.target.checked })}
              className="h-5 w-5 accent-sky-500"
            />
          </label>
        </div>

        {/* Custom Sound Effects Uploader */}
        <div className="crystal-hud-bar mt-4 rounded-2xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-extrabold tracking-wide text-sky-300 uppercase">
              Custom Sound Effects (.ogg / .wav)
            </span>
          </div>
          <div className="space-y-2">
            {/* Random Jump Scare Sound Pool (Multi-File) */}
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/20 px-2.5 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-[120px] flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-200">
                    <Shuffle className="h-3.5 w-3.5 text-rose-400" />
                    <span>Jump Scare Random Pool</span>
                  </div>
                  <div className="truncate text-[11px] text-slate-300">
                    {jumpScarePool.length > 0
                      ? `${jumpScarePool.length} custom sound${jumpScarePool.length === 1 ? '' : 's'} active`
                      : customNames.jumpscare
                      ? customNames.jumpscare
                      : '6 randomized built-in .ogg scare sounds'}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePreviewSfx('jumpscare')}
                    className="crystal-btn crystal-btn-slate min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-bold text-sky-200"
                  >
                    Test
                  </button>
                  <label className="crystal-btn crystal-btn-blue flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-white">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Add Files</span>
                    <input
                      type="file"
                      accept=".ogg,.wav,.m4a,.aac,audio/ogg,audio/wav,audio/aac,audio/mp4"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        void handleUploadJumpScarePool(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {(jumpScarePool.length > 0 || customNames.jumpscare) && (
                    <button
                      type="button"
                      onClick={() => {
                        void soundEngine.clearCustomJumpScarePool().then(() => {
                          setJumpScarePool([]);
                          soundEngine.clearCustomSfx('jumpscare');
                          setCustomNames(soundEngine.getCustomSfxNames());
                          setSfxStatus('Restored 6 randomized built-in .ogg jump scare sounds.');
                        });
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-950/80 text-rose-300 hover:bg-rose-900"
                      aria-label="Reset jump scare sound pool"
                      title="Reset to 6 built-in randomized scares"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {jumpScarePool.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {jumpScarePool.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex max-w-full items-center gap-1 rounded-md border border-rose-500/30 bg-slate-950/75 px-2 py-0.5 text-[11px] text-slate-200"
                    >
                      <span className="max-w-[140px] truncate">{item.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          void soundEngine.removeCustomJumpScareById(item.id).then(() => {
                            setJumpScarePool(soundEngine.getCustomJumpScarePoolSync());
                          });
                        }}
                        className="text-rose-300 hover:text-rose-200"
                        aria-label={`Remove ${item.name}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {SINGLE_SFX_SLOTS.map(({ slot, label }) => {
              const loadedName = customNames[slot];
              return (
                <div
                  key={slot}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-2.5 py-2"
                >
                  <div className="min-w-[120px] flex-1">
                    <div className="text-xs font-bold text-slate-100">{label}</div>
                    <div className="truncate text-[11px] text-slate-400">
                      {loadedName ? loadedName : 'Built-in audio'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePreviewSfx(slot)}
                      className="crystal-btn crystal-btn-slate min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-bold text-sky-200"
                    >
                      Test
                    </button>
                    <label className="crystal-btn crystal-btn-blue flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-white">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Load</span>
                      <input
                        type="file"
                        accept=".ogg,.wav,.m4a,.aac,audio/ogg,audio/wav,audio/aac,audio/mp4"
                        className="sr-only"
                        onChange={(e) => {
                          void handleUploadSfx(slot, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {loadedName && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.clearCustomSfx(slot);
                          setCustomNames(soundEngine.getCustomSfxNames());
                          setSfxStatus(`Restored built-in ${label.toLowerCase()} audio.`);
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-950/80 text-rose-300 hover:bg-rose-900"
                        aria-label={`Reset ${label} sound`}
                        title="Reset to built-in"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {sfxStatus && <p className="mt-2 text-[11px] font-semibold text-amber-200">{sfxStatus}</p>}
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="crystal-btn crystal-btn-blue flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-white"
          >
            <Play className="h-4 w-4 fill-white" />
            <span>Resume Mining</span>
          </button>

          <button
            type="button"
            onClick={onStartTutorial}
            className="crystal-btn crystal-btn-slate flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-amber-200 hover:text-white"
          >
            <Compass className="h-4 w-4 text-amber-300" />
            <span>Play Interactive Tutorial</span>
          </button>

          <button
            type="button"
            onClick={onWatchIntro}
            className="crystal-btn crystal-btn-slate flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-sky-200 hover:text-white"
          >
            <Film className="h-4 w-4 text-sky-300" />
            <span>Watch Anime Intro</span>
          </button>

          {onWatchEnding && (
            <div className="crystal-hud-bar rounded-xl p-2.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] font-extrabold tracking-wide text-amber-200 uppercase">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Endings
                </span>
                <span className="font-mono-num text-[10px] text-cyan-200">
                  Realms {getVisitedEnvironmentCount(state)}/{TOTAL_REALMS_FOR_ENDING} · Journal{' '}
                  {getUnlockedJournalCount(state)}/{TOTAL_JOURNAL_FOR_ENDING} · Walls{' '}
                  {state.secretWallsBroken ?? 0} · Seals {state.secretWallSeals ?? 0} · Marks{' '}
                  {state.secretWallMarks ?? 0}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {ENDING_ORDER.map((id) => {
                  const ev = evaluateEnding(id, state);
                  const label = id === 'good' ? 'Good' : id === 'bad' ? 'Bad' : 'Neutral';
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!ev.unlocked}
                      onClick={() => onWatchEnding(id)}
                      className={`crystal-btn min-h-[36px] rounded-lg px-2 py-1 text-xs font-extrabold ${
                        !ev.unlocked
                          ? 'crystal-btn-slate cursor-not-allowed text-slate-500'
                          : id === 'good'
                          ? 'crystal-btn-blue text-white'
                          : id === 'bad'
                          ? 'border-2 border-slate-950 bg-rose-600 text-white'
                          : 'crystal-btn-gold text-slate-950'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onReturnToTitle}
            className="crystal-btn crystal-btn-slate flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-slate-100"
          >
            <Home className="h-4 w-4" />
            <span>Title Menu</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-950/70"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Save Data</span>
            </button>
          ) : (
            <div className="rounded-xl border border-rose-500/60 bg-rose-950/70 p-3 text-center">
              <p className="text-xs font-bold text-rose-100">
                Erase all progress, shards, weapons, and trophies?
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="crystal-btn crystal-btn-slate min-h-[38px] flex-1 rounded-lg text-xs font-bold text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="min-h-[38px] flex-1 rounded-lg border-2 border-slate-950 bg-rose-600 text-xs font-extrabold text-white hover:bg-rose-500"
                >
                  Yes, Reset All
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
