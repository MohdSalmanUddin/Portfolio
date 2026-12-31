// Tiny WebAudio synth: no audio files, created lazily on the first user gesture.
let ctx: AudioContext | null = null;
let muted = (() => { try { return localStorage.getItem('sf-mute') === '1'; } catch { return false; } })();

function ac() {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(f0: number, f1: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, delay = 0) {
  const c = ac();
  if (!c || muted) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export type Sfx = 'core' | 'gold' | 'hit' | 'gate' | 'perfect' | 'skill' | 'boost' | 'win' | 'fail' | 'count' | 'go' | 'graze';

export const sfx = {
  unlock: () => { ac(); },
  isMuted: () => muted,
  setMuted(m: boolean) { muted = m; try { localStorage.setItem('sf-mute', m ? '1' : '0'); } catch { /* ignore */ } },
  play(name: Sfx, n = 0) {
    switch (name) {
      case 'core': tone(520 + Math.min(n, 12) * 38, 700 + Math.min(n, 12) * 38, 0.09, 'sine', 0.07); break;
      case 'gold': [660, 880, 1320].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.09, i * 0.07)); break;
      case 'hit': tone(170, 40, 0.4, 'sawtooth', 0.12); tone(90, 40, 0.3, 'square', 0.08); break;
      case 'gate': tone(660, 990, 0.16, 'triangle', 0.08); break;
      case 'perfect': [784, 988, 1318].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.09, i * 0.05)); break;
      case 'skill': [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.12, 'sine', 0.08, i * 0.06)); break;
      case 'graze': tone(900, 1500, 0.07, 'sine', 0.05); break;
      case 'boost': tone(180, 520, 0.22, 'sawtooth', 0.04); break;
      case 'count': tone(440, 440, 0.12, 'square', 0.05); break;
      case 'go': tone(880, 1320, 0.28, 'square', 0.06); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.09, i * 0.1)); break;
      case 'fail': [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.9, 0.28, 'sawtooth', 0.07, i * 0.14)); break;
    }
  },
};
