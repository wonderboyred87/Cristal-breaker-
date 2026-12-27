export type RealmLeadVoice =
  | 'kalimba'
  | 'banjo_twang'
  | 'ice_bell'
  | 'temple_marimba'
  | 'music_box'
  | 'forge_brass'
  | 'synth_arp'
  | 'sky_harp'
  | 'acid_squelch'
  | 'cosmic_lead';

export type RealmPadVoice =
  | 'cavern_warm'
  | 'desert_sun'
  | 'ice_glass'
  | 'temple_drone'
  | 'mushroom_dream'
  | 'magma_dark'
  | 'neon_analog'
  | 'sky_airy'
  | 'toxic_grit'
  | 'cosmic_nebula';

export type RealmBassVoice = 'soft_sub' | 'twang_walk' | 'crystal_low' | 'forge_rumble' | 'synth_octave';

export type RealmPercVoice =
  | 'cavern_pulse'
  | 'woodblock_gallop'
  | 'frost_chime'
  | 'taiko_shaker'
  | 'spore_pop'
  | 'anvil_clang'
  | 'electro_kit'
  | 'wind_tick'
  | 'steam_piston'
  | 'pulsar_ping';

export interface RealmChord {
  pad: number[];
  bass: [number, number];
}

export interface RealmMusicProfile {
  envId: string;
  trackTitle: string;
  mood: string;
  musicalKey: string;
  stepMs: number;
  filterHz: number;
  delayA: number;
  delayB: number;
  delayFeedback: number;
  delayWet: number;
  reverbSend: number;
  leadVoice: RealmLeadVoice;
  padVoice: RealmPadVoice;
  bassVoice: RealmBassVoice;
  percVoice: RealmPercVoice;
  padGain: number;
  bassGain: number;
  leadGain: number;
  percGain: number;
  padDurationSteps: number;
  bassSteps: { step: number; slot: 0 | 1; durSteps: number; gainMult: number }[];
  percSteps: number[];
  secondaryPercSteps: number[];
  arpeggioHarmony: boolean;
  sparkleOctaveOnStep4: boolean;
  chords: RealmChord[];
  motifA: (number | null)[];
  motifB: (number | null)[];
}

