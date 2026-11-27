// Synthesised sound only: every effect is built from oscillators at run time, so the
// game ships no audio files and makes no network request. Audio starts on the first
// user gesture, as browsers require; until then calls are silent no-ops.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ frequency, endFrequency, duration, type, volume, when = 0 }) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      const start = ctx.currentTime + when;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    } catch {
      // Sound is garnish: a failed note never stops the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone({ frequency: 300, endFrequency: 620, duration: 0.16, type: 'square', volume: 0.06 });
    },
    pickup() {
      tone({ frequency: 880, duration: 0.09, type: 'sine', volume: 0.09 });
      tone({ frequency: 1318, duration: 0.12, type: 'sine', volume: 0.08, when: 0.07 });
    },
    golden() {
      tone({ frequency: 1046, duration: 0.1, type: 'triangle', volume: 0.1 });
      tone({ frequency: 1318, duration: 0.1, type: 'triangle', volume: 0.1, when: 0.08 });
      tone({ frequency: 1760, duration: 0.18, type: 'triangle', volume: 0.1, when: 0.16 });
    },
    hit() {
      tone({ frequency: 160, endFrequency: 55, duration: 0.3, type: 'sawtooth', volume: 0.14 });
      tone({ frequency: 90, endFrequency: 40, duration: 0.25, type: 'square', volume: 0.08 });
    },
    gobble() {
      // Three quick descending warbles: gob-bob-bobble.
      for (let index = 0; index < 3; index += 1) {
        tone({ frequency: 520 - index * 90, endFrequency: 300 - index * 60, duration: 0.11, type: 'square', volume: 0.07, when: index * 0.1 });
      }
    },
    farmerYell() {
      tone({ frequency: 220, endFrequency: 440, duration: 0.35, type: 'sawtooth', volume: 0.07 });
    },
    stage() {
      tone({ frequency: 523, duration: 0.1, type: 'triangle', volume: 0.08 });
      tone({ frequency: 784, duration: 0.16, type: 'triangle', volume: 0.08, when: 0.09 });
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((frequency, index) => {
        tone({ frequency, duration: 0.22, type: 'triangle', volume: 0.1, when: index * 0.12 });
      });
    },
    lose() {
      [392, 330, 262, 196].forEach((frequency, index) => {
        tone({ frequency, duration: 0.28, type: 'triangle', volume: 0.09, when: index * 0.16 });
      });
    },
  };
}
