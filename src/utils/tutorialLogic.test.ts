import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './storage';
import {
  TUTORIAL_STEPS,
  countTotalUpgrades,
  createTutorialBaseline,
  evaluateTutorialAdvance,
  resolveEffectiveSpotlight,
  shouldAutoStartTutorial,
} from './tutorialLogic';

test('shouldAutoStartTutorial runs automatically for fresh saves unless autostart=1', () => {
  const fresh = createInitialGameState(false);
  assert.equal(shouldAutoStartTutorial(fresh, ''), true);
  assert.equal(shouldAutoStartTutorial(fresh, '?autostart=1'), false);
  assert.equal(shouldAutoStartTutorial(fresh, '?autostart=1&tutorial=1'), true);

  const veteran = { ...fresh, totalTaps: 25, tutorialCompleted: true };
  assert.equal(shouldAutoStartTutorial(veteran, ''), false);
  assert.equal(shouldAutoStartTutorial(veteran, '?tutorial=1'), true);
});

test('evaluateTutorialAdvance walks through all 14 interactive tutorial steps cleanly', () => {
  let stepIndex = 0;
  let telemetry = {
    totalTaps: 0,
    totalWeakSpotHits: 0,
    totalMaterialsBroken: 0,
    totalUpgradesBought: 0,
    activeDrawer: null as null | 'arsenal' | 'forge' | 'zones' | 'vault' | 'quests',
    arsenalTab: 'weapons' as 'weapons' | 'upgrades' | 'items',
    forgeTab: 'blueprints' as 'blueprints' | 'experiment',
    vaultTab: 'trophies' as 'trophies' | 'achievements' | 'inventory' | 'journal',
  };
  let baseline = createTutorialBaseline(telemetry);

  // Step 0 -> 1: 3 strikes
  let res = evaluateTutorialAdvance(stepIndex, baseline, { ...telemetry, totalTaps: 2 });
  assert.equal(res.advanced, false);
  telemetry = { ...telemetry, totalTaps: 3 };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.advanced, true);
  assert.equal(res.nextStepIndex, 1);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 1 -> 2: weak spot
  telemetry = { ...telemetry, totalWeakSpotHits: 1 };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 2);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 2 -> 3: break vein
  telemetry = { ...telemetry, totalMaterialsBroken: 1 };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 3);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 3 -> 4: open arsenal
  telemetry = { ...telemetry, activeDrawer: 'arsenal' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 4);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 4 -> 5: switch to upgrades tab
  telemetry = { ...telemetry, arsenalTab: 'upgrades' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 5);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 5 -> 6: buy upgrade
  telemetry = { ...telemetry, totalUpgradesBought: 1 };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 6);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 6 -> 7: switch to items tab
  telemetry = { ...telemetry, arsenalTab: 'items' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 7);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 7 -> 8: open forge
  telemetry = { ...telemetry, activeDrawer: 'forge' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 8);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 8 -> 9: switch to experiment anvil
  telemetry = { ...telemetry, forgeTab: 'experiment' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 9);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 9 -> 10: back to blueprints
  telemetry = { ...telemetry, forgeTab: 'blueprints' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 10);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 10 -> 11: back to mine (drawer closed)
  telemetry = { ...telemetry, activeDrawer: null };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 11);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 11 -> 12: open mining realms (zones)
  telemetry = { ...telemetry, activeDrawer: 'zones' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 12);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 12 -> 13: open vault
  telemetry = { ...telemetry, activeDrawer: 'vault' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.nextStepIndex, 13);
  stepIndex = res.nextStepIndex;
  baseline = res.nextBaseline;

  // Step 13 -> finished: open journal tab
  telemetry = { ...telemetry, vaultTab: 'journal' };
  res = evaluateTutorialAdvance(stepIndex, baseline, telemetry);
  assert.equal(res.advanced, true);
  assert.equal(res.finished, true);
  assert.equal(stepIndex, TUTORIAL_STEPS.length - 1);
  assert.equal(TUTORIAL_STEPS.length, 14);
});

test('resolveEffectiveSpotlight recovers gracefully when player closes a drawer mid-step', () => {
  const buyStep = TUTORIAL_STEPS.find((s) => s.id === 'buy_upgrade')!;
  assert.equal(
    resolveEffectiveSpotlight(buyStep, {
      activeDrawer: null,
      arsenalTab: 'weapons',
      forgeTab: 'blueprints',
    }).target,
    'nav_arsenal'
  );
  assert.equal(
    resolveEffectiveSpotlight(buyStep, {
      activeDrawer: 'arsenal',
      arsenalTab: 'weapons',
      forgeTab: 'blueprints',
    }).target,
    'arsenal_upgrades_tab'
  );
  assert.equal(
    resolveEffectiveSpotlight(buyStep, {
      activeDrawer: 'arsenal',
      arsenalTab: 'upgrades',
      forgeTab: 'blueprints',
    }).target,
    'buy_upgrade_btn'
  );

  const journalStep = TUTORIAL_STEPS.find((s) => s.id === 'open_journal_tab')!;
  assert.equal(
    resolveEffectiveSpotlight(journalStep, {
      activeDrawer: null,
      arsenalTab: 'weapons',
      forgeTab: 'blueprints',
    }).target,
    'nav_vault'
  );
  assert.equal(
    resolveEffectiveSpotlight(journalStep, {
      activeDrawer: 'vault',
      arsenalTab: 'weapons',
      forgeTab: 'blueprints',
    }).target,
    'vault_journal_tab'
  );
  assert.equal(countTotalUpgrades(createInitialGameState(false).upgrades), 0);
});
