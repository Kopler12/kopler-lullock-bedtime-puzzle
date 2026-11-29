// Lullock — sound. Everything is synthesized with WebAudio, no audio files:
// a low two-note hum that plays under the whole session, and one soft chime
// each time a piece settles. The hum's volume follows the dimming: as the
// scene darkens, the sound quiets with it, smoothly, never in a jump.
import { CONFIG } from './config.js';

export class LullockAudio {
  constructor() {
    this.context = null;
    this.humGain = null;
    this.muted = false;
    this.started = false;
  }

  // AudioContext may only start from a user gesture, so the first pointer
  // or key press wakes the hum. Calling this twice is harmless.
  ensureStarted() {
    if (this.started) {
      if (this.context && this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      this.context = new AudioContextClass();
      this.started = true;
      this.buildHum();
    } catch {
      // No audio on this machine: the game stays silent and still plays.
      this.context = null;
    }
  }

  buildHum() {
    const ctx = this.context;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    this.humGain = gain;

    // Two low sines a fifth apart, through one gentle low-pass, so the hum
    // feels like a room tone rather than a note.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(gain);
    for (const [freq, level] of [[110, 0.5], [164.81, 0.28]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const voice = ctx.createGain();
      voice.gain.value = level;
      osc.connect(voice);
      voice.connect(filter);
      osc.start();
    }
    // Fade the hum in over four slow seconds instead of switching it on.
    gain.gain.linearRampToValueAtTime(CONFIG.humStartGain, ctx.currentTime + 4);
  }

  // progress is 0 at the first turn and 1 when the last piece settles.
  // The hum glides down with it, over two seconds, never in a step.
  setProgress(progress) {
    if (!this.context || !this.humGain) return;
    const target = CONFIG.humStartGain + (CONFIG.humEndGain - CONFIG.humStartGain) * progress;
    this.humGain.gain.cancelScheduledValues(this.context.currentTime);
    this.humGain.gain.setValueAtTime(this.humGain.gain.value, this.context.currentTime);
    this.humGain.gain.linearRampToValueAtTime(target, this.context.currentTime + 2);
  }

  // One soft chime when a piece settles: a high sine that blooms and fades.
  chime() {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 660;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.4);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.context && this.humGain) {
      this.humGain.gain.value = this.muted ? 0 : CONFIG.humStartGain;
    }
    return this.muted;
  }
}
