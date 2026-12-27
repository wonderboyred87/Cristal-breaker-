import React, { useMemo, useState } from 'react';
import { BookOpen, Check, CheckCircle2, Film, Flame, Lock, Mic, RotateCcw, ShieldCheck, Skull, Sparkles } from 'lucide-react';
import { EndingId, GameState } from '../types/game';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  ENDING_DEFINITIONS,
  getAllEndingEvaluations,
  getVisitedEnvironmentCount,
  TOTAL_JOURNAL_FOR_ENDING,
  TOTAL_REALMS_FOR_ENDING,
} from '../data/endings';
import {
  getJournalUnlockStatus,
  isJournalEntryUnlocked,
  JOURNAL_ACTS,
  JOURNAL_ENTRIES,
  JournalAccent,
  JournalEntryDef,
} from '../data/journalEntries';

interface JournalPanelProps {
  state: GameState;
  onPlayFlashback: (entry: JournalEntryDef) => void;
  onWatchEnding?: (endingId?: EndingId) => void;
}

const ACCENT_CARD: Record<JournalAccent, { ring: string; tag: string; btn: string }> = {
  cyan: {
    ring: 'border-sky-400/50 hover:border-sky-300/80',
    tag: 'bg-sky-400/20 text-sky-200 border-sky-400/40',
    btn: 'crystal-btn-blue text-white',
  },
  rose: {
    ring: 'border-rose-400/50 hover:border-rose-300/80',
    tag: 'bg-rose-400/20 text-rose-200 border-rose-400/40',
    btn: 'crystal-btn-gold',
  },
  violet: {
    ring: 'border-violet-400/50 hover:border-violet-300/80',
    tag: 'bg-violet-400/20 text-violet-200 border-violet-400/40',
    btn: 'crystal-btn-purple text-white',
  },
  amber: {
    ring: 'border-amber-300/50 hover:border-amber-200/80',
    tag: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
    btn: 'crystal-btn-gold',
  },
};

