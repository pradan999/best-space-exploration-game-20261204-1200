// Sound, synthesized live with WebAudio: no audio files, nothing to download.
// Every effect is a short oscillator or filtered-noise gesture, started only
// after the player's first gesture so browsers allow it.
export function createAudio() {
  let context = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ frequency = 440, to = null, duration = 0.15, type = 'sine', gain = 0.12, delay = 0 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noise({ duration = 0.2, gain = 0.08, frequency = 800, delay = 0 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    source.start(start);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopThrust();
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone({ frequency: 660, duration: 0.06, type: 'triangle', gain: 0.08 });
    },
    scan() {
      tone({ frequency: 880, to: 220, duration: 0.5, type: 'sine', gain: 0.1 });
      tone({ frequency: 1320, to: 330, duration: 0.5, type: 'sine', gain: 0.05, delay: 0.05 });
    },
    discover() {
      tone({ frequency: 523, duration: 0.12, type: 'triangle', gain: 0.1 });
      tone({ frequency: 659, duration: 0.12, type: 'triangle', gain: 0.1, delay: 0.09 });
      tone({ frequency: 784, duration: 0.22, type: 'triangle', gain: 0.12, delay: 0.18 });
    },
    artifact() {
      tone({ frequency: 392, duration: 0.2, type: 'sine', gain: 0.1 });
      tone({ frequency: 523, duration: 0.2, type: 'sine', gain: 0.1, delay: 0.12 });
      tone({ frequency: 659, duration: 0.3, type: 'sine', gain: 0.1, delay: 0.24 });
      tone({ frequency: 1046, duration: 0.45, type: 'sine', gain: 0.09, delay: 0.36 });
    },
    land() {
      noise({ duration: 0.25, gain: 0.1, frequency: 300 });
      tone({ frequency: 220, to: 110, duration: 0.25, type: 'triangle', gain: 0.1 });
    },
    coin() {
      tone({ frequency: 988, duration: 0.08, type: 'square', gain: 0.05 });
      tone({ frequency: 1319, duration: 0.12, type: 'square', gain: 0.05, delay: 0.07 });
    },
    hit() {
      noise({ duration: 0.3, gain: 0.16, frequency: 180 });
      tone({ frequency: 90, to: 45, duration: 0.3, type: 'sawtooth', gain: 0.12 });
    },
    alarm() {
      tone({ frequency: 520, duration: 0.14, type: 'square', gain: 0.06 });
      tone({ frequency: 520, duration: 0.14, type: 'square', gain: 0.06, delay: 0.2 });
    },
    startThrust() {
      const ctx = ensure();
      if (!ctx || muted || thrustNodes) return;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const amp = ctx.createGain();
      amp.gain.value = 0.0;
      amp.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.1);
      osc.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      osc.start();
      thrustNodes = { osc, amp };
    },
    stopThrust() {
      if (!thrustNodes || !context) return;
      const { osc, amp } = thrustNodes;
      thrustNodes = null;
      try {
        amp.gain.linearRampToValueAtTime(0.0001, context.currentTime + 0.08);
        osc.stop(context.currentTime + 0.12);
      } catch {
        // Already stopped.
      }
    },
  };
}
