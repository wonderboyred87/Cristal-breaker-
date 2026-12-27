import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  ChevronLeft,
  ChevronRight,
  Home,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { EndingId, GameState } from '../types/game';
import { ENDING_DEFINITIONS } from '../data/endings';
import { MATERIALS } from '../data/materials';
import { JOURNAL_ENTRIES } from '../data/journalEntries';
import { formatNum } from '../utils/format';
import { getDifficultyProfile } from '../utils/gameLogic';

interface EndingCinematicModalProps {
  state: GameState;
  endingId?: EndingId;
  initialSoundEnabled: boolean;
  onClose: () => void;
  onReturnToTitle?: () => void;
  onToggleSoundPreference?: (enabled: boolean) => void;
}

const BRAVE_MINERS: { name: string; role: string }[] = [
  { name: 'Old Smith Torin', role: 'Forger of the Hinges' },
  { name: 'Foreman Garrick', role: 'Lantern of the Deep' },
  { name: 'Sister Vael', role: 'Abbey Choir Novice' },
  { name: 'Archivist Kess', role: 'Keeper of the Charts' },
  { name: 'The Grave-Warden', role: 'Holder of the Sky Key' },
  { name: 'The Mad Pilgrim', role: 'Seer in the Dark' },
  { name: 'The Chronicler', role: 'Voice of the Fifty Seals' },
  { name: 'The Horned Keeper', role: 'Freed from the Throne' },
];

interface ParticleDef {
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  color: string;
}

const PRISM_COLORS = [
  'bg-sky-200 shadow-[0_0_10px_rgba(186,230,253,0.95)]',
  'bg-amber-200 shadow-[0_0_10px_rgba(253,230,138,0.95)]',
  'bg-violet-200 shadow-[0_0_10px_rgba(221,214,254,0.95)]',
  'bg-emerald-200 shadow-[0_0_10px_rgba(167,243,208,0.95)]',
  'bg-rose-200 shadow-[0_0_10px_rgba(254,205,211,0.95)]',
];

const GOOD_COLORS = [
  'bg-amber-200 shadow-[0_0_12px_rgba(253,230,138,0.95)]',
  'bg-emerald-200 shadow-[0_0_12px_rgba(167,243,208,0.95)]',
  'bg-sky-100 shadow-[0_0_12px_rgba(224,242,254,0.95)]',
  'bg-yellow-200 shadow-[0_0_12px_rgba(254,240,138,0.95)]',
];

const BAD_COLORS = [
  'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.95)]',
  'bg-fuchsia-500 shadow-[0_0_12px_rgba(217,70,239,0.95)]',
  'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]',
  'bg-slate-400 shadow-[0_0_8px_rgba(148,163,184,0.65)]',
];

function getParticlesForEnding(endingId: EndingId): ParticleDef[] {
  const palette =
    endingId === 'good' ? GOOD_COLORS : endingId === 'bad' ? BAD_COLORS : PRISM_COLORS;
  return Array.from({ length: 24 }, (_, i) => ({
    left: `${3 + ((i * 41 + 11) % 94)}%`,
    top: `${4 + ((i * 61 + 17) % 90)}%`,
    size: 2 + (i % 4),
    delay: `${((i * 0.37) % 4.8).toFixed(2)}s`,
    duration: `${(4.0 + (i % 5) * 1.1).toFixed(2)}s`,
    color: palette[i % palette.length],
  }));
}

