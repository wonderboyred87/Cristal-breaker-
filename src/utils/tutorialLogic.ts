import { ArsenalTab, DrawerCategory, GameState, VaultTab } from '../types/game';

export type TutorialStepId =
  | 'strike_node'
  | 'hit_weak_spot'
  | 'break_vein'
  | 'open_arsenal'
  | 'open_upgrades_tab'
  | 'buy_upgrade'
  | 'open_items_tab'
  | 'open_forge'
  | 'forge_experiment'
  | 'forge_back_blueprints'
  | 'forge_back_mine'
  | 'open_zones'
  | 'open_vault'
  | 'open_journal_tab';

export type TutorialTargetId =
  | 'rock'
  | 'weak_spot'
  | 'sound'
  | 'nav_arsenal'
  | 'arsenal_upgrades_tab'
  | 'buy_upgrade_btn'
  | 'arsenal_items_tab'
  | 'nav_forge'
  | 'forge_experiment_tab'
  | 'forge_back_blueprints'
  | 'forge_back_mine'
  | 'nav_zones'
  | 'nav_vault'
  | 'vault_journal_tab';

export interface TutorialStepDef {
  id: TutorialStepId;
  title: string;
  instruction: string;
  targetHint: string;
  pointerLabel: string;
  targetCount: number;
  highlightTarget: TutorialTargetId;
  navHighlight?: DrawerCategory | 'sound' | null;
}

export interface TutorialBaseline {
  taps: number;
  weakHits: number;
  broken: number;
  upgradesBought: number;
}

export interface TutorialTelemetry {
  totalTaps: number;
  totalWeakSpotHits: number;
  totalMaterialsBroken: number;
  totalUpgradesBought: number;
  activeDrawer: DrawerCategory | null;
  arsenalTab: ArsenalTab;
  forgeTab: 'blueprints' | 'experiment';
  vaultTab: VaultTab;
}

