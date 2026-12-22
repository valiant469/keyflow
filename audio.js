/* ==========================================================================
   KeyFlow — Synthesized Web Audio Tactile Feedback
   Zero external audio files required.
   ========================================================================== */

window.KEYFLOW_AUDIO = (() => {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setEnabled(val) {
    enabled = Boolean(val);
  }

  function isEnabled() {
    return enabled;
  }

  function playClick() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    const baseFreq = 260 + Math.random() * 55;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.035);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  function playError() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(105, now + 0.09);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function playComplete() {
    const audio = ensureContext();
    if (!audio) return;
    const notes = [523.25, 659.25, 783.99];
    const start = audio.currentTime;

    notes.forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const t = start + i * 0.085;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  return { setEnabled, isEnabled, playClick, playError, playComplete };
})();
