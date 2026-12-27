import test from 'node:test';
import assert from 'node:assert/strict';
import { ENVIRONMENTS } from './environments';
import { getRealmMusicProfile, REALM_MUSIC_PROFILES } from './realmMusic';

test('every realm in ENVIRONMENTS has a distinct themed music profile', () => {
  const titles = new Set<string>();
  const leadVoices = new Set<string>();
  const padVoices = new Set<string>();
  const percVoices = new Set<string>();
  const keys = new Set<string>();

  assert.equal(ENVIRONMENTS.length, 10);
  for (const env of ENVIRONMENTS) {
    const profile = REALM_MUSIC_PROFILES[env.id];
    assert.ok(profile, `Missing music profile for realm ${env.id}`);
    assert.equal(profile.envId, env.id);
    assert.ok(profile.trackTitle.length >= 4);
    assert.ok(profile.mood.length >= 4);
    assert.ok(profile.stepMs >= 180 && profile.stepMs <= 460);
    assert.ok(profile.filterHz >= 900 && profile.filterHz <= 3000);
    assert.ok(profile.delayA > 0 && profile.delayA < 1.0);
    assert.ok(profile.delayB > 0 && profile.delayB < 1.0);
    assert.ok(profile.delayFeedback >= 0 && profile.delayFeedback < 0.65);

    assert.equal(titles.has(profile.trackTitle), false, `Duplicate title: ${profile.trackTitle}`);
    assert.equal(leadVoices.has(profile.leadVoice), false, `Duplicate lead voice: ${profile.leadVoice}`);
    assert.equal(padVoices.has(profile.padVoice), false, `Duplicate pad voice: ${profile.padVoice}`);
    assert.equal(percVoices.has(profile.percVoice), false, `Duplicate perc voice: ${profile.percVoice}`);
    assert.equal(keys.has(profile.musicalKey), false, `Duplicate key: ${profile.musicalKey}`);

    titles.add(profile.trackTitle);
    leadVoices.add(profile.leadVoice);
    padVoices.add(profile.padVoice);
    percVoices.add(profile.percVoice);
    keys.add(profile.musicalKey);

    assert.equal(profile.chords.length, 4);
    for (const chord of profile.chords) {
      assert.ok(chord.pad.length >= 3);
      assert.ok(chord.pad.every((f) => f > 40 && f < 2000));
      assert.ok(chord.bass[0] > 30 && chord.bass[0] < 300);
      assert.ok(chord.bass[1] > 30 && chord.bass[1] < 300);
    }

    assert.equal(profile.motifA.length, 32);
    assert.equal(profile.motifB.length, 32);
    const activeNotesA = profile.motifA.filter((n): n is number => n !== null);
    const activeNotesB = profile.motifB.filter((n): n is number => n !== null);
    assert.ok(activeNotesA.length >= 8);
    assert.ok(activeNotesB.length >= 8);
    assert.ok([...activeNotesA, ...activeNotesB].every((f) => f > 80 && f < 2400));
  }
});

test('getRealmMusicProfile falls back gracefully to cavern for unknown ids', () => {
  assert.equal(getRealmMusicProfile('nonexistent_realm').envId, 'cavern');
  assert.equal(getRealmMusicProfile(undefined).envId, 'cavern');
  assert.equal(getRealmMusicProfile('volcano').trackTitle, 'Magma Anvil');
});
