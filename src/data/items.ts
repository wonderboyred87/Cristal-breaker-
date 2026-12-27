import { ItemDef, ItemId } from '../types/game';

export const ITEMS: ItemDef[] = [
  {
    id: 'velvet_padding',
    name: 'Velvet Pick Padding',
    category: 'Padding',
    rarity: 'Uncommon',
    description:
      'Cushioned cave-velvet wrap that muffles pickaxe impacts and lets tunnel echoes fade rapidly.',
    effectSummary: '-55% Strike Noise · 2.2x Noise Decay (60s)',
    sprite: '/assets/game/items/velvet_padding.png',
    currency: 'points',
    cost: 150,
    durationSec: 60,
    dropWeight: 26,
    glowColor: '#38bdf8',
  },
  {
    id: 'silence_tonic',
    name: 'Echo Silence Tonic',
    category: 'Noise Control',
    rarity: 'Common',
    description:
      'Tranquil mist elixir that instantly absorbs cavern reverberations and drives prowling shadows back.',
    effectSummary: 'Instant -60% Sound · Pushes Prowlers Back',
    sprite: '/assets/game/items/silence_tonic.png',
    currency: 'points',
    cost: 100,
    durationSec: 0,
    dropWeight: 30,
    glowColor: '#2dd4bf',
  },
  {
    id: 'chrono_hourglass',
    name: 'Chrono Sandglass',
    category: 'Wait & Speed',
    rarity: 'Rare',
    description:
      'Accelerates time around you to cut Rest wait periods by 10s and supercharge swing cadence.',
    effectSummary: '-10s Rest Wait · +35% Swing Speed (45s)',
    sprite: '/assets/game/items/chrono_hourglass.png',
    currency: 'points',
    cost: 320,
    durationSec: 45,
    dropWeight: 18,
    glowColor: '#fbbf24',
  },
  {
    id: 'overdrive_elixir',
    name: 'Fury Crystal Brew',
    category: 'Mining Boost',
    rarity: 'Rare',
    description:
      'Volatile ruby infusion that amplifies strike power and weak-point precision across tough veins.',
    effectSummary: '+65% Mining DMG · +25% Crit Chance (45s)',
    sprite: '/assets/game/items/overdrive_elixir.png',
    currency: 'points',
    cost: 380,
    durationSec: 45,
    dropWeight: 16,
    glowColor: '#fb7185',
  },
  {
    id: 'fortune_prism',
    name: "Prospector's Prism",
    category: 'Loot & Luck',
    rarity: 'Epic',
    description:
      'Harmonic lodestone that draws rich crystal veins and multiplies shard & ore harvests.',
    effectSummary: '+75% Shards · +45% Rare Luck · +25% Ore Drop (60s)',
    sprite: '/assets/game/items/fortune_prism.png',
    currency: 'shards',
    cost: 18,
    durationSec: 60,
    dropWeight: 11,
    glowColor: '#34d399',
  },
  {
    id: 'guardian_ward',
    name: 'Aegis Shadow Ward',
    category: 'Protection',
    rarity: 'Epic',
    description:
      'Arm before delving deep: automatically shatters to block 1 monster ambush with zero loot loss or rest wait.',
    effectSummary: 'Blocks 1 Jump Scare · Protects All Loot',
    sprite: '/assets/game/items/guardian_ward.png',
    currency: 'shards',
    cost: 28,
    durationSec: 0,
    dropWeight: 8,
    glowColor: '#c084fc',
  },
];

export const ITEM_BY_ID: Record<ItemId, ItemDef> = Object.fromEntries(
  ITEMS.map((item) => [item.id, item])
) as Record<ItemId, ItemDef>;
