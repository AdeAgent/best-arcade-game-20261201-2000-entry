// Emberlight — every sound is synthesised in WebAudio: no audio files, no
// network, nothing to load. A light chimes higher with the chain, a hit is a
// low thud, a dash is a filtered whoosh, a wave clear is a small arpeggio.

/** Create the sound board; call `unlock()` from the first user gesture. */
export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(frequency, duration, type, volume, when = 0, slideTo = null) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise(duration, volume, filterFrequency) {
    const ctx = ensure();
    if (!ctx || muted) return;
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency;
    const gain = ctx.createGain();
    const start = ctx.currentTime;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.05);
  }

  return {
    /** Call from a keypress or click: browsers only allow sound after one. */
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** A lantern lights: the chime climbs a semitone with the chain. */
    light(combo) {
      const base = 523.25 * Math.pow(2, Math.min(combo - 1, 4) / 12);
      tone(base, 0.22, 'sine', 0.16);
      tone(base * 1.5, 0.3, 'sine', 0.1, 0.03);
    },
    /** A near miss: a quick bright ping. */
    nearMiss() {
      tone(1244, 0.12, 'triangle', 0.12);
    },
    /** A life is lost: a low thud and a falling tone. */
    hit() {
      tone(160, 0.35, 'sawtooth', 0.16, 0, 55);
      noise(0.25, 0.12, 300);
    },
    /** A dash: air rushing past. */
    dash() {
      noise(0.16, 0.1, 1800);
    },
    /** A wave clears: four notes up the scale. */
    waveClear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => tone(frequency, 0.28, 'sine', 0.13, i * 0.07));
    },
    /** Game over: three notes down. */
    gameOver() {
      [392, 311.13, 233.08].forEach((frequency, i) => tone(frequency, 0.4, 'triangle', 0.13, i * 0.16));
    },
  };
}