export const TUTORIAL_REWARD_POINTS = 75;
export const TUTORIAL_REWARD_SHARDS = 5;

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'strike_node',
    title: 'Strike the Stone Vein',
    instruction:
      'Tap or hold on the glowing rock vein in the center to swing your pickaxe and chip away its HP.',
    targetHint: 'Tap the vein 3 times',
    pointerLabel: 'Tap Vein!',
    targetCount: 3,
    highlightTarget: 'rock',
  },
  {
    id: 'hit_weak_spot',
    title: 'Aim for Glowing Weak Spots',
    instruction:
      'Tap the pulsing blue target ring directly on the boulder for 2.6x armor-piercing damage and less noise!',
    targetHint: 'Hit 1 weak spot',
    pointerLabel: 'Hit Target!',
    targetCount: 1,
    highlightTarget: 'weak_spot',
  },
  {
    id: 'break_vein',
    title: 'Shatter Vein & Watch Sound',
    instruction:
      'Break the vein to loot Shards & Ores. Watch the Sound meter below—pause swinging if echoes spike!',
    targetHint: 'Break 1 vein',
    pointerLabel: 'Finish Vein!',
    targetCount: 1,
    highlightTarget: 'rock',
    navHighlight: 'sound',
  },
  {
    id: 'open_arsenal',
    title: 'Open the Arsenal',
    instruction:
      'Tap Arsenal in the bottom dock to unlock stronger pickaxes, permanent upgrades, and noise-reducing gear.',
    targetHint: 'Tap Arsenal below',
    pointerLabel: 'Open Arsenal',
    targetCount: 1,
    highlightTarget: 'nav_arsenal',
    navHighlight: 'arsenal',
  },
  {
    id: 'open_upgrades_tab',
    title: 'Switch to Miner Upgrades',
    instruction:
      'Tap Upgrades at the top of the Arsenal drawer to boost your permanent mining power and luck.',
    targetHint: 'Tap Upgrades tab',
    pointerLabel: 'Tap Upgrades',
    targetCount: 1,
    highlightTarget: 'arsenal_upgrades_tab',
  },
  {
    id: 'buy_upgrade',
    title: 'Buy Your First Upgrade',
    instruction:
      'Tap the Upgrade button on Mining Power to permanently hit harder on every strike!',
    targetHint: 'Buy 1 Upgrade',
    pointerLabel: 'Upgrade Here!',
    targetCount: 1,
    highlightTarget: 'buy_upgrade_btn',
  },
  {
    id: 'open_items_tab',
    title: 'Browse Supply Items & Padding',
    instruction:
      'Tap Items to see Velvet Padding, Echo Silence Tonic, and Chrono Sandglass that reduce noise and wait time.',
    targetHint: 'Tap Items tab',
    pointerLabel: 'View Items',
    targetCount: 1,
    highlightTarget: 'arsenal_items_tab',
  },
  {
    id: 'open_forge',
    title: 'Visit the Crystal Forge',
    instruction:
      'Tap Forge in the bottom dock to smelt rare ores into mythic pickaxes and permanent relics.',
    targetHint: 'Tap Forge below',
    pointerLabel: 'Open Forge',
    targetCount: 1,
    highlightTarget: 'nav_forge',
    navHighlight: 'forge',
  },
  {
    id: 'forge_experiment',
    title: 'Open the Experiment Anvil',
    instruction:
      'Tap Experiment Anvil to test 3-material combinations and uncover secret Forge blueprints.',
    targetHint: 'Tap Experiment Anvil',
    pointerLabel: 'Try Anvil',
    targetCount: 1,
    highlightTarget: 'forge_experiment_tab',
  },
  {
    id: 'forge_back_blueprints',
    title: 'Step Back to Blueprints',
    instruction:
      'Tap Back to Blueprints to switch straight back to your discovered Forge recipes.',
    targetHint: 'Tap Back to Blueprints',
    pointerLabel: 'Go Back',
    targetCount: 1,
    highlightTarget: 'forge_back_blueprints',
  },
  {
    id: 'forge_back_mine',
    title: 'Return to the Mine',
    instruction:
      'Tap Back to Mine in the Forge header anytime you want to step straight back to mining.',
    targetHint: 'Tap Back to Mine',
    pointerLabel: 'Back to Mine',
    targetCount: 1,
    highlightTarget: 'forge_back_mine',
  },
  {
    id: 'open_zones',
    title: 'Explore Mining Realms',
    instruction:
      'Tap Realms below to travel deeper as you grow. Stronger Crystals & Cores only spawn in matching realms: Rare in Zones 1–2, Epic in 3–4, Legendary in 5–6, Mythic in 7–8, and Secret Cores in 9–10.',
    targetHint: 'Tap Realms below',
    pointerLabel: 'Open Realms',
    targetCount: 1,
    highlightTarget: 'nav_zones',
    navHighlight: 'zones',
  },
  {
    id: 'open_vault',
    title: 'Check Your Vault & Goals',
    instruction:
      'Tap Vault below to inspect your 61-vein Museum, claim Milestone Goals, manage your Bag, and read the Expedition Journal.',
    targetHint: 'Tap Vault below',
    pointerLabel: 'Open Vault',
    targetCount: 1,
    highlightTarget: 'nav_vault',
    navHighlight: 'vault',
  },
  {
    id: 'open_journal_tab',
    title: 'Watch Journal Flashbacks',
    instruction:
      'Tap Journal at the top of the Vault to unlock 50 voiced dark-comic chapters in order. Played entries stay marked Watched so you can track or replay any chapter.',
    targetHint: 'Tap Journal tab',
    pointerLabel: 'Open Journal',
    targetCount: 1,
    highlightTarget: 'vault_journal_tab',
  },
];

export function countTotalUpgrades(upgrades: GameState['upgrades']): number {
  return Object.values(upgrades).reduce((sum, lv) => sum + (Number(lv) || 0), 0);
}

export function createTutorialBaseline(
  telemetry: Pick<
    TutorialTelemetry,
    'totalTaps' | 'totalWeakSpotHits' | 'totalMaterialsBroken' | 'totalUpgradesBought'
  >
): TutorialBaseline {
  return {
    taps: telemetry.totalTaps,
    weakHits: telemetry.totalWeakSpotHits,
    broken: telemetry.totalMaterialsBroken,
    upgradesBought: telemetry.totalUpgradesBought,
  };
}

