import React, { useCallback, useEffect, useRef, useState } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  JournalAccent,
  JournalAtmosphere,
  JournalEntryDef,
  PanelMotion,
  VoiceProfile,
} from '../data/journalEntries';
import {
  getBiomeDroneProfile,
  playJournalAmbienceTick,
  playJournalPanelSfx,
  resolveJournalAmbienceBiome,
} from '../utils/journalSfx';

interface ComicFlashbackModalProps {
  entry: JournalEntryDef;
  initialSoundEnabled: boolean;
  onClose: () => void;
  onToggleSoundPreference?: (enabled: boolean) => void;
}

const ACCENT_STYLES: Record<
  JournalAccent,
  { border: string; badge: string; bar: string; sfx: string; speaker: string }
> = {
  cyan: {
    border: 'border-sky-400/75',
    badge: 'bg-sky-400 text-slate-950',
    bar: 'from-sky-400 to-cyan-200',
    sfx: 'text-sky-200 drop-shadow-[0_4px_0_rgba(2,6,23,0.95)]',
    speaker: 'text-sky-300',
  },
  rose: {
    border: 'border-rose-400/75',
    badge: 'bg-rose-400 text-slate-950',
    bar: 'from-rose-500 to-amber-300',
    sfx: 'text-rose-200 drop-shadow-[0_4px_0_rgba(2,6,23,0.95)]',
    speaker: 'text-rose-300',
  },
  violet: {
    border: 'border-violet-400/75',
    badge: 'bg-violet-400 text-slate-950',
    bar: 'from-violet-400 to-sky-300',
    sfx: 'text-violet-200 drop-shadow-[0_4px_0_rgba(2,6,23,0.95)]',
    speaker: 'text-violet-300',
  },
  amber: {
    border: 'border-amber-300/80',
    badge: 'bg-amber-300 text-slate-950',
    bar: 'from-amber-400 to-rose-400',
    sfx: 'text-amber-200 drop-shadow-[0_4px_0_rgba(2,6,23,0.95)]',
    speaker: 'text-amber-300',
  },
};

function getMotionAnimation(motion: PanelMotion, durationMs: number): string {
  const secs = Math.max(8, Math.round(durationMs / 100) / 10);
  switch (motion) {
    case 'pan-right':
      return `comicPanRight ${secs}s ease-out forwards`;
    case 'shake-in':
      return `comicShakeIn ${secs}s ease-out forwards`;
    case 'zoom-out':
      return `comicZoomOut ${secs}s ease-out forwards`;
    case 'dutch-push':
      return `comicDutchPush ${secs}s cubic-bezier(0.22,1,0.36,1) forwards`;
    case 'drift-up':
      return `comicDriftUp ${secs}s ease-out forwards`;
    case 'pulse-zoom':
      return `comicPulseZoom ${secs}s ease-in-out forwards`;
    case 'rack-reveal':
      return `comicRackReveal ${secs}s cubic-bezier(0.16,1,0.3,1) forwards`;
    case 'zoom-in':
    default:
      return `comicZoomIn ${secs}s ease-out forwards`;
  }
}

interface AtmosphereMote {
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  opacity: number;
}

const ATMOSPHERE_MOTES: AtmosphereMote[] = Array.from({ length: 18 }, (_, i) => {
  const seed = (i * 37 + 13) % 100;
  const seed2 = (i * 53 + 29) % 100;
  return {
    left: `${4 + (seed % 92)}%`,
    top: `${6 + (seed2 % 88)}%`,
    size: 2 + (i % 4),
    delay: `${((i * 0.43) % 5.2).toFixed(2)}s`,
    duration: `${(4.2 + (i % 5) * 1.15).toFixed(2)}s`,
    opacity: 0.35 + (i % 4) * 0.14,
  };
});

function isHeavyImpactSfx(sfxText: string): boolean {
  return /SHATTER|THUNDER|CLANG|ROAR|ZAP|KRAKOOM|BOOM|CRACK/i.test(sfxText);
}

