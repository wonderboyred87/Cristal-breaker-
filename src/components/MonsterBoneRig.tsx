import React, { useEffect, useRef } from 'react';
import { HorrorMonsterDef, MONSTER_PARTS } from '../data/monsters';
import { resolveAssetUrl } from '../utils/assetUrl';

interface MonsterBoneRigProps {
  monster: HorrorMonsterDef;
  mode: 'stalk' | 'jumpscare' | 'report';
  intensity?: number; // 0..1 for stalking mode
  className?: string;
}

interface Vec2 {
  x: number;
  y: number;
}

interface BoneTransform {
  x: number;
  y: number;
  angle: number;
  scaleX: number;
  scaleY: number;
  jointLx?: number;
  jointLy?: number;
}

interface BakedPartSet {
  key: string;
  head: HTMLCanvasElement | null;
  jaw: HTMLCanvasElement | null;
  headRed: HTMLCanvasElement | null;
  headCyan: HTMLCanvasElement | null;
  jawRed: HTMLCanvasElement | null;
  jawCyan: HTMLCanvasElement | null;
  clawLeft: HTMLCanvasElement | null;
  clawRight: HTMLCanvasElement | null;
  stalkBody: HTMLCanvasElement | null;
  stalkBodyRed: HTMLCanvasElement | null;
  stalkBodyCyan: HTMLCanvasElement | null;
}

const partImageCache = new Map<string, HTMLImageElement>();

function getPartImage(src: string): HTMLImageElement {
  const resolved = resolveAssetUrl(src);
  const cached = partImageCache.get(resolved);
  if (cached) return cached;
  const img = new Image();
  img.src = resolved;
  partImageCache.set(resolved, img);
  return img;
}

if (typeof window !== 'undefined') {
  [
    MONSTER_PARTS.headUpper,
    MONSTER_PARTS.jawLower,
    MONSTER_PARTS.clawLimb,
    '/assets/game/monsters/shard_stalker.png',
    '/assets/game/monsters/gloom_screamer.png',
    '/assets/game/monsters/obsidian_behemoth.png',
  ].forEach(getPartImage);
}

/**
 * Deterministic stepped hash for horror frame twitches & strobe snaps (no Math.random flicker jitter).
 */
