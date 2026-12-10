/* iStudyJ — деликатные звуки интерфейса на Web Audio (без внешних файлов). */
(function () {
  'use strict';

  let ctx = null;
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function on() {
    return !window.Store || window.Store.state.settings.sound !== false;
  }

  function tone(freq, start, dur, type, gain) {
    const c = ac();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    const t0 = c.currentTime + start;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain == null ? 0.08 : gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function click() {
    if (!on()) return;
    tone(720, 0, 0.045, 'sine', 0.035);
  }

  function correct() {
    if (!on()) return;
    tone(784, 0, 0.11, 'triangle', 0.06);
    tone(1175, 0.075, 0.18, 'triangle', 0.055);
    if (navigator.vibrate) navigator.vibrate(18);
  }

  function wrong() {
    if (!on()) return;
    tone(233, 0, 0.16, 'sine', 0.07);
    tone(196, 0.09, 0.2, 'sine', 0.055);
    if (navigator.vibrate) navigator.vibrate([18, 40, 18]);
  }

  function complete() {
    if (!on()) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle', 0.055));
    if (navigator.vibrate) navigator.vibrate([12, 30, 12]);
  }

  function flip() {
    if (!on()) return;
    tone(440, 0, 0.06, 'sine', 0.03);
  }

  function listen() {
    if (!on()) return;
    tone(660, 0, 0.06, 'sine', 0.03);
  }

  window.Sound = { click, correct, wrong, complete, flip, listen };
})();
