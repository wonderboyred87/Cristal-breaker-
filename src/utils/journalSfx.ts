import { JournalEntryDef } from '../data/journalEntries';

export type JournalAmbienceBiome =
  | 'cavern'
  | 'desert'
  | 'frozen'
  | 'temple'
  | 'mushroom'
  | 'volcano'
  | 'neon'
  | 'sky'
  | 'toxic'
  | 'cosmic'
  | 'throne'
  | 'glass'
  | 'void'
  | 'ash';

export type JournalSfxKind =
  | 'creak'
  | 'hum'
  | 'crack'
  | 'hush'
  | 'scratch'
  | 'tap'
  | 'clang'
  | 'explosion'
  | 'choir'
  | 'drip'
  | 'clink'
  | 'laugh'
  | 'rattle'
  | 'breath'
  | 'chime'
  | 'toll'
  | 'rustle'
  | 'thud'
  | 'grind'
  | 'crackle'
  | 'hiss'
  | 'zap'
  | 'beep'
  | 'wind'
  | 'dim'
  | 'snuff'
  | 'shatter'
  | 'kneel'
  | 'heartbeat'
  | 'clack'
  | 'thrum'
  | 'flicker'
  | 'scrape'
  | 'gasp'
  | 'whisper'
  | 'roar'
  | 'thunder';

export function resolveJournalAmbienceBiome(entry: Pick<JournalEntryDef, 'chapter' | 'foundAt'>): JournalAmbienceBiome {
  const loc = entry.foundAt.toLowerCase();
  if (loc.includes('glass') || loc.includes('mirror') || loc.includes('inverted stair') || loc.includes('prism') || loc.includes('storm seam')) return 'glass';
  if (loc.includes('throne') || loc.includes('dais') || loc.includes('antlered') || loc.includes('obsidian seat')) {
    return entry.chapter >= 31 ? 'throne' : 'cosmic';
  }
  if (loc.includes('beyond the') || loc.includes('eleventh') || loc.includes('keeper') || loc.includes('void')) return 'void';
  if (loc.includes('ash') && entry.chapter >= 45) return 'ash';
  if (loc.includes('desert') || loc.includes('gulch') || loc.includes('station four')) return 'desert';
  if (loc.includes('frozen') || loc.includes('glacier') || loc.includes('windgate')) return 'frozen';
  if (loc.includes('temple') || loc.includes('overgrown') || loc.includes('sanctum') || loc.includes('abbey') || loc.includes('salt')) return 'temple';
  if (loc.includes('mushroom') || loc.includes('fungal') || loc.includes('spore') || loc.includes('choir')) return 'mushroom';
  if (loc.includes('volcan') || loc.includes('lava') || loc.includes('obsidian rift') || loc.includes('crucible') || loc.includes('anvil') || loc.includes('forge') || loc.includes('forging')) return 'volcano';
  if (loc.includes('neon') || loc.includes('pylon') || loc.includes('relay')) return 'neon';
  if (loc.includes('floating') || loc.includes('archipelago') || loc.includes('sunward') || loc.includes('ceiling')) return 'sky';
  if (loc.includes('toxic') || loc.includes('acid') || loc.includes('radon') || loc.includes('sector nine')) return 'toxic';
  if (loc.includes('cosmic') || loc.includes('meteorite') || loc.includes('threshold') || loc.includes('pickaxe handle') || loc.includes('ash beneath')) return 'cosmic';
  return 'cavern';
}