function steppedNoise(step: number, seed = 1): number {
  const x = Math.sin(step * 127.1 + seed * 311.7) * 43758.5453123;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Pre-renders a tinted / optionally horizontally flipped image onto an offscreen canvas
 * so per-triangle skinned mesh rendering NEVER triggers expensive per-triangle ctx.filter passes.
 */
function bakeCanvas(
  img: HTMLImageElement,
  filterCss: string,
  flipX = false,
  maxDim = 512
): HTMLCanvasElement | null {
  if (!img.complete || img.naturalWidth === 0) return null;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const cctx = c.getContext('2d');
  if (!cctx) return null;
  cctx.save();
  if (filterCss && filterCss !== 'none') {
    try {
      cctx.filter = filterCss;
    } catch {
      // ignore unsupported canvas filter on legacy WebViews
    }
  }
  if (flipX) {
    cctx.translate(c.width, 0);
    cctx.scale(-1, 1);
  }
  cctx.drawImage(img, 0, 0, c.width, c.height);
  cctx.restore();
  return c;
}

/**
 * Pre-renders a solid-tinted silhouette ghost for zero-lag RGB chromatic aberration splits.
 */
function bakeChromaGhost(base: HTMLCanvasElement | null, color: string): HTMLCanvasElement | null {
  if (!base) return null;
  const c = document.createElement('canvas');
  c.width = base.width;
  c.height = base.height;
  const cctx = c.getContext('2d');
  if (!cctx) return null;
  cctx.drawImage(base, 0, 0);
  cctx.globalCompositeOperation = 'source-atop';
  cctx.fillStyle = color;
  cctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/**
 * Pre-renders the palms-down claw arm and softly feathers only the upper-shoulder root
 * so it merges invisibly into the monster's dark shoulder silhouette.
 */
function bakeClawCanvas(
  img: HTMLImageElement,
  filterCss: string,
  flipX = false
): HTMLCanvasElement | null {
  const base = bakeCanvas(img, filterCss, false);
  if (!base) return null;

  const bctx = base.getContext('2d');
  if (bctx) {
    const w = base.width;
    const h = base.height;
    bctx.save();
    bctx.globalCompositeOperation = 'destination-out';
    const shoulderFade = bctx.createLinearGradient(0, 0, w * 0.2, h * 0.2);
    shoulderFade.addColorStop(0, 'rgba(0, 0, 0, 1)');
    shoulderFade.addColorStop(0.5, 'rgba(0, 0, 0, 0.55)');
    shoulderFade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = shoulderFade;
    bctx.fillRect(0, 0, w, h);
    bctx.restore();
  }

  if (!flipX) return base;

  const flipped = document.createElement('canvas');
  flipped.width = base.width;
  flipped.height = base.height;
  const fctx = flipped.getContext('2d');
  if (!fctx) return base;
  fctx.translate(flipped.width, 0);
  fctx.scale(-1, 1);
  fctx.drawImage(base, 0, 0);
  return flipped;
}

function transformPoint(bone: BoneTransform, lx: number, ly: number): Vec2 {
  const jx = bone.jointLx ?? 0;
  const jy = bone.jointLy ?? 0;
  const cos = Math.cos(bone.angle);
  const sin = Math.sin(bone.angle);
  const sx = (lx - jx) * bone.scaleX;
  const sy = (ly - jy) * bone.scaleY;
  return {
    x: bone.x + sx * cos - sy * sin,
    y: bone.y + sx * sin + sy * cos,
  };
}

function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  p0: Vec2,
  p1: Vec2,
  p2: Vec2,
  uv0: Vec2,
  uv1: Vec2,
  uv2: Vec2
) {
  const iw = img.width;
  const ih = img.height;
  if (!iw || !ih) return;

  // 0.75px centroid bleed eliminates subpixel hairlines between adjacent triangles
  const cx = (p0.x + p1.x + p2.x) / 3;
  const cy = (p0.y + p1.y + p2.y) / 3;
  const bleed = (p: Vec2): Vec2 => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * 0.75, y: p.y + (dy / len) * 0.75 };
  };
  const b0 = bleed(p0);
  const b1 = bleed(p1);
  const b2 = bleed(p2);

  const sx0 = uv0.x * iw;
  const sy0 = uv0.y * ih;
  const sx1 = uv1.x * iw;
  const sy1 = uv1.y * ih;
  const sx2 = uv2.x * iw;
  const sy2 = uv2.y * ih;

  const denom = sx0 * (sy2 - sy1) - sx1 * sy2 + sx2 * sy1 + (sx1 - sx2) * sy0;
  if (Math.abs(denom) < 1e-4) return;

  const a = -(sy0 * (p2.x - p1.x) - sy1 * p2.x + sy2 * p1.x + (sy1 - sy2) * p0.x) / denom;
  const b = (sy1 * p2.y + sy0 * (p1.y - p2.y) - sy2 * p1.y + (sy2 - sy1) * p0.y) / denom;
  const c = (sx0 * (p2.x - p1.x) - sx1 * p2.x + sx2 * p1.x + (sx1 - sx2) * p0.x) / denom;
  const d = -(sx1 * p2.y + sx0 * (p1.y - p2.y) - sx2 * p1.y + (sx2 - sx1) * p0.y) / denom;
  const e =
    (sx0 * (sy2 * p1.x - sy1 * p2.x) +
      sy0 * (sx1 * p2.x - sx2 * p1.x) +
      (sx2 * sy1 - sx1 * sy2) * p0.x) /
    denom;
  const f =
    (sx0 * (sy2 * p1.y - sy1 * p2.y) +
      sy0 * (sx1 * p2.y - sx2 * p1.y) +
      (sx2 * sy1 - sx1 * sy2) * p0.y) /
    denom;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(b0.x, b0.y);
  ctx.lineTo(b1.x, b1.y);
  ctx.lineTo(b2.x, b2.y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Clean linear-blend-skinned NxM mesh over pre-baked offscreen canvases (zero UV-flip bugs, zero per-triangle filter lag).
 */
function drawSkinnedMesh(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement | null,
  cols: number,
  rows: number,
  width: number,
  height: number,
  pivotU: number,
  pivotV: number,
  bones: BoneTransform[],
  weightFn: (u: number, v: number) => number[],
  deformFn?: (u: number, v: number) => Vec2
) {
  if (!img) return;

  const grid: { p: Vec2; uv: Vec2 }[][] = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const rowPts: { p: Vec2; uv: Vec2 }[] = [];
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const weights = weightFn(u, v);
      const lx = (u - pivotU) * width;
      const ly = (v - pivotV) * height;
      const extra = deformFn ? deformFn(u, v) : { x: 0, y: 0 };

      let wx = 0;
      let wy = 0;
      let totalW = 0;
      for (let bi = 0; bi < bones.length; bi++) {
        const w = weights[bi] ?? 0;
        if (w <= 0) continue;
        const tp = transformPoint(bones[bi], lx + extra.x, ly + extra.y);
        wx += tp.x * w;
        wy += tp.y * w;
        totalW += w;
      }
      if (totalW > 0) {
        wx /= totalW;
        wy /= totalW;
      }
      rowPts.push({ p: { x: wx, y: wy }, uv: { x: u, y: v } });
    }
    grid.push(rowPts);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tl = grid[r][c];
      const tr = grid[r][c + 1];
      const bl = grid[r + 1][c];
      const br = grid[r + 1][c + 1];
      drawTexturedTriangle(ctx, img, tl.p, tr.p, br.p, tl.uv, tr.uv, br.uv);
      drawTexturedTriangle(ctx, img, tl.p, br.p, bl.p, tl.uv, br.uv, bl.uv);
    }
  }
}

