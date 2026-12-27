import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS } from '../data/achievements';
import { createInitialGameState, loadGameState } from './storage';
import { getPlayerStats, getScaledMaterialHp, getMaterialArmorPct } from './format';
import { MATERIAL_BY_ID } from '../data/materials';
import { ENVIRONMENT_BY_ID } from '../data/environments';
import {
  applyItemActivation,
  computeEffectiveBuffs,
  computeStrikeNoiseGain,
  getAchievementProgress,
  getDifficultyProfile,
  getUnannouncedCompletedAchievements,
  isMenuBlockingArena,
  rollItemDropForVein,
  shouldBlockArenaAction,
} from './gameLogic';

test('menu blocking prevents arena actions and jump scares while inside Vault or Pause', () => {
  assert.equal(isMenuBlockingArena('vault', false, true), true);
  assert.equal(isMenuBlockingArena(null, true, true), true);
  assert.equal(isMenuBlockingArena(null, false, false), true);
  assert.equal(isMenuBlockingArena(null, false, true), false);

  // Even right after closing drawer (within 180ms grace window), clicks are blocked
  assert.equal(shouldBlockArenaAction(null, false, true, false, 1000, 1180), true);
  assert.equal(shouldBlockArenaAction(null, false, true, false, 1200, 1180), false);
});

test('velvet_padding cuts strike noise by 55% and speeds up noise decay', () => {
  const now = 10_000;
  const state = createInitialGameState(true);
  state.itemInventory.velvet_padding = 1;

  const normalNoise = computeStrikeNoiseGain(false, false, 1);
  assert.equal(normalNoise, 6.8);

  const res = applyItemActivation(
    state,
    { noiseLevel: 20, monsterProximity: 0, phase: 'calm', restSecondsLeft: 0, restTotalSeconds: 15 },
    0,
    'velvet_padding',
    now
  );
  assert.equal(res.applied, true);
  assert.equal(res.nextState.itemInventory.velvet_padding, 0);

  const buffs = computeEffectiveBuffs(res.nextState.activeBuffs, res.nextState.wardArmed, now + 5000);
  assert.equal(buffs.paddingActive, true);
  assert.equal(buffs.noiseMultiplier, 0.45);
  assert.equal(buffs.noiseDecayMultiplier, 2.2);

  const paddedNoise = computeStrikeNoiseGain(false, false, buffs.noiseMultiplier);
  assert.ok(paddedNoise < normalNoise * 0.5);
});

test('silence_tonic reduces noise by 60% and pushes prowler back', () => {
  const now = 5000;
  const state = createInitialGameState(true);
  state.itemInventory.silence_tonic = 2;

  const res = applyItemActivation(
    state,
    { noiseLevel: 88, monsterProximity: 65, phase: 'critical', restSecondsLeft: 0, restTotalSeconds: 15 },
    0,
    'silence_tonic',
    now
  );
  assert.equal(res.applied, true);
  assert.equal(res.nextState.itemInventory.silence_tonic, 1);
  assert.equal(res.nextHorror.noiseLevel, 28);
  assert.equal(res.nextHorror.monsterProximity, 10);
  assert.equal(res.nextHorror.phase, 'calm');
  assert.equal(res.clearMonster, true);
  assert.equal(res.clearAmbushCounter, true);
});

test('chrono_hourglass cuts rest period wait time by 10s and grants speed buff', () => {
  const now = 20_000;
  const state = createInitialGameState(true);
  state.itemInventory.chrono_hourglass = 2;

  // Case 1: 15s left -> drops to 5s left
  const res1 = applyItemActivation(
    state,
    { noiseLevel: 0, monsterProximity: 0, phase: 'resting', restSecondsLeft: 15, restTotalSeconds: 15 },
    now + 15_000,
    'chrono_hourglass',
    now
  );
  assert.equal(res1.applied, true);
  assert.equal(res1.nextHorror.phase, 'resting');
  assert.equal(res1.nextHorror.restSecondsLeft, 5);

  // Case 2: 5s left -> clears rest immediately
  const res2 = applyItemActivation(
    res1.nextState,
    res1.nextHorror,
    res1.nextRestExpiresAt,
    'chrono_hourglass',
    now + 100
  );
  assert.equal(res2.applied, true);
  assert.equal(res2.nextHorror.phase, 'calm');
  assert.equal(res2.nextHorror.restSecondsLeft, 0);

  const boostedStats = getPlayerStats(res2.nextState, now + 200);
  const baseStats = getPlayerStats(state, now + 200);
  assert.ok(boostedStats.attacksPerSecond > baseStats.attacksPerSecond);
});

