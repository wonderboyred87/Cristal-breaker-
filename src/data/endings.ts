import { EndingId, GameState } from '../types/game';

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
  },
];

export const GOOD_ENDING_ACTS: EndingActDef[] = [
  {
    id: 'good_p1',
    label: 'Dawn I',
    title: 'The Hidden Sanctuary',
    image: '/src/assets/images/ending_good_sanctuary_1798202847888.jpg',
    alt: 'Restored underground crystal sanctuary glowing with golden sunbeams and healed amethyst and turquoise pillars',
    caption:
      'Behind every hidden wall, you chose harmony over greed. Now the ancient seals awaken in gold and open the sky.',
    durationMs: 9200,
    atmosphere: 'sanctuary',
    motionClass: 'ending-motion-surface',
    accentClass: 'text-amber-100 border-amber-300/70',
  },
  {
    id: 'good_p2',
    label: 'Dawn II',
    title: 'Living Light',
    image: '/src/assets/images/ending_good_healing_1798202847950.jpg',
    alt: 'Subterranean cavern transformed into a living garden of glowing crystals, waterfalls, and rising spirit lanterns',
    caption:
      'Waters run clear beneath the mountain. Spirit lanterns lift gently from the deep toward an endless blue morning.',
    durationMs: 9200,
    atmosphere: 'healing',
    motionClass: 'ending-motion-break',
    accentClass: 'text-emerald-100 border-emerald-300/70',
  },
  {
    id: 'good_p3',
    label: 'Dawn III',
    title: 'Voices Set Free',
    image: '/src/assets/images/ending_good_reunion_1798202849408.jpg',
    alt: 'Smiling spirit silhouettes of fallen miners glowing warmly behind the hero holding a radiant clear shard at sunrise',
    caption:
      'Not one soul lingers in shadow. Those who swung before you step into the warm light beside you, finally whole.',
    durationMs: 10200,
    atmosphere: 'reunion',
    motionClass: 'ending-motion-memorial',
    accentClass: 'text-amber-100 border-amber-200/75',
  },
  {
    id: 'good_p4',
    label: 'Dawn IV',
    title: 'The Restored World',
    image: '/src/assets/images/ending_good_horizon_1798202849571.jpg',
    alt: 'Thriving sunlit mountain kingdom beside waterfalls and crystal spires beneath a clear golden-blue morning sky',
    caption:
      'The mines rest beneath wildflowers. Shards no longer bind the earth—they light the spires of a newborn dawn.',
    durationMs: 11200,
    atmosphere: 'kingdom',
    motionClass: 'ending-motion-horizon',
    accentClass: 'text-sky-100 border-amber-300/80',
  },
];

export const BAD_ENDING_ACTS: EndingActDef[] = [
  {
    id: 'bad_p1',
    label: 'Ruin I',
    title: 'The Cursed Breach',
    image: '/src/assets/images/ending_bad_fracture_1798202849504.jpg',
    alt: 'Collapsing obsidian cavern torn open by crimson lightning as a miner clutches a cursed pulsing dark crystal shard',
    caption:
      'You cracked every forbidden seam behind the walls for power. Now the dark glass answers—and refuses to close.',
    durationMs: 9200,
    atmosphere: 'fracture',
    motionClass: 'ending-motion-strike',
    accentClass: 'text-rose-200 border-rose-400/75',
  },
  {
    id: 'bad_p2',
    label: 'Ruin II',
    title: 'Throne of Obsidian',
    image: '/src/assets/images/ending_bad_throne_1798202850282.jpg',
    alt: 'Hooded figure seated upon a jagged black obsidian and glowing crimson crystal throne gripping a darkened pickaxe',
    caption:
      'The cavern did not trap a prisoner. It crowned a new Keeper. Every echo bends beneath your cursed pickaxe.',
    durationMs: 9600,
    atmosphere: 'throne',
    motionClass: 'ending-motion-memorial',
    accentClass: 'text-rose-200 border-fuchsia-400/70',
  },
  {
    id: 'bad_p3',
    label: 'Ruin III',
    title: 'Eclipse of Glass',
    image: '/src/assets/images/ending_bad_eclipse_1798202850355.jpg',
    alt: 'Shattered dark mirror sky reflecting a blood-red eclipsed sun above a wasteland of violet and obsidian spikes',
    caption:
      'When the sky broke at last, it brought no sunrise—only jagged mirror shards bleeding crimson over a silent valley.',
    durationMs: 9800,
    atmosphere: 'eclipse',
    motionClass: 'ending-motion-break',
    accentClass: 'text-rose-100 border-rose-500/75',
  },
  {
    id: 'bad_p4',
    label: 'Ruin IV',
    title: 'Ashen Silence',
    image: '/src/assets/images/ending_bad_ruin_1798202850670.jpg',
    alt: 'Cracked lantern with a dying crimson ember beside an abandoned miner helmet in a vast dark ruined crystal vault',
    caption:
      'Every vein drained to dust. Only a dying ember remembers the light that could have been saved.',
    durationMs: 10800,
    atmosphere: 'ruin',
    motionClass: 'ending-motion-horizon',
    accentClass: 'text-slate-200 border-rose-400/60',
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
    summaryHint: 'Breach 3 Secret Walls & restore 3 Harmony Seals (more Seals than Marks).',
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
    summaryHint: 'Break 25 veins OR unlock a 2nd mining realm.',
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
    summaryHint: 'Crack 3 Forbidden Seams (more Marks than Seals), OR 2 Marks + 3 Catches.',
    acts: BAD_ENDING_ACTS,
    chords: [
      [92.5, 130.81, 174.61], // F# diminished tension
      [82.41, 123.47, 155.56], // E minor heavy
      [73.42, 110.0, 155.56], // D tritone eclipse
      [65.41, 98.0, 123.47], // C cold ash
    ],
  },
};

