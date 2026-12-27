import { ITEM_BY_ID, ITEMS } from '../data/items';
import { MATERIALS } from '../data/materials';
import { RECIPE_BY_ID } from '../data/recipes';
import { AchievementDef, DifficultyMode, DrawerCategory, GameState, ItemDef, ItemId, Rarity } from '../types/game';

export const RARITY_RANK: Record<Rarity, number> = {
  Common: 1,
  Uncommon: 2,
  Rare: 3,
  Epic: 4,
  Legendary: 5,
  Mythic: 6,
  Secret: 7,
};

export interface ActiveBuffBonuses {
  paddingActive: boolean;
  noiseMultiplier: number;
  noiseDecayMultiplier: number;
  damageMultiplierBonus: number;
  critChanceBonus: number;
  attackSpeedMultiplierBonus: number;
  shardMultiplierBonus: number;
  rareDiscoveryBonus: number;
  materialLuckBonus: number;
  wardArmed: boolean;
  activeIds: ItemId[];
}

export interface HorrorSnapshot {
  noiseLevel: number;
  monsterProximity: number;
  phase: 'calm' | 'stalking' | 'critical' | 'resting';
  restSecondsLeft: number;
  restTotalSeconds: number;
}

export function isMenuBlockingArena(
  activeDrawer: DrawerCategory | null,
  pauseOpen: boolean,
  started: boolean
): boolean {
  return !started || pauseOpen || activeDrawer !== null;
}

export function shouldBlockArenaAction(
  activeDrawer: DrawerCategory | null,
  pauseOpen: boolean,
  started: boolean,
  jumpScareOpen: boolean,
  now: number,
  menuCloseGraceUntil: number
): boolean {
  if (isMenuBlockingArena(activeDrawer, pauseOpen, started)) return true;
  if (jumpScareOpen) return true;
  if (now < menuCloseGraceUntil) return true;
  return false;
}

export function computeEffectiveBuffs(
  activeBuffs: Partial<Record<ItemId, number>> | undefined,
  wardArmed: boolean,
  now: number
): ActiveBuffBonuses {
  const buffs = activeBuffs ?? {};
  const isActive = (id: ItemId) => (buffs[id] ?? 0) > now;

  const paddingActive = isActive('velvet_padding');
  const chronoActive = isActive('chrono_hourglass');
  const overdriveActive = isActive('overdrive_elixir');
  const fortuneActive = isActive('fortune_prism');

  const activeIds: ItemId[] = [];
  if (paddingActive) activeIds.push('velvet_padding');
  if (chronoActive) activeIds.push('chrono_hourglass');
  if (overdriveActive) activeIds.push('overdrive_elixir');
  if (fortuneActive) activeIds.push('fortune_prism');
  if (wardArmed) activeIds.push('guardian_ward');

  return {
    paddingActive,
    noiseMultiplier: paddingActive ? 0.45 : 1,
    noiseDecayMultiplier: paddingActive ? 2.2 : 1,
    damageMultiplierBonus: overdriveActive ? 0.65 : 0,
    critChanceBonus: overdriveActive ? 25 : 0,
    attackSpeedMultiplierBonus: chronoActive ? 0.35 : 0,
    shardMultiplierBonus: fortuneActive ? 0.75 : 0,
    rareDiscoveryBonus: fortuneActive ? 45 : 0,
    materialLuckBonus: fortuneActive ? 25 : 0,
    wardArmed,
    activeIds,
  };
}

export interface DifficultyProfile {
  mode: DifficultyMode;
  label: string;
  hpMult: number;
  bossHpMult: number;
  baseArmorBonus: number;
  armorCap: number;
  noiseMult: number;
  idleDecayDelayMs: number;
  noiseDecayPerTick: number;
  proxDecayPerTick: number;
  stalkThreshold: number;
  criticalNoiseThreshold: number;
  criticalProxThreshold: number;
  proxGainLow: number;
  proxGainMid: number;
  proxGainHigh: number;
  maxAmbushHits: number;
  bossInterval: number;
  bossTimerSec: number;
  pointsLossPct: number;
  shardsLossPct: number;
  cursedRestSec: number;
  standardRestSec: number;
  cursedChanceBase: number;
  cursedChanceLoud: number;
  cursedLifetimeMs: number;
  skipThresholdCount: number;
  skipLoudNoiseThreshold: number;
  rewardMult: number;
}

export const DIFFICULTY_ORDER: DifficultyMode[] = ['easy', 'medium', 'hard', 'nightmare'];