export const JournalPanel: React.FC<JournalPanelProps> = ({
  state,
  onPlayFlashback,
  onWatchEnding,
}) => {
  const [selectedAct, setSelectedAct] = useState<'all' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8>('all');

  const unlockMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getJournalUnlockStatus>>();
    for (const entry of JOURNAL_ENTRIES) {
      map.set(entry.id, getJournalUnlockStatus(entry.id, state));
    }
    return map;
  }, [state]);

  const watchedSet = useMemo(
    () => new Set(state.watchedJournalIds ?? []),
    [state.watchedJournalIds]
  );

  const unlockedCount = useMemo(
    () => JOURNAL_ENTRIES.filter((entry) => isJournalEntryUnlocked(entry.id, state)).length,
    [state]
  );

  const watchedCount = useMemo(
    () =>
      JOURNAL_ENTRIES.filter(
        (entry) => isJournalEntryUnlocked(entry.id, state) && watchedSet.has(entry.id)
      ).length,
    [state, watchedSet]
  );

  const visibleEntries = useMemo(
    () =>
      selectedAct === 'all'
        ? JOURNAL_ENTRIES
        : JOURNAL_ENTRIES.filter((entry) => entry.act === selectedAct),
    [selectedAct]
  );

  const jumpToChapter = (entry: JournalEntryDef) => {
    if (selectedAct !== 'all' && selectedAct !== entry.act) {
      setSelectedAct(entry.act);
    }
    window.setTimeout(() => {
      document
        .getElementById(`journal-card-${entry.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-3 pt-3 pb-6 sm:px-5">
      <div className="crystal-panel mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="crystal-hud-bar flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
            <BookOpen className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold text-white sm:text-2xl">
              Expedition Journal
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              50 chronological chapters across eight acts. Dark-comic flashbacks unlocked in order.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="crystal-hud-bar rounded-xl px-3.5 py-2">
            <div className="font-mono-num text-sm font-extrabold text-amber-300">
              {unlockedCount} / {JOURNAL_ENTRIES.length} Recovered
            </div>
          </div>
          <div className="crystal-hud-bar flex items-center gap-1.5 rounded-xl border border-emerald-400/35 px-3 py-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
            <div className="font-mono-num text-sm font-extrabold text-emerald-300">
              {watchedCount} Watched
            </div>
          </div>
        </div>
      </div>

      {/* 3-Ending Hub (Good / Neutral / Bad) */}
      {onWatchEnding && (
        <section className="crystal-panel mb-4 rounded-2xl border border-amber-300/45 p-3.5 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-black tracking-[0.2em] text-amber-300 uppercase">
                <Sparkles className="h-3 w-3" />
                <span>Three Endings · Secret Wall Paths</span>
              </div>
              <h2 className="font-display text-base font-extrabold text-white sm:text-lg">
                Choose Your Fate Beyond the Mines
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="rounded-lg border border-sky-400/40 bg-sky-950/60 px-2.5 py-1 text-sky-200">
                Realms:{' '}
                <span className="font-mono-num">
                  {getVisitedEnvironmentCount(state)}/{TOTAL_REALMS_FOR_ENDING}
                </span>
              </span>
              <span className="rounded-lg border border-violet-400/40 bg-violet-950/60 px-2.5 py-1 text-violet-200">
                Journal:{' '}
                <span className="font-mono-num">
                  {unlockedCount}/{TOTAL_JOURNAL_FOR_ENDING}
                </span>
              </span>
              <span className="rounded-lg border border-cyan-400/40 bg-cyan-950/60 px-2.5 py-1 text-cyan-200">
                Walls: <span className="font-mono-num">{state.secretWallsBroken ?? 0}</span>
              </span>
              <span className="rounded-lg border border-emerald-400/40 bg-emerald-950/60 px-2.5 py-1 text-emerald-200">
                Seals: <span className="font-mono-num">{state.secretWallSeals ?? 0}</span>
              </span>
              <span className="rounded-lg border border-rose-400/40 bg-rose-950/60 px-2.5 py-1 text-rose-200">
                Marks: <span className="font-mono-num">{state.secretWallMarks ?? 0}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {getAllEndingEvaluations(state).map((ev) => {
              const def = ENDING_DEFINITIONS[ev.id];
              const borderClass =
                ev.id === 'good'
                  ? ev.unlocked
                    ? 'border-emerald-400/75'
                    : 'border-emerald-500/35'
                  : ev.id === 'bad'
                  ? ev.unlocked
                    ? 'border-rose-400/80'
                    : 'border-rose-500/35'
                  : ev.unlocked
                  ? 'border-amber-300/75'
                  : 'border-amber-400/35';
              const badgeClass =
                ev.id === 'good'
                  ? 'bg-slate-950 text-emerald-200 border-emerald-400/80 shadow-md'
                  : ev.id === 'bad'
                  ? 'bg-slate-950 text-rose-200 border-rose-400/80 shadow-md'
                  : 'bg-slate-950 text-amber-200 border-amber-300/80 shadow-md';
              const Icon =
                ev.id === 'good' ? ShieldCheck : ev.id === 'bad' ? Flame : Sparkles;

              return (
                <article
                  key={ev.id}
                  data-ending-card={ev.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-slate-950/90 ${borderClass}`}
                >
                  <div className="relative h-28 w-full overflow-hidden bg-slate-950">
                    <img
                      src={resolveAssetUrl(def.coverImage)}
                      alt={def.title}
                      className={`h-full w-full object-cover transition duration-300 ${
                        ev.unlocked ? 'opacity-90' : 'opacity-30 grayscale'
                      }`}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                    <div className="absolute top-2 right-2 left-2 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-black tracking-wider uppercase ${badgeClass}`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{def.badge}</span>
                      </span>
                      {ev.seen ? (
                        <span className="rounded-md border border-emerald-400/60 bg-emerald-950/90 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-200 uppercase">
                          Seen
                        </span>
                      ) : !ev.unlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-600/70 bg-slate-950/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 uppercase">
                          <Lock className="h-2.5 w-2.5" />
                          Locked
                        </span>
                      ) : (
                        <span className="rounded-md border border-sky-400/60 bg-sky-950/90 px-1.5 py-0.5 text-[10px] font-extrabold text-sky-200 uppercase">
                          Unlocked
                        </span>
                      )}
                    </div>
                    <h3 className="font-display absolute right-2.5 bottom-2 left-2.5 truncate text-sm font-extrabold text-white drop-shadow">
                      {def.title}
                    </h3>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                    <ul className="space-y-1 text-[11px]">
                      {ev.requirements.map((req) => (
                        <li
                          key={req.label}
                          className={`flex items-center justify-between gap-2 ${
                            req.met ? 'text-emerald-300' : 'text-slate-300'
                          }`}
                        >
                          <span className="truncate">{req.label}</span>
                          <span className="font-mono-num shrink-0 font-bold">
                            {Math.min(req.current, req.target)}/{req.target}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      disabled={!ev.unlocked}
                      onClick={() => onWatchEnding(ev.id)}
                      data-watch-ending={ev.id}
                      className={`crystal-btn flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold ${
                        !ev.unlocked
                          ? 'crystal-btn-slate cursor-not-allowed text-slate-500'
                          : ev.id === 'good'
                          ? 'crystal-btn-blue text-white'
                          : ev.id === 'bad'
                          ? 'border-2 border-slate-950 bg-rose-600 text-white hover:bg-rose-500'
                          : 'crystal-btn-gold text-slate-950'
                      }`}
                    >
                      {ev.seen ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Replay {def.badge.split(' ')[0]}</span>
                        </>
                      ) : ev.unlocked ? (
                        <>
                          <Film className="h-3.5 w-3.5" />
                          <span>Watch {def.badge.split(' ')[0]}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Locked</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Act Filter Tabs */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter journal by act">
        <button
          type="button"
          role="tab"
          aria-selected={selectedAct === 'all'}
          onClick={() => setSelectedAct('all')}
          className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
            selectedAct === 'all'
              ? 'border-amber-300/75 bg-amber-400/20 text-amber-100'
              : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-500'
          }`}
        >
          All ({JOURNAL_ENTRIES.length})
        </button>
        {JOURNAL_ACTS.map((act) => {
          const actEntries = JOURNAL_ENTRIES.filter((e) => e.act === act.act);
          const actUnlocked = actEntries.filter((e) => unlockMap.get(e.id)?.unlocked).length;
          const active = selectedAct === act.act;
          return (
            <button
              key={act.act}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedAct(act.act)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                active
                  ? 'border-sky-300/80 bg-sky-400/20 text-sky-100'
                  : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-500'
              }`}
            >
              <span>{act.label}</span>
              <span className="ml-1.5 font-mono-num text-[10px] text-slate-400">
                {actUnlocked}/{actEntries.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Chronological Chapter Strip */}
      <div className="mb-4 flex max-w-full items-center gap-1.5 overflow-x-auto pb-1">
        {JOURNAL_ENTRIES.map((entry) => {
          const unlocked = Boolean(unlockMap.get(entry.id)?.unlocked);
          const watched = unlocked && watchedSet.has(entry.id);
          const inView = selectedAct === 'all' || selectedAct === entry.act;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => jumpToChapter(entry)}
              title={`${entry.code}: ${unlocked ? entry.title : 'Locked'}${watched ? ' (Watched)' : ''}`}
              className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 font-mono-num text-[10px] font-black tracking-wider transition ${
                watched
                  ? 'border-emerald-400/75 bg-emerald-400/20 text-emerald-200 hover:bg-emerald-400/30'
                  : unlocked
                  ? 'border-amber-300/70 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                  : inView
                  ? 'border-slate-700/80 bg-slate-900/80 text-slate-400 hover:border-slate-500'
                  : 'border-slate-800/70 bg-slate-950/60 text-slate-600'
              }`}
            >
              <span>{entry.code}</span>
              {watched && <Check className="h-2.5 w-2.5 text-emerald-300" />}
              {!unlocked && <Lock className="h-2.5 w-2.5" />}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {visibleEntries.map((entry) => {
          const status = unlockMap.get(entry.id) ?? getJournalUnlockStatus(entry.id, state);
          const unlocked = status.unlocked;
          const watched = unlocked && watchedSet.has(entry.id);
          const style = ACCENT_CARD[entry.accent];
          const lockMessage = status.blockedByChapter
            ? `Unlock ${status.blockedByChapter} first`
            : entry.unlockHint;

          return (
            <article
              key={entry.id}
              id={`journal-card-${entry.id}`}
              className={`crystal-panel flex flex-col overflow-hidden rounded-2xl border transition ${
                watched
                  ? 'border-emerald-400/60 hover:border-emerald-300/85'
                  : unlocked
                  ? style.ring
                  : 'border-slate-700/70 opacity-85'
              }`}
            >
              {/* Comic Cover Art Frame */}
              <div className="relative h-40 w-full overflow-hidden bg-slate-950 sm:h-44">
                <img
                  src={resolveAssetUrl(entry.coverImage)}
                  alt={unlocked ? entry.title : `Locked chapter ${entry.chapter}`}
                  style={unlocked ? { filter: entry.panels[0]?.imageFilter } : undefined}
                  className={`h-full w-full object-cover transition duration-300 ${
                    unlocked ? 'scale-100 hover:scale-105' : 'scale-105 opacity-22 grayscale blur-[3px]'
                  }`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />

                <div className="absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-black tracking-wider uppercase backdrop-blur-sm ${
                        unlocked
                          ? style.tag
                          : 'border-slate-600/60 bg-slate-900/80 text-slate-400'
                      }`}
                    >
                      {entry.code}
                    </span>
                    <span className="rounded-md border border-slate-600/60 bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 backdrop-blur-sm">
                      Act {entry.act}
                    </span>
                    {unlocked && entry.creepy && (
                      <span className="flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-950/85 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-200 backdrop-blur-sm">
                        <Skull className="h-2.5 w-2.5" />
                        <span>Dark</span>
                      </span>
                    )}
                  </div>
                  {watched && (
                    <span
                      data-journal-watched={entry.id}
                      className="flex shrink-0 items-center gap-1 rounded-md border border-emerald-400/70 bg-emerald-950/90 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-emerald-200 uppercase shadow backdrop-blur-sm"
                    >
                      <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                      <span>Watched</span>
                    </span>
                  )}
                </div>

                {!unlocked && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-500/60 bg-slate-950/90">
                      <Lock className="h-4 w-4 text-slate-300" />
                    </div>
                    <span className="text-[11px] font-extrabold text-amber-200">
                      {lockMessage}
                    </span>
                  </div>
                )}

                <div className="absolute right-3 bottom-2 left-3">
                  <h2 className="font-display truncate text-base font-extrabold text-white drop-shadow sm:text-lg">
                    {unlocked ? entry.title : `Sealed Chapter ${entry.chapter}`}
                  </h2>
                  <p className="truncate text-[11px] font-medium text-slate-300">
                    {unlocked ? entry.foundAt : entry.actTitle}
                  </p>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <Mic className="h-3 w-3 shrink-0 text-slate-400" />
                      <span className="truncate">
                        {unlocked ? `${entry.speaker} · ${entry.voiceLabel}` : 'Unheard Voice'}
                      </span>
                    </span>
                    {unlocked && (() => {
                      const recordedPanels = entry.panels.filter((p) => Boolean(p.audioSrc)).length;
                      const label =
                        recordedPanels === entry.panels.length
                          ? 'Recorded'
                          : recordedPanels > 0
                          ? 'Partial'
                          : 'Narrated';
                      return (
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] ${
                            recordedPanels > 0
                              ? 'bg-sky-400/15 text-sky-300'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {label}
                        </span>
                      );
                    })()}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {unlocked
                      ? `“${entry.excerpt}”`
                      : status.blockedByChapter
                      ? `Recover ${status.blockedByChapter} before this chapter can be unlocked.`
                      : `Milestone: ${entry.unlockHint}.`}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onPlayFlashback(entry)}
                  className={`crystal-btn flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold sm:text-sm ${
                    unlocked ? style.btn : 'crystal-btn-slate cursor-not-allowed text-slate-500'
                  }`}
                >
                  {unlocked ? (
                    watched ? (
                      <>
                        <RotateCcw className="h-4 w-4" />
                        <span>Replay Flashback</span>
                      </>
                    ) : (
                      <>
                        <Film className="h-4 w-4" />
                        <span>Watch Flashback</span>
                      </>
                    )
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>Locked</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
