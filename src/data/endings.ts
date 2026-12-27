import { EndingId, GameState } from '../types/game';
import { ENVIRONMENTS } from './environments';
import { isJournalEntryUnlocked, JOURNAL_ENTRIES } from './journalEntries';

export type EndingAtmosphere =
  | 'shatter'
  | 'prism'
  | 'dawn'
  | 'memorial'
  | 'horizon'
  | 'sanctuary'
  | 'healing'
  | 'reunion'
  | 'kingdom'
  | 'fracture'
  | 'throne'
  | 'eclipse'
  | 'ruin';

export interface EndingFrameDef {
  image: string;
  alt: string;
  motionClass: string;
}

export interface EndingActDef {
  id: string;
  label: string;
  title: string;
  image: string;
  alt: string;
  audioSrc?: string;
  caption: string;
  durationMs: number;
  atmosphere: EndingAtmosphere;
  motionClass: string;
  accentClass: string;
  frames?: EndingFrameDef[];
}

export interface EndingRequirementStatus {
  label: string;
  current: number;
  target: number;
  met: boolean;
}

export interface EndingDefinition {
  id: EndingId;
  badge: string;
  title: string;
  tagline: string;
  coverImage: string;
  finalHeadline: string;
  finalSubtext: string;
  tone: 'good' | 'neutral' | 'bad';
  summaryHint: string;
  acts: EndingActDef[];
  chords: [number, number, number][];
}

export interface EndingEvaluation {
  id: EndingId;
  unlocked: boolean;
  seen: boolean;
  requirements: EndingRequirementStatus[];
  unlockedByRule: string;
}

export const ENDING_ORDER: EndingId[] = ['good', 'neutral', 'bad'];

export const NEUTRAL_ENDING_ACTS: EndingActDef[] = [
  {
    id: 'ending_p1',
    label: 'Finale I',
    title: 'The Final Swing',
    image: '/assets/game/ending/ending_p1_strike.jpg',
    alt: 'Hero leaping mid-swing to strike the colossal glowing Final Crystal Shard inside the dark shattered cavern',
    audioSrc: '/assets/game/ending/ending_p1.m4a',
    caption:
      'Ten realms broken. Ten seals ground to dust. With one last breath… the hero strikes the Final Shard.',
    durationMs: 13717,
    atmosphere: 'shatter',
    motionClass: 'ending-motion-strike',
    accentClass: 'text-sky-200 border-sky-300/60',
  },
  {
    id: 'ending_p2',
    label: 'Finale II',
    title: 'Shattering the Sky',
    image: '/assets/game/ending/ending_p2_break.jpg',
    alt: 'The glass ceiling of the crystal mines shatters wide open into golden dawn sunlight and falling prismatic shards',
    audioSrc: '/assets/game/ending/ending_p2.m4a',
    caption:
      'The glass sky fractures into dawn. Every chain forged in the deep… unravels into golden light.',
    durationMs: 11293,
    atmosphere: 'prism',
    motionClass: 'ending-motion-break',
    accentClass: 'text-amber-200 border-amber-300/65',
    frames: [
      {
        image: '/assets/game/ending/ending_p2_break.jpg',
        alt: 'The glass ceiling of the crystal mines shatters wide open into golden dawn sunlight and falling prismatic shards',
        motionClass: 'ending-motion-break',
      },
      {
        image: '/src/assets/images/ending_neutral_break_b_1798343469280.jpg',
        alt: 'Luminous prismatic quartz shards spiraling upward through golden dawn clouds as warm light floods the mine shaft',
        motionClass: 'ending-motion-surface',
      },
    ],
  },
  {
    id: 'ending_p3',
    label: 'Finale III',
    title: 'Freedom at Daybreak',
    image: '/assets/game/ending/ending_p3_surface.jpg',
    alt: 'Hero stepping out of the cavern mouth into sunrise wind carrying a pack overflowing with colorful radiant crystal shards',
    audioSrc: '/assets/game/ending/ending_p3.m4a',
    caption:
      'For the first time in an age, warm wind touches skin. Free of the mines… bearing every shard ever won.',
    durationMs: 12685,
    atmosphere: 'dawn',
    motionClass: 'ending-motion-surface',
    accentClass: 'text-emerald-200 border-emerald-300/60',
  },
  {
    id: 'ending_p4',
    label: 'Finale IV',
    title: 'In Memory of the Brave',
    image: '/assets/game/ending/ending_p4_memorial.jpg',
    alt: 'Weathered pickaxe planted beside glowing crystal shards as seven ghostly brave miners stand peacefully in golden sunrise mist',
    audioSrc: '/assets/game/ending/ending_p4.m4a',
    caption:
      'Not one lantern is forgotten. Torin, Garrick, Vael, Kess, the Warden, the Pilgrim, the Chronicler… and the Keeper, finally at rest.',
    durationMs: 18136,
    atmosphere: 'memorial',
    motionClass: 'ending-motion-memorial',
    accentClass: 'text-amber-100 border-amber-300/70',
  },
  {
    id: 'ending_p5',
    label: 'Finale V',
    title: 'The World Sings Back',
    image: '/assets/game/ending/ending_p5_horizon.jpg',
    alt: 'Lone hero standing atop a sunlit crystal ridge raising one glowing blue shard against a bright sunrise sky with soaring birds',
    audioSrc: '/assets/game/ending/ending_p5.m4a',
    caption:
      'Hold one warm shard against the morning star. Above the clouds… the world still sings back. You are free.',
    durationMs: 13095,
    atmosphere: 'horizon',
    motionClass: 'ending-motion-horizon',
    accentClass: 'text-sky-100 border-sky-200/70',
    frames: [
      {
        image: '/assets/game/ending/ending_p5_horizon.jpg',
        alt: 'Lone hero standing atop a sunlit crystal ridge raising one glowing blue shard against a bright sunrise sky with soaring birds',
        motionClass: 'ending-motion-horizon',
      },
      {
        image: '/src/assets/images/ending_neutral_horizon_b_1798343468799.jpg',
        alt: 'Silhouette of the cloaked miner on a golden sunset mountain ridge overlooking misty alpine valleys and crystal peaks',
        motionClass: 'ending-motion-memorial',
      },
    ],
  },
];