function drawRigidPart(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement | null,
  width: number,
  height: number,
  pivotU: number,
  pivotV: number,
  bone: BoneTransform
) {
  if (!img) return;
  ctx.save();
  ctx.translate(bone.x, bone.y);
  ctx.rotate(bone.angle);
  ctx.scale(bone.scaleX, bone.scaleY);
  ctx.drawImage(img, -pivotU * width, -pivotV * height, width, height);
  ctx.restore();
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function offsetBone(bone: BoneTransform, dx: number, dy: number): BoneTransform {
  return { ...bone, x: bone.x + dx, y: bone.y + dy };
}

export const MonsterBoneRig: React.FC<MonsterBoneRigProps> = ({
  monster,
  mode,
  intensity = 0.5,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startTimeRef = useRef<number>(performance.now());
  const modeRef = useRef(mode);
  const intensityRef = useRef(intensity);
  const monsterRef = useRef(monster);
  const bakedRef = useRef<BakedPartSet | null>(null);

  useEffect(() => {
    if (mode === 'jumpscare' && modeRef.current !== 'jumpscare') {
      startTimeRef.current = performance.now();
    }
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    monsterRef.current = monster;
  }, [monster]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const headImg = getPartImage(MONSTER_PARTS.headUpper);
    const jawImg = getPartImage(MONSTER_PARTS.jawLower);
    const clawImg = getPartImage(MONSTER_PARTS.clawLimb);

    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const ensureBakedParts = (currMonster: HorrorMonsterDef): BakedPartSet => {
      const bodyImg = getPartImage(currMonster.sprite);
      const allReady =
        headImg.complete &&
        headImg.naturalWidth > 0 &&
        jawImg.complete &&
        jawImg.naturalWidth > 0 &&
        clawImg.complete &&
        clawImg.naturalWidth > 0 &&
        bodyImg.complete &&
        bodyImg.naturalWidth > 0;

      const cacheKey = `${currMonster.id}:${allReady ? 'ready' : 'partial'}`;
      if (bakedRef.current && bakedRef.current.key === cacheKey) {
        return bakedRef.current;
      }

      const bakedHead = bakeCanvas(headImg, `${currMonster.partTint} contrast(1.16)`, false);
      const bakedJaw = bakeCanvas(jawImg, `${currMonster.partTint} contrast(1.16)`, false);
      const bakedBody = bakeCanvas(bodyImg, 'contrast(1.2)', false, 640);

      const baked: BakedPartSet = {
        key: cacheKey,
        head: bakedHead,
        jaw: bakedJaw,
        headRed: bakeChromaGhost(bakedHead, 'rgba(239, 68, 68, 0.72)'),
        headCyan: bakeChromaGhost(bakedHead, 'rgba(34, 211, 238, 0.65)'),
        jawRed: bakeChromaGhost(bakedJaw, 'rgba(239, 68, 68, 0.72)'),
        jawCyan: bakeChromaGhost(bakedJaw, 'rgba(34, 211, 238, 0.65)'),
        // claw_limb_down.png naturally reaches from top-left shoulder -> bottom-right talons (Right arm)
        clawLeft: bakeClawCanvas(clawImg, `${currMonster.partTint} contrast(1.12)`, true),
        clawRight: bakeClawCanvas(clawImg, `${currMonster.partTint} contrast(1.12)`, false),
        stalkBody: bakedBody,
        stalkBodyRed: bakeChromaGhost(bakedBody, currMonster.id === 'gloom_screamer' ? 'rgba(217, 70, 239, 0.72)' : 'rgba(239, 68, 68, 0.72)'),
        stalkBodyCyan: bakeChromaGhost(bakedBody, 'rgba(34, 211, 238, 0.65)'),
      };
      if (allReady) {
        bakedRef.current = baked;
      }
      return baked;
    };

    const drawFrame = (now: number) => {
      const w = canvas.clientWidth || 400;
      const h = canvas.clientHeight || 400;
      const currMode = modeRef.current;
      const currMonster = monsterRef.current;
      const currIntensity = intensityRef.current;
      const parts = ensureBakedParts(currMonster);

      ctx.clearRect(0, 0, w, h);

      const elapsed = Math.max(0, (now - startTimeRef.current) / 1000);
      const minDim = Math.min(w, h);

      if (currMode === 'stalk') {
        const breath = Math.sin(now * 0.0024);
        const twitch = Math.sin(now * 0.015) * Math.max(0, Math.sin(now * 0.0012));
        const baseScale = 0.72 + currIntensity * 0.3;
        const cx = w * 0.5 + twitch * 4;
        const cy = h * 0.52 + breath * 6;

        const rootBone: BoneTransform = {
          x: cx,
          y: cy,
          angle: Math.sin(now * 0.0014) * 0.035,
          scaleX: baseScale * (1 + breath * 0.025),
          scaleY: baseScale * (1 - breath * 0.02),
        };
        const headSwayBone: BoneTransform = {
          x: cx + Math.sin(now * 0.003) * 4,
          y: cy - minDim * 0.04,
          angle: Math.sin(now * 0.002) * 0.055,
          scaleX: rootBone.scaleX,
          scaleY: rootBone.scaleY,
        };

        const bodySize = minDim * 0.84;
        ctx.save();
        ctx.globalAlpha = 0.4 + currIntensity * 0.48;
        drawSkinnedMesh(
          ctx,
          parts.stalkBody,
          2,
          2,
          bodySize,
          bodySize,
          0.5,
          0.5,
          [headSwayBone, rootBone],
          (_u, v) => [Math.max(0, 1 - v * 1.4), Math.min(1, v * 1.4)]
        );
        ctx.restore();

        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      // === AAA HORROR CHOREOGRAPHED JUMPSCARE RIG ===
      // Beat 1 (0.00 - 0.09s): Hyper-fast explosive snap lunge right into the camera lens
      // Beat 2 (0.06 - 0.36s): Staggered wide palms-down claw grab sweeps framing the viewport edges
      // Beat 3 (0.36 - 2.30s): Stepped animatronic/possessed head snaps, violent jaw slams, camera trauma roll, RGB glitch split
      const isReport = currMode === 'report';
      const snapStep = Math.floor(elapsed * 28); // 28Hz stepped horror frame snaps
      const fastTwitchX = steppedNoise(snapStep, 1);
      const fastTwitchY = steppedNoise(snapStep, 2);
      const twitchAngle = steppedNoise(snapStep, 3);
      const twitchJaw = steppedNoise(snapStep, 4);
      const spikeBeat = Math.abs(steppedNoise(Math.floor(elapsed * 16), 7)) > 0.52;

      const lungeT = isReport ? 1 : easeOutExpo(clamp01(elapsed / 0.075));
      const rightSwipeT = isReport ? 1 : easeOutBack(clamp01((elapsed - 0.04) / 0.19));
      const leftSwipeT = isReport ? 1 : easeOutBack(clamp01((elapsed - 0.13) / 0.19));

      // Double forward snap-lunges right back into the viewer's face
      const secondaryBiteLunge = isReport
        ? 0
        : Math.exp(-Math.pow((elapsed - 0.46) / 0.1, 2)) * 0.3 +
          Math.exp(-Math.pow((elapsed - 1.12) / 0.11, 2)) * 0.24;

      // Violent asymmetric head-snapping (snaps hard left/right rather than gentle sine wave)
      const headSnapWave = isReport
        ? Math.sin(now * 0.0022) * 0.025
        : Math.sin(elapsed * 22.5) * 0.2 +
          twitchAngle * (elapsed < 1.45 ? 0.135 : 0.05);

      // Erratic slamming jaw chomp curve (snaps from 0.22 to 1.0 violently)
      const jawPulse = isReport
        ? 0.42 + Math.sin(now * 0.004) * 0.1
        : clamp01(
            0.25 +
              lungeT * 0.75 +
              Math.pow(Math.abs(Math.sin(elapsed * 16.5)), 0.55) * 0.24 +
              twitchJaw * 0.2
          );

      // Trauma shake + camera roll around center of viewport
      const decay = isReport ? 0 : Math.pow(clamp01(1 - elapsed / 2.2), 0.85);
      const shakeAmp = isReport ? 1.5 : 11 + decay * 36;
      const shakeX =
        Math.sin(now * 0.082) * shakeAmp * 0.68 + (isReport ? 0 : fastTwitchX * shakeAmp * 0.62);
      const shakeY =
        Math.cos(now * 0.097) * shakeAmp * 0.6 + (isReport ? 0 : fastTwitchY * shakeAmp * 0.52);
      const camRoll = isReport
        ? 0
        : (Math.sin(elapsed * 25) * 0.055 + twitchAngle * 0.04) * (0.42 + decay * 0.85);

      const globalScale = isReport
        ? 0.94 + Math.sin(now * 0.0028) * 0.02
        : 0.55 +
          lungeT * 0.93 +
          secondaryBiteLunge +
          (spikeBeat ? 0.075 : 0) +
          Math.sin(elapsed * 35) * 0.042;

      // Aggressive close-up framing so the skull fills mobile portrait AND desktop landscape right in your face
      const headW = Math.max(minDim * 1.12, Math.min(w * 0.98, h * 0.86));
      const headH = headW / 1.073; // exact aspect ratio of head_upper.png (854x796)
      const cx = w * 0.5 + shakeX;
      const cy = h * (isReport ? 0.44 : 0.47) + shakeY;

      ctx.save();
      if (!isReport) {
        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(camRoll);
        ctx.translate(-w * 0.5, -h * 0.5);
      }

      // 0. Writhing Abyssal Shadow Tendrils creeping in from viewport edges during the scare
      if (!isReport) {
        ctx.save();
        ctx.fillStyle = '#030106';
        ctx.strokeStyle = currMonster.glowRgba;
        ctx.lineWidth = 1.5;
        const tendrilCount = 12;
        for (let ti = 0; ti < tendrilCount; ti++) {
          const ang = (Math.PI * 2 * ti) / tendrilCount + Math.sin(elapsed * 6 + ti) * 0.08;
          const reach = (0.34 + 0.14 * Math.sin(elapsed * 18 + ti * 1.7)) * Math.max(w, h);
          const edgeR = Math.hypot(w, h) * 0.58;
          const sx = w * 0.5 + Math.cos(ang) * edgeR;
          const sy = h * 0.5 + Math.sin(ang) * edgeR;
          const tx = w * 0.5 + Math.cos(ang) * (edgeR - reach);
          const ty = h * 0.5 + Math.sin(ang) * (edgeR - reach);
          const perpX = -Math.sin(ang);
          const perpY = Math.cos(ang);
          const whip = Math.sin(elapsed * 28 + ti * 2.3) * 32;
          const baseWidth = 22 + (ti % 3) * 10;

          ctx.beginPath();
          ctx.moveTo(sx + perpX * baseWidth, sy + perpY * baseWidth);
          ctx.quadraticCurveTo(
            (sx + tx) * 0.5 + perpX * (whip + baseWidth * 0.45),
            (sy + ty) * 0.5 + perpY * (whip + baseWidth * 0.45),
            tx,
            ty
          );
          ctx.quadraticCurveTo(
            (sx + tx) * 0.5 + perpX * (whip - baseWidth * 0.45),
            (sy + ty) * 0.5 + perpY * (whip - baseWidth * 0.45),
            sx - perpX * baseWidth,
            sy - perpY * baseWidth
          );
          ctx.closePath();
          ctx.globalAlpha = 0.88;
          ctx.fill();
        }
        ctx.restore();
      }

      // 1. Looming Pitch-Black Torso & Backlit Horror Rim Aura
      if (!isReport) {
        ctx.save();
        const auraR = Math.max(8, headW * 1.25 * globalScale);
        const shadowAura = ctx.createRadialGradient(
          cx,
          cy + headH * 0.18,
          Math.max(2, headW * 0.08),
          cx,
          cy + headH * 0.22,
          auraR
        );
        shadowAura.addColorStop(0, spikeBeat ? 'rgba(239, 68, 68, 0.82)' : currMonster.glowRgba);
        shadowAura.addColorStop(0.38, 'rgba(20, 4, 10, 0.94)');
        shadowAura.addColorStop(0.76, 'rgba(4, 1, 6, 0.85)');
        shadowAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = 0.95 * clamp01(lungeT * 1.4);
        ctx.fillStyle = shadowAura;
        ctx.beginPath();
        ctx.arc(cx, cy + headH * 0.2, auraR, 0, Math.PI * 2);
        ctx.fill();

        const bodyRx = Math.max(8, headW * 0.96 * globalScale);
        const bodyRy = Math.max(8, headH * 0.76 * globalScale);
        const bodyGrad = ctx.createRadialGradient(
          cx,
          cy + headH * 0.44 * globalScale,
          Math.max(2, headW * 0.18 * globalScale),
          cx,
          cy + headH * 0.62 * globalScale,
          bodyRx
        );
        bodyGrad.addColorStop(0, 'rgba(12, 4, 12, 0.98)');
        bodyGrad.addColorStop(0.6, 'rgba(5, 2, 8, 0.92)');
        bodyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy + headH * 0.62 * globalScale,
          bodyRx,
          bodyRy,
          headSnapWave * 0.3,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }

      const chromaStrength = isReport ? 0 : elapsed < 0.85 || spikeBeat ? 1.15 : 0.35;
      const chromaShift =
        chromaStrength * (5 + decay * 12 + (spikeBeat ? 9 : 0)) * (fastTwitchX >= 0 ? 1 : -1);

      const isBoneFiend = currMonster.id === 'bone_fiend';
      const showForegroundClaws = isBoneFiend || currMonster.id === 'shard_stalker';

      if (showForegroundClaws) {
        // 2. WIDE SHOULDER-ANCHORED PALMS-DOWN CLAW GRABS (edge-of-lens predator rake)
        const clawSize = Math.max(headW * 1.12, h * 0.45);
        const armScale = globalScale * 0.96;
        const rakeL = isReport
          ? Math.sin(now * 0.003) * 0.05
          : Math.sin(elapsed * 22) * 0.22 + fastTwitchX * 0.09;
        const rakeR = isReport
          ? -Math.sin(now * 0.003) * 0.05
          : Math.sin(elapsed * 23.5 + 1.1) * 0.22 + fastTwitchY * 0.09;

        // Monster's Right Claw
        const swipeAngleR = isReport ? 0.34 : -0.18 + rightSwipeT * 0.56 + rakeR * 0.48;
        const shoulderR: BoneTransform = {
          x: cx + headW * 0.43 * globalScale + shakeX * 0.3,
          y: cy + headH * 0.26 * globalScale + shakeY * 0.3,
          angle: swipeAngleR,
          scaleX: armScale * (0.86 + rightSwipeT * 0.26),
          scaleY: armScale * (0.86 + rightSwipeT * 0.26),
          jointLx: 0,
          jointLy: 0,
        };
        const wristLxR = (0.48 - 0.14) * clawSize;
        const wristLyR = (0.48 - 0.14) * clawSize;
        const wristWorldR = transformPoint(shoulderR, wristLxR, wristLyR);
        const handR: BoneTransform = {
          x: wristWorldR.x,
          y: wristWorldR.y,
          angle: shoulderR.angle + 0.12 * rightSwipeT + rakeR * 0.9,
          scaleX: shoulderR.scaleX * 1.1,
          scaleY: shoulderR.scaleY * 1.1,
          jointLx: wristLxR,
          jointLy: wristLyR,
        };

        ctx.save();
        ctx.globalAlpha = isReport ? 0.22 : clamp01((elapsed - 0.025) * 16);
        drawSkinnedMesh(
          ctx,
          parts.clawRight,
          3,
          2,
          clawSize,
          clawSize,
          0.14,
          0.14,
          [shoulderR, handR],
          (u, v) => {
            const along = clamp01((u + v - 0.28) / 0.82);
            const wHand = along * along * (3 - 2 * along);
            return [1 - wHand, wHand];
          }
        );
        ctx.restore();

        // Monster's Left Claw (staggered slightly later)
        const swipeAngleL = isReport ? -0.34 : 0.18 - leftSwipeT * 0.56 - rakeL * 0.48;
        const shoulderL: BoneTransform = {
          x: cx - headW * 0.43 * globalScale + shakeX * 0.3,
          y: cy + headH * 0.26 * globalScale + shakeY * 0.3,
          angle: swipeAngleL,
          scaleX: armScale * (0.86 + leftSwipeT * 0.26),
          scaleY: armScale * (0.86 + leftSwipeT * 0.26),
          jointLx: 0,
          jointLy: 0,
        };
        const wristLxL = (0.52 - 0.86) * clawSize;
        const wristLyL = (0.48 - 0.14) * clawSize;
        const wristWorldL = transformPoint(shoulderL, wristLxL, wristLyL);
        const handL: BoneTransform = {
          x: wristWorldL.x,
          y: wristWorldL.y,
          angle: shoulderL.angle - 0.12 * leftSwipeT - rakeL * 0.9,
          scaleX: shoulderL.scaleX * 1.1,
          scaleY: shoulderL.scaleY * 1.1,
          jointLx: wristLxL,
          jointLy: wristLyL,
        };

        ctx.save();
        ctx.globalAlpha = isReport ? 0.22 : clamp01((elapsed - 0.11) * 16);
        drawSkinnedMesh(
          ctx,
          parts.clawLeft,
          3,
          2,
          clawSize,
          clawSize,
          0.86,
          0.14,
          [shoulderL, handL],
          (u, v) => {
            const along = clamp01(((1 - u) + v - 0.28) / 0.82);
            const wHand = along * along * (3 - 2 * along);
            return [1 - wHand, wHand];
          }
        );
        ctx.restore();
      }

      if (isBoneFiend) {
        // 3. Upper Cranium Skull Bone (with rapid animatronic head-snaps)
        const headBone: BoneTransform = {
          x: cx,
          y: cy - headH * 0.05 * globalScale,
          angle: headSnapWave,
          scaleX: globalScale * (1 + (spikeBeat ? 0.06 : Math.sin(elapsed * 26) * 0.032)),
          scaleY: globalScale * (1 - (spikeBeat ? 0.045 : Math.sin(elapsed * 26) * 0.025)),
        };

        // 4. Hinged Lower Jaw Mandible Bone
        const jawW = headW * 0.67;
        const jawH = jawW / 1.188;
        const jawAnchorLocal = transformPoint(headBone, 0, headH * 0.07);
        const jawBone: BoneTransform = {
          x: jawAnchorLocal.x,
          y: jawAnchorLocal.y + jawH * (0.04 + jawPulse * 0.25) * globalScale,
          angle:
            headBone.angle * 0.85 +
            (isReport ? Math.sin(now * 0.004) * 0.015 : Math.sin(elapsed * 33) * 0.09 + twitchJaw * 0.065),
          scaleX: headBone.scaleX * (0.98 - jawPulse * 0.03),
          scaleY: headBone.scaleY * (0.92 + jawPulse * 0.45),
        };

        // Abyssal Pitch-Black Throat, Glowing Maw Core & Stretched Gore/Saliva Strands
        if (!isReport) {
          const mouthCenter = transformPoint(headBone, 0, headH * 0.31);
          ctx.save();
          ctx.globalAlpha = 0.98;
          ctx.fillStyle = '#020004';
          ctx.beginPath();
          ctx.ellipse(
            mouthCenter.x,
            mouthCenter.y,
            Math.max(4, headW * 0.24 * globalScale),
            Math.max(4, headH * (0.21 + jawPulse * 0.27) * globalScale),
            headBone.angle,
            0,
            Math.PI * 2
          );
          ctx.fill();

          const throatR = Math.max(6, headW * 0.3 * globalScale);
          const throatGlow = ctx.createRadialGradient(
            mouthCenter.x,
            mouthCenter.y,
            2,
            mouthCenter.x,
            mouthCenter.y,
            throatR
          );
          throatGlow.addColorStop(0, spikeBeat ? '#ffffff' : currMonster.eyeColor);
          throatGlow.addColorStop(0.42, currMonster.glowRgba);
          throatGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.62 + jawPulse * 0.38;
          ctx.fillStyle = throatGlow;
          ctx.beginPath();
          ctx.arc(mouthCenter.x, mouthCenter.y, throatR, 0, Math.PI * 2);
          ctx.fill();

          // Dark crimson saliva / ichor strands snapping between upper palate and lower jaw
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = 'rgba(185, 28, 28, 0.78)';
          for (let s = -2; s <= 2; s++) {
            const sx = s * headW * 0.045;
            const upperPt = transformPoint(headBone, sx, headH * 0.17);
            const lowerPt = transformPoint(jawBone, sx * 0.85, jawH * 0.26);
            ctx.lineWidth = Math.max(1.4, (3 - jawPulse * 1.4) * globalScale);
            ctx.beginPath();
            ctx.moveTo(upperPt.x, upperPt.y);
            ctx.quadraticCurveTo(
              (upperPt.x + lowerPt.x) * 0.5 + fastTwitchX * 3.5,
              (upperPt.y + lowerPt.y) * 0.5,
              lowerPt.x,
              lowerPt.y
            );
            ctx.stroke();
          }
          ctx.restore();
        }

        if (!isReport && Math.abs(chromaShift) > 1.5) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = elapsed < 0.45 || spikeBeat ? 0.46 : 0.18;
          drawRigidPart(ctx, parts.jawRed, jawW, jawH, 0.5, 0.12, offsetBone(jawBone, -chromaShift, -2));
          drawRigidPart(ctx, parts.jawCyan, jawW, jawH, 0.5, 0.12, offsetBone(jawBone, chromaShift, 2));
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = isReport ? 0.3 : 1;
        drawRigidPart(ctx, parts.jaw, jawW, jawH, 0.5, 0.12, jawBone);
        ctx.restore();

        if (!isReport && Math.abs(chromaShift) > 1.5) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = elapsed < 0.45 || spikeBeat ? 0.48 : 0.18;
          drawRigidPart(ctx, parts.headRed, headW, headH, 0.5, 0.56, offsetBone(headBone, -chromaShift, -2));
          drawRigidPart(ctx, parts.headCyan, headW, headH, 0.5, 0.56, offsetBone(headBone, chromaShift, 2));
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = isReport ? 0.34 : 1;
        drawRigidPart(ctx, parts.head, headW, headH, 0.5, 0.56, headBone);
        ctx.restore();

        if (!isReport) {
          const eyeOffsets = [
            { lx: -headW * 0.132, ly: -headH * 0.02 },
            { lx: headW * 0.132, ly: -headH * 0.02 },
          ];
          eyeOffsets.forEach((eo) => {
            const ep = transformPoint(headBone, eo.lx, eo.ly);
            const pulse = spikeBeat ? 0.075 : Math.sin(now * 0.065) * 0.032;
            const eyeR = Math.max(4, headW * (0.2 + pulse) * globalScale);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const eg = ctx.createRadialGradient(ep.x, ep.y, 1, ep.x, ep.y, eyeR);
            eg.addColorStop(0, '#ffffff');
            eg.addColorStop(0.24, currMonster.eyeColor);
            eg.addColorStop(0.65, currMonster.glowRgba);
            eg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.arc(ep.x, ep.y, eyeR, 0, Math.PI * 2);
            ctx.fill();

            if (spikeBeat || elapsed < 0.55) {
              const streakW = headW * 0.42 * globalScale;
              const sg = ctx.createLinearGradient(ep.x - streakW, ep.y, ep.x + streakW, ep.y);
              sg.addColorStop(0, 'rgba(0,0,0,0)');
              sg.addColorStop(0.5, '#ffffff');
              sg.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.save();
              ctx.translate(ep.x, ep.y);
              ctx.rotate(headBone.angle);
              ctx.fillStyle = sg;
              ctx.globalAlpha = 0.82;
              ctx.fillRect(-streakW, -2.5, streakW * 2, 5);
              ctx.restore();
            }
            ctx.restore();

            // Razor-thin predator slit pupil sized to the actual eye socket
            ctx.save();
            ctx.translate(ep.x, ep.y);
            ctx.rotate(headBone.angle + twitchAngle * 0.2);
            ctx.fillStyle = '#020003';
            ctx.beginPath();
            ctx.ellipse(
              0,
              0,
              Math.max(1.5, headW * 0.008 * globalScale),
              Math.max(5, headW * 0.046 * globalScale),
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.restore();
          });
        }
      } else {
        // === UNIQUE FULL-ART MONSTER JUMPSCARE RIGS (Gloom Screamer / Obsidian Behemoth / Shard Stalker) ===
        const imgAspect =
          parts.stalkBody && parts.stalkBody.height > 0
            ? parts.stalkBody.width / parts.stalkBody.height
            : 1;
        const baseW = Math.max(minDim * 1.32, Math.min(w * 1.38, h * 0.92));
        const baseH = baseW / imgAspect;

        const isScreamer = currMonster.id === 'gloom_screamer';
        const isBehemoth = currMonster.id === 'obsidian_behemoth';

        // Per-monster pivot & eye coordinates aligned to their artwork's skull & eyes
        const pivotU = isScreamer ? 0.5 : isBehemoth ? 0.55 : 0.64;
        const pivotV = isScreamer ? 0.33 : isBehemoth ? 0.31 : 0.33;

        const stompLift = isBehemoth && !isReport ? Math.abs(Math.sin(elapsed * 18)) * 22 : 0;
        const glitchTeleportX = isScreamer && !isReport && spikeBeat ? fastTwitchX * 32 : 0;
        const pounceTilt =
          currMonster.id === 'shard_stalker' && !isReport ? -0.15 + headSnapWave * 0.9 : headSnapWave * 0.95;

        const monsterBone: BoneTransform = {
          x: cx + glitchTeleportX,
          y: cy - stompLift,
          angle: isReport ? Math.sin(now * 0.0022) * 0.025 : pounceTilt,
          scaleX:
            globalScale *
            (isBehemoth ? 1.18 : isScreamer ? 1.12 : 1.08) *
            (1 + (spikeBeat ? 0.065 : Math.sin(elapsed * 24) * 0.038)),
          scaleY:
            globalScale *
            (isBehemoth ? 1.18 : isScreamer ? 1.12 : 1.08) *
            (1 - (spikeBeat ? 0.048 : Math.sin(elapsed * 24) * 0.03)),
        };

        if (!isReport && Math.abs(chromaShift) > 1.5) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = elapsed < 0.45 || spikeBeat ? 0.5 : 0.2;
          drawRigidPart(
            ctx,
            parts.stalkBodyRed,
            baseW,
            baseH,
            pivotU,
            pivotV,
            offsetBone(monsterBone, -chromaShift * 1.2, -2)
          );
          drawRigidPart(
            ctx,
            parts.stalkBodyCyan,
            baseW,
            baseH,
            pivotU,
            pivotV,
            offsetBone(monsterBone, chromaShift * 1.2, 2)
          );
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = isReport ? 0.34 : isScreamer && spikeBeat ? 0.88 : 1;
        drawRigidPart(ctx, parts.stalkBody, baseW, baseH, pivotU, pivotV, monsterBone);
        ctx.restore();

        // Eye socket flares + predator slits mapped to each monster's actual face
        if (!isReport) {
          const eyeOffsets = isScreamer
            ? [
                { lx: -baseW * 0.065, ly: -baseH * 0.042 },
                { lx: baseW * 0.065, ly: -baseH * 0.042 },
              ]
            : isBehemoth
            ? [
                { lx: baseW * 0.052, ly: -baseH * 0.055 },
                { lx: baseW * 0.125, ly: -baseH * 0.052 },
              ]
            : [
                { lx: baseW * 0.088, ly: -baseH * 0.095 },
                { lx: baseW * 0.132, ly: -baseH * 0.086 },
              ];

          eyeOffsets.forEach((eo) => {
            const ep = transformPoint(monsterBone, eo.lx, eo.ly);
            const pulse = spikeBeat ? 0.06 : Math.sin(now * 0.065) * 0.025;
            const eyeR = Math.max(4, baseW * (0.125 + pulse) * globalScale);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const eg = ctx.createRadialGradient(ep.x, ep.y, 1, ep.x, ep.y, eyeR);
            eg.addColorStop(0, '#ffffff');
            eg.addColorStop(0.24, currMonster.eyeColor);
            eg.addColorStop(0.65, currMonster.glowRgba);
            eg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.arc(ep.x, ep.y, eyeR, 0, Math.PI * 2);
            ctx.fill();

            if (spikeBeat || elapsed < 0.55) {
              const streakW = baseW * 0.28 * globalScale;
              const sg = ctx.createLinearGradient(ep.x - streakW, ep.y, ep.x + streakW, ep.y);
              sg.addColorStop(0, 'rgba(0,0,0,0)');
              sg.addColorStop(0.5, '#ffffff');
              sg.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.save();
              ctx.translate(ep.x, ep.y);
              ctx.rotate(monsterBone.angle);
              ctx.fillStyle = sg;
              ctx.globalAlpha = 0.82;
              ctx.fillRect(-streakW, -2.2, streakW * 2, 4.4);
              ctx.restore();
            }
            ctx.restore();

            // Slit pupil sized to the monster's eye socket
            ctx.save();
            ctx.translate(ep.x, ep.y);
            ctx.rotate(monsterBone.angle + twitchAngle * 0.2);
            ctx.fillStyle = '#020003';
            ctx.beginPath();
            ctx.ellipse(
              0,
              0,
              Math.max(1.4, baseW * 0.006 * globalScale),
              Math.max(4, baseW * 0.028 * globalScale),
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.restore();
          });
        }
      }

      // Brief photonegative difference strobe bursts on peak scream beats (terrifying silhouette invert!)
      if (!isReport && elapsed < 1.65) {
        const negStep = Math.floor(elapsed * 22);
        const negVal = Math.abs(steppedNoise(negStep, 11));
        if (negVal > 0.87) {
          ctx.save();
          ctx.globalCompositeOperation = 'difference';
          ctx.fillStyle = negVal > 0.94 ? 'rgba(245, 245, 245, 0.85)' : 'rgba(254, 202, 202, 0.62)';
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
};
