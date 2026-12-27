import { ItemId } from '../types/game';

export type ItemEffectKind =
  | 'velvet_cushion'
  | 'silence_wave'
  | 'chrono_vortex'
  | 'fury_overdrive'
  | 'fortune_prism'
  | 'aegis_ward';

export type ItemParticleShape =
  | 'feather'
  | 'bubble'
  | 'sand'
  | 'ember'
  | 'diamond'
  | 'rune';

export interface ItemEffectDef {
  itemId: ItemId;
  kind: ItemEffectKind;
  callout: string;
  subline: string;
  primaryColor: string;
  secondaryColor: string;
  palette: string[];
  particleShape: ItemParticleShape;
  particleCount: number;
  overlayDurationMs: number;
  ringCount: number;
  lightningArcs: number;
  arenaFlashRgba: string;
}

export interface GeneratedOverlayParticle {
  id: number;
  leftPct: number;
  topPct: number;
  sizePx: number;
  dxPx: number;
  dyPx: number;
  rotationDeg: number;
  delayMs: number;
  durationMs: number;
  color: string;
  shape: ItemParticleShape;
}

export const ITEM_EFFECT_DEFS: Record<ItemId, ItemEffectDef> = {
  velvet_padding: {
    itemId: 'velvet_padding',
    kind: 'velvet_cushion',
    callout: 'Velvet Wrapped',
    subline: 'Strikes Muffled · Quiet Echoes',
    primaryColor: '#38bdf8',
    secondaryColor: '#e0f2fe',
    palette: ['#38bdf8', '#7dd3fc', '#bae6fd', '#818cf8', '#e0f2fe'],
    particleShape: 'feather',
    particleCount: 28,
    overlayDurationMs: 1850,
    ringCount: 2,
    lightningArcs: 0,
    arenaFlashRgba: 'rgba(56, 189, 248, 0.28)',
  },
  silence_tonic: {
    itemId: 'silence_tonic',
    kind: 'silence_wave',
    callout: 'Silence Wave',
    subline: 'Noise Absorbed · Prowlers Repelled',
    primaryColor: '#2dd4bf',
    secondaryColor: '#ccfbf1',
    palette: ['#2dd4bf', '#5eead4', '#99f6e4', '#38bdf8', '#ecfeff'],
    particleShape: 'bubble',
    particleCount: 30,
    overlayDurationMs: 1950,
    ringCount: 4,
    lightningArcs: 0,
    arenaFlashRgba: 'rgba(45, 212, 191, 0.30)',
  },
  chrono_hourglass: {
    itemId: 'chrono_hourglass',
    kind: 'chrono_vortex',
    callout: 'Time Accelerated',
    subline: 'Wait Cut · Faster Swings',
    primaryColor: '#fbbf24',
    secondaryColor: '#fef3c7',
    palette: ['#fbbf24', '#fcd34d', '#fde68a', '#f59e0b', '#fffbeb'],
    particleShape: 'sand',
    particleCount: 38,
    overlayDurationMs: 2050,
    ringCount: 3,
    lightningArcs: 2,
    arenaFlashRgba: 'rgba(251, 191, 36, 0.32)',
  },
  overdrive_elixir: {
    itemId: 'overdrive_elixir',
    kind: 'fury_overdrive',
    callout: 'Fury Overdrive',
    subline: 'Power Surging · Crit Empowered',
    primaryColor: '#fb7185',
    secondaryColor: '#fde047',
    palette: ['#fb7185', '#f43f5e', '#fb923c', '#fde047', '#ffe4e6'],
    particleShape: 'ember',
    particleCount: 42,
    overlayDurationMs: 2000,
    ringCount: 3,
    lightningArcs: 7,
    arenaFlashRgba: 'rgba(244, 63, 94, 0.38)',
  },
  fortune_prism: {
    itemId: 'fortune_prism',
    kind: 'fortune_prism',
    callout: 'Fortune Unleashed',
    subline: 'Rich Veins Drawn · Bonus Shards',
    primaryColor: '#34d399',
    secondaryColor: '#fde047',
    palette: ['#34d399', '#38bdf8', '#fbbf24', '#c084fc', '#fb7185', '#fef08a'],
    particleShape: 'diamond',
    particleCount: 44,
    overlayDurationMs: 2200,
    ringCount: 3,
    lightningArcs: 4,
    arenaFlashRgba: 'rgba(52, 211, 153, 0.30)',
  },
  guardian_ward: {
    itemId: 'guardian_ward',
    kind: 'aegis_ward',
    callout: 'Aegis Armed',
    subline: 'Shadow Barrier Locked',
    primaryColor: '#c084fc',
    secondaryColor: '#f5d0fe',
    palette: ['#c084fc', '#a855f7', '#e879f9', '#818cf8', '#f5d0fe'],
    particleShape: 'rune',
    particleCount: 28,
    overlayDurationMs: 2100,
    ringCount: 3,
    lightningArcs: 5,
    arenaFlashRgba: 'rgba(192, 132, 252, 0.34)',
  },
};

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates deterministic, unique overlay particle trajectories for an item activation.
 */
