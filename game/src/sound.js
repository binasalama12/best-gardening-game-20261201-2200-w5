// Fern Hollow — tiny WebAudio beeps. No audio files: each effect is a
// short oscillator blip shaped by hand. Sound starts lazily on the
// first user gesture so the browser autoplay rules are respected.

let ctx = null;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function blip(freq, dur, type, gain, when = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// kind: 'plant' | 'water' | 'pick' | 'coin' | 'day'
export function playSfx(kind) {
  try {
    if (kind === 'plant') blip(220, 0.09, 'triangle', 0.12);
    else if (kind === 'water') {
      blip(520, 0.08, 'sine', 0.08);
      blip(430, 0.09, 'sine', 0.08, 0.07);
      blip(340, 0.1, 'sine', 0.08, 0.14);
    } else if (kind === 'pick') {
      blip(660, 0.07, 'triangle', 0.12);
      blip(880, 0.09, 'triangle', 0.12, 0.06);
    } else if (kind === 'coin') {
      blip(990, 0.06, 'square', 0.06);
      blip(1320, 0.1, 'square', 0.06, 0.05);
    } else if (kind === 'day') {
      blip(392, 0.12, 'sine', 0.1);
      blip(523, 0.14, 'sine', 0.1, 0.1);
    }
  } catch {
    // Audio is decoration only; a silent failure must never break play.
  }
}
