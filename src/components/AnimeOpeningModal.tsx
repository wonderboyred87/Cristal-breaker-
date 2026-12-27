import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Play, Volume2, VolumeX } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';

interface AnimeOpeningModalProps {
  initialSoundEnabled: boolean;
  onFinish: () => void;
  onToggleSoundPreference?: (enabled: boolean) => void;
}

interface SubtitleBeat {
  start: number;
  end: number;
  text: string;
  accent?: 'cyan' | 'rose' | 'gold';
}

const SUBTITLE_BEATS: SubtitleBeat[] = [
  { start: 0.3, end: 7.25, text: 'Beneath ten shattered realms… the deep veins sing.', accent: 'cyan' },
  { start: 7.35, end: 13.7, text: 'One pickaxe. Every strike echoes into the abyss.', accent: 'cyan' },
  { start: 14.0, end: 18.85, text: 'Shatter the core… before the silence breaks.', accent: 'gold' },
  { start: 19.3, end: 24.55, text: 'Something ancient is listening… in the dark.', accent: 'rose' },
];

export const AnimeOpeningModal: React.FC<AnimeOpeningModalProps> = ({
  initialSoundEnabled,
  onFinish,
  onToggleSoundPreference,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(29.55);
  const [isMuted, setIsMuted] = useState(!initialSoundEnabled);
  const [autoplayNeedsTap, setAutoplayNeedsTap] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [exiting, setExiting] = useState(false);

  const completeOpening = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    try {
      videoRef.current?.pause();
    } catch {
      // ignore pause errors
    }
    window.setTimeout(() => {
      onFinish();
    }, 220);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        completeOpening();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !initialSoundEnabled;
    video.volume = 0.85;

    const tryStart = async () => {
      try {
        await video.play();
      } catch {
        // Browser blocked unmuted autoplay; retry muted so video never stalls
        try {
          video.muted = true;
          setIsMuted(true);
          if (initialSoundEnabled) {
            setAutoplayNeedsTap(true);
          }
          await video.play();
        } catch {
          setAutoplayNeedsTap(true);
        }
      }
    };

    void tryStart();
  }, [initialSoundEnabled]);

  const handleToggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setAutoplayNeedsTap(false);
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted && video.paused) {
        void video.play().catch(() => {});
      }
    }
    onToggleSoundPreference?.(!nextMuted);
  };

  const handleTapForAudio = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setIsMuted(false);
    setAutoplayNeedsTap(false);
    void video.play().catch(() => {});
    onToggleSoundPreference?.(true);
  };

  const activeSubtitle = SUBTITLE_BEATS.find(
    (b) => currentTime >= b.start && currentTime <= b.end
  );
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crystal Breaker Anime Opening"
      className={`fixed inset-0 z-[80] h-dvh w-screen overflow-hidden bg-black transition-opacity duration-200 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-Screen HD Anime Opening Video (Edge-to-Edge, No Letterboxing) */}
      {!videoError ? (
        <video
          ref={videoRef}
          src={resolveAssetUrl('/assets/game/intro/anime_opening.mp4?v=2')}
          poster={resolveAssetUrl('/assets/game/intro/anime_poster.jpg')}
          playsInline
          autoPlay
          muted={isMuted}
          preload="auto"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={completeOpening}
          onError={() => setVideoError(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center">
          <img
            src={resolveAssetUrl('/assets/game/intro/anime_poster.jpg')}
            alt="Crystal Breaker Key Visual"
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
          <button
            type="button"
            onClick={completeOpening}
            className="crystal-btn crystal-btn-blue relative z-10 flex min-h-[46px] items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-extrabold text-white"
          >
            <Play className="h-4 w-4 fill-white" />
            <span>Enter Game</span>
          </button>
        </div>
      )}

      {/* Subtle Edge Scrims Only for Legible Controls & Subtitles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-black/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-44 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
      />

      {/* Top Controls Bar */}
      <div className="pointer-events-auto absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-2">
          {autoplayNeedsTap ? (
            <button
              type="button"
              onClick={handleTapForAudio}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300/70 bg-amber-400/95 px-3 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
              aria-label="Enable opening video sound"
            >
              <Volume2 className="h-4 w-4" />
              <span>Tap for Sound</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleToggleMute}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-500/50 bg-slate-950/75 px-3 text-xs font-bold text-slate-100 backdrop-blur-sm transition hover:border-sky-400/70 hover:bg-slate-900"
              aria-label={isMuted ? 'Unmute opening video' : 'Mute opening video'}
            >
              {isMuted ? (
                <>
                  <VolumeX className="h-4 w-4 text-slate-300" />
                  <span className="hidden sm:inline">Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-sky-400" />
                  <span className="hidden sm:inline">Sound On</span>
                </>
              )}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={completeOpening}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-400/60 bg-slate-950/80 px-4 py-1.5 text-xs font-extrabold tracking-wide text-white uppercase backdrop-blur-sm transition hover:border-sky-300 hover:bg-sky-950/80 sm:text-sm"
        >
          <span>Skip Intro</span>
          <FastForward className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>
      </div>

      {/* Synced Anime Subtitle Storytelling Beats */}
      {activeSubtitle && !videoError && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 z-30 flex justify-center px-4 sm:bottom-16">
          <p
            key={activeSubtitle.text}
            className={`font-display max-w-2xl rounded-xl border bg-black/55 px-4 py-2 text-center text-sm font-bold tracking-wide drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)] backdrop-blur-[2px] sm:text-lg ${
              activeSubtitle.accent === 'rose'
                ? 'border-rose-400/45 text-rose-100'
                : activeSubtitle.accent === 'gold'
                ? 'border-amber-300/45 text-amber-100'
                : 'border-sky-400/35 text-sky-50'
            }`}
          >
            {activeSubtitle.text}
          </p>
        </div>
      )}

      {/* Bottom Timeline Progress Bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4 pb-4 sm:px-6 sm:pb-5">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-3">
          <span className="font-mono-num shrink-0 text-[11px] font-bold text-slate-300">
            {Math.floor(currentTime)}s / {Math.ceil(duration)}s
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="hidden shrink-0 text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:inline">
            Anime Opening
          </span>
        </div>
      </div>
    </div>
  );
};
