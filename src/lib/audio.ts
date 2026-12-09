// Web Audio engine v2: per-game-group music styles (loud, punchy), MP3 overrides,
// master volume with bass-boosted limiter, and crisp SFX. No external audio files
// needed — if /music/<style>.mp3 exists in public/ it replaces the synth beat.

export type SfxName = 'pop' | 'whoosh' | 'pour' | 'slice' | 'blast' | 'screw' | 'error' | 'win';
export type MusicStyle = 'action' | 'arcade' | 'chill';

/* ------------------------------- preferences ------------------------------- */

function readPref(key: string, dflt: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? dflt : v === '1';
  } catch {
    return dflt;
  }
}
function writePref(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* ignore */
  }
}

let musicOn = readPref('pv-music', true);
let sfxOn = readPref('pv-sfx', true);
let volume = (() => {
  try {
    const v = parseFloat(localStorage.getItem('pv-volume') ?? '0.9');
    return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.9;
  } catch {
    return 0.9;
  }
})();

let started = false;
let adOpen = false;
let currentStyle: MusicStyle = 'arcade';
let barTimer: ReturnType<typeof setTimeout> | null = null;
let barIndex = 0;
let audioEl: HTMLAudioElement | null = null;
const mp3Cache: Partial<Record<MusicStyle, boolean>> = {};

const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}
function writePrefs() {
  writePref('pv-music', musicOn ? '1' : '0');
  writePref('pv-sfx', sfxOn ? '1' : '0');
  writePref('pv-volume', String(volume));
  writePref('pv-style', currentStyle);
}

export function getAudioSettings() {
  return { music: musicOn, sfx: sfxOn, volume, style: currentStyle };
}

export function subscribeAudio(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function toggleMusic() {
  musicOn = !musicOn;
  writePrefs();
  applyMusicGains();
  notify();
}

export function toggleSfx() {
  sfxOn = !sfxOn;
  writePrefs();
  if (ctx && sfxBus) sfxBus.gain.setTargetAtTime(sfxOn ? 1 : 0, ctx.currentTime, 0.02);
  notify();
}

export function setVolume(v: number) {
  volume = Math.min(1, Math.max(0, v));
  writePrefs();
  applyMusicGains();
  notify();
}

export function setMusicStyle(style: MusicStyle) {
  if (style === currentStyle) return;
  currentStyle = style;
  writePrefs();
  if (started) startMusicTrack(); // restart with the new style
  notify();
}

/* ------------------------------- audio graph ------------------------------- */

let ctx: AudioContext | null = null;
let master: GainNode | null = null; // volume control
let limiter: DynamicsCompressorNode | null = null; // bass-boost limiter
let bassBoost: BiquadFilterNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function ensure(): AudioContext | null {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();

    // master chain: buses → bass boost → limiter → volume → out
    bassBoost = ctx.createBiquadFilter();
    bassBoost.type = 'lowshelf';
    bassBoost.frequency.value = 160;
    bassBoost.gain.value = 7; // punchy low end

    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 4;
    limiter.ratio.value = 14; // hard limiting — loud without distortion
    limiter.attack.value = 0.003;
    limiter.release.value = 0.22;

    master = ctx.createGain();
    master.gain.value = volume;

    bassBoost.connect(limiter);
    limiter.connect(master);
    master.connect(ctx.destination);

    // music bus with lo-fi smoothing
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = currentStyle === 'chill' ? 2200 : 6500;
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(lp);
    lp.connect(bassBoost);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = sfxOn ? 1 : 0;
    sfxBus.connect(bassBoost);
  } catch {
    ctx = null;
  }
  return ctx;
}