export const GOOD_ENDING_ACTS: EndingActDef[] = [
  {
    id: 'good_p1',
    label: 'Dawn I',
    title: 'The Hidden Sanctuary',
    image: '/src/assets/images/ending_good_sanctuary_1798202847888.jpg',
    alt: 'Restored underground crystal sanctuary glowing with golden sunbeams and healed amethyst and turquoise pillars',
    audioSrc: '/assets/game/ending/ending_good_p1.m4a',
    caption:
      'Beneath the marrow of the mountain, where greed carved its silent scars… you stayed your hand. Before each hidden shrine, you mended what the first age broke. And now, the golden seals draw breath once more… and unbar the long-shut sky.',
    durationMs: 27645,
    atmosphere: 'sanctuary',
    motionClass: 'ending-motion-surface',
    accentClass: 'text-amber-100 border-amber-300/70',
    frames: [
      {
        image: '/src/assets/images/ending_good_sanctuary_1798202847888.jpg',
        alt: 'Restored underground crystal sanctuary glowing with golden sunbeams and healed amethyst and turquoise pillars',
        motionClass: 'ending-motion-surface',
      },
      {
        image: '/src/assets/images/ending_good_sanctuary_b_1798343428495.jpg',
        alt: 'Radiant golden rune seal glowing vividly across a towering amethyst and turquoise sanctuary pillar',
        motionClass: 'ending-motion-memorial',
      },
    ],
  },
  {
    id: 'good_p2',
    label: 'Dawn II',
    title: 'Living Light',
    image: '/src/assets/images/ending_good_healing_1798202847950.jpg',
    alt: 'Subterranean cavern transformed into a living garden of glowing crystals, waterfalls, and rising spirit lanterns',
    audioSrc: '/assets/game/ending/ending_good_p2.m4a',
    caption:
      'Hark… the bitter depths give way to clear water. Where cursed glass once drank the sun, frail spirit-lanterns ascend in quiet procession… rising from the ash of forgotten toil, into a morning the old lords never dared to dream.',
    durationMs: 26565,
    atmosphere: 'healing',
    motionClass: 'ending-motion-break',
    accentClass: 'text-emerald-100 border-emerald-300/70',
    frames: [
      {
        image: '/src/assets/images/ending_good_healing_1798202847950.jpg',
        alt: 'Subterranean cavern transformed into a living garden of glowing crystals, waterfalls, and rising spirit lanterns',
        motionClass: 'ending-motion-break',
      },
      {
        image: '/src/assets/images/ending_good_healing_b_1798343428751.jpg',
        alt: 'Clear subterranean river beneath cascading waterfalls as spirit lanterns ascend toward the open morning sky',
        motionClass: 'ending-motion-surface',
      },
    ],
  },
  {
    id: 'good_p3',
    label: 'Dawn III',
    title: 'Voices Set Free',
    image: '/src/assets/images/ending_good_reunion_1798202849408.jpg',
    alt: 'Smiling spirit silhouettes of fallen miners glowing warmly behind the hero holding a radiant clear shard at sunrise',
    audioSrc: '/assets/game/ending/ending_good_p3.m4a',
    caption:
      'Not a single lantern shall wander lost within the dark. Those who swung till their bones turned to stone… rise softly at your back, unchained at last. Your duty is borne. Their long vigil… is done.',
    durationMs: 24905,
    atmosphere: 'reunion',
    motionClass: 'ending-motion-memorial',
    accentClass: 'text-amber-100 border-amber-200/75',
    frames: [
      {
        image: '/src/assets/images/ending_good_reunion_1798202849408.jpg',
        alt: 'Smiling spirit silhouettes of fallen miners glowing warmly behind the hero holding a radiant clear shard at sunrise',
        motionClass: 'ending-motion-memorial',
      },
      {
        image: '/src/assets/images/ending_good_reunion_b_1798343429369.jpg',
        alt: 'Ghostly fallen miners smiling and dissolving into warm golden sparks behind the hero cradling a radiant blue shard',
        motionClass: 'ending-motion-horizon',
      },
    ],
  },
  {
    id: 'good_p4',
    label: 'Dawn IV',
    title: 'The Restored World',
    image: '/src/assets/images/ending_good_horizon_1798202849571.jpg',
    alt: 'Thriving sunlit mountain kingdom beside waterfalls and crystal spires beneath a clear golden-blue morning sky',
    audioSrc: '/assets/game/ending/ending_good_p4.m4a',
    caption:
      'So the deep lies still beneath wild bloom, and the crystal binds the earth no more. Instead, it crowns the spires of a gentle age. Bear forth the dawn, Crystal Breaker… for the world has learned to sing again.',
    durationMs: 25625,
    atmosphere: 'kingdom',
    motionClass: 'ending-motion-horizon',
    accentClass: 'text-sky-100 border-amber-300/80',
    frames: [
      {
        image: '/src/assets/images/ending_good_horizon_1798202849571.jpg',
        alt: 'Thriving sunlit mountain kingdom beside waterfalls and crystal spires beneath a clear golden-blue morning sky',
        motionClass: 'ending-motion-horizon',
      },
      {
        image: '/src/assets/images/ending_good_horizon_b_1798343429428.jpg',
        alt: 'Soaring aerial vista over sunlit crystal-spire valleys, cascading waterfalls, and white birds in clear dawn light',
        motionClass: 'ending-motion-surface',
      },
    ],
  },
];

