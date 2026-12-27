import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_SPOT_SEPARATION_PCT,
  SPOT_MAX_BOUND,
  SPOT_MIN_BOUND,
  pickNonOverlappingSpot,
  spotDistance,
  spotsOverlap,
} from './spotPlacement';

test('pickNonOverlappingSpot keeps weak points and skull hit points safely separated across 500 trials', () => {
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let i = 0; i < 500; i++) {
    const weak = pickNonOverlappingSpot(null, rand);
    const skull = pickNonOverlappingSpot(weak, rand);

    assert.ok(weak.x >= SPOT_MIN_BOUND && weak.x <= SPOT_MAX_BOUND);
    assert.ok(weak.y >= SPOT_MIN_BOUND && weak.y <= SPOT_MAX_BOUND);
    assert.ok(skull.x >= SPOT_MIN_BOUND && skull.x <= SPOT_MAX_BOUND);
    assert.ok(skull.y >= SPOT_MIN_BOUND && skull.y <= SPOT_MAX_BOUND);
    assert.equal(spotsOverlap(weak, skull), false);
    assert.ok(
      spotDistance(weak, skull) >= MIN_SPOT_SEPARATION_PCT,
      `Expected distance >= ${MIN_SPOT_SEPARATION_PCT}, got ${spotDistance(weak, skull)}`
    );
  }
});

test('pickNonOverlappingSpot falls back to furthest corner when RNG always returns center', () => {
  const centerWeak = { x: 50, y: 50 };
  const skull = pickNonOverlappingSpot(centerWeak, () => 0.5);
  assert.equal(spotsOverlap(centerWeak, skull), false);
  assert.ok(spotDistance(centerWeak, skull) >= MIN_SPOT_SEPARATION_PCT);
});

test('relocating weak spot avoids active skull position', () => {
  const activeSkull = { x: 24, y: 24 };
  for (let i = 0; i < 100; i++) {
    const nextWeak = pickNonOverlappingSpot(activeSkull, Math.random);
    assert.equal(spotsOverlap(activeSkull, nextWeak), false);
  }
});
