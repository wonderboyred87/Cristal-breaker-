import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArsenalTab,
  DifficultyMode,
  DrawerCategory,
  EndingId,
  FloatingText,
  ForgeRecipeDef,
  GameSettings,
  GameState,
  ImpactVfx,
  ItemId,
  JumpScareReason,
  MaterialFamily,
  SecretWallChoice,
  SecretWallEvent,
  ShardPickup,
  UpgradeKey,
  VaultTab,
} from './types/game';
import { MATERIAL_BY_ID, MATERIALS } from './data/materials';
import { ENVIRONMENT_BY_ID } from './data/environments';
import { WEAPON_BY_ID } from './data/weapons';
import { UPGRADES } from './data/upgrades';
import { ITEM_BY_ID } from './data/items';
import { FORGE_RECIPES, RECIPE_BY_ID } from './data/recipes';
import { ACHIEVEMENTS } from './data/achievements';
import {
  formatNum,
  getAchievementProgress,
  getActiveQuest,
  getMaterialArmorPct,
  getPlayerStats,
  getScaledMaterialHp,
  getUpgradeCost,
  getWeaponUpgradeCost,
  pickMaterialForEnvironment,
  RARITY_RANK,
} from './utils/format';
import {
  applyItemActivation,
  computeEffectiveBuffs,
  computeStrikeNoiseGain,
  getDifficultyProfile,
  getUnannouncedCompletedAchievements,
  isMenuBlockingArena,
  rollItemDropForVein,
  shouldBlockArenaAction,
} from './utils/gameLogic';
import { QUESTS } from './data/quests';
import { soundEngine } from './utils/audio';
import {
  clearGameSave,
  hasSavedProgress,
  loadGameState,
  saveGameState,
} from './utils/storage';
import { TitleMenu } from './components/TitleMenu';
import { TopHud } from './components/TopHud';
import { BottomNav } from './components/BottomNav';
import { DrawerContainer } from './components/DrawerContainer';
import { HorrorThreatState, MiningArena } from './components/MiningArena';
import { WeaponShop } from './components/WeaponShop';
import { UpgradesPanel } from './components/UpgradesPanel';
import { ItemsShop } from './components/ItemsShop';
import { CrystalForge } from './components/CrystalForge';
import { TrophyRoom } from './components/TrophyRoom';
import { AchievementsPanel } from './components/AchievementsPanel';
import { EnvironmentsPanel } from './components/EnvironmentsPanel';
import { InventoryPanel } from './components/InventoryPanel';
import { PauseSettingsModal } from './components/PauseSettingsModal';
import { QuestsPanel } from './components/QuestModal';
import { DiscoveryToast, ToastNotification } from './components/DiscoveryToast';
import { JumpScareEvent, JumpScareOverlay } from './components/JumpScareOverlay';
import { InteractiveTutorial } from './components/InteractiveTutorial';
import { AnimeOpeningModal } from './components/AnimeOpeningModal';
import { EndingCinematicModal } from './components/EndingCinematicModal';
import { SecretWallModal } from './components/SecretWallModal';
import { JournalPanel } from './components/JournalPanel';
import { ComicFlashbackModal } from './components/ComicFlashbackModal';
import { NewGameDifficultyModal } from './components/NewGameDifficultyModal';
import { evaluateEnding, getPreferredEndingId, parseEndingQueryParam } from './data/endings';
import {
  computeSecretWallRewards,
  createSecretWallEvent,
  shouldSpawnSecretWall,
} from './utils/secretWallLogic';
import { JournalEntryDef } from './data/journalEntries';
import { ITEM_EFFECT_DEFS } from './data/itemEffects';
import { ActiveItemEffect, ItemUseEffectOverlay } from './components/ItemUseEffectOverlay';
import { HorrorMonsterDef, pickMonsterForEnvironment } from './data/monsters';
import {
  TUTORIAL_REWARD_POINTS,
  TUTORIAL_REWARD_SHARDS,
  TUTORIAL_STEPS,
  TutorialBaseline,
  countTotalUpgrades,
  createTutorialBaseline,
  evaluateTutorialAdvance,
  shouldAutoStartTutorial,
} from './utils/tutorialLogic';