test('overdrive_elixir and fortune_prism boost player mining stats', () => {
  const now = 30_000;
  const base = createInitialGameState(true);
  base.itemInventory.overdrive_elixir = 1;
  base.itemInventory.fortune_prism = 1;

  const r1 = applyItemActivation(
    base,
    { noiseLevel: 0, monsterProximity: 0, phase: 'calm', restSecondsLeft: 0, restTotalSeconds: 15 },
    0,
    'overdrive_elixir',
    now
  );
  const r2 = applyItemActivation(
    r1.nextState,
    r1.nextHorror,
    0,
    'fortune_prism',
    now
  );

  const baseStats = getPlayerStats(base, now + 100);
  const buffStats = getPlayerStats(r2.nextState, now + 100);

  assert.ok(buffStats.damagePerHit > baseStats.damagePerHit);
  assert.equal(buffStats.critChance, baseStats.critChance + 25);
  assert.ok(buffStats.shardMultiplier > baseStats.shardMultiplier);
  assert.equal(buffStats.rareDiscoveryBonus, baseStats.rareDiscoveryBonus + 45);
});

test('guardian_ward arms cleanly and blocks duplicate arming', () => {
  const now = 1000;
  const state = createInitialGameState(true);
  state.itemInventory.guardian_ward = 2;

  const r1 = applyItemActivation(
    state,
    { noiseLevel: 40, monsterProximity: 20, phase: 'stalking', restSecondsLeft: 0, restTotalSeconds: 15 },
    0,
    'guardian_ward',
    now
  );
  assert.equal(r1.applied, true);
  assert.equal(r1.nextState.wardArmed, true);
  assert.equal(r1.nextState.itemInventory.guardian_ward, 1);

  const r2 = applyItemActivation(
    r1.nextState,
    { noiseLevel: 40, monsterProximity: 20, phase: 'stalking', restSecondsLeft: 0, restTotalSeconds: 15 },
    0,
    'guardian_ward',
    now + 10
  );
  assert.equal(r2.applied, false);
});

test('rollItemDropForVein drops items when roll succeeds and respects boss chance', () => {
  const dropped = rollItemDropForVein(true, 3, () => 0.1);
  assert.ok(dropped !== null);
  const skipped = rollItemDropForVein(false, 1, () => 0.99);
  assert.equal(skipped, null);
});

test('first monster catch unlocks Bad Trophy "First Time Mining?" and announcement skips claimed/announced trophies', () => {
  const state = createInitialGameState(true);
  const firstCatchTrophy = ACHIEVEMENTS.find((a) => a.id === 'ach_bad_first_caught');
  assert.ok(firstCatchTrophy);
  assert.equal(firstCatchTrophy.alignment, 'bad');
  assert.equal(firstCatchTrophy.title, 'First Time Mining?');

  assert.equal(getAchievementProgress(firstCatchTrophy, state), 0);
  assert.equal(getUnannouncedCompletedAchievements(ACHIEVEMENTS, state).length, 0);

  state.monsterEncounters = 1;
  state.badCatchReasons.reckless_skip = 1;
  state.maxSingleScarePointsLost = 320;
  state.wardsTriggered = 1;
  state.itemsUsedCount = 5;

  const ready = getUnannouncedCompletedAchievements(ACHIEVEMENTS, state);
  const readyIds = ready.map((a) => a.id);
  assert.ok(readyIds.includes('ach_bad_first_caught'));
  assert.ok(readyIds.includes('ach_bad_reckless_skip'));
  assert.ok(readyIds.includes('ach_bad_big_loss'));
  assert.ok(readyIds.includes('ach_ward_blocker'));
  assert.ok(readyIds.includes('ach_supply_user'));

  state.announcedAchievements = [...readyIds];
  assert.equal(getUnannouncedCompletedAchievements(ACHIEVEMENTS, state).length, 0);
});