export function getDifficultyProfile(mode: DifficultyMode = 'hard'): DifficultyProfile {
  if (mode === 'easy') {
    return {
      mode: 'easy',
      label: 'Easy',
      hpMult: 0.62,
      bossHpMult: 2.2,
      baseArmorBonus: 0,
      armorCap: 45,
      noiseMult: 0.65,
      idleDecayDelayMs: 750,
      noiseDecayPerTick: 3.6,
      proxDecayPerTick: 2.8,
      stalkThreshold: 42,
      criticalNoiseThreshold: 88,
      criticalProxThreshold: 78,
      proxGainLow: 2.0,
      proxGainMid: 3.4,
      proxGainHigh: 5.0,
      maxAmbushHits: 6,
      bossInterval: 6,
      bossTimerSec: 32,
      pointsLossPct: 0.12,
      shardsLossPct: 0.08,
      cursedRestSec: 10,
      standardRestSec: 12,
      cursedChanceBase: 0.16,
      cursedChanceLoud: 0.28,
      cursedLifetimeMs: 4200,
      skipThresholdCount: 4,
      skipLoudNoiseThreshold: 88,
      rewardMult: 0.9,
    };
  }
  if (mode === 'medium') {
    return {
      mode: 'medium',
      label: 'Medium',
      hpMult: 0.82,
      bossHpMult: 2.85,
      baseArmorBonus: 4,
      armorCap: 62,
      noiseMult: 0.82,
      idleDecayDelayMs: 950,
      noiseDecayPerTick: 2.8,
      proxDecayPerTick: 2.1,
      stalkThreshold: 35,
      criticalNoiseThreshold: 82,
      criticalProxThreshold: 70,
      proxGainLow: 2.9,
      proxGainMid: 4.7,
      proxGainHigh: 6.8,
      maxAmbushHits: 5,
      bossInterval: 5,
      bossTimerSec: 25,
      pointsLossPct: 0.22,
      shardsLossPct: 0.16,
      cursedRestSec: 14,
      standardRestSec: 17,
      cursedChanceBase: 0.26,
      cursedChanceLoud: 0.38,
      cursedLifetimeMs: 3800,
      skipThresholdCount: 3,
      skipLoudNoiseThreshold: 82,
      rewardMult: 1.0,
    };
  }
  if (mode === 'nightmare') {
    return {
      mode: 'nightmare',
      label: 'Nightmare',
      hpMult: 1.55,
      bossHpMult: 4.1,
      baseArmorBonus: 18,
      armorCap: 85,
      noiseMult: 1.25,
      idleDecayDelayMs: 1400,
      noiseDecayPerTick: 1.4,
      proxDecayPerTick: 1.0,
      stalkThreshold: 22,
      criticalNoiseThreshold: 70,
      criticalProxThreshold: 55,
      proxGainLow: 4.8,
      proxGainMid: 7.4,
      proxGainHigh: 10.2,
      maxAmbushHits: 2,
      bossInterval: 3,
      bossTimerSec: 16,
      pointsLossPct: 0.42,
      shardsLossPct: 0.32,
      cursedRestSec: 24,
      standardRestSec: 28,
      cursedChanceBase: 0.46,
      cursedChanceLoud: 0.62,
      cursedLifetimeMs: 3200,
      skipThresholdCount: 2,
      skipLoudNoiseThreshold: 62,
      rewardMult: 1.5,
    };
  }
  return {
    mode: 'hard',
    label: 'Hard',
    hpMult: 1.0,
    bossHpMult: 3.5,
    baseArmorBonus: 8,
    armorCap: 78,
    noiseMult: 1.0,
    idleDecayDelayMs: 1150,
    noiseDecayPerTick: 2.1,
    proxDecayPerTick: 1.5,
    stalkThreshold: 28,
    criticalNoiseThreshold: 76,
    criticalProxThreshold: 62,
    proxGainLow: 3.8,
    proxGainMid: 6.0,
    proxGainHigh: 8.5,
    maxAmbushHits: 4,
    bossInterval: 4,
    bossTimerSec: 20,
    pointsLossPct: 0.32,
    shardsLossPct: 0.24,
    cursedRestSec: 18,
    standardRestSec: 22,
    cursedChanceBase: 0.36,
    cursedChanceLoud: 0.50,
    cursedLifetimeMs: 3500,
    skipThresholdCount: 2,
    skipLoudNoiseThreshold: 75,
    rewardMult: 1.15,
  };
}

export function computeStrikeNoiseGain(
  isWeakSpot: boolean,
  isCrit: boolean,
  noiseMultiplier: number,
  envOrder = 1,
  difficulty: DifficultyMode = 'hard'
): number {
  const base = isWeakSpot ? 3.4 : isCrit ? 8.8 : 6.8;
  const envEcho = 1 + Math.max(0, envOrder - 1) * 0.06;
  const diffMult = getDifficultyProfile(difficulty).noiseMult;
  return Number((base * envEcho * diffMult * Math.max(0.2, noiseMultiplier)).toFixed(2));
}