function playEndingActCue(
  ctx: AudioContext,
  dest: AudioNode,
  actIndex: number,
  endingId: EndingId
) {
  const now = ctx.currentTime + 0.03;
  const playTone = (
    type: OscillatorType,
    start: number,
    dur: number,
    f0: number,
    f1: number,
    gainPeak: number
  ) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gainPeak, start + Math.min(0.08, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.08);
  };

  const playNoise = (start: number, dur: number, filterType: BiquadFilterType, f0: number, f1: number, gainPeak: number) => {
    const sr = ctx.sampleRate || 44100;
    const buf = ctx.createBuffer(1, Math.max(1, Math.floor(sr * (dur + 0.05))), sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(f0, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, f1), start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gainPeak, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + dur + 0.06);
  };

  if (endingId === 'good') {
    if (actIndex === 0) {
      [293.66, 369.99, 440.0, 587.33].forEach((f, i) => {
        playTone('sine', now + i * 0.14, 3.8, f, f * 1.002, 0.05);
      });
    } else if (actIndex === 1) {
      [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
        playTone('triangle', now + i * 0.2, 3.4, f, f * 1.002, 0.045);
      });
    } else if (actIndex === 2) {
      [329.63, 440.0, 523.25, 659.25].forEach((f, i) => {
        playTone('sine', now + i * 0.22, 4.2, f, f * 0.999, 0.045);
      });
    } else {
      [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
        playTone('sine', now + i * 0.14, 6.0, f, f * 1.002, 0.04);
      });
    }
    return;
  }

  if (endingId === 'bad') {
    if (actIndex === 0) {
      playNoise(now, 1.1, 'lowpass', 720, 95, 0.22);
      playTone('sawtooth', now, 2.4, 92.5, 46.25, 0.085);
      playTone('sine', now + 0.08, 1.8, 130.81, 61.74, 0.12);
    } else if (actIndex === 1) {
      [82.41, 116.54, 155.56].forEach((f, i) => {
        playTone('sawtooth', now + i * 0.18, 4.0, f, f * 0.985, 0.032);
      });
      playTone('sine', now + 0.4, 3.6, 55.0, 51.91, 0.1);
    } else if (actIndex === 2) {
      playNoise(now, 1.4, 'bandpass', 580, 180, 0.14);
      [73.42, 103.83, 155.56].forEach((f) => {
        playTone('triangle', now, 4.6, f, f * 0.99, 0.05);
      });
    } else {
      playTone('sine', now, 5.8, 65.41, 58.27, 0.09);
      playTone('sine', now + 0.8, 3.8, 311.13, 293.66, 0.028);
    }
    return;
  }

  if (actIndex === 0) {
    // Epic Final Shard strike + crystalline shatter
    playTone('sine', now, 2.2, 110, 32, 0.24);
    playNoise(now, 0.9, 'lowpass', 950, 120, 0.2);
    [0, 0.06, 0.12, 0.2, 0.28, 0.38].forEach((off, i) => {
      playTone('sine', now + off, 0.9, 1320 + i * 320, 980 + i * 210, 0.055);
    });
  } else if (actIndex === 1) {
    // Shattering glass sky blooming into radiant D-major chord
    playNoise(now, 0.8, 'highpass', 2400, 900, 0.14);
    [293.66, 369.99, 440.0, 587.33].forEach((f, i) => {
      playTone('triangle', now + 0.1 + i * 0.14, 4.6, f, f * 1.003, 0.055);
    });
  } else if (actIndex === 2) {
    // Warm morning breeze + golden chime arpeggio
    playNoise(now, 2.6, 'bandpass', 420, 880, 0.08);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone('sine', now + 0.2 + i * 0.28, 2.8, f, f * 0.998, 0.048);
    });
  } else if (actIndex === 3) {
    // Solemn radiant memorial choir pad + distant temple chime
    [220.0, 277.18, 329.63, 440.0].forEach((f) => {
      playTone('sine', now, 5.4, f, f * 0.997, 0.036);
    });
    playTone('sine', now + 0.5, 4.0, 880.0, 876.0, 0.045);
  } else {
    // Triumphant final horizon bell + soaring resolve chord
    [293.66, 440.0, 587.33, 739.99, 880.0].forEach((f, i) => {
      playTone('sine', now + i * 0.16, 6.2, f, f * 1.002, 0.042);
    });
    playTone('triangle', now, 4.8, 146.83, 146.83, 0.06);
  }
}