test('loadGameState sanitizes corrupted legacy saves with null entries and bad types without throwing', () => {
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };

  try {
    store.set(
      'crystal_breaker_save_v1',
      JSON.stringify({
        started: true,
        points: 'not-a-number',
        trophies: { broken: null, limestone: { discovered: 1, totalBroken: 'bad' } },
        ownedWeapons: { bad_entry: null, unknown_weapon: { level: 5 } },
        upgrades: null,
        claimedAchievements: null,
        unlockedEnvironments: ['cavern', 123, 'missing_env'],
        settings: { sfxVolume: null, sfxEnabled: 'false' },
      })
    );

    const loaded = loadGameState();
    assert.equal(loaded.started, true);
    assert.equal(loaded.points, 0);
    assert.equal(loaded.ownedWeapons.wooden_pickaxe.level, 1);
    assert.equal(loaded.ownedWeapons.bad_entry, undefined);
    assert.equal(loaded.ownedWeapons.unknown_weapon, undefined);
    assert.equal(loaded.trophies.broken, undefined);
    assert.equal(loaded.trophies.limestone.discovered, true);
    assert.deepEqual(loaded.claimedAchievements, []);
    assert.equal(loaded.settings.sfxVolume, 0.75);
    assert.equal(loaded.settings.sfxEnabled, true);

    const stats = getPlayerStats(loaded);
    assert.ok(stats.damagePerHit >= 1);
    for (const ach of ACHIEVEMENTS) {
      const p = getAchievementProgress(ach, loaded);
      assert.equal(typeof p, 'number');
    }
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('easy, medium, hard, and nightmare scale HP, armor, noise, ambush buffer, penalties, and rewards monotonically', () => {
  const mat = MATERIAL_BY_ID['limestone'];
  const cavern = ENVIRONMENT_BY_ID['cavern'];
  const volcano = ENVIRONMENT_BY_ID['volcano'];

  const easyProfile = getDifficultyProfile('easy');
  const mediumProfile = getDifficultyProfile('medium');
  const hardProfile = getDifficultyProfile('hard');
  const nightmareProfile = getDifficultyProfile('nightmare');

  assert.ok(easyProfile.hpMult < mediumProfile.hpMult);
  assert.ok(mediumProfile.hpMult < hardProfile.hpMult);
  assert.ok(hardProfile.hpMult < nightmareProfile.hpMult);

  assert.ok(easyProfile.rewardMult < mediumProfile.rewardMult);
  assert.ok(mediumProfile.rewardMult < hardProfile.rewardMult);
  assert.ok(hardProfile.rewardMult < nightmareProfile.rewardMult);

  assert.ok(easyProfile.pointsLossPct < mediumProfile.pointsLossPct);
  assert.ok(mediumProfile.pointsLossPct < hardProfile.pointsLossPct);
  assert.ok(hardProfile.pointsLossPct < nightmareProfile.pointsLossPct);

  assert.ok(easyProfile.bossTimerSec > mediumProfile.bossTimerSec);
  assert.ok(mediumProfile.bossTimerSec > hardProfile.bossTimerSec);
  assert.ok(hardProfile.bossTimerSec > nightmareProfile.bossTimerSec);

  assert.ok(easyProfile.maxAmbushHits > mediumProfile.maxAmbushHits);
  assert.ok(mediumProfile.maxAmbushHits > hardProfile.maxAmbushHits);
  assert.ok(hardProfile.maxAmbushHits > nightmareProfile.maxAmbushHits);

  assert.ok(easyProfile.noiseDecayPerTick > mediumProfile.noiseDecayPerTick);
  assert.ok(mediumProfile.noiseDecayPerTick > hardProfile.noiseDecayPerTick);
  assert.ok(hardProfile.noiseDecayPerTick > nightmareProfile.noiseDecayPerTick);

  const easyHp = getScaledMaterialHp(mat, cavern, false, 'easy');
  const medHp = getScaledMaterialHp(mat, cavern, false, 'medium');
  const hardHp = getScaledMaterialHp(mat, cavern, false, 'hard');
  const nightHp = getScaledMaterialHp(mat, cavern, false, 'nightmare');
  const bossHardHp = getScaledMaterialHp(mat, volcano, true, 'hard');
  assert.ok(easyHp < medHp);
  assert.ok(medHp < hardHp);
  assert.ok(hardHp > mat.hp);
  assert.ok(nightHp > hardHp);
  assert.ok(bossHardHp > getScaledMaterialHp(mat, volcano, false, 'hard') * 3);

  const easyArmor = getMaterialArmorPct(mat, cavern, false, 'easy');
  const hardArmor = getMaterialArmorPct(mat, cavern, false, 'hard');
  const nightArmor = getMaterialArmorPct(mat, cavern, false, 'nightmare');
  assert.ok(easyArmor < hardArmor);
  assert.ok(hardArmor >= 8);
  assert.ok(nightArmor > hardArmor);

  const easyNoise = computeStrikeNoiseGain(false, false, 1, cavern.order, 'easy');
  const cavernNoise = computeStrikeNoiseGain(false, false, 1, cavern.order, 'hard');
  const volcanoNoise = computeStrikeNoiseGain(false, false, 1, volcano.order, 'hard');
  const nightNoise = computeStrikeNoiseGain(false, false, 1, volcano.order, 'nightmare');
  assert.ok(easyNoise < cavernNoise);
  assert.ok(volcanoNoise > cavernNoise);
  assert.ok(nightNoise > volcanoNoise);
});

test('loadGameState preserves easy/medium difficulty and sanitizes watchedJournalIds', () => {
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };

  try {
    store.set(
      'crystal_breaker_save_v1',
      JSON.stringify({
        started: true,
        settings: { difficulty: 'easy' },
        watchedJournalIds: ['note_01_first_light', 999, null, 'note_01_first_light'],
      })
    );
    const loadedEasy = loadGameState();
    assert.equal(loadedEasy.settings.difficulty, 'easy');
    assert.deepEqual(loadedEasy.watchedJournalIds, ['note_01_first_light']);

    store.set(
      'crystal_breaker_save_v1',
      JSON.stringify({
        started: true,
        settings: { difficulty: 'medium' },
        watchedJournalIds: 'invalid',
      })
    );
    const loadedMed = loadGameState();
    assert.equal(loadedMed.settings.difficulty, 'medium');
    assert.deepEqual(loadedMed.watchedJournalIds, []);
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});