export function rollItemDropForVein(
  isBossVein: boolean,
  rarityRank: number,
  randFn: () => number = Math.random
): ItemDef | null {
  const dropChance = isBossVein
    ? 0.68
    : Math.min(0.42, 0.16 + Math.max(0, rarityRank - 1) * 0.04);
  if (randFn() >= dropChance) return null;

  const totalWeight = ITEMS.reduce((sum, item) => sum + item.dropWeight, 0);
  let roll = randFn() * totalWeight;
  for (const item of ITEMS) {
    roll -= item.dropWeight;
    if (roll <= 0) return item;
  }
  return ITEMS[0];
}

export function canActivateItem(
  state: GameState,
  horror: HorrorSnapshot,
  itemId: ItemId
): { ok: boolean; reason?: string } {
  const qty = state.itemInventory?.[itemId] ?? 0;
  if (qty <= 0) return { ok: false, reason: 'None in bag' };

  if (itemId === 'guardian_ward' && state.wardArmed) {
    return { ok: false, reason: 'Ward already armed' };
  }
  if (
    itemId === 'silence_tonic' &&
    horror.noiseLevel <= 0 &&
    horror.monsterProximity <= 0 &&
    horror.phase === 'calm'
  ) {
    return { ok: false, reason: 'Tunnel is already silent' };
  }
  return { ok: true };
}

export interface ItemActivationResult {
  applied: boolean;
  message: string;
  nextState: GameState;
  nextHorror: HorrorSnapshot;
  nextRestExpiresAt: number;
  clearMonster: boolean;
  clearAmbushCounter: boolean;
}

export function applyItemActivation(
  state: GameState,
  horror: HorrorSnapshot,
  restExpiresAt: number,
  itemId: ItemId,
  now: number
): ItemActivationResult {
  const check = canActivateItem(state, horror, itemId);
  if (!check.ok) {
    return {
      applied: false,
      message: check.reason ?? 'Cannot use item right now',
      nextState: state,
      nextHorror: horror,
      nextRestExpiresAt: restExpiresAt,
      clearMonster: false,
      clearAmbushCounter: false,
    };
  }

  const def = ITEM_BY_ID[itemId];
  const currentQty = state.itemInventory?.[itemId] ?? 0;
  const nextInventory: Partial<Record<ItemId, number>> = {
    ...(state.itemInventory ?? {}),
    [itemId]: Math.max(0, currentQty - 1),
  };

  let nextBuffs = { ...(state.activeBuffs ?? {}) };
  let nextWard = state.wardArmed;
  let nextHorror = { ...horror };
  let nextRestExpiresAt = restExpiresAt;
  let clearMonster = false;
  let clearAmbushCounter = false;
  let message = `${def.name} activated!`;

  if (def.durationSec > 0) {
    const existingEnd = Math.max(now, nextBuffs[itemId] ?? 0);
    // Extending/refreshing gives full duration from now (or adds if already active up to 2x duration)
    nextBuffs[itemId] = Math.min(
      now + def.durationSec * 2000,
      existingEnd + def.durationSec * 1000
    );
  }

  switch (itemId) {
    case 'velvet_padding':
      message = 'Pickaxe padded! -55% strike noise for 60s.';
      break;

    case 'silence_tonic': {
      const nextNoise = Math.max(0, Number((horror.noiseLevel - 60).toFixed(1)));
      const nextProx = Math.max(0, Number((horror.monsterProximity - 55).toFixed(1)));
      clearAmbushCounter = true;
      if (nextProx < 14) {
        clearMonster = true;
      }
      nextHorror = {
        ...horror,
        noiseLevel: nextNoise,
        monsterProximity: nextProx,
        phase:
          horror.phase === 'resting'
            ? 'resting'
            : nextProx >= 72 || nextNoise >= 85
            ? 'critical'
            : nextProx >= 14 || nextNoise >= 36
            ? 'stalking'
            : 'calm',
      };
      message = `Echoes hushed! Sound dropped to ${Math.floor(nextNoise)}%.`;
      break;
    }

    case 'chrono_hourglass': {
      if (horror.phase === 'resting' && restExpiresAt > now) {
        const reducedEnd = restExpiresAt - 10_000;
        if (reducedEnd <= now) {
          nextRestExpiresAt = now;
          nextHorror = {
            noiseLevel: 0,
            monsterProximity: 0,
            phase: 'calm',
            restSecondsLeft: 0,
            restTotalSeconds: horror.restTotalSeconds,
          };
          clearMonster = true;
          clearAmbushCounter = true;
          message = 'Rest wait cleared instantly & +35% Speed for 45s!';
        } else {
          nextRestExpiresAt = reducedEnd;
          const secsLeft = Math.ceil((reducedEnd - now) / 1000);
          nextHorror = {
            ...horror,
            restSecondsLeft: secsLeft,
          };
          message = `Rest wait cut by 10s (${secsLeft}s left) & +35% Speed!`;
        }
      } else {
        message = 'Time warped! +35% Swing Speed for 45s.';
      }
      break;
    }

    case 'overdrive_elixir':
      message = 'Fury unleashed! +65% Mining DMG & +25% Crit for 45s.';
      break;

    case 'fortune_prism':
      message = 'Prism attuned! +75% Shards & +45% Rare Luck for 60s.';
      break;

    case 'guardian_ward':
      nextWard = true;
      message = 'Aegis Shadow Ward armed! Next ambush will be blocked.';
      break;
  }

  return {
    applied: true,
    message,
    nextState: {
      ...state,
      itemInventory: nextInventory,
      activeBuffs: nextBuffs,
      wardArmed: nextWard,
    },
    nextHorror,
    nextRestExpiresAt,
    clearMonster,
    clearAmbushCounter,
  };
}

