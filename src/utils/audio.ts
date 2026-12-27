import { GameSettings, ItemId } from '../types/game';
import { resolveAssetUrl } from './assetUrl';
import {
  getRealmMusicProfile,
  RealmBassVoice,
  RealmLeadVoice,
  RealmMusicProfile,
  RealmPadVoice,
  RealmPercVoice,
} from '../data/realmMusic';

export type CustomSfxSlot = 'attack' | 'growl' | 'jumpscare';

interface StoredCustomSfx {
  name: string;
  dataUrl: string;
}

interface StoredPoolEntry {
  id: string;
  name: string;
  mimeType?: string;
  bufferData: ArrayBuffer;
}

interface ActivePoolItem {
  id: string;
  name: string;
  mimeType: string;
  bufferData: ArrayBuffer;
  objectUrl: string;
  decoded?: AudioBuffer;
}

const CUSTOM_SFX_KEY = 'crystal_breaker_custom_sfx_v1';
const CUSTOM_POOL_DB = 'crystal_breaker_sfx_pool_v1';
const CUSTOM_POOL_STORE = 'jumpscare_pool';

const BUILT_IN_JUMPSCARE_OGGS: { url: string; startOffsetSec: number; defaultDurationMs: number }[] = [
  { url: resolveAssetUrl('/assets/aistudio/Shit_your_pants_jups__1-1797183832925_515e2689.ogg'), startOffsetSec: 0, defaultDurationMs: 1500 },
  { url: resolveAssetUrl('/assets/aistudio/Shit_your_pants_jups__2-1797183832930_37121739.ogg'), startOffsetSec: 0.72, defaultDurationMs: 1500 },
  { url: resolveAssetUrl('/assets/aistudio/Shit_your_pants_jups__3-1797183832934_fb026bcc.ogg'), startOffsetSec: 0.72, defaultDurationMs: 1500 },
  { url: resolveAssetUrl('/assets/aistudio/Shit_your_pants_jups__3-1797183901781_4b52ea9f.ogg'), startOffsetSec: 1.45, defaultDurationMs: 2250 },
  { url: resolveAssetUrl('/assets/aistudio/Shit_your_pants_jups__4-1797183832937_faa7555a.ogg'), startOffsetSec: 1.04, defaultDurationMs: 1500 },
];

