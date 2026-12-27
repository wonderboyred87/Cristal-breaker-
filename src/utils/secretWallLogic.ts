import { EnvironmentDef, SecretWallChoice, SecretWallEvent } from '../types/game';

export interface SecretWallLoreDef {
  title: string;
  lore: string;
  sealLabel: string;
  forbiddenLabel: string;
}

export const SECRET_WALL_LORE_BY_ENV: Record<string, SecretWallLoreDef> = {
  cavern: {
    title: 'Hollow Lantern Alcove',
    lore: 'Behind a trembling limestone seam lies an old shrine beside a bleeding crimson vein. Cool blue light steadies the cavern—red crystal hums with raw power.',
    sealLabel: 'Restore Lantern Seal',
    forbiddenLabel: 'Crack Crimson Seam',
  },
  desert: {
    title: 'Buried Sun Vault',
    lore: 'Shifting sandstone exposed a forgotten doorway. A serene sun-disc altar watches over a vein of scorched black glass pulsing below.',
    sealLabel: 'Align Sun Seal',
    forbiddenLabel: 'Shatter Obsidian Vein',
  },
  frozen: {
    title: 'Whispering Glacier Niche',
    lore: 'Ice sheared open to reveal frozen chime bells guarding a fractured abyssal crystal buried beneath the frost.',
    sealLabel: 'Ring Harmony Chimes',
    forbiddenLabel: 'Harvest Frostbite Core',
  },
  temple: {
    title: 'Sealed Reliquary Wall',
    lore: 'Dust falls from carved masonry. An intact prayer basin glimmers opposite a cracked idol oozing dark violet shards.',
    sealLabel: 'Mend Prayer Basin',
    forbiddenLabel: 'Break Cursed Idol',
  },
  mushroom: {
    title: 'Spore-Veiled Hollow',
    lore: 'Bioluminescent roots curl around a peaceful sanctuary ring—and pry open a volatile spore seam thick with greedy energy.',
    sealLabel: 'Purify Root Ring',
    forbiddenLabel: 'Split Dark Spore Vein',
  },
  volcano: {
    title: 'Soot-Blackened Bastion',
    lore: 'Basalt plates parted over old forge runes keeping magma calm beside a roaring seam of forbidden brimstone glass.',
    sealLabel: 'Cool Forge Seal',
    forbiddenLabel: 'Rip Brimstone Seam',
  },
  neon: {
    title: 'Mirror Circuit Chamber',
    lore: 'A hidden panel flickers behind neon quartz. One conduit stabilizes the frequency; the other overloads the grid for huge loot.',
    sealLabel: 'Stabilize Conduit',
    forbiddenLabel: 'Overload Rift Core',
  },
  sky: {
    title: 'Wind-Cut Sanctuary',
    lore: 'A crack in the floating cliff exposes a cloud-spire shrine anchored across from a shimmering storm-glass fracture.',
    sealLabel: 'Anchor Gale Seal',
    forbiddenLabel: 'Tear Storm Fracture',
  },
  toxic: {
    title: 'Verdigris Cistern',
    lore: 'Behind corroded slate sits an ancient purifier basin still holding clear water beside a hissing emerald fissure.',
    sealLabel: 'Open Purifier Seal',
    forbiddenLabel: 'Tap Venom Fissure',
  },
  cosmic: {
    title: 'Starlight Fold',
    lore: 'Space peels aside behind the wall. A silver astrolabe hums gently opposite a hungry star-glass tear echoing into the dark.',
    sealLabel: 'Tune Astrolabe Seal',
    forbiddenLabel: 'Harvest Void Tear',
  },
};

export const DEFAULT_SECRET_WALL_LORE = SECRET_WALL_LORE_BY_ENV.cavern;

export function getSecretWallLore(envId: string): SecretWallLoreDef {
  return SECRET_WALL_LORE_BY_ENV[envId] ?? DEFAULT_SECRET_WALL_LORE;
}

export interface SecretWallSpawnInput {
  alreadyActive: boolean;
  isResting: boolean;
  isBossVein: boolean;
  isMenuOpen: boolean;
  totalBroken: number;
  veinsSinceLastWall: number;
  roll: number; // 0..1
}

export const SECRET_WALL_SPAWN_CHANCE = 0.38;
export const SECRET_WALL_PITY_VEINS = 3;

export function shouldSpawnSecretWall(input: SecretWallSpawnInput): boolean {
  if (input.alreadyActive || input.isResting || input.isBossVein || input.isMenuOpen) {
    return false;
  }
  if (input.totalBroken < 1) {
    return false;
  }
  if (input.veinsSinceLastWall >= SECRET_WALL_PITY_VEINS) {
    return true;
  }
  return input.roll < SECRET_WALL_SPAWN_CHANCE;
}

export function createSecretWallEvent(
  envId: string,
  id: number,
  roll = Math.random()
): SecretWallEvent {
  const lore = getSecretWallLore(envId);
  const clamped = Math.max(0, Math.min(0.9999, roll));
  const side: 'left' | 'right' = clamped < 0.5 ? 'left' : 'right';
  // Keep vertical placement comfortably between top HUD and bottom dock/item belt
  const topPct = Math.round(32 + ((clamped * 100) % 16));
  return {
    id,
    envId,
    side,
    topPct,
    title: lore.title,
    lore: lore.lore,
    sealLabel: lore.sealLabel,
    forbiddenLabel: lore.forbiddenLabel,
  };
}

export interface SecretWallRewardOutcome {
  choice: SecretWallChoice;
  points: number;
  shards: number;
  noiseDelta: number; // negative clears/lowers noise
  resetNoise: boolean;
  sealDelta: number;
  markDelta: number;
  summary: string;
}

export function computeSecretWallRewards(
  env: EnvironmentDef,
  choice: SecretWallChoice,
  rewardMult = 1
): SecretWallRewardOutcome {
  const safeMult = Math.max(0.5, rewardMult);
  const basePts = Math.round(140 * env.difficultyMult * safeMult);
  const baseShards = Math.max(4, Math.round(6 * env.shardMult * safeMult));

  if (choice === 'restore_seal') {
    return {
      choice,
      points: basePts,
      shards: baseShards,
      noiseDelta: -100,
      resetNoise: true,
      sealDelta: 1,
      markDelta: 0,
      summary: 'Noise cleared · +1 Harmony Seal',
    };
  }

  return {
    choice,
    points: Math.round(basePts * 2.4),
    shards: Math.round(baseShards * 2.6),
    noiseDelta: 45,
    resetNoise: false,
    sealDelta: 0,
    markDelta: 1,
    summary: '+45% Noise · +1 Forbidden Mark',
  };
}