export function resolveEffectiveSpotlight(
  step: TutorialStepDef,
  telemetry: Pick<TutorialTelemetry, 'activeDrawer' | 'arsenalTab' | 'forgeTab'>
): { target: TutorialTargetId; label: string } {
  switch (step.id) {
    case 'open_upgrades_tab':
      if (telemetry.activeDrawer !== 'arsenal') {
        return { target: 'nav_arsenal', label: 'Open Arsenal' };
      }
      return { target: 'arsenal_upgrades_tab', label: step.pointerLabel };
    case 'buy_upgrade':
      if (telemetry.activeDrawer !== 'arsenal') {
        return { target: 'nav_arsenal', label: 'Open Arsenal' };
      }
      if (telemetry.arsenalTab !== 'upgrades') {
        return { target: 'arsenal_upgrades_tab', label: 'Tap Upgrades' };
      }
      return { target: 'buy_upgrade_btn', label: step.pointerLabel };
    case 'open_items_tab':
      if (telemetry.activeDrawer !== 'arsenal') {
        return { target: 'nav_arsenal', label: 'Open Arsenal' };
      }
      return { target: 'arsenal_items_tab', label: step.pointerLabel };
    case 'forge_experiment':
      if (telemetry.activeDrawer !== 'forge') {
        return { target: 'nav_forge', label: 'Open Forge' };
      }
      return { target: 'forge_experiment_tab', label: step.pointerLabel };
    case 'forge_back_blueprints':
      if (telemetry.activeDrawer !== 'forge') {
        return { target: 'nav_forge', label: 'Open Forge' };
      }
      if (telemetry.forgeTab !== 'experiment') {
        return { target: 'forge_experiment_tab', label: 'Try Anvil' };
      }
      return { target: 'forge_back_blueprints', label: step.pointerLabel };
    case 'forge_back_mine':
      if (telemetry.activeDrawer !== 'forge') {
        return { target: 'nav_forge', label: 'Open Forge' };
      }
      return { target: 'forge_back_mine', label: step.pointerLabel };
    case 'open_journal_tab':
      if (telemetry.activeDrawer !== 'vault') {
        return { target: 'nav_vault', label: 'Open Vault' };
      }
      return { target: 'vault_journal_tab', label: step.pointerLabel };
    default:
      return { target: step.highlightTarget, label: step.pointerLabel };
  }
}

export function getTutorialStepProgress(
  stepId: TutorialStepId,
  baseline: TutorialBaseline,
  telemetry: TutorialTelemetry
): { current: number; target: number; completed: boolean } {
  switch (stepId) {
    case 'strike_node': {
      const cur = Math.min(3, Math.max(0, telemetry.totalTaps - baseline.taps));
      return { current: cur, target: 3, completed: cur >= 3 };
    }
    case 'hit_weak_spot': {
      const cur = Math.min(1, Math.max(0, telemetry.totalWeakSpotHits - baseline.weakHits));
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'break_vein': {
      const cur = Math.min(1, Math.max(0, telemetry.totalMaterialsBroken - baseline.broken));
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'open_arsenal': {
      const cur = telemetry.activeDrawer === 'arsenal' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'open_upgrades_tab': {
      const cur =
        telemetry.activeDrawer === 'arsenal' && telemetry.arsenalTab === 'upgrades' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'buy_upgrade': {
      const cur = Math.min(1, Math.max(0, telemetry.totalUpgradesBought - baseline.upgradesBought));
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'open_items_tab': {
      const cur =
        telemetry.activeDrawer === 'arsenal' && telemetry.arsenalTab === 'items' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'open_forge': {
      const cur = telemetry.activeDrawer === 'forge' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'forge_experiment': {
      const cur =
        telemetry.activeDrawer === 'forge' && telemetry.forgeTab === 'experiment' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'forge_back_blueprints': {
      const cur =
        telemetry.activeDrawer === 'forge' && telemetry.forgeTab === 'blueprints' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'forge_back_mine': {
      const cur = telemetry.activeDrawer === null ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'open_zones': {
      const cur = telemetry.activeDrawer === 'zones' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'open_vault': {
      const cur = telemetry.activeDrawer === 'vault' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
    case 'open_journal_tab': {
      const cur =
        telemetry.activeDrawer === 'vault' && telemetry.vaultTab === 'journal' ? 1 : 0;
      return { current: cur, target: 1, completed: cur >= 1 };
    }
  }
}

export function evaluateTutorialAdvance(
  stepIndex: number,
  baseline: TutorialBaseline,
  telemetry: TutorialTelemetry
): {
  advanced: boolean;
  finished: boolean;
  nextStepIndex: number;
  nextBaseline: TutorialBaseline;
} {
  const step = TUTORIAL_STEPS[stepIndex];
  if (!step) {
    return {
      advanced: false,
      finished: true,
      nextStepIndex: stepIndex,
      nextBaseline: baseline,
    };
  }

  const prog = getTutorialStepProgress(step.id, baseline, telemetry);
  if (!prog.completed) {
    return {
      advanced: false,
      finished: false,
      nextStepIndex: stepIndex,
      nextBaseline: baseline,
    };
  }

  const isLast = stepIndex >= TUTORIAL_STEPS.length - 1;
  return {
    advanced: true,
    finished: isLast,
    nextStepIndex: isLast ? stepIndex : stepIndex + 1,
    nextBaseline: createTutorialBaseline(telemetry),
  };
}

export function shouldAutoStartTutorial(state: GameState, search: string): boolean {
  const params = new URLSearchParams(search);
  if (params.get('tutorial') === '1') return true;
  if (params.get('autostart') === '1') return false;
  return !state.tutorialCompleted && state.totalTaps === 0;
}
