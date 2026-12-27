import { DifficultyMode, GameState, TrophyRecord, UpgradeKey } from '../types/game';
import { ENVIRONMENTS, ENVIRONMENT_BY_ID } from '../data/environments';
import { MATERIAL_BY_ID } from '../data/materials';
import { WEAPON_BY_ID } from '../data/weapons';

const STORAGE_KEY = 'crystal_breaker_save_v1';

const DEFAULT_UPGRADES: Record<UpgradeKey, number> = {
  miningPower: 0,
  attackSpeed: 0,
  critChance: 0,
  critDamage: 0,
  shardMagnet: 0,
  shardBonus: 0,
  rareDiscovery: 0,
  materialLuck: 0,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeNumberMap(raw: unknown): Record<string, number> {
  if (!isPlainObject(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) {
      result[k] = n;
    }
  }
  return result;
}

function sanitizeStringArray(raw: unknown, allowed?: (id: string) => boolean): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (typeof entry !== 'string' || seen.has(entry)) continue;
    if (allowed && !allowed(entry)) continue;
    seen.add(entry);
    out.push(entry);
  }
  return out;
}

function sanitizeTrophies(raw: unknown): Record<string, TrophyRecord> {
  if (!isPlainObject(raw)) return {};
  const result: Record<string, TrophyRecord> = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (!isPlainObject(entry)) continue;
    const discoveredAtRaw = Number(entry.discoveredAt);
    result[id] = {
      discovered: Boolean(entry.discovered),
      ...(Number.isFinite(discoveredAtRaw) && discoveredAtRaw > 0
        ? { discoveredAt: discoveredAtRaw }
        : {}),
      totalBroken: Math.max(0, Number(entry.totalBroken) || 0),
      bestPoints: Math.max(0, Number(entry.bestPoints) || 0),
      bestShards: Math.max(0, Number(entry.bestShards) || 0),
    };
  }
  return result;
}

function sanitizeOwnedWeapons(raw: unknown): Record<string, { level: number }> {
  const result: Record<string, { level: number }> = {};
  if (isPlainObject(raw)) {
    for (const [id, entry] of Object.entries(raw)) {
      if (!WEAPON_BY_ID[id] || !isPlainObject(entry)) continue;
      result[id] = {
        level: Math.max(1, Math.floor(Number(entry.level) || 1)),
      };
    }
  }
  if (!result.wooden_pickaxe) {
    result.wooden_pickaxe = { level: 1 };
  }
  return result;
}

export function createInitialGameState(
  started = false,
  difficulty: DifficultyMode = 'hard'
): GameState {
  return {
    version: 2,
    started,
    points: 0,
    shards: 0,
    totalPointsEarned: 0,
    totalShardsCollected: 0,
    totalMaterialsBroken: 0,
    totalTaps: 0,
    totalCrits: 0,
    totalWeakSpotHits: 0,
    bossVeinsBroken: 0,
    craftedCount: 0,
    monsterEncounters: 0,
    restsSurvived: 0,
    badCatchReasons: {},
    maxSingleScarePointsLost: 0,
    wardsTriggered: 0,
    itemsUsedCount: 0,

    currentEnvironmentId: 'cavern',
    currentMaterialId: 'limestone',
    unlockedEnvironments: ['cavern'],
    visitedEnvironments: ['cavern'],

    equippedWeaponId: 'wooden_pickaxe',
    ownedWeapons: {
      wooden_pickaxe: { level: 1 },
    },

    upgrades: { ...DEFAULT_UPGRADES },
    inventory: {},
    itemInventory: {},
    activeBuffs: {},
    wardArmed: false,
    trophies: {},
    claimedCategoryRewards: [],

    discoveredRecipes: [
      'recipe_thunder_pickaxe',
      'recipe_inferno_hammer',
      'relic_quartz_lens',
      'relic_frost_core',
    ],
    craftedRelics: [],

    claimedAchievements: [],
    announcedAchievements: [],
    questIndex: 0,
    bountyBaselineBroken: 0,
    tutorialCompleted: false,
    watchedJournalIds: [],
    endingSeen: false,
    endingsSeen: {},
    secretWallsFound: [],
    secretWallsBroken: 0,
    secretWallSeals: 0,
    secretWallMarks: 0,
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      sfxVolume: 0.75,
      screenShake: true,
      showDamageNumbers: true,
      difficulty,
    },
  };
}

