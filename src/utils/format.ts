import {
  AchievementDef,
  DifficultyMode,
  EnvironmentDef,
  GameState,
  MaterialDef,
  PlayerStats,
  QuestDef,
  Rarity,
  UpgradeDef,
  WeaponDef,
} from '../types/game';
import { MATERIAL_BY_ID, MATERIALS } from '../data/materials';
import { WEAPON_BY_ID } from '../data/weapons';
import { RECIPE_BY_ID } from '../data/recipes';
import { QUESTS } from '../data/quests';
import {
  computeEffectiveBuffs,
  getDifficultyProfile,
  RARITY_RANK,
  getAchievementProgress,
} from './gameLogic';
export { RARITY_RANK, getAchievementProgress };

export function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  if (abs < 1000) return Math.floor(n).toLocaleString();
  if (abs < 999_500) return (n / 1000).toFixed(abs < 10_000 ? 1 : 0).replace(/\.0$/, '') + 'K';
  if (abs < 999_500_000)
    return (n / 1_000_000).toFixed(abs < 10_000_000 ? 2 : 1).replace(/\.0+$/, '') + 'M';
  return (n / 1_000_000_000).toFixed(2).replace(/\.0+$/, '') + 'B';
}

export const RARITY_STYLE: Record<
  Rarity,
  {
    text: string;
    border: string;
    bg: string;
    glow: string;
    symbol: string;
  }
> = {
  Common: {
    text: 'text-slate-300',
    border: 'border-slate-500/40',
    bg: 'bg-slate-800/70',
    glow: 'rgba(148,163,184,0.22)',
    symbol: '◆',
  },
  Uncommon: {
    text: 'text-emerald-300',
    border: 'border-emerald-400/45',
    bg: 'bg-emerald-950/60',
    glow: 'rgba(52,211,153,0.28)',
    symbol: '◆',
  },
  Rare: {
    text: 'text-sky-300',
    border: 'border-sky-400/50',
    bg: 'bg-sky-950/65',
    glow: 'rgba(56,189,248,0.34)',
    symbol: '✦',
  },
  Epic: {
    text: 'text-violet-300',
    border: 'border-violet-400/55',
    bg: 'bg-violet-950/65',
    glow: 'rgba(167,139,250,0.38)',
    symbol: '✦',
  },
  Legendary: {
    text: 'text-amber-300',
    border: 'border-amber-400/60',
    bg: 'bg-amber-950/65',
    glow: 'rgba(251,191,36,0.42)',
    symbol: '★',
  },
  Mythic: {
    text: 'text-rose-300',
    border: 'border-rose-400/65',
    bg: 'bg-rose-950/65',
    glow: 'rgba(251,113,133,0.45)',
    symbol: '✹',
  },
  Secret: {
    text: 'text-fuchsia-300',
    border: 'border-fuchsia-400/70',
    bg: 'bg-fuchsia-950/70',
    glow: 'rgba(232,121,249,0.52)',
    symbol: '✧',
  },
};


export function getWeaponDamageAtLevel(weapon: WeaponDef, level: number): number {
  return Math.round(weapon.baseDamage * Math.pow(1.24, Math.max(0, level - 1)));
}

export function getWeaponUpgradeCost(weapon: WeaponDef, currentLevel: number): number {
  const base = Math.max(120, weapon.cost > 0 ? Math.round(weapon.cost * 0.45) : 900);
  return Math.round(base * Math.pow(1.55, Math.max(0, currentLevel - 1)));
}

export function getUpgradeCost(upgrade: UpgradeDef, currentLevel: number): number {
  return Math.round(upgrade.baseCost * Math.pow(upgrade.costMultiplier, currentLevel));
}

export function getPlayerStats(state: GameState, now = Date.now()): PlayerStats {
  const weapon = WEAPON_BY_ID[state.equippedWeaponId] ?? WEAPON_BY_ID['wooden_pickaxe'];
  const weaponLevel = Math.max(1, Number(state.ownedWeapons?.[weapon.id]?.level) || 1);
  const weaponDmg = getWeaponDamageAtLevel(weapon, weaponLevel);
  const itemBuffs = computeEffectiveBuffs(state.activeBuffs, state.wardArmed, now);
  const upgrades = state.upgrades ?? ({} as Record<string, number>);

  const powerMult = 1 + (upgrades.miningPower ?? 0) * 0.12 + itemBuffs.damageMultiplierBonus;
  const speedMult = 1 + (upgrades.attackSpeed ?? 0) * 0.08 + itemBuffs.attackSpeedMultiplierBonus;
  const critChanceBase = weapon.critChanceBonus + (upgrades.critChance ?? 0) * 2 + itemBuffs.critChanceBonus;
  const critMultBase = 1.65 + weapon.critDamageBonus + (upgrades.critDamage ?? 0) * 0.15;

  // Permanent Forge Relics
  let relicPower = 0;
  let relicSpeed = 0;
  let relicCrit = 0;
  let relicCritDmg = 0;
  let relicShard = 0;
  let relicRare = 0;

  for (const relicId of state.craftedRelics ?? []) {
    if (relicId === 'relic_quartz_lens') relicPower += 0.15;
    if (relicId === 'relic_frost_core') {
      relicSpeed += 0.12;
      relicCrit += 8;
    }
    if (relicId === 'relic_emerald_charm') relicShard += 0.25;
    if (relicId === 'relic_shadow_sigil') relicCritDmg += 0.5;
    if (relicId === 'relic_astral_crown') {
      relicRare += 35;
      relicPower += 0.3;
    }
  }

  return {
    damagePerHit: Math.max(1, Math.round(weaponDmg * (powerMult + relicPower))),
    attacksPerSecond: Number((weapon.attackSpeed * (speedMult + relicSpeed)).toFixed(2)),
    critChance: Math.min(85, critChanceBase + relicCrit),
    critMultiplier: Number((critMultBase + relicCritDmg).toFixed(2)),
    magnetStrength: upgrades.shardMagnet ?? 0,
    shardMultiplier: Number(
      (
        1 +
        weapon.shardBonusMultiplier +
        (upgrades.shardBonus ?? 0) * 0.1 +
        relicShard +
        itemBuffs.shardMultiplierBonus
      ).toFixed(2)
    ),
    rareDiscoveryBonus: (upgrades.rareDiscovery ?? 0) * 5 + relicRare + itemBuffs.rareDiscoveryBonus,
    materialLuckBonus: (upgrades.materialLuck ?? 0) * 4 + itemBuffs.materialLuckBonus,
  };
}