export default function App() {
  const [state, setState] = useState<GameState>(() => {
    const loaded = loadGameState();
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      return { ...loaded, started: true };
    }
    return loaded;
  });
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedProgress());
  const [activeDrawer, setActiveDrawer] = useState<DrawerCategory | null>(null);
  const [forgeBackDrawer, setForgeBackDrawer] = useState<DrawerCategory | null>(null);
  const [arsenalTab, setArsenalTab] = useState<ArsenalTab>('weapons');
  const [forgeTab, setForgeTab] = useState<'blueprints' | 'experiment'>('blueprints');
  const [vaultTab, setVaultTab] = useState<VaultTab>('trophies');
  const [pauseOpen, setPauseOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('intro') === '1';
  });
  const introStartsGameRef = useRef(false);
  const [activeFlashback, setActiveFlashback] = useState<JournalEntryDef | null>(null);
  const [activeItemEffects, setActiveItemEffects] = useState<ActiveItemEffect[]>([]);
  const [itemEffectEvent, setItemEffectEvent] = useState<{ itemId: ItemId; nonce: number } | null>(null);
  const itemEffectNonceRef = useRef(0);
  const itemEffectTimersRef = useRef<number[]>([]);
  const [activeEndingId, setActiveEndingId] = useState<EndingId | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseEndingQueryParam(window.location.search);
  });
  const endingOpen = activeEndingId !== null;
  const [secretWall, setSecretWall] = useState<SecretWallEvent | null>(null);
  const [secretWallModalOpen, setSecretWallModalOpen] = useState(false);
  const secretWallRef = useRef<SecretWallEvent | null>(null);
  secretWallRef.current = secretWall;
  const secretWallModalOpenRef = useRef(false);
  secretWallModalOpenRef.current = secretWallModalOpen;
  const veinsSinceLastWallRef = useRef(0);
  const secretWallIdRef = useRef(1);
  const [difficultyPickerMode, setDifficultyPickerMode] = useState<'fresh' | 'reset' | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [tutorialActive, setTutorialActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const loaded = loadGameState();
    const withStart =
      new URLSearchParams(window.location.search).get('autostart') === '1'
        ? { ...loaded, started: true }
        : loaded;
    return shouldAutoStartTutorial(withStart, window.location.search);
  });
  const [tutorialJustCompleted, setTutorialJustCompleted] = useState(false);
  const [tutorialStepIndex, setTutorialStepIndex] = useState(0);
  const [tutorialStipendNotice, setTutorialStipendNotice] = useState(false);
  const tutorialStipendGrantedRef = useRef(false);
  const [tutorialBaseline, setTutorialBaseline] = useState<TutorialBaseline>(() =>
    createTutorialBaseline({
      totalTaps: state.totalTaps,
      totalWeakSpotHits: state.totalWeakSpotHits,
      totalMaterialsBroken: state.totalMaterialsBroken,
      totalUpgradesBought: countTotalUpgrades(state.upgrades),
    })
  );

  const currentEnv =
    ENVIRONMENT_BY_ID[state.currentEnvironmentId] ?? ENVIRONMENT_BY_ID['cavern'];
  const currentMaterial =
    MATERIAL_BY_ID[state.currentMaterialId] ?? MATERIAL_BY_ID['limestone'];
  const equippedWeapon =
    WEAPON_BY_ID[state.equippedWeaponId] ?? WEAPON_BY_ID['wooden_pickaxe'];

  const difficulty = state.settings.difficulty ?? 'hard';
  const diffProfile = useMemo(() => getDifficultyProfile(difficulty), [difficulty]);

  const [isBossVein, setIsBossVein] = useState(false);
  const [bossExpiresAt, setBossExpiresAt] = useState<number | null>(null);
  const [bossSecondsLeft, setBossSecondsLeft] = useState(0);

  const maxHp = useMemo(
    () => getScaledMaterialHp(currentMaterial, currentEnv, isBossVein, difficulty),
    [currentMaterial, currentEnv, isBossVein, difficulty]
  );

  const armorPct = useMemo(
    () => getMaterialArmorPct(currentMaterial, currentEnv, isBossVein, difficulty),
    [currentMaterial, currentEnv, isBossVein, difficulty]
  );

  const [nodeHp, setNodeHp] = useState<number>(() =>
    getScaledMaterialHp(currentMaterial, currentEnv, false, difficulty)
  );
  const nodeHpRef = useRef<number>(nodeHp);
  const [isBreaking, setIsBreaking] = useState(false);
  const [hitNonce, setHitNonce] = useState(0);
  const [lastHitCrit, setLastHitCrit] = useState(false);
  const [lastHitWeakSpot, setLastHitWeakSpot] = useState(false);
  const [comboCount, setComboCount] = useState(0);

  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [pickups, setPickups] = useState<ShardPickup[]>([]);
  const [vfxList, setVfxList] = useState<ImpactVfx[]>([]);
  const [toastQueue, setToastQueue] = useState<ToastNotification[]>([]);

  const nextFxId = useRef(1);
  const breakingLockRef = useRef(false);
  const lastHitTimeRef = useRef(0);
  const toastTimersRef = useRef<Map<number, number>>(new Map());
  const breakTimeoutRef = useRef<number | null>(null);
  const comboTimeoutRef = useRef<number | null>(null);
  const pickupsRef = useRef<ShardPickup[]>([]);
  pickupsRef.current = pickups;
  const [nodeNonce, setNodeNonce] = useState(0);

  // Horror Threat & Rest Period State
  const [horrorState, setHorrorState] = useState<HorrorThreatState>({
    noiseLevel: 0,
    monsterProximity: 0,
    activeMonster: null,
    phase: 'calm',
    restSecondsLeft: 0,
    restTotalSeconds: 15,
  });
  const horrorRef = useRef<HorrorThreatState>(horrorState);
  horrorRef.current = horrorState;
  const ambushHitsLeftRef = useRef<number | null>(null);
  const restExpiresAtRef = useRef<number>(0);
  const restGraceUntilRef = useRef<number>(0);
  const lastHeartbeatRef = useRef<number>(0);
  const lastMonsterIdRef = useRef<string | undefined>(undefined);
  const recentSkipTimesRef = useRef<number[]>([]);
  const [jumpScareEvent, setJumpScareEvent] = useState<JumpScareEvent | null>(null);
  const jumpScareOpenRef = useRef(false);
  jumpScareOpenRef.current = jumpScareEvent !== null;

  const isMenuOpen =
    introOpen ||
    endingOpen ||
    secretWallModalOpen ||
    activeFlashback !== null ||
    isMenuBlockingArena(activeDrawer, pauseOpen, state.started);
  const menuOpenRef = useRef(isMenuOpen);
  menuOpenRef.current = isMenuOpen;
  const activeDrawerRef = useRef<DrawerCategory | null>(activeDrawer);
  activeDrawerRef.current = activeDrawer;
  const pauseOpenRef = useRef(pauseOpen);
  pauseOpenRef.current = pauseOpen;
  const menuCloseGraceUntilRef = useRef(0);
  const prevOverlayOpenRef = useRef(activeDrawer !== null || pauseOpen);
  const bossPausedAtRef = useRef<number | null>(null);

  useEffect(() => {
    const overlayOpen = activeDrawer !== null || pauseOpen;
    if (prevOverlayOpenRef.current && !overlayOpen) {
      menuCloseGraceUntilRef.current = Date.now() + 180;
    }
    prevOverlayOpenRef.current = overlayOpen;
    setNowMs(Date.now());
  }, [activeDrawer, pauseOpen]);

  useEffect(() => {
    document.body.dataset.state = !state.started
      ? 'title'
      : pauseOpen
      ? 'paused'
      : 'playing';
  }, [state.started, pauseOpen]);

  const hasLiveTimedBuff = useMemo(
    () => Object.values(state.activeBuffs ?? {}).some((exp) => (exp ?? 0) > nowMs),
    [state.activeBuffs, nowMs]
  );

  useEffect(() => {
    if (!hasLiveTimedBuff && horrorState.phase !== 'resting') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 450);
    return () => window.clearInterval(id);
  }, [hasLiveTimedBuff, horrorState.phase]);

  const stats = useMemo(() => getPlayerStats(state, nowMs), [state, nowMs]);
  const activeQuestInfo = useMemo(() => getActiveQuest(state), [state]);
  const questReady = activeQuestInfo.progress >= activeQuestInfo.quest.target;
  const prevQuestReadyRef = useRef(questReady);

  // Clean up any pending toast & item-effect timers on unmount
  useEffect(() => {
    const timers = toastTimersRef.current;
    const fxTimers = itemEffectTimersRef;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
      fxTimers.current.forEach((timerId) => window.clearTimeout(timerId));
      fxTimers.current = [];
    };
  }, []);

  const dismissToast = useCallback((id: number) => {
    const t = toastTimersRef.current.get(id);
    if (t) {
      window.clearTimeout(t);
      toastTimersRef.current.delete(id);
    }
    setToastQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((next: Omit<ToastNotification, 'id'>, durationMs = 4200) => {
    const id = Date.now() + Math.random();
    setToastQueue((prev) => {
      const kept = prev.slice(-1);
      // Clear timer for evicted notification if any
      prev.slice(0, -1).forEach((dropped) => {
        const oldTimer = toastTimersRef.current.get(dropped.id);
        if (oldTimer) {
          window.clearTimeout(oldTimer);
          toastTimersRef.current.delete(dropped.id);
        }
      });
      return [...kept, { ...next, id }];
    });
    const timer = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToastQueue((prev) => prev.filter((item) => item.id !== id));
    }, durationMs);
    toastTimersRef.current.set(id, timer);
  }, []);

  // Announce when a Quest becomes ready to claim
  useEffect(() => {
    if (questReady && !prevQuestReadyRef.current && state.started) {
      showToast({
        kicker: 'Quest Ready!',
        title: activeQuestInfo.quest.title,
        subtitle: 'Tap here or Quests below to claim your reward',
        image: '/assets/game/ui/npc_flint.jpg',
        tone: 'quest',
        actionDrawer: 'quests',
      });
    }
    prevQuestReadyRef.current = questReady;
  }, [questReady, activeQuestInfo.quest.title, state.started, showToast]);

  // Persist save with debounce to eliminate per-tap JSON serialization lag
  const latestStateRef = useRef<GameState>(state);
  latestStateRef.current = state;

  useEffect(() => {
    setHasSave(state.totalTaps > 0 || state.totalMaterialsBroken > 0);
    const saveTimer = window.setTimeout(() => {
      saveGameState(latestStateRef.current);
    }, 450);
    return () => window.clearTimeout(saveTimer);
  }, [state]);

  useEffect(() => {
    const flushSave = () => saveGameState(latestStateRef.current);
    window.addEventListener('pagehide', flushSave);
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.removeEventListener('pagehide', flushSave);
      window.removeEventListener('beforeunload', flushSave);
      flushSave();
    };
  }, []);

  useEffect(() => {
    void soundEngine.ensureJumpScarePoolLoaded();
  }, []);

  // Sync music state and active realm soundtrack
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.musicTrack = state.settings.musicEnabled
        ? state.currentEnvironmentId
        : 'muted';
    }
    if (state.started && !introOpen && !endingOpen && !activeFlashback) {
      soundEngine.syncMusic(state.settings, state.currentEnvironmentId);
    } else {
      soundEngine.stopMusic();
    }
  }, [state.started, state.settings, state.currentEnvironmentId, introOpen, endingOpen, activeFlashback]);

  const triggerJumpScare = useCallback(
    (monster: HorrorMonsterDef, reason: JumpScareReason) => {
      if (jumpScareOpenRef.current || menuOpenRef.current) return;

      const live = latestStateRef.current;
      if (live.wardArmed) {
        lastMonsterIdRef.current = monster.id;
        ambushHitsLeftRef.current = null;
        recentSkipTimesRef.current = [];
        soundEngine.playRestClear(live.settings);
        soundEngine.setHorrorTension(0);
        const calmed: HorrorThreatState = {
          noiseLevel: 0,
          monsterProximity: 0,
          activeMonster: null,
          phase: 'calm',
          restSecondsLeft: 0,
          restTotalSeconds: 15,
        };
        horrorRef.current = calmed;
        setHorrorState(calmed);
        setState((prev) => ({
          ...prev,
          wardArmed: false,
          wardsTriggered: (prev.wardsTriggered ?? 0) + 1,
        }));
        showToast({
          kicker: 'Aegis Ward Triggered!',
          title: `Blocked ${monster.name}`,
          subtitle: 'Shadow Ward shattered to save all loot and prevent Rest!',
          image: '/assets/game/items/guardian_ward.png',
          tone: 'info',
        });
        return;
      }

      jumpScareOpenRef.current = true;
      lastMonsterIdRef.current = monster.id;
      ambushHitsLeftRef.current = null;
      recentSkipTimesRef.current = [];
      setPauseOpen(false);
      setActiveDrawer(null);
      toastTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      toastTimersRef.current.clear();
      setToastQueue([]);
      const soundDurationMs = soundEngine.playJumpScare(live.settings, 0.135);
      soundEngine.setHorrorTension(1);

      const liveProf = getDifficultyProfile(live.settings.difficulty ?? 'hard');
      const pointsLost = Math.min(live.points, Math.round(live.points * liveProf.pointsLossPct));
      const shardsLost = Math.min(
        live.shards,
        Math.max(live.shards >= 2 ? 1 : 0, Math.round(live.shards * liveProf.shardsLossPct))
      );
      const restSeconds =
        reason === 'cursed_crack' || reason === 'cursed_loot' || reason === 'reckless_skip'
          ? liveProf.cursedRestSec
          : liveProf.standardRestSec;

      const previewCaughtState: GameState = {
        ...live,
        points: Math.max(0, live.points - Math.min(live.points, pointsLost)),
        shards: Math.max(0, live.shards - Math.min(live.shards, shardsLost)),
        monsterEncounters: (live.monsterEncounters ?? 0) + 1,
        maxSingleScarePointsLost: Math.max(live.maxSingleScarePointsLost ?? 0, pointsLost),
        badCatchReasons: {
          ...(live.badCatchReasons ?? {}),
          [reason]: ((live.badCatchReasons ?? {})[reason] ?? 0) + 1,
        },
      };
      const unlockedOnCatch = getUnannouncedCompletedAchievements(ACHIEVEMENTS, previewCaughtState);
      const unlockedIds = unlockedOnCatch.map((a) => a.id);

      setPickups([]);
      setFloatingTexts([]);
      setVfxList([]);
      setComboCount(0);
      setState((prev) => ({
        ...prev,
        points: Math.max(0, prev.points - Math.min(prev.points, pointsLost)),
        shards: Math.max(0, prev.shards - Math.min(prev.shards, shardsLost)),
        monsterEncounters: (prev.monsterEncounters ?? 0) + 1,
        maxSingleScarePointsLost: Math.max(prev.maxSingleScarePointsLost ?? 0, pointsLost),
        badCatchReasons: {
          ...(prev.badCatchReasons ?? {}),
          [reason]: ((prev.badCatchReasons ?? {})[reason] ?? 0) + 1,
        },
        announcedAchievements:
          unlockedIds.length > 0
            ? Array.from(new Set([...(prev.announcedAchievements ?? []), ...unlockedIds]))
            : prev.announcedAchievements ?? [],
      }));

      setJumpScareEvent({
        monster,
        pointsLost,
        shardsLost,
        restSeconds,
        reason,
        soundDurationMs,
        unlockedTrophies: unlockedOnCatch,
      });
    },
    [showToast]
  );

  // Boss Overcharge countdown timer (pauses cleanly when any menu/drawer or pause dialog is open)
  useEffect(() => {
    if (!isBossVein || !bossExpiresAt) {
      bossPausedAtRef.current = null;
      setBossSecondsLeft(0);
      return;
    }

    if (!state.started || pauseOpen || activeDrawer !== null || jumpScareEvent) {
      if (bossPausedAtRef.current === null) {
        bossPausedAtRef.current = Date.now();
      }
      return;
    }

    if (bossPausedAtRef.current !== null) {
      const pausedDuration = Date.now() - bossPausedAtRef.current;
      bossPausedAtRef.current = null;
      if (pausedDuration > 0) {
        setBossExpiresAt((prev) => (prev ? prev + pausedDuration : prev));
        return;
      }
    }

    const tickBoss = () => {
      if (menuOpenRef.current || jumpScareOpenRef.current) return;
      const remMs = bossExpiresAt - Date.now();
      if (remMs <= 0) {
        const liveDiff = latestStateRef.current.settings.difficulty ?? 'hard';
        const bossMax = getScaledMaterialHp(currentMaterial, currentEnv, true, liveDiff);
        const stdMax = getScaledMaterialHp(currentMaterial, currentEnv, false, liveDiff);
        setIsBossVein(false);
        setBossExpiresAt(null);
        setBossSecondsLeft(0);
        const scaled = Math.max(1, Math.round((nodeHpRef.current / Math.max(1, bossMax)) * stdMax));
        nodeHpRef.current = scaled;
        setNodeHp(scaled);
        if (!jumpScareOpenRef.current && !menuOpenRef.current) {
          const guardian = pickMonsterForEnvironment(currentEnv.id, lastMonsterIdRef.current);
          triggerJumpScare(guardian, 'boss_timeout');
        }
      } else {
        setBossSecondsLeft(Math.ceil(remMs / 1000));
      }
    };
    tickBoss();
    const id = window.setInterval(tickBoss, 250);
    return () => window.clearInterval(id);
  }, [
    isBossVein,
    bossExpiresAt,
    state.started,
    pauseOpen,
    activeDrawer,
    jumpScareEvent,
    currentMaterial,
    currentEnv,
    triggerJumpScare,
  ]);

  // Horror Noise Decay, Monster Retreat & Rest Period Countdown
  useEffect(() => {
    if (!state.started || pauseOpen || jumpScareEvent) {
      soundEngine.setHorrorTension(0);
      return;
    }

    const tick = () => {
      const now = Date.now();
      const curr = horrorRef.current;

      if (curr.phase === 'resting') {
        const remMs = restExpiresAtRef.current - now;
        soundEngine.setHorrorTension(0.92);
        if (remMs <= 0) {
          soundEngine.playRestClear(state.settings);
          soundEngine.setHorrorTension(0);
          ambushHitsLeftRef.current = null;
          const cleared: HorrorThreatState = {
            noiseLevel: 0,
            monsterProximity: 0,
            activeMonster: null,
            phase: 'calm',
            restSecondsLeft: 0,
            restTotalSeconds: 15,
          };
          horrorRef.current = cleared;
          setHorrorState(cleared);
          setState((prev) => ({
            ...prev,
            restsSurvived: (prev.restsSurvived ?? 0) + 1,
          }));
          showToast({
            kicker: 'Tunnels Clear',
            title: 'Safe to Mine Again',
            subtitle: 'The prowler retreated into the deep dark',
            tone: 'info',
          });
          return;
        }

        const secs = Math.ceil(remMs / 1000);
        if (secs !== curr.restSecondsLeft) {
          const updated = { ...curr, restSecondsLeft: secs };
          horrorRef.current = updated;
          setHorrorState(updated);
        }
        return;
      }

      const idleMs = now - lastHitTimeRef.current;
      soundEngine.setHorrorTension(0);

      const liveProf = getDifficultyProfile(latestStateRef.current.settings.difficulty ?? 'hard');
      if (idleMs > liveProf.idleDecayDelayMs && (curr.noiseLevel > 0 || curr.monsterProximity > 0)) {
        const buffs = computeEffectiveBuffs(
          latestStateRef.current.activeBuffs,
          latestStateRef.current.wardArmed,
          now
        );
        const nextNoise = Math.max(
          0,
          curr.noiseLevel - liveProf.noiseDecayPerTick * buffs.noiseDecayMultiplier
        );
        if (nextNoise < liveProf.criticalNoiseThreshold) {
          ambushHitsLeftRef.current = null;
        }
        const nextProx =
          nextNoise < 40
            ? Math.max(0, curr.monsterProximity - liveProf.proxDecayPerTick * buffs.noiseDecayMultiplier)
            : curr.monsterProximity;
        const stillTracked = nextProx >= 14 && curr.activeMonster;
        const nextPhase: HorrorThreatState['phase'] =
          nextProx >= liveProf.criticalProxThreshold || nextNoise >= liveProf.criticalNoiseThreshold
            ? 'critical'
            : stillTracked || nextNoise >= liveProf.stalkThreshold
            ? 'stalking'
            : 'calm';

        const updated: HorrorThreatState = {
          ...curr,
          noiseLevel: nextNoise,
          monsterProximity: nextProx,
          activeMonster: nextPhase === 'calm' && nextProx < 12 ? null : curr.activeMonster,
          phase: nextPhase,
        };
        horrorRef.current = updated;
        setHorrorState(updated);
      }
    };

    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [state.started, pauseOpen, jumpScareEvent, state.settings, showToast]);

  const spawnNextNode = useCallback(
    (envId: string, rareBonus: number, avoidId?: string, nextBrokenTotal?: number) => {
      if (breakTimeoutRef.current) {
        window.clearTimeout(breakTimeoutRef.current);
        breakTimeoutRef.current = null;
      }
      const env = ENVIRONMENT_BY_ID[envId] ?? ENVIRONMENT_BY_ID['cavern'];
      const nextMat = pickMaterialForEnvironment(env, rareBonus, avoidId);
      const liveDiff = latestStateRef.current.settings.difficulty ?? 'hard';
      const liveProf = getDifficultyProfile(liveDiff);
      const shouldBeBoss =
        nextBrokenTotal !== undefined &&
        nextBrokenTotal > 0 &&
        nextBrokenTotal % liveProf.bossInterval === 0;
      const nextMaxHp = getScaledMaterialHp(nextMat, env, shouldBeBoss, liveDiff);
      setState((prev) => ({
        ...prev,
        currentEnvironmentId: env.id,
        currentMaterialId: nextMat.id,
        visitedEnvironments: Array.from(
          new Set([...(prev.visitedEnvironments ?? ['cavern']), env.id])
        ),
      }));
      setIsBossVein(shouldBeBoss);
      setBossExpiresAt(shouldBeBoss ? Date.now() + liveProf.bossTimerSec * 1000 : null);
      setBossSecondsLeft(shouldBeBoss ? liveProf.bossTimerSec : 0);
      nodeHpRef.current = nextMaxHp;
      setNodeHp(nextMaxHp);
      setIsBreaking(false);
      setVfxList([]);
      setNodeNonce((n) => n + 1);
      breakingLockRef.current = false;

      if (shouldBeBoss) {
        showToast({
          kicker: 'Armored Boss Vein Appeared!',
          title: `Overcharged ${nextMat.name}`,
          subtitle: `Shatter within ${liveProf.bossTimerSec}s for 3x loot — or wake a guardian!`,
          image: nextMat.sprite,
          tone: 'boss',
        });
      }

      // Check Secret Wall discovery opportunity along cavern flanks
      const brokenCount = nextBrokenTotal ?? latestStateRef.current.totalMaterialsBroken ?? 0;
      const canSpawnWall = shouldSpawnSecretWall({
        alreadyActive: secretWallRef.current !== null,
        isResting: horrorRef.current.phase === 'resting',
        isBossVein: shouldBeBoss,
        isMenuOpen: menuOpenRef.current,
        totalBroken: brokenCount,
        veinsSinceLastWall: veinsSinceLastWallRef.current,
        roll: Math.random(),
      });
      if (canSpawnWall) {
        const wall = createSecretWallEvent(env.id, secretWallIdRef.current++, Math.random());
        veinsSinceLastWallRef.current = 0;
        secretWallRef.current = wall;
        setSecretWall(wall);
        soundEngine.playDiscovery(latestStateRef.current.settings);
        showToast({
          kicker: 'Secret Wall Revealed!',
          title: wall.title,
          subtitle: `Tap the glowing crack on the ${wall.side} cavern wall`,
          tone: 'discovery',
        });
      } else if (nextBrokenTotal !== undefined && secretWallRef.current === null) {
        veinsSinceLastWallRef.current += 1;
      }
    },
    [showToast]
  );

  const handleCollectPickup = useCallback(
    (pickupId: number, fromMagnet = false) => {
      if (
        !fromMagnet &&
        shouldBlockArenaAction(
          activeDrawerRef.current,
          pauseOpenRef.current,
          latestStateRef.current.started,
          jumpScareOpenRef.current,
          Date.now(),
          menuCloseGraceUntilRef.current
        )
      ) {
        return;
      }
      const target = pickupsRef.current.find((p) => p.id === pickupId);
      if (!target) return;
      pickupsRef.current = pickupsRef.current.filter((p) => p.id !== pickupId);
      setPickups((prev) => prev.filter((p) => p.id !== pickupId));
      if (target.kind === 'cursed') {
        const mimic = pickMonsterForEnvironment(currentEnv.id, lastMonsterIdRef.current);
        triggerJumpScare(mimic, 'cursed_loot');
        return;
      }
      if (target.kind === 'item' && target.itemId) {
        const itemDef = ITEM_BY_ID[target.itemId];
        soundEngine.playDiscovery(latestStateRef.current.settings);
        showToast({
          kicker: 'Supply Drop Found!',
          title: itemDef?.name ?? target.label ?? 'Utility Item',
          subtitle: itemDef?.effectSummary ?? 'Added to your Bag & Quick Belt',
          image: itemDef?.sprite,
          tone: 'discovery',
        });
      } else {
        soundEngine.playShardPickup(latestStateRef.current.settings);
      }
      setState((s) => {
        if (target.kind === 'shard') {
          return {
            ...s,
            shards: s.shards + target.amount,
            totalShardsCollected: s.totalShardsCollected + target.amount,
          };
        }
        if (target.kind === 'point') {
          return {
            ...s,
            points: s.points + target.amount,
            totalPointsEarned: s.totalPointsEarned + target.amount,
          };
        }
        if (target.kind === 'material' && target.materialId) {
          return {
            ...s,
            inventory: {
              ...s.inventory,
              [target.materialId]: (s.inventory[target.materialId] ?? 0) + target.amount,
            },
          };
        }
        if (target.kind === 'item' && target.itemId) {
          return {
            ...s,
            itemInventory: {
              ...(s.itemInventory ?? {}),
              [target.itemId]: ((s.itemInventory ?? {})[target.itemId] ?? 0) + target.amount,
            },
          };
        }
        return s;
      });
    },
    [currentEnv.id, showToast, triggerJumpScare]
  );

  useEffect(() => {
    if (pickups.length === 0) return;
    const magnetDelay =
      stats.magnetStrength > 0
        ? Math.max(140, 850 - stats.magnetStrength * 48)
        : 2800;

    const timer = window.setInterval(() => {
      const now = Date.now();
      const ready = pickups.filter(
        (p) => p.kind !== 'cursed' && now - p.createdAt >= magnetDelay
      );
      if (ready.length > 0) {
        ready.forEach((p) => handleCollectPickup(p.id, true));
      }
      const liveProf = getDifficultyProfile(latestStateRef.current.settings.difficulty ?? 'hard');
      const expiredCursed = pickups.filter(
        (p) => p.kind === 'cursed' && now - p.createdAt >= liveProf.cursedLifetimeMs
      );
      if (expiredCursed.length > 0) {
        const expiredIds = new Set(expiredCursed.map((p) => p.id));
        pickupsRef.current = pickupsRef.current.filter((p) => !expiredIds.has(p.id));
        setPickups((prev) => prev.filter((p) => !expiredIds.has(p.id)));
      }
    }, 120);

    return () => window.clearInterval(timer);
  }, [pickups, stats.magnetStrength, handleCollectPickup]);

  // Core Strike Handler
  const handleStrike = useCallback(
    (_clientX?: number, _clientY?: number, isWeakSpot = false) => {
      const now = Date.now();
      if (
        breakingLockRef.current ||
        isBreaking ||
        shouldBlockArenaAction(
          activeDrawerRef.current,
          pauseOpenRef.current,
          latestStateRef.current.started,
          jumpScareOpenRef.current,
          now,
          menuCloseGraceUntilRef.current
        )
      ) {
        return;
      }

      const currHorror = horrorRef.current;

      if (currHorror.phase === 'resting' && currHorror.restSecondsLeft > 0) {
        if (now > restGraceUntilRef.current) {
          const ambushMonster =
            currHorror.activeMonster ??
            pickMonsterForEnvironment(currentEnv.id, lastMonsterIdRef.current);
          triggerJumpScare(ambushMonster, 'defied_rest');
        }
        return;
      }

      const isCombo = now - lastHitTimeRef.current <= 1400;
      lastHitTimeRef.current = now;
      setComboCount((c) => (isCombo ? Math.min(99, c + 1) : 1));
      if (comboTimeoutRef.current) window.clearTimeout(comboTimeoutRef.current);
      comboTimeoutRef.current = window.setTimeout(() => {
        setComboCount(0);
      }, 1600);

      const buffs = computeEffectiveBuffs(
        latestStateRef.current.activeBuffs,
        latestStateRef.current.wardArmed,
        now
      );
      const liveDiff = latestStateRef.current.settings.difficulty ?? 'hard';
      const liveProf = getDifficultyProfile(liveDiff);
      const isCrit = Math.random() * 100 < stats.critChance;
      const noiseGain = computeStrikeNoiseGain(
        isWeakSpot,
        isCrit,
        buffs.noiseMultiplier,
        currentEnv.order,
        liveDiff
      );
      const nextNoise = Math.min(100, currHorror.noiseLevel + noiseGain);
      let nextMonster = currHorror.activeMonster;
      let nextProx = currHorror.monsterProximity;

      if (!nextMonster && nextNoise >= liveProf.stalkThreshold) {
        nextMonster = pickMonsterForEnvironment(currentEnv.id, lastMonsterIdRef.current);
        lastMonsterIdRef.current = nextMonster.id;
      }

      if (nextMonster && nextNoise >= liveProf.stalkThreshold) {
        const proxStep =
          nextNoise >= 72
            ? liveProf.proxGainHigh
            : nextNoise >= 48
            ? liveProf.proxGainMid
            : liveProf.proxGainLow;
        nextProx = Math.min(100, nextProx + (isWeakSpot ? proxStep * 0.6 : proxStep));
      }

      if (nextNoise >= 100) {
        const prowler =
          nextMonster ?? pickMonsterForEnvironment(currentEnv.id, lastMonsterIdRef.current);
        lastMonsterIdRef.current = prowler.id;
        nextMonster = prowler;

        if (ambushHitsLeftRef.current === null) {
          ambushHitsLeftRef.current = Math.floor(Math.random() * liveProf.maxAmbushHits) + 1;
        }
        ambushHitsLeftRef.current -= 1;

        if (ambushHitsLeftRef.current <= 0) {
          triggerJumpScare(prowler, 'noise');
          return;
        }
      }

      const nextPhase: HorrorThreatState['phase'] =
        nextProx >= liveProf.criticalProxThreshold || nextNoise >= liveProf.criticalNoiseThreshold
          ? 'critical'
          : nextMonster || nextNoise >= liveProf.stalkThreshold
          ? 'stalking'
          : 'calm';

      const updatedHorror: HorrorThreatState = {
        ...currHorror,
        noiseLevel: nextNoise,
        monsterProximity: nextProx,
        activeMonster: nextMonster,
        phase: nextPhase,
      };
      horrorRef.current = updatedHorror;
      setHorrorState(updatedHorror);

      const comboMult = 1 + Math.min(25, isCombo ? comboCount : 0) * 0.01;
      const weakMult = isWeakSpot ? 2.6 : 1;
      const rawDmg =
        stats.damagePerHit *
        (isCrit ? stats.critMultiplier : 1) *
        comboMult *
        weakMult;

      const pierceArmor = isCrit || isWeakSpot;
      const dmg = Math.max(
        1,
        Math.round(pierceArmor ? rawDmg : rawDmg * (1 - armorPct / 100))
      );

      const liveHp = nodeHpRef.current;
      const prevStage =
        liveHp / maxHp > 0.8
          ? 1
          : liveHp / maxHp > 0.6
          ? 2
          : liveHp / maxHp > 0.4
          ? 3
          : liveHp / maxHp > 0.2
          ? 4
          : 5;

      const nextHp = Math.max(0, liveHp - dmg);
      nodeHpRef.current = nextHp;
      const nextStage =
        nextHp / maxHp > 0.8
          ? 1
          : nextHp / maxHp > 0.6
          ? 2
          : nextHp / maxHp > 0.4
          ? 3
          : nextHp / maxHp > 0.2
          ? 4
          : 5;

      const isCrystal =
        currentMaterial.family === 'Gemstone' ||
        currentMaterial.family === 'Elemental' ||
        currentMaterial.family === 'Exotic';
      const isMetal =
        currentMaterial.id === 'copper' ||
        currentMaterial.id === 'iron' ||
        currentMaterial.id === 'silver' ||
        currentMaterial.id === 'gold' ||
        currentMaterial.id === 'meteorite_ore';

      soundEngine.playHit(state.settings, isCrit || isWeakSpot, isCrystal, isMetal);
      if (nextStage > prevStage && nextHp > 0) {
        soundEngine.playCrack(state.settings);
      }

      setHitNonce((n) => n + 1);
      setLastHitCrit(isCrit);
      setLastHitWeakSpot(isWeakSpot);

      const fxId = nextFxId.current++;
      const rx = 36 + Math.random() * 28;
      const ry = 32 + Math.random() * 28;

      setVfxList((prev) => [
        ...prev.slice(-5),
        { id: fxId, x: rx, y: ry, type: equippedWeapon.vfxType, isCrit: isCrit || isWeakSpot },
      ]);

      const dmgText =
        isWeakSpot && isCrit
          ? `WEAK CRIT -${formatNum(dmg)}!`
          : isWeakSpot
          ? `WEAK SPOT -${formatNum(dmg)}!`
          : isCrit
          ? `CRIT -${formatNum(dmg)}!`
          : `-${formatNum(dmg)}`;

      setFloatingTexts((prev) => [
        ...prev.slice(-7),
        {
          id: fxId,
          x: rx,
          y: ry - 6,
          text: dmgText,
          isCrit: isCrit || isWeakSpot,
          color: isWeakSpot ? '#38bdf8' : isCrit ? '#fbbf24' : '#f8fafc',
        },
      ]);

      window.setTimeout(() => {
        setVfxList((prev) => prev.filter((v) => v.id !== fxId));
      }, 260);
      window.setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((f) => f.id !== fxId));
      }, 720);

      if (isWeakSpot && nextHp > 0) {
        const bonusAmt = Math.max(1, Math.round(stats.shardMultiplier));
        setPickups((prev) => [
          ...prev.slice(-10),
          {
            id: nextFxId.current++,
            x: 50,
            y: 48,
            dx: Math.round((Math.random() - 0.5) * 110),
            dy: Math.round(-45 - Math.random() * 45),
            kind: 'shard',
            amount: bonusAmt,
            createdAt: Date.now(),
          },
        ]);
      }

      const chipPoints = Math.max(
        1,
        Math.round(currentMaterial.basePoints * currentEnv.difficultyMult * 0.08 * (isWeakSpot ? 1.5 : 1))
      );

      if (nextHp > 0) {
        setNodeHp(nextHp);
        setState((prev) => ({
          ...prev,
          points: prev.points + chipPoints,
          totalPointsEarned: prev.totalPointsEarned + chipPoints,
          totalTaps: prev.totalTaps + 1,
          totalCrits: prev.totalCrits + (isCrit ? 1 : 0),
          totalWeakSpotHits: (prev.totalWeakSpotHits ?? 0) + (isWeakSpot ? 1 : 0),
        }));
        return;
      }

      // === MATERIAL DESTROYED ===
      breakingLockRef.current = true;
      setNodeHp(0);
      setIsBreaking(true);

      const bossCleared = isBossVein;
      const bossMult = bossCleared ? 3 : 1;
      const isRareOrHigher = RARITY_RANK[currentMaterial.rarity] >= 3 || bossCleared;
      soundEngine.playBreak(state.settings, isRareOrHigher, isCrystal);

      const completionPoints = Math.round(
        currentMaterial.basePoints *
          currentEnv.difficultyMult *
          (isCrit ? 1.25 : 1) *
          bossMult *
          diffProfile.rewardMult
      );
      const totalShardReward = Math.max(
        1,
        Math.round(
          currentMaterial.baseShards *
            currentEnv.shardMult *
            stats.shardMultiplier *
            bossMult *
            diffProfile.rewardMult
        )
      );

      const shardParts = Math.min(bossCleared ? 5 : 4, Math.max(1, totalShardReward));
      const perPart = Math.floor(totalShardReward / shardParts);
      const remainder = totalShardReward % shardParts;
      const spawnedPickups: ShardPickup[] = [];
      for (let i = 0; i < shardParts; i++) {
        const amt = perPart + (i === 0 ? remainder : 0);
        if (amt <= 0) continue;
        const angle = (Math.PI * 2 * i) / shardParts + (Math.random() * 0.6 - 0.3);
        const dist = 56 + Math.random() * 38;
        spawnedPickups.push({
          id: nextFxId.current++,
          x: 50,
          y: 50,
          dx: Math.round(Math.cos(angle) * dist),
          dy: Math.round(Math.sin(angle) * dist),
          kind: 'shard',
          amount: amt,
          createdAt: Date.now(),
        });
      }

      const bonusRoll = Math.random() * 100 < 15 + stats.materialLuckBonus;
      const matDropQty = (bonusRoll ? 2 : 1) + (bossCleared ? 2 : 0);
      const wasNewDiscovery = !state.trophies[currentMaterial.id]?.discovered;
      const nextBrokenTotal = state.totalMaterialsBroken + 1;

      if (state.totalMaterialsBroken >= 1) {
        const cursedChance =
          horrorRef.current.noiseLevel >= 45
            ? diffProfile.cursedChanceLoud
            : diffProfile.cursedChanceBase;
        if (Math.random() < cursedChance) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 66 + Math.random() * 44;
          spawnedPickups.push({
            id: nextFxId.current++,
            x: 50,
            y: 50,
            dx: Math.round(Math.cos(angle) * dist),
            dy: Math.round(Math.sin(angle) * dist),
            kind: 'cursed',
            amount: 1,
            label: 'Cursed Mimic Shard',
            createdAt: Date.now(),
          });
        }
      }

      const droppedItem = rollItemDropForVein(bossCleared, RARITY_RANK[currentMaterial.rarity]);
      if (droppedItem) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 58 + Math.random() * 38;
        spawnedPickups.push({
          id: nextFxId.current++,
          x: 50,
          y: 50,
          dx: Math.round(Math.cos(angle) * dist),
          dy: Math.round(Math.sin(angle) * dist),
          kind: 'item',
          itemId: droppedItem.id,
          amount: 1,
          label: droppedItem.name,
          createdAt: Date.now(),
        });
      }

      setPickups((prev) => [...prev.slice(-10), ...spawnedPickups]);

      setState((prev) => {
        const prevTrophy = prev.trophies[currentMaterial.id];
        return {
          ...prev,
          points: prev.points + chipPoints + completionPoints,
          totalPointsEarned: prev.totalPointsEarned + chipPoints + completionPoints,
          totalMaterialsBroken: prev.totalMaterialsBroken + 1,
          totalTaps: prev.totalTaps + 1,
          totalCrits: prev.totalCrits + (isCrit ? 1 : 0),
          totalWeakSpotHits: (prev.totalWeakSpotHits ?? 0) + (isWeakSpot ? 1 : 0),
          bossVeinsBroken: (prev.bossVeinsBroken ?? 0) + (bossCleared ? 1 : 0),
          inventory: {
            ...prev.inventory,
            [currentMaterial.id]: (prev.inventory[currentMaterial.id] ?? 0) + matDropQty,
          },
          trophies: {
            ...prev.trophies,
            [currentMaterial.id]: {
              discovered: true,
              discoveredAt: prevTrophy?.discoveredAt ?? Date.now(),
              totalBroken: (prevTrophy?.totalBroken ?? 0) + 1,
              bestPoints: Math.max(prevTrophy?.bestPoints ?? 0, completionPoints),
              bestShards: Math.max(prevTrophy?.bestShards ?? 0, totalShardReward),
            },
          },
        };
      });

      if (bossCleared) {
        showToast({
          kicker: 'Armored Boss Shattered!',
          title: `Overcharged ${currentMaterial.name}`,
          subtitle: `+${formatNum(completionPoints)} Pts · +${formatNum(totalShardReward)} Shards · +${matDropQty} Ores`,
          image: currentMaterial.sprite,
          tone: 'boss',
        });
      } else if (wasNewDiscovery) {
        soundEngine.playDiscovery(state.settings);
        showToast({
          kicker: 'New Trophy Discovered',
          title: currentMaterial.name,
          subtitle: `${currentMaterial.family} · ${currentMaterial.rarity} added to Museum`,
          image: currentMaterial.sprite,
          tone: 'discovery',
          actionDrawer: 'vault',
        });
      }

      if (breakTimeoutRef.current) {
        window.clearTimeout(breakTimeoutRef.current);
      }
      breakTimeoutRef.current = window.setTimeout(() => {
        breakTimeoutRef.current = null;
        spawnNextNode(
          currentEnv.id,
          stats.rareDiscoveryBonus,
          currentMaterial.id,
          nextBrokenTotal
        );
      }, 360);
    },
    [
      isBreaking,
      stats,
      comboCount,
      armorPct,
      maxHp,
      currentMaterial,
      currentEnv,
      equippedWeapon,
      isBossVein,
      diffProfile.rewardMult,
      state.settings,
      state.trophies,
      state.totalMaterialsBroken,
      showToast,
      spawnNextNode,
      triggerJumpScare,
    ]
  );

  const handleTriggerCursedCrack = useCallback(() => {
    if (
      shouldBlockArenaAction(
        activeDrawerRef.current,
        pauseOpenRef.current,
        latestStateRef.current.started,
        jumpScareOpenRef.current,
        Date.now(),
        menuCloseGraceUntilRef.current
      )
    ) {
      return;
    }
    const ambusher = pickMonsterForEnvironment(currentEnv.id, lastMonsterIdRef.current);
    triggerJumpScare(ambusher, 'cursed_crack');
  }, [currentEnv.id, triggerJumpScare]);

  const handleSkipVein = useCallback(() => {
    const now = Date.now();
    if (
      shouldBlockArenaAction(
        activeDrawerRef.current,
        pauseOpenRef.current,
        latestStateRef.current.started,
        jumpScareOpenRef.current,
        now,
        menuCloseGraceUntilRef.current
      )
    ) {
      return;
    }
    const currHorror = horrorRef.current;
    const liveProf = getDifficultyProfile(latestStateRef.current.settings.difficulty ?? 'hard');
    if (currHorror.phase !== 'resting') {
      const recent = recentSkipTimesRef.current.filter((t) => now - t < 8000);
      recent.push(now);
      recentSkipTimesRef.current = recent;
      if (
        recent.length >= liveProf.skipThresholdCount ||
        currHorror.noiseLevel >= liveProf.skipLoudNoiseThreshold
      ) {
        recentSkipTimesRef.current = [];
        const prowler =
          currHorror.activeMonster ??
          pickMonsterForEnvironment(currentEnv.id, lastMonsterIdRef.current);
        triggerJumpScare(prowler, 'reckless_skip');
        return;
      }
    }
    spawnNextNode(currentEnv.id, stats.rareDiscoveryBonus, currentMaterial.id);
  }, [
    currentEnv.id,
    stats.rareDiscoveryBonus,
    currentMaterial.id,
    spawnNextNode,
    triggerJumpScare,
  ]);

  // Weapon Shop Actions
  const handleBuyWeapon = (weaponId: string) => {
    const weapon = WEAPON_BY_ID[weaponId];
    if (!weapon || weapon.forgeOnly || state.ownedWeapons[weaponId]) return;
    if (state.points < weapon.cost) return;
    soundEngine.playPurchase(state.settings);
    setState((prev) => ({
      ...prev,
      points: prev.points - weapon.cost,
      equippedWeaponId: weaponId,
      ownedWeapons: {
        ...prev.ownedWeapons,
        [weaponId]: { level: 1 },
      },
    }));
    showToast({
      kicker: 'Weapon Purchased',
      title: weapon.name,
      subtitle: 'Equipped and ready to swing!',
      image: weapon.sprite,
      tone: 'info',
    });
  };

  const handleEquipWeapon = (weaponId: string) => {
    const weapon = WEAPON_BY_ID[weaponId];
    if (!state.ownedWeapons[weaponId]) return;
    soundEngine.playPurchase(state.settings);
    setState((prev) => ({
      ...prev,
      equippedWeaponId: weaponId,
    }));
    if (weapon) {
      showToast({
        kicker: 'Weapon Equipped',
        title: weapon.name,
        subtitle: weapon.specialDesc,
        image: weapon.sprite,
        tone: 'info',
      });
    }
  };

  const handleUpgradeWeapon = (weaponId: string) => {
    const weapon = WEAPON_BY_ID[weaponId];
    const owned = state.ownedWeapons[weaponId];
    if (!weapon || !owned || owned.level >= weapon.maxLevel) return;
    const cost = getWeaponUpgradeCost(weapon, owned.level);
    if (state.points < cost) return;
    soundEngine.playPurchase(state.settings);
    setState((prev) => ({
      ...prev,
      points: prev.points - cost,
      ownedWeapons: {
        ...prev.ownedWeapons,
        [weaponId]: { level: owned.level + 1 },
      },
    }));
  };

  // Player Stat Upgrades
  const handleBuyUpgrade = (key: UpgradeKey) => {
    const upg = UPGRADES.find((u) => u.key === key);
    if (!upg) return;
    const currentLv = state.upgrades[key] ?? 0;
    if (currentLv >= upg.maxLevel) return;
    const cost = getUpgradeCost(upg, currentLv);
    const balance = upg.currency === 'points' ? state.points : state.shards;
    if (balance < cost) return;

    soundEngine.playPurchase(state.settings);
    setState((prev) => ({
      ...prev,
      points: upg.currency === 'points' ? prev.points - cost : prev.points,
      shards: upg.currency === 'shards' ? prev.shards - cost : prev.shards,
      upgrades: {
        ...prev.upgrades,
        [key]: currentLv + 1,
      },
    }));
  };

  // Crystal Forge Crafting
  const handleCraftRecipe = (recipeId: string) => {
    const recipe = RECIPE_BY_ID[recipeId];
    if (!recipe || !state.discoveredRecipes.includes(recipeId)) return;
    if (state.shards < recipe.shardCost) return;
    const hasAll = recipe.ingredients.every(
      (ing) => (state.inventory[ing.materialId] ?? 0) >= ing.amount
    );
    if (!hasAll) return;

    soundEngine.playForge(state.settings);
    setState((prev) => {
      const nextInventory = { ...prev.inventory };
      recipe.ingredients.forEach((ing) => {
        nextInventory[ing.materialId] = Math.max(
          0,
          (nextInventory[ing.materialId] ?? 0) - ing.amount
        );
      });

      const nextWeapons = { ...prev.ownedWeapons };
      let nextEquipped = prev.equippedWeaponId;
      if (recipe.rewardWeaponId) {
        nextWeapons[recipe.rewardWeaponId] = { level: 1 };
        nextEquipped = recipe.rewardWeaponId;
      }

      const nextRelics = recipe.rewardRelicId
        ? Array.from(new Set([...prev.craftedRelics, recipe.rewardRelicId]))
        : prev.craftedRelics;

      return {
        ...prev,
        shards: prev.shards - recipe.shardCost,
        inventory: nextInventory,
        ownedWeapons: nextWeapons,
        equippedWeaponId: nextEquipped,
        craftedRelics: nextRelics,
        craftedCount: prev.craftedCount + 1,
      };
    });

    showToast({
      kicker: 'Crystal Forge Complete',
      title: recipe.name,
      subtitle: recipe.relicBonusText ?? 'Forged and equipped!',
      image: recipe.rewardWeaponId ? WEAPON_BY_ID[recipe.rewardWeaponId]?.sprite : undefined,
      tone: 'forge',
    });
  };

  const handleExperimentDiscover = (
    materialIds: string[]
  ): {
    matched: boolean;
    alreadyKnown?: boolean;
    recipe?: ForgeRecipeDef;
    message: string;
  } => {
    const sortedInput = [...materialIds].sort();
    const matched = FORGE_RECIPES.find((r) => {
      const reqSorted = r.ingredients.map((i) => i.materialId).sort();
      return (
        reqSorted.length === sortedInput.length &&
        reqSorted.every((id, idx) => id === sortedInput[idx])
      );
    });

    if (!matched) {
      return {
        matched: false,
        message: 'No elemental resonance detected. Try a different trio of materials!',
      };
    }

    if (state.discoveredRecipes.includes(matched.id)) {
      return {
        matched: true,
        alreadyKnown: true,
        recipe: matched,
        message: `You already know the ${matched.name} blueprint! Check Forge Blueprints to craft it.`,
      };
    }

    soundEngine.playDiscovery(state.settings);
    setState((prev) => ({
      ...prev,
      discoveredRecipes: [...prev.discoveredRecipes, matched.id],
    }));

    showToast({
      kicker: 'Secret Recipe Discovered',
      title: matched.name,
      subtitle: 'Blueprint unlocked in the Crystal Forge!',
      tone: 'forge',
      actionDrawer: 'forge',
    });

    return {
      matched: true,
      alreadyKnown: false,
      recipe: matched,
      message: `Eureka! Discovered blueprint: ${matched.name}!`,
    };
  };

  // Environments
  const handleSelectEnvironment = (envId: string) => {
    if (!state.unlockedEnvironments.includes(envId)) return;
    const env = ENVIRONMENT_BY_ID[envId];
    soundEngine.playPurchase(state.settings);
    spawnNextNode(envId, stats.rareDiscoveryBonus);
    setActiveDrawer(null);
    if (env) {
      showToast({
        kicker: 'Arrived in Realm',
        title: env.name,
        subtitle: `${env.shardMult}x Shards · +${env.rareBonusPct}% Rare Luck`,
        tone: 'info',
      });
    }
  };

  const handleUnlockEnvironment = (envId: string) => {
    const env = ENVIRONMENT_BY_ID[envId];
    if (!env || state.unlockedEnvironments.includes(envId)) return;
    if (state.points < env.unlockCostPoints || state.totalMaterialsBroken < env.unlockReqBroken) {
      return;
    }
    soundEngine.playDiscovery(state.settings);
    setState((prev) => ({
      ...prev,
      points: prev.points - env.unlockCostPoints,
      unlockedEnvironments: [...prev.unlockedEnvironments, envId],
      visitedEnvironments: Array.from(
        new Set([...(prev.visitedEnvironments ?? ['cavern']), envId])
      ),
    }));
    spawnNextNode(envId, stats.rareDiscoveryBonus);
    setActiveDrawer(null);
    showToast({
      kicker: 'New Realm Unlocked',
      title: env.name,
      subtitle: `${env.shardMult}x Shard Yield · +${env.rareBonusPct}% Rare Luck`,
      tone: 'info',
    });
  };

  // Trophy Category Bonus
  const handleClaimCategoryReward = (family: MaterialFamily) => {
    if (state.claimedCategoryRewards.includes(family)) return;
    const rewards: Record<MaterialFamily, { points: number; shards: number }> = {
      Ordinary: { points: 1000, shards: 35 },
      Gemstone: { points: 4500, shards: 110 },
      Elemental: { points: 12000, shards: 250 },
      Exotic: { points: 40000, shards: 600 },
    };
    const allFound = MATERIALS.filter((m) => m.family === family).every(
      (m) => state.trophies[m.id]?.discovered
    );
    if (!allFound) return;

    const r = rewards[family];
    soundEngine.playDiscovery(state.settings);
    setState((prev) => ({
      ...prev,
      points: prev.points + r.points,
      shards: prev.shards + r.shards,
      totalPointsEarned: prev.totalPointsEarned + r.points,
      totalShardsCollected: prev.totalShardsCollected + r.shards,
      claimedCategoryRewards: [...prev.claimedCategoryRewards, family],
    }));
    showToast({
      kicker: 'Collection Complete',
      title: `${family} Gallery Bonus`,
      subtitle: `+${formatNum(r.points)} Pts · +${formatNum(r.shards)} Shards`,
      tone: 'discovery',
    });
  };

  // Achievements Claim
  const handleClaimAchievement = (achId: string) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach || state.claimedAchievements.includes(achId)) return;
    const prog = getAchievementProgress(ach, state);
    if (prog < ach.target) return;

    soundEngine.playDiscovery(state.settings);
    setState((prev) => ({
      ...prev,
      points: prev.points + ach.rewardPoints,
      shards: prev.shards + ach.rewardShards,
      totalPointsEarned: prev.totalPointsEarned + ach.rewardPoints,
      totalShardsCollected: prev.totalShardsCollected + ach.rewardShards,
      claimedAchievements: [...prev.claimedAchievements, achId],
      inventory: ach.rewardMaterialId
        ? {
            ...prev.inventory,
            [ach.rewardMaterialId]:
              (prev.inventory[ach.rewardMaterialId] ?? 0) + (ach.rewardMaterialQty ?? 1),
          }
        : prev.inventory,
    }));
    showToast({
      kicker: 'Achievement Claimed',
      title: ach.title,
      subtitle: `+${formatNum(ach.rewardPoints)} Pts · +${formatNum(ach.rewardShards)} Shards`,
      tone: 'discovery',
    });
  };

  // Master Flint Quest Claim
  const handleClaimQuest = () => {
    const { quest, progress } = activeQuestInfo;
    if (progress < quest.target) return;

    soundEngine.playDiscovery(state.settings);
    setState((prev) => ({
      ...prev,
      points: prev.points + quest.rewardPoints,
      shards: prev.shards + quest.rewardShards,
      totalPointsEarned: prev.totalPointsEarned + quest.rewardPoints,
      totalShardsCollected: prev.totalShardsCollected + quest.rewardShards,
      questIndex: prev.questIndex + 1,
      bountyBaselineBroken:
        prev.questIndex >= QUESTS.length - 1 ? prev.totalMaterialsBroken : prev.bountyBaselineBroken,
      inventory: quest.rewardMaterialId
        ? {
            ...prev.inventory,
            [quest.rewardMaterialId]:
              (prev.inventory[quest.rewardMaterialId] ?? 0) + (quest.rewardMaterialQty ?? 1),
          }
        : prev.inventory,
    }));
    showToast({
      kicker: 'Master Flint Quest Complete',
      title: quest.title,
      subtitle: `+${formatNum(quest.rewardPoints)} Pts · +${formatNum(quest.rewardShards)} Shards`,
      image: '/assets/game/ui/npc_flint.jpg',
      tone: 'quest',
    });
  };

  // Sell Material from Inventory
  const handleSellMaterial = (materialId: string, amount: number) => {
    const mat = MATERIAL_BY_ID[materialId];
    const owned = state.inventory[materialId] ?? 0;
    if (!mat || owned < amount || amount <= 0) return;
    const gain = Math.max(8, Math.round(mat.basePoints * 0.45)) * amount;
    soundEngine.playPurchase(state.settings);
    setState((prev) => ({
      ...prev,
      points: prev.points + gain,
      totalPointsEarned: prev.totalPointsEarned + gain,
      inventory: {
        ...prev.inventory,
        [materialId]: owned - amount,
      },
    }));
  };

  const claimableAchievements = useMemo(
    () =>
      ACHIEVEMENTS.filter(
        (a) =>
          !state.claimedAchievements.includes(a.id) &&
          getAchievementProgress(a, state) >= a.target
      ).length,
    [state]
  );

  const forgeCraftableCount = useMemo(
    () =>
      FORGE_RECIPES.filter((r) => {
        if (!state.discoveredRecipes.includes(r.id)) return false;
        const crafted =
          (r.rewardWeaponId && state.ownedWeapons[r.rewardWeaponId]) ||
          (r.rewardRelicId && state.craftedRelics.includes(r.rewardRelicId));
        if (crafted) return false;
        const hasIngs = r.ingredients.every(
          (i) => (state.inventory[i.materialId] ?? 0) >= i.amount
        );
        return hasIngs && state.shards >= r.shardCost;
      }).length,
    [state]
  );

  // Utility Item Shop & Activation
  const handleBuyItem = (itemId: ItemId, qty: number) => {
    const item = ITEM_BY_ID[itemId];
    if (!item || qty <= 0) return;
    const totalCost = item.cost * qty;
    const balance = item.currency === 'points' ? state.points : state.shards;
    if (balance < totalCost) return;

    soundEngine.playPurchase(state.settings);
    setState((prev) => ({
      ...prev,
      points: item.currency === 'points' ? prev.points - totalCost : prev.points,
      shards: item.currency === 'shards' ? prev.shards - totalCost : prev.shards,
      itemInventory: {
        ...(prev.itemInventory ?? {}),
        [itemId]: ((prev.itemInventory ?? {})[itemId] ?? 0) + qty,
      },
    }));
    showToast({
      kicker: 'Supply Purchased',
      title: `${item.name}${qty > 1 ? ` x${qty}` : ''}`,
      subtitle: item.effectSummary,
      image: item.sprite,
      tone: 'info',
    });
  };

  const handleUseItem = useCallback(
    (itemId: ItemId) => {
      const now = Date.now();
      const live = latestStateRef.current;
      const item = ITEM_BY_ID[itemId];
      const result = applyItemActivation(
        live,
        horrorRef.current,
        restExpiresAtRef.current,
        itemId,
        now
      );

      if (!result.applied) {
        showToast({
          kicker: 'Supply Notice',
          title: item?.name ?? 'Utility Item',
          subtitle: result.message,
          image: item?.sprite,
          tone: 'info',
        });
        return;
      }

      soundEngine.playItemUse(itemId, live.settings);
      const effectNonce = ++itemEffectNonceRef.current;
      const effectDef = ITEM_EFFECT_DEFS[itemId];
      setItemEffectEvent({ itemId, nonce: effectNonce });
      setActiveItemEffects((prev) => [
        ...prev.slice(-2),
        { id: effectNonce, itemId, nonce: effectNonce },
      ]);
      const clearId = window.setTimeout(() => {
        setActiveItemEffects((prev) => prev.filter((fx) => fx.id !== effectNonce));
        itemEffectTimersRef.current = itemEffectTimersRef.current.filter((t) => t !== clearId);
      }, effectDef.overlayDurationMs + 140);
      itemEffectTimersRef.current.push(clearId);

      setNowMs(now);
      setState({
        ...result.nextState,
        itemsUsedCount: (result.nextState.itemsUsedCount ?? 0) + 1,
      });
      restExpiresAtRef.current = result.nextRestExpiresAt;
      if (result.clearAmbushCounter) {
        ambushHitsLeftRef.current = null;
      }

      const nextHorrorState: HorrorThreatState = {
        ...horrorRef.current,
        noiseLevel: result.nextHorror.noiseLevel,
        monsterProximity: result.nextHorror.monsterProximity,
        phase: result.nextHorror.phase,
        restSecondsLeft: result.nextHorror.restSecondsLeft,
        restTotalSeconds: result.nextHorror.restTotalSeconds,
        activeMonster: result.clearMonster ? null : horrorRef.current.activeMonster,
      };
      horrorRef.current = nextHorrorState;
      setHorrorState(nextHorrorState);

      if (nextHorrorState.phase === 'calm') {
        soundEngine.setHorrorTension(0);
      }

      showToast({
        kicker: item?.category ?? 'Supply Used',
        title: item?.name ?? 'Utility Item',
        subtitle: result.message,
        image: item?.sprite,
        tone: 'info',
      });
    },
    [showToast]
  );

  // Announce newly unlocked Good & Bad Achievement Trophies via live toast
  useEffect(() => {
    if (!state.started || jumpScareEvent) return;
    const newlyCompleted = getUnannouncedCompletedAchievements(ACHIEVEMENTS, state);
    if (newlyCompleted.length === 0) return;

    const newIds = newlyCompleted.map((a) => a.id);
    setState((prev) => ({
      ...prev,
      announcedAchievements: Array.from(
        new Set([...(prev.announcedAchievements ?? []), ...newIds])
      ),
    }));

    newlyCompleted.slice(0, 2).forEach((ach) => {
      const isBad = ach.alignment === 'bad';
      showToast({
        kicker: isBad ? 'Bad Trophy Unlocked!' : 'Good Trophy Unlocked!',
        title: ach.title,
        subtitle: `${ach.description} · Claim in Vault → Goals`,
        tone: isBad ? 'danger' : 'discovery',
        actionDrawer: 'vault',
      });
    });
  }, [state, jumpScareEvent, showToast]);

  const updateSettings = (patch: Partial<GameSettings>) => {
    if (patch.difficulty && patch.difficulty !== (state.settings.difficulty ?? 'hard')) {
      const prevMax = getScaledMaterialHp(
        currentMaterial,
        currentEnv,
        isBossVein,
        state.settings.difficulty ?? 'hard'
      );
      const nextMax = getScaledMaterialHp(
        currentMaterial,
        currentEnv,
        isBossVein,
        patch.difficulty
      );
      const ratio = prevMax > 0 ? Math.min(1, Math.max(0, nodeHpRef.current / prevMax)) : 1;
      const rescaledHp = Math.max(1, Math.round(nextMax * ratio));
      nodeHpRef.current = rescaledHp;
      setNodeHp(rescaledHp);
      ambushHitsLeftRef.current = null;
    }
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleToggleDrawer = (drawer: DrawerCategory) => {
    setForgeBackDrawer(null);
    if (drawer === 'forge') setForgeTab('blueprints');
    setActiveDrawer((prev) => (prev === drawer ? null : drawer));
  };

  const handleStartInteractiveTutorial = useCallback(() => {
    const live = latestStateRef.current;
    soundEngine.syncMusic(live.settings, live.currentEnvironmentId);
    setPauseOpen(false);
    setActiveDrawer(null);
    setForgeBackDrawer(null);
    setArsenalTab('weapons');
    setForgeTab('blueprints');
    setVaultTab('trophies');
    setTutorialJustCompleted(false);
    setTutorialStipendNotice(false);
    tutorialStipendGrantedRef.current = false;
    setTutorialStepIndex(0);
    setTutorialBaseline(
      createTutorialBaseline({
        totalTaps: live.totalTaps,
        totalWeakSpotHits: live.totalWeakSpotHits,
        totalMaterialsBroken: live.totalMaterialsBroken,
        totalUpgradesBought: countTotalUpgrades(live.upgrades),
      })
    );
    setTutorialActive(true);
    setState((prev) => ({ ...prev, started: true }));
  }, []);

  const handleSkipTutorial = useCallback(() => {
    setTutorialActive(false);
    setTutorialJustCompleted(false);
    setTutorialStipendNotice(false);
    setState((prev) => ({ ...prev, tutorialCompleted: true }));
  }, []);

  const handlePlayFlashback = useCallback((entry: JournalEntryDef) => {
    setActiveFlashback(entry);
    setState((prev) => {
      const existing = prev.watchedJournalIds ?? [];
      if (existing.includes(entry.id)) return prev;
      return {
        ...prev,
        watchedJournalIds: [...existing, entry.id],
      };
    });
  }, []);

  const handleWatchEnding = useCallback(
    (endingId: EndingId = 'neutral') => {
      const ev = evaluateEnding(endingId, latestStateRef.current);
      if (!ev.unlocked) {
        const missing = ev.requirements.filter((r) => !r.met);
        const firstMissing = missing[0];
        showToast({
          kicker: 'Ending Sealed',
          title: 'Complete All Trials First',
          subtitle: firstMissing
            ? `${firstMissing.label}: ${Math.min(firstMissing.current, firstMissing.target)}/${firstMissing.target}`
            : 'Visit all 10 realms, unlock all 50 journal entries & shape secret walls.',
          tone: 'info',
          actionDrawer: 'vault',
        });
        return;
      }
      setPauseOpen(false);
      setActiveFlashback(null);
      setSecretWallModalOpen(false);
      soundEngine.stopMusic();
      setActiveEndingId(endingId);
      setState((prev) => ({
        ...prev,
        endingSeen: endingId === 'neutral' ? true : prev.endingSeen,
        endingsSeen: {
          ...(prev.endingsSeen ?? {}),
          [endingId]: true,
        },
        lastEndingId: endingId,
      }));
    },
    [showToast]
  );

  const handleOpenSecretWall = useCallback(() => {
    if (!secretWallRef.current) return;
    soundEngine.playDiscovery(latestStateRef.current.settings);
    setSecretWallModalOpen(true);
  }, []);

  const handleResolveSecretWallChoice = useCallback(
    (choice: SecretWallChoice) => {
      const wall = secretWallRef.current;
      if (!wall) return;
      const env = ENVIRONMENT_BY_ID[wall.envId] ?? currentEnv;
      const outcome = computeSecretWallRewards(env, choice, diffProfile.rewardMult);
      const prevState = latestStateRef.current;

      const prevGoodUnlocked = evaluateEnding('good', prevState).unlocked;
      const prevBadUnlocked = evaluateEnding('bad', prevState).unlocked;

      const nextFound = Array.from(new Set([...(prevState.secretWallsFound ?? []), env.id]));
      const nextBroken = (prevState.secretWallsBroken ?? 0) + 1;
      const nextSeals = (prevState.secretWallSeals ?? 0) + outcome.sealDelta;
      const nextMarks = (prevState.secretWallMarks ?? 0) + outcome.markDelta;

      const simulatedNext: GameState = {
        ...prevState,
        points: prevState.points + outcome.points,
        shards: prevState.shards + outcome.shards,
        totalPointsEarned: prevState.totalPointsEarned + outcome.points,
        totalShardsCollected: prevState.totalShardsCollected + outcome.shards,
        secretWallsFound: nextFound,
        secretWallsBroken: nextBroken,
        secretWallSeals: nextSeals,
        secretWallMarks: nextMarks,
      };

      setState((prev) => ({
        ...prev,
        points: prev.points + outcome.points,
        shards: prev.shards + outcome.shards,
        totalPointsEarned: prev.totalPointsEarned + outcome.points,
        totalShardsCollected: prev.totalShardsCollected + outcome.shards,
        secretWallsFound: Array.from(new Set([...(prev.secretWallsFound ?? []), env.id])),
        secretWallsBroken: (prev.secretWallsBroken ?? 0) + 1,
        secretWallSeals: (prev.secretWallSeals ?? 0) + outcome.sealDelta,
        secretWallMarks: (prev.secretWallMarks ?? 0) + outcome.markDelta,
      }));

      // Apply cavern noise response immediately
      if (outcome.resetNoise) {
        soundEngine.playRestClear(prevState.settings);
        const calm: HorrorThreatState = {
          ...horrorRef.current,
          noiseLevel: 0,
          monsterProximity: 0,
          phase: horrorRef.current.phase === 'resting' ? 'resting' : 'calm',
        };
        horrorRef.current = calm;
        setHorrorState(calm);
      } else {
        soundEngine.playMonsterGrowl(prevState.settings, true);
        const nextNoise = Math.min(100, Math.max(0, horrorRef.current.noiseLevel + outcome.noiseDelta));
        const nextPhase: HorrorThreatState['phase'] =
          horrorRef.current.phase === 'resting'
            ? 'resting'
            : nextNoise >= 75
            ? 'critical'
            : nextNoise >= 40
            ? 'stalking'
            : 'calm';
        const spiked: HorrorThreatState = {
          ...horrorRef.current,
          noiseLevel: nextNoise,
          phase: nextPhase,
        };
        horrorRef.current = spiked;
        setHorrorState(spiked);
      }

      secretWallRef.current = null;
      setSecretWall(null);
      setSecretWallModalOpen(false);
      veinsSinceLastWallRef.current = 0;

      showToast({
        kicker: choice === 'restore_seal' ? 'Harmony Seal Restored' : 'Forbidden Seam Cracked',
        title: wall.title,
        subtitle: `+${formatNum(outcome.points)} Pts · +${formatNum(outcome.shards)} Shards · ${outcome.summary}`,
        tone: choice === 'restore_seal' ? 'discovery' : 'danger',
      });

      const nowGoodUnlocked = evaluateEnding('good', simulatedNext).unlocked;
      const nowBadUnlocked = evaluateEnding('bad', simulatedNext).unlocked;
      if (!prevGoodUnlocked && nowGoodUnlocked) {
        showToast({
          kicker: 'Good Ending Unlocked!',
          title: 'Dawn of the Restored World',
          subtitle: 'Open Vault → Journal to watch your True Ending',
          tone: 'discovery',
          actionDrawer: 'vault',
        });
      } else if (!prevBadUnlocked && nowBadUnlocked) {
        showToast({
          kicker: 'Bad Ending Unlocked!',
          title: 'The Crown of Cracked Glass',
          subtitle: 'Open Vault → Journal to witness your dark fate',
          tone: 'danger',
          actionDrawer: 'vault',
        });
      }
    },
    [currentEnv, diffProfile.rewardMult, showToast]
  );

  const startFreshGameWithDifficulty = useCallback((mode: DifficultyMode) => {
    const fresh = clearGameSave(mode);
    soundEngine.stopMusic();
    setDifficultyPickerMode(null);
    setHasSave(false);
    setPauseOpen(false);
    setSecretWall(null);
    secretWallRef.current = null;
    setSecretWallModalOpen(false);
    veinsSinceLastWallRef.current = 0;
    setState({ ...fresh, started: false });
    setIsBossVein(false);
    setBossExpiresAt(null);
    const resetHp = getScaledMaterialHp(
      MATERIAL_BY_ID['limestone'],
      ENVIRONMENT_BY_ID['cavern'],
      false,
      fresh.settings.difficulty
    );
    nodeHpRef.current = resetHp;
    setNodeHp(resetHp);
    ambushHitsLeftRef.current = null;
    const resetHorror: HorrorThreatState = {
      noiseLevel: 0,
      monsterProximity: 0,
      activeMonster: null,
      phase: 'calm',
      restSecondsLeft: 0,
      restTotalSeconds: 15,
    };
    horrorRef.current = resetHorror;
    setHorrorState(resetHorror);
    setForgeBackDrawer(null);
    setForgeTab('blueprints');
    setArsenalTab('weapons');
    setVaultTab('trophies');
    setActiveDrawer(null);
    setTutorialStepIndex(0);
    setTutorialJustCompleted(false);
    setTutorialStipendNotice(false);
    tutorialStipendGrantedRef.current = false;
    setTutorialBaseline(
      createTutorialBaseline({
        totalTaps: fresh.totalTaps,
        totalWeakSpotHits: fresh.totalWeakSpotHits,
        totalMaterialsBroken: fresh.totalMaterialsBroken,
        totalUpgradesBought: countTotalUpgrades(fresh.upgrades),
      })
    );
    setTutorialActive(true);
    introStartsGameRef.current = true;
    setIntroOpen(true);
  }, []);

  const totalUpgradesBought = useMemo(
    () => countTotalUpgrades(state.upgrades),
    [state.upgrades]
  );

  // Grant a small one-time training stipend if player arrives at Buy Upgrade without enough Points
  useEffect(() => {
    if (!tutorialActive || !state.started) return;
    const step = TUTORIAL_STEPS[tutorialStepIndex];
    if (!step || step.id !== 'buy_upgrade' || tutorialStipendGrantedRef.current) return;

    const anyAffordable = UPGRADES.some((u) => {
      const lv = state.upgrades[u.key] ?? 0;
      if (lv >= u.maxLevel) return false;
      const cost = getUpgradeCost(u, lv);
      const bal = u.currency === 'points' ? state.points : state.shards;
      return bal >= cost;
    });
    if (anyAffordable) return;

    const powerDef = UPGRADES[0];
    const powerLv = state.upgrades[powerDef.key] ?? 0;
    if (powerLv >= powerDef.maxLevel) return;
    const needed = Math.max(0, getUpgradeCost(powerDef, powerLv) - state.points);
    if (needed > 0) {
      tutorialStipendGrantedRef.current = true;
      setTutorialStipendNotice(true);
      setState((prev) => ({
        ...prev,
        points: prev.points + needed,
        totalPointsEarned: prev.totalPointsEarned + needed,
      }));
    }
  }, [tutorialActive, tutorialStepIndex, state.started, state.upgrades, state.points, state.shards]);

  useEffect(() => {
    if (!tutorialActive || !state.started || pauseOpen || jumpScareEvent) return;
    const adv = evaluateTutorialAdvance(tutorialStepIndex, tutorialBaseline, {
      totalTaps: state.totalTaps,
      totalWeakSpotHits: state.totalWeakSpotHits,
      totalMaterialsBroken: state.totalMaterialsBroken,
      totalUpgradesBought,
      activeDrawer,
      arsenalTab,
      forgeTab,
      vaultTab,
    });
    if (!adv.advanced) return;

    soundEngine.playDiscovery(state.settings);
    if (adv.finished) {
      setTutorialActive(false);
      setTutorialJustCompleted(true);
      setTutorialStipendNotice(false);
      setState((prev) => ({
        ...prev,
        tutorialCompleted: true,
        points: prev.tutorialCompleted ? prev.points : prev.points + TUTORIAL_REWARD_POINTS,
        shards: prev.tutorialCompleted ? prev.shards : prev.shards + TUTORIAL_REWARD_SHARDS,
        totalPointsEarned: prev.tutorialCompleted
          ? prev.totalPointsEarned
          : prev.totalPointsEarned + TUTORIAL_REWARD_POINTS,
        totalShardsCollected: prev.tutorialCompleted
          ? prev.totalShardsCollected
          : prev.totalShardsCollected + TUTORIAL_REWARD_SHARDS,
      }));
    } else {
      setTutorialStepIndex(adv.nextStepIndex);
      setTutorialBaseline(adv.nextBaseline);
    }
  }, [
    tutorialActive,
    tutorialStepIndex,
    tutorialBaseline,
    state.started,
    state.totalTaps,
    state.totalWeakSpotHits,
    state.totalMaterialsBroken,
    totalUpgradesBought,
    state.settings,
    activeDrawer,
    arsenalTab,
    forgeTab,
    vaultTab,
    pauseOpen,
    jumpScareEvent,
  ]);

  const activeTutorialStep = tutorialActive ? TUTORIAL_STEPS[tutorialStepIndex] : null;
  const tutorialNavHighlight = activeTutorialStep?.navHighlight ?? null;

  if (introOpen) {
    return (
      <AnimeOpeningModal
        initialSoundEnabled={state.settings.sfxEnabled || state.settings.musicEnabled}
        onToggleSoundPreference={(enabled) =>
          updateSettings({ sfxEnabled: enabled, musicEnabled: enabled })
        }
        onFinish={() => {
          const shouldEnterGame = introStartsGameRef.current;
          introStartsGameRef.current = false;
          setIntroOpen(false);
          if (shouldEnterGame) {
            setState((prev) => ({ ...prev, started: true }));
          }
        }}
      />
    );
  }

  if (endingOpen && activeEndingId) {
    return (
      <EndingCinematicModal
        state={state}
        endingId={activeEndingId}
        initialSoundEnabled={state.settings.sfxEnabled || state.settings.musicEnabled}
        onToggleSoundPreference={(enabled) =>
          updateSettings({ sfxEnabled: enabled, musicEnabled: enabled })
        }
        onReturnToTitle={() => {
          setActiveDrawer(null);
          setState((prev) => ({ ...prev, started: false }));
        }}
        onClose={() => setActiveEndingId(null)}
      />
    );
  }

  if (!state.started) {
    return (
      <>
        <TitleMenu
          state={state}
          hasSave={hasSave}
          onWatchEnding={handleWatchEnding}
          onStart={() => {
            if (!hasSave) {
              setDifficultyPickerMode('fresh');
              return;
            }
            if (shouldAutoStartTutorial(state, window.location.search)) {
              setActiveDrawer(null);
              setForgeBackDrawer(null);
              setArsenalTab('weapons');
              setForgeTab('blueprints');
              setVaultTab('trophies');
              setTutorialStipendNotice(false);
              tutorialStipendGrantedRef.current = false;
              setTutorialBaseline(
                createTutorialBaseline({
                  totalTaps: state.totalTaps,
                  totalWeakSpotHits: state.totalWeakSpotHits,
                  totalMaterialsBroken: state.totalMaterialsBroken,
                  totalUpgradesBought: countTotalUpgrades(state.upgrades),
                })
              );
              setTutorialStepIndex(0);
              setTutorialJustCompleted(false);
              setTutorialActive(true);
            }
            soundEngine.syncMusic(state.settings, state.currentEnvironmentId);
            setState((prev) => ({ ...prev, started: true }));
          }}
          onStartTutorial={handleStartInteractiveTutorial}
          onWatchIntro={() => {
            introStartsGameRef.current = false;
            setIntroOpen(true);
          }}
          onResetAndStart={() => {
            setDifficultyPickerMode('reset');
          }}
          onToggleSound={() => updateSettings({ sfxEnabled: !state.settings.sfxEnabled })}
        />

        {difficultyPickerMode && (
          <NewGameDifficultyModal
            title={
              difficultyPickerMode === 'reset'
                ? 'Start New Game'
                : 'Choose Your Difficulty'
            }
            subtitle={
              difficultyPickerMode === 'reset'
                ? 'Pick a difficulty for your fresh run. Your previous save will be replaced.'
                : 'Pick Easy, Medium, Hard, or Nightmare for your adventure. You can change it anytime in Settings.'
            }
            confirmLabel={difficultyPickerMode === 'reset' ? 'Start New Game' : 'Start Adventure'}
            defaultDifficulty="medium"
            onSelect={startFreshGameWithDifficulty}
            onCancel={() => setDifficultyPickerMode(null)}
          />
        )}
      </>
    );
  }

  // Exclusive 100% Full-Screen Jump Scare Overlay
  if (jumpScareEvent) {
    return (
      <JumpScareOverlay
        event={jumpScareEvent}
        screenShake={state.settings.screenShake}
        onAcknowledge={(goToForge) => {
          const now = Date.now();
          const restSecs = jumpScareEvent.restSeconds;
          const unlockedDuringCatch = jumpScareEvent.unlockedTrophies ?? [];
          ambushHitsLeftRef.current = null;
          restExpiresAtRef.current = now + restSecs * 1000;
          restGraceUntilRef.current = now + 1200;
          const recovering: HorrorThreatState = {
            noiseLevel: 0,
            monsterProximity: 0,
            activeMonster: jumpScareEvent.monster,
            phase: 'resting',
            restSecondsLeft: restSecs,
            restTotalSeconds: restSecs,
          };
          horrorRef.current = recovering;
          setHorrorState(recovering);
          setJumpScareEvent(null);
          if (goToForge) {
            setActiveDrawer('forge');
          }
          if (unlockedDuringCatch.length > 0) {
            unlockedDuringCatch.slice(0, 2).forEach((ach) => {
              const isBad = ach.alignment === 'bad';
              showToast({
                kicker: isBad ? 'Bad Trophy Unlocked!' : 'Good Trophy Unlocked!',
                title: ach.title,
                subtitle: `${ach.description} · Tap to claim in Vault → Goals`,
                tone: isBad ? 'danger' : 'discovery',
                actionDrawer: 'vault',
              });
            });
          } else {
            showToast({
              kicker: 'Rest Period Active',
              title: `${restSecs}s Cavern Recovery`,
              subtitle: 'Let the tunnels settle or browse Forge & Arsenal below',
              tone: 'danger',
            });
          }
        }}
      />
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-slate-950 text-slate-100">
      {/* Subtle Top Corner Controls (leaves entire upper sky/cavern open) */}
      <TopHud
        state={state}
        currentEnv={currentEnv}
        onOpenZones={() => setActiveDrawer('zones')}
        onToggleMusic={() => {
          const nextEnabled = !state.settings.musicEnabled;
          const nextSettings = { ...state.settings, musicEnabled: nextEnabled };
          soundEngine.syncMusic(nextSettings, state.currentEnvironmentId);
          updateSettings({ musicEnabled: nextEnabled });
        }}
        onOpenPause={() => setPauseOpen(true)}
      />

      {/* Top Transient Pop-Up Event Messages (suppressed while tutorial coach occupies top sky) */}
      {!tutorialActive && !tutorialJustCompleted && (
        <DiscoveryToast
          messages={toastQueue}
          onDismiss={dismissToast}
          onAction={(drawer, msgId) => {
            const msg = toastQueue.find((m) => m.id === msgId);
            dismissToast(msgId);
            if (drawer === 'vault' && msg) {
              if (
                msg.kicker.includes('Ending Unlocked')
              ) {
                setVaultTab('journal');
              } else if (
                msg.kicker.includes('Bad Trophy') ||
                msg.kicker.includes('Good Trophy') ||
                msg.kicker.includes('Achievement')
              ) {
                setVaultTab('achievements');
              } else if (msg.kicker.includes('Trophy')) {
                setVaultTab('trophies');
              }
            }
            setForgeBackDrawer(null);
            setActiveDrawer(drawer);
          }}
        />
      )}

      {/* Non-Blocking Interactive Tutorial Coach */}
      <InteractiveTutorial
        active={tutorialActive}
        justCompleted={tutorialJustCompleted}
        stepIndex={tutorialStepIndex}
        baseline={tutorialBaseline}
        telemetry={{
          totalTaps: state.totalTaps,
          totalWeakSpotHits: state.totalWeakSpotHits,
          totalMaterialsBroken: state.totalMaterialsBroken,
          totalUpgradesBought,
          activeDrawer,
          arsenalTab,
          forgeTab,
          vaultTab,
        }}
        stipendNotice={tutorialStipendNotice}
        onSkip={handleSkipTutorial}
        onDismissComplete={() => setTutorialJustCompleted(false)}
      />

      {/* Always-Live Full-Screen Open Mining World */}
      <MiningArena
        state={state}
        env={currentEnv}
        material={currentMaterial}
        currentHp={nodeHp}
        maxHp={maxHp}
        armorPct={armorPct}
        isBossVein={isBossVein}
        bossSecondsLeft={bossSecondsLeft}
        weapon={equippedWeapon}
        stats={stats}
        floatingTexts={floatingTexts}
        pickups={pickups}
        vfxList={vfxList}
        hitNonce={hitNonce}
        lastHitCrit={lastHitCrit}
        lastHitWeakSpot={lastHitWeakSpot}
        isBreaking={isBreaking}
        nodeNonce={nodeNonce}
        comboCount={comboCount}
        horror={horrorState}
        isMenuOpen={activeDrawer !== null || pauseOpen || secretWallModalOpen}
        nowMs={nowMs}
        itemEffectEvent={itemEffectEvent}
        secretWall={secretWall}
        onStrike={handleStrike}
        onTriggerCursedCrack={handleTriggerCursedCrack}
        onOpenSecretWall={handleOpenSecretWall}
        onCollectPickup={handleCollectPickup}
        onNextNode={handleSkipVein}
        onUseItem={handleUseItem}
      />

      {secretWall && secretWallModalOpen && (
        <SecretWallModal
          wall={secretWall}
          env={ENVIRONMENT_BY_ID[secretWall.envId] ?? currentEnv}
          state={state}
          rewardMult={diffProfile.rewardMult}
          onChoose={handleResolveSecretWallChoice}
          onClose={() => setSecretWallModalOpen(false)}
        />
      )}

      {/* Slide-Up Categorized Pop-Out Drawer */}
      <DrawerContainer
        activeDrawer={activeDrawer}
        arsenalTab={arsenalTab}
        vaultTab={vaultTab}
        claimableAchievements={claimableAchievements}
        onChangeArsenalTab={setArsenalTab}
        onChangeVaultTab={setVaultTab}
        tutorialActive={tutorialActive}
        onClose={() => {
          setForgeBackDrawer(null);
          setForgeTab('blueprints');
          setActiveDrawer(null);
        }}
      >
        {activeDrawer === 'arsenal' &&
          (arsenalTab === 'weapons' ? (
            <WeaponShop
              state={state}
              onBuyWeapon={handleBuyWeapon}
              onEquipWeapon={handleEquipWeapon}
              onUpgradeWeapon={handleUpgradeWeapon}
              onOpenForge={() => {
                setForgeBackDrawer('arsenal');
                setForgeTab('blueprints');
                setActiveDrawer('forge');
              }}
            />
          ) : arsenalTab === 'upgrades' ? (
            <UpgradesPanel state={state} onBuyUpgrade={handleBuyUpgrade} />
          ) : (
            <ItemsShop
              state={state}
              nowMs={nowMs}
              onBuyItem={handleBuyItem}
              onUseItem={handleUseItem}
            />
          ))}

        {activeDrawer === 'forge' && (
          <CrystalForge
            state={state}
            backLabel={forgeBackDrawer === 'arsenal' ? 'Back to Arsenal' : 'Back to Mine'}
            activeTab={forgeTab}
            onTabChange={setForgeTab}
            onBack={() => {
              const dest = forgeBackDrawer;
              setForgeBackDrawer(null);
              setForgeTab('blueprints');
              setActiveDrawer(dest);
            }}
            onCraftRecipe={handleCraftRecipe}
            onExperimentDiscover={handleExperimentDiscover}
          />
        )}

        {activeDrawer === 'zones' && (
          <EnvironmentsPanel
            state={state}
            onSelectEnvironment={handleSelectEnvironment}
            onUnlockEnvironment={handleUnlockEnvironment}
          />
        )}

        {activeDrawer === 'vault' &&
          (vaultTab === 'trophies' ? (
            <TrophyRoom state={state} onClaimCategoryReward={handleClaimCategoryReward} />
          ) : vaultTab === 'achievements' ? (
            <AchievementsPanel state={state} onClaimAchievement={handleClaimAchievement} />
          ) : vaultTab === 'journal' ? (
            <JournalPanel
              state={state}
              onPlayFlashback={handlePlayFlashback}
              onWatchEnding={handleWatchEnding}
            />
          ) : (
            <InventoryPanel
              state={state}
              nowMs={nowMs}
              onSellMaterial={handleSellMaterial}
              onUseItem={handleUseItem}
              onOpenItemShop={() => {
                setActiveDrawer('arsenal');
                setArsenalTab('items');
              }}
            />
          ))}

        {activeDrawer === 'quests' && (
          <QuestsPanel
            state={state}
            quest={activeQuestInfo.quest}
            progress={activeQuestInfo.progress}
            isRepeatableBounty={activeQuestInfo.isRepeatableBounty}
            onClaim={handleClaimQuest}
            onClose={() => setActiveDrawer(null)}
          />
        )}
      </DrawerContainer>

      {/* Bottom UI Dock & 5 Category Drawer Tabs */}
      <BottomNav
        state={state}
        weapon={equippedWeapon}
        stats={stats}
        horror={horrorState}
        activeDrawer={activeDrawer}
        onToggleDrawer={handleToggleDrawer}
        forgeCraftableCount={forgeCraftableCount}
        claimableAchievements={claimableAchievements}
        questReady={questReady}
        tutorialHighlight={tutorialNavHighlight}
      />

      {pauseOpen && (
        <PauseSettingsModal
          state={state}
          onClose={() => setPauseOpen(false)}
          onUpdateSettings={updateSettings}
          onStartTutorial={handleStartInteractiveTutorial}
          onWatchIntro={() => {
            setPauseOpen(false);
            introStartsGameRef.current = false;
            setIntroOpen(true);
          }}
          onWatchEnding={handleWatchEnding}
          onReturnToTitle={() => {
            setPauseOpen(false);
            setActiveDrawer(null);
            setState((prev) => ({ ...prev, started: false }));
          }}
          onResetSave={() => {
            setPauseOpen(false);
            setDifficultyPickerMode('reset');
          }}
        />
      )}

      {difficultyPickerMode && (
        <NewGameDifficultyModal
          title="Start New Game"
          subtitle="Pick Easy, Medium, Hard, or Nightmare for your fresh run. Your previous save will be erased."
          confirmLabel="Reset & Start"
          defaultDifficulty={state.settings.difficulty}
          onSelect={startFreshGameWithDifficulty}
          onCancel={() => setDifficultyPickerMode(null)}
        />
      )}

      {activeFlashback && (
        <ComicFlashbackModal
          entry={activeFlashback}
          initialSoundEnabled={state.settings.sfxEnabled || state.settings.musicEnabled}
          onToggleSoundPreference={(enabled) =>
            updateSettings({ sfxEnabled: enabled, musicEnabled: enabled })
          }
          onClose={() => {
            const finishedId = activeFlashback.id;
            setActiveFlashback(null);
            if (finishedId === 'ch50_final_glass') {
              const preferred = getPreferredEndingId(latestStateRef.current);
              handleWatchEnding(preferred);
            }
          }}
        />
      )}

      <ItemUseEffectOverlay effects={activeItemEffects} />
    </div>
  );
}