function getMoteClass(atmosphere: JournalAtmosphere): string {
  switch (atmosphere) {
    case 'embers':
      return 'bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.9)]';
    case 'spores':
      return 'bg-emerald-200 shadow-[0_0_8px_rgba(110,231,183,0.85)]';
    case 'stars':
      return 'bg-sky-100 shadow-[0_0_7px_rgba(186,230,253,0.95)]';
    case 'lightning':
      return 'bg-violet-200 shadow-[0_0_10px_rgba(196,181,253,0.95)]';
    case 'void':
      return 'bg-rose-300/80 shadow-[0_0_9px_rgba(251,113,133,0.7)]';
    case 'ash':
    default:
      return 'bg-slate-200/85 shadow-[0_0_4px_rgba(226,232,240,0.65)]';
  }
}

function getMoteAnimation(atmosphere: JournalAtmosphere): string {
  switch (atmosphere) {
    case 'embers':
      return 'moteRise';
    case 'spores':
      return 'moteFloat';
    case 'stars':
      return 'moteTwinkle';
    case 'lightning':
      return 'moteSpark';
    case 'void':
      return 'moteSink';
    case 'ash':
    default:
      return 'moteFall';
  }
}

const FEMALE_VOICE_HINTS = /female|hazel|libby|sonia|serena|martha|karen|samantha|victoria|kate|susan|zira|eva|moira|tessa/i;
const MALE_VOICE_HINTS = /\bmale\b|george|ryan|oliver|daniel|arthur|david|mark|james|thomas|richard|gordon|fred|alex|guy|christopher/i;

function pickSpeechVoice(profile: VoiceProfile): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    const lang = voice.lang.toLowerCase();
    if (!lang.startsWith('en')) continue;
    let score = lang.startsWith('en-gb') ? 4 : lang.startsWith('en-ie') || lang.startsWith('en-au') ? 2 : 1;
    const isFemale = FEMALE_VOICE_HINTS.test(voice.name);
    const isMale = MALE_VOICE_HINTS.test(voice.name);
    if (profile.preferGender === 'female') {
      if (isFemale) score += 3;
      else if (isMale) score -= 2;
    } else {
      if (isMale) score += 3;
      else if (isFemale) score -= 2;
    }
    if (/natural|neural|google uk/i.test(voice.name)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best ?? voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? null;
}

function cancelSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore speech cancel errors
  }
}

