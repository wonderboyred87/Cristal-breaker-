import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ENDING_DEFINITIONS,
  ENDING_ORDER,
  evaluateEnding,
  getPreferredEndingId,
  getUnlockedEndingCount,
  isEndingSeen,
  parseEndingQueryParam,
} from './endings';
import { createInitialGameState } from '../utils/storage';

test('all three endings have valid acts, cover art, and distinct ids', () => {
  assert.deepEqual(ENDING_ORDER, ['good', 'neutral', 'bad']);
  for (const id of ENDING_ORDER) {
    const def = ENDING_DEFINITIONS[id];
    assert.ok(def.acts.length >= 4, `${id} should have at least 4 acts`);
    assert.ok(def.coverImage.length > 0, `${id} needs coverImage`);
    assert.ok(def.chords.length === def.acts.length, `${id} chords should match acts length`);
  }
  // Neutral keeps all 5 original voiced acts
  assert.equal(ENDING_DEFINITIONS.neutral.acts.length, 5);
  assert.ok(ENDING_DEFINITIONS.neutral.acts.every((a) => Boolean(a.audioSrc)));
  // Good & Bad omit audioSrc so dt fallback runs cleanly with Web Audio score
  assert.ok(ENDING_DEFINITIONS.good.acts.every((a) => !a.audioSrc));
  assert.ok(ENDING_DEFINITIONS.bad.acts.every((a) => !a.audioSrc));
});

test('fresh state has all three endings locked', () => {
  const fresh = createInitialGameState(true);
  assert.equal(evaluateEnding('good', fresh).unlocked, false);
  assert.equal(evaluateEnding('neutral', fresh).unlocked, false);
  assert.equal(evaluateEnding('bad', fresh).unlocked, false);
  assert.equal(getUnlockedEndingCount(fresh), 0);
});

test('neutral ending unlocks at 25 broken veins, 2nd realm, or legacy endingSeen', () => {
  const byVeins = { ...createInitialGameState(true), totalMaterialsBroken: 25 };
  assert.equal(evaluateEnding('neutral', byVeins).unlocked, true);

  const byRealm = {
    ...createInitialGameState(true),
    unlockedEnvironments: ['cavern', 'desert'],
  };
  assert.equal(evaluateEnding('neutral', byRealm).unlocked, true);

  const legacy = { ...createInitialGameState(true), endingSeen: true };
  assert.equal(isEndingSeen('neutral', legacy), true);
  assert.equal(evaluateEnding('neutral', legacy).unlocked, true);
  assert.equal(evaluateEnding('good', legacy).unlocked, false);
});

test('good ending requires 3+ secret walls and 3+ harmony seals exceeding marks', () => {
  const almost = {
    ...createInitialGameState(true),
    secretWallsBroken: 3,
    secretWallSeals: 3,
    secretWallMarks: 3,
  };
  assert.equal(evaluateEnding('good', almost).unlocked, false);

  const unlocked = {
    ...createInitialGameState(true),
    secretWallsBroken: 3,
    secretWallSeals: 3,
    secretWallMarks: 1,
  };
  assert.equal(evaluateEnding('good', unlocked).unlocked, true);
  assert.equal(evaluateEnding('bad', unlocked).unlocked, false);
  assert.equal(getPreferredEndingId(unlocked), 'good');
});

test('bad ending unlocks via 3+ forbidden marks exceeding seals or 2 marks + 3 catches', () => {
  const byMarks = {
    ...createInitialGameState(true),
    secretWallsBroken: 3,
    secretWallMarks: 3,
    secretWallSeals: 1,
  };
  assert.equal(evaluateEnding('bad', byMarks).unlocked, true);
  assert.equal(evaluateEnding('good', byMarks).unlocked, false);
  assert.equal(getPreferredEndingId(byMarks), 'bad');

  const byReckless = {
    ...createInitialGameState(true),
    secretWallsBroken: 2,
    secretWallMarks: 2,
    secretWallSeals: 2,
    monsterEncounters: 3,
  };
  assert.equal(evaluateEnding('bad', byReckless).unlocked, true);
});

test('parseEndingQueryParam maps legacy ?ending=1 and named endings', () => {
  assert.equal(parseEndingQueryParam('?ending=1'), 'neutral');
  assert.equal(parseEndingQueryParam('?ending=neutral'), 'neutral');
  assert.equal(parseEndingQueryParam('?ending=good'), 'good');
  assert.equal(parseEndingQueryParam('?ending=true'), 'good');
  assert.equal(parseEndingQueryParam('?ending=bad'), 'bad');
  assert.equal(parseEndingQueryParam('?ending=dark'), 'bad');
  assert.equal(parseEndingQueryParam('?autostart=1'), null);
});
