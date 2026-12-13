// Web Audio API によるオリジナル効果音（音源ファイル不使用）
import type { Rarity } from './types';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let volume = 0.7;
let muted = false;

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.connect(ctx.destination);
    applyVolume();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function applyVolume() {
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : volume * 0.6, ctx.currentTime, 0.02);
}

export function setAudio(v: number, m: boolean) {
  volume = v;
  muted = m;
  applyVolume();
}

export function unlockAudio() {
  ac();
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.3, endFreq?: number) {
  const a = ac();
  if (!a || !master || muted) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(start: number, dur: number, gain = 0.2, filterFreq = 2000, type: BiquadFilterType = 'bandpass') {
  const a = ac();
  if (!a || !master || muted) return;
  const t = a.currentTime + start;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.value = filterFreq;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

function chord(freqs: number[], start: number, dur: number, type: OscillatorType, gain: number) {
  for (const f of freqs) tone(f, start, dur, type, gain / freqs.length);
}

export const sfx = {
  click() {
    tone(880, 0, 0.06, 'triangle', 0.12);
  },
  tick() {
    tone(1400 + Math.random() * 300, 0, 0.03, 'square', 0.03);
  },
  reelStop(i = 0) {
    tone(180 - i * 20, 0, 0.12, 'sine', 0.35, 70);
    noise(0, 0.05, 0.12, 3000);
  },
  bounce() {
    // ボールのドリブル音
    tone(120, 0, 0.12, 'sine', 0.4, 50);
  },
  drumroll(sec: number) {
    for (let t = 0; t < sec; t += 0.05) noise(t, 0.05, 0.05 + (t / sec) * 0.12, 1200, 'lowpass');
  },
  fail() {
    tone(392, 0, 0.25, 'triangle', 0.15);
    tone(330, 0.18, 0.35, 'triangle', 0.15);
  },
  choice() {
    tone(660, 0, 0.08, 'triangle', 0.15);
    tone(990, 0.07, 0.12, 'triangle', 0.12);
  },
  result(r: Rarity) {
    switch (r) {
      case 'normal':
        tone(784, 0, 0.18, 'triangle', 0.18);
        tone(1046, 0.08, 0.25, 'triangle', 0.15);
        break;
      case 'rare':
        [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.06, 0.3, 'sine', 0.2));
        noise(0, 0.4, 0.05, 6000, 'highpass');
        break;
      case 'superRare':
        noise(0, 0.6, 0.12, 800, 'lowpass');
        tone(110, 0, 0.6, 'sawtooth', 0.15, 55);
        [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.15 + i * 0.07, 0.5, 'triangle', 0.18));
        chord([523, 659, 784, 1046], 0.55, 1.0, 'sawtooth', 0.18);
        break;
      case 'legend':
        sfx.drumroll(1.0);
        tone(65, 1.0, 1.4, 'sine', 0.5, 40);
        chord([261, 329, 392, 523], 1.0, 1.6, 'sawtooth', 0.28);
        chord([349, 440, 523, 698], 1.45, 1.6, 'sawtooth', 0.26);
        chord([392, 494, 587, 784, 988], 1.9, 2.2, 'sawtooth', 0.3);
        [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, 1.9 + i * 0.09, 0.6, 'sine', 0.06));
        break;
      case 'mythic':
        noise(0, 1.2, 0.1, 400, 'lowpass');
        tone(55, 0, 2.5, 'sine', 0.5, 45);
        [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.2 + i * 0.08, 1.6, 'sine', 0.12));
        chord([261, 392, 523, 659, 784], 0.8, 2.6, 'sawtooth', 0.3);
        chord([293, 440, 587, 740, 880], 1.6, 2.6, 'sawtooth', 0.28);
        [2093, 2637, 3136, 4186].forEach((f, i) => tone(f, 1.6 + i * 0.12, 1.0, 'triangle', 0.05));
        break;
    }
  },
};