function applyMusicGains() {
  const target = musicOn && !adOpen ? 0.5 : 0;
  if (ctx && musicBus) musicBus.gain.setTargetAtTime(target, ctx.currentTime, 0.2);
  if (ctx && master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
  if (audioEl) {
    audioEl.volume = volume;
    audioEl.muted = !musicOn || adOpen;
  }
}

/* ------------------------------ music scheduler ----------------------------- */

interface StyleDef {
  bpm: number;
  /** one bar of 4 beats, in ms */
  barMs: number;
  bass: number[]; // root notes per bar (Hz)
  chords: number[][]; // chord tones per bar
}

const MINOR = (root: number) => [root, root * 1.189, root * 1.498, root * 1.782]; // m7-ish
const MAJOR = (root: number) => [root, root * 1.26, root * 1.498, root * 1.875]; // maj7-ish

const STYLES: Record<MusicStyle, StyleDef> = {
  // 140 BPM cyberpunk/phonk — driving kick, dark bass, fast minor arp
  action: {
    bpm: 140,
    barMs: (60000 / 140) * 4,
    bass: [92.5, 92.5, 110, 103.8], // F#1, F#1, A1, G#1
    chords: [MINOR(370), MINOR(370), MINOR(440), MINOR(415.3)],
  },
  // 125 BPM trap/arcade synthwave — punchy beat, bright saw chords
  arcade: {
    bpm: 125,
    barMs: (60000 / 125) * 4,
    bass: [98, 98, 130.81, 116.54], // G1, G1, C2, A#1
    chords: [MAJOR(392), MINOR(392), MAJOR(523.25), MINOR(466.16)],
  },
  // 95 BPM deep lo-fi chill — warm pads, marimba sparkle
  chill: {
    bpm: 95,
    barMs: (60000 / 95) * 4,
    bass: [110, 87.31, 130.81, 98], // A1, F1, C2, G1
    chords: [MINOR(220), MAJOR(174.61), MAJOR(261.63), MINOR(196)],
  },
};

function tone(freq: number, at: number, dur: number, peak: number, type: OscillatorType, bus: GainNode, freqEnd?: number) {
  const c = ctx!;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.02, dur * 0.15));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(bus);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function noise(at: number, dur: number, freq: number, peak: number, type: BiquadFilterType = 'bandpass') {
  const c = ctx!;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, at);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f);
  f.connect(g);
  g.connect(musicBus!);
  src.start(at);
  src.stop(at + dur + 0.05);
}

function kick(at: number, peak: number) {
  tone(150, at, 0.28, peak, 'sine', musicBus!, 42);
}

function scheduleBar() {
  if (!ctx || !musicBus) return;
  const bus = musicBus;
  const def = STYLES[currentStyle];
  const beat = 60000 / def.bpm / 1000;
  const t0 = ctx.currentTime + 0.05;
  const bar = barIndex % 4;
  const chord = def.chords[bar];
  const bass = def.bass[bar];

  if (currentStyle === 'action') {
    // phonk: kick on 1, 2.5, 4 — rolling 808 bass — dark fast arp
    kick(t0, 0.75);
    kick(t0 + beat * 1.5, 0.6);
    kick(t0 + beat * 3, 0.65);
    tone(bass, t0, beat * 1.4, 0.4, 'sine', musicBus, bass * 0.985);
    tone(bass * 1.5, t0 + beat * 2, beat * 1.6, 0.35, 'sine', musicBus);
    noise(t0 + beat * 1, 0.09, 3000, 0.12, 'highpass'); // snare
    noise(t0 + beat * 3, 0.09, 3000, 0.12, 'highpass');
    for (let i = 0; i < 8; i++) {
      if (i % 2 === 0 || Math.random() < 0.6) {
        const n = chord[Math.floor(Math.random() * chord.length)] * 2;
        tone(n, t0 + i * (beat / 2), 0.1, 0.1, 'square', musicBus);
      }
    }
  } else if (currentStyle === 'arcade') {
    // synthwave: four-on-the-floor, bright saw stab chords, octave bass
    for (let i = 0; i < 4; i++) kick(t0 + i * beat, 0.7);
    noise(t0 + beat * 1, 0.1, 2800, 0.14, 'highpass');
    noise(t0 + beat * 3, 0.1, 2800, 0.14, 'highpass');
    for (let i = 0; i < 8; i++) {
      tone(i % 4 < 2 ? bass : bass * 2, t0 + i * (beat / 2), beat * 0.42, 0.32, 'square', bus);
    }
    chord.forEach((f) => tone(f, t0, beat * 3.6, 0.1, 'sawtooth', bus));
  } else {
    // chill lo-fi: soft kick + snare, warm pad, randomized marimba arpeggio
    kick(t0, 0.5);
    kick(t0 + beat * 2.5, 0.35);
    noise(t0 + beat * 2, 0.14, 1600, 0.1, 'bandpass');
    chord.forEach((f) => {
      tone(f / 2, t0, def.barMs / 1000, 0.08, 'sawtooth', musicBus!);
      tone(f, t0, def.barMs / 1000, 0.05, 'sine', musicBus!);
    });
    const steps = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < steps; i++) {
      if (Math.random() < 0.25) continue;
      const note = chord[Math.floor(Math.random() * chord.length)] * (Math.random() < 0.3 ? 2 : 1);
      tone(note, t0 + (i / steps) * (def.barMs / 1000), 0.8, 0.12, 'sine', musicBus!);
    }
  }

  barIndex++;
  barTimer = setTimeout(scheduleBar, def.barMs);
}

