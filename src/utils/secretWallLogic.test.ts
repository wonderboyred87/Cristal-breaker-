import assert from 'node:assert/strict';
import test from 'node:test';
import { ENVIRONMENTS, ENVIRONMENT_BY_ID } from '../data/environments';
import {
  SECRET_WALL_LORE_BY_ENV,
  SECRET_WALL_PITY_VEINS,
  computeSecretWallRewards,
  createSecretWallEvent,
  getSecretWallLore,
  shouldSpawnSecretWall,
} from './secretWallLogic';

test('every realm has unique secret wall lore and safe cavern fallback', () => {
  const titles = new Set<string>();
  for (const env of ENVIRONMENTS) {
    const lore = SECRET_WALL_LORE_BY_ENV[env.id];
    assert.ok(lore, `Missing secret wall lore for realm ${env.id}`);
    assert.ok(lore.title.length > 0 && lore.lore.length > 20);
    assert.ok(!titles.has(lore.title), `Duplicate wall title: ${lore.title}`);
    titles.add(lore.title);
  }
  assert.equal(getSecretWallLore('unknown_realm').title, SECRET_WALL_LORE_BY_ENV.cavern.title);
});

test('shouldSpawnSecretWall respects gating, chance, and pity threshold', () => {
  assert.equal(
    shouldSpawnSecretWall({
      alreadyActive: true,
      isResting: false,
      isBossVein: false,
      isMenuOpen: false,
      totalBroken: 5,
      veinsSinceLastWall: 4,
      roll: 0,
    }),
    false
  );
  assert.equal(
    shouldSpawnSecretWall({
      alreadyActive: false,
      isResting: true,
      isBossVein: false,
      isMenuOpen: false,
      totalBroken: 5,
      veinsSinceLastWall: 4,
      roll: 0,
    }),
    false
  );
  assert.equal(
    shouldSpawnSecretWall({
      alreadyActive: false,
      isResting: false,
      isBossVein: true,
      isMenuOpen: false,
      totalBroken: 5,
      veinsSinceLastWall: 4,
      roll: 0,
    }),
    false
  );
  assert.equal(
    shouldSpawnSecretWall({
      alreadyActive: false,
      isResting: false,
      isBossVein: false,
      isMenuOpen: false,
      totalBroken: 0,
      veinsSinceLastWall: 4,
      roll: 0,
    }),
    false
  );
  assert.equal(
    shouldSpawnSecretWall({
      alreadyActive: false,
      isResting: false,
      isBossVein: false,
      isMenuOpen: false,
      totalBroken: 2,
      veinsSinceLastWall: SECRET_WALL_PITY_VEINS,
      roll: 0.99,
    }),
    true
  );
  assert.equal(
    shouldSpawnSecretWall({
      alreadyActive: false,
      isResting: false,
      isBossVein: false,
      isMenuOpen: false,
      totalBroken: 2,
      veinsSinceLastWall: 0,
      roll: 0.1,
    }),
    true
  );
  assert.equal(
    shouldSpawnSecretWall({
      alreadyActive: false,
      isResting: false,
      isBossVein: false,
      isMenuOpen: false,
      totalBroken: 2,
      veinsSinceLastWall: 0,
      roll: 0.9,
    }),
    false
  );
});

test('createSecretWallEvent picks flank side and bounded vertical position', () => {
  const left = createSecretWallEvent('volcano', 1, 0.12);
  const right = createSecretWallEvent('sky', 2, 0.82);
  assert.equal(left.side, 'left');
  assert.equal(right.side, 'right');
  assert.ok(left.topPct >= 30 && left.topPct <= 50);
  assert.ok(right.topPct >= 30 && right.topPct <= 50);
  assert.equal(left.title, SECRET_WALL_LORE_BY_ENV.volcano.title);
});

test('computeSecretWallRewards separates calm seal vs risky forbidden haul', () => {
  const env = ENVIRONMENT_BY_ID.cavern;
  const seal = computeSecretWallRewards(env, 'restore_seal', 1);
  const forbid = computeSecretWallRewards(env, 'crack_forbidden', 1);

  assert.equal(seal.resetNoise, true);
  assert.equal(seal.sealDelta, 1);
  assert.equal(seal.markDelta, 0);

  assert.equal(forbid.resetNoise, false);
  assert.equal(forbid.noiseDelta, 45);
  assert.equal(forbid.sealDelta, 0);
  assert.equal(forbid.markDelta, 1);
  assert.ok(forbid.points > seal.points);
  assert.ok(forbid.shards > seal.shards);
});