export function loadGameState(): GameState {
  const fallback = createInitialGameState(false);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsed)) return fallback;

    const envId = typeof parsed.currentEnvironmentId === 'string' ? parsed.currentEnvironmentId : '';
    const validEnv = envId && ENVIRONMENT_BY_ID[envId] ? envId : 'cavern';

    const matId = typeof parsed.currentMaterialId === 'string' ? parsed.currentMaterialId : '';
    const validMat = matId && MATERIAL_BY_ID[matId] ? matId : 'limestone';

    const unlockedEnvs = sanitizeStringArray(
      parsed.unlockedEnvironments,
      (id) => Boolean(ENVIRONMENT_BY_ID[id])
    );
    if (!unlockedEnvs.includes('cavern')) unlockedEnvs.unshift('cavern');

    const visitedEnvs = sanitizeStringArray(
      parsed.visitedEnvironments,
      (id) => Boolean(ENVIRONMENT_BY_ID[id])
    );
    if (!visitedEnvs.includes('cavern')) visitedEnvs.unshift('cavern');
    if (!visitedEnvs.includes(validEnv)) visitedEnvs.push(validEnv);

    const ownedWeapons = sanitizeOwnedWeapons(parsed.ownedWeapons);
    const equippedRaw = typeof parsed.equippedWeaponId === 'string' ? parsed.equippedWeaponId : '';
    const equipped =
      equippedRaw && WEAPON_BY_ID[equippedRaw] && ownedWeapons[equippedRaw]
        ? equippedRaw
        : 'wooden_pickaxe';

    const rawUpgrades = isPlainObject(parsed.upgrades) ? parsed.upgrades : {};
    const upgrades: Record<UpgradeKey, number> = {
      miningPower: Math.max(0, Math.floor(Number(rawUpgrades.miningPower) || 0)),
      attackSpeed: Math.max(0, Math.floor(Number(rawUpgrades.attackSpeed) || 0)),
      critChance: Math.max(0, Math.floor(Number(rawUpgrades.critChance) || 0)),
      critDamage: Math.max(0, Math.floor(Number(rawUpgrades.critDamage) || 0)),
      shardMagnet: Math.max(0, Math.floor(Number(rawUpgrades.shardMagnet) || 0)),
      shardBonus: Math.max(0, Math.floor(Number(rawUpgrades.shardBonus) || 0)),
      rareDiscovery: Math.max(0, Math.floor(Number(rawUpgrades.rareDiscovery) || 0)),
      materialLuck: Math.max(0, Math.floor(Number(rawUpgrades.materialLuck) || 0)),
    };

    const rawSettings = isPlainObject(parsed.settings) ? parsed.settings : {};
    const rawVol =
      typeof rawSettings.sfxVolume === 'number' ? rawSettings.sfxVolume : Number.NaN;
    const sfxVolume =
      Number.isFinite(rawVol) && rawVol >= 0 && rawVol <= 1
        ? rawVol
        : fallback.settings.sfxVolume;

    const claimedAchievements = sanitizeStringArray(parsed.claimedAchievements);
    const announcedAchievements = Array.isArray(parsed.announcedAchievements)
      ? sanitizeStringArray(parsed.announcedAchievements)
      : [...claimedAchievements];

    return {
      ...fallback,
      started: typeof parsed.started === 'boolean' ? parsed.started : fallback.started,
      points: Math.max(0, Number(parsed.points) || 0),
      shards: Math.max(0, Number(parsed.shards) || 0),
      totalPointsEarned: Math.max(0, Number(parsed.totalPointsEarned) || 0),
      totalShardsCollected: Math.max(0, Number(parsed.totalShardsCollected) || 0),
      totalMaterialsBroken: Math.max(0, Number(parsed.totalMaterialsBroken) || 0),
      totalTaps: Math.max(0, Number(parsed.totalTaps) || 0),
      totalCrits: Math.max(0, Number(parsed.totalCrits) || 0),
      totalWeakSpotHits: Math.max(0, Number(parsed.totalWeakSpotHits) || 0),
      bossVeinsBroken: Math.max(0, Number(parsed.bossVeinsBroken) || 0),
      craftedCount: Math.max(0, Number(parsed.craftedCount) || 0),
      monsterEncounters: Math.max(0, Number(parsed.monsterEncounters) || 0),
      restsSurvived: Math.max(0, Number(parsed.restsSurvived) || 0),
      badCatchReasons: sanitizeNumberMap(parsed.badCatchReasons),
      maxSingleScarePointsLost: Math.max(0, Number(parsed.maxSingleScarePointsLost) || 0),
      wardsTriggered: Math.max(0, Number(parsed.wardsTriggered) || 0),
      itemsUsedCount: Math.max(0, Number(parsed.itemsUsedCount) || 0),
      currentEnvironmentId: validEnv,
      currentMaterialId: validMat,
      unlockedEnvironments: unlockedEnvs,
      visitedEnvironments: visitedEnvs,
      equippedWeaponId: equipped,
      ownedWeapons,
      upgrades,
      inventory: sanitizeNumberMap(parsed.inventory),
      itemInventory: sanitizeNumberMap(parsed.itemInventory),
      activeBuffs: sanitizeNumberMap(parsed.activeBuffs),
      wardArmed: Boolean(parsed.wardArmed),
      trophies: sanitizeTrophies(parsed.trophies),
      claimedCategoryRewards: sanitizeStringArray(parsed.claimedCategoryRewards),
      discoveredRecipes: Array.from(
        new Set([
          ...fallback.discoveredRecipes,
          ...sanitizeStringArray(parsed.discoveredRecipes),
        ])
      ),
      craftedRelics: sanitizeStringArray(parsed.craftedRelics),
      claimedAchievements,
      announcedAchievements,
      questIndex: Math.max(0, Math.floor(Number(parsed.questIndex) || 0)),
      bountyBaselineBroken: Math.max(0, Math.floor(Number(parsed.bountyBaselineBroken) || 0)),
      tutorialCompleted:
        typeof parsed.tutorialCompleted === 'boolean'
          ? parsed.tutorialCompleted
          : (Number(parsed.totalTaps) || 0) > 0,
      watchedJournalIds: sanitizeStringArray(parsed.watchedJournalIds),
      endingSeen: Boolean(parsed.endingSeen),
      endingsSeen: (() => {
        const raw = isPlainObject(parsed.endingsSeen) ? parsed.endingsSeen : {};
        const next: Partial<Record<'good' | 'neutral' | 'bad', boolean>> = {};
        if (raw.good) next.good = true;
        if (raw.neutral || parsed.endingSeen) next.neutral = true;
        if (raw.bad) next.bad = true;
        return next;
      })(),
      lastEndingId:
        parsed.lastEndingId === 'good' ||
        parsed.lastEndingId === 'neutral' ||
        parsed.lastEndingId === 'bad'
          ? parsed.lastEndingId
          : undefined,
      secretWallsFound: sanitizeStringArray(
        parsed.secretWallsFound,
        (id) => Boolean(ENVIRONMENT_BY_ID[id])
      ),
      secretWallsBroken: Math.max(0, Math.floor(Number(parsed.secretWallsBroken) || 0)),
      secretWallSeals: Math.max(0, Math.floor(Number(parsed.secretWallSeals) || 0)),
      secretWallMarks: Math.max(0, Math.floor(Number(parsed.secretWallMarks) || 0)),
      settings: {
        sfxEnabled:
          typeof rawSettings.sfxEnabled === 'boolean'
            ? rawSettings.sfxEnabled
            : fallback.settings.sfxEnabled,
        musicEnabled:
          (Number(parsed.version) || 1) < 2
            ? true
            : typeof rawSettings.musicEnabled === 'boolean'
            ? rawSettings.musicEnabled
            : fallback.settings.musicEnabled,
        sfxVolume,
        screenShake:
          typeof rawSettings.screenShake === 'boolean'
            ? rawSettings.screenShake
            : fallback.settings.screenShake,
        showDamageNumbers:
          typeof rawSettings.showDamageNumbers === 'boolean'
            ? rawSettings.showDamageNumbers
            : fallback.settings.showDamageNumbers,
        difficulty:
          rawSettings.difficulty === 'easy' ||
          rawSettings.difficulty === 'medium' ||
          rawSettings.difficulty === 'hard' ||
          rawSettings.difficulty === 'nightmare'
            ? rawSettings.difficulty
            : 'hard',
      },
      version: 2,
    };
  } catch {
    return fallback;
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota failures
  }
}

export function clearGameSave(difficulty: DifficultyMode = 'hard'): GameState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return createInitialGameState(true, difficulty);
}

export function hasSavedProgress(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsed)) return false;
    return (Number(parsed.totalTaps) || 0) > 0 || (Number(parsed.totalMaterialsBroken) || 0) > 0;
  } catch {
    return false;
  }
}

export { ENVIRONMENTS };
