import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getJournalUnlockStatus,
  isJournalEntryUnlocked,
  JOURNAL_ACTS,
  JOURNAL_ENTRIES,
} from './journalEntries';
import { createInitialGameState } from '../utils/storage';

test('journal defines 50 chronological chapters across 8 acts with art, captions, and voices', () => {
  assert.equal(JOURNAL_ENTRIES.length, 50);
  assert.equal(JOURNAL_ACTS.length, 8);

  const actCounts = new Map<number, number>();
  const panelIds = new Set<string>();
  let studioAudioChapters = 0;
  let studioAudioClips = 0;

  JOURNAL_ENTRIES.forEach((entry, idx) => {
    assert.equal(entry.chapter, idx + 1);
    actCounts.set(entry.act, (actCounts.get(entry.act) ?? 0) + 1);
    assert.ok(entry.speaker.trim().length > 2);
    assert.ok(entry.voiceProfile.pitch > 0 && entry.voiceProfile.rate > 0);
    assert.ok(entry.coverImage.startsWith('/assets/game/journal/'));
    assert.equal(
      fs.existsSync(path.join(process.cwd(), 'public', entry.coverImage)),
      true,
      `Missing cover image on disk: ${entry.coverImage}`
    );
    assert.ok(entry.panels.length >= 2);
    if (entry.hasStudioAudio) {
      studioAudioChapters += 1;
    }
    for (const panel of entry.panels) {
      assert.equal(panelIds.has(panel.id), false, `Duplicate panel id: ${panel.id}`);
      panelIds.add(panel.id);
      assert.ok(panel.image.startsWith('/assets/game/journal/'));
      assert.equal(
        fs.existsSync(path.join(process.cwd(), 'public', panel.image)),
        true,
        `Missing panel image on disk: ${panel.image}`
      );
      if (entry.hasStudioAudio) {
        assert.ok(panel.audioSrc?.startsWith('/assets/game/journal/audio/'));
      }
      if (panel.audioSrc) {
        assert.ok(panel.audioSrc.startsWith('/assets/game/journal/audio/'));
        assert.equal(
          fs.existsSync(path.join(process.cwd(), 'public', panel.audioSrc)),
          true,
          `Missing audio clip on disk: ${panel.audioSrc}`
        );
        studioAudioClips += 1;
      }
      assert.ok(panel.caption.trim().length > 10);
      assert.ok(panel.sfxText.trim().length > 1);
      assert.ok(panel.fallbackMs >= 5000, `Unexpected short fallbackMs for ${panel.id}: ${panel.fallbackMs}`);
    }
  });

  const expectedActCounts: Record<number, number> = {
    1: 6,
    2: 6,
    3: 6,
    4: 6,
    5: 6,
    6: 7,
    7: 7,
    8: 6,
  };
  for (let act = 1; act <= 8; act++) {
    assert.equal(actCounts.get(act), expectedActCounts[act], `Act ${act} count mismatch`);
  }
  assert.equal(panelIds.size, 100);
  assert.equal(studioAudioChapters, 50);
  assert.equal(studioAudioClips, 100);
  assert.equal(JOURNAL_ENTRIES[27].id, 'note4_abyss');
  assert.equal(JOURNAL_ENTRIES[29].id, 'ch8_keeper_oath');
  assert.equal(JOURNAL_ENTRIES[30].id, 'ch31_throne_wakes');
  assert.equal(JOURNAL_ENTRIES[49].id, 'ch50_final_glass');
});

test('chapters unlock strictly in chronological order even when a later milestone is met early', () => {
  const base = createInitialGameState(true);
  assert.equal(isJournalEntryUnlocked('note1_survey', base), true);
  assert.equal(isJournalEntryUnlocked('note2_echo', base), false);

  // Crafting satisfies Chapter IV's own milestone, but Chapters II & III are still locked
  const craftedEarly = { ...base, craftedCount: 1 };
  const ch4Early = getJournalUnlockStatus('note3_forge', craftedEarly);
  assert.equal(ch4Early.milestoneMet, true);
  assert.equal(ch4Early.unlocked, false);
  assert.equal(ch4Early.blockedByChapter, 'CH II');

  // Meeting the Act V finale milestone early keeps CH XXX locked behind CH II
  const finaleEarly = { ...base, monsterEncounters: 3 };
  const ch30Early = getJournalUnlockStatus('ch8_keeper_oath', finaleEarly);
  assert.equal(ch30Early.milestoneMet, true);
  assert.equal(ch30Early.unlocked, false);
  assert.equal(ch30Early.blockedByChapter, 'CH II');

  // Breaking 3 unlocks Chapter II; later chapters are now blocked by Chapter III
  const ch2Unlocked = { ...craftedEarly, totalMaterialsBroken: 3 };
  assert.equal(isJournalEntryUnlocked('note2_echo', ch2Unlocked), true);
  assert.equal(getJournalUnlockStatus('note3_forge', ch2Unlocked).blockedByChapter, 'CH III');

  // Breaking 5 unlocks Chapter III, which immediately unlocks Chapter IV (since craftedCount === 1)
  const ch3Unlocked = { ...ch2Unlocked, totalMaterialsBroken: 5 };
  assert.equal(isJournalEntryUnlocked('ch3_chalk_wall', ch3Unlocked), true);
  assert.equal(isJournalEntryUnlocked('note3_forge', ch3Unlocked), true);
  assert.equal(isJournalEntryUnlocked('ch5_frozen_choir', ch3Unlocked), false);

  // Breaking 420 unlocks through CH XXX, while CH XXXI+ stay locked
  const midMaxed = { ...base, totalMaterialsBroken: 420 };
  assert.equal(isJournalEntryUnlocked('ch8_keeper_oath', midMaxed), true);
  assert.equal(isJournalEntryUnlocked('ch31_throne_wakes', midMaxed), false);
  assert.equal(isJournalEntryUnlocked('ch50_final_glass', midMaxed), false);

  // Full progression unlocks all 50 chapters in sequence
  const maxed = { ...base, totalMaterialsBroken: 920 };
  for (const entry of JOURNAL_ENTRIES) {
    assert.equal(isJournalEntryUnlocked(entry.id, maxed), true, `${entry.code} should unlock`);
  }
});
