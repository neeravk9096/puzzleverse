// Built-in Web Audio engine: procedural lo-fi background music + crisp SFX.
// No external audio files. Context unlocks on the user's first tap.

export type SfxName = 'pop' | 'whoosh' | 'pour' | 'slice' | 'blast' | 'screw' | 'error' | 'win';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

let musicOn = readPref('pv-music', true);
let sfxOn = readPref('pv-sfx', true);
let adOpen = false;
let unlocked = false;
let barTimer: ReturnType<typeof setTimeout> | null = null;
let barIndex = 0;

const listeners = new Set<() => void>();

function readPref(key: string, dflt: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? dflt : v === '1';
  } catch {
    return dflt;
  }
}

function writePref(key: string, v: boolean) {
  try {
    localStorage.setItem(key, v ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

export function getAudioSettings() {
  return { music: musicOn, sfx: sfxOn };
}

export function subscribeAudio(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function notify() {
  listeners.forEach((l) => l());
}

export function toggleMusic() {
  musicOn = !musicOn;
  writePref('pv-music', musicOn);
  applyMusicGain();
  notify();
}

export function toggleSfx() {
  sfxOn = !sfxOn;
  writePref('pv-sfx', sfxOn);
  if (ctx && sfxBus) sfxBus.gain.setTargetAtTime(sfxOn ? 0.9 : 0, ctx.currentTime, 0.02);
  notify();
}

function applyMusicGain() {
  if (!ctx || !musicBus) return;
  const target = musicOn && !adOpen ? 0.35 : 0;
  musicBus.gain.setTargetAtTime(target, ctx.currentTime, 0.2);
}

function ensure(): AudioContext | null {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    // lo-fi character: gentle lowpass on the music bus
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(lp);
    lp.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = sfxOn ? 0.9 : 0;
    sfxBus.connect(master);
    applyMusicGain();
  } catch {
    ctx = null;
  }
  return ctx;
}

/* ------------------------------ Background music ------------------------------ */

// Chill lo-fi progression: Am7 → Fmaj7 → C → Gadd9 (bass + chord tones)
const CHORDS: number[][] = [
  [220.0, 261.63, 329.63, 493.88],
  [174.61, 261.63, 329.63, 440.0],
  [130.81, 196.0, 329.63, 523.25],
  [196.0, 246.94, 293.66, 440.0],
];
const BAR_MS = 3600;

function tone(
  freq: number,
  at: number,
  dur: number,
  peak: number,
  type: OscillatorType,
  bus: GainNode,
  freqEnd?: number
) {
  const c = ctx!;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.03, dur * 0.2));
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
  f.frequency.exponentialRampToValueAtTime(Math.max(100, freq * 0.35), at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f);
  f.connect(g);
  g.connect(sfxBus!);
  src.start(at);
  src.stop(at + dur + 0.05);
}

function scheduleBar() {
  if (!ctx || !musicBus) return;
  const t0 = ctx.currentTime + 0.05;
  const chord = CHORDS[barIndex % CHORDS.length];
  // warm pad (soft saw + sine an octave up)
  chord.forEach((f) => {
    tone(f / 2, t0, BAR_MS / 1000, 0.045, 'sawtooth', musicBus!);
    tone(f, t0, BAR_MS / 1000, 0.025, 'sine', musicBus!);
  });
  // marimba-ish arpeggio, randomized every bar so the loop never repeats exactly
  const steps = 6 + Math.floor(Math.random() * 4);
  for (let i = 0; i < steps; i++) {
    if (Math.random() < 0.22) continue; // breathing room
    const note = chord[Math.floor(Math.random() * chord.length)] * (Math.random() < 0.3 ? 2 : 1);
    tone(note, t0 + (i / steps) * (BAR_MS / 1000), 0.7, 0.085, 'sine', musicBus!);
  }
  barIndex++;
  barTimer = setTimeout(scheduleBar, BAR_MS);
}

function startMusic() {
  if (!ctx || barTimer) return;
  scheduleBar();
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  if (ensure()) startMusic();
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('touchstart', unlock);
  window.addEventListener('keydown', unlock);
  // pause music while the interstitial ad modal is open, resume on skip
  window.addEventListener('pv:ad-open', () => {
    adOpen = true;
    applyMusicGain();
  });
  window.addEventListener('pv:ad-close', () => {
    adOpen = false;
    applyMusicGain();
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
      tone(660, t, 0.09, 0.25, 'sine', bus);
      tone(990, t + 0.045, 0.07, 0.15, 'sine', bus);
      break;
    case 'whoosh':
      noise(t, 0.3, 1600, 0.22);
      tone(300, t, 0.22, 0.08, 'sine', bus, 900);
      break;
    case 'pour':
      noise(t, 0.45, 700, 0.2, 'lowpass');
      tone(220, t, 0.4, 0.06, 'sine', bus, 180);
      break;
    case 'slice':
      tone(900, t, 0.18, 0.25, 'sawtooth', bus, 220);
      noise(t, 0.14, 2400, 0.18, 'highpass');
      break;
    case 'blast':
      tone(200, t, 0.28, 0.35, 'square', bus, 60);
      noise(t, 0.2, 500, 0.28, 'lowpass');
      break;
    case 'screw':
      tone(1300, t, 0.04, 0.2, 'square', bus);
      tone(1050, t + 0.07, 0.05, 0.18, 'square', bus);
      break;
    case 'error':
      tone(140, t, 0.2, 0.3, 'square', bus);
      tone(110, t + 0.02, 0.22, 0.2, 'sawtooth', bus);
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.12, 0.4, 0.22, 'sine', bus));
      break;
  }
}