export function resolveJournalSfxKind(sfxText: string): JournalSfxKind {
  const t = sfxText.toUpperCase().replace(/[^A-Z ]/g, '').trim();
  if (t.includes('THUNDER')) return 'thunder';
  if (t.includes('KRAKOOM') || t.includes('BOOM')) return 'explosion';
  if (t.includes('SHATTER')) return 'shatter';
  if (t.includes('ROAR')) return 'roar';
  if (t.includes('CRACKLE')) return 'crackle';
  if (t.includes('FLICKER')) return 'flicker';
  if (t.includes('CRACK') || t.includes('SNAP')) return 'crack';
  if (t.includes('CLACK')) return 'clack';
  if (t.includes('CLANG') || t.includes('CLANK')) return 'clang';
  if (t.includes('CREAK') || t.includes('SCREAK')) return 'creak';
  if (t.includes('SCRAPE')) return 'scrape';
  if (t.includes('SCRATCH')) return 'scratch';
  if (t.includes('KNOCK') || t.includes('TAP')) return 'tap';
  if (t.includes('DRIP')) return 'drip';
  if (t.includes('CLINK') || t.includes('CLICK')) return 'clink';
  if (t.includes('HEH') || t.includes('HAHA')) return 'laugh';
  if (t.includes('RATTLE')) return 'rattle';
  if (t.includes('OOOOOH') || t.includes('LA LA') || t.includes('LALA')) return 'choir';
  if (t.includes('GASP')) return 'gasp';
  if (t.includes('WHISPER')) return 'whisper';
  if (t.includes('SHIVER') || t.includes('HAAAH') || t.includes('INHALE') || t.includes('WHEEZE')) return 'breath';
  if (t.includes('CHIME') || t.includes('RING')) return 'chime';
  if (t.includes('TOLL')) return 'toll';
  if (t.includes('RUSTLE')) return 'rustle';
  if (t.includes('THRUM')) return 'thrum';
  if (t.includes('THUMP')) return 'heartbeat';
  if (t.includes('THUD') || t.includes('RUMBLE')) return 'thud';
  if (t.includes('GRIND')) return 'grind';
  if (t.includes('HISS') || t.includes('HSSSS') || t.includes('SIZZLE')) return 'hiss';
  if (t.includes('BZZZT') || t.includes('ZAP') || t.includes('STATIC')) return 'zap';
  if (t.includes('BEEP')) return 'beep';
  if (t.includes('WHOOSH') || t.includes('HOWL')) return 'wind';
  if (t.includes('DIM')) return 'dim';
  if (t.includes('SNUFF')) return 'snuff';
  if (t.includes('KNEEL')) return 'kneel';
  if (t.includes('HUM')) return 'hum';
  return 'hush';
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playFilteredNoise(
  ctx: AudioContext,
  dest: AudioNode,
  startAt: number,
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number,
  q: number,
  peakGain: number
) {
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, Math.max(0.05, duration + 0.05));
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(40, freqStart), startAt);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startAt + duration);
  filter.Q.setValueAtTime(q, startAt);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + Math.min(0.04, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(startAt);
  src.stop(startAt + duration + 0.04);
}

function playTone(
  ctx: AudioContext,
  dest: AudioNode,
  type: OscillatorType,
  startAt: number,
  duration: number,
  freqStart: number,
  freqEnd: number,
  peakGain: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), startAt);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startAt + duration);
  }
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + Math.min(0.03, duration * 0.18));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.04);
}

/**
 * Triggers a story-matched Web Audio sound effect for the active journal panel.
 * Gains are balanced to sit crisply alongside voice narration without overpowering dialogue.
 */