export const REALM_MUSIC_PROFILES: Record<string, RealmMusicProfile> = {
  // 1. Blue Crystal Cavern — Serene luminous grotto (D Minor, Kalimbic cavern pulse)
  cavern: {
    envId: 'cavern',
    trackTitle: 'Azure Echoes',
    mood: 'Calm crystalline wonder',
    musicalKey: 'D Minor',
    stepMs: 340,
    filterHz: 1480,
    delayA: 0.51,
    delayB: 0.37,
    delayFeedback: 0.28,
    delayWet: 0.24,
    reverbSend: 0.34,
    leadVoice: 'kalimba',
    padVoice: 'cavern_warm',
    bassVoice: 'soft_sub',
    percVoice: 'cavern_pulse',
    padGain: 0.2,
    bassGain: 0.3,
    leadGain: 0.18,
    percGain: 0.13,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 3.0, gainMult: 1.0 },
      { step: 6, slot: 1, durSteps: 1.8, gainMult: 0.68 },
      { step: 8, slot: 0, durSteps: 2.6, gainMult: 0.92 },
      { step: 14, slot: 1, durSteps: 1.5, gainMult: 0.6 },
    ],
    percSteps: [0, 8],
    secondaryPercSteps: [],
    arpeggioHarmony: false,
    sparkleOctaveOnStep4: true,
    chords: [
      { pad: [146.83, 220.0, 261.63, 329.63], bass: [73.42, 110.0] },
      { pad: [116.54, 174.61, 220.0, 293.66], bass: [58.27, 87.31] },
      { pad: [196.0, 233.08, 293.66, 349.23], bass: [98.0, 73.42] },
      { pad: [110.0, 164.81, 220.0, 261.63], bass: [55.0, 82.41] },
    ],
    motifA: [
      293.66, null, 440.0, null, 349.23, null, 329.63, 293.66,
      null, null, 392.0, null, 349.23, null, 329.63, null,
      293.66, null, 440.0, null, 523.25, null, 440.0, null,
      392.0, null, 349.23, 329.63, 293.66, null, null, null,
    ],
    motifB: [
      440.0, null, 523.25, null, 587.33, null, 440.0, null,
      392.0, null, 349.23, null, 329.63, null, 293.66, null,
      349.23, null, 440.0, null, 392.0, null, 329.63, null,
      293.66, null, 261.63, null, 220.0, null, null, null,
    ],
  },

  // 2. Wild West Desert Mine — Sun-baked canyon western twang (G Mixolydian, Banjo & Gallop)
  desert: {
    envId: 'desert',
    trackTitle: 'Red Rock Gallop',
    mood: 'Dusty frontier western twang',
    musicalKey: 'G Mixolydian',
    stepMs: 285,
    filterHz: 1850,
    delayA: 0.42,
    delayB: 0.285,
    delayFeedback: 0.22,
    delayWet: 0.2,
    reverbSend: 0.24,
    leadVoice: 'banjo_twang',
    padVoice: 'desert_sun',
    bassVoice: 'twang_walk',
    percVoice: 'woodblock_gallop',
    padGain: 0.16,
    bassGain: 0.3,
    leadGain: 0.2,
    percGain: 0.16,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 2.0, gainMult: 1.0 },
      { step: 4, slot: 1, durSteps: 1.8, gainMult: 0.85 },
      { step: 8, slot: 0, durSteps: 2.0, gainMult: 0.96 },
      { step: 12, slot: 1, durSteps: 1.6, gainMult: 0.82 },
      { step: 14, slot: 0, durSteps: 1.0, gainMult: 0.6 },
    ],
    percSteps: [0, 3, 6, 8, 11, 14],
    secondaryPercSteps: [4, 12],
    arpeggioHarmony: false,
    sparkleOctaveOnStep4: false,
    chords: [
      { pad: [196.0, 246.94, 293.66, 349.23], bass: [98.0, 146.83] }, // G7
      { pad: [174.61, 220.0, 261.63, 349.23], bass: [87.31, 130.81] }, // F
      { pad: [130.81, 196.0, 261.63, 329.63], bass: [65.41, 98.0] }, // C
      { pad: [146.83, 196.0, 293.66, 349.23], bass: [73.42, 110.0] }, // Dm/G feel
    ],
    motifA: [
      392.0, null, 293.66, 349.23, 392.0, null, 440.0, null,
      349.23, null, 293.66, null, 261.63, 293.66, 349.23, null,
      329.63, null, 261.63, 293.66, 392.0, null, 349.23, 329.63,
      293.66, null, 246.94, null, 196.0, null, null, null,
    ],
    motifB: [
      493.88, null, 392.0, 440.0, 493.88, null, 587.33, null,
      523.25, null, 440.0, null, 392.0, null, 349.23, null,
      392.0, 440.0, 493.88, null, 392.0, null, 349.23, null,
      293.66, null, 261.63, 246.94, 196.0, null, null, null,
    ],
  },

  // 3. Frozen Crystal Mountains — High glacial shimmering chimes (F# Lydian, Ice Bells)
  frozen: {
    envId: 'frozen',
    trackTitle: 'Glacier Chimes',
    mood: 'Crisp high-altitude frost',
    musicalKey: 'F# Lydian',
    stepMs: 365,
    filterHz: 2450,
    delayA: 0.62,
    delayB: 0.43,
    delayFeedback: 0.36,
    delayWet: 0.3,
    reverbSend: 0.44,
    leadVoice: 'ice_bell',
    padVoice: 'ice_glass',
    bassVoice: 'crystal_low',
    percVoice: 'frost_chime',
    padGain: 0.19,
    bassGain: 0.24,
    leadGain: 0.16,
    percGain: 0.09,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 5.0, gainMult: 1.0 },
      { step: 8, slot: 1, durSteps: 4.5, gainMult: 0.8 },
    ],
    percSteps: [0, 6, 12],
    secondaryPercSteps: [3, 9, 15],
    arpeggioHarmony: true,
    sparkleOctaveOnStep4: true,
    chords: [
      { pad: [185.0, 277.18, 369.99, 466.16], bass: [92.5, 138.59] }, // F#maj
      { pad: [164.81, 246.94, 329.63, 415.3], bass: [82.41, 123.47] }, // Eadd9
      { pad: [155.56, 233.08, 311.13, 369.99], bass: [77.78, 116.54] }, // D#m7
      { pad: [207.65, 246.94, 311.13, 369.99], bass: [103.83, 138.59] }, // G#m7
    ],
    motifA: [
      739.99, null, null, 622.25, null, 554.37, null, null,
      659.25, null, 493.88, null, 554.37, null, null, null,
      622.25, null, 739.99, null, 830.61, null, 739.99, null,
      622.25, null, 554.37, null, 466.16, null, null, null,
    ],
    motifB: [
      830.61, null, 739.99, null, 622.25, null, 739.99, null,
      659.25, null, null, 554.37, null, 493.88, null, null,
      554.37, null, 622.25, null, 739.99, null, 622.25, null,
      554.37, null, 466.16, null, 369.99, null, null, null,
    ],
  },

  // 4. Ancient Temple Ruins — Sacred stone monoliths & wooden marimba (A Dorian, Taiko)
  temple: {
    envId: 'temple',
    trackTitle: 'Moss & Monolith',
    mood: 'Sacred ancient ritual',
    musicalKey: 'A Dorian',
    stepMs: 320,
    filterHz: 1420,
    delayA: 0.48,
    delayB: 0.32,
    delayFeedback: 0.3,
    delayWet: 0.25,
    reverbSend: 0.36,
    leadVoice: 'temple_marimba',
    padVoice: 'temple_drone',
    bassVoice: 'soft_sub',
    percVoice: 'taiko_shaker',
    padGain: 0.18,
    bassGain: 0.28,
    leadGain: 0.2,
    percGain: 0.16,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 3.5, gainMult: 1.0 },
      { step: 6, slot: 0, durSteps: 1.6, gainMult: 0.72 },
      { step: 8, slot: 1, durSteps: 3.2, gainMult: 0.88 },
      { step: 14, slot: 0, durSteps: 1.5, gainMult: 0.68 },
    ],
    percSteps: [0, 6, 8, 12],
    secondaryPercSteps: [2, 4, 10, 14],
    arpeggioHarmony: false,
    sparkleOctaveOnStep4: false,
    chords: [
      { pad: [110.0, 164.81, 220.0, 329.63], bass: [55.0, 82.41] }, // A5 drone
      { pad: [146.83, 196.0, 293.66, 329.63], bass: [73.42, 110.0] }, // Dsus2
      { pad: [130.81, 196.0, 246.94, 329.63], bass: [65.41, 98.0] }, // Cmaj7
      { pad: [123.47, 164.81, 220.0, 293.66], bass: [61.74, 92.5] }, // Bm7/E feel
    ],
    motifA: [
      440.0, null, 392.0, null, 329.63, null, 293.66, 329.63,
      null, null, 440.0, null, 493.88, null, 392.0, null,
      329.63, null, 392.0, null, 440.0, null, 587.33, null,
      523.25, null, 493.88, 392.0, 329.63, null, null, null,
    ],
    motifB: [
      587.33, null, 493.88, null, 440.0, null, 392.0, null,
      329.63, 392.0, 440.0, null, 329.63, null, 293.66, null,
      392.0, null, 440.0, null, 493.88, null, 440.0, null,
      392.0, null, 329.63, null, 220.0, null, null, null,
    ],
  },

  // 5. Enchanted Mushroom Forest — Whimsical glowing music box (E Lydian, Spore pops)
  mushroom: {
    envId: 'mushroom',
    trackTitle: 'Sporelight Waltz',
    mood: 'Playful bioluminescent magic',
    musicalKey: 'E Lydian',
    stepMs: 300,
    filterHz: 1920,
    delayA: 0.45,
    delayB: 0.3,
    delayFeedback: 0.31,
    delayWet: 0.27,
    reverbSend: 0.35,
    leadVoice: 'music_box',
    padVoice: 'mushroom_dream',
    bassVoice: 'crystal_low',
    percVoice: 'spore_pop',
    padGain: 0.18,
    bassGain: 0.25,
    leadGain: 0.18,
    percGain: 0.13,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 2.2, gainMult: 1.0 },
      { step: 5, slot: 1, durSteps: 1.4, gainMult: 0.72 },
      { step: 8, slot: 0, durSteps: 2.0, gainMult: 0.9 },
      { step: 11, slot: 1, durSteps: 1.4, gainMult: 0.68 },
      { step: 14, slot: 0, durSteps: 1.2, gainMult: 0.6 },
    ],
    percSteps: [0, 5, 10, 13],
    secondaryPercSteps: [2, 8],
    arpeggioHarmony: true,
    sparkleOctaveOnStep4: true,
    chords: [
      { pad: [164.81, 207.65, 246.94, 311.13], bass: [82.41, 123.47] }, // Emaj7
      { pad: [185.0, 233.08, 277.18, 369.99], bass: [92.5, 138.59] }, // F#
      { pad: [138.59, 207.65, 246.94, 329.63], bass: [69.3, 103.83] }, // C#m7
      { pad: [123.47, 185.0, 246.94, 311.13], bass: [61.74, 92.5] }, // Bmaj7
    ],
    motifA: [
      659.25, null, 739.99, 622.25, 493.88, null, 622.25, null,
      739.99, null, 659.25, null, 554.37, null, 493.88, null,
      415.3, null, 493.88, 554.37, 659.25, null, 739.99, null,
      622.25, null, 554.37, null, 493.88, null, null, null,
    ],
    motifB: [
      830.61, null, 739.99, null, 659.25, 622.25, 554.37, null,
      622.25, null, 739.99, null, 659.25, null, 493.88, null,
      554.37, null, 659.25, null, 739.99, null, 830.61, null,
      739.99, null, 622.25, null, 493.88, null, null, null,
    ],
  },

  // 6. Volcanic Magma Mine — Heavy molten brass & anvil forge (C Phrygian Dominant)
  volcano: {
    envId: 'volcano',
    trackTitle: 'Magma Anvil',
    mood: 'Fierce molten intensity',
    musicalKey: 'C Phrygian Dominant',
    stepMs: 250,
    filterHz: 1280,
    delayA: 0.375,
    delayB: 0.25,
    delayFeedback: 0.26,
    delayWet: 0.22,
    reverbSend: 0.3,
    leadVoice: 'forge_brass',
    padVoice: 'magma_dark',
    bassVoice: 'forge_rumble',
    percVoice: 'anvil_clang',
    padGain: 0.2,
    bassGain: 0.34,
    leadGain: 0.17,
    percGain: 0.18,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 2.0, gainMult: 1.0 },
      { step: 3, slot: 0, durSteps: 1.0, gainMult: 0.72 },
      { step: 6, slot: 1, durSteps: 1.5, gainMult: 0.9 },
      { step: 8, slot: 0, durSteps: 2.0, gainMult: 1.0 },
      { step: 12, slot: 1, durSteps: 1.8, gainMult: 0.88 },
      { step: 14, slot: 0, durSteps: 1.2, gainMult: 0.78 },
    ],
    percSteps: [0, 4, 8, 12],
    secondaryPercSteps: [2, 6, 10, 14, 15],
    arpeggioHarmony: false,
    sparkleOctaveOnStep4: false,
    chords: [
      { pad: [130.81, 164.81, 196.0, 261.63], bass: [65.41, 98.0] }, // C major/power
      { pad: [138.59, 174.61, 207.65, 277.18], bass: [69.3, 103.83] }, // Db Phrygian tension
      { pad: [116.54, 155.56, 196.0, 233.08], bass: [58.27, 87.31] }, // Bbm/Eb feel
      { pad: [138.59, 164.81, 196.0, 261.63], bass: [65.41, 69.3] }, // C -> Db snap
    ],
    motifA: [
      261.63, null, 277.18, null, 329.63, null, 277.18, 261.63,
      null, 196.0, null, 261.63, 277.18, null, 261.63, null,
      329.63, null, 349.23, null, 392.0, null, 349.23, 329.63,
      277.18, null, 261.63, null, 196.0, null, null, null,
    ],
    motifB: [
      392.0, null, 349.23, 329.63, 277.18, null, 261.63, null,
      277.18, null, 329.63, null, 261.63, null, 196.0, null,
      261.63, 277.18, 329.63, null, 349.23, null, 392.0, null,
      349.23, null, 277.18, null, 261.63, null, null, null,
    ],
  },

  // 7. Neon Underground City — Cyber-arcane outrun synthwave (B Minor, driving arps)
  neon: {
    envId: 'neon',
    trackTitle: 'Voltage Grid',
    mood: 'High-voltage cyber pulse',
    musicalKey: 'B Minor',
    stepMs: 220,
    filterHz: 2500,
    delayA: 0.33,
    delayB: 0.22,
    delayFeedback: 0.34,
    delayWet: 0.26,
    reverbSend: 0.26,
    leadVoice: 'synth_arp',
    padVoice: 'neon_analog',
    bassVoice: 'synth_octave',
    percVoice: 'electro_kit',
    padGain: 0.16,
    bassGain: 0.28,
    leadGain: 0.15,
    percGain: 0.17,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 0.9, gainMult: 1.0 },
      { step: 2, slot: 1, durSteps: 0.8, gainMult: 0.82 },
      { step: 4, slot: 0, durSteps: 0.9, gainMult: 0.96 },
      { step: 6, slot: 1, durSteps: 0.8, gainMult: 0.82 },
      { step: 8, slot: 0, durSteps: 0.9, gainMult: 1.0 },
      { step: 10, slot: 1, durSteps: 0.8, gainMult: 0.82 },
      { step: 12, slot: 0, durSteps: 0.9, gainMult: 0.96 },
      { step: 14, slot: 1, durSteps: 0.8, gainMult: 0.84 },
    ],
    percSteps: [0, 4, 8, 12],
    secondaryPercSteps: [2, 6, 10, 14],
    arpeggioHarmony: true,
    sparkleOctaveOnStep4: false,
    chords: [
      { pad: [123.47, 185.0, 246.94, 293.66], bass: [61.74, 123.47] }, // Bm
      { pad: [196.0, 246.94, 293.66, 369.99], bass: [98.0, 196.0] }, // Gmaj7
      { pad: [146.83, 220.0, 293.66, 369.99], bass: [73.42, 146.83] }, // D
      { pad: [164.81, 220.0, 277.18, 329.63], bass: [82.41, 164.81] }, // A/E
    ],
    motifA: [
      493.88, 369.99, 293.66, 493.88, 440.0, 369.99, 293.66, 440.0,
      392.0, 293.66, 246.94, 392.0, 369.99, 293.66, 246.94, 369.99,
      587.33, 440.0, 369.99, 587.33, 493.88, 440.0, 369.99, 493.88,
      440.0, 369.99, 329.63, 293.66, 329.63, null, 246.94, null,
    ],
    motifB: [
      587.33, null, 493.88, 440.0, 369.99, null, 440.0, 493.88,
      587.33, null, 659.25, null, 493.88, null, 440.0, null,
      493.88, 369.99, 493.88, 587.33, 659.25, null, 587.33, 493.88,
      440.0, null, 369.99, null, 293.66, null, null, null,
    ],
  },

  // 8. Floating Crystal Islands — Soaring sunlit sky harp (F Major / Lydian)
  sky: {
    envId: 'sky',
    trackTitle: 'Cloudspire Harp',
    mood: 'Airy uplifting skyward flight',
    musicalKey: 'F Major',
    stepMs: 290,
    filterHz: 2250,
    delayA: 0.435,
    delayB: 0.29,
    delayFeedback: 0.32,
    delayWet: 0.28,
    reverbSend: 0.42,
    leadVoice: 'sky_harp',
    padVoice: 'sky_airy',
    bassVoice: 'crystal_low',
    percVoice: 'wind_tick',
    padGain: 0.19,
    bassGain: 0.22,
    leadGain: 0.18,
    percGain: 0.08,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 4.0, gainMult: 1.0 },
      { step: 8, slot: 1, durSteps: 3.5, gainMult: 0.85 },
    ],
    percSteps: [0, 8],
    secondaryPercSteps: [4, 12],
    arpeggioHarmony: true,
    sparkleOctaveOnStep4: true,
    chords: [
      { pad: [174.61, 220.0, 261.63, 329.63], bass: [87.31, 130.81] }, // Fmaj7
      { pad: [196.0, 246.94, 293.66, 392.0], bass: [98.0, 146.83] }, // G6
      { pad: [164.81, 196.0, 246.94, 329.63], bass: [82.41, 123.47] }, // Em7
      { pad: [220.0, 261.63, 329.63, 392.0], bass: [110.0, 164.81] }, // Am7
    ],
    motifA: [
      523.25, 659.25, 698.46, null, 783.99, null, 698.46, 659.25,
      587.33, null, 659.25, null, 783.99, null, 880.0, null,
      783.99, 659.25, 587.33, null, 523.25, null, 659.25, null,
      698.46, null, 659.25, 587.33, 523.25, null, null, null,
    ],
    motifB: [
      880.0, null, 783.99, 698.46, 659.25, null, 587.33, 523.25,
      587.33, null, 659.25, null, 783.99, null, 659.25, null,
      698.46, 783.99, 880.0, null, 1046.5, null, 880.0, null,
      783.99, null, 659.25, null, 523.25, null, null, null,
    ],
  },

  // 9. Toxic Industrial Mine — Grinding caustic pistons & acid synth (C# Locrian)
  toxic: {
    envId: 'toxic',
    trackTitle: 'Caustic Piston',
    mood: 'Uneasy industrial refinery',
    musicalKey: 'C# Minor / Locrian',
    stepMs: 265,
    filterHz: 1450,
    delayA: 0.397,
    delayB: 0.265,
    delayFeedback: 0.33,
    delayWet: 0.26,
    reverbSend: 0.28,
    leadVoice: 'acid_squelch',
    padVoice: 'toxic_grit',
    bassVoice: 'forge_rumble',
    percVoice: 'steam_piston',
    padGain: 0.17,
    bassGain: 0.32,
    leadGain: 0.15,
    percGain: 0.18,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 1.5, gainMult: 1.0 },
      { step: 3, slot: 1, durSteps: 1.1, gainMult: 0.85 },
      { step: 6, slot: 0, durSteps: 1.3, gainMult: 0.9 },
      { step: 8, slot: 0, durSteps: 1.6, gainMult: 1.0 },
      { step: 11, slot: 1, durSteps: 1.2, gainMult: 0.82 },
      { step: 14, slot: 1, durSteps: 1.0, gainMult: 0.78 },
    ],
    percSteps: [0, 4, 8, 12],
    secondaryPercSteps: [2, 5, 10, 13, 15],
    arpeggioHarmony: false,
    sparkleOctaveOnStep4: false,
    chords: [
      { pad: [138.59, 196.0, 246.94, 293.66], bass: [69.3, 98.0] }, // C# dim tritone feel
      { pad: [146.83, 185.0, 220.0, 277.18], bass: [73.42, 110.0] }, // Dmaj7 eerie
      { pad: [123.47, 164.81, 196.0, 246.94], bass: [61.74, 92.5] }, // B/E tension
      { pad: [138.59, 164.81, 207.65, 293.66], bass: [69.3, 73.42] }, // C#m(b9)
    ],
    motifA: [
      277.18, null, 293.66, null, 196.0, 277.18, null, null,
      246.94, null, 277.18, null, 293.66, null, 196.0, null,
      329.63, null, 293.66, 277.18, null, 196.0, null, 246.94,
      277.18, null, null, 207.65, 196.0, null, null, null,
    ],
    motifB: [
      392.0, null, 369.99, null, 293.66, null, 277.18, null,
      246.94, 277.18, 293.66, null, 277.18, null, 196.0, null,
      277.18, null, 329.63, null, 369.99, null, 293.66, null,
      277.18, null, 246.94, null, 207.65, null, null, null,
    ],
  },

  // 10. Cosmic Meteor World — Vast astral deep-space synth (Bb Minor, Pulsar pings)
  cosmic: {
    envId: 'cosmic',
    trackTitle: 'Astral Drift',
    mood: 'Expansive deep-space awe',
    musicalKey: 'Bb Minor',
    stepMs: 380,
    filterHz: 2100,
    delayA: 0.68,
    delayB: 0.5,
    delayFeedback: 0.4,
    delayWet: 0.32,
    reverbSend: 0.48,
    leadVoice: 'cosmic_lead',
    padVoice: 'cosmic_nebula',
    bassVoice: 'soft_sub',
    percVoice: 'pulsar_ping',
    padGain: 0.21,
    bassGain: 0.28,
    leadGain: 0.16,
    percGain: 0.11,
    padDurationSteps: 16,
    bassSteps: [
      { step: 0, slot: 0, durSteps: 6.0, gainMult: 1.0 },
      { step: 8, slot: 1, durSteps: 5.5, gainMult: 0.85 },
    ],
    percSteps: [0, 10],
    secondaryPercSteps: [6, 14],
    arpeggioHarmony: true,
    sparkleOctaveOnStep4: true,
    chords: [
      { pad: [116.54, 174.61, 207.65, 261.63], bass: [58.27, 87.31] }, // Bbm9
      { pad: [155.56, 207.65, 246.94, 311.13], bass: [77.78, 116.54] }, // Ebm/Ab feel
      { pad: [185.0, 233.08, 277.18, 349.23], bass: [92.5, 138.59] }, // Gbmaj7
      { pad: [130.81, 174.61, 207.65, 261.63], bass: [65.41, 98.0] }, // Fm7/C
    ],
    motifA: [
      466.16, null, null, 523.25, null, 622.25, null, null,
      698.46, null, null, 622.25, null, 523.25, null, null,
      554.37, null, 622.25, null, 698.46, null, 830.61, null,
      698.46, null, 622.25, null, 466.16, null, null, null,
    ],
    motifB: [
      698.46, null, 830.61, null, 932.33, null, null, 698.46,
      622.25, null, 554.37, null, 523.25, null, null, null,
      466.16, null, 554.37, null, 622.25, null, 698.46, null,
      622.25, null, 523.25, null, 466.16, null, null, null,
    ],
  },
};

export function getRealmMusicProfile(envId: string | undefined | null): RealmMusicProfile {
  if (envId && REALM_MUSIC_PROFILES[envId]) {
    return REALM_MUSIC_PROFILES[envId];
  }
  return REALM_MUSIC_PROFILES.cavern;
}
