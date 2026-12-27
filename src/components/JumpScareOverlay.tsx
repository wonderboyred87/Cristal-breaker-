import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Hammer, ShieldAlert, Skull, Trophy } from 'lucide-react';
import { HorrorMonsterDef } from '../data/monsters';
import { AchievementDef, JumpScareReason } from '../types/game';
import { formatNum } from '../utils/format';
import { resolveAssetUrl } from '../utils/assetUrl';
import { MonsterBoneRig } from './MonsterBoneRig';

export interface JumpScareEvent {
  monster: HorrorMonsterDef;
  pointsLost: number;
  shardsLost: number;
  restSeconds: number;
  reason: JumpScareReason;
  soundDurationMs?: number;
  unlockedTrophies?: AchievementDef[];
}

const REASON_COPY: Record<JumpScareReason, { kicker: string; detail: string }> = {
  noise: {
    kicker: 'Too Much Noise (100% Sound)',
    detail: 'Your loud strikes echoed straight down the tunnel.',
  },
  defied_rest: {
    kicker: 'Ignored The Rest Period',
    detail: 'You mined again before the prowler cleared out.',
  },
  boss_timeout: {
    kicker: 'Boss Vein Timer Expired',
    detail: 'The overcharged crystal ruptured and unleashed its guardian.',
  },
  cursed_crack: {
    kicker: 'Struck A Volatile Fracture',
    detail: 'You smashed right into a crimson trap seal on the rock.',
  },
  cursed_loot: {
    kicker: 'Grabbed Cursed Mimic Loot',
    detail: 'That blood-stained crystal drop was bait for greedy hands.',
  },
  reckless_skip: {
    kicker: 'Disturbed The Nest',
    detail: 'Skipping veins too recklessly shook loose a sleeping horror.',
  },
};

interface JumpScareOverlayProps {
  event: JumpScareEvent;
  screenShake?: boolean;
  onAcknowledge: (goToForge?: boolean) => void;
}

interface HorrorParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'shard' | 'spark' | 'smoke' | 'blood' | 'drip';
}

interface CrackRay {
  angle: number;
  lenMult: number;
  branchAt: number;
  branchAngle: number;
}

interface BloodSlash {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  startSec: number;
  durationSec: number;
  clawCount: number;
  curve: number;
  spawnedSpray: boolean;
}

