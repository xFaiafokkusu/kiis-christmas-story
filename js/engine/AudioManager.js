/**
 * Zero-dependency Web Audio API synthesizer for UI, dialogue, soundboard,
 * Firefox glitch effects, and the Backrooms ambient chiptune loop.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.backroomsTimer = null;
    this.backroomsStep = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopBackroomsLoop();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playTone(freq, duration = 0.08, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !Number.isFinite(freq) || freq <= 0) return;
    try {
      const dur = Math.max(0.025, duration);
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(Math.max(0.002, volume), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch {
      // Ignore audio errors when context is blocked.
    }
  }

  playClick() {
    this.playTone(540, 0.045, 'triangle', 0.05);
  }

  playVcJoin() {
    this.playTone(440, 0.06, 'sine', 0.035, 0);
    this.playTone(660, 0.08, 'sine', 0.035, 0.055);
  }

  playVcLeave() {
    this.playTone(540, 0.06, 'sine', 0.035, 0);
    this.playTone(340, 0.09, 'sine', 0.035, 0.055);
  }

  playChristmasNote(freq, duration = 0.28, volume = 0.075) {
    const ctx = this.ensureContext();
    if (!ctx || !Number.isFinite(freq) || freq <= 0) return;
    try {
      const dur = Math.max(0.05, duration);
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      const gain2 = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(volume * 0.28, now + 0.01);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.72);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      osc1.onended = () => {
        osc1.disconnect();
        gain1.disconnect();
      };
      osc2.onended = () => {
        osc2.disconnect();
        gain2.disconnect();
      };

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.02);
      osc2.stop(now + dur + 0.02);
    } catch {
      // Ignore audio errors when context is blocked.
    }
  }

  playTypeBlip() {
    this.playTone(680 + Math.random() * 140, 0.025, 'square', 0.016);
  }

  playPickup() {
    this.playTone(523.25, 0.08, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.08, 'triangle', 0.08, 0.06);
    this.playTone(783.99, 0.14, 'triangle', 0.09, 0.12);
  }

  playCraft() {
    this.playTone(440, 0.07, 'sine', 0.08, 0);
    this.playTone(554.37, 0.07, 'sine', 0.08, 0.06);
    this.playTone(659.25, 0.09, 'sine', 0.08, 0.12);
    this.playTone(880, 0.16, 'triangle', 0.09, 0.18);
  }

  playFaac() {
    // Navi-style sparkling fairy chime ("Hey! Listen!")
    this.playTone(1318.51, 0.08, 'sine', 0.075, 0);
    this.playTone(1661.22, 0.09, 'triangle', 0.075, 0.055);
    this.playTone(1975.53, 0.14, 'sine', 0.08, 0.115);
  }

  playFirefoxGlitch() {
    this.playTone(190, 0.06, 'sawtooth', 0.05, 0);
    this.playTone(920, 0.05, 'square', 0.04, 0.04);
    this.playTone(310, 0.08, 'sawtooth', 0.05, 0.08);
  }

  playLegLost() {
    this.playTone(260, 0.14, 'sawtooth', 0.09, 0);
    this.playTone(175, 0.22, 'sawtooth', 0.09, 0.13);
  }

  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.16, 'triangle', 0.08, idx * 0.09));
  }

  playSoundboard(index) {
    const bank = [
      [392, 523.25],
      [440, 587.33],
      [329.63, 493.88],
      [587.33, 880],
    ];
    const pair = bank[index % bank.length];
    this.playTone(pair[0], 0.1, 'square', 0.05, 0);
    this.playTone(pair[1], 0.16, 'triangle', 0.06, 0.08);
  }

  startBackroomsLoop() {
    if (this.muted || this.backroomsTimer !== null) return;
    const melody = [261.63, 311.13, 392.0, 349.23, 293.66, 311.13, 246.94, 196.0];
    this.backroomsTimer = window.setInterval(() => {
      if (this.muted) return;
      const note = melody[this.backroomsStep % melody.length];
      this.playTone(note, 0.28, 'triangle', 0.035, 0);
      if (this.backroomsStep % 2 === 0) {
        this.playTone(note * 0.5, 0.35, 'sine', 0.03, 0);
      }
      this.backroomsStep += 1;
    }, 420);
  }

  stopBackroomsLoop() {
    if (this.backroomsTimer !== null) {
      window.clearInterval(this.backroomsTimer);
      this.backroomsTimer = null;
    }
  }
}
