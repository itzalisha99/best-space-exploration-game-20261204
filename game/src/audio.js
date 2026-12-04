// Sound: small synthesized blips from the Web Audio API — no audio files, no network.
// Everything is guarded: if the browser has no audio (headless screenshots), the game
// plays on silently. Sounds start only after the first user gesture.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Create (or resume) the audio context. Call from a user gesture. */
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch (err) {
    ctx = null;
  }
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (err) {
    // Audio is decoration; never let it break the game.
  }
}

export const sfx = {
  scan() { tone(880, 0.18, 'sine', 0.12, 0, 1320); tone(1320, 0.22, 'sine', 0.08, 0.08, 1760); },
  chart() { tone(523, 0.16, 'triangle', 0.14); tone(659, 0.16, 'triangle', 0.14, 0.12); tone(784, 0.3, 'triangle', 0.14, 0.24); },
  relic() { tone(392, 0.2, 'sine', 0.14); tone(523, 0.2, 'sine', 0.14, 0.14); tone(659, 0.2, 'sine', 0.14, 0.28); tone(1046, 0.4, 'sine', 0.12, 0.42); },
  dock() { tone(330, 0.14, 'square', 0.06); tone(440, 0.2, 'square', 0.06, 0.1); },
  hit() { tone(160, 0.22, 'sawtooth', 0.16, 0, 60); },
  warp() { tone(220, 0.5, 'sine', 0.12, 0, 880); tone(110, 0.5, 'triangle', 0.1, 0.05, 440); },
  buy() { tone(660, 0.12, 'triangle', 0.12); tone(990, 0.18, 'triangle', 0.12, 0.09); },
  denied() { tone(180, 0.16, 'square', 0.08, 0, 140); },
  over() { tone(392, 0.3, 'triangle', 0.12, 0, 311); tone(311, 0.3, 'triangle', 0.12, 0.25, 233); tone(233, 0.6, 'triangle', 0.12, 0.5, 155); },
};
