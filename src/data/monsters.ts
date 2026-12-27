export interface HorrorMonsterDef {
  id: string;
  name: string;
  title: string;
  sprite: string;
  accentColor: string;
  eyeColor: string;
  partTint: string;
  glowRgba: string;
  scareLine: string;
  environments: string[];
}

export const MONSTER_PARTS = {
  headUpper: '/assets/game/monsters/parts/head_upper.png',
  jawLower: '/assets/game/monsters/parts/jaw_lower.png',
  clawLimb: '/assets/game/monsters/parts/claw_limb_down.png',
} as const;

export const HORROR_MONSTERS: HorrorMonsterDef[] = [
  {
    id: 'bone_fiend',
    name: 'Hollow Skullfiend',
    title: 'Horned Bone Stalker',
    sprite: '/assets/game/monsters/parts/head_upper.png',
    accentColor: '#ef4444',
    eyeColor: '#ff2e43',
    partTint: 'contrast(1.15) saturate(1.15)',
    glowRgba: 'rgba(239, 68, 68, 0.7)',
    scareLine: 'Its horned skull tore straight out of the tunnel shadows.',
    environments: ['cavern', 'desert', 'ruins', 'temple', 'volcano'],
  },
  {
    id: 'shard_stalker',
    name: 'Shard Stalker',
    title: 'Blood-Crystal Ambush Predator',
    sprite: '/assets/game/monsters/shard_stalker.png',
    accentColor: '#f43f5e',
    eyeColor: '#ff2e43',
    partTint: 'contrast(1.12) saturate(1.2)',
    glowRgba: 'rgba(244, 63, 94, 0.68)',
    scareLine: 'Your pickaxe echoed straight into its crystal lair.',
    environments: ['cavern', 'desert', 'ruins', 'temple'],
  },
  {
    id: 'gloom_screamer',
    name: 'Gloom Screamer',
    title: 'Abyssal Shriek Wraith',
    sprite: '/assets/game/monsters/gloom_screamer.png',
    accentColor: '#a855f7',
    eyeColor: '#e879f9',
    partTint: 'hue-rotate(270deg) saturate(1.45) contrast(1.15)',
    glowRgba: 'rgba(168, 85, 247, 0.72)',
    scareLine: 'It tore out of the dark shrieking at the sound of shattered stone.',
    environments: ['forest', 'frozen', 'cyber', 'sky', 'cosmic'],
  },
  {
    id: 'obsidian_behemoth',
    name: 'Obsidian Behemoth',
    title: 'Magma-Crusted Tunnel Horror',
    sprite: '/assets/game/monsters/obsidian_behemoth.png',
    accentColor: '#f97316',
    eyeColor: '#fb923c',
    partTint: 'hue-rotate(16deg) saturate(1.35) contrast(1.18)',
    glowRgba: 'rgba(249, 115, 22, 0.72)',
    scareLine: 'The tremors woke something massive beneath the rock.',
    environments: ['volcano', 'toxic', 'cosmic', 'cavern'],
  },
];

export const MONSTER_BY_ID: Record<string, HorrorMonsterDef> = Object.fromEntries(
  HORROR_MONSTERS.map((m) => [m.id, m])
);

export function pickMonsterForEnvironment(_envId: string, lastMonsterId?: string): HorrorMonsterDef {
  const pool =
    HORROR_MONSTERS.length > 1 && lastMonsterId
      ? HORROR_MONSTERS.filter((m) => m.id !== lastMonsterId)
      : HORROR_MONSTERS;
  return pool[Math.floor(Math.random() * pool.length)] ?? HORROR_MONSTERS[0];
}