export function getAchievementProgress(ach: AchievementDef, state: GameState): number {
  switch (ach.metric) {
    case 'totalBroken':
      return state.totalMaterialsBroken;
    case 'totalTaps':
      return state.totalTaps;
    case 'totalCrits':
      return state.totalCrits;
    case 'weakSpotHits':
      return state.totalWeakSpotHits ?? 0;
    case 'bossVeinsBroken':
      return state.bossVeinsBroken ?? 0;
    case 'discoveredCount':
      return Object.values(state.trophies ?? {}).filter((t) => Boolean(t?.discovered)).length;
    case 'commonComplete': {
      const commons = MATERIALS.filter((m) => m.rarity === 'Common');
      return commons.every((m) => Boolean(state.trophies?.[m.id]?.discovered)) ? 1 : 0;
    }
    case 'rareDiscovered':
      return MATERIALS.some(
        (m) => RARITY_RANK[m.rarity] >= 3 && Boolean(state.trophies?.[m.id]?.discovered)
      )
        ? 1
        : 0;
    case 'legendaryDiscovered':
      return MATERIALS.some(
        (m) => RARITY_RANK[m.rarity] >= 5 && Boolean(state.trophies?.[m.id]?.discovered)
      )
        ? 1
        : 0;
    case 'elementalDiscovered':
      return MATERIALS.filter(
        (m) => m.family === 'Elemental' && Boolean(state.trophies?.[m.id]?.discovered)
      ).length;
    case 'weaponsOwned':
      return Object.keys(state.ownedWeapons ?? {}).length;
    case 'maxWeaponLevel':
      return Math.max(
        1,
        ...Object.values(state.ownedWeapons ?? {}).map((w) => Math.max(1, Number(w?.level) || 1))
      );
    case 'craftedCount':
      return state.craftedCount ?? 0;
    case 'secretRecipesFound':
      return (state.discoveredRecipes ?? []).filter((id) => RECIPE_BY_ID[id]?.secret).length;
    case 'zonesUnlocked':
    case 'allZonesUnlocked':
      return (state.unlockedEnvironments ?? ['cavern']).length;
    case 'restsSurvived':
      return state.restsSurvived ?? 0;
    case 'wardsTriggered':
      return state.wardsTriggered ?? 0;
    case 'itemsUsedCount':
      return state.itemsUsedCount ?? 0;
    case 'monsterEncounters':
      return state.monsterEncounters ?? 0;
    case 'caughtDefiedRest':
      return state.badCatchReasons?.defied_rest ?? 0;
    case 'caughtCursedCrack':
      return state.badCatchReasons?.cursed_crack ?? 0;
    case 'caughtCursedLoot':
      return state.badCatchReasons?.cursed_loot ?? 0;
    case 'caughtBossTimeout':
      return state.badCatchReasons?.boss_timeout ?? 0;
    case 'caughtRecklessSkip':
      return state.badCatchReasons?.reckless_skip ?? 0;
    case 'maxSingleScarePointsLost':
      return state.maxSingleScarePointsLost ?? 0;
    default:
      return 0;
  }
}

export function getUnannouncedCompletedAchievements(
  achievements: AchievementDef[],
  state: GameState
): AchievementDef[] {
  const announced = new Set(state.announcedAchievements ?? []);
  const claimed = new Set(state.claimedAchievements ?? []);
  return achievements.filter(
    (ach) => !announced.has(ach.id) && !claimed.has(ach.id) && getAchievementProgress(ach, state) >= ach.target
  );
}