export function buildItemEffectParticles(
  itemId: ItemId,
  nonce = 1
): GeneratedOverlayParticle[] {
  const def = ITEM_EFFECT_DEFS[itemId];
  const out: GeneratedOverlayParticle[] = [];

  for (let i = 0; i < def.particleCount; i++) {
    const s = nonce * 131 + i * 17 + def.itemId.length * 7;
    const r1 = seededUnit(s);
    const r2 = seededUnit(s + 1);
    const r3 = seededUnit(s + 2);
    const r4 = seededUnit(s + 3);
    const r5 = seededUnit(s + 4);

    let leftPct = 50;
    let topPct = 48;
    let dxPx = 0;
    let dyPx = 0;
    let sizePx = 10;
    let durationMs = 1100;
    let delayMs = Math.round(r4 * 260);
    let rotationDeg = Math.round((r5 - 0.5) * 320);

    if (def.particleShape === 'feather') {
      leftPct = 14 + r1 * 72;
      topPct = 14 + r2 * 72;
      dxPx = Math.round((r3 - 0.5) * 180);
      dyPx = Math.round(70 + r4 * 120);
      sizePx = 10 + Math.round(r5 * 10);
      durationMs = 1150 + Math.round(r2 * 550);
      delayMs = Math.round(r4 * 320);
      rotationDeg = Math.round((r5 - 0.5) * 160);
    } else if (def.particleShape === 'bubble') {
      leftPct = 14 + r1 * 72;
      topPct = 50 + r2 * 30;
      dxPx = Math.round((r3 - 0.5) * 90);
      dyPx = Math.round(-(180 + r4 * 220));
      sizePx = 9 + Math.round(r5 * 18);
      durationMs = 1100 + Math.round(r2 * 600);
      delayMs = Math.round(r4 * 340);
      rotationDeg = 0;
    } else if (def.particleShape === 'sand') {
      const angle = (i / def.particleCount) * Math.PI * 2 + r1 * 0.4;
      const startR = 6 + r2 * 22;
      leftPct = 50 + Math.cos(angle) * startR;
      topPct = 50 + Math.sin(angle) * startR * 0.85;
      const endAngle = angle + 1.8 + r3 * 0.9;
      const dist = 140 + r4 * 210;
      dxPx = Math.round(Math.cos(endAngle) * dist);
      dyPx = Math.round(Math.sin(endAngle) * dist);
      sizePx = 5 + Math.round(r5 * 7);
      durationMs = 950 + Math.round(r3 * 650);
      delayMs = Math.round(r4 * 280);
      rotationDeg = Math.round(r5 * 360);
    } else if (def.particleShape === 'ember') {
      const angle = (i / def.particleCount) * Math.PI * 2 + (r1 - 0.5) * 0.35;
      const spread = 130 + r2 * 260;
      leftPct = 50 + Math.cos(angle) * 4;
      topPct = 50 + Math.sin(angle) * 4;
      dxPx = Math.round(Math.cos(angle) * spread);
      dyPx = Math.round(Math.sin(angle) * spread - 45);
      sizePx = 7 + Math.round(r5 * 12);
      durationMs = 780 + Math.round(r4 * 560);
      delayMs = Math.round(r3 * 220);
      rotationDeg = Math.round((r5 - 0.5) * 260);
    } else if (def.particleShape === 'diamond') {
      const angle = (i / def.particleCount) * Math.PI * 2 + r1 * 0.25;
      const dist = 150 + r2 * 270;
      leftPct = 50 + Math.cos(angle) * 4;
      topPct = 50 + Math.sin(angle) * 4;
      dxPx = Math.round(Math.cos(angle) * dist);
      dyPx = Math.round(Math.sin(angle) * dist - 10);
      sizePx = 9 + Math.round(r5 * 12);
      durationMs = 1050 + Math.round(r4 * 700);
      delayMs = Math.round(r3 * 240);
      rotationDeg = Math.round(120 + r5 * 240);
    } else {
      // rune shards orbiting / locking inward toward the aegis center
      const angle = (i / def.particleCount) * Math.PI * 2;
      const rPct = 20 + r1 * 22;
      leftPct = 50 + Math.cos(angle) * rPct;
      topPct = 50 + Math.sin(angle) * rPct * 0.85;
      dxPx = Math.round(-Math.cos(angle) * (50 + r2 * 95));
      dyPx = Math.round(-Math.sin(angle) * (50 + r2 * 95));
      sizePx = 10 + Math.round(r5 * 10);
      durationMs = 950 + Math.round(r4 * 550);
      delayMs = Math.round(r3 * 300);
      rotationDeg = Math.round((angle * 180) / Math.PI);
    }

    out.push({
      id: i,
      leftPct,
      topPct,
      sizePx,
      dxPx,
      dyPx,
      rotationDeg,
      delayMs,
      durationMs,
      color: def.palette[i % def.palette.length],
      shape: def.particleShape,
    });
  }

  return out;
}