export const BAD_ENDING_ACTS: EndingActDef[] = [
  {
    id: 'bad_p1',
    label: 'Ruin I',
    title: 'The Cursed Breach',
    image: '/src/assets/images/ending_bad_fracture_1798202849504.jpg',
    alt: 'Collapsing obsidian cavern torn open by crimson lightning as a miner clutches a cursed pulsing dark crystal shard',
    audioSrc: '/assets/game/ending/ending_bad_p1.m4a',
    caption:
      'In the hush behind the walls, where the ancients sealed their shame… you hungered for what was forbidden. Seal after seal, you shattered the mercy of the deep. Now the dark glass stirs… and remembers the shape of your grasp.',
    durationMs: 27295,
    atmosphere: 'fracture',
    motionClass: 'ending-motion-strike',
    accentClass: 'text-rose-200 border-rose-400/75',
    frames: [
      {
        image: '/src/assets/images/ending_bad_fracture_1798202849504.jpg',
        alt: 'Collapsing obsidian cavern torn open by crimson lightning as a miner clutches a cursed pulsing dark crystal shard',
        motionClass: 'ending-motion-strike',
      },
      {
        image: '/src/assets/images/ending_bad_fracture_b_1798343466306.jpg',
        alt: 'Jagged obsidian cavern floor erupting with crimson-violet shards and dark lightning curling around the miner gauntlet',
        motionClass: 'ending-motion-break',
      },
    ],
  },
  {
    id: 'bad_p2',
    label: 'Ruin II',
    title: 'Throne of Obsidian',
    image: '/src/assets/images/ending_bad_throne_1798202850282.jpg',
    alt: 'Hooded figure seated upon a jagged black obsidian and glowing crimson crystal throne gripping a darkened pickaxe',
    audioSrc: '/assets/game/ending/ending_bad_p2.m4a',
    caption:
      'Foolish breaker… the cavern was never built to keep you in. It was built to await a master. Now take your seat upon the jagged throne of obsidian… where every hollow echo kneels before your blackened iron.',
    durationMs: 25745,
    atmosphere: 'throne',
    motionClass: 'ending-motion-memorial',
    accentClass: 'text-rose-200 border-fuchsia-400/70',
    frames: [
      {
        image: '/src/assets/images/ending_bad_throne_1798202850282.jpg',
        alt: 'Hooded figure seated upon a jagged black obsidian and glowing crimson crystal throne gripping a darkened pickaxe',
        motionClass: 'ending-motion-memorial',
      },
      {
        image: '/src/assets/images/ending_bad_throne_b_1798343467216.jpg',
        alt: 'Hooded Keeper on the obsidian throne raising a blackened pickaxe scepter as glowing eyes open in shadowy arches',
        motionClass: 'ending-motion-surface',
      },
    ],
  },
  {
    id: 'bad_p3',
    label: 'Ruin III',
    title: 'Eclipse of Glass',
    image: '/src/assets/images/ending_bad_eclipse_1798202850355.jpg',
    alt: 'Shattered dark mirror sky reflecting a blood-red eclipsed sun above a wasteland of violet and obsidian spikes',
    audioSrc: '/assets/game/ending/ending_bad_p3.m4a',
    caption:
      'At last, the glass heavens gave way… yet brought no dawn. Only a wounded sun, bled crimson through a broken mirror sky, looking down upon a kingdom of thorns and silent stone.',
    durationMs: 22115,
    atmosphere: 'eclipse',
    motionClass: 'ending-motion-break',
    accentClass: 'text-rose-100 border-rose-500/75',
    frames: [
      {
        image: '/src/assets/images/ending_bad_eclipse_1798202850355.jpg',
        alt: 'Shattered dark mirror sky reflecting a blood-red eclipsed sun above a wasteland of violet and obsidian spikes',
        motionClass: 'ending-motion-break',
      },
      {
        image: '/src/assets/images/ending_bad_eclipse_b_1798343468201.jpg',
        alt: 'Blood-red solar eclipse corona shattering obsidian spires as crimson glass shards rain through drifting ash',
        motionClass: 'ending-motion-horizon',
      },
    ],
  },
  {
    id: 'bad_p4',
    label: 'Ruin IV',
    title: 'Ashen Silence',
    image: '/src/assets/images/ending_bad_ruin_1798202850670.jpg',
    alt: 'Cracked lantern with a dying crimson ember beside an abandoned miner helmet in a vast dark ruined crystal vault',
    audioSrc: '/assets/game/ending/ending_bad_p4.m4a',
    caption:
      'Every vein is bled dry. Every lantern lies cold in the ash. Only one dying ember remembers the light that might have been… and soon, even that shall fade into the dark.',
    durationMs: 23745,
    atmosphere: 'ruin',
    motionClass: 'ending-motion-horizon',
    accentClass: 'text-slate-200 border-rose-400/60',
    frames: [
      {
        image: '/src/assets/images/ending_bad_ruin_1798202850670.jpg',
        alt: 'Cracked lantern with a dying crimson ember beside an abandoned miner helmet in a vast dark ruined crystal vault',
        motionClass: 'ending-motion-horizon',
      },
      {
        image: '/src/assets/images/ending_bad_ruin_b_1798343468107.jpg',
        alt: 'Close-up of a cracked brass lantern whose final crimson ember fades into curling black smoke and falling ash',
        motionClass: 'ending-motion-memorial',
      },
    ],
  },
];