export const ComicFlashbackModal: React.FC<ComicFlashbackModalProps> = ({
  entry,
  initialSoundEnabled,
  onClose,
  onToggleSoundPreference,
}) => {
  const [panelIdx, setPanelIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(!initialSoundEnabled);
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const finishedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const speechTokenRef = useRef(0);
  const speechActiveRef = useRef(false);
  const ambienceRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    sfxBus: GainNode;
    oscA: OscillatorNode;
    oscB: OscillatorNode;
  } | null>(null);

  const panels = entry.panels;
  const panel = panels[Math.min(panelIdx, panels.length - 1)];
  const accent = ACCENT_STYLES[entry.accent];
  const hasStudioClip = Boolean(panel.audioSrc);
  const biome = resolveJournalAmbienceBiome(entry);
  const activeAtmosphere = panel.atmosphere ?? entry.atmosphere;
  const heavySfx = isHeavyImpactSfx(panel.sfxText);
  const showLightningFlash = Boolean(panel.flashEffect || activeAtmosphere === 'lightning');

  const playPanelStorySfx = useCallback(() => {
    const amb = ambienceRef.current;
    if (!amb || isMuted || isPaused) return;
    try {
      if (amb.ctx.state === 'suspended') {
        void amb.ctx.resume().catch(() => {});
      }
      playJournalPanelSfx(
        amb.ctx,
        amb.sfxBus,
        panel.sfxText,
        Boolean(entry.creepy),
        hasStudioClip
      );
    } catch {
      // ignore Web Audio errors
    }
  }, [entry.creepy, hasStudioClip, isMuted, isPaused, panel.sfxText]);

  // Biome-matched Dark Souls ambience bed across all 50 flashback entries
  useEffect(() => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = !isMuted && !isPaused ? 0.036 : 0.0001;

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = !isMuted && !isPaused ? 0.55 : 0.0001;

      const droneProfile = getBiomeDroneProfile(biome, Boolean(entry.creepy));
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = droneProfile.filterHz;
      filter.Q.value = 1.6;

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      oscA.frequency.value = droneProfile.freqA;
      oscB.frequency.value = droneProfile.freqB;

      const gainA = ctx.createGain();
      const gainB = ctx.createGain();
      gainA.gain.value = 0.45;
      gainB.gain.value = 0.35;

      oscA.connect(gainA);
      oscB.connect(gainB);
      gainA.connect(filter);
      gainB.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);
      sfxBus.connect(ctx.destination);

      oscA.start();
      oscB.start();
      ambienceRef.current = { ctx, master, sfxBus, oscA, oscB };
    } catch {
      ambienceRef.current = null;
    }

    return () => {
      const amb = ambienceRef.current;
      ambienceRef.current = null;
      if (amb) {
        try {
          amb.oscA.stop();
          amb.oscB.stop();
          void amb.ctx.close();
        } catch {
          // ignore
        }
      } else if (ctx) {
        void ctx.close().catch(() => {});
      }
    };
  }, [biome, entry.creepy]);

  useEffect(() => {
    const amb = ambienceRef.current;
    if (!amb) return;
    try {
      const droneTarget = !isMuted && !isPaused ? (hasStudioClip ? 0.025 : 0.04) : 0.0001;
      const sfxTarget = !isMuted && !isPaused ? 0.55 : 0.0001;
      amb.master.gain.cancelScheduledValues(amb.ctx.currentTime);
      amb.master.gain.setTargetAtTime(droneTarget, amb.ctx.currentTime, 0.25);
      amb.sfxBus.gain.cancelScheduledValues(amb.ctx.currentTime);
      amb.sfxBus.gain.setTargetAtTime(sfxTarget, amb.ctx.currentTime, 0.12);
      if (!isMuted && !isPaused && amb.ctx.state === 'suspended') {
        void amb.ctx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
  }, [isMuted, isPaused, hasStudioClip]);

  // Fire story-matched panel SFX whenever entering or replaying a panel
  useEffect(() => {
    playPanelStorySfx();
  }, [panelIdx, replayNonce, playPanelStorySfx]);

  // Soft periodic biome ambience pulse (drips, embers, wind, electric buzz, heartbeat)
  useEffect(() => {
    if (isMuted || isPaused) return;
    const intervalMs = entry.creepy ? 4600 : 5800;
    const id = window.setInterval(() => {
      const amb = ambienceRef.current;
      if (!amb) return;
      try {
        if (amb.ctx.state === 'running') {
          playJournalAmbienceTick(amb.ctx, amb.sfxBus, biome, Boolean(entry.creepy));
        }
      } catch {
        // ignore
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [biome, entry.creepy, isMuted, isPaused]);

  const closeCleanly = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    speechTokenRef.current += 1;
    speechActiveRef.current = false;
    cancelSpeech();
    setExiting(true);
    try {
      audioRef.current?.pause();
    } catch {
      // ignore
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    window.setTimeout(onClose, 200);
  }, [onClose]);

  const goNext = useCallback(() => {
    speechTokenRef.current += 1;
    speechActiveRef.current = false;
    cancelSpeech();
    setProgress(0);
    setPanelIdx((prev) => {
      if (prev + 1 < panels.length) return prev + 1;
      closeCleanly();
      return prev;
    });
  }, [panels.length, closeCleanly]);

  const goPrev = useCallback(() => {
    speechTokenRef.current += 1;
    speechActiveRef.current = false;
    cancelSpeech();
    setProgress(0);
    setPanelIdx((prev) => Math.max(0, prev - 1));
  }, []);

  const replayPanel = useCallback(() => {
    speechTokenRef.current += 1;
    speechActiveRef.current = false;
    cancelSpeech();
    setProgress(0);
    setIsPaused(false);
    setReplayNonce((n) => n + 1);
    const audio = audioRef.current;
    if (audio && panel.audioSrc) {
      audio.currentTime = 0;
      if (!isMuted) {
        void audio.play().catch(() => {});
      }
    }
  }, [isMuted, panel.audioSrc]);

  // Cancel any active narration on unmount
  useEffect(() => {
    return () => {
      speechTokenRef.current += 1;
      speechActiveRef.current = false;
      cancelSpeech();
    };
  }, []);

  // Studio-recorded audio playback when panel.audioSrc is provided
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!panel.audioSrc) {
      try {
        audio.pause();
        if (audio.getAttribute('src')) {
          audio.removeAttribute('src');
          audio.load();
        }
      } catch {
        // ignore
      }
      return;
    }

    cancelSpeech();
    speechActiveRef.current = false;

    audio.src = resolveAssetUrl(panel.audioSrc);
    audio.muted = isMuted;
    audio.volume = 0.94;
    audio.currentTime = 0;
    setProgress(0);

    if (!isPaused) {
      void audio.play().catch(() => {});
    }

    const onEnded = () => {
      if (!isPaused) {
        goNext();
      }
    };

    const onTimeUpdate = () => {
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
        setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
      }
    };

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('timeupdate', onTimeUpdate);
    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('timeupdate', onTimeUpdate);
    };
  }, [panel.audioSrc, panelIdx, replayNonce]);

  // Tuned Web Speech API narration for chapters without studio audio clips
  useEffect(() => {
    if (panel.audioSrc) return;
    setProgress(0);

    if (
      isPaused ||
      isMuted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      speechActiveRef.current = false;
      cancelSpeech();
      return;
    }

    const token = ++speechTokenRef.current;
    cancelSpeech();

    const startSpeech = () => {
      if (speechTokenRef.current !== token || finishedRef.current) return;
      try {
        const utterance = new SpeechSynthesisUtterance(panel.caption);
        const voice = pickSpeechVoice(entry.voiceProfile);
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang || 'en-GB';
        utterance.pitch = entry.voiceProfile.pitch;
        utterance.rate = entry.voiceProfile.rate;
        utterance.volume = 0.96;

        utterance.onstart = () => {
          if (speechTokenRef.current === token) {
            speechActiveRef.current = true;
          }
        };
        utterance.onend = () => {
          if (speechTokenRef.current !== token) return;
          speechActiveRef.current = false;
          setProgress(100);
          window.setTimeout(() => {
            if (speechTokenRef.current === token && !finishedRef.current) {
              goNext();
            }
          }, 350);
        };
        utterance.onerror = () => {
          if (speechTokenRef.current === token) {
            speechActiveRef.current = false;
          }
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        speechActiveRef.current = false;
      }
    };

    const startId = window.setTimeout(startSpeech, 80);
    return () => {
      window.clearTimeout(startId);
      if (speechTokenRef.current === token) {
        speechTokenRef.current += 1;
        speechActiveRef.current = false;
        cancelSpeech();
      }
    };
  }, [panel.audioSrc, panel.caption, panelIdx, isPaused, isMuted, replayNonce, entry.voiceProfile, goNext]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !panel.audioSrc) return;
    audio.muted = isMuted;
  }, [isMuted, panel.audioSrc]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !panel.audioSrc) return;
    if (isPaused) {
      audio.pause();
    } else if (!audio.ended) {
      void audio.play().catch(() => {});
    }
  }, [isPaused, panel.audioSrc]);

  useEffect(() => {
    if (isPaused) return;
    const startedAt = Date.now() - (progress / 100) * panel.fallbackMs;
    const maxSpeechHoldMs = panel.fallbackMs + 12000;
    const id = window.setInterval(() => {
      const audio = audioRef.current;
      if (
        panel.audioSrc &&
        audio &&
        !audio.paused &&
        audio.currentTime > 0.1 &&
        Number.isFinite(audio.duration)
      ) {
        return;
      }
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(99, (elapsed / panel.fallbackMs) * 100);
      if (!panel.audioSrc && speechActiveRef.current && elapsed < maxSpeechHoldMs) {
        setProgress(pct);
        return;
      }
      const finalPct = Math.min(100, (elapsed / panel.fallbackMs) * 100);
      setProgress(finalPct);
      if (finalPct >= 100) {
        window.clearInterval(id);
        goNext();
      }
    }, 120);
    timerRef.current = id;
    return () => window.clearInterval(id);
  }, [panelIdx, isPaused, panel.audioSrc, panel.fallbackMs, replayNonce, goNext]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCleanly();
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
    if (nextMuted) {
      speechActiveRef.current = false;
      cancelSpeech();
    }
    onToggleSoundPreference?.(!nextMuted);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${entry.title} Comic Flashback`}
      className={`fixed inset-0 z-[85] h-dvh w-screen overflow-hidden bg-black transition-opacity duration-200 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes comicZoomIn {
          0% { transform: scale(1.02); }
          100% { transform: scale(1.13); }
        }
        @keyframes comicZoomOut {
          0% { transform: scale(1.14); }
          100% { transform: scale(1.02); }
        }
        @keyframes comicPanRight {
          0% { transform: scale(1.12) translateX(-3%); }
          100% { transform: scale(1.12) translateX(3%); }
        }
        @keyframes comicShakeIn {
          0% { transform: scale(1.16) translate(-10px, 6px); }
          2% { transform: scale(1.15) translate(9px, -5px); }
          4% { transform: scale(1.14) translate(-6px, -4px); }
          6% { transform: scale(1.13) translate(4px, 3px); }
          9% { transform: scale(1.12) translate(0, 0); }
          100% { transform: scale(1.05) translate(0, 0); }
        }
        @keyframes comicDutchPush {
          0% { transform: scale(1.06) rotate(-1.6deg) translate(-1.5%, 1%); }
          100% { transform: scale(1.16) rotate(0.9deg) translate(1.5%, -1%); }
        }
        @keyframes comicDriftUp {
          0% { transform: scale(1.13) translateY(3.5%); }
          100% { transform: scale(1.11) translateY(-3%); }
        }
        @keyframes comicPulseZoom {
          0% { transform: scale(1.03); }
          25% { transform: scale(1.09); }
          50% { transform: scale(1.06); }
          75% { transform: scale(1.13); }
          100% { transform: scale(1.15); }
        }
        @keyframes comicRackReveal {
          0% { transform: scale(1.18) translateY(-1%); filter: blur(4px) brightness(0.72); }
          18% { transform: scale(1.12) translateY(0%); filter: blur(0px) brightness(1.08); }
          100% { transform: scale(1.05) translateY(0%); filter: blur(0px) brightness(1); }
        }
        @keyframes comicSfxPop {
          0% { opacity: 0; transform: scale(0.6) rotate(-8deg); }
          18% { opacity: 1; transform: scale(1.08) rotate(-5deg); }
          100% { opacity: 0.92; transform: scale(1) rotate(-6deg); }
        }
        @keyframes comicSfxImpact {
          0% { opacity: 0; transform: scale(1.55) rotate(-10deg); }
          12% { opacity: 1; transform: scale(0.96) rotate(-3deg); }
          22% { opacity: 1; transform: scale(1.08) rotate(-7deg); }
          35% { opacity: 0.96; transform: scale(1) rotate(-5deg); }
          100% { opacity: 0.92; transform: scale(1.02) rotate(-6deg); }
        }
        @keyframes comicCaptionFade {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes dreadVignettePulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 0.85; }
        }
        @keyframes comicLightningFlash {
          0% { opacity: 0.72; }
          4% { opacity: 0.08; }
          8% { opacity: 0.45; }
          14% { opacity: 0; }
          62% { opacity: 0; }
          64% { opacity: 0.34; }
          68% { opacity: 0; }
          100% { opacity: 0; }
        }
        @keyframes moteFall {
          0% { transform: translate3d(0, -12px, 0); opacity: 0; }
          15% { opacity: 0.85; }
          85% { opacity: 0.75; }
          100% { transform: translate3d(18px, 110px, 0); opacity: 0; }
        }
        @keyframes moteRise {
          0% { transform: translate3d(0, 18px, 0) scale(0.8); opacity: 0; }
          18% { opacity: 0.95; }
          82% { opacity: 0.75; }
          100% { transform: translate3d(-16px, -125px, 0) scale(0.45); opacity: 0; }
        }
        @keyframes moteFloat {
          0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.25; }
          50% { transform: translate3d(14px, -24px, 0); opacity: 0.85; }
        }
        @keyframes moteTwinkle {
          0%, 100% { transform: scale(0.6); opacity: 0.15; }
          50% { transform: scale(1.35); opacity: 0.95; }
        }
        @keyframes moteSpark {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 0; }
          12% { opacity: 1; }
          45% { transform: translate3d(-24px, 28px, 0) scale(0.6); opacity: 0.45; }
          100% { transform: translate3d(18px, -40px, 0) scale(0.2); opacity: 0; }
        }
        @keyframes moteSink {
          0% { transform: translate3d(0, -14px, 0) scale(1.1); opacity: 0; }
          30% { opacity: 0.7; }
          100% { transform: translate3d(-12px, 65px, 0) scale(0.4); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .comic-motion-layer, .comic-mote, .comic-flash-burst {
            animation: none !important;
          }
        }
      `}</style>

      <audio ref={audioRef} preload="auto" />

      {/* Full-Screen Animated Comic Panel */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          key={`${panel.id}-${replayNonce}`}
          src={resolveAssetUrl(panel.image)}
          alt={panel.alt}
          style={{
            animation: getMotionAnimation(panel.motion, panel.fallbackMs),
            animationPlayState: isPaused ? 'paused' : 'running',
            filter: panel.imageFilter,
          }}
          className="comic-motion-layer h-full w-full object-cover will-change-transform"
        />
      </div>

      {/* Atmospheric Particle Layer (ash, embers, spores, stars, void, lightning sparks) */}
      {activeAtmosphere && (
        <div
          aria-hidden="true"
          data-atmosphere={activeAtmosphere}
          className="pointer-events-none absolute inset-0 z-[14] overflow-hidden"
        >
          {ATMOSPHERE_MOTES.map((mote, i) => (
            <span
              key={`${panel.id}-mote-${i}`}
              className={`comic-mote absolute rounded-full ${getMoteClass(activeAtmosphere)}`}
              style={{
                left: mote.left,
                top: mote.top,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                opacity: mote.opacity,
                animation: `${getMoteAnimation(activeAtmosphere)} ${mote.duration} ${mote.delay} ease-in-out infinite`,
                animationPlayState: isPaused ? 'paused' : 'running',
              }}
            />
          ))}
        </div>
      )}

      {/* Dramatic Lightning / Impact Flash Pulse */}
      {showLightningFlash && (
        <div
          key={`${panel.id}-flash-${replayNonce}`}
          aria-hidden="true"
          className="comic-flash-burst pointer-events-none absolute inset-0 z-[15] bg-gradient-to-b from-violet-200/75 via-sky-100/35 to-transparent mix-blend-screen"
          style={{
            animation: 'comicLightningFlash 7.5s ease-out infinite',
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
        />
      )}

      {/* Subtle Halftone Comic Ink Overlay & Vignette */}
      <div
        aria-hidden="true"
        style={
          entry.creepy
            ? {
                animation: 'dreadVignettePulse 4.5s ease-in-out infinite',
                animationPlayState: isPaused ? 'paused' : 'running',
              }
            : undefined
        }
        className={`pointer-events-none absolute inset-0 z-10 ${
          entry.creepy
            ? 'bg-[radial-gradient(circle_at_center,transparent_38%,rgba(30,0,8,0.82)_100%)]'
            : 'bg-[radial-gradient(circle_at_center,transparent_45%,rgba(0,0,0,0.72)_100%)]'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-20 mix-blend-multiply"
        style={{
          backgroundImage: 'radial-gradient(rgba(0,0,0,0.8) 1px, transparent 0)',
          backgroundSize: '6px 6px',
        }}
      />

      {/* Crisp Comic Panel Inner Frame Lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 z-20 rounded-xl border-2 border-slate-100/20 shadow-[inset_0_0_0_2px_rgba(0,0,0,0.85)] sm:inset-3"
      />

      {/* Dynamic Comic Sound-Effect Stamp */}
      <div
        key={`${panel.id}-sfx-${replayNonce}`}
        aria-hidden="true"
        style={{
          animation: heavySfx
            ? 'comicSfxImpact 0.72s cubic-bezier(0.16,1,0.3,1) forwards'
            : 'comicSfxPop 0.55s cubic-bezier(0.22,1,0.36,1) forwards',
          animationPlayState: isPaused ? 'paused' : 'running',
        }}
        className={`pointer-events-none absolute z-20 font-display text-2xl font-black tracking-wider uppercase italic select-none sm:text-5xl ${
          accent.sfx
        } ${
          panel.sfxPos === 'top-left'
            ? 'top-20 left-5 sm:top-24 sm:left-10'
            : panel.sfxPos === 'mid-right'
            ? 'top-1/3 right-5 sm:right-12'
            : 'top-20 right-5 sm:top-24 sm:right-10'
        }`}
      >
        {panel.sfxText}
      </div>

      {/* Top Controls Bar */}
      <div className="pointer-events-auto absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 font-mono-num text-[10px] font-black tracking-wider uppercase sm:text-xs ${accent.badge}`}
          >
            {entry.code}
          </span>
          <div className="min-w-0">
            <h2 className="font-display truncate text-xs font-extrabold text-white drop-shadow sm:text-base">
              {entry.title}
            </h2>
            <p className="hidden truncate text-[11px] text-slate-300 sm:block">
              Flashback · Panel {panelIdx + 1} of {panels.length} · {entry.speaker}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute flashback narration' : 'Mute flashback narration'}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-400/50 bg-slate-950/80 text-slate-100 backdrop-blur-sm transition hover:border-sky-300"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-slate-300" />
            ) : (
              <Volume2 className="h-4 w-4 text-sky-400" />
            )}
          </button>

          <button
            type="button"
            onClick={closeCleanly}
            className="flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300/60 bg-slate-950/85 px-3 text-xs font-extrabold tracking-wide text-white uppercase backdrop-blur-sm transition hover:border-rose-300 hover:bg-rose-950/70 sm:px-4"
          >
            <span>Skip</span>
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Graphic-Novel Caption Box + Navigation Controls */}
      <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/78 to-transparent px-4 pt-10 pb-4 sm:px-6 sm:pb-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
          {/* Comic Caption Box with Speaker Voice Tag */}
          <div
            key={`${panel.id}-cap`}
            style={{ animation: 'comicCaptionFade 0.35s ease-out forwards' }}
            className={`rounded-xl border-2 bg-slate-950/92 px-4 py-3 shadow-[0_6px_0_rgba(0,0,0,0.85)] backdrop-blur-sm sm:px-6 sm:py-4 ${accent.border}`}
          >
            <div className="mb-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-extrabold tracking-widest uppercase sm:text-[11px]">
              <Mic className={`h-3 w-3 ${accent.speaker}`} />
              <span className={accent.speaker}>{entry.speaker}</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400">{entry.speakerRole}</span>
              <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[9px] text-slate-300">
                {hasStudioClip ? 'Recorded · SFX' : 'Narrated · SFX'}
              </span>
            </div>
            <p className="font-display text-center text-sm leading-snug font-bold tracking-wide text-slate-50 sm:text-lg">
              “{panel.caption}”
            </p>
          </div>

          {/* Segmented Progress Bar + Playback Controls */}
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                disabled={panelIdx === 0}
                aria-label="Previous panel"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-500/60 bg-slate-950/85 text-white transition hover:border-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? 'Resume flashback' : 'Pause flashback'}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-500/60 bg-slate-950/85 text-white transition hover:border-sky-300"
              >
                {isPaused ? <Play className="h-4 w-4 fill-white" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={replayPanel}
                aria-label="Replay panel"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-500/60 bg-slate-950/85 text-white transition hover:border-sky-300"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 items-center gap-1.5">
              {panels.map((p, idx) => {
                const fill = idx < panelIdx ? 100 : idx === panelIdx ? progress : 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Jump to panel ${idx + 1}`}
                    onClick={() => {
                      setProgress(0);
                      setPanelIdx(idx);
                    }}
                    className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-slate-600/50 transition hover:ring-sky-300"
                  >
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-150 ${accent.bar}`}
                      style={{ width: `${fill}%` }}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label={panelIdx + 1 < panels.length ? 'Next panel' : 'Finish flashback'}
              className="crystal-btn crystal-btn-blue flex min-h-[38px] items-center gap-1 rounded-xl px-3 text-xs font-extrabold text-white sm:px-4"
            >
              <span>{panelIdx + 1 < panels.length ? 'Next' : 'Finish'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
