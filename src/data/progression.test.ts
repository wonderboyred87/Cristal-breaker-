import test from 'node:test';
import assert from 'node:assert/strict';
import { ENVIRONMENTS, ENVIRONMENT_BY_ID } from './environments';
import { MATERIALS, MATERIAL_BY_ID } from './materials';
import { FORGE_RECIPES } from './recipes';
import { RARITY_RANK } from '../utils/gameLogic';

test('all 61 materials appear in at least one realm and match material.environments bidirectionally', () => {
  assert.equal(MATERIALS.length, 61);
  const spawnedIn = new Map<string, string[]>();

  for (const env of ENVIRONMENTS) {
    for (const entry of env.materials) {
      assert.ok(MATERIAL_BY_ID[entry.materialId], `Unknown material ${entry.materialId} in ${env.id}`);
      const list = spawnedIn.get(entry.materialId) ?? [];
      list.push(env.id);
      spawnedIn.set(entry.materialId, list);
    }
  }

  for (const mat of MATERIALS) {
    const actual = [...(spawnedIn.get(mat.id) ?? [])].sort();
    const declared = [...mat.environments].sort();
    assert.ok(actual.length >= 1, `Material ${mat.id} is unreachable in all realms`);
    assert.deepEqual(
      declared,
      actual,
      `Material ${mat.id} environments metadata out of sync with ENVIRONMENTS`
    );
  }
});

test('crystals and cores respect tiered rarity caps across all 10 realms', () => {
  const maxRankByEnv: Record<string, number> = {
    cavern: RARITY_RANK.Rare,
    desert: RARITY_RANK.Rare,
    frozen: RARITY_RANK.Epic,
    temple: RARITY_RANK.Epic,
    mushroom: RARITY_RANK.Legendary,
    volcano: RARITY_RANK.Legendary,
    neon: RARITY_RANK.Mythic,
    sky: RARITY_RANK.Mythic,
    toxic: RARITY_RANK.Secret,
    cosmic: RARITY_RANK.Secret,
  };

  for (const env of ENVIRONMENTS) {
    const cap = maxRankByEnv[env.id];
    assert.ok(cap !== undefined, `Missing rarity cap for ${env.id}`);
    for (const entry of env.materials) {
      const mat = MATERIAL_BY_ID[entry.materialId];
      assert.ok(
        RARITY_RANK[mat.rarity] <= cap,
        `${mat.id} (${mat.rarity}) spawns too early in ${env.id}`
      );
    }
  }

  const toxicIds = new Set(ENVIRONMENT_BY_ID['toxic'].materials.map((m) => m.materialId));
  assert.ok(toxicIds.has('poison_gem'));
  assert.ok(toxicIds.has('nebula_geode'));

  const cosmicIds = new Set(ENVIRONMENT_BY_ID['cosmic'].materials.map((m) => m.materialId));
  assert.ok(cosmicIds.has('nebula_geode'));
  assert.ok(cosmicIds.has('celestial_diamond'));
  assert.ok(cosmicIds.has('solar_core'));
  assert.ok(cosmicIds.has('cosmic_core'));
});

test('every Forge recipe ingredient remains obtainable in at least one realm', () => {
  const allSpawned = new Set(
    ENVIRONMENTS.flatMap((env) => env.materials.map((entry) => entry.materialId))
  );
  for (const recipe of FORGE_RECIPES) {
    for (const ing of recipe.ingredients) {
      assert.ok(
        allSpawned.has(ing.materialId),
        `Recipe ${recipe.id} requires unobtainable material ${ing.materialId}`
      );
    }
  }
});