export function playJournalPanelSfx(
  ctx: AudioContext,
  destination: AudioNode,
  sfxText: string,
  creepy: boolean,
  hasStudioVoice = true
): JournalSfxKind {
  const kind = resolveJournalSfxKind(sfxText);
  const now = ctx.currentTime + 0.02;
  const vol = hasStudioVoice ? 0.85 : 1.0;

  switch (kind) {
    case 'creak':
      playFilteredNoise(ctx, destination, now, 0.9, 'bandpass', 240, 620, 9, 0.14 * vol);
      playTone(ctx, destination, 'sawtooth', now, 0.85, 118, 76, 0.04 * vol);
      break;

    case 'hum':
      playTone(ctx, destination, 'sine', now, 2.4, creepy ? 110 : 146.8, creepy ? 104 : 152, 0.075 * vol);
      playTone(ctx, destination, 'triangle', now + 0.1, 2.2, creepy ? 164.8 : 220, creepy ? 155.6 : 224, 0.04 * vol);
      break;

    case 'crack':
      playFilteredNoise(ctx, destination, now, 0.16, 'highpass', 1800, 600, 1.2, 0.22 * vol);
      playTone(ctx, destination, 'triangle', now, 0.22, 180, 48, 0.16 * vol);
      playFilteredNoise(ctx, destination, now + 0.14, 0.24, 'bandpass', 2400, 900, 2.5, 0.08 * vol);
      break;

    case 'explosion':
      playTone(ctx, destination, 'sine', now, 1.3, 95, 28, 0.24 * vol);
      playFilteredNoise(ctx, destination, now, 1.2, 'lowpass', 720, 90, 0.8, 0.24 * vol);
      playFilteredNoise(ctx, destination, now + 0.18, 0.55, 'bandpass', 1800, 420, 1.5, 0.09 * vol);
      break;

    case 'shatter':
      [0, 0.05, 0.11, 0.18, 0.27, 0.36].forEach((offset, i) => {
        const f = 1400 + i * 380 + (i % 2) * 520;
        playTone(ctx, destination, 'sine', now + offset, 0.32, f, f * 0.72, 0.055 * vol);
      });
      playFilteredNoise(ctx, destination, now, 0.55, 'highpass', 2800, 1200, 1.2, 0.16 * vol);
      break;

    case 'clang':
      playTone(ctx, destination, 'square', now, 0.45, 520, 495, 0.06 * vol);
      playTone(ctx, destination, 'triangle', now, 1.1, 780, 760, 0.08 * vol);
      playTone(ctx, destination, 'sine', now, 1.3, 1340, 1290, 0.05 * vol);
      playFilteredNoise(ctx, destination, now, 0.1, 'highpass', 2400, 1200, 1.2, 0.15 * vol);
      break;

    case 'scratch':
      [0, 0.26, 0.58].forEach((offset, i) => {
        playFilteredNoise(ctx, destination, now + offset, 0.2 + i * 0.04, 'bandpass', 2400 + i * 350, 3200, 6, 0.12 * vol);
      });
      break;

    case 'tap':
      [0, 0.38, 0.78].forEach((offset, i) => {
        playTone(ctx, destination, 'triangle', now + offset, 0.12, 220 - i * 18, 78, 0.12 * vol);
        playFilteredNoise(ctx, destination, now + offset, 0.07, 'bandpass', 950, 450, 3, 0.09 * vol);
      });
      break;

    case 'drip':
      [0, 1.05].forEach((offset, i) => {
        const start = now + offset;
        playTone(ctx, destination, 'sine', start, 0.14, 720 + i * 90, 1480 + i * 120, 0.085 * vol);
      });
      break;

    case 'clink':
      playTone(ctx, destination, 'sine', now, 0.45, 2250, 2210, 0.065 * vol);
      playTone(ctx, destination, 'triangle', now + 0.04, 0.35, 3410, 3380, 0.035 * vol);
      break;

    case 'laugh':
      [0, 0.22, 0.46, 0.72].forEach((offset, i) => {
        const f = creepy ? 210 - i * 14 : 280 - i * 16;
        playFilteredNoise(ctx, destination, now + offset, 0.16, 'bandpass', f * 3, f * 2, 7, 0.12 * vol);
        playTone(ctx, destination, 'triangle', now + offset, 0.14, f, f * 0.82, 0.045 * vol);
      });
      break;

    case 'rattle':
      [0, 0.12, 0.27, 0.44, 0.62].forEach((offset, i) => {
        playFilteredNoise(ctx, destination, now + offset, 0.1, 'bandpass', 850 + i * 140, 480, 4, 0.11 * vol);
        playTone(ctx, destination, 'square', now + offset, 0.08, 180 + (i % 2) * 55, 110, 0.03 * vol);
      });
      break;

    case 'choir':
      [creepy ? 220 : 261.6, creepy ? 261.6 : 329.6, creepy ? 311.1 : 392.0].forEach((freq) => {
        playTone(ctx, destination, 'sine', now, 2.8, freq, freq * 0.99, 0.038 * vol);
        playFilteredNoise(ctx, destination, now, 2.5, 'bandpass', freq * 2.2, freq * 2.0, 8, 0.025 * vol);
      });
      break;

    case 'breath':
      playFilteredNoise(ctx, destination, now, 1.35, 'bandpass', 520, 1280, 2.6, 0.12 * vol);
      playFilteredNoise(ctx, destination, now + 0.55, 1.15, 'bandpass', 1100, 340, 2.2, 0.08 * vol);
      break;

    case 'chime':
      [880, 1318.5, 1760].forEach((freq, i) => {
        playTone(ctx, destination, 'sine', now + i * 0.12, 2.1, freq, freq * 0.995, (0.06 - i * 0.012) * vol);
      });
      break;

    case 'toll':
      playTone(ctx, destination, 'sine', now, 3.6, creepy ? 110 : 130.8, creepy ? 108 : 129, 0.14 * vol);
      playTone(ctx, destination, 'triangle', now, 2.8, creepy ? 303 : 360, creepy ? 295 : 352, 0.055 * vol);
      playTone(ctx, destination, 'sine', now, 1.6, creepy ? 490 : 580, creepy ? 470 : 560, 0.03 * vol);
      break;

    case 'rustle':
      playFilteredNoise(ctx, destination, now, 0.55, 'bandpass', 2200, 1400, 1.4, 0.11 * vol);
      playFilteredNoise(ctx, destination, now + 0.35, 0.4, 'bandpass', 1800, 2600, 1.8, 0.07 * vol);
      break;

    case 'heartbeat':
      playTone(ctx, destination, 'sine', now, 0.28, 72, 34, 0.22 * vol);
      playTone(ctx, destination, 'sine', now + 0.28, 0.24, 62, 30, 0.16 * vol);
      playTone(ctx, destination, 'sine', now + 1.15, 0.28, 72, 34, 0.2 * vol);
      playTone(ctx, destination, 'sine', now + 1.43, 0.24, 62, 30, 0.14 * vol);
      break;

    case 'thud':
      playTone(ctx, destination, 'sine', now, 0.85, 110, 32, 0.22 * vol);
      playFilteredNoise(ctx, destination, now, 0.75, 'lowpass', 320, 70, 1.2, 0.15 * vol);
      break;

    case 'grind':
      playFilteredNoise(ctx, destination, now, 1.5, 'bandpass', 180, 420, 4.5, 0.17 * vol);
      playTone(ctx, destination, 'sawtooth', now, 1.4, 68, 52, 0.05 * vol);
      break;

    case 'crackle':
      [0, 0.09, 0.21, 0.36, 0.48, 0.65, 0.82].forEach((offset, i) => {
        playFilteredNoise(ctx, destination, now + offset, 0.06, 'highpass', 2200 + (i % 3) * 800, 1100, 2, 0.1 * vol);
      });
      break;

    case 'hiss':
      playFilteredNoise(ctx, destination, now, 1.4, 'highpass', 3600, 1900, 1.2, 0.12 * vol);
      break;

    case 'zap':
      playTone(ctx, destination, 'sawtooth', now, 0.28, 1280, 190, 0.08 * vol);
      playFilteredNoise(ctx, destination, now, 0.32, 'bandpass', 3600, 900, 3, 0.15 * vol);
      playFilteredNoise(ctx, destination, now + 0.18, 0.22, 'highpass', 2800, 1600, 1.5, 0.08 * vol);
      break;

    case 'beep':
      [0, 0.42, 0.84].forEach((offset) => {
        playTone(ctx, destination, 'sine', now + offset, 0.18, 1180, 1180, 0.06 * vol);
      });
      break;

    case 'wind':
      playFilteredNoise(ctx, destination, now, 2.2, 'bandpass', 280, 920, 3.2, 0.13 * vol);
      break;

    case 'dim':
      playTone(ctx, destination, 'sine', now, 2.0, 523.25, 196, 0.065 * vol);
      playTone(ctx, destination, 'triangle', now + 0.12, 1.8, 392, 146.8, 0.04 * vol);
      break;

    case 'snuff':
      playFilteredNoise(ctx, destination, now, 0.22, 'lowpass', 1900, 180, 1.6, 0.16 * vol);
      playTone(ctx, destination, 'sine', now, 0.24, 240, 62, 0.08 * vol);
      break;

    case 'kneel':
      playTone(ctx, destination, 'sine', now, 2.6, 82.4, 36.7, 0.2 * vol);
      playTone(ctx, destination, 'triangle', now, 2.4, 164.8, 73.4, 0.06 * vol);
      playFilteredNoise(ctx, destination, now, 1.4, 'lowpass', 260, 80, 1.1, 0.08 * vol);
      break;

    case 'clack':
      playTone(ctx, destination, 'triangle', now, 0.14, 480, 130, 0.15 * vol);
      playFilteredNoise(ctx, destination, now, 0.1, 'bandpass', 1800, 750, 4, 0.16 * vol);
      playTone(ctx, destination, 'triangle', now + 0.18, 0.12, 360, 95, 0.1 * vol);
      break;

    case 'thrum':
      playTone(ctx, destination, 'sine', now, 2.9, 65.4, 58.3, 0.2 * vol);
      playTone(ctx, destination, 'sawtooth', now + 0.05, 2.6, 98.0, 92.5, 0.035 * vol);
      playTone(ctx, destination, 'sine', now + 0.2, 2.3, 196.0, 185.0, 0.025 * vol);
      break;

    case 'flicker':
      [0, 0.12, 0.28, 0.51, 0.72].forEach((offset, i) => {
        playFilteredNoise(ctx, destination, now + offset, 0.07 + (i % 2) * 0.05, 'bandpass', 1600 + i * 240, 700, 3.5, 0.095 * vol);
      });
      break;

    case 'scrape':
      playFilteredNoise(ctx, destination, now, 1.15, 'bandpass', 1100, 2600, 8.5, 0.14 * vol);
      playTone(ctx, destination, 'sawtooth', now, 1.0, 220, 310, 0.032 * vol);
      break;

    case 'gasp':
      playFilteredNoise(ctx, destination, now, 0.55, 'bandpass', 620, 1950, 3.2, 0.16 * vol);
      playFilteredNoise(ctx, destination, now + 0.35, 0.45, 'highpass', 1400, 2800, 2.0, 0.07 * vol);
      break;

    case 'whisper':
      [0, 0.38, 0.85].forEach((offset, i) => {
        playFilteredNoise(ctx, destination, now + offset, 0.34, 'bandpass', 1450 + i * 320, 980, 5.2, 0.105 * vol);
      });
      break;

    case 'roar':
      playTone(ctx, destination, 'sawtooth', now, 2.1, 78, 42, 0.09 * vol);
      playFilteredNoise(ctx, destination, now, 2.3, 'lowpass', 880, 180, 1.1, 0.21 * vol);
      playFilteredNoise(ctx, destination, now + 0.25, 1.7, 'bandpass', 420, 190, 2.2, 0.13 * vol);
      break;

    case 'thunder':
      playFilteredNoise(ctx, destination, now, 0.18, 'highpass', 2200, 680, 1.0, 0.22 * vol);
      playTone(ctx, destination, 'sine', now + 0.04, 2.5, 88, 29, 0.24 * vol);
      playFilteredNoise(ctx, destination, now + 0.06, 2.8, 'lowpass', 620, 95, 0.9, 0.24 * vol);
      playFilteredNoise(ctx, destination, now + 0.85, 1.6, 'lowpass', 320, 80, 1.2, 0.11 * vol);
      break;

    case 'hush':
    default:
      playFilteredNoise(ctx, destination, now, 1.4, 'bandpass', 1800, 650, 2.0, 0.085 * vol);
      break;
  }

  return kind;
}