export const JumpScareOverlay: React.FC<JumpScareOverlayProps> = ({
  event,
  screenShake = true,
  onAcknowledge,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<'blackout' | 'eyes' | 'scare' | 'report'>('blackout');
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const isCanvasActive = stage === 'scare' || stage === 'report';

  // 55ms dead-cut blackout -> 80ms glowing eyes in the dark -> full-screen terror lunge -> aftermath report
  useEffect(() => {
    setStage('blackout');
    const eyesDelayMs = 55;
    const scareDelayMs = 135;
    const scareDisplayMs = Math.max(2450, (event.soundDurationMs ?? 2250) + 200);
    const eyesTimer = window.setTimeout(() => setStage('eyes'), eyesDelayMs);
    const scareTimer = window.setTimeout(() => setStage('scare'), scareDelayMs);
    const reportTimer = window.setTimeout(() => setStage('report'), scareDelayMs + scareDisplayMs);
    return () => {
      window.clearTimeout(eyesTimer);
      window.clearTimeout(scareTimer);
      window.clearTimeout(reportTimer);
    };
  }, [event]);

  // 60FPS Explosive Full-Screen Horror Post-FX: Impact Flash, Strobe, Radial Speed Lines, VHS Glitch Tears, Slashes & Blood
  useEffect(() => {
    if (!isCanvasActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.hypot(w, h) * 0.62;

    const particles: HorrorParticle[] = [];
    const palette = [event.monster.accentColor, '#ef4444', '#991b1b', '#fbbf24', '#ffffff', '#09090b'];
    const bloodColors = ['#dc2626', '#991b1b', '#ef4444', '#7f1d1d', '#b91c1c'];

    // Radial shards, sparks, smoke, and blood burst from an outer ring so the monster's eyes & jaws stay clear
    for (let i = 0; i < 110; i++) {
      const angle = Math.random() * Math.PI * 2;
      const isBlood = i % 2 === 0;
      const isSpark = i % 5 === 0;
      const isSmoke = i % 7 === 0;
      const ringR = isSmoke ? 190 + Math.random() * 140 : 120 + Math.random() * 120;
      const speed = isBlood ? 560 + Math.random() * 1450 : 480 + Math.random() * 1200;
      particles.push({
        x: cx + Math.cos(angle) * ringR,
        y: cy + Math.sin(angle) * ringR,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: isSmoke
          ? 28 + Math.random() * 44
          : isBlood
          ? 5 + Math.random() * 11
          : isSpark
          ? 3.5 + Math.random() * 4.5
          : 9 + Math.random() * 18,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 16,
        life: 0,
        maxLife: isSmoke
          ? 1.3 + Math.random() * 0.55
          : isBlood
          ? 0.95 + Math.random() * 0.85
          : 0.85 + Math.random() * 0.75,
        color: isBlood
          ? bloodColors[i % bloodColors.length]
          : palette[Math.floor(Math.random() * palette.length)],
        kind: isSmoke ? 'smoke' : isBlood ? 'blood' : isSpark ? 'spark' : 'shard',
      });
    }

    // Sticky dripping blood splatters across the screen glass
    for (let i = 0; i < 24; i++) {
      particles.push({
        x: w * (0.06 + Math.random() * 0.88),
        y: h * (0.08 + Math.random() * 0.74),
        vx: 0,
        vy: 42 + Math.random() * 96,
        size: 5 + Math.random() * 13,
        rot: 0,
        vRot: 0,
        life: -0.05 - Math.random() * 0.35,
        maxLife: 2.0 + Math.random() * 0.7,
        color: bloodColors[i % bloodColors.length],
        kind: 'drip',
      });
    }

    // 4 progressive multi-claw blood slash tears synced with staggered right-then-left claw lunges
    const slashes: BloodSlash[] = [
      {
        x0: w * 0.84,
        y0: h * 0.16,
        x1: w * 0.16,
        y1: h * 0.84,
        startSec: 0.08,
        durationSec: 0.11,
        clawCount: 3,
        curve: 42,
        spawnedSpray: false,
      },
      {
        x0: w * 0.14,
        y0: h * 0.18,
        x1: w * 0.86,
        y1: h * 0.84,
        startSec: 0.21,
        durationSec: 0.11,
        clawCount: 3,
        curve: -38,
        spawnedSpray: false,
      },
      {
        x0: w * 0.08,
        y0: h * 0.44,
        x1: w * 0.92,
        y1: h * 0.68,
        startSec: 0.36,
        durationSec: 0.12,
        clawCount: 4,
        curve: -24,
        spawnedSpray: false,
      },
      {
        x0: w * 0.78,
        y0: h * 0.08,
        x1: w * 0.24,
        y1: h * 0.92,
        startSec: 0.56,
        durationSec: 0.13,
        clawCount: 3,
        curve: 30,
        spawnedSpray: false,
      },
    ];

    const cracks: CrackRay[] = Array.from({ length: 12 }, (_, idx) => ({
      angle: (Math.PI * 2 * idx) / 12 + (Math.random() - 0.5) * 0.24,
      lenMult: 0.55 + Math.random() * 0.45,
      branchAt: 0.3 + Math.random() * 0.35,
      branchAngle: (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.45),
    }));

    const speedLines = Array.from({ length: 22 }, (_, idx) => ({
      angle: (Math.PI * 2 * idx) / 22 + (Math.random() - 0.5) * 0.09,
      innerRatio: 0.38 + Math.random() * 0.2,
      width: 1.5 + Math.random() * 3,
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedTotal = 0;
    let flashPulse = 1.0;
    let crackLife = 1.0;

    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;
      elapsedTotal += dt;
      flashPulse = Math.max(0, flashPulse - dt * 2.4);
      crackLife = Math.max(0, crackLife - dt * 0.34);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. 2-Frame Blinding Impact Flash + Asymmetric Horror Strobe Spikes
      if (elapsedTotal < 0.045) {
        ctx.fillStyle = 'rgba(255, 245, 245, 0.88)';
        ctx.fillRect(0, 0, w, h);
      } else if (stageRef.current === 'scare') {
        const strobeStep = Math.floor(elapsedTotal * 30);
        const strobeHash = Math.sin(strobeStep * 91.7) * 43758.54;
        const frac = strobeHash - Math.floor(strobeHash);
        if (elapsedTotal < 1.75 && frac > 0.78) {
          ctx.fillStyle = frac > 0.91 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(220, 38, 38, 0.26)';
          ctx.fillRect(0, 0, w, h);
        }
      }

      // Crimson impact bloom
      if (flashPulse > 0.01) {
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(16, maxR));
        grad.addColorStop(0, `rgba(254, 202, 202, ${0.58 * flashPulse})`);
        grad.addColorStop(0.28, `rgba(220, 38, 38, ${0.54 * flashPulse})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Radial Tunnel-Rush Speed Lines pulling into the monster's jaws
      if (stageRef.current === 'scare' && elapsedTotal < 1.9) {
        const lineAlpha = Math.max(0, 1 - elapsedTotal / 1.9) * 0.45;
        ctx.save();
        speedLines.forEach((sl, idx) => {
          const jitter = Math.sin(elapsedTotal * 44 + idx) * 0.05;
          const rIn = maxR * (sl.innerRatio + jitter);
          const rOut = maxR * 1.05;
          ctx.strokeStyle =
            idx % 3 === 0
              ? `rgba(248, 113, 113, ${lineAlpha})`
              : `rgba(255, 255, 255, ${lineAlpha * 0.55})`;
          ctx.lineWidth = sl.width;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(sl.angle) * rIn, cy + Math.sin(sl.angle) * rIn);
          ctx.lineTo(cx + Math.cos(sl.angle) * rOut, cy + Math.sin(sl.angle) * rOut);
          ctx.stroke();
        });
        ctx.restore();
      }

      // 3. Horizontal VHS / Camera Glitch Tear Bars on peak scream beats
      if (stageRef.current === 'scare' && elapsedTotal < 1.8) {
        const gStep = Math.floor(elapsedTotal * 26);
        const gPulse = Math.abs(Math.sin(gStep * 73.1));
        if (gPulse > 0.58) {
          ctx.save();
          for (let bi = 0; bi < 6; bi++) {
            const seed = Math.sin((gStep + bi * 13) * 19.3) * 1000;
            const fracY = seed - Math.floor(seed);
            const barY = fracY * h;
            const barH = 3 + ((bi * 7) % 14);
            ctx.fillStyle =
              bi % 2 === 0 ? 'rgba(239, 68, 68, 0.24)' : 'rgba(34, 211, 238, 0.2)';
            ctx.fillRect(0, barY, w, barH);
          }
          ctx.restore();
        }
      }

      // Double expanding shockwave rings
      [0, 0.14].forEach((offsetSec, ringIdx) => {
        const ringT = (elapsedTotal - offsetSec) / 0.52;
        if (ringT > 0 && ringT < 1) {
          const r = ringT * maxR * (ringIdx === 0 ? 1.18 : 0.92);
          ctx.save();
          ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - ringT) * 0.68})`;
          ctx.lineWidth = (1 - ringT) * (ringIdx === 0 ? 11 : 6.5);
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(4, r), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Screen shatter cracks
      if (crackLife > 0.02) {
        ctx.save();
        ctx.strokeStyle = `rgba(254, 202, 202, ${0.52 * crackLife})`;
        ctx.lineWidth = 2.4;
        cracks.forEach((c) => {
          const ex = cx + Math.cos(c.angle) * maxR * c.lenMult;
          const ey = cy + Math.sin(c.angle) * maxR * c.lenMult;
          const bx = cx + Math.cos(c.angle) * maxR * c.lenMult * c.branchAt;
          const by = cy + Math.sin(c.angle) * maxR * c.lenMult * c.branchAt;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(c.angle) * 24, cy + Math.sin(c.angle) * 24);
          ctx.lineTo(ex, ey);
          ctx.moveTo(bx, by);
          ctx.lineTo(
            bx + Math.cos(c.angle + c.branchAngle) * maxR * 0.28,
            by + Math.sin(c.angle + c.branchAngle) * maxR * 0.28
          );
          ctx.stroke();
        });
        ctx.restore();
      }

      // Progressive Multi-Claw Blood Slash Marks
      slashes.forEach((sl) => {
        const localT = (elapsedTotal - sl.startSec) / sl.durationSec;
        if (localT <= 0) return;
        const drawP = Math.min(1, localT);
        const fadeOut = Math.max(0, 1 - Math.max(0, elapsedTotal - sl.startSec - 0.55) / 1.45);
        if (fadeOut <= 0.01) return;

        if (!sl.spawnedSpray && drawP >= 0.35) {
          sl.spawnedSpray = true;
          const mx = (sl.x0 + sl.x1) * 0.5;
          const my = (sl.y0 + sl.y1) * 0.5;
          const baseAng = Math.atan2(sl.y1 - sl.y0, sl.x1 - sl.x0);
          for (let k = 0; k < 12; k++) {
            const sa = baseAng + (Math.random() - 0.5) * 1.15;
            const sp = 300 + Math.random() * 920;
            particles.push({
              x: mx + (Math.random() - 0.5) * 160,
              y: my + (Math.random() - 0.5) * 160,
              vx: Math.cos(sa) * sp,
              vy: Math.sin(sa) * sp,
              size: 4.5 + Math.random() * 9.5,
              rot: 0,
              vRot: 0,
              life: 0,
              maxLife: 0.78 + Math.random() * 0.62,
              color: bloodColors[k % bloodColors.length],
              kind: 'blood',
            });
          }
        }

        const dx = sl.x1 - sl.x0;
        const dy = sl.y1 - sl.y0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        ctx.save();
        for (let ci = 0; ci < sl.clawCount; ci++) {
          const offset = (ci - (sl.clawCount - 1) / 2) * 30;
          const sx = sl.x0 + nx * offset;
          const sy = sl.y0 + ny * offset;
          const ex = sx + dx * drawP;
          const ey = sy + dy * drawP;
          const cpx = (sx + ex) * 0.5 + nx * sl.curve * drawP;
          const cpy = (sy + ey) * 0.5 + ny * sl.curve * drawP;

          // Dark blood outer gash
          ctx.globalAlpha = fadeOut * 0.85;
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 16 - ci * 1.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cpx, cpy, ex, ey);
          ctx.stroke();

          // Bright arterial crimson inner tear
          ctx.globalAlpha = fadeOut * 0.96;
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 8 - ci * 0.8;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cpx, cpy, ex, ey);
          ctx.stroke();

          // Hot razor slash core while tearing
          if (localT < 1.35) {
            ctx.globalAlpha = fadeOut * Math.max(0, 1 - (localT - 0.5) * 1.1);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(cpx, cpy, ex, ey);
            ctx.stroke();
          }
        }
        ctx.restore();
      });

      // Dynamic Particles (Blood streaks, Sticky drips, Shards, Sparks, Smoke)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life < 0) continue;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const progress = Math.max(0, p.life / p.maxLife);
        const alpha = Math.max(0, 1 - progress);

        if (p.kind === 'drip') {
          const prevY = p.y;
          p.y += p.vy * dt * (0.4 + progress * 0.8);
          ctx.save();
          ctx.globalAlpha = Math.min(0.9, alpha * 1.25);
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = p.size * 0.54;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, prevY - 28 * progress);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.5, p.size * (0.58 - progress * 0.2)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'blood') {
          p.vy += 420 * dt;
        }
        p.vx *= 0.972;
        p.vy *= 0.972;
        p.rot += p.vRot * dt;

        ctx.save();
        if (p.kind === 'blood') {
          ctx.globalAlpha = Math.min(0.95, alpha * 1.15);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.72;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);

          if (p.kind === 'smoke') {
            ctx.globalAlpha = alpha * 0.22;
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(1, p.size * (1 + progress * 0.95)), 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'spark') {
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.size * 0.65;
            ctx.beginPath();
            ctx.moveTo(-p.vx * 0.028, -p.vy * 0.028);
            ctx.lineTo(0, 0);
            ctx.stroke();
          } else {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, -p.size);
            ctx.lineTo(p.size * 0.7, 0);
            ctx.lineTo(0, p.size * 0.95);
            ctx.lineTo(-p.size * 0.58, 0.15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      ctx.restore();

      if (particles.length > 0 || flashPulse > 0.01 || crackLife > 0.02 || elapsedTotal < 2.25) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [event, isCanvasActive]);

  if (stage === 'blackout' || stage === 'eyes') {
    return (
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black select-none"
        role="dialog"
        aria-modal="true"
        aria-label="Ambush"
      >
        {stage === 'eyes' && (
          <div className="pointer-events-none flex items-center gap-12 sm:gap-20">
            {[0, 1].map((eyeIdx) => (
              <div key={eyeIdx} className="relative flex items-center justify-center">
                <div
                  className="h-7 w-7 rounded-full blur-[1px] sm:h-9 sm:w-9"
                  style={{
                    backgroundColor: event.monster.eyeColor,
                    boxShadow: `0 0 38px 14px ${event.monster.glowRgba}, 0 0 12px 4px #ffffff`,
                  }}
                />
                <div className="absolute h-6 w-1.5 rounded-full bg-black sm:h-8" />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const newlyUnlocked = event.unlockedTrophies ?? [];

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[#020105] select-none ${
        stage === 'scare' && screenShake ? 'animate-jumpscare-trauma' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`${event.monster.name} Ambush`}
    >
      {/* Full-Viewport Articulated Bone & Mesh Monster Rig */}
      <div className="pointer-events-none absolute inset-0 z-10">
        <MonsterBoneRig
          monster={event.monster}
          mode={stage === 'report' ? 'report' : 'jumpscare'}
        />
      </div>

      {/* Timed Diagonal Claw Slash Tear (flashes across right on claw strike and fades) */}
      <img
        src={resolveAssetUrl('/assets/game/vfx/claw_slash.png')}
        alt=""
        aria-hidden="true"
        className="animate-claw-tear pointer-events-none absolute z-20 h-[96vh] w-[96vw] max-w-none object-contain mix-blend-screen"
      />

      {/* Abyssal Crimson Horror Vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background:
            'radial-gradient(circle at center, transparent 28%, rgba(127, 29, 29, 0.56) 72%, rgba(0, 0, 0, 0.99) 100%)',
        }}
      />

      {/* 60FPS Explosive Horror Shards, Cracks, Glitch Bars & Blood Canvas */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-30 h-full w-full" />

      {/* Repercussion & Recovery Card (shown after pure full-screen scare completes) */}
      {stage === 'report' && (
        <div className="relative z-40 mx-4 max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-rose-500/80 bg-[#0d0710]/95 p-5 text-center shadow-[0_0_60px_rgba(225,29,72,0.55)] backdrop-blur-md sm:p-6">
          <div className="mx-auto mb-2.5 flex h-13 w-13 items-center justify-center rounded-2xl border-2 border-rose-500/70 bg-rose-950/80 shadow-[0_0_24px_rgba(239,68,68,0.45)]">
            <Skull className="h-7 w-7 text-rose-400" />
          </div>

          <p className="text-xs font-extrabold tracking-widest text-rose-400 uppercase">
            {REASON_COPY[event.reason].kicker}
          </p>
          <h2 className="font-display mt-1 text-2xl font-black text-white">
            {event.monster.name} Caught You!
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">{event.monster.scareLine}</p>
          <p className="mt-1 text-xs font-medium text-rose-200/85">
            {REASON_COPY[event.reason].detail}
          </p>

          {newlyUnlocked.length > 0 && (
            <div className="mt-3.5 space-y-2 text-left">
              {newlyUnlocked.map((ach) => {
                const isBad = ach.alignment === 'bad';
                return (
                  <div
                    key={ach.id}
                    className={`flex items-start gap-2.5 rounded-2xl border px-3 py-2.5 ${
                      isBad
                        ? 'border-rose-400/70 bg-rose-950/65 shadow-[0_0_20px_rgba(244,63,94,0.28)]'
                        : 'border-amber-400/70 bg-amber-950/55 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                        isBad
                          ? 'border-rose-400/50 bg-rose-900/80 text-rose-200'
                          : 'border-amber-400/50 bg-amber-900/80 text-amber-200'
                      }`}
                    >
                      {isBad ? <Skull className="h-4 w-4" /> : <Trophy className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[10px] font-black tracking-wider uppercase ${
                          isBad ? 'text-rose-300' : 'text-amber-300'
                        }`}
                      >
                        {isBad ? 'Bad Trophy Unlocked' : 'Good Trophy Unlocked'}
                      </div>
                      <div className="font-display text-sm font-extrabold text-white">
                        {ach.title}
                      </div>
                      <div className="text-[11px] text-slate-200">{ach.description}</div>
                      <div className="mt-0.5 font-mono-num text-[10px] font-bold text-amber-300">
                        Claim +{formatNum(ach.rewardPoints)} Pts · +{formatNum(ach.rewardShards)} Shards in Vault → Goals
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-3.5 rounded-2xl border border-rose-500/40 bg-rose-950/35 p-3.5 text-left">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-rose-300 uppercase">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Repercussions</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-rose-500/30 bg-black/50 px-2.5 py-2">
                <div className="text-[11px] font-semibold text-slate-400">Points Lost</div>
                <div className="font-mono-num text-base font-black text-rose-300">
                  -{formatNum(event.pointsLost)}
                </div>
              </div>
              <div className="rounded-xl border border-rose-500/30 bg-black/50 px-2.5 py-2">
                <div className="text-[11px] font-semibold text-slate-400">Shards Shattered</div>
                <div className="font-mono-num text-base font-black text-rose-300">
                  -{formatNum(event.shardsLost)}
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-center text-xs text-slate-300">
              Combo broken, loose loot scattered, and the tunnel is hot for a{' '}
              <span className="font-bold text-amber-300">{event.restSeconds}s Rest Period</span>.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => onAcknowledge(true)}
              className="crystal-btn crystal-btn-purple flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-white"
            >
              <Hammer className="h-4 w-4" />
              <span>Prep &amp; Forge</span>
            </button>
            <button
              type="button"
              onClick={() => onAcknowledge(false)}
              className="crystal-btn crystal-btn-slate flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-100"
            >
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              <span>Lay Low ({event.restSeconds}s)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