export const EndingCinematicModal: React.FC<EndingCinematicModalProps> = ({
  state,
  endingId = 'neutral',
  initialSoundEnabled,
  onClose,
  onReturnToTitle,
  onToggleSoundPreference,
}) => {
  const endingDef = ENDING_DEFINITIONS[endingId];
  const acts = endingDef.acts;
  const particles = useMemo(() => getParticlesForEnding(endingId), [endingId]);
  const [actIdx, setActIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(!initialSoundEnabled);
  const [progress, setProgress] = useState(0);
  const [reachedFinaleEnd, setReachedFinaleEnd] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [exiting, setExiting] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scoreRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    sfxBus: GainNode;
    padA: OscillatorNode;
    padB: OscillatorNode;
    padC: OscillatorNode;
  } | null>(null);
  const finishedRef = useRef(false);
  const isPausedRef = useRef(isPaused);
  const reachedEndRef = useRef(reachedFinaleEnd);
  const actTokenRef = useRef(0);
  const actElapsedMsRef = useRef(0);
  const useFallbackTimerRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);
  const advancingRef = useRef(false);

  isPausedRef.current = isPaused;
  reachedEndRef.current = reachedFinaleEnd;

  const safeIdx = Math.min(actIdx, Math.max(0, acts.length - 1));
  const act = acts[safeIdx];
  const isFinalAct = safeIdx === acts.length - 1;
  const actFrames = useMemo(
    () =>
      act.frames && act.frames.length > 0
        ? act.frames
        : [{ image: act.image, alt: act.alt, motionClass: act.motionClass }],
    [act]
  );
  const activeFrameIdx = useMemo(() => {
    if (actFrames.length <= 1) return 0;
    const clamped = Math.max(0, Math.min(99.99, progress));
    return Math.min(actFrames.length - 1, Math.floor((clamped / 100) * actFrames.length));
  }, [actFrames.length, progress]);

  const clearPendingAdvance = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    advancingRef.current = false;
  }, []);

  const resetActProgress = useCallback(() => {
    clearPendingAdvance();
    actElapsedMsRef.current = 0;
    useFallbackTimerRef.current = false;
    setProgress(0);
  }, [clearPendingAdvance]);

  const discoveredCount = useMemo(
    () => Object.values(state.trophies ?? {}).filter((t) => Boolean(t?.discovered)).length,
    [state.trophies]
  );
  const difficultyLabel = getDifficultyProfile(state.settings.difficulty).label;

  const closeCleanly = useCallback(
    (goTitle = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearPendingAdvance();
      setExiting(true);
      try {
        audioRef.current?.pause();
      } catch {
        // ignore
      }
      window.setTimeout(() => {
        if (goTitle && onReturnToTitle) {
          onReturnToTitle();
        }
        onClose();
      }, 240);
    },
    [clearPendingAdvance, onClose, onReturnToTitle]
  );

  const goNext = useCallback(() => {
    resetActProgress();
    setActIdx((prev) => {
      if (prev + 1 < acts.length) return prev + 1;
      setReachedFinaleEnd(true);
      return prev;
    });
  }, [acts.length, resetActProgress]);

  const goPrev = useCallback(() => {
    resetActProgress();
    setReachedFinaleEnd(false);
    setActIdx((prev) => Math.max(0, prev - 1));
  }, [resetActProgress]);

  const replayAll = useCallback(() => {
    resetActProgress();
    setActIdx(0);
    setIsPaused(false);
    setReachedFinaleEnd(false);
    setReplayNonce((n) => n + 1);
  }, [resetActProgress]);

  // Build lush uplifting Web Audio ambient pad + finale cue bus
  useEffect(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = !isMuted && !isPaused ? 0.045 : 0.0001;
      const sfxBus = ctx.createGain();
      sfxBus.gain.value = !isMuted && !isPaused ? 0.65 : 0.0001;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 540;

      const padA = ctx.createOscillator();
      const padB = ctx.createOscillator();
      const padC = ctx.createOscillator();
      padA.type = 'sine';
      padB.type = 'triangle';
      padC.type = 'sine';
      padA.frequency.value = 146.83; // D3
      padB.frequency.value = 220.0; // A3
      padC.frequency.value = 293.66; // D4

      const gA = ctx.createGain();
      const gB = ctx.createGain();
      const gC = ctx.createGain();
      gA.gain.value = 0.45;
      gB.gain.value = 0.3;
      gC.gain.value = 0.22;

      padA.connect(gA);
      padB.connect(gB);
      padC.connect(gC);
      gA.connect(filter);
      gB.connect(filter);
      gC.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);
      sfxBus.connect(ctx.destination);

      padA.start();
      padB.start();
      padC.start();

      scoreRef.current = { ctx, master, sfxBus, padA, padB, padC };
    } catch {
      scoreRef.current = null;
    }

    return () => {
      const s = scoreRef.current;
      scoreRef.current = null;
      if (s) {
        try {
          s.padA.stop();
          s.padB.stop();
          s.padC.stop();
          void s.ctx.close();
        } catch {
          // ignore
        }
      } else if (ctx) {
        void ctx.close().catch(() => {});
      }
    };
  }, []);

  // Shift harmonic pad mood per act + fire act audio cue
  useEffect(() => {
    const s = scoreRef.current;
    if (!s) return;
    try {
      const [fA, fB, fC] = endingDef.chords[safeIdx] ?? endingDef.chords[0];
      const now = s.ctx.currentTime;
      s.padA.frequency.setTargetAtTime(fA, now, 0.8);
      s.padB.frequency.setTargetAtTime(fB, now, 0.8);
      s.padC.frequency.setTargetAtTime(fC, now, 0.8);

      if (!isMuted && !isPaused) {
        if (s.ctx.state === 'suspended') {
          void s.ctx.resume().catch(() => {});
        }
        playEndingActCue(s.ctx, s.sfxBus, safeIdx, endingId);
      }
    } catch {
      // ignore
    }
  }, [safeIdx, replayNonce, endingId, endingDef.chords]);

  useEffect(() => {
    const s = scoreRef.current;
    if (!s) return;
    try {
      const now = s.ctx.currentTime;
      s.master.gain.setTargetAtTime(!isMuted && !isPaused ? 0.045 : 0.0001, now, 0.3);
      s.sfxBus.gain.setTargetAtTime(!isMuted && !isPaused ? 0.65 : 0.0001, now, 0.15);
      if (!isMuted && !isPaused && s.ctx.state === 'suspended') {
        void s.ctx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
  }, [isMuted, isPaused]);

  // Narration audio playback (strictly scoped by per-act token so late events never skip acts)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const token = ++actTokenRef.current;
    clearPendingAdvance();
    actElapsedMsRef.current = 0;
    setProgress(0);

    if (!act.audioSrc) {
      // Good/Bad endings rely smoothly on the dt-based timer + bespoke Web Audio score
      try {
        audio.pause();
        audio.removeAttribute('src');
      } catch {
        // ignore
      }
      useFallbackTimerRef.current = true;
      return;
    }

    useFallbackTimerRef.current = false;

    try {
      audio.pause();
    } catch {
      // ignore
    }
    audio.src = resolveAssetUrl(act.audioSrc);
    audio.muted = isMuted;
    audio.volume = 0.95;
    try {
      audio.currentTime = 0;
      audio.load();
    } catch {
      // ignore
    }

    const scheduleAdvance = () => {
      if (actTokenRef.current !== token || advancingRef.current || isPausedRef.current) return;
      advancingRef.current = true;
      setProgress(100);
      if (safeIdx + 1 < acts.length) {
        // Brief cinematic breath between finale scenes
        advanceTimerRef.current = window.setTimeout(() => {
          advanceTimerRef.current = null;
          if (actTokenRef.current !== token || isPausedRef.current) {
            advancingRef.current = false;
            return;
          }
          actElapsedMsRef.current = 0;
          useFallbackTimerRef.current = false;
          setProgress(0);
          setActIdx((prev) => (prev === safeIdx ? prev + 1 : prev));
        }, 650);
      } else {
        setReachedFinaleEnd(true);
      }
    };

    const onEnded = () => {
      if (actTokenRef.current !== token || isPausedRef.current || reachedEndRef.current) return;
      // Ignore spurious ended events emitted before playback actually started
      if (audio.duration && Number.isFinite(audio.duration) && audio.currentTime < Math.min(0.8, audio.duration * 0.5)) {
        return;
      }
      scheduleAdvance();
    };

    const onError = () => {
      if (actTokenRef.current !== token) return;
      useFallbackTimerRef.current = true;
    };

    const onPlaying = () => {
      if (actTokenRef.current !== token) return;
      useFallbackTimerRef.current = false;
    };

    const onTimeUpdate = () => {
      if (actTokenRef.current !== token || advancingRef.current) return;
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
        setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
      }
    };

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('timeupdate', onTimeUpdate);

    if (!isPausedRef.current && !reachedEndRef.current) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (actTokenRef.current === token) {
            useFallbackTimerRef.current = true;
          }
        });
      }
    }

    return () => {
      clearPendingAdvance();
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('timeupdate', onTimeUpdate);
    };
  }, [act.audioSrc, safeIdx, acts.length, replayNonce, clearPendingAdvance]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !act.audioSrc) return;
    if (isPaused) {
      clearPendingAdvance();
      audio.pause();
    } else if (audio.ended && !reachedFinaleEnd) {
      goNext();
    } else if (!audio.ended && !reachedFinaleEnd) {
      const token = actTokenRef.current;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (actTokenRef.current === token) {
            useFallbackTimerRef.current = true;
          }
        });
      }
    }
  }, [act.audioSrc, isPaused, reachedFinaleEnd, clearPendingAdvance, goNext]);

  // Dt-based fallback timer (NEVER reads stale progress state across act transitions)
  useEffect(() => {
    if (isPaused || reachedFinaleEnd) return;
    const token = actTokenRef.current;
    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const dt = Math.min(500, Math.max(0, now - lastTick));
      lastTick = now;

      if (actTokenRef.current !== token || advancingRef.current) return;
      const audio = audioRef.current;
      const hasAudio = Boolean(act.audioSrc);
      const audioActivelyPlaying =
        hasAudio &&
        audio &&
        !audio.paused &&
        !audio.ended &&
        audio.readyState >= 2 &&
        !audio.error;

      if (audioActivelyPlaying) {
        return;
      }

      // If audio is still loading and play() has not failed, don't burn the fallback timer
      const audioStillBuffering =
        hasAudio && audio && !useFallbackTimerRef.current && !audio.error && audio.readyState < 2;
      if (audioStillBuffering) {
        return;
      }

      // Only advance via timer when autoplay is blocked, audio errored, omitted, or stalled
      actElapsedMsRef.current += dt;
      const pct = Math.min(100, (actElapsedMsRef.current / act.durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        if (actTokenRef.current !== token || advancingRef.current) return;
        advancingRef.current = true;
        if (safeIdx + 1 < acts.length) {
          actElapsedMsRef.current = 0;
          useFallbackTimerRef.current = false;
          setProgress(0);
          setActIdx((prev) => (prev === safeIdx ? prev + 1 : prev));
        } else {
          setReachedFinaleEnd(true);
        }
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [safeIdx, acts.length, act.audioSrc, act.durationMs, isPaused, reachedFinaleEnd, replayNonce]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCleanly(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeCleanly, goNext, goPrev]);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    onToggleSoundPreference?.(!nextMuted);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-ending-id={endingId}
      aria-label={`Crystal Breaker ${endingDef.badge}: ${endingDef.title}`}
      className={`fixed inset-0 z-[90] h-dvh w-screen overflow-clip bg-slate-950 transition-opacity duration-300 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes endingStrike {
          0% { transform: scale(1.16) translate(-10px, 6px); filter: brightness(1.3); }
          3% { transform: scale(1.14) translate(8px, -5px); }
          7% { transform: scale(1.11) translate(-4px, 3px); }
          12% { transform: scale(1.08) translate(0, 0); filter: brightness(1.05); }
          100% { transform: scale(1.15) translate(0, -1%); filter: brightness(1); }
        }
        @keyframes endingBreak {
          0% { transform: scale(1.16); filter: blur(2.5px) brightness(1.42); }
          7% { transform: scale(1.1); filter: blur(0px) brightness(1.06); }
          100% { transform: scale(1.03) translateY(-1.5%); filter: brightness(1); }
        }
        @keyframes endingSurface {
          0% { transform: scale(1.12) translateY(3%); }
          100% { transform: scale(1.04) translateY(-2.5%); }
        }
        @keyframes endingMemorial {
          0% { transform: scale(1.04); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1.14) translateY(-1.5%); }
        }
        @keyframes endingHorizon {
          0% { transform: scale(1.14) translateY(2%); }
          100% { transform: scale(1.02) translateY(-1%); }
        }
        @keyframes endingFlashBurst {
          0% { opacity: 0.85; }
          12% { opacity: 0.28; }
          30% { opacity: 0.08; }
          100% { opacity: 0; }
        }
        @keyframes endingSunRotate {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes endingMoteRise {
          0% { transform: translate3d(0, 24px, 0) scale(0.75); opacity: 0; }
          18% { opacity: 0.95; }
          85% { opacity: 0.7; }
          100% { transform: translate3d(-16px, -135px, 0) scale(0.35); opacity: 0; }
        }
        @keyframes endingPrismFall {
          0% { transform: translate3d(0, -35px, 0) rotate(0deg); opacity: 0; }
          14% { opacity: 0.95; }
          86% { opacity: 0.8; }
          100% { transform: translate3d(26px, 140px, 0) rotate(160deg); opacity: 0; }
        }
        @keyframes endingFadeUp {
          0% { opacity: 0; transform: translateY(16px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .ending-motion-strike { animation: endingStrike 14s ease-out forwards; }
        .ending-motion-break { animation: endingBreak 12s cubic-bezier(0.16,1,0.3,1) forwards; }
        .ending-motion-surface { animation: endingSurface 13s ease-out forwards; }
        .ending-motion-memorial { animation: endingMemorial 18s ease-in-out forwards; }
        .ending-motion-horizon { animation: endingHorizon 14s ease-out forwards; }
        @media (prefers-reduced-motion: reduce) {
          .ending-motion-strike, .ending-motion-break, .ending-motion-surface,
          .ending-motion-memorial, .ending-motion-horizon, .ending-particle,
          .ending-flash, .ending-sunbeams {
            animation: none !important;
          }
        }
      `}</style>

      <audio ref={audioRef} preload="auto" />

      {/* Full-Screen Painted Ending Canvas with Multi-Frame Crossfade */}
      <div className="absolute inset-0 overflow-clip" data-ending-frame-count={actFrames.length}>
        {actFrames.map((frame, frameIdx) => {
          const isCurrentFrame = frameIdx === activeFrameIdx;
          const isRevealed = frameIdx <= activeFrameIdx;
          return (
            <img
              key={`${act.id}-f${frameIdx}-${replayNonce}`}
              src={resolveAssetUrl(frame.image)}
              alt={frame.alt}
              data-ending-frame-idx={frameIdx}
              data-ending-frame-active={isCurrentFrame ? 'true' : 'false'}
              style={{
                animationPlayState: isPaused || !isRevealed ? 'paused' : 'running',
              }}
              className={`absolute inset-0 h-full w-full object-cover will-change-transform transition-opacity duration-[1600ms] ease-in-out ${
                frame.motionClass
              } ${isCurrentFrame ? 'z-[2] opacity-100' : 'z-[1] opacity-0'}`}
            />
          );
        })}

        {/* Subtle Rotating Dawn God-Rays for Freedom / Horizon / Good Acts */}
        {(act.atmosphere === 'prism' ||
          act.atmosphere === 'horizon' ||
          act.atmosphere === 'sanctuary' ||
          act.atmosphere === 'kingdom') && (
          <div
            aria-hidden="true"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(254,243,199,0.16) 14deg, transparent 32deg, rgba(186,230,253,0.14) 52deg, transparent 74deg, rgba(253,230,138,0.14) 110deg, transparent 140deg)',
              animation: 'endingSunRotate 42s linear infinite',
              animationPlayState: isPaused ? 'paused' : 'running',
            }}
            className="ending-sunbeams pointer-events-none absolute top-[22%] left-1/2 z-10 h-[140vmax] w-[140vmax] opacity-65 mix-blend-screen"
          />
        )}
      </div>

      {/* Act-Specific Sunburst / Shatter / Breach Flash */}
      {(act.atmosphere === 'shatter' ||
        act.atmosphere === 'prism' ||
        act.atmosphere === 'fracture' ||
        act.atmosphere === 'eclipse') && (
        <div
          key={`${act.id}-flash-${replayNonce}`}
          aria-hidden="true"
          style={{
            animation: 'endingFlashBurst 2.4s ease-out forwards',
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
          className={`ending-flash pointer-events-none absolute inset-0 z-10 ${
            act.atmosphere === 'fracture' || act.atmosphere === 'eclipse'
              ? 'bg-[radial-gradient(circle_at_center,rgba(244,63,94,0.8)_0%,rgba(126,34,206,0.4)_42%,transparent_76%)]'
              : act.atmosphere === 'shatter'
              ? 'bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.95)_0%,rgba(56,189,248,0.55)_40%,transparent_75%)]'
              : 'bg-[radial-gradient(circle_at_top,rgba(254,243,199,0.92)_0%,rgba(251,191,36,0.45)_45%,transparent_78%)]'
          }`}
        />
      )}

      {/* Floating Shards / Lantern Motes / Ash Overlay */}
      <div
        aria-hidden="true"
        data-ending-atmosphere={act.atmosphere}
        className="pointer-events-none absolute inset-0 z-[14] overflow-clip"
      >
        {particles.map((p, i) => {
          const falling =
            act.atmosphere === 'prism' ||
            act.atmosphere === 'shatter' ||
            act.atmosphere === 'fracture' ||
            act.atmosphere === 'eclipse';
          return (
            <span
              key={`${act.id}-p-${i}`}
              className={`ending-particle absolute ${
                falling ? 'rotate-45 rounded-[2px]' : 'rounded-full'
              } ${p.color}`}
              style={{
                left: p.left,
                top: p.top,
                width: `${falling ? p.size + 3 : p.size}px`,
                height: `${falling ? p.size + 6 : p.size}px`,
                animation: `${
                  falling ? 'endingPrismFall' : 'endingMoteRise'
                } ${p.duration} ${p.delay} ease-in-out infinite`,
                animationPlayState: isPaused ? 'paused' : 'running',
              }}
            />
          );
        })}
      </div>

      {/* Gentle Edge Scrims */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[16] bg-gradient-to-b ${
          endingId === 'bad'
            ? 'from-slate-950/75 via-rose-950/15 to-slate-950/95'
            : 'from-slate-950/65 via-transparent to-slate-950/90'
        }`}
      />

      {/* Top Controls Bar */}
      <div className="pointer-events-auto absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`shrink-0 rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-black tracking-wider uppercase backdrop-blur-sm sm:text-xs ${
              endingId === 'good'
                ? 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100'
                : endingId === 'bad'
                ? 'border-rose-400/70 bg-rose-600/25 text-rose-100'
                : 'border-amber-300/60 bg-amber-400/20 text-amber-200'
            }`}
          >
            {act.label}
          </span>
          <div className="min-w-0">
            <h2 className="font-display truncate text-xs font-extrabold text-white drop-shadow sm:text-base">
              {act.title}
            </h2>
            <div className="hidden items-center gap-2 truncate text-[11px] text-slate-200/90 sm:flex">
              <span className="truncate">
                {endingDef.badge} · {safeIdx + 1} of {acts.length}
              </span>
              {actFrames.length > 1 && (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-500/40 bg-slate-950/60 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-slate-200"
                  data-ending-shot-indicator={`${activeFrameIdx + 1}/${actFrames.length}`}
                >
                  {actFrames.map((_, fIdx) => (
                    <span
                      key={fIdx}
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${
                        fIdx === activeFrameIdx
                          ? endingId === 'good'
                            ? 'bg-emerald-300'
                            : endingId === 'bad'
                            ? 'bg-rose-400'
                            : 'bg-amber-300'
                          : 'bg-slate-500/60'
                      }`}
                    />
                  ))}
                  <span className="ml-0.5">
                    Shot {activeFrameIdx + 1}/{actFrames.length}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute ending cinematic' : 'Mute ending cinematic'}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-300/50 bg-slate-950/80 text-white backdrop-blur-sm transition hover:border-amber-300"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-slate-300" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-300" />
            )}
          </button>

          <button
            type="button"
            onClick={() => closeCleanly(false)}
            className="flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300/60 bg-slate-950/85 px-3 text-xs font-extrabold tracking-wide text-white uppercase backdrop-blur-sm transition hover:border-amber-300 sm:px-4"
          >
            <span>{reachedFinaleEnd ? 'Close' : 'Skip'}</span>
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Act IV Memorial Tribute Roll (Brave Miners of the Crystal Mines) */}
      {act.atmosphere === 'memorial' && (
        <div
          key={`memorial-${replayNonce}`}
          data-ending-memorial="true"
          style={{ animation: 'endingFadeUp 0.65s ease-out forwards' }}
          className="pointer-events-none absolute inset-x-0 top-14 z-25 flex justify-center px-3 sm:top-16 sm:px-4"
        >
          <div className="w-full max-w-3xl rounded-2xl border border-amber-300/50 bg-slate-950/80 px-3.5 py-2.5 text-center shadow-2xl backdrop-blur-md sm:px-6 sm:py-3.5">
            <p className="text-[10px] font-black tracking-[0.22em] text-amber-300 uppercase sm:text-xs">
              In Memory of Those Who Walked the Crystal Mines
            </p>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 sm:mt-2.5 sm:grid-cols-4 sm:gap-x-4 sm:gap-y-2">
              {BRAVE_MINERS.map((miner) => (
                <div key={miner.name} className="min-w-0">
                  <div className="truncate font-display text-xs font-extrabold text-amber-50 sm:text-sm">
                    {miner.name}
                  </div>
                  <div className="truncate text-[10px] text-slate-300">
                    {miner.role}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Act V Final Title Card & Player Collection Summary */}
      {isFinalAct && (
        <div
          key={`finale-card-${replayNonce}`}
          data-ending-finale-card="true"
          style={{ animation: 'endingFadeUp 0.65s ease-out forwards' }}
          className="pointer-events-auto absolute inset-x-0 top-16 bottom-36 z-25 flex items-center justify-center px-4 sm:top-20 sm:bottom-40 md:justify-end md:pr-10 lg:pr-16"
        >
          <div
            className={`w-full max-w-xl rounded-3xl border bg-slate-950/80 px-5 py-5 text-center shadow-[0_20px_60px_rgba(2,6,23,0.88)] backdrop-blur-md sm:px-7 sm:py-6 ${
              endingId === 'good'
                ? 'border-emerald-300/65'
                : endingId === 'bad'
                ? 'border-rose-500/65'
                : 'border-sky-200/55'
            }`}
          >
            <div
              className={`flex items-center justify-center gap-2 text-[11px] font-black tracking-[0.26em] uppercase ${
                endingId === 'good'
                  ? 'text-emerald-300'
                  : endingId === 'bad'
                  ? 'text-rose-300'
                  : 'text-amber-300'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{endingDef.finalHeadline}</span>
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <h1 className="font-display mt-1 text-3xl font-black tracking-tight text-white drop-shadow-[0_4px_18px_rgba(56,189,248,0.55)] sm:text-5xl">
              Crystal Breaker
            </h1>
            <p className="mt-1 text-xs font-semibold text-slate-200/90 sm:text-sm">
              {endingDef.finalSubtext}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/75 p-3 text-center sm:grid-cols-6">
              <div>
                <div className="text-[10px] font-semibold text-slate-300">Shards</div>
                <div className="font-mono-num text-xs font-extrabold text-sky-300 sm:text-sm">
                  {formatNum(state.totalShardsCollected)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-300">Points</div>
                <div className="font-mono-num text-xs font-extrabold text-amber-300 sm:text-sm">
                  {formatNum(state.totalPointsEarned)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-300">Broken</div>
                <div className="font-mono-num text-xs font-extrabold text-white sm:text-sm">
                  {formatNum(state.totalMaterialsBroken)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-300">Walls</div>
                <div className="font-mono-num text-xs font-extrabold text-cyan-300 sm:text-sm">
                  {formatNum(state.secretWallsBroken ?? 0)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-300">Veins</div>
                <div className="font-mono-num text-xs font-extrabold text-emerald-300 sm:text-sm">
                  {discoveredCount}/{MATERIALS.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-300">Journal</div>
                <div className="font-mono-num text-xs font-extrabold text-violet-300 sm:text-sm">
                  {(state.watchedJournalIds?.length ?? 0)}/{JOURNAL_ENTRIES.length}
                </div>
              </div>
            </div>
            <div className="mt-2 text-[11px] font-semibold text-slate-300">
              Mode: {difficultyLabel} · Seals {state.secretWallSeals ?? 0} · Marks {state.secretWallMarks ?? 0}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => closeCleanly(false)}
                className="crystal-btn crystal-btn-blue flex min-h-[42px] items-center gap-1.5 rounded-xl px-5 text-xs font-extrabold text-white sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>Keep Mining</span>
              </button>
              <button
                type="button"
                onClick={replayAll}
                className="crystal-btn crystal-btn-slate flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-amber-200 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay Ending</span>
              </button>
              {onReturnToTitle && (
                <button
                  type="button"
                  onClick={() => closeCleanly(true)}
                  className="crystal-btn crystal-btn-slate flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-slate-100 sm:text-sm"
                >
                  <Home className="h-4 w-4" />
                  <span>Title Menu</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Narration Caption + Timeline Controls */}
      <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 px-4 pt-6 pb-4 sm:px-6 sm:pb-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
          <div
            key={`${act.id}-cap-${replayNonce}`}
            style={{ animation: 'endingFadeUp 0.45s ease-out forwards' }}
            className={`rounded-xl border bg-slate-950/88 px-4 py-2.5 shadow-xl backdrop-blur-sm sm:px-6 sm:py-3.5 ${act.accentClass}`}
          >
            <p className="font-display text-center text-xs leading-snug font-bold tracking-wide text-slate-50 sm:text-base">
              “{act.caption}”
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                disabled={actIdx === 0}
                aria-label="Previous finale scene"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-400/60 bg-slate-950/85 text-white transition hover:border-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? 'Resume ending' : 'Pause ending'}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-400/60 bg-slate-950/85 text-white transition hover:border-amber-300"
              >
                {isPaused ? <Play className="h-4 w-4 fill-white" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={replayAll}
                aria-label="Replay ending from start"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-400/60 bg-slate-950/85 text-white transition hover:border-amber-300"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 items-center gap-1.5">
              {acts.map((item, idx) => {
                const fill = idx < safeIdx ? 100 : idx === safeIdx ? progress : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Jump to ${item.title}`}
                    onClick={() => {
                      resetActProgress();
                      setReachedFinaleEnd(false);
                      setActIdx(idx);
                    }}
                    className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-slate-500/50 transition hover:ring-amber-300"
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-150 ${
                        endingId === 'good'
                          ? 'bg-gradient-to-r from-emerald-300 via-amber-200 to-sky-300'
                          : endingId === 'bad'
                          ? 'bg-gradient-to-r from-rose-500 via-fuchsia-500 to-red-400'
                          : 'bg-gradient-to-r from-sky-300 via-amber-300 to-rose-300'
                      }`}
                      style={{ width: `${fill}%` }}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => (isFinalAct ? closeCleanly(false) : goNext())}
              aria-label={isFinalAct ? 'Finish ending' : 'Next finale scene'}
              className="crystal-btn crystal-btn-gold flex min-h-[38px] items-center gap-1 rounded-xl px-3 text-xs font-extrabold text-slate-950 sm:px-4"
            >
              <span>{isFinalAct ? 'Finish' : 'Next'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