export const ENDING_DEFINITIONS: Record<EndingId, EndingDefinition> = {
  good: {
    id: 'good',
    badge: 'Good Ending',
    title: 'Dawn of the Restored World',
    tagline: 'Seal the hidden shrines behind secret walls to heal the crystal depths.',
    coverImage: '/src/assets/images/ending_good_horizon_1798202849571.jpg',
    finalHeadline: 'True Ending · Harmony Restored',
    finalSubtext: 'You healed the secret shrines and led every lost lantern home.',
    tone: 'good',
    summaryHint:
      'Visit all 10 realms, unlock all 50 journal entries, breach 3 Secret Walls & restore 3 Harmony Seals (more Seals than Marks).',
    acts: GOOD_ENDING_ACTS,
    chords: [
      [146.83, 220.0, 293.66], // D radiant
      [164.81, 246.94, 329.63], // E open sky
      [196.0, 293.66, 392.0], // G luminous
      [146.83, 220.0, 369.99], // D major resolve
    ],
  },
  neutral: {
    id: 'neutral',
    badge: 'Neutral Ending',
    title: 'Beyond the Mines: Freedom & Memory',
    tagline: 'Break the Final Shard, escape at dawn, and honor the brave miners.',
    coverImage: '/assets/game/ending/ending_p5_horizon.jpg',
    finalHeadline: 'You Are Free',
    finalSubtext: 'Crystal Breaker · Neutral Ending',
    tone: 'neutral',
    summaryHint:
      'Visit all 10 realms, unlock all 50 journal entries, and open or seal at least 1 Secret Wall.',
    acts: NEUTRAL_ENDING_ACTS,
    chords: [
      [110.0, 164.81, 220.0], // A minor dramatic
      [146.83, 220.0, 293.66], // D radiant break
      [164.81, 246.94, 329.63], // E open dawn
      [130.81, 196.0, 261.63], // C warm memorial
      [146.83, 220.0, 369.99], // D major triumphant
    ],
  },
  bad: {
    id: 'bad',
    badge: 'Bad Ending',
    title: 'The Crown of Cracked Glass',
    tagline: 'Crack forbidden seams inside secret walls until the dark claims the mines.',
    coverImage: '/src/assets/images/ending_bad_eclipse_1798202850355.jpg',
    finalHeadline: 'Bad Ending · Keeper of Shadows',
    finalSubtext: 'Greed broke the last seal. The cavern crowned a darker master.',
    tone: 'bad',
    summaryHint:
      'Visit all 10 realms, unlock all 50 journal entries, and crack 3 Forbidden Seams (or 2 Marks + 3 catches).',
    acts: BAD_ENDING_ACTS,
    chords: [
      [92.5, 130.81, 174.61], // F# diminished tension
      [82.41, 123.47, 155.56], // E minor heavy
      [73.42, 110.0, 155.56], // D tritone eclipse
      [65.41, 98.0, 123.47], // C cold ash
    ],
  },
};