export function isEndingSeen(endingId: EndingId, state: GameState): boolean {
  if (state.endingsSeen?.[endingId]) return true;
  if (endingId === 'neutral' && state.endingSeen) return true;
  return false;
}

export function evaluateEnding(endingId: EndingId, state: GameState): EndingEvaluation {
  const seen = isEndingSeen(endingId, state);
  const wallsBroken = Math.max(0, state.secretWallsBroken ?? 0);
  const seals = Math.max(0, state.secretWallSeals ?? 0);
  const marks = Math.max(0, state.secretWallMarks ?? 0);
  const realmsUnlocked = Math.max(1, state.unlockedEnvironments?.length ?? 1);
  const broken = Math.max(0, state.totalMaterialsBroken ?? 0);
  const catches = Math.max(0, state.monsterEncounters ?? 0);

  if (endingId === 'good') {
    const reqs: EndingRequirementStatus[] = [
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
        label: 'Seals exceed Forbidden Marks',
        current: Math.max(0, seals - marks),
        target: 1,
        met: seals > marks,
      },
    ];
    const unlocked = seen || (wallsBroken >= 3 && seals >= 3 && seals > marks);
    return {
      id: 'good',
      unlocked,
      seen,
      requirements: reqs,
      unlockedByRule: 'Restore 3+ Harmony Seals behind Secret Walls',
    };
  }

  if (endingId === 'bad') {
    const pureMarksPath = marks >= 3 && marks > seals;
    const recklessPath = marks >= 2 && catches >= 3;
    const unlocked = seen || pureMarksPath || recklessPath;
    const reqs: EndingRequirementStatus[] = [
      {
        label: 'Forbidden Seams cracked',
        current: marks,
        target: 3,
        met: marks >= 3,
      },
      {
        label: 'Marks exceed Harmony Seals',
        current: Math.max(0, marks - seals),
        target: 1,
        met: marks > seals,
      },
      {
        label: 'Or: 2 Marks + Monster catches',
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
      unlockedByRule: 'Crack 3+ Forbidden Seams (or 2 + 3 catches)',
    };
  }

  // Neutral Ending
  const veinMet = broken >= 25;
  const realmMet = realmsUnlocked >= 2;
  const unlocked = seen || veinMet || realmMet;
  const reqs: EndingRequirementStatus[] = [
    {
      label: 'Veins shattered',
      current: broken,
      target: 25,
      met: veinMet,
    },
    {
      label: 'Or: Realms unlocked',
      current: realmsUnlocked,
      target: 2,
      met: realmMet,
    },
  ];
  return {
    id: 'neutral',
    unlocked,
    seen,
    requirements: reqs,
    unlockedByRule: 'Break 25 veins or unlock a 2nd realm',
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