/**
 * Plays a soft biome-specific background pulse while a flashback panel is displayed
 * (drips in cavern/toxic, embers in volcano, wind in sky/frozen/desert, electric tick in neon, heartbeat in cosmic).
 */
export function playJournalAmbienceTick(
  ctx: AudioContext,
  destination: AudioNode,
  biome: JournalAmbienceBiome,
  creepy: boolean
) {
  const now = ctx.currentTime + 0.02;
  switch (biome) {
    case 'cavern':
      playTone(ctx, destination, 'sine', now, 0.12, 740, 1420, 0.032);
      break;
    case 'desert':
      playFilteredNoise(ctx, destination, now, 0.9, 'bandpass', 360, 620, 2.8, 0.028);
      break;
    case 'frozen':
      playTone(ctx, destination, 'sine', now, 1.4, 1174.66, 1168, 0.018);
      break;
    case 'temple':
      playTone(ctx, destination, 'sine', now, 1.6, creepy ? 123.47 : 146.83, 120, 0.028);
      break;
    case 'mushroom':
      playTone(ctx, destination, 'sine', now, 0.4, 340, 560, 0.02);
      break;
    case 'volcano':
      playFilteredNoise(ctx, destination, now, 0.09, 'highpass', 2000, 1000, 2, 0.03);
      playTone(ctx, destination, 'sine', now + 0.1, 0.6, 66, 42, 0.03);
      break;
    case 'neon':
      playTone(ctx, destination, 'sawtooth', now, 0.08, 120, 118, 0.018);
      break;
    case 'sky':
      playFilteredNoise(ctx, destination, now, 1.2, 'bandpass', 480, 1020, 3.5, 0.032);
      break;
    case 'toxic':
      playFilteredNoise(ctx, destination, now, 0.07, 'highpass', 3200, 1800, 1.8, 0.032);
      playTone(ctx, destination, 'sine', now + 0.35, 0.12, 620, 1180, 0.025);
      break;
    case 'cosmic':
      if (creepy) {
        playTone(ctx, destination, 'sine', now, 0.25, 68, 34, 0.045);
      } else {
        playTone(ctx, destination, 'sine', now, 1.8, 196, 190, 0.022);
      }
      break;
    case 'throne':
      playFilteredNoise(ctx, destination, now, 0.1, 'highpass', 1900, 950, 2.2, 0.026);
      playTone(ctx, destination, 'sine', now + 0.15, 2.0, 98, 92.5, 0.026);
      break;
    case 'glass':
      playTone(ctx, destination, 'sine', now, 1.7, 1567.98, 1555, 0.016);
      playTone(ctx, destination, 'sine', now + 0.14, 1.2, 2349.32, 2338, 0.011);
      break;
    case 'void':
      playTone(ctx, destination, 'sine', now, 0.36, 55, 30, 0.048);
      playFilteredNoise(ctx, destination, now + 0.4, 0.9, 'bandpass', 1200, 520, 3.0, 0.018);
      break;
    case 'ash':
      playFilteredNoise(ctx, destination, now, 1.1, 'bandpass', 420, 740, 2.4, 0.024);
      break;
  }
}

