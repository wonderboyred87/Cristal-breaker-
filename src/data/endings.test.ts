import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ENDING_DEFINITIONS,
  ENDING_ORDER,
  evaluateEnding,
  getPreferredEndingId,
  getUnlockedEndingCount,
  getUnlockedJournalCount,
  getVisitedEnvironmentCount,
  isEndingSeen,
  parseEndingQueryParam,
  TOTAL_JOURNAL_FOR_ENDING,
  TOTAL_REALMS_FOR_ENDING,
} from './endings';
import { ENVIRONMENTS } from './environments';
import { createInitialGameState } from '../utils/storage';

const ALL_REALM_IDS = ENVIRONMENTS.map((env) => env.id);

function createEndingReadyState(overrides = {}) {
  return {
    ...createInitialGameState(true),
    unlockedEnvironments: [...ALL_REALM_IDS],
    visitedEnvironments: [...ALL_REALM_IDS],
    totalMaterialsBroken: 920,
    ...overrides,
  };
}

function assetExistsOnDisk(assetPath: string): boolean {
  if (assetPath.startsWith('/src/assets/')) {
    return fs.existsSync(path.join(process.cwd(), assetPath.slice(1)));
  }
  if (assetPath.startsWith('/assets/')) {
    return fs.existsSync(path.join(process.cwd(), 'public', assetPath));
  }
  return false;
}

test('all three endings have valid acts, cover art, studio audio, and animated frames on disk', () => {
  assert.deepEqual(ENDING_ORDER, ['good', 'neutral', 'bad']);
  assert.equal(TOTAL_REALMS_FOR_ENDING, 10);
  assert.equal(TOTAL_JOURNAL_FOR_ENDING, 50);

  for (const id of ENDING_ORDER) {
    const def = ENDING_DEFINITIONS[id];
    assert.ok(def.acts.length >= 4, `${id} should have at least 4 acts`);
    assert.ok(def.coverImage.length > 0, `${id} needs coverImage`);
    assert.equal(assetExistsOnDisk(def.coverImage), true, `${id} coverImage missing: ${def.coverImage}`);
    assert.ok(def.chords.length === def.acts.length, `${id} chords should match acts length`);
  }

  assert.equal(ENDING_DEFINITIONS.neutral.acts.length, 5);
  assert.equal(ENDING_DEFINITIONS.good.acts.length, 4);
  assert.equal(ENDING_DEFINITIONS.bad.acts.length, 4);

  for (const id of ENDING_ORDER) {
    for (const act of ENDING_DEFINITIONS[id].acts) {
      const audioSrc = act.audioSrc ?? '';
      assert.ok(audioSrc.startsWith('/assets/game/ending/'), `${act.id} missing ending audioSrc`);
      assert.equal(assetExistsOnDisk(audioSrc), true, `Missing ending narration audio on disk: ${audioSrc}`);
      assert.ok(act.durationMs >= 10000, `${act.id} durationMs too short for voiced narration`);
      assert.equal(assetExistsOnDisk(act.image), true, `${act.id} primary image missing: ${act.image}`);

      if (id === 'good' || id === 'bad') {
        assert.ok(
          Array.isArray(act.frames) && act.frames.length >= 2,
          `${act.id} should have at least 2 animated frames`
        );
      }
      if (act.frames) {
        for (const frame of act.frames) {
          assert.equal(
            assetExistsOnDisk(frame.image),
            true,
            `${act.id} frame image missing: ${frame.image}`
          );
          assert.ok(frame.motionClass.length > 0, `${act.id} frame missing motionClass`);
        }
      }
    }
  }
});

