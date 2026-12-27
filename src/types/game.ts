export type Rarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic'
  | 'Secret';

export type MaterialFamily = 'Ordinary' | 'Gemstone' | 'Elemental' | 'Exotic';

export type ScreenId =
  | 'mine'
  | 'shop'
  | 'upgrades'
  | 'forge'
  | 'zones'
  | 'trophies'
  | 'achievements'
  | 'inventory';

export type DrawerCategory = 'arsenal' | 'forge' | 'zones' | 'vault' | 'quests';
export type ArsenalTab = 'weapons' | 'upgrades' | 'items';
export type VaultTab = 'trophies' | 'achievements' | 'inventory' | 'journal';

export type ItemId =
  | 'velvet_padding'
  | 'silence_tonic'
  | 'chrono_hourglass'
  | 'overdrive_elixir'
  | 'fortune_prism'
  | 'guardian_ward';

export type ItemCategory = 'Padding' | 'Noise Control' | 'Wait & Speed' | 'Mining Boost' | 'Loot & Luck' | 'Protection';

export interface ItemDef {
  id: ItemId;
  name: string;
  category: ItemCategory;
  rarity: Rarity;
  description: string;
  effectSummary: string;
  sprite: string;
  currency: 'points' | 'shards';
  cost: number;
  durationSec: number; // 0 = instant / until triggered
  dropWeight: number;
  glowColor: string;
}

export type UpgradeKey =
  | 'miningPower'
  | 'attackSpeed'
  | 'critChance'
  | 'critDamage'
  | 'shardMagnet'
  | 'shardBonus'
  | 'rareDiscovery'
  | 'materialLuck';

export type VfxType = 'crystal' | 'fire' | 'void' | 'wind';

export interface MaterialDef {
  id: string;
  name: string;
  family: MaterialFamily;
  rarity: Rarity;
  hp: number;
  basePoints: number;
  baseShards: number;
  sprite: string;
  tint?: string;
  glowColor: string;
  description: string;
  unlockRequirement?: string;
  environments: string[];
}

export interface WeaponDef {
  id: string;
  name: string;
  rarity: Rarity;
  baseDamage: number;
  attackSpeed: number;
  critChanceBonus: number;
  critDamageBonus: number;
  shardBonusMultiplier: number;
  cost: number;
  forgeOnly?: boolean;
  specialAbility: string;
  specialDesc: string;
  sprite: string;
  vfxType: VfxType;
  maxLevel: number;
}

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  currency: 'points' | 'shards';
  effectPerLevel: number;
  unit: string;
}

export interface EnvironmentDef {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  background: string;
  accentColor: string;
  ambientGlow: string;
  unlockCostPoints: number;
  unlockReqBroken: number;
  difficultyMult: number;
  shardMult: number;
  rareBonusPct: number;
  materials: { materialId: string; weight: number }[];
}

export interface ForgeRecipeDef {
  id: string;
  name: string;
  description: string;
  category: 'weapon' | 'relic';
  ingredients: { materialId: string; amount: number }[];
  shardCost: number;
  rewardWeaponId?: string;
  rewardRelicId?: string;
  relicBonusText?: string;
  secret?: boolean;
  hint: string;
}

export type AchievementAlignment = 'good' | 'bad';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  alignment: AchievementAlignment;
  category: 'Mining' | 'Collection' | 'Weapons' | 'Progression' | 'Survival' | 'Misfortune';
  target: number;
  metric:
    | 'totalBroken'
    | 'totalTaps'
    | 'totalCrits'
    | 'weakSpotHits'
    | 'bossVeinsBroken'
    | 'restsSurvived'
    | 'wardsTriggered'
    | 'itemsUsedCount'
    | 'monsterEncounters'
    | 'caughtDefiedRest'
    | 'caughtCursedCrack'
    | 'caughtCursedLoot'
    | 'caughtBossTimeout'
    | 'caughtRecklessSkip'
    | 'maxSingleScarePointsLost'
    | 'discoveredCount'
    | 'commonComplete'
    | 'rareDiscovered'
    | 'legendaryDiscovered'
    | 'elementalDiscovered'
    | 'weaponsOwned'
    | 'maxWeaponLevel'
    | 'craftedCount'
    | 'secretRecipesFound'
    | 'zonesUnlocked'
    | 'allZonesUnlocked';
  rewardPoints: number;
  rewardShards: number;
  rewardMaterialId?: string;
  rewardMaterialQty?: number;
}

