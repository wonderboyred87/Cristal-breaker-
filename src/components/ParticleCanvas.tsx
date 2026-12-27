import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { ItemId } from '../types/game';
import { ITEM_EFFECT_DEFS } from '../data/itemEffects';
import { resolveAssetUrl } from '../utils/assetUrl';

export interface ParticleBurstOpts {
  normX?: number;
  normY?: number;
  color: string;
  secondaryColor?: string;
  count?: number;
  isCrit?: boolean;
  isWeakSpot?: boolean;
  isShatter?: boolean;
}

export interface MaterialShatterOpts {
  imageSrc: string;
  normX: number;
  normY: number;
  sizePx: number;
  glowColor: string;
  secondaryColor: string;
  tint?: string;
}

export interface ParticleCanvasHandle {
  spawnBurst: (opts: ParticleBurstOpts) => void;
  spawnMaterialShatter: (opts: MaterialShatterOpts) => void;
  spawnItemEffect: (itemId: ItemId, normX?: number, normY?: number) => void;
  spawnTrail: (fromNormX: number, fromNormY: number, color: string) => void;
  triggerImpactLight: (normX: number, normY: number, color: string, intensity?: number) => void;
  setPointerLight: (normX: number | null, normY: number | null) => void;
}

interface ShardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  decay: number;
  color: string;
  highlight: string;
  kind: 'shard' | 'spark' | 'mote' | 'trail';
  sides: number;
  gravity: number;
  bounced?: boolean;
}

interface ShatterChunk {
  img: HTMLImageElement;
  tint?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  scale: number;
  alpha: number;
  decay: number;
  gravity: number;
  glowColor: string;
  spriteSize: number;
  centroidX: number;
  centroidY: number;
  poly: { x: number; y: number }[];
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  lineWidth: number;
  color: string;
}

interface LightningArc {
  points: { x: number; y: number }[];
  alpha: number;
  color: string;
  width: number;
}

interface DynamicLight {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
}

interface ParticleCanvasProps {
  ambientColor: string;
  paused?: boolean;
}

const imageCache = new Map<string, HTMLImageElement>();

function getCachedImage(src: string): HTMLImageElement {
  const resolved = resolveAssetUrl(src);
  const existing = imageCache.get(resolved);
  if (existing) return existing;
  const img = new Image();
  img.src = resolved;
  imageCache.set(resolved, img);
  return img;
}

function createLightningPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments = 6,
  jitter = 18
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const offset = (Math.random() - 0.5) * 2 * jitter * (1 - Math.abs(t - 0.5));
    pts.push({
      x: x1 + dx * t + nx * offset,
      y: y1 + dy * t + ny * offset,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

export const ParticleCanvas = React.forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  ({ ambientColor, paused = false }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef<ShardParticle[]>([]);
    const chunksRef = useRef<ShatterChunk[]>([]);
    const ringsRef = useRef<ShockwaveRing[]>([]);
    const arcsRef = useRef<LightningArc[]>([]);
    const lightsRef = useRef<DynamicLight[]>([]);
    const pointerLightRef = useRef<{ x: number; y: number } | null>(null);
    const ambientColorRef = useRef(ambientColor);
    const pausedRef = useRef(paused);

    useEffect(() => {
      ambientColorRef.current = ambientColor;
    }, [ambientColor]);

    useEffect(() => {
      pausedRef.current = paused;
    }, [paused]);

    useImperativeHandle(ref, () => ({
      setPointerLight: (normX, normY) => {
        if (normX === null || normY === null) {
          pointerLightRef.current = null;
        } else {
          pointerLightRef.current = { x: normX, y: normY };
        }
      },

      triggerImpactLight: (normX, normY, color, intensity = 0.7) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;
        lightsRef.current.push({
          x: normX * w,
          y: normY * h,
          radius: 110 + intensity * 140,
          color,
          alpha: Math.min(0.95, intensity),
          decay: 3.4,
        });
      },

      spawnBurst: ({
        normX = 0.5,
        normY = 0.5,
        color,
        secondaryColor = '#ffffff',
        count = 14,
        isCrit = false,
        isWeakSpot = false,
        isShatter = false,
      }) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;
        const cx = normX * w;
        const cy = normY * h;

        const powerHit = isCrit || isWeakSpot;
        const total = isShatter ? 56 : powerHit ? count + 18 : count;

        // Bright impact point light
        lightsRef.current.push({
          x: cx,
          y: cy,
          radius: isShatter ? 290 : powerHit ? 210 : 135,
          color: isWeakSpot ? '#38bdf8' : isCrit ? '#fbbf24' : color,
          alpha: isShatter ? 0.95 : powerHit ? 0.85 : 0.55,
          decay: isShatter ? 2.1 : 3.8,
        });

        // Shockwave rings
        ringsRef.current.push({
          x: cx,
          y: cy,
          radius: 10,
          maxRadius: isShatter ? 210 : powerHit ? 140 : 82,
          alpha: 0.92,
          lineWidth: isShatter ? 6.5 : powerHit ? 4.8 : 3,
          color: isWeakSpot ? '#7dd3fc' : isCrit ? '#fbbf24' : color,
        });
        if (powerHit || isShatter) {
          ringsRef.current.push({
            x: cx,
            y: cy,
            radius: 4,
            maxRadius: isShatter ? 260 : 175,
            alpha: 0.8,
            lineWidth: 2.5,
            color: '#ffffff',
          });
        }

        // Jagged Lightning / Energy Sparks Arcs on Crits, Weak Spots, Shatters
        if (powerHit || isShatter) {
          const arcCount = isShatter ? 6 : 3;
          for (let a = 0; a < arcCount; a++) {
            const angle = (Math.PI * 2 * a) / arcCount + (Math.random() - 0.5) * 0.7;
            const len = (isShatter ? 115 : 72) + Math.random() * 55;
            arcsRef.current.push({
              points: createLightningPoints(
                cx,
                cy,
                cx + Math.cos(angle) * len,
                cy + Math.sin(angle) * len,
                6,
                16
              ),
              alpha: 1,
              color: isWeakSpot ? '#38bdf8' : isCrit ? '#fde047' : color,
              width: isShatter ? 3.2 : 2.4,
            });
          }
        }

        // Faceted shards + hot glowing velocity sparks (bounded so rapid tapping stays smooth)
        if (particlesRef.current.length > 140) {
          particlesRef.current.splice(0, particlesRef.current.length - 140);
        }
        for (let i = 0; i < total; i++) {
          const angle = Math.random() * Math.PI * 2;
          const isSpark = i % 2 === 0;
          const speed = isShatter
            ? (isSpark ? 260 : 170) + Math.random() * 340
            : powerHit
            ? (isSpark ? 220 : 140) + Math.random() * 280
            : (isSpark ? 170 : 100) + Math.random() * 210;

          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * 26,
            y: cy + (Math.random() - 0.5) * 26,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (isShatter ? 140 : 85),
            size: isSpark ? 2.2 + Math.random() * 2.8 : 5 + Math.random() * (isShatter ? 10 : 7),
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 16,
            alpha: 1,
            decay: isShatter ? 1.0 + Math.random() * 0.6 : 1.5 + Math.random() * 0.9,
            color: i % 3 === 0 ? secondaryColor : color,
            highlight: '#ffffff',
            kind: isSpark ? 'spark' : 'shard',
            sides: 3 + Math.floor(Math.random() * 3),
            gravity: isSpark ? 480 : 580,
          });
        }
      },

      spawnMaterialShatter: ({
        imageSrc,
        normX,
        normY,
        sizePx,
        glowColor,
        secondaryColor,
        tint,
      }) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;
        const cx = normX * w;
        const cy = normY * h;
        const img = getCachedImage(imageSrc);
        const half = sizePx / 2;

        // Build radial Voronoi-style polygonal slices of the actual mineral sprite
        const sectorCount = 10;
        const angles: number[] = [];
        for (let i = 0; i < sectorCount; i++) {
          angles.push((i / sectorCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.28);
        }
        angles.sort((a, b) => a - b);

        const midPts = angles.map((a) => {
          const r = half * (0.44 + Math.random() * 0.14);
          return { x: Math.cos(a) * r, y: Math.sin(a) * r, angle: a };
        });
        const outerPts = angles.map((a) => {
          const r = half * (0.94 + Math.random() * 0.14);
          return { x: Math.cos(a) * r, y: Math.sin(a) * r, angle: a };
        });

        const addPolyChunk = (polySpriteCoords: { x: number; y: number }[]) => {
          const n = polySpriteCoords.length;
          const centroidX = polySpriteCoords.reduce((s, p) => s + p.x, 0) / n;
          const centroidY = polySpriteCoords.reduce((s, p) => s + p.y, 0) / n;
          const outAngle = Math.atan2(centroidY, centroidX) + (Math.random() - 0.5) * 0.35;
          const distFromCenter = Math.hypot(centroidX, centroidY);
          const speed = 135 + (distFromCenter / Math.max(1, half)) * 220 + Math.random() * 140;

          chunksRef.current.push({
            img,
            tint,
            x: cx + centroidX,
            y: cy + centroidY,
            vx: Math.cos(outAngle) * speed,
            vy: Math.sin(outAngle) * speed - (110 + Math.random() * 90),
            rotation: 0,
            vRot: (Math.random() - 0.5) * 11,
            scale: 1,
            alpha: 1,
            decay: 0.92 + Math.random() * 0.45,
            gravity: 690,
            glowColor: Math.random() > 0.35 ? glowColor : secondaryColor,
            spriteSize: sizePx,
            centroidX,
            centroidY,
            poly: polySpriteCoords.map((p) => ({
              x: p.x - centroidX,
              y: p.y - centroidY,
            })),
          });
        };

        // Inner triangular core shards + outer trapezoidal shell chunks = 20 textured fragments
        if (chunksRef.current.length > 24) {
          chunksRef.current.splice(0, chunksRef.current.length - 24);
        }
        for (let i = 0; i < sectorCount; i++) {
          const next = (i + 1) % sectorCount;
          const jitterCore = {
            x: (Math.random() - 0.5) * 8,
            y: (Math.random() - 0.5) * 8,
          };
          addPolyChunk([jitterCore, midPts[i], midPts[next]]);
          addPolyChunk([midPts[i], outerPts[i], outerPts[next], midPts[next]]);
        }
      },

      spawnItemEffect: (itemId, normX = 0.5, normY = 0.48) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;
        const cx = normX * w;
        const cy = normY * h;
        const def = ITEM_EFFECT_DEFS[itemId];

        lightsRef.current.push({
          x: cx,
          y: cy,
          radius: 260,
          color: def.primaryColor,
          alpha: 0.92,
          decay: 1.5,
        });

        for (let r = 0; r < def.ringCount; r++) {
          ringsRef.current.push({
            x: cx,
            y: cy,
            radius: 14 + r * 24,
            maxRadius: 180 + r * 75,
            alpha: 0.9 - r * 0.14,
            lineWidth: r === 0 ? 5.5 : 3.2,
            color: def.palette[r % def.palette.length],
          });
        }

        if (def.lightningArcs > 0) {
          for (let a = 0; a < def.lightningArcs; a++) {
            const angle = (Math.PI * 2 * a) / def.lightningArcs + (Math.random() - 0.5) * 0.45;
            const len = 110 + Math.random() * 110;
            arcsRef.current.push({
              points: createLightningPoints(
                cx,
                cy,
                cx + Math.cos(angle) * len,
                cy + Math.sin(angle) * len,
                7,
                22
              ),
              alpha: 1,
              color: def.palette[a % def.palette.length],
              width: 3.1,
            });
          }
        }

        if (particlesRef.current.length > 160) {
          particlesRef.current.splice(0, particlesRef.current.length - 160);
        }

        const count = Math.min(44, def.particleCount + 6);
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
          const color = def.palette[i % def.palette.length];

          if (def.particleShape === 'feather') {
            particlesRef.current.push({
              x: cx + (Math.random() - 0.5) * 180,
              y: cy + (Math.random() - 0.5) * 110,
              vx: (Math.random() - 0.5) * 90,
              vy: -35 + Math.random() * 75,
              size: 4 + Math.random() * 5,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 4,
              alpha: 0.95,
              decay: 0.72 + Math.random() * 0.35,
              color,
              highlight: '#ffffff',
              kind: 'mote',
              sides: 4,
              gravity: 45,
            });
          } else if (def.particleShape === 'bubble') {
            particlesRef.current.push({
              x: cx + (Math.random() - 0.5) * 260,
              y: cy + 20 + Math.random() * 70,
              vx: (Math.random() - 0.5) * 45,
              vy: -130 - Math.random() * 140,
              size: 4 + Math.random() * 6,
              rotation: 0,
              vRot: 0,
              alpha: 0.9,
              decay: 0.75 + Math.random() * 0.4,
              color,
              highlight: '#ffffff',
              kind: 'mote',
              sides: 6,
              gravity: -90,
            });
          } else if (def.particleShape === 'sand') {
            const speed = 150 + Math.random() * 210;
            particlesRef.current.push({
              x: cx + Math.cos(angle) * 24,
              y: cy + Math.sin(angle) * 24,
              vx: Math.cos(angle + 0.95) * speed,
              vy: Math.sin(angle + 0.95) * speed,
              size: 3.5 + Math.random() * 4.5,
              rotation: Math.random() * Math.PI * 2,
              vRot: 12,
              alpha: 1,
              decay: 0.85 + Math.random() * 0.45,
              color,
              highlight: '#ffffff',
              kind: i % 2 === 0 ? 'spark' : 'shard',
              sides: 4,
              gravity: 110,
            });
          } else if (def.particleShape === 'ember') {
            const speed = 180 + Math.random() * 290;
            particlesRef.current.push({
              x: cx + (Math.random() - 0.5) * 24,
              y: cy + (Math.random() - 0.5) * 24,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 65,
              size: 3 + Math.random() * 5,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 18,
              alpha: 1,
              decay: 0.95 + Math.random() * 0.5,
              color,
              highlight: '#ffffff',
              kind: i % 3 === 0 ? 'shard' : 'spark',
              sides: 3,
              gravity: -60,
            });
          } else if (def.particleShape === 'diamond') {
            const speed = 190 + Math.random() * 290;
            particlesRef.current.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 40,
              size: 5 + Math.random() * 7,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 15,
              alpha: 1,
              decay: 0.72 + Math.random() * 0.42,
              color,
              highlight: '#ffffff',
              kind: 'shard',
              sides: 4,
              gravity: 260,
            });
          } else {
            // rune ward shards pulling around center
            const r = 110 + Math.random() * 90;
            particlesRef.current.push({
              x: cx + Math.cos(angle) * r,
              y: cy + Math.sin(angle) * r,
              vx: -Math.cos(angle) * 145,
              vy: -Math.sin(angle) * 145,
              size: 5 + Math.random() * 6,
              rotation: angle,
              vRot: 8,
              alpha: 1,
              decay: 0.8 + Math.random() * 0.35,
              color,
              highlight: '#fdf4ff',
              kind: 'shard',
              sides: 6,
              gravity: 0,
            });
          }
        }
      },

      spawnTrail: (fromNormX, fromNormY, color) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;
        const x = fromNormX * w;
        const y = fromNormY * h;
        for (let i = 0; i < 6; i++) {
          particlesRef.current.push({
            x: x + (Math.random() - 0.5) * 18,
            y: y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 60,
            vy: -190 - Math.random() * 140,
            size: 3 + Math.random() * 3.5,
            rotation: 0,
            vRot: 0,
            alpha: 1,
            decay: 1.9,
            color,
            highlight: '#ffffff',
            kind: 'trail',
            sides: 4,
            gravity: -120,
          });
        }
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let animId = 0;
      let lastTime = performance.now();
      let moteTimer = 0;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      window.addEventListener('resize', resize);

      if (paused) {
        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;
        ctx.clearRect(0, 0, w, h);
        return () => {
          window.removeEventListener('resize', resize);
        };
      }

      const tick = (now: number) => {
        if (pausedRef.current) return;
        const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
        lastTime = now;

        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;

        ctx.clearRect(0, 0, w, h);

        // === 1. DYNAMIC LIGHTING LAYER (Additive Radial Blooms) ===
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Ambient pulsing crystal glow around center rock
        const pulse = 0.14 + Math.sin(now * 0.003) * 0.04;
        const centerOuterR = Math.max(16, Math.min(w, h) * 0.42);
        const centerGrad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.48,
          10,
          w * 0.5,
          h * 0.48,
          centerOuterR
        );
        centerGrad.addColorStop(0, ambientColorRef.current);
        centerGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = pulse;
        ctx.fillStyle = centerGrad;
        ctx.fillRect(0, 0, w, h);

        // Pointer / miner lantern dynamic light
        if (pointerLightRef.current) {
          const lx = pointerLightRef.current.x * w;
          const ly = pointerLightRef.current.y * h;
          const pGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 165);
          pGrad.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
          pGrad.addColorStop(0.45, ambientColorRef.current);
          pGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.arc(lx, ly, 165, 0, Math.PI * 2);
          ctx.fill();
        }

        // Transient strike & shatter point lights
        const nextLights: DynamicLight[] = [];
        for (const light of lightsRef.current) {
          light.alpha -= light.decay * dt;
          const safeLightRadius = Math.max(4, light.radius);
          if (light.alpha > 0.02) {
            nextLights.push(light);
            const g = ctx.createRadialGradient(
              light.x,
              light.y,
              2,
              light.x,
              light.y,
              safeLightRadius
            );
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.28, light.color);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = Math.max(0, Math.min(1, light.alpha * 0.65));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(light.x, light.y, safeLightRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        lightsRef.current = nextLights;
        ctx.restore();

        // === 2. AMBIENT FLOATING CRYSTAL MOTES ===
        moteTimer += dt;
        if (moteTimer >= 0.18 && particlesRef.current.length < 120) {
          moteTimer = 0;
          particlesRef.current.push({
            x: w * 0.22 + Math.random() * (w * 0.56),
            y: h * 0.66 + Math.random() * (h * 0.18),
            vx: (Math.random() - 0.5) * 26,
            vy: -30 - Math.random() * 38,
            size: 1.8 + Math.random() * 2.8,
            rotation: 0,
            vRot: 0,
            alpha: 0.72,
            decay: 0.45,
            color: ambientColorRef.current,
            highlight: '#ffffff',
            kind: 'mote',
            sides: 4,
            gravity: 0,
          });
        }

        // === 3. SHOCKWAVE RINGS ===
        const nextRings: ShockwaveRing[] = [];
        for (const ring of ringsRef.current) {
          ring.radius = Math.max(0.5, ring.radius + (ring.maxRadius - ring.radius) * Math.min(1, dt * 11.5));
          ring.alpha -= dt * 3.1;
          if (ring.alpha > 0.02) {
            nextRings.push(ring);
            ctx.save();
            ctx.globalAlpha = Math.max(0, ring.alpha * 0.35);
            ctx.strokeStyle = ring.color;
            ctx.lineWidth = ring.lineWidth * 2.4;
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, Math.max(0.5, ring.radius), 0, Math.PI * 2);
            ctx.stroke();

            ctx.globalAlpha = Math.max(0, ring.alpha);
            ctx.lineWidth = ring.lineWidth;
            ctx.stroke();
            ctx.restore();
          }
        }
        ringsRef.current = nextRings;

        // === 4. TEXTURED MATERIAL SHATTER CHUNKS (Voronoi Glass/Rock Break) ===
        const nextChunks: ShatterChunk[] = [];
        for (const chunk of chunksRef.current) {
          chunk.vy += chunk.gravity * dt;
          chunk.vx *= 1 - Math.min(0.25, dt * 0.8);
          chunk.x += chunk.vx * dt;
          chunk.y += chunk.vy * dt;
          chunk.rotation += chunk.vRot * dt;
          chunk.scale = Math.max(0.45, chunk.scale - dt * 0.25);
          chunk.alpha -= chunk.decay * dt;

          // Slight floor bounce so broken pieces scatter across the cavern stone
          const floorY = h * 0.84;
          if (chunk.y > floorY && chunk.vy > 0) {
            chunk.y = floorY;
            chunk.vy *= -0.34;
            chunk.vx *= 0.75;
            chunk.vRot *= 0.6;
          }

          if (chunk.alpha <= 0.02) continue;
          nextChunks.push(chunk);

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, chunk.alpha));
          ctx.translate(chunk.x, chunk.y);
          ctx.rotate(chunk.rotation);
          ctx.scale(chunk.scale, chunk.scale);

          ctx.beginPath();
          chunk.poly.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.closePath();

          ctx.save();
          ctx.clip();
          if (chunk.img.complete && chunk.img.naturalWidth > 0) {
            const half = chunk.spriteSize / 2;
            ctx.drawImage(
              chunk.img,
              -half - chunk.centroidX,
              -half - chunk.centroidY,
              chunk.spriteSize,
              chunk.spriteSize
            );
          } else {
            ctx.fillStyle = chunk.glowColor;
            ctx.fill();
          }
          ctx.restore();

          // Luminous glass-edge fracture highlight + bold ink edge (zero shadowBlur stall)
          ctx.strokeStyle = chunk.glowColor;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.restore();
        }
        chunksRef.current = nextChunks;

        // === 5. PARTICLES & VELOCITY SPARKS ===
        const nextParticles: ShardParticle[] = [];
        for (const p of particlesRef.current) {
          p.vy += p.gravity * dt;
          p.vx *= 1 - Math.min(0.35, dt * 1.1);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rotation += p.vRot * dt;
          p.alpha -= p.decay * dt;

          // Sparks bounce off the cavern floor
          if (p.kind === 'spark' && !p.bounced && p.y > h * 0.83 && p.vy > 0) {
            p.y = h * 0.83;
            p.vy *= -0.45;
            p.vx *= 0.82;
            p.bounced = true;
          }

          if (p.alpha <= 0.02) continue;
          nextParticles.push(p);

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));

          if (p.kind === 'spark') {
            const angle = Math.atan2(p.vy, p.vx);
            const tailLen = Math.max(8, Math.min(28, Math.hypot(p.vx, p.vy) * 0.065));
            ctx.translate(p.x, p.y);
            ctx.rotate(angle);
            ctx.lineCap = 'round';

            // Outer soft halo + crisp colored tail + hot white core
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.size * 2.1;
            ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * 0.28));
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-tailLen, 0);
            ctx.stroke();

            ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
            ctx.lineWidth = p.size;
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1, p.size * 0.55);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-tailLen * 0.45, 0);
            ctx.stroke();
          } else if (p.kind === 'shard') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let s = 0; s < p.sides; s++) {
              const a = (s / p.sides) * Math.PI * 2;
              const r = s % 2 === 0 ? p.size : p.size * 0.65;
              const px = Math.cos(a) * r;
              const py = Math.sin(a) * r;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = 'rgba(255,255,255,0.58)';
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 0.6);
            ctx.lineTo(p.size * 0.45, 0);
            ctx.lineTo(0, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.translate(p.x, p.y);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0.5, p.size * 1.45), 0, Math.PI * 2);
            ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * 0.28));
            ctx.fill();

            ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0.5, p.size), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        particlesRef.current = nextParticles;

        // === 6. JAGGED LIGHTNING ARCS ===
        const nextArcs: LightningArc[] = [];
        for (const arc of arcsRef.current) {
          arc.alpha -= dt * 5.2;
          if (arc.alpha <= 0.02) continue;
          nextArcs.push(arc);

          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = arc.color;
          ctx.globalAlpha = Math.max(0, arc.alpha * 0.32);
          ctx.lineWidth = arc.width * 3.2;
          ctx.beginPath();
          arc.points.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();

          ctx.globalAlpha = Math.max(0, arc.alpha);
          ctx.lineWidth = arc.width * 1.6;
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1, arc.width * 0.65);
          ctx.stroke();
          ctx.restore();
        }
        arcsRef.current = nextArcs;

        animId = requestAnimationFrame(tick);
      };

      animId = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', resize);
      };
    }, [paused]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />
    );
  }
);

ParticleCanvas.displayName = 'ParticleCanvas';
