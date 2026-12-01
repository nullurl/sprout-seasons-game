// Tiny synthesized sounds: no audio files, just WebAudio oscillators. The
// context is created lazily on the first user gesture (browsers block audio
// before one), and M toggles it off. Every effect is one short envelope so a
// flurry of watering never stacks into noise.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    try {
      if (!context) context = new (window.AudioContext ?? window.webkitAudioContext)();
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function blip(freqFrom, freqTo, seconds, type, gainValue) {
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      blip(220, 160, 0.12, 'triangle', 0.12);
    },
    till() {
      blip(140, 90, 0.1, 'square', 0.07);
    },
    water() {
      blip(900, 300, 0.25, 'sine', 0.1);
    },
    harvest() {
      blip(520, 780, 0.12, 'triangle', 0.12);
      setTimeout(() => blip(780, 1040, 0.14, 'triangle', 0.1), 90);
    },
    day() {
      blip(440, 660, 0.2, 'sine', 0.09);
      setTimeout(() => blip(660, 880, 0.22, 'sine', 0.08), 140);
    },
    error() {
      blip(160, 110, 0.15, 'square', 0.06);
    },
  };
}