function isDisallowedMp3(name: string, mimeType?: string): boolean {
  const lower = name.trim().toLowerCase();
  const mime = (mimeType ?? '').toLowerCase();
  return lower.endsWith('.mp3') || mime === 'audio/mpeg' || mime === 'audio/mp3';
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterOut: AudioNode | null = null;
  private directOut: AudioNode | null = null;
  private crispNoiseBuffer: AudioBuffer | null = null;
  private rumbleNoiseBuffer: AudioBuffer | null = null;
  private customBuffers: Partial<Record<CustomSfxSlot, AudioBuffer>> = {};
  private customMeta: Partial<Record<CustomSfxSlot, StoredCustomSfx>> = {};
  private customMetaLoaded = false;
  private customJumpScarePool: ActivePoolItem[] = [];
  private builtInScareRawBuffers: (ArrayBuffer | null)[] = new Array(BUILT_IN_JUMPSCARE_OGGS.length).fill(null);
  private builtInScareBuffers: (AudioBuffer | null)[] = new Array(BUILT_IN_JUMPSCARE_OGGS.length).fill(null);
  private builtInScareDurationsMs: number[] = BUILT_IN_JUMPSCARE_OGGS.map((item) => item.defaultDurationMs);
  private builtInPreloadedAudios: (HTMLAudioElement | null)[] = new Array(BUILT_IN_JUMPSCARE_OGGS.length).fill(null);
  private builtInFetchPromise: Promise<void> | null = null;
  private activeAudioRefs: Set<AudioNode | HTMLAudioElement> = new Set();
  private poolLoadedFromDb = false;
  private poolLoadPromise: Promise<void> | null = null;
  private lastCustomScareIndex = -1;
  private lastBuiltInScareVariant = -1;
  private musicGain: GainNode | null = null;
  private musicToneFilter: BiquadFilterNode | null = null;
  private musicDry: GainNode | null = null;
  private musicDelay: DelayNode | null = null;
  private musicDelayFeedback: GainNode | null = null;
  private musicDelayWet: GainNode | null = null;
  private musicEchoB: DelayNode | null = null;
  private musicReverb: GainNode | null = null;
  private musicCleanupNodes: AudioNode[] = [];
  private musicActiveNodes: Set<AudioScheduledSourceNode> = new Set();
  private musicTimerId: number | null = null;
  private musicStep = 0;
  private musicPhraseVariant = 0;
  private musicActive = false;
  private musicWantedSettings: GameSettings | null = null;
  private musicDuckTimerId: number | null = null;
  private musicSwitchTimerId: number | null = null;
  private currentRealmId = 'cavern';
  private resumeHookAttached = false;
  private horrorTension = 0;

  private openPoolDb(): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(CUSTOM_POOL_DB, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(CUSTOM_POOL_STORE)) {
            db.createObjectStore(CUSTOM_POOL_STORE, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  private makePoolObjectUrl(bufferData: ArrayBuffer, name: string, mimeType?: string): string {
    const lower = name.toLowerCase();
    const inferredMime =
      mimeType && mimeType.length > 0 && !mimeType.toLowerCase().includes('mpeg')
        ? mimeType
        : lower.endsWith('.wav')
        ? 'audio/wav'
        : lower.endsWith('.m4a')
        ? 'audio/mp4'
        : lower.endsWith('.aac')
        ? 'audio/aac'
        : 'audio/ogg';
    return URL.createObjectURL(new Blob([bufferData], { type: inferredMime }));
  }

  private async warmBuiltInScares(ctx?: AudioContext) {
    if (typeof window === 'undefined') return;
    if (!this.builtInFetchPromise) {
      this.builtInFetchPromise = Promise.all(
        BUILT_IN_JUMPSCARE_OGGS.map(async (item, idx) => {
          // Preload HTMLAudioElement immediately so fallback has zero buffer lag
          if (!this.builtInPreloadedAudios[idx]) {
            try {
              const pre = new Audio(item.url);
              pre.preload = 'auto';
              pre.addEventListener('loadedmetadata', () => {
                if (Number.isFinite(pre.duration) && pre.duration > 0) {
                  this.builtInScareDurationsMs[idx] = Math.round(pre.duration * 1000);
                }
              });
              pre.load();
              this.builtInPreloadedAudios[idx] = pre;
            } catch {
              // ignore
            }
          }

          if (this.builtInScareRawBuffers[idx]) return;
          try {
            const res = await fetch(item.url);
            if (res.ok) {
              this.builtInScareRawBuffers[idx] = await res.arrayBuffer();
            }
          } catch {
            // HTMLAudioElement direct URL fallback remains available
          }
        })
      ).then(() => undefined);
    }

    await this.builtInFetchPromise;

    if (!ctx) return;
    await Promise.all(
      BUILT_IN_JUMPSCARE_OGGS.map(async (_item, idx) => {
        if (this.builtInScareBuffers[idx] || !this.builtInScareRawBuffers[idx]) return;
        try {
          const decoded = await ctx.decodeAudioData(
            this.builtInScareRawBuffers[idx]!.slice(0)
          );
          this.builtInScareBuffers[idx] = decoded;
          this.builtInScareDurationsMs[idx] = Math.round(decoded.duration * 1000);
        } catch {
          // HTMLAudioElement handles playback if Web Audio decode isn't supported
        }
      })
    );
  }

  private async loadPoolFromDb(): Promise<void> {
    if (this.poolLoadedFromDb) return;
    if (!this.poolLoadPromise) {
      this.poolLoadPromise = (async () => {
        const db = await this.openPoolDb();
        if (!db) {
          this.poolLoadedFromDb = true;
          return;
        }
        try {
          const entries = await new Promise<StoredPoolEntry[]>((resolve) => {
            const tx = db.transaction(CUSTOM_POOL_STORE, 'readonly');
            const store = tx.objectStore(CUSTOM_POOL_STORE);
            const req = store.getAll();
            req.onsuccess = () => resolve((req.result as StoredPoolEntry[]) ?? []);
            req.onerror = () => resolve([]);
          });

          // Remove any legacy .mp3 entries since MP3 is disabled
          const staleMp3Ids = entries
            .filter((e) => isDisallowedMp3(e.name, e.mimeType))
            .map((e) => e.id);
          if (staleMp3Ids.length > 0) {
            await Promise.all(
              staleMp3Ids.map(
                (id) =>
                  new Promise<void>((resolve) => {
                    try {
                      const tx = db.transaction(CUSTOM_POOL_STORE, 'readwrite');
                      tx.objectStore(CUSTOM_POOL_STORE).delete(id);
                      tx.oncomplete = () => resolve();
                      tx.onerror = () => resolve();
                    } catch {
                      resolve();
                    }
                  })
              )
            );
          }

          this.customJumpScarePool = entries
            .filter((e) => !isDisallowedMp3(e.name, e.mimeType))
            .map((e) => ({
              id: e.id,
              name: e.name,
              mimeType: e.mimeType || 'audio/ogg',
              bufferData: e.bufferData,
              objectUrl: this.makePoolObjectUrl(e.bufferData, e.name, e.mimeType),
            }));
        } catch {
          // ignore DB read failure
        } finally {
          db.close();
          this.poolLoadedFromDb = true;
        }
      })();
    }
    await this.poolLoadPromise;
  }

  public async ensureJumpScarePoolLoaded(): Promise<{ id: string; name: string }[]> {
    await this.loadPoolFromDb();
    if (this.ctx) {
      void this.warmJumpScarePool(this.ctx);
    }
    return this.customJumpScarePool.map(({ id, name }) => ({ id, name }));
  }

  private async warmJumpScarePool(ctx: AudioContext) {
    await this.loadPoolFromDb();
    await Promise.all(
      this.customJumpScarePool.map(async (entry) => {
        if (entry.decoded) return;
        try {
          entry.decoded = await ctx.decodeAudioData(entry.bufferData.slice(0));
        } catch {
          // HTMLAudioElement objectUrl fallback will play it cleanly
        }
      })
    );
  }

  public getCustomJumpScarePoolSync(): { id: string; name: string }[] {
    return this.customJumpScarePool.map(({ id, name }) => ({ id, name }));
  }

  public async addCustomJumpScareFiles(
    files: FileList | File[]
  ): Promise<{ added: number; error?: string }> {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return { added: 0 };
    const audio = this.ensureContext();
    await this.loadPoolFromDb();

    const db = await this.openPoolDb();
    let added = 0;
    let lastError: string | undefined;

    for (const file of fileArr) {
      if (isDisallowedMp3(file.name, file.type)) {
        lastError = `"${file.name}" is MP3 (disabled). Please use .ogg or .wav files.`;
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        lastError = `"${file.name}" exceeds 8 MB.`;
        continue;
      }
      try {
        const arrBuf = await file.arrayBuffer();
        let decoded: AudioBuffer | undefined;
        if (audio) {
          try {
            decoded = await audio.ctx.decodeAudioData(arrBuf.slice(0));
          } catch {
            // Keep Blob URL fallback if Web Audio decode isn't immediate
          }
        }
        const mimeType = file.type || 'audio/ogg';
        const objectUrl = this.makePoolObjectUrl(arrBuf, file.name, mimeType);
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const entry: ActivePoolItem = {
          id,
          name: file.name,
          mimeType,
          bufferData: arrBuf,
          objectUrl,
          decoded,
        };
        this.customJumpScarePool.push(entry);
        if (db) {
          await new Promise<void>((resolve) => {
            try {
              const tx = db.transaction(CUSTOM_POOL_STORE, 'readwrite');
              tx.objectStore(CUSTOM_POOL_STORE).put({
                id,
                name: file.name,
                mimeType,
                bufferData: arrBuf,
              });
              tx.oncomplete = () => resolve();
              tx.onerror = () => resolve();
            } catch {
              resolve();
            }
          });
        }
        added++;
      } catch {
        lastError = `Unable to read "${file.name}".`;
      }
    }

    db?.close();
    return { added, error: added === 0 ? lastError : undefined };
  }

  public async removeCustomJumpScareById(id: string) {
    const removed = this.customJumpScarePool.find((e) => e.id === id);
    if (removed) URL.revokeObjectURL(removed.objectUrl);
    this.customJumpScarePool = this.customJumpScarePool.filter((e) => e.id !== id);
    const db = await this.openPoolDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(CUSTOM_POOL_STORE, 'readwrite');
          tx.objectStore(CUSTOM_POOL_STORE).delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      db.close();
    }
  }

  public async clearCustomJumpScarePool() {
    this.customJumpScarePool.forEach((e) => URL.revokeObjectURL(e.objectUrl));
    this.customJumpScarePool = [];
    this.lastCustomScareIndex = -1;
    const db = await this.openPoolDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(CUSTOM_POOL_STORE, 'readwrite');
          tx.objectStore(CUSTOM_POOL_STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      db.close();
    }
  }

  private loadCustomMeta() {
    if (this.customMetaLoaded || typeof window === 'undefined') return;
    this.customMetaLoaded = true;
    try {
      const raw = window.localStorage.getItem(CUSTOM_SFX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<CustomSfxSlot, StoredCustomSfx>>;
        if (parsed && typeof parsed === 'object') {
          let strippedMp3 = false;
          for (const slot of ['attack', 'growl', 'jumpscare'] as CustomSfxSlot[]) {
            const item = parsed[slot];
            if (item && (isDisallowedMp3(item.name) || item.dataUrl.startsWith('data:audio/mpeg'))) {
              delete parsed[slot];
              strippedMp3 = true;
            }
          }
          this.customMeta = parsed;
          if (strippedMp3) {
            window.localStorage.setItem(CUSTOM_SFX_KEY, JSON.stringify(this.customMeta));
          }
        }
      }
    } catch {
      // ignore invalid storage
    }
  }

  public getCustomSfxNames(): Partial<Record<CustomSfxSlot, string>> {
    this.loadCustomMeta();
    return {
      attack: this.customMeta.attack?.name,
      growl: this.customMeta.growl?.name,
      jumpscare: this.customMeta.jumpscare?.name,
    };
  }

  public async setCustomSfxFromFile(slot: CustomSfxSlot, file: File): Promise<{ ok: boolean; error?: string }> {
    if (isDisallowedMp3(file.name, file.type)) {
      return { ok: false, error: 'MP3 files are disabled. Please use .ogg or .wav audio.' };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { ok: false, error: 'Audio file must be under 5 MB.' };
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const audio = this.ensureContext();
      if (audio) {
        try {
          const arrBuf = await file.arrayBuffer();
          this.customBuffers[slot] = await audio.ctx.decodeAudioData(arrBuf.slice(0));
        } catch {
          delete this.customBuffers[slot];
        }
      }

      this.loadCustomMeta();
      this.customMeta[slot] = { name: file.name, dataUrl };
      try {
        window.localStorage.setItem(CUSTOM_SFX_KEY, JSON.stringify(this.customMeta));
      } catch {
        // Keep active in memory even if localStorage quota is full
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not read that audio file.' };
    }
  }

  public clearCustomSfx(slot: CustomSfxSlot) {
    this.loadCustomMeta();
    delete this.customBuffers[slot];
    delete this.customMeta[slot];
    try {
      window.localStorage.setItem(CUSTOM_SFX_KEY, JSON.stringify(this.customMeta));
    } catch {
      // ignore
    }
  }

  private async warmCustomBuffer(ctx: AudioContext, slot: CustomSfxSlot) {
    this.loadCustomMeta();
    if (this.customBuffers[slot]) return;
    const entry = this.customMeta[slot];
    if (!entry?.dataUrl) return;
    try {
      const res = await fetch(entry.dataUrl);
      const buf = await res.arrayBuffer();
      this.customBuffers[slot] = await ctx.decodeAudioData(buf);
    } catch {
      // HTMLAudioElement dataUrl fallback handles playback
    }
  }

  private playAudioElement(
    url: string,
    volume: number,
    playbackRate = 1,
    delaySec = 0,
    onFail?: () => void,
    preloadedEl?: HTMLAudioElement | null,
    startOffsetSec = 0
  ) {
    const startPlay = () => {
      try {
        const canReusePreloaded =
          preloadedEl && (preloadedEl.paused || preloadedEl.ended);
        const el = canReusePreloaded ? preloadedEl : new Audio(resolveAssetUrl(url));
        try {
          el.currentTime = Math.max(0, startOffsetSec);
        } catch {
          // ignore seek error before metadata
        }
        el.volume = Math.max(0.02, Math.min(0.76, volume));
        el.playbackRate = playbackRate;

        // Retain reference until ended/error so mobile browser GC never cuts off playback early
        this.activeAudioRefs.add(el);
        const cleanup = () => {
          this.activeAudioRefs.delete(el);
        };
        el.addEventListener('ended', cleanup, { once: true });
        el.addEventListener('error', cleanup, { once: true });

        void el.play().catch(() => {
          cleanup();
          onFail?.();
        });
      } catch {
        onFail?.();
      }
    };
    if (delaySec > 0) {
      window.setTimeout(startPlay, Math.round(delaySec * 1000));
    } else {
      startPlay();
    }
  }

  private playBufferDirect(
    ctx: AudioContext,
    buffer: AudioBuffer,
    volume: number,
    playbackRate = 1,
    delaySec = 0,
    startOffsetSec = 0
  ) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = playbackRate;
    const gain = ctx.createGain();
    // Keep headroom below +2.7dB Vorbis peaks + add 4ms fade-in / 15ms fade-out so trimmed offsets never click
    const safeGain = Math.max(0.01, Math.min(0.72, volume));
    const tStart = ctx.currentTime + Math.max(0, delaySec);
    const safeOffset = Math.max(0, Math.min(Math.max(0, buffer.duration - 0.12), startOffsetSec));
    const playDur = Math.max(0.12, (buffer.duration - safeOffset) / Math.max(0.25, playbackRate));

    gain.gain.setValueAtTime(0.0001, tStart);
    gain.gain.linearRampToValueAtTime(safeGain, tStart + 0.004);
    gain.gain.setValueAtTime(safeGain, tStart + Math.max(0.01, playDur - 0.018));
    gain.gain.linearRampToValueAtTime(0, tStart + playDur);

    src.connect(gain);
    gain.connect(this.directOut ?? ctx.destination);

    // Retain node refs until natural completion so nothing gets GC'd mid-sound
    this.activeAudioRefs.add(src);
    this.activeAudioRefs.add(gain);
    src.onended = () => {
      this.activeAudioRefs.delete(src);
      this.activeAudioRefs.delete(gain);
      try {
        src.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    src.start(tStart, safeOffset);
  }

  private duckMusicFor(durationMs: number) {
    if (!this.ctx || !this.musicGain || !this.musicWantedSettings?.musicEnabled) return;
    const ctx = this.ctx;
    const targetVol = 0.72 * this.musicWantedSettings.sfxVolume;
    this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
    this.musicGain.gain.setTargetAtTime(Math.max(0.0005, targetVol * 0.12), ctx.currentTime, 0.02);
    if (this.musicDuckTimerId !== null) {
      window.clearTimeout(this.musicDuckTimerId);
    }
    this.musicDuckTimerId = window.setTimeout(() => {
      this.musicDuckTimerId = null;
      if (this.ctx && this.musicGain && this.musicActive && this.musicWantedSettings?.musicEnabled) {
        this.musicGain.gain.setTargetAtTime(
          Math.max(0.0005, 0.72 * this.musicWantedSettings.sfxVolume),
          this.ctx.currentTime,
          0.35
        );
      }
    }, Math.max(400, durationMs));
  }

  private playCustomSlot(
    ctx: AudioContext,
    _out: AudioNode,
    slot: CustomSfxSlot,
    volume: number,
    playbackRate = 1
  ): boolean {
    this.loadCustomMeta();
    const buf = this.customBuffers[slot];
    const dataUrl = this.customMeta[slot]?.dataUrl;
    if (buf && ctx.state === 'running') {
      this.playBufferDirect(ctx, buf, volume, playbackRate, 0, 0);
      return true;
    }
    if (dataUrl) {
      if (!buf) void this.warmCustomBuffer(ctx, slot);
      this.playAudioElement(dataUrl, volume, playbackRate);
      return true;
    }
    return false;
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (typeof window === 'undefined') return null;
    try {
      if (this.ctx && this.ctx.state === 'closed') {
        this.ctx = null;
        this.masterOut = null;
        this.directOut = null;
      }
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        const ctx = new AudioCtx();

        // Master safety limiter prevents any 0 dBFS digital clipping / static crackle on mobile speakers
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -3;
        limiter.knee.value = 6;
        limiter.ratio.value = 14;
        limiter.attack.value = 0.001;
        limiter.release.value = 0.08;
        limiter.connect(ctx.destination);

        // Gentle upper-high rolloff at 6.2kHz keeps synthesized pickaxe foley warm and static-free
        const airShelf = ctx.createBiquadFilter();
        airShelf.type = 'lowpass';
        airShelf.frequency.value = 6200;
        airShelf.Q.value = 0.5;

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 14;
        compressor.ratio.value = 4.0;
        compressor.attack.value = 0.002;
        compressor.release.value = 0.12;

        airShelf.connect(compressor);
        compressor.connect(limiter);

        this.ctx = ctx;
        this.directOut = limiter;
        this.masterOut = airShelf;
        void this.warmCustomBuffer(ctx, 'attack');
        void this.warmCustomBuffer(ctx, 'growl');
        void this.warmCustomBuffer(ctx, 'jumpscare');
        void this.warmJumpScarePool(ctx);
        void this.warmBuiltInScares(ctx);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.masterOut) return null;
      return { ctx: this.ctx, out: this.masterOut };
    } catch {
      return null;
    }
  }

  private ensureNoiseBuffers(ctx: AudioContext): { crisp: AudioBuffer; rumble: AudioBuffer } {
    if (
      this.crispNoiseBuffer &&
      this.rumbleNoiseBuffer &&
      this.crispNoiseBuffer.sampleRate === ctx.sampleRate
    ) {
      return { crisp: this.crispNoiseBuffer, rumble: this.rumbleNoiseBuffer };
    }

    const length = Math.floor(ctx.sampleRate * 1.8);
    const crisp = ctx.createBuffer(1, length, ctx.sampleRate);
    const rumble = ctx.createBuffer(1, length, ctx.sampleRate);
    const crispData = crisp.getChannelData(0);
    const rumbleData = rumble.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let lastOut = 0;
    let smoothCrisp = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Smooth 1-pole filtered texture (no static crackle impulses)
      smoothCrisp = smoothCrisp * 0.42 + white * 0.58;
      crispData[i] = Math.max(-0.85, Math.min(0.85, smoothCrisp * 0.72));

      b0 = 0.995 * b0 + white * 0.08;
      b1 = 0.95 * b1 + white * 0.16;
      lastOut = (lastOut + 0.05 * white) / 1.05;
      rumbleData[i] = Math.max(-0.85, Math.min(0.85, (white * 0.14 + b0 + b1 + lastOut * 1.2) * 0.55));
    }

    this.crispNoiseBuffer = crisp;
    this.rumbleNoiseBuffer = rumble;
    return { crisp, rumble };
  }

  private noiseBurst(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      texture: 'crisp' | 'rumble';
      filterType: BiquadFilterType;
      freqStart: number;
      freqEnd?: number;
      q?: number;
      duration: number;
      volume: number;
      attack?: number;
      delay?: number;
    }
  ) {
    try {
      const buffers = this.ensureNoiseBuffers(ctx);
      const buffer = opts.texture === 'crisp' ? buffers.crisp : buffers.rumble;
      const dur = Math.max(0.015, opts.duration);
      const now = ctx.currentTime + Math.max(0, opts.delay ?? 0);
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const maxOffset = Math.max(0.05, buffer.duration - dur - 0.05);
      const offset = Math.random() * maxOffset;

      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType;
      filter.Q.setValueAtTime(opts.q ?? 0.9, now);
      filter.frequency.setValueAtTime(Math.max(40, opts.freqStart), now);
      if (opts.freqEnd !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(40, opts.freqEnd),
          now + dur
        );
      }

      const attack = Math.min(dur * 0.45, Math.max(0.001, opts.attack ?? 0.0015));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0005, opts.volume), now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now, offset, dur + 0.02);
    } catch {
      // ignore Web Audio failure on constrained environments
    }
  }

  private impactTransient(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      wave?: OscillatorType;
      freqStart: number;
      freqEnd: number;
      duration: number;
      volume: number;
      delay?: number;
    }
  ) {
    try {
      const dur = Math.max(0.015, opts.duration);
      const now = ctx.currentTime + Math.max(0, opts.delay ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = opts.wave ?? 'triangle';
      osc.frequency.setValueAtTime(Math.max(20, opts.freqStart), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, opts.volume), now + 0.0015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    } catch {
      // ignore Web Audio failure on constrained environments
    }
  }

  private mineralPing(
    ctx: AudioContext,
    out: AudioNode,
    freqs: number[],
    duration: number,
    volume: number,
    delay = 0
  ) {
    try {
      const dur = Math.max(0.015, duration);
      const now = ctx.currentTime + Math.max(0, delay);
      freqs.forEach((freq, idx) => {
        const safeFreq = Math.max(40, freq);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(safeFreq, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, safeFreq * 0.985), now + dur);

        const level = volume * (idx === 0 ? 1 : 0.45);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(Math.max(0.0005, level), now + 0.0015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + dur + 0.015);
      });
    } catch {
      // ignore Web Audio failure on constrained environments
    }
  }

  private softPadSwell(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    duration: number,
    volume: number,
    delay = 0
  ) {
    try {
      const dur = Math.max(0.08, duration);
      const now = ctx.currentTime + Math.max(0, delay);
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(Math.max(40, freq), now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0005, volume), now + Math.min(0.06, dur * 0.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // ignore Web Audio failure on constrained environments
    }
  }

  private trackMusicNode(node: AudioScheduledSourceNode) {
    this.musicActiveNodes.add(node);
    node.onended = () => {
      this.musicActiveNodes.delete(node);
    };
  }

  private attachResumeHook() {
    if (this.resumeHookAttached || typeof window === 'undefined') return;
    this.resumeHookAttached = true;
    const onUnlock = () => {
      if (!this.ctx) return;
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx?.state === 'running') {
            window.removeEventListener('pointerdown', onUnlock);
            window.removeEventListener('keydown', onUnlock);
            this.resumeHookAttached = false;
            if (this.musicWantedSettings?.musicEnabled && this.musicWantedSettings.sfxVolume > 0) {
              if (!this.musicActive) {
                this.syncMusic(this.musicWantedSettings, this.currentRealmId);
              } else {
                if (this.musicTimerId !== null) {
                  window.clearTimeout(this.musicTimerId);
                  this.musicTimerId = null;
                }
                this.scheduleNextMusicStep();
              }
            }
          }
        })
        .catch(() => {});
    };
    window.addEventListener('pointerdown', onUnlock, { passive: true });
    window.addEventListener('keydown', onUnlock, { passive: true });
  }

  private setupMusicBus(ctx: AudioContext, out: AudioNode, volume: number, profile: RealmMusicProfile) {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(Math.max(0.0005, volume), ctx.currentTime + 0.65);

    const musicToneFilter = ctx.createBiquadFilter();
    musicToneFilter.type = 'lowpass';
    musicToneFilter.frequency.value = profile.filterHz;
    musicToneFilter.Q.value = 0.5;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.76;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = profile.delayA;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = Math.min(1800, profile.filterHz * 0.72);
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = profile.delayFeedback;
    const delayWet = ctx.createGain();
    delayWet.gain.value = profile.delayWet;

    const reverbSend = ctx.createGain();
    reverbSend.gain.value = profile.reverbSend;
    const echoB = ctx.createDelay(1.0);
    echoB.delayTime.value = profile.delayB;
    const echoBFilter = ctx.createBiquadFilter();
    echoBFilter.type = 'lowpass';
    echoBFilter.frequency.value = Math.min(1400, profile.filterHz * 0.58);
    const echoBFeedback = ctx.createGain();
    echoBFeedback.gain.value = Math.min(0.42, profile.delayFeedback * 0.92);
    const echoBWet = ctx.createGain();
    echoBWet.gain.value = Math.min(0.32, profile.delayWet * 1.05);

    dryGain.connect(musicToneFilter);
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(delayWet);
    delayWet.connect(musicToneFilter);

    reverbSend.connect(echoB);
    echoB.connect(echoBFilter);
    echoBFilter.connect(echoBFeedback);
    echoBFeedback.connect(echoB);
    echoBFilter.connect(echoBWet);
    echoBWet.connect(musicToneFilter);

    musicToneFilter.connect(masterGain);
    masterGain.connect(out);

    this.musicGain = masterGain;
    this.musicToneFilter = musicToneFilter;
    this.musicDry = dryGain;
    this.musicDelay = delay;
    this.musicDelayFeedback = delayFeedback;
    this.musicDelayWet = delayWet;
    this.musicEchoB = echoB;
    this.musicReverb = reverbSend;
    this.musicCleanupNodes = [
      masterGain,
      musicToneFilter,
      dryGain,
      delay,
      delayFilter,
      delayFeedback,
      delayWet,
      reverbSend,
      echoB,
      echoBFilter,
      echoBFeedback,
      echoBWet,
    ];
  }

  private triggerMusicPad(
    ctx: AudioContext,
    chordFreqs: number[],
    durationSec: number,
    voice: RealmPadVoice,
    padGainAmt: number
  ) {
    if (!this.musicDry || !this.musicReverb) return;
    const now = ctx.currentTime + 0.025;
    const padBus = ctx.createGain();
    const fadeIn = voice === 'neon_analog' ? 0.45 : voice === 'magma_dark' || voice === 'toxic_grit' ? 0.85 : 1.15;
    const fadeOut = Math.min(1.4, durationSec * 0.28);
    padBus.gain.setValueAtTime(0.0001, now);
    padBus.gain.linearRampToValueAtTime(padGainAmt, now + Math.min(fadeIn, durationSec * 0.45));
    padBus.gain.setValueAtTime(padGainAmt, now + Math.max(fadeIn + 0.1, durationSec - fadeOut));
    padBus.gain.exponentialRampToValueAtTime(0.0005, now + durationSec + 0.22);
    padBus.gain.linearRampToValueAtTime(0, now + durationSec + 0.3);

    padBus.connect(this.musicDry);
    padBus.connect(this.musicReverb);

    const isBright = voice === 'ice_glass' || voice === 'sky_airy' || voice === 'cosmic_nebula';
    const isGritty = voice === 'magma_dark' || voice === 'toxic_grit' || voice === 'neon_analog';
    const isWarmSaw = voice === 'desert_sun' || voice === 'mushroom_dream';

    chordFreqs.forEach((freq, i) => {
      const pairs: [OscillatorType, number, number][] = isGritty
        ? [
            ['sawtooth', i % 2 === 0 ? 1.003 : 0.997, 0.34],
            ['triangle', 0.5, 0.24],
          ]
        : isBright
        ? [
            ['sine', 1.0, 0.52],
            ['triangle', i % 2 === 0 ? 1.003 : 0.997, 0.2],
            ['sine', 2.0, 0.09],
          ]
        : isWarmSaw
        ? [
            ['triangle', 1.0, 0.48],
            ['sawtooth', i % 2 === 0 ? 1.002 : 0.998, 0.16],
          ]
        : [
            ['sine', 1.0, 0.58],
            ['triangle', i % 2 === 0 ? 1.0025 : 0.9975, voice === 'temple_drone' ? 0.26 : 0.2],
          ];

      pairs.forEach(([wave, mult, amp]) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const voiceGain = ctx.createGain();

        osc.type = wave;
        osc.frequency.setValueAtTime(freq * mult, now);
        voiceGain.gain.value = amp / chordFreqs.length;

        filter.type = 'lowpass';
        const fLow = isBright ? 460 : isGritty ? 240 : 320;
        const fPeak = isBright ? 1320 : voice === 'neon_analog' ? 980 : isGritty ? 520 : voice === 'desert_sun' ? 760 : 620;
        filter.frequency.setValueAtTime(fLow, now);
        filter.frequency.exponentialRampToValueAtTime(fPeak, now + durationSec * 0.52);
        filter.frequency.exponentialRampToValueAtTime(Math.max(180, fLow * 1.05), now + durationSec);

        osc.connect(filter);
        filter.connect(voiceGain);
        voiceGain.connect(padBus);
        osc.start(now);
        osc.stop(now + durationSec + 0.34);
        this.trackMusicNode(osc);
      });
    });
  }

  private triggerMusicBass(
    ctx: AudioContext,
    freq: number,
    durationSec: number,
    gainAmt: number,
    voice: RealmBassVoice
  ) {
    if (!this.musicDry || !this.musicReverb) return;
    const now = ctx.currentTime + 0.025;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (voice === 'synth_octave') {
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.Q.value = 3.2;
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + Math.max(0.08, durationSec * 0.85));
    } else if (voice === 'forge_rumble') {
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(75, now + Math.max(0.08, durationSec * 0.8));
    } else if (voice === 'twang_walk') {
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(360, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + Math.max(0.08, durationSec * 0.72));
    } else if (voice === 'crystal_low') {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + Math.max(0.08, durationSec * 0.8));
    } else {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + Math.max(0.08, durationSec * 0.7));
    }

    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainAmt, now + (voice === 'synth_octave' ? 0.01 : 0.025));
    gain.gain.exponentialRampToValueAtTime(0.0005, now + Math.max(0.04, durationSec - 0.02));
    gain.gain.linearRampToValueAtTime(0, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicDry);
    if (voice !== 'synth_octave') {
      gain.connect(this.musicReverb);
    }

    osc.start(now);
    osc.stop(now + durationSec + 0.03);
    this.trackMusicNode(osc);
  }

  private triggerRealmLeadNote(
    ctx: AudioContext,
    freq: number,
    gainAmt: number,
    voice: RealmLeadVoice,
    sendDelay = true
  ) {
    if (!this.musicDry || !this.musicDelay || !this.musicReverb) return;
    const now = ctx.currentTime + 0.025;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    let dur = 1.32;
    let attack = 0.02;

    switch (voice) {
      case 'banjo_twang':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq * 1.012, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.035);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2.0, now);
        overtoneGain.gain.value = 0.14;
        filter.type = 'bandpass';
        filter.Q.value = 1.3;
        filter.frequency.setValueAtTime(Math.min(2000, freq * 2.6), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.1), now + 0.34);
        dur = 0.56;
        attack = 0.005;
        break;

      case 'ice_bell':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2.756, now);
        overtoneGain.gain.value = 0.14;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(2900, freq * 3.4), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.2), now + 1.45);
        dur = 1.7;
        attack = 0.008;
        break;

      case 'temple_marimba':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 3.0, now);
        overtoneGain.gain.value = 0.09;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(1300, freq * 2.4), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 0.9), now + 0.42);
        dur = 0.62;
        attack = 0.006;
        break;

      case 'music_box':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2.0, now);
        overtoneGain.gain.value = 0.12;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(2400, freq * 3.0), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.15), now + 0.88);
        dur = 1.05;
        attack = 0.004;
        break;

      case 'forge_brass':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'square';
        overtone.frequency.setValueAtTime(freq * 0.5, now);
        overtoneGain.gain.value = 0.16;
        filter.type = 'lowpass';
        filter.Q.value = 1.6;
        filter.frequency.setValueAtTime(Math.min(1150, freq * 2.6), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 0.85), now + 0.48);
        dur = 0.68;
        attack = 0.035;
        break;

      case 'synth_arp':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'square';
        overtone.frequency.setValueAtTime(freq * 1.003, now);
        overtoneGain.gain.value = 0.14;
        filter.type = 'lowpass';
        filter.Q.value = 3.0;
        filter.frequency.setValueAtTime(Math.min(2600, freq * 3.6), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 0.9), now + 0.24);
        dur = 0.34;
        attack = 0.005;
        break;

      case 'sky_harp':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2.0, now);
        overtoneGain.gain.value = 0.15;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(2300, freq * 2.8), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.1), now + 1.05);
        dur = 1.38;
        attack = 0.008;
        break;

      case 'acid_squelch':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'sawtooth';
        overtone.frequency.setValueAtTime(freq * 1.006, now);
        overtoneGain.gain.value = 0.14;
        filter.type = 'bandpass';
        filter.Q.value = 4.2;
        filter.frequency.setValueAtTime(Math.min(1800, freq * 3.2), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 0.9), now + 0.36);
        dur = 0.48;
        attack = 0.008;
        break;

      case 'cosmic_lead':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 1.5, now);
        overtoneGain.gain.value = 0.09;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(2100, freq * 2.8), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 0.95), now + 1.65);
        dur = 1.95;
        attack = 0.075;
        break;

      case 'kalimba':
      default:
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2.0, now);
        overtoneGain.gain.value = 0.06;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(1150, freq * 2.2), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 0.85), now + 0.9);
        dur = 1.32;
        attack = 0.026;
        break;
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainAmt, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    gain.gain.linearRampToValueAtTime(0, now + dur + 0.04);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);

    gain.connect(this.musicDry);
    gain.connect(this.musicReverb);
    if (sendDelay) {
      gain.connect(this.musicDelay);
    }

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.06);
    overtone.stop(now + dur + 0.06);
    this.trackMusicNode(osc);
    this.trackMusicNode(overtone);
  }

  private triggerRealmPerc(
    ctx: AudioContext,
    voice: RealmPercVoice,
    gainAmt: number,
    isSecondary: boolean
  ) {
    if (!this.musicDry || !this.musicReverb) return;
    const now = ctx.currentTime + 0.025;

    if (voice === 'woodblock_gallop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = isSecondary ? 520 : 370;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainAmt * (isSecondary ? 0.6 : 0.85), now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);
      osc.connect(gain);
      gain.connect(this.musicDry);
      osc.start(now);
      osc.stop(now + 0.075);
      this.trackMusicNode(osc);
      return;
    }

    if (voice === 'frost_chime' || voice === 'wind_tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const base = voice === 'frost_chime' ? (isSecondary ? 2217 : 1760) : isSecondary ? 1568 : 1318;
      osc.frequency.setValueAtTime(base, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainAmt * (isSecondary ? 0.45 : 0.72), now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);
      osc.connect(gain);
      gain.connect(this.musicReverb);
      osc.start(now);
      osc.stop(now + 0.45);
      this.trackMusicNode(osc);
      return;
    }

    if (voice === 'taiko_shaker') {
      if (isSecondary) {
        this.noiseBurst(ctx, this.musicDry, {
          texture: 'crisp',
          filterType: 'bandpass',
          freqStart: 2200,
          freqEnd: 1400,
          q: 1.6,
          duration: 0.055,
          volume: gainAmt * 0.34,
          attack: 0.004,
        });
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainAmt * 1.15, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.26);
        osc.connect(gain);
        gain.connect(this.musicDry);
        gain.connect(this.musicReverb);
        osc.start(now);
        osc.stop(now + 0.28);
        this.trackMusicNode(osc);
      }
      return;
    }

    if (voice === 'spore_pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isSecondary ? 440 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(isSecondary ? 760 : 520, now + 0.06);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainAmt * 0.58, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.08);
      osc.connect(gain);
      gain.connect(this.musicDry);
      gain.connect(this.musicReverb);
      osc.start(now);
      osc.stop(now + 0.09);
      this.trackMusicNode(osc);
      return;
    }

    if (voice === 'anvil_clang') {
      if (isSecondary) {
        const a = ctx.createOscillator();
        const b = ctx.createOscillator();
        const gain = ctx.createGain();
        a.type = 'triangle';
        b.type = 'square';
        a.frequency.setValueAtTime(520, now);
        b.frequency.setValueAtTime(1185, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainAmt * 0.34, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
        a.connect(gain);
        b.connect(gain);
        gain.connect(this.musicReverb);
        a.start(now);
        b.start(now);
        a.stop(now + 0.18);
        b.stop(now + 0.18);
        this.trackMusicNode(a);
        this.trackMusicNode(b);
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(102, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainAmt * 1.1, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
        osc.connect(gain);
        gain.connect(this.musicDry);
        osc.start(now);
        osc.stop(now + 0.24);
        this.trackMusicNode(osc);
      }
      return;
    }

    if (voice === 'electro_kit') {
      if (isSecondary) {
        this.noiseBurst(ctx, this.musicDry, {
          texture: 'crisp',
          filterType: 'highpass',
          freqStart: 2400,
          q: 0.7,
          duration: 0.04,
          volume: gainAmt * 0.32,
          attack: 0.002,
        });
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(132, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainAmt * 1.1, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.13);
        osc.connect(gain);
        gain.connect(this.musicDry);
        osc.start(now);
        osc.stop(now + 0.15);
        this.trackMusicNode(osc);
      }
      return;
    }

    if (voice === 'steam_piston') {
      if (isSecondary) {
        this.noiseBurst(ctx, this.musicDry, {
          texture: 'crisp',
          filterType: 'bandpass',
          freqStart: 1650,
          freqEnd: 780,
          q: 1.8,
          duration: 0.09,
          volume: gainAmt * 0.42,
          attack: 0.004,
        });
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(92, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainAmt * 1.0, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
        osc.connect(gain);
        gain.connect(this.musicDry);
        osc.start(now);
        osc.stop(now + 0.2);
        this.trackMusicNode(osc);
      }
      return;
    }

    if (voice === 'pulsar_ping') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isSecondary ? 1046.5 : 466.16, now);
      osc.frequency.exponentialRampToValueAtTime(isSecondary ? 932.33 : 415.3, now + 0.48);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainAmt * (isSecondary ? 0.52 : 0.8), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.56);
      osc.connect(gain);
      gain.connect(this.musicReverb);
      osc.start(now);
      osc.stop(now + 0.6);
      this.trackMusicNode(osc);
      return;
    }

    // Default: cavern_pulse
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(76, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainAmt, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.17);
    gain.gain.linearRampToValueAtTime(0, now + 0.19);
    osc.connect(gain);
    gain.connect(this.musicDry);
    gain.connect(this.musicReverb);
    osc.start(now);
    osc.stop(now + 0.21);
    this.trackMusicNode(osc);
  }

  private scheduleNextMusicStep() {
    if (!this.musicActive || !this.ctx) return;
    const ctx = this.ctx;
    const profile = getRealmMusicProfile(this.currentRealmId);
    const stepMs = Math.max(175, profile.stepMs - Math.round(this.horrorTension * 42));
    const stepSec = stepMs / 1000;

    if (ctx.state === 'running') {
      const stepInCycle = this.musicStep % 64;
      const barIdx = Math.floor(stepInCycle / 16);
      const stepInBar = stepInCycle % 16;
      const chord = profile.chords[barIdx];

      if (stepInBar === 0) {
        this.triggerMusicPad(
          ctx,
          chord.pad,
          profile.padDurationSteps * stepSec,
          profile.padVoice,
          profile.padGain
        );
        if (stepInCycle === 0) {
          this.musicPhraseVariant = (this.musicPhraseVariant + 1) % 3;
        }
      }

      for (const b of profile.bassSteps) {
        if (b.step === stepInBar) {
          this.triggerMusicBass(
            ctx,
            chord.bass[b.slot],
            b.durSteps * stepSec,
            profile.bassGain * b.gainMult,
            profile.bassVoice
          );
        }
      }

      const motifIdx = stepInCycle % 32;
      const activeMotif = stepInCycle < 32 ? profile.motifA : profile.motifB;
      const noteFreq = activeMotif[motifIdx];
      const shouldPlayMelody =
        noteFreq !== null && !(this.musicPhraseVariant === 2 && barIdx >= 2 && stepInBar >= 8);
      if (shouldPlayMelody && noteFreq !== null) {
        const accent = stepInBar % 4 === 0 ? profile.leadGain : profile.leadGain * 0.72;
        this.triggerRealmLeadNote(ctx, noteFreq, accent, profile.leadVoice, stepInBar % 2 === 0);
        if (profile.sparkleOctaveOnStep4 && stepInBar === 4 && (barIdx === 1 || barIdx === 3)) {
          this.triggerRealmLeadNote(ctx, noteFreq * 2, accent * 0.38, profile.leadVoice, true);
        } else if (profile.arpeggioHarmony && stepInBar % 8 === 4 && chord.pad[2]) {
          this.triggerRealmLeadNote(ctx, chord.pad[2] * 2, accent * 0.28, profile.leadVoice, true);
        }
      }

      if (profile.percSteps.includes(stepInBar)) {
        this.triggerRealmPerc(ctx, profile.percVoice, profile.percGain, false);
      } else if (profile.secondaryPercSteps.includes(stepInBar)) {
        this.triggerRealmPerc(ctx, profile.percVoice, profile.percGain, true);
      }

      if (this.horrorTension >= 0.45) {
        if (stepInBar === 4 || stepInBar === 12) {
          this.triggerRealmPerc(ctx, 'cavern_pulse', 0.14, false);
        }
        if (stepInBar === 0 && barIdx % 2 === 1 && this.musicDry && this.musicReverb) {
          this.triggerMusicBass(ctx, 51.91, 1.35, 0.22 * this.horrorTension, 'soft_sub');
        }
      }

      this.musicStep++;
    }

    this.musicTimerId = window.setTimeout(() => this.scheduleNextMusicStep(), stepMs);
  }

  public getCurrentRealmMusic(): RealmMusicProfile {
    return getRealmMusicProfile(this.currentRealmId);
  }

  public setHorrorTension(level: number) {
    this.horrorTension = Math.max(0, Math.min(1, level));
  }

  public syncMusic(settings: GameSettings, envId?: string) {
    this.musicWantedSettings = settings;
    const nextRealmId = envId ? getRealmMusicProfile(envId).envId : this.currentRealmId;
    const realmChanged = nextRealmId !== this.currentRealmId;
    const targetVol = 0.72 * settings.sfxVolume;

    if (settings.musicEnabled && settings.sfxVolume > 0) {
      try {
        const audio = this.ensureContext();
        if (!audio) return;
        const { ctx, out } = audio;

        if (ctx.state === 'suspended') {
          this.attachResumeHook();
        }

        if (!this.musicActive) {
          this.currentRealmId = nextRealmId;
          this.musicActive = true;
          this.musicStep = 0;
          this.musicPhraseVariant = 0;
          const profile = getRealmMusicProfile(nextRealmId);
          this.setupMusicBus(ctx, out, targetVol, profile);
          this.scheduleNextMusicStep();
        } else if (realmChanged) {
          this.currentRealmId = nextRealmId;
          const nextProfile = getRealmMusicProfile(nextRealmId);
          if (this.musicSwitchTimerId !== null) {
            window.clearTimeout(this.musicSwitchTimerId);
            this.musicSwitchTimerId = null;
          }
          if (this.musicGain) {
            this.musicGain.gain.cancelScheduledValues(ctx.currentTime);
            this.musicGain.gain.setTargetAtTime(0.0005, ctx.currentTime, 0.08);
          }
          this.musicSwitchTimerId = window.setTimeout(() => {
            this.musicSwitchTimerId = null;
            if (!this.musicWantedSettings?.musicEnabled || this.musicWantedSettings.sfxVolume <= 0) {
              return;
            }
            const freshVol = 0.72 * this.musicWantedSettings.sfxVolume;
            this.stopMusic();
            this.currentRealmId = nextProfile.envId;
            const liveAudio = this.ensureContext();
            if (!liveAudio) return;
            this.musicActive = true;
            this.musicStep = 0;
            this.musicPhraseVariant = 0;
            this.setupMusicBus(liveAudio.ctx, liveAudio.out, freshVol, nextProfile);
            this.scheduleNextMusicStep();
          }, 260);
        } else if (this.musicGain) {
          this.musicGain.gain.setTargetAtTime(Math.max(0.0005, targetVol), ctx.currentTime, 0.08);
        }
      } catch {
        // ignore audio failure so gameplay never crashes
      }
    } else {
      this.currentRealmId = nextRealmId;
      if (this.musicActive) {
        this.stopMusic();
      }
    }
  }

  public stopMusic() {
    this.musicActive = false;
    if (this.musicSwitchTimerId !== null) {
      window.clearTimeout(this.musicSwitchTimerId);
      this.musicSwitchTimerId = null;
    }
    if (this.musicDuckTimerId !== null) {
      window.clearTimeout(this.musicDuckTimerId);
      this.musicDuckTimerId = null;
    }
    if (this.musicTimerId !== null) {
      window.clearTimeout(this.musicTimerId);
      this.musicTimerId = null;
    }
    this.musicActiveNodes.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // ignore
      }
    });
    this.musicActiveNodes.clear();

    this.musicCleanupNodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    });
    this.musicCleanupNodes = [];
    this.musicGain = null;
    this.musicToneFilter = null;
    this.musicDry = null;
    this.musicDelay = null;
    this.musicDelayFeedback = null;
    this.musicDelayWet = null;
    this.musicEchoB = null;
    this.musicReverb = null;
  }

  public playHit(
    settings: GameSettings,
    isCrit: boolean,
    isCrystal: boolean,
    isMetal = false
  ) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.34 * settings.sfxVolume;
    const pv = 0.92 + Math.random() * 0.16;

    // If the user loaded their own custom attack SFX, play it cleanly!
    if (this.playCustomSlot(ctx, out, 'attack', (isCrit ? 1.15 : 0.9) * settings.sfxVolume, pv)) {
      if (isCrit) {
        this.impactTransient(ctx, out, {
          wave: 'sine',
          freqStart: 95,
          freqEnd: 22,
          duration: 0.14,
          volume: v * 0.7,
        });
      }
      return;
    }

    // 0. Subtle pickaxe swing air thump (lowpass, no high-frequency static)
    this.noiseBurst(ctx, out, {
      texture: 'rumble',
      filterType: 'lowpass',
      freqStart: 640 * pv,
      freqEnd: 240 * pv,
      q: 0.6,
      duration: 0.032,
      volume: v * 0.24,
      attack: 0.004,
    });

    // 1. Clean steel-on-stone contact snap
    this.impactTransient(ctx, out, {
      wave: 'triangle',
      freqStart: (isCrit ? 360 : isMetal ? 310 : isCrystal ? 280 : 265) * pv,
      freqEnd: 40,
      duration: 0.045,
      volume: v * (isCrit ? 0.92 : 0.72),
    });

    // 2. Chest-punching sub-bass rock weight
    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: (isCrit ? 138 : 108) * pv,
      freqEnd: 24,
      duration: isCrit ? 0.13 : 0.09,
      volume: v * (isCrit ? 1.0 : 0.8),
    });

    // 3. Clean fracture crack (bandpass <= 1450Hz, zero high-end hiss)
    this.noiseBurst(ctx, out, {
      texture: 'crisp',
      filterType: 'bandpass',
      freqStart: (isCrit ? 1450 : isMetal ? 1320 : isCrystal ? 1400 : 1180) * pv,
      freqEnd: 340,
      q: 0.95,
      duration: isCrit ? 0.085 : 0.058,
      volume: v * (isCrit ? 0.48 : 0.36),
      attack: 0.003,
    });

    // 4. Material-specific foley character
    if (isMetal) {
      this.mineralPing(
        ctx,
        out,
        [980 * pv, 1520 * pv, 2140 * pv],
        isCrit ? 0.13 : 0.088,
        v * (isCrit ? 0.26 : 0.18)
      );
      this.noiseBurst(ctx, out, {
        texture: 'rumble',
        filterType: 'lowpass',
        freqStart: 620 * pv,
        freqEnd: 140,
        q: 0.7,
        duration: 0.08,
        volume: v * 0.4,
        attack: 0.003,
      });
    } else if (isCrystal) {
      this.mineralPing(
        ctx,
        out,
        [1560 * pv, 2340 * pv],
        isCrit ? 0.115 : 0.078,
        v * (isCrit ? 0.22 : 0.15)
      );
    } else {
      this.mineralPing(ctx, out, [1180 * pv], 0.036, v * 0.1);
      this.noiseBurst(ctx, out, {
        texture: 'rumble',
        filterType: 'lowpass',
        freqStart: 880 * pv,
        freqEnd: 260,
        q: 0.8,
        duration: 0.065,
        volume: v * 0.34,
        attack: 0.004,
        delay: 0.014,
      });
    }

    if (isCrit) {
      this.impactTransient(ctx, out, {
        wave: 'sine',
        freqStart: 82,
        freqEnd: 20,
        duration: 0.19,
        volume: v * 0.9,
        delay: 0.008,
      });
    }
  }

  public playCrack(settings: GameSettings) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.24 * settings.sfxVolume;

    this.impactTransient(ctx, out, {
      wave: 'triangle',
      freqStart: 230,
      freqEnd: 38,
      duration: 0.06,
      volume: v * 0.68,
    });
    this.noiseBurst(ctx, out, {
      texture: 'crisp',
      filterType: 'bandpass',
      freqStart: 1350,
      freqEnd: 420,
      q: 0.95,
      duration: 0.065,
      volume: v * 0.45,
      attack: 0.003,
    });
    this.noiseBurst(ctx, out, {
      texture: 'rumble',
      filterType: 'lowpass',
      freqStart: 980,
      freqEnd: 260,
      q: 0.8,
      duration: 0.075,
      volume: v * 0.42,
      attack: 0.003,
      delay: 0.035,
    });
  }

  public playBreak(settings: GameSettings, isRare: boolean, isCrystal = false) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.32 * settings.sfxVolume;

    this.impactTransient(ctx, out, {
      wave: 'triangle',
      freqStart: 270,
      freqEnd: 28,
      duration: 0.14,
      volume: v * 0.9,
    });
    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: 95,
      freqEnd: 20,
      duration: 0.36,
      volume: v * 1.1,
    });
    this.noiseBurst(ctx, out, {
      texture: 'crisp',
      filterType: 'bandpass',
      freqStart: 1500,
      freqEnd: 240,
      q: 0.75,
      duration: 0.24,
      volume: v * 0.62,
      attack: 0.004,
    });
    this.noiseBurst(ctx, out, {
      texture: 'rumble',
      filterType: 'lowpass',
      freqStart: 720,
      freqEnd: 110,
      q: 0.7,
      duration: 0.35,
      volume: v * 0.8,
      attack: 0.004,
    });

    const rubbleDelays = [0.055, 0.115, 0.18, 0.255, 0.335];
    rubbleDelays.forEach((d, idx) => {
      const freq = 1150 - idx * 160 + Math.random() * 140;
      this.impactTransient(ctx, out, {
        wave: 'triangle',
        freqStart: 160 - idx * 18,
        freqEnd: 34,
        duration: 0.055,
        volume: v * (0.45 - idx * 0.07),
        delay: d,
      });
      this.noiseBurst(ctx, out, {
        texture: 'rumble',
        filterType: 'lowpass',
        freqStart: freq,
        freqEnd: Math.max(180, freq * 0.42),
        q: 0.85,
        duration: 0.07 + Math.random() * 0.03,
        volume: v * (0.44 - idx * 0.06),
        attack: 0.004,
        delay: d,
      });
    });

    if (isCrystal || isRare) {
      const notes = [1318.5, 1760, 2093];
      notes.forEach((freq, i) => {
        this.mineralPing(ctx, out, [freq], 0.14, v * 0.15, 0.03 + i * 0.045);
      });
    }
  }

  public playShardPickup(settings: GameSettings) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.16 * settings.sfxVolume;
    const pitch = 0.95 + Math.random() * 0.14;

    this.mineralPing(ctx, out, [1280 * pitch, 1920 * pitch], 0.075, v * 0.55);
  }

  public playDiscovery(settings: GameSettings) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.2 * settings.sfxVolume;

    [261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
      this.softPadSwell(ctx, out, freq, 0.52, v * 0.42, i * 0.07);
    });
  }

  public playPurchase(settings: GameSettings) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.18 * settings.sfxVolume;

    this.impactTransient(ctx, out, {
      wave: 'triangle',
      freqStart: 220,
      freqEnd: 55,
      duration: 0.06,
      volume: v * 0.75,
    });
    this.mineralPing(ctx, out, [980, 1470], 0.07, v * 0.4, 0.02);
  }

  public playForge(settings: GameSettings) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.28 * settings.sfxVolume;

    this.impactTransient(ctx, out, {
      wave: 'triangle',
      freqStart: 240,
      freqEnd: 28,
      duration: 0.18,
      volume: v * 1.0,
    });
    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: 85,
      freqEnd: 22,
      duration: 0.28,
      volume: v * 0.9,
    });
    this.mineralPing(ctx, out, [880, 1345], 0.24, v * 0.28);
    this.noiseBurst(ctx, out, {
      texture: 'rumble',
      filterType: 'lowpass',
      freqStart: 1200,
      freqEnd: 280,
      q: 0.75,
      duration: 0.16,
      volume: v * 0.45,
      attack: 0.004,
    });
  }

  public playHeartbeat(settings: GameSettings, intensity = 0.7) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = (0.18 + intensity * 0.16) * settings.sfxVolume;

    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: 66,
      freqEnd: 26,
      duration: 0.11,
      volume: v,
    });
    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: 54,
      freqEnd: 24,
      duration: 0.12,
      volume: v * 0.72,
      delay: 0.155,
    });
  }

  public playMonsterGrowl(settings: GameSettings, urgent = false) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;

    if (this.playCustomSlot(ctx, out, 'growl', (urgent ? 1.0 : 0.72) * settings.sfxVolume)) {
      return;
    }

    const v = (urgent ? 0.34 : 0.24) * settings.sfxVolume;
    const dur = urgent ? 0.9 : 0.72;
    const now = ctx.currentTime;

    // Clean deep cavern sub-rumble (zero static/distortion)
    this.noiseBurst(ctx, out, {
      texture: 'rumble',
      filterType: 'lowpass',
      freqStart: urgent ? 340 : 240,
      freqEnd: 110,
      q: 1.2,
      duration: dur,
      volume: v * 0.75,
      attack: 0.08,
    });

    const fry = ctx.createOscillator();
    const fryLp = ctx.createBiquadFilter();
    const fryGain = ctx.createGain();
    fry.type = 'triangle';
    fry.frequency.setValueAtTime(urgent ? 58 : 46, now);
    fry.frequency.exponentialRampToValueAtTime(30, now + dur);
    fryLp.type = 'lowpass';
    fryLp.frequency.setValueAtTime(190, now);
    fryGain.gain.setValueAtTime(0.0001, now);
    fryGain.gain.linearRampToValueAtTime(v * 0.65, now + 0.09);
    fryGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    fry.connect(fryLp);
    fryLp.connect(fryGain);
    fryGain.connect(out);
    fry.start(now);
    fry.stop(now + dur + 0.04);
  }

  private triggerScareImpactSweetener(ctx: AudioContext, out: AudioNode, settings: GameSettings, cueDelaySec: number) {
    const v = Math.min(0.65, 0.52 * settings.sfxVolume);
    if (v <= 0.01) return;

    // 0. Eerie cold-snap tick when glowing eyes first blink open in the blackout
    if (cueDelaySec >= 0.06) {
      this.mineralPing(ctx, out, [1860, 2790], 0.075, v * 0.25, Math.max(0.02, cueDelaySec * 0.42));
    }

    // 1. Chest-rattling sub-bass slam right on monster face lunge
    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: 155,
      freqEnd: 20,
      duration: 0.72,
      volume: v * 1.15,
      delay: cueDelaySec,
    });
    this.impactTransient(ctx, out, {
      wave: 'triangle',
      freqStart: 420,
      freqEnd: 34,
      duration: 0.14,
      volume: v * 0.85,
      delay: cueDelaySec,
    });

    // 2. Headlamp glass shatter + tearing claw rasp
    this.noiseBurst(ctx, out, {
      texture: 'crisp',
      filterType: 'bandpass',
      freqStart: 3600,
      freqEnd: 520,
      q: 0.9,
      duration: 0.34,
      volume: v * 0.72,
      attack: 0.002,
      delay: cueDelaySec + 0.015,
    });

    // 3. Dissonant tritone horror chord sting
    const stingAt = ctx.currentTime + cueDelaySec + 0.012;
    [311.13, 440.0, 622.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 1 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, stingAt);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, stingAt + 0.55);
      g.gain.setValueAtTime(0.0001, stingAt);
      g.gain.linearRampToValueAtTime(v * 0.14, stingAt + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, stingAt + 0.55);
      osc.connect(g);
      g.connect(out);
      osc.start(stingAt);
      osc.stop(stingAt + 0.58);
    });

    // 4. Secondary bite lunge thump synced with MonsterBoneRig's 0.46s snap
    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: 120,
      freqEnd: 22,
      duration: 0.35,
      volume: v * 0.9,
      delay: cueDelaySec + 0.46,
    });
  }

  public playJumpScare(settings: GameSettings, cueDelaySec = 0): number {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return 1500;
    const audio = this.ensureContext();
    if (!audio) return 1500;
    const { ctx, out } = audio;

    // 1. Check custom jump scare random pool first (+ legacy single jumpscare slot)
    this.loadCustomMeta();
    const candidates: { buffer?: AudioBuffer; url: string }[] = [];
    for (const entry of this.customJumpScarePool) {
      candidates.push({ buffer: entry.decoded, url: entry.objectUrl });
    }
    if (this.customBuffers.jumpscare || this.customMeta.jumpscare?.dataUrl) {
      candidates.push({
        buffer: this.customBuffers.jumpscare,
        url: this.customMeta.jumpscare?.dataUrl ?? '',
      });
    }

    if (candidates.length > 0) {
      let pickIdx = Math.floor(Math.random() * candidates.length);
      if (candidates.length > 1 && pickIdx === this.lastCustomScareIndex) {
        pickIdx = (pickIdx + 1 + Math.floor(Math.random() * (candidates.length - 1))) % candidates.length;
      }
      this.lastCustomScareIndex = pickIdx;

      const chosen = candidates[pickIdx];
      const playVol = Math.min(0.78, 0.78 * settings.sfxVolume);
      const durationMs = chosen.buffer ? Math.round(chosen.buffer.duration * 1000) : 2250;

      this.duckMusicFor(durationMs + 350);
      this.triggerScareImpactSweetener(ctx, out, settings, cueDelaySec);

      if (chosen.buffer && ctx.state === 'running') {
        this.playBufferDirect(ctx, chosen.buffer, playVol, 1, cueDelaySec, 0);
      } else if (chosen.url) {
        this.playAudioElement(chosen.url, playVol, 1, cueDelaySec, () => {
          this.playSynthScareFallback(settings);
        });
      }
      return durationMs;
    }

    // 2. Built-in 5-Unique OGG Random Jump Scare Pool (all trimmed right to peak loud onset)
    let variant = Math.floor(Math.random() * BUILT_IN_JUMPSCARE_OGGS.length);
    if (variant === this.lastBuiltInScareVariant) {
      variant =
        (variant + 1 + Math.floor(Math.random() * (BUILT_IN_JUMPSCARE_OGGS.length - 1))) %
        BUILT_IN_JUMPSCARE_OGGS.length;
    }
    this.lastBuiltInScareVariant = variant;

    const item = BUILT_IN_JUMPSCARE_OGGS[variant];
    const decodedOgg = this.builtInScareBuffers[variant];
    const preloadedEl = this.builtInPreloadedAudios[variant];
    const totalMs = decodedOgg
      ? Math.round(decodedOgg.duration * 1000)
      : this.builtInScareDurationsMs[variant] ?? item.defaultDurationMs;
    const durationMs = Math.max(850, totalMs - Math.round(item.startOffsetSec * 1000));
    const playVol = Math.min(0.78, 0.78 * settings.sfxVolume);

    this.duckMusicFor(durationMs + 350);
    this.triggerScareImpactSweetener(ctx, out, settings, cueDelaySec);

    if (decodedOgg && ctx.state === 'running') {
      this.playBufferDirect(ctx, decodedOgg, playVol, 1, cueDelaySec, item.startOffsetSec);
    } else {
      if (!decodedOgg) void this.warmBuiltInScares(ctx);
      this.playAudioElement(
        item.url,
        playVol,
        1,
        cueDelaySec,
        () => {
          this.playSynthScareFallback(settings);
        },
        preloadedEl,
        item.startOffsetSec
      );
    }

    return durationMs;
  }

  private playSynthScareFallback(settings: GameSettings) {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;

    let variant = Math.floor(Math.random() * 6);
    if (variant === this.lastBuiltInScareVariant) {
      variant = (variant + 1 + Math.floor(Math.random() * 5)) % 6;
    }
    this.lastBuiltInScareVariant = variant;

    const v = Math.max(0.45, 0.72 * settings.sfxVolume);
    const now = ctx.currentTime;
    const slamDelay = 0.04;
    const burstStart = now + slamDelay;

    const roarBus = ctx.createGain();
    roarBus.gain.value = 0.9;
    roarBus.connect(out);

    // Dead-cut vacuum thump right on blackout start
    this.impactTransient(ctx, out, {
      wave: 'sine',
      freqStart: 64,
      freqEnd: 22,
      duration: 0.055,
      volume: v * 0.42,
    });

    const playFormantRoar = (
      startFreq: number,
      endFreq: number,
      dur: number,
      formants: { texture: 'crisp' | 'rumble'; f0: number; f1: number; q: number; vol: number }[]
    ) => {
      formants.forEach((fm) => {
        this.noiseBurst(ctx, roarBus, {
          texture: fm.texture,
          filterType: 'bandpass',
          freqStart: fm.f0,
          freqEnd: fm.f1,
          q: fm.q,
          duration: dur,
          volume: fm.vol,
          attack: 0.008,
          delay: slamDelay,
        });
      });

      const throat = ctx.createOscillator();
      const throatLp = ctx.createBiquadFilter();
      const throatGain = ctx.createGain();
      throat.type = 'sawtooth';
      throat.frequency.setValueAtTime(startFreq, burstStart);
      throat.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), burstStart + dur);
      throatLp.type = 'lowpass';
      throatLp.frequency.setValueAtTime(Math.max(260, startFreq * 4.5), burstStart);
      throatGain.gain.setValueAtTime(0.0001, burstStart);
      throatGain.gain.linearRampToValueAtTime(v * 0.9, burstStart + 0.025);
      throatGain.gain.exponentialRampToValueAtTime(0.0001, burstStart + dur);
      throat.connect(throatLp);
      throatLp.connect(throatGain);
      throatGain.connect(roarBus);
      throat.start(burstStart);
      throat.stop(burstStart + dur + 0.04);
    };

    if (variant === 0) {
      // Variant 0: Sharp crack snap + deep cavernous monster roar
      this.impactTransient(ctx, roarBus, { wave: 'triangle', freqStart: 520, freqEnd: 42, duration: 0.08, volume: v * 1.15 });
      this.impactTransient(ctx, out, { wave: 'sine', freqStart: 150, freqEnd: 20, duration: 0.85, volume: v * 1.35, delay: slamDelay });
      playFormantRoar(96, 36, 1.35, [
        { texture: 'rumble', f0: 240, f1: 140, q: 3.8, vol: v * 1.2 },
        { texture: 'crisp', f0: 780, f1: 390, q: 4.5, vol: v * 0.95 },
        { texture: 'crisp', f0: 1550, f1: 720, q: 5.0, vol: v * 0.65 },
      ]);
    } else if (variant === 1) {
      // Variant 1: Heavy metallic clank slam + guttural beast bellow
      this.mineralPing(ctx, roarBus, [410, 685, 1140], 0.22, v * 0.52, 0.01);
      this.impactTransient(ctx, out, { wave: 'sine', freqStart: 135, freqEnd: 18, duration: 0.65, volume: v * 1.45, delay: 0.05 });
      playFormantRoar(74, 30, 0.95, [
        { texture: 'rumble', f0: 190, f1: 110, q: 4.4, vol: v * 1.3 },
        { texture: 'crisp', f0: 620, f1: 280, q: 4.8, vol: v * 0.85 },
      ]);
    } else if (variant === 2) {
      // Variant 2: Rock crack + booming deep creature snarl
      this.noiseBurst(ctx, roarBus, { texture: 'crisp', filterType: 'bandpass', freqStart: 3200, freqEnd: 520, q: 1.0, duration: 0.14, volume: v * 1.05 });
      this.impactTransient(ctx, out, { wave: 'sine', freqStart: 165, freqEnd: 22, duration: 0.9, volume: v * 1.35, delay: slamDelay });
      playFormantRoar(118, 44, 1.15, [
        { texture: 'rumble', f0: 310, f1: 860, q: 4.0, vol: v * 1.1 },
        { texture: 'crisp', f0: 1050, f1: 480, q: 5.2, vol: v * 0.92 },
        { texture: 'crisp', f0: 2100, f1: 980, q: 5.5, vol: v * 0.58 },
      ]);
    } else if (variant === 3) {
      // Variant 3: Double impact thuds + aggressive feral beast bark
      this.impactTransient(ctx, out, { wave: 'sine', freqStart: 145, freqEnd: 22, duration: 0.22, volume: v * 1.35 });
      this.impactTransient(ctx, out, { wave: 'sine', freqStart: 170, freqEnd: 20, duration: 0.45, volume: v * 1.45, delay: slamDelay });
      playFormantRoar(142, 48, 0.85, [
        { texture: 'rumble', f0: 260, f1: 580, q: 4.5, vol: v * 1.15 },
        { texture: 'crisp', f0: 1200, f1: 2100, q: 5.0, vol: v * 0.95 },
      ]);
    } else if (variant === 4) {
      // Variant 4: Harsh metallic screech + piercing horror scream
      this.impactTransient(ctx, out, { wave: 'sine', freqStart: 160, freqEnd: 22, duration: 0.75, volume: v * 1.25, delay: slamDelay });
      playFormantRoar(190, 96, 1.25, [
        { texture: 'crisp', f0: 920, f1: 1850, q: 6.2, vol: v * 1.1 },
        { texture: 'crisp', f0: 1850, f1: 3100, q: 6.8, vol: v * 0.95 },
        { texture: 'rumble', f0: 340, f1: 680, q: 4.0, vol: v * 0.85 },
      ]);
      [523.25, 554.37, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq * 1.1, burstStart);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.88, burstStart + 1.05);
        g.gain.setValueAtTime(0.0001, burstStart);
        g.gain.linearRampToValueAtTime(v * 0.24, burstStart + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, burstStart + 1.1);
        osc.connect(g);
        g.connect(out);
        osc.start(burstStart);
        osc.stop(burstStart + 1.15);
      });
    } else {
      // Variant 5: Sudden dead-cut + explosive feral high shriek
      this.impactTransient(ctx, out, { wave: 'sine', freqStart: 155, freqEnd: 24, duration: 0.65, volume: v * 1.2, delay: slamDelay });
      playFormantRoar(240, 128, 1.15, [
        { texture: 'crisp', f0: 1250, f1: 2750, q: 6.5, vol: v * 1.15 },
        { texture: 'crisp', f0: 2250, f1: 3750, q: 7.0, vol: v * 0.92 },
        { texture: 'rumble', f0: 420, f1: 920, q: 4.2, vol: v * 0.72 },
      ]);
      const shriek = ctx.createOscillator();
      const shriekLfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const shriekGain = ctx.createGain();
      shriek.type = 'triangle';
      shriek.frequency.setValueAtTime(840, burstStart);
      shriek.frequency.exponentialRampToValueAtTime(1180, burstStart + 0.16);
      shriek.frequency.exponentialRampToValueAtTime(590, burstStart + 1.05);
      shriekLfo.frequency.value = 34;
      lfoGain.gain.value = 85;
      shriekLfo.connect(lfoGain);
      lfoGain.connect(shriek.frequency);
      shriekGain.gain.setValueAtTime(0.0001, burstStart);
      shriekGain.gain.linearRampToValueAtTime(v * 0.34, burstStart + 0.014);
      shriekGain.gain.exponentialRampToValueAtTime(0.0001, burstStart + 1.08);
      shriek.connect(shriekGain);
      shriekGain.connect(roarBus);
      shriekLfo.start(burstStart);
      shriek.start(burstStart);
      shriekLfo.stop(burstStart + 1.1);
      shriek.stop(burstStart + 1.1);
    }

    // Universal razor claw tear across all variants
    this.noiseBurst(ctx, roarBus, {
      texture: 'crisp',
      filterType: 'bandpass',
      freqStart: 4400,
      freqEnd: 460,
      q: 0.85,
      duration: 0.44,
      volume: v * 1.0,
      attack: 0.001,
      delay: slamDelay + 0.05,
    });
  }

  public playRestClear(settings: GameSettings) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.18 * settings.sfxVolume;

    this.softPadSwell(ctx, out, 220.0, 0.55, v * 0.6, 0);
    this.softPadSwell(ctx, out, 293.66, 0.6, v * 0.5, 0.12);
    this.noiseBurst(ctx, out, {
      texture: 'rumble',
      filterType: 'lowpass',
      freqStart: 480,
      freqEnd: 120,
      q: 0.7,
      duration: 0.45,
      volume: v * 0.35,
      attack: 0.04,
    });
  }

  public playItemUse(itemId: ItemId, settings: GameSettings) {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const v = 0.22 * settings.sfxVolume;
    const now = ctx.currentTime + 0.01;

    const tone = (
      type: OscillatorType,
      offset: number,
      dur: number,
      f0: number,
      f1: number,
      peak: number
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now + offset);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), now + offset + dur);
      }
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + offset + Math.min(0.03, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.05);
    };

    switch (itemId) {
      case 'velvet_padding': {
        // Silky muffled cloth wrap + warm cushioned double chime
        this.noiseBurst(ctx, out, {
          texture: 'crisp',
          filterType: 'lowpass',
          freqStart: 1200,
          freqEnd: 260,
          q: 0.7,
          duration: 0.34,
          volume: v * 0.32,
          attack: 0.05,
        });
        tone('sine', 0.0, 0.42, 330, 294, v * 0.45);
        tone('sine', 0.11, 0.55, 440, 392, v * 0.35);
        break;
      }
      case 'silence_tonic': {
        // Bottle pop + downward hush sweep + singing bowl tranquility ring
        tone('sine', 0.0, 0.12, 520, 880, v * 0.38);
        this.noiseBurst(ctx, out, {
          texture: 'crisp',
          filterType: 'bandpass',
          freqStart: 3200,
          freqEnd: 340,
          q: 1.2,
          duration: 0.55,
          volume: v * 0.45,
          attack: 0.02,
          delay: 0.05,
        });
        tone('sine', 0.14, 0.95, 659.25, 654, v * 0.34);
        tone('triangle', 0.2, 0.85, 329.63, 328, v * 0.22);
        break;
      }
      case 'chrono_hourglass': {
        // Crisp rapid clockwork ticks + accelerating sand cascade + upward shimmer
        [0, 0.08, 0.15, 0.21, 0.26, 0.3].forEach((off, i) => {
          tone('square', off, 0.035, i % 2 === 0 ? 1280 : 960, i % 2 === 0 ? 1050 : 780, v * 0.18);
        });
        this.noiseBurst(ctx, out, {
          texture: 'crisp',
          filterType: 'highpass',
          freqStart: 2200,
          freqEnd: 4600,
          q: 0.9,
          duration: 0.48,
          volume: v * 0.28,
          attack: 0.03,
        });
        tone('triangle', 0.12, 0.65, 392, 784, v * 0.36);
        tone('sine', 0.26, 0.72, 587.33, 1174.66, v * 0.26);
        break;
      }
      case 'overdrive_elixir': {
        // Deep ignition boom + roaring ruby crackle + surging power chord
        tone('sine', 0.0, 0.52, 165, 42, v * 0.82);
        this.noiseBurst(ctx, out, {
          texture: 'rumble',
          filterType: 'bandpass',
          freqStart: 420,
          freqEnd: 2600,
          q: 0.9,
          duration: 0.42,
          volume: v * 0.58,
          attack: 0.01,
        });
        tone('sawtooth', 0.04, 0.48, 220, 440, v * 0.24);
        tone('sawtooth', 0.08, 0.52, 329.63, 659.25, v * 0.2);
        tone('triangle', 0.12, 0.56, 440, 880, v * 0.22);
        break;
      }
      case 'fortune_prism': {
        // Radiant ascending rainbow glockenspiel / crystal harp arpeggio
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
        notes.forEach((f, i) => {
          tone('sine', i * 0.065, 0.72, f, f * 1.003, v * 0.28);
          tone('triangle', i * 0.065 + 0.02, 0.45, f * 2, f * 2, v * 0.1);
        });
        this.softPadSwell(ctx, out, 523.25, 0.75, v * 0.35, 0.1);
        break;
      }
      case 'guardian_ward': {
        // Resonant cathedral bell + ascending shield-lock harmonic dome
        tone('sine', 0.0, 0.95, 293.66, 292, v * 0.48);
        tone('triangle', 0.0, 0.75, 587.33, 585, v * 0.26);
        tone('sine', 0.12, 0.85, 440, 880, v * 0.32);
        tone('sine', 0.22, 0.88, 659.25, 1318.5, v * 0.22);
        this.noiseBurst(ctx, out, {
          texture: 'crisp',
          filterType: 'bandpass',
          freqStart: 1600,
          freqEnd: 4200,
          q: 2.0,
          duration: 0.35,
          volume: v * 0.22,
          attack: 0.04,
          delay: 0.08,
        });
        break;
      }
    }
  }
}

export const soundEngine = new SoundEngine();

if (typeof window !== 'undefined') {
  void soundEngine['warmBuiltInScares']();
}
