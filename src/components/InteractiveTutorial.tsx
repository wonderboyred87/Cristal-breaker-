import React, { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  Sparkles,
  X,
} from 'lucide-react';
import {
  TUTORIAL_REWARD_POINTS,
  TUTORIAL_REWARD_SHARDS,
  TUTORIAL_STEPS,
  TutorialBaseline,
  TutorialTelemetry,
  getTutorialStepProgress,
  resolveEffectiveSpotlight,
} from '../utils/tutorialLogic';

interface InteractiveTutorialProps {
  active: boolean;
  justCompleted: boolean;
  stepIndex: number;
  baseline: TutorialBaseline;
  telemetry: TutorialTelemetry;
  stipendNotice: boolean;
  onSkip: () => void;
  onDismissComplete: () => void;
}

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
  label: string;
}

export const InteractiveTutorial: React.FC<InteractiveTutorialProps> = ({
  active,
  justCompleted,
  stepIndex,
  baseline,
  telemetry,
  stipendNotice,
  onSkip,
  onDismissComplete,
}) => {
  const [spotlight, setSpotlight] = useState<TargetRect | null>(null);

  const step = active ? TUTORIAL_STEPS[stepIndex] : null;
  const resolved = step ? resolveEffectiveSpotlight(step, telemetry) : null;
  const targetId = resolved?.target ?? null;
  const pointerLabel = resolved?.label ?? '';

  useEffect(() => {
    if (!active || !targetId) {
      setSpotlight(null);
      return;
    }

    const measure = () => {
      const el = document.querySelector(`[data-tutorial-target="${targetId}"]`) as HTMLElement | null;
      if (!el) {
        setSpotlight((prev) => (prev === null ? prev : null));
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) {
        setSpotlight((prev) => (prev === null ? prev : null));
        return;
      }
      setSpotlight((prev) => {
        if (
          prev &&
          Math.abs(prev.left - r.left) < 1.5 &&
          Math.abs(prev.top - r.top) < 1.5 &&
          Math.abs(prev.width - r.width) < 1.5 &&
          Math.abs(prev.height - r.height) < 1.5 &&
          prev.label === pointerLabel
        ) {
          return prev;
        }
        return {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
          label: pointerLabel,
        };
      });
    };

    let rafId = 0;
    const tick = () => {
      measure();
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [active, targetId, pointerLabel]);

  if (!active && !justCompleted) return null;

  const drawerOpen = telemetry.activeDrawer !== null;

  if (justCompleted) {
    if (drawerOpen) return null;
    return (
      <div
        role="region"
        aria-label="Tutorial Complete"
        className="pointer-events-none fixed inset-x-0 top-[46px] z-[45] flex justify-center px-2.5 sm:top-3 sm:px-4"
      >
        <div className="crystal-panel-active pointer-events-auto flex w-full max-w-lg items-center gap-2.5 rounded-2xl px-3 py-2 shadow-[0_12px_34px_rgba(2,6,23,0.92)] sm:gap-3 sm:px-3.5 sm:py-2.5">
          <div className="crystal-hud-bar flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11">
            <CheckCircle2 className="h-5 w-5 text-emerald-300 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 text-[10px] font-extrabold tracking-wide text-emerald-300 uppercase sm:text-[11px]">
              <span>Guide Complete</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-amber-300">
                +{TUTORIAL_REWARD_POINTS} Pts · +{TUTORIAL_REWARD_SHARDS} Shards
              </span>
            </div>
            <h2 className="font-display text-sm font-extrabold text-white sm:text-base">
              You Are Ready to Delve Deeper!
            </h2>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-200 sm:line-clamp-none sm:text-xs">
              Watch your Sound meter, hunt tiered Crystals &amp; Cores across ten realms, and unlock all 50 voiced Journal flashbacks!
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissComplete}
            className="crystal-btn crystal-btn-green flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap text-white sm:min-h-[40px] sm:px-3.5 sm:py-2"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Keep Mining</span>
          </button>
        </div>
      </div>
    );
  }

  if (!step) return null;

  const progress = getTutorialStepProgress(step.id, baseline, telemetry);
  const pct = Math.round(((stepIndex + progress.current / progress.target) / TUTORIAL_STEPS.length) * 100);

  // Compute callout position for live spotlight pointer
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const placeBelow = spotlight ? spotlight.top < vh * 0.5 : false;
  const centerX = spotlight
    ? Math.max(88, Math.min(vw - 88, spotlight.left + spotlight.width / 2))
    : vw / 2;
  const minSafeTop = vw < 640 ? (drawerOpen ? 150 : 176) : 16;
  const calloutTop = spotlight
    ? placeBelow
      ? Math.min(vh - 46, Math.max(minSafeTop, spotlight.top + spotlight.height + 8))
      : Math.max(minSafeTop, spotlight.top - 36)
    : 0;

  return (
    <>
      {/* Live Non-Blocking Spotlight Ring + Bouncing Directional Pointer */}
      {spotlight && (
        <div className="pointer-events-none fixed inset-0 z-[46]" aria-hidden="true">
          <div
            className="fixed rounded-2xl border-2 border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.28),0_0_24px_rgba(251,191,36,0.8)]"
            style={{
              left: Math.max(2, spotlight.left - 4),
              top: Math.max(2, spotlight.top - 4),
              width: spotlight.width + 8,
              height: spotlight.height + 8,
            }}
          />
          <div
            className="fixed -translate-x-1/2 animate-bounce"
            style={{
              left: centerX,
              top: calloutTop,
            }}
          >
            <div className="flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-400 px-2.5 py-1 text-[11px] font-black whitespace-nowrap text-slate-950 shadow-[0_6px_18px_rgba(2,6,23,0.9)]">
              {placeBelow ? (
                <ArrowUp className="h-3.5 w-3.5 shrink-0 stroke-[2.75]" />
              ) : (
                <ArrowDown className="h-3.5 w-3.5 shrink-0 stroke-[2.75]" />
              )}
              <span>{spotlight.label}</span>
            </div>
          </div>
        </div>
      )}

      {/* Top Coach Card */}
      <div
        role="region"
        aria-label="Interactive Game Tutorial"
        className={`pointer-events-none fixed inset-x-0 z-[45] flex justify-center px-2.5 sm:top-3 sm:px-4 ${
          drawerOpen ? 'top-1.5' : 'top-[46px]'
        }`}
      >
        <div className="crystal-panel pointer-events-auto w-full max-w-lg rounded-2xl border-2 border-amber-400/80 px-3 py-2 shadow-[0_12px_34px_rgba(2,6,23,0.92)] sm:px-4 sm:py-2.5">
          <div className="flex items-start gap-2.5 sm:gap-3">
            <div className="crystal-hud-bar relative h-9 w-9 shrink-0 overflow-hidden rounded-xl sm:h-11 sm:w-11">
              <img
                src={resolveAssetUrl('/assets/game/ui/npc_flint.jpg')}
                alt="Master Flint"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-extrabold tracking-wide text-amber-300 uppercase sm:text-[11px]">
                  <Compass className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Guide · Step {stepIndex + 1} of {TUTORIAL_STEPS.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onSkip}
                  className="flex min-h-[24px] shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold text-slate-300 transition hover:bg-slate-800 hover:text-white sm:min-h-[26px]"
                  aria-label="Skip tutorial"
                >
                  <X className="h-3 w-3" />
                  <span>Skip</span>
                </button>
              </div>

              <h2 className="font-display mt-0.5 text-sm leading-tight font-extrabold text-white sm:text-base">
                {step.title}
              </h2>
              <p className="mt-0.5 text-[11px] leading-[1.3] text-slate-200 sm:text-xs sm:leading-snug">
                {step.instruction}
              </p>

              {stipendNotice && step.id === 'buy_upgrade' && (
                <div className="mt-0.5 text-[10px] leading-tight font-bold text-emerald-300 sm:mt-1 sm:text-[11px]">
                  Guild Training Stipend added so you can buy your first upgrade!
                </div>
              )}

              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="shrink-0 rounded-md border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 text-[10px] font-black tracking-wide text-amber-200 uppercase">
                  Do this: {step.targetHint} ({progress.current}/{progress.target})
                </span>
                <div className="h-1.5 min-w-[72px] flex-1 overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-sky-400 transition-all duration-300"
                    style={{ width: `${Math.max(8, pct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