export function pickMaterialForEnvironment(
  env: EnvironmentDef,
  rareDiscoveryBonusPct: number,
  avoidId?: string
): MaterialDef {
  const entries = env.materials
    .map((entry) => {
      const mat = MATERIAL_BY_ID[entry.materialId];
      if (!mat) return null;
      const rank = RARITY_RANK[mat.rarity];
      // Boost weights for Rare+ materials based on environment + upgrade bonus
      const rareBoost =
        rank >= 3
          ? 1 + ((env.rareBonusPct + rareDiscoveryBonusPct) / 100) * (rank - 1.5)
          : 1;
      const samePenalty = mat.id === avoidId && env.materials.length > 1 ? 0.25 : 1;
      return {
        mat,
        weight: entry.weight * rareBoost * samePenalty,
      };
    })
    .filter((x): x is { mat: MaterialDef; weight: number } => x !== null);

  const totalWeight = entries.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of entries) {
    roll -= item.weight;
    if (roll <= 0) return item.mat;
  }
  return entries[0]?.mat ?? MATERIALS[0];
}

export function getScaledMaterialHp(
  mat: MaterialDef,
  env: EnvironmentDef,
  isBoss = false,
  difficulty: DifficultyMode = 'hard'
): number {
  const profile = getDifficultyProfile(difficulty);
  const zoneFactor = 1.35 + (env.difficultyMult - 1) * 1.15;
  const base = Math.round(mat.hp * zoneFactor * profile.hpMult);
  return isBoss ? Math.round(base * profile.bossHpMult) : base;
}

export function getMaterialArmorPct(
  mat: MaterialDef,
  env: EnvironmentDef,
  isBoss: boolean,
  difficulty: DifficultyMode = 'hard'
): number {
  const profile = getDifficultyProfile(difficulty);
  const rank = RARITY_RANK[mat.rarity];
  const baseArmor =
    profile.baseArmorBonus + Math.max(0, (rank - 1) * 11) + Math.max(0, (env.order - 1) * 4);
  return Math.min(profile.armorCap, baseArmor + (isBoss ? 22 : 0));
}


export function getActiveQuest(state: GameState): {
  quest: QuestDef;
  progress: number;
  isRepeatableBounty: boolean;
} {
  if (state.questIndex < QUESTS.length) {
    const quest = QUESTS[state.questIndex];
    let progress = 0;
    switch (quest.metric) {
      case 'totalBroken':
        progress = state.totalMaterialsBroken ?? 0;
        break;
      case 'totalShardsCollected':
        progress = state.totalShardsCollected ?? 0;
        break;
      case 'totalUpgradesBought':
        progress = Object.values(state.upgrades ?? {}).reduce((sum, lv) => sum + (Number(lv) || 0), 0);
        break;
      case 'totalCritsOrWeakSpots':
        progress = (state.totalCrits ?? 0) + (state.totalWeakSpotHits ?? 0);
        break;
      case 'bossVeinsBroken':
        progress = state.bossVeinsBroken ?? 0;
        break;
      case 'craftedCount':
        progress = state.craftedCount ?? 0;
        break;
      case 'secretRecipesFound':
        progress = (state.discoveredRecipes ?? []).filter((id) => RECIPE_BY_ID[id]?.secret).length;
        break;
      case 'zoneUnlocked':
        progress =
          quest.targetZoneId && (state.unlockedEnvironments ?? []).includes(quest.targetZoneId) ? 1 : 0;
        break;
    }
    return { quest, progress, isRepeatableBounty: false };
  }

  const bountyTier = state.questIndex - QUESTS.length + 1;
  const target = 8 + bountyTier * 4;
  const progress = Math.max(0, state.totalMaterialsBroken - (state.bountyBaselineBroken ?? 0));
  const quest: QuestDef = {
    id: `bounty_${bountyTier}`,
    title: `Guild Bounty #${bountyTier}`,
    dialogue:
      'You conquered every frontier in the realm! Keep clearing deep veins for Guild Crystal Bounties.',
    objectiveText: `Break ${target} more materials`,
    metric: 'totalBroken',
    target,
    rewardPoints: Math.round(65000 * Math.pow(1.22, Math.min(10, bountyTier))),
    rewardShards: Math.round(350 + bountyTier * 85),
  };

  return { quest, progress, isRepeatableBounty: true };
}