/* ------------------------------ MP3 overrides ------------------------------ */

async function probeMp3(style: MusicStyle): Promise<boolean> {
  if (mp3Cache[style] !== undefined) return mp3Cache[style]!;
  try {
    const res = await fetch(`./music/${style}.mp3`, { method: 'HEAD' });
    const type = res.headers.get('content-type') ?? '';
    mp3Cache[style] = res.ok && (type.includes('audio') || type.includes('mpeg'));
  } catch {
    mp3Cache[style] = false;
  }
  return mp3Cache[style]!;
}

function stopMusicTrack() {
  if (barTimer) {
    clearTimeout(barTimer);
    barTimer = null;
  }
  if (audioEl) {
    audioEl.pause();
    audioEl.src = '';
    audioEl = null;
  }
}

async function startMusicTrack() {
  stopMusicTrack();
  if (!musicOn || !started) return;
  const hasMp3 = await probeMp3(currentStyle);
  if (hasMp3) {
    const el = new Audio(`./music/${currentStyle}.mp3`);
    el.loop = true;
    el.volume = volume;
    el.muted = !musicOn || adOpen;
    el.play().catch(() => {});
    audioEl = el;
  } else if (ctx) {
    barIndex = 0;
    scheduleBar();
  }
}

/* --------------------------------- lifecycle -------------------------------- */

function unlock() {
  if (started) return;
  started = true;
  if (ensure()) {
    applyMusicGains();
    startMusicTrack();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('touchstart', unlock);
  window.addEventListener('keydown', unlock);
  // auto-pause during the interstitial ad modal
  window.addEventListener('pv:ad-open', () => {
    adOpen = true;
    applyMusicGains();
  });
  window.addEventListener('pv:ad-close', () => {
    adOpen = false;
    applyMusicGains();
  });
}

/* ----------------------------------- SFX ----------------------------------- */

export const sfx = {
  pop() {
    playSfx('pop');
  },
  whoosh() {
    playSfx('whoosh');
  },
  pour() {
    playSfx('pour');
  },
  slice() {
    playSfx('slice');
  },
  blast() {
    playSfx('blast');
  },
  screw() {
    playSfx('screw');
  },
  error() {
    playSfx('error');
  },
  win() {
    playSfx('win');
  },
};

function playSfx(name: SfxName) {
  if (!sfxOn) return;
  const c = ensure();
  if (!c || !sfxBus) return;
  const bus = sfxBus;
  const t = c.currentTime + 0.01;
  switch (name) {
    case 'pop':
      tone(660, t, 0.09, 0.3, 'sine', bus);
      tone(990, t + 0.045, 0.07, 0.18, 'sine', bus);
      break;
    case 'whoosh':
      noiseSfx(t, 0.3, 1600, 0.26);
      tone(300, t, 0.22, 0.1, 'sine', bus, 900);
      break;
    case 'pour':
      noiseSfx(t, 0.45, 700, 0.24, 'lowpass');
      tone(220, t, 0.4, 0.08, 'sine', bus, 180);
      break;
    case 'slice':
      tone(900, t, 0.18, 0.3, 'sawtooth', bus, 220);
      noiseSfx(t, 0.14, 2400, 0.2, 'highpass');
      break;
    case 'blast':
      tone(200, t, 0.28, 0.42, 'square', bus, 60);
      noiseSfx(t, 0.2, 500, 0.32, 'lowpass');
      break;
    case 'screw':
      tone(1300, t, 0.04, 0.24, 'square', bus);
      tone(1050, t + 0.07, 0.05, 0.2, 'square', bus);
      break;
    case 'error':
      tone(140, t, 0.2, 0.35, 'square', bus);
      tone(110, t + 0.02, 0.22, 0.24, 'sawtooth', bus);
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.12, 0.4, 0.28, 'sine', bus));
      tone(261.63, t, 0.9, 0.2, 'triangle', bus);
      break;
  }
}

function noiseSfx(at: number, dur: number, freq: number, peak: number, type: BiquadFilterType = 'bandpass') {
  const c = ctx!;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, at);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f);
  f.connect(g);
  g.connect(sfxBus!);
  src.start(at);
  src.stop(at + dur + 0.05);
}