export type QuestMetric =
  | 'totalBroken'
  | 'totalShardsCollected'
  | 'totalUpgradesBought'
  | 'totalCritsOrWeakSpots'
  | 'bossVeinsBroken'
  | 'craftedCount'
  | 'secretRecipesFound'
  | 'zoneUnlocked';

export interface QuestDef {
  id: string;
  title: string;
  dialogue: string;
  objectiveText: string;
  metric: QuestMetric;
  target: number;
  targetZoneId?: string;
  rewardPoints: number;
  rewardShards: number;
  rewardMaterialId?: string;
  rewardMaterialQty?: number;
}

export interface TrophyRecord {
  discovered: boolean;
  discoveredAt?: number;
  totalBroken: number;
  bestPoints: number;
  bestShards: number;
}

export type DifficultyMode = 'easy' | 'medium' | 'hard' | 'nightmare';

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  sfxVolume: number;
  screenShake: boolean;
  showDamageNumbers: boolean;
  difficulty: DifficultyMode;
}

export interface PlayerStats {
  damagePerHit: number;
  attacksPerSecond: number;
  critChance: number;
  critMultiplier: number;
  magnetStrength: number;
  shardMultiplier: number;
  rareDiscoveryBonus: number;
  materialLuckBonus: number;
}

export interface GameState {
  version: number;
  started: boolean;
  points: number;
  shards: number;
  totalPointsEarned: number;
  totalShardsCollected: number;
  totalMaterialsBroken: number;
  totalTaps: number;
  totalCrits: number;
  totalWeakSpotHits: number;
  bossVeinsBroken: number;
  craftedCount: number;
  monsterEncounters: number;
  restsSurvived: number;
  badCatchReasons: Partial<Record<JumpScareReason, number>>;
  maxSingleScarePointsLost: number;
  wardsTriggered: number;
  itemsUsedCount: number;

  currentEnvironmentId: string;
  currentMaterialId: string;
  unlockedEnvironments: string[];
  visitedEnvironments?: string[];

  equippedWeaponId: string;
  ownedWeapons: Record<string, { level: number }>;

  upgrades: Record<UpgradeKey, number>;
  inventory: Record<string, number>;
  itemInventory: Partial<Record<ItemId, number>>;
  activeBuffs: Partial<Record<ItemId, number>>; // epoch ms expiration timestamp
  wardArmed: boolean;
  trophies: Record<string, TrophyRecord>;
  claimedCategoryRewards: string[];

  discoveredRecipes: string[];
  craftedRelics: string[];

  claimedAchievements: string[];
  announcedAchievements: string[];
  questIndex: number;
  bountyBaselineBroken: number;
  tutorialCompleted: boolean;
  watchedJournalIds: string[];
  endingSeen?: boolean;
  endingsSeen?: Partial<Record<EndingId, boolean>>;
  lastEndingId?: EndingId;
  secretWallsFound?: string[];
  secretWallsBroken?: number;
  secretWallSeals?: number;
  secretWallMarks?: number;
  settings: GameSettings;
}

export type EndingId = 'good' | 'neutral' | 'bad';

export type SecretWallChoice = 'restore_seal' | 'crack_forbidden';

export interface SecretWallEvent {
  id: number;
  envId: string;
  side: 'left' | 'right';
  topPct: number;
  title: string;
  lore: string;
  sealLabel: string;
  forbiddenLabel: string;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  isCrit: boolean;
  color: string;
}

export type JumpScareReason =
  | 'noise'
  | 'defied_rest'
  | 'boss_timeout'
  | 'cursed_crack'
  | 'cursed_loot'
  | 'reckless_skip';

export interface ShardPickup {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  kind: 'shard' | 'point' | 'material' | 'item' | 'cursed';
  amount: number;
  materialId?: string;
  itemId?: ItemId;
  label?: string;
  createdAt: number;
}

export interface ImpactVfx {
  id: number;
  x: number;
  y: number;
  type: VfxType;
  isCrit?: boolean;
}
