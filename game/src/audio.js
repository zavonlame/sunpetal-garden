// Small WebAudio synths, in the spirit of Tone.js but with no library: short
// oscillator envelopes for each garden action, plus a soft dawn chime.
// Audio starts only after a user gesture (the browser's autoplay rule), and
// every sound is a few lines of oscillator code — no audio files to ship.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, start, dur, type, gain) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    amp.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(220, 0, 0.12, 'sine', 0.18);
      tone(330, 0.05, 0.14, 'sine', 0.12);
    },
    water() {
      tone(880, 0, 0.1, 'sine', 0.08);
      tone(660, 0.08, 0.12, 'sine', 0.08);
      tone(520, 0.16, 0.16, 'sine', 0.07);
    },
    harvest() {
      tone(523, 0, 0.12, 'triangle', 0.16);
      tone(659, 0.08, 0.12, 'triangle', 0.16);
      tone(784, 0.16, 0.2, 'triangle', 0.18);
    },
    coin() {
      tone(988, 0, 0.1, 'square', 0.06);
      tone(1319, 0.07, 0.16, 'square', 0.06);
    },
    dawn() {
      tone(392, 0, 0.25, 'sine', 0.1);
      tone(523, 0.12, 0.3, 'sine', 0.1);
    },
    error() {
      tone(160, 0, 0.15, 'sawtooth', 0.08);
    },
    golden() {
      tone(784, 0, 0.12, 'triangle', 0.14);
      tone(988, 0.1, 0.12, 'triangle', 0.14);
      tone(1175, 0.2, 0.25, 'triangle', 0.16);
    },
  };
}
