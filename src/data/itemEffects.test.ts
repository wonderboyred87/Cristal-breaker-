import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from './items';
import { buildItemEffectParticles, ITEM_EFFECT_DEFS } from './itemEffects';

test('every utility item has a unique effect kind, shape, color, and callout', () => {
  const kinds = new Set<string>();
  const shapes = new Set<string>();
  const colors = new Set<string>();
  const callouts = new Set<string>();

  assert.equal(ITEMS.length, 6);
  for (const item of ITEMS) {
    const def = ITEM_EFFECT_DEFS[item.id];
    assert.ok(def, `Missing effect def for ${item.id}`);
    assert.equal(def.itemId, item.id);
    assert.ok(def.palette.length >= 4, `${item.id} should have a rich palette`);
    assert.ok(def.particleCount >= 20, `${item.id} should emit generous particles`);
    assert.ok(def.overlayDurationMs >= 1500 && def.overlayDurationMs <= 2600);

    assert.equal(kinds.has(def.kind), false, `Duplicate effect kind: ${def.kind}`);
    assert.equal(shapes.has(def.particleShape), false, `Duplicate shape: ${def.particleShape}`);
    assert.equal(colors.has(def.primaryColor), false, `Duplicate primary color: ${def.primaryColor}`);
    assert.equal(callouts.has(def.callout), false, `Duplicate callout: ${def.callout}`);

    kinds.add(def.kind);
    shapes.add(def.particleShape);
    colors.add(def.primaryColor);
    callouts.add(def.callout);
  }
});

test('buildItemEffectParticles returns deterministic bounded particles matching each item', () => {
  for (const item of ITEMS) {
    const def = ITEM_EFFECT_DEFS[item.id];
    const p1 = buildItemEffectParticles(item.id, 3);
    const p2 = buildItemEffectParticles(item.id, 3);
    assert.equal(p1.length, def.particleCount);
    assert.deepEqual(p1, p2);
    for (const p of p1) {
      assert.ok(p.leftPct >= 0 && p.leftPct <= 100);
      assert.ok(p.topPct >= 0 && p.topPct <= 100);
      assert.ok(p.sizePx >= 4 && p.sizePx <= 32);
      assert.equal(p.shape, def.particleShape);
      assert.ok(def.palette.includes(p.color));
    }
  }
});

test('radial item particle bursts originate centered around (50, 50)', () => {
  const radialItems = ['chrono_hourglass', 'overdrive_elixir', 'fortune_prism', 'guardian_ward'] as const;
  for (const itemId of radialItems) {
    const particles = buildItemEffectParticles(itemId, 1);
    const avgX = particles.reduce((sum, p) => sum + p.leftPct, 0) / particles.length;
    const avgY = particles.reduce((sum, p) => sum + p.topPct, 0) / particles.length;
    assert.ok(Math.abs(avgX - 50) <= 2, `${itemId} avgX=${avgX} should be centered near 50`);
    assert.ok(Math.abs(avgY - 50) <= 2, `${itemId} avgY=${avgY} should be centered near 50`);
  }
});
