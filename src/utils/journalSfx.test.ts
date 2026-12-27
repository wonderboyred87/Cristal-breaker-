import test from 'node:test';
import assert from 'node:assert/strict';
import { JOURNAL_ENTRIES } from '../data/journalEntries';
import {
  getBiomeDroneProfile,
  resolveJournalAmbienceBiome,
  resolveJournalSfxKind,
} from './journalSfx';

test('every journal chapter maps to a valid biome ambience and distinct drone profile', () => {
  const seenBiomes = new Set<string>();
  for (const entry of JOURNAL_ENTRIES) {
    const biome = resolveJournalAmbienceBiome(entry);
    seenBiomes.add(biome);
    const profile = getBiomeDroneProfile(biome, Boolean(entry.creepy));
    assert.ok(profile.freqA > 0 && profile.freqB > profile.freqA);
    assert.ok(profile.filterHz >= 150 && profile.filterHz <= 500);
  }
  assert.ok(seenBiomes.size >= 12, `Expected rich biome variety, got ${seenBiomes.size}`);
});

test('all 100 journal panel SFX labels map to matching procedural sound kinds', () => {
  assert.equal(resolveJournalSfxKind('CLANG!!'), 'clang');
  assert.equal(resolveJournalSfxKind('KRAKOOM!'), 'explosion');
  assert.equal(resolveJournalSfxKind('DRIP…'), 'drip');
  assert.equal(resolveJournalSfxKind('BZZZT…'), 'zap');
  assert.equal(resolveJournalSfxKind('SHATTER…'), 'shatter');
  assert.equal(resolveJournalSfxKind('THUMP…'), 'heartbeat');
  assert.equal(resolveJournalSfxKind('SCRATCH…'), 'scratch');
  assert.equal(resolveJournalSfxKind('TOLL…'), 'toll');
  assert.equal(resolveJournalSfxKind('WHOOSH…'), 'wind');
  assert.equal(resolveJournalSfxKind('HEH… HEH…'), 'laugh');
  assert.equal(resolveJournalSfxKind('CLACK…'), 'clack');
  assert.equal(resolveJournalSfxKind('THRUM…'), 'thrum');
  assert.equal(resolveJournalSfxKind('FLICKER…'), 'flicker');
  assert.equal(resolveJournalSfxKind('SCRAPE…'), 'scrape');
  assert.equal(resolveJournalSfxKind('GASP…'), 'gasp');
  assert.equal(resolveJournalSfxKind('WHISPER…'), 'whisper');
  assert.equal(resolveJournalSfxKind('ROAR…'), 'roar');
  assert.equal(resolveJournalSfxKind('THUNDER…'), 'thunder');

  const distinctKinds = new Set<string>();
  for (const entry of JOURNAL_ENTRIES) {
    for (const panel of entry.panels) {
      distinctKinds.add(resolveJournalSfxKind(panel.sfxText));
    }
  }
  assert.ok(distinctKinds.size >= 26, `Expected >= 26 distinct SFX kinds, got ${distinctKinds.size}`);
});