export const TOTAL_REALMS_FOR_ENDING = ENVIRONMENTS.length;
export const TOTAL_JOURNAL_FOR_ENDING = JOURNAL_ENTRIES.length;

export function getVisitedEnvironmentCount(state: GameState): number {
  const validIds = new Set(ENVIRONMENTS.map((env) => env.id));
  const visited = new Set<string>();
  for (const id of state.visitedEnvironments ?? []) {
    if (validIds.has(id)) visited.add(id);
  }
  if (state.currentEnvironmentId && validIds.has(state.currentEnvironmentId)) {
    visited.add(state.currentEnvironmentId);
  }
  if (visited.size === 0 && validIds.has('cavern')) {
    visited.add('cavern');
  }
  return visited.size;
}

export function getUnlockedJournalCount(state: GameState): number {
  return JOURNAL_ENTRIES.filter((entry) => isJournalEntryUnlocked(entry.id, state)).length;
}

export function isEndingSeen(endingId: EndingId, state: GameState): boolean {
  if (state.endingsSeen?.[endingId]) return true;
  if (endingId === 'neutral' && state.endingSeen) return true;
  return false;
}

export function evaluateEnding(endingId: EndingId, state: GameState): EndingEvaluation {
  const seen = isEndingSeen(endingId, state);
  const visitedRealms = getVisitedEnvironmentCount(state);
  const realmsMet = visitedRealms >= TOTAL_REALMS_FOR_ENDING;
  const journalUnlocked = getUnlockedJournalCount(state);
  const journalMet = journalUnlocked >= TOTAL_JOURNAL_FOR_ENDING;
  const foundationMet = realmsMet && journalMet;

  const wallsBroken = Math.max(0, state.secretWallsBroken ?? 0);
  const seals = Math.max(0, state.secretWallSeals ?? 0);
  const marks = Math.max(0, state.secretWallMarks ?? 0);
  const catches = Math.max(0, state.monsterEncounters ?? 0);

  const baseRequirements: EndingRequirementStatus[] = [
    {
      label: 'Realms visited',
      current: visitedRealms,
      target: TOTAL_REALMS_FOR_ENDING,
      met: realmsMet,
    },
    {
      label: 'Journal entries unlocked',
      current: journalUnlocked,
      target: TOTAL_JOURNAL_FOR_ENDING,
      met: journalMet,
    },
  ];

  if (endingId === 'good') {
    const reqs: EndingRequirementStatus[] = [
      ...baseRequirements,
      {
        label: 'Secret Walls opened',
        current: wallsBroken,
        target: 3,
        met: wallsBroken >= 3,
      },
      {
        label: 'Harmony Seals restored',
        current: seals,
        target: 3,
        met: seals >= 3,
      },
      {
        label: 'Seals exceed Marks',
        current: Math.max(0, seals - marks),
        target: 1,
        met: seals > marks,
      },
    ];
    const unlocked = foundationMet && wallsBroken >= 3 && seals >= 3 && seals > marks;
    return {
      id: 'good',
      unlocked,
      seen,
      requirements: reqs,
      unlockedByRule: 'All 10 realms, all 50 journal entries & 3+ Harmony Seals',
    };
  }

  if (endingId === 'bad') {
    const pureMarksPath = marks >= 3 && marks > seals;
    const recklessPath = marks >= 2 && catches >= 3;
    const unlocked = foundationMet && (pureMarksPath || recklessPath);
    const reqs: EndingRequirementStatus[] = [
      ...baseRequirements,
      {
        label: 'Forbidden Seams cracked',
        current: marks,
        target: 3,
        met: marks >= 3,
      },
      {
        label: 'Marks exceed Seals',
        current: Math.max(0, marks - seals),
        target: 1,
        met: marks > seals,
      },
      {
        label: 'Or: 2 Marks + Catches',
        current: catches,
        target: 3,
        met: recklessPath,
      },
    ];
    return {
      id: 'bad',
      unlocked,
      seen,
      requirements: reqs,
      unlockedByRule: 'All 10 realms, all 50 journal entries & 3+ Forbidden Seams',
    };
  }

  // Neutral Ending — requires visiting all realms, unlocking all journal entries, and opening/sealing a secret wall
  const wallMet = wallsBroken >= 1;
  const unlocked = foundationMet && wallMet;
  const reqs: EndingRequirementStatus[] = [
    ...baseRequirements,
    {
      label: 'Secret Wall opened or sealed',
      current: wallsBroken,
      target: 1,
      met: wallMet,
    },
  ];
  return {
    id: 'neutral',
    unlocked,
    seen,
    requirements: reqs,
    unlockedByRule: 'All 10 realms, all 50 journal entries & 1+ Secret Wall',
  };
}

export function getAllEndingEvaluations(state: GameState): EndingEvaluation[] {
  return ENDING_ORDER.map((id) => evaluateEnding(id, state));
}

export function getPreferredEndingId(state: GameState): EndingId {
  if (state.lastEndingId && evaluateEnding(state.lastEndingId, state).unlocked) {
    return state.lastEndingId;
  }
  const good = evaluateEnding('good', state);
  if (good.unlocked) return 'good';
  const bad = evaluateEnding('bad', state);
  if (bad.unlocked) return 'bad';
  return 'neutral';
}

export function getUnlockedEndingCount(state: GameState): number {
  return ENDING_ORDER.filter((id) => evaluateEnding(id, state).unlocked).length;
}

export function parseEndingQueryParam(search: string): EndingId | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const raw = params.get('ending')?.trim().toLowerCase();
  if (!raw) return null;
  if (raw === '1' || raw === 'neutral') return 'neutral';
  if (raw === 'good' || raw === 'true') return 'good';
  if (raw === 'bad' || raw === 'dark') return 'bad';
  return null;
}