export function getBiomeDroneProfile(biome: JournalAmbienceBiome, creepy: boolean): {
  freqA: number;
  freqB: number;
  filterHz: number;
} {
  switch (biome) {
    case 'desert':
      return { freqA: 73.42, freqB: 109.5, filterHz: 240 };
    case 'frozen':
      return { freqA: 82.41, freqB: 164.81, filterHz: 340 };
    case 'temple':
      return { freqA: 65.41, freqB: 98.0, filterHz: 210 };
    case 'mushroom':
      return { freqA: 77.78, freqB: 116.54, filterHz: 260 };
    case 'volcano':
      return { freqA: 55.0, freqB: 82.41, filterHz: 185 };
    case 'neon':
      return { freqA: 60.0, freqB: 120.0, filterHz: 300 };
    case 'sky':
      return { freqA: 98.0, freqB: 146.83, filterHz: 380 };
    case 'toxic':
      return { freqA: 61.74, freqB: 92.5, filterHz: 220 };
    case 'cosmic':
      return { freqA: 49.0, freqB: 73.42, filterHz: 195 };
    case 'throne':
      return { freqA: 46.25, freqB: 69.3, filterHz: 175 };
    case 'glass':
      return { freqA: 92.5, freqB: 185.0, filterHz: 390 };
    case 'void':
      return { freqA: 41.2, freqB: 61.74, filterHz: 165 };
    case 'ash':
      return { freqA: 58.27, freqB: 87.31, filterHz: 205 };
    case 'cavern':
    default:
      return creepy
        ? { freqA: 65.41, freqB: 97.99, filterHz: 210 }
        : { freqA: 73.42, freqB: 110.0, filterHz: 280 };
  }
}