test('fresh state and legacy endingSeen flag alone keep all endings locked', () => {
  const fresh = createInitialGameState(true);
  assert.equal(evaluateEnding('good', fresh).unlocked, false);
  assert.equal(evaluateEnding('neutral', fresh).unlocked, false);
  assert.equal(evaluateEnding('bad', fresh).unlocked, false);
  assert.equal(getUnlockedEndingCount(fresh), 0);

  const legacy = {
    ...createInitialGameState(true),
    endingSeen: true,
    endingsSeen: { good: true, neutral: true, bad: true },
  };
  assert.equal(isEndingSeen('neutral', legacy), true);
  assert.equal(evaluateEnding('neutral', legacy).unlocked, false);
  assert.equal(evaluateEnding('good', legacy).unlocked, false);
  assert.equal(evaluateEnding('bad', legacy).unlocked, false);
});

test('missing a realm, a journal entry, or secret wall progress locks all endings', () => {
  const missingRealm = createEndingReadyState({
    visitedEnvironments: ALL_REALM_IDS.slice(0, 9),
    currentEnvironmentId: ALL_REALM_IDS[0],
    secretWallsBroken: 4,
    secretWallSeals: 4,
  });
  assert.equal(getVisitedEnvironmentCount(missingRealm), 9);
  assert.equal(getUnlockedJournalCount(missingRealm), 50);
  assert.equal(evaluateEnding('good', missingRealm).unlocked, false);
  assert.equal(evaluateEnding('neutral', missingRealm).unlocked, false);
  assert.equal(evaluateEnding('bad', missingRealm).unlocked, false);

  const missingJournal = createEndingReadyState({
    totalMaterialsBroken: 919,
    secretWallsBroken: 4,
    secretWallMarks: 4,
  });
  assert.equal(getVisitedEnvironmentCount(missingJournal), 10);
  assert.equal(getUnlockedJournalCount(missingJournal), 49);
  assert.equal(evaluateEnding('good', missingJournal).unlocked, false);
  assert.equal(evaluateEnding('neutral', missingJournal).unlocked, false);
  assert.equal(evaluateEnding('bad', missingJournal).unlocked, false);

  const noSecretWall = createEndingReadyState({
    secretWallsBroken: 0,
    secretWallSeals: 0,
    secretWallMarks: 0,
  });
  assert.equal(evaluateEnding('neutral', noSecretWall).unlocked, false);
  assert.equal(evaluateEnding('good', noSecretWall).unlocked, false);
  assert.equal(evaluateEnding('bad', noSecretWall).unlocked, false);
});

test('neutral ending unlocks with all realms, all journal entries, and 1+ secret wall', () => {
  const state = createEndingReadyState({ secretWallsBroken: 1 });
  assert.equal(evaluateEnding('neutral', state).unlocked, true);
  assert.equal(evaluateEnding('good', state).unlocked, false);
  assert.equal(evaluateEnding('bad', state).unlocked, false);
  assert.equal(getPreferredEndingId(state), 'neutral');
});

test('good ending requires all realms, all journal entries, 3+ walls, and 3+ seals exceeding marks', () => {
  const tied = createEndingReadyState({
    secretWallsBroken: 3,
    secretWallSeals: 3,
    secretWallMarks: 3,
  });
  assert.equal(evaluateEnding('good', tied).unlocked, false);

  const unlocked = createEndingReadyState({
    secretWallsBroken: 3,
    secretWallSeals: 3,
    secretWallMarks: 1,
  });
  assert.equal(evaluateEnding('good', unlocked).unlocked, true);
  assert.equal(evaluateEnding('bad', unlocked).unlocked, false);
  assert.equal(getPreferredEndingId(unlocked), 'good');
});

test('bad ending unlocks with all realms, all journal entries, and 3+ marks exceeding seals or 2 marks + 3 catches', () => {
  const byMarks = createEndingReadyState({
    secretWallsBroken: 3,
    secretWallMarks: 3,
    secretWallSeals: 1,
  });
  assert.equal(evaluateEnding('bad', byMarks).unlocked, true);
  assert.equal(evaluateEnding('good', byMarks).unlocked, false);
  assert.equal(getPreferredEndingId(byMarks), 'bad');

  const byReckless = createEndingReadyState({
    secretWallsBroken: 2,
    secretWallMarks: 2,
    secretWallSeals: 2,
    monsterEncounters: 3,
  });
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
