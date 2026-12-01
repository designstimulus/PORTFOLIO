// Code-made music for the portfolio: no audio file. A slow four-chord pad in D major, a soft bass and sparse bell notes.
// rig() builds the signal path on any context (live or offline); bar() schedules one bar; tools/sound.sh renders it offline to check levels.
export const VOL = 0.5, BAR = 8;
export const hz = m => 440 * 2 ** ((m - 69) / 12);
const CHORDS = [[50, 57, 61, 64, 66], [47, 54, 57, 61, 62], [43, 50, 54, 57, 59], [45, 52, 54, 59, 61]];   // D maj9, B m9, G maj9, A 6/9
export const PENT = [74, 76, 78, 81, 83, 86, 88];           // D major pentatonic: every note fits every chord

export function rig(ctx) {
  const out = ctx.createGain(); out.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 4;
  const pad = ctx.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 1300;
  const bell = ctx.createGain(), echo = ctx.createDelay(1), back = ctx.createGain(), soft = ctx.createBiquadFilter();
  echo.delayTime.value = 0.42; back.gain.value = 0.36; soft.type = 'lowpass'; soft.frequency.value = 2400;
  bell.connect(comp); bell.connect(echo); echo.connect(soft); soft.connect(back); back.connect(echo); echo.connect(comp);
  pad.connect(comp); comp.connect(out); out.connect(ctx.destination);
  return { ctx, out, pad, bell };
}

// one voice: rise, hold, fall
export function note(r, dest, type, f, t, rise, hold, fall, level, cents = 0) {
  const o = r.ctx.createOscillator(), g = r.ctx.createGain();
  o.type = type; o.frequency.value = f; o.detune.value = cents;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + rise); g.gain.setTargetAtTime(0, t + rise + hold, fall / 4);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + rise + hold + fall * 2);
}

export function bar(r, k, t, rnd = Math.random) {
  const ch = CHORDS[k % CHORDS.length];
  for (const m of ch) { note(r, r.pad, 'triangle', hz(m), t, 2.6, 5.2, 6, 0.045, -6); note(r, r.pad, 'triangle', hz(m), t, 2.6, 5.2, 6, 0.045, 6); }   // long tails: bars overlap, no dip between chords
  note(r, r.pad, 'sine', hz(ch[0] - 12), t, 0.7, 6.2, 3.2, 0.11);
  for (let i = 0; i < 16; i++) if (i === 0 || rnd() < 0.3) note(r, r.bell, 'sine', hz(PENT[rnd() * PENT.length | 0]), t + i * 0.5, 0.012, 0, 1.5, 0.05 + rnd() * 0.03);
}
