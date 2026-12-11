/**
 * ============================================================================
 * AudioManager.js — Zero-Dependency Web Audio Synthesizer
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Generates all sound effects and background music in pure JavaScript using
 *   the browser's built-in Web Audio API—no `.mp3` or `.wav` files required!
 *   Every UI click, typewriter blip, Christmas carol note, soundboard hit,
 *   and looping background track is synthesized mathematically in real time.
 *
 * HOW IT CONNECTS:
 *   Instantiated once in `js/main.js` and passed into `DialogueManager`,
 *   `ModalsManager`, `KiichuBot`, and every minigame.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Audio Node Graph: `OscillatorNode` (tone wave) -> `GainNode` (volume)
 *      -> `masterGain` -> `ctx.destination` (speakers).
 *   2. Envelopes: Shaping volume over time (`linearRampToValueAtTime` attack,
 *      `exponentialRampToValueAtTime` decay) so notes sound musical, not clicky.
 *   3. Browser Autoplay Policy: AudioContexts start `'suspended'` until a user
 *      gesture (click/key) resumes them.
 *   4. Modulo Wrap-Around (`%`): Looping infinitely over a short melody array.
 *   5. Resource Cleanup: Pausing intervals when the tab is hidden (`visibilitychange`)
 *      and disconnecting nodes via `osc.onended` so memory never leaks.
 * ============================================================================
 */

// Pre-allocated note tables in Hertz (Hz) — hoisting constants outside methods
// avoids recreating identical arrays every time a sound plays.
const SUCCESS_NOTES = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

const SOUNDBOARD_BANK = [
  [392.0, 523.25], // G4 -> C5
  [440.0, 587.33], // A4 -> D5
  [329.63, 493.88], // E4 -> B4
  [587.33, 880.0], // D5 -> A5
];

// Soft winter music-box loop (C major / A minor)
const AMBIENT_MELODY = [
  523.25, 0, 659.25, 783.99,
  659.25, 0, 587.33, 523.25,
  440.0, 0, 523.25, 659.25,
  587.33, 0, 493.88, 392.0,
];
const AMBIENT_BASS = [261.63, 220.0, 174.61, 196.0];

// Eerie Backrooms chiptune motif
const BACKROOMS_MELODY = [261.63, 311.13, 392.0, 349.23, 293.66, 311.13, 246.94, 196.0];

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.backroomsTimer = null;
    this.backroomsStep = 0;
    this.ambientTimer = null;
    this.ambientStep = 0;
    this.desiredTrack = null;
    this.musicPaused = false;
    this.started = false;

    // Pause background music timers automatically when the player switches tabs
    // so the browser doesn't wake up JavaScript twice a second in the background.
    this._onVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.hidden) {
        this.stopAmbientLoop();
        this.stopBackroomsLoop();
      } else {
        this.syncMusic();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  /**
   * Lazily creates (or resumes) the Web Audio `AudioContext` and master gain bus.
   * Returns `null` when muted or if the browser blocks Web Audio.
   *
   * @returns {AudioContext | null}
   */
  ensureContext() {
    if (this.muted) return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        // Route all sounds through one master GainNode so muting can silence
        // even already-scheduled multi-note chimes immediately.
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(1, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Enables or disables all audio output and immediately silences active sounds.
   * @param {boolean} muted
   */
  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ctx && this.ctx.state !== 'closed') {
      if (this.muted) {
        if (this.masterGain) {
          this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
        }
        if (this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else {
        if (this.masterGain) {
          this.masterGain.gain.setValueAtTime(1, this.ctx.currentTime);
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }
    }
    this.syncMusic();
  }

  /** @returns {boolean} The new muted state. */
  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Plays a single synthesized tone at `freq` Hz with an exponential fade-out.
   *
   * @param {number} freq - Pitch in Hertz (e.g. 440 = A4).
   * @param {number} [duration=0.08] - Length in seconds.
   * @param {OscillatorType} [type='sine'] - Wave shape: 'sine', 'triangle', 'square', or 'sawtooth'.
   * @param {number} [volume=0.08] - Peak gain (0..1).
   * @param {number} [delay=0] - Start delay in seconds relative to now.
   */
  playTone(freq, duration = 0.08, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !Number.isFinite(freq) || freq <= 0) return;
    try {
      const dur = Math.max(0.025, duration);
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      // Exponential ramps cannot start or end at exact 0 (math undefined!), so we use 0.001.
      gain.gain.setValueAtTime(Math.max(0.002, volume), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(this.masterGain);
      // Disconnect finished nodes so the garbage collector can reclaim them.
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

  /**
   * Plays a warm bell-like note by layering a triangle fundamental (`freq`)
   * with a softer sine octave overtone (`freq * 2`).
   */
  playChristmasNote(freq, duration = 0.28, volume = 0.075) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !Number.isFinite(freq) || freq <= 0) return;
    try {
      const dur = Math.max(0.05, duration);
      const safeVol = Math.max(0.002, volume);
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      const gain2 = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(safeVol, now + 0.012);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now); // One octave higher
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(safeVol * 0.28, now + 0.01);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.72);

      osc1.connect(gain1);
      gain1.connect(this.masterGain);
      osc2.connect(gain2);
      gain2.connect(this.masterGain);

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
    SUCCESS_NOTES.forEach((n, idx) => this.playTone(n, 0.16, 'triangle', 0.08, idx * 0.09));
  }

  /**
   * Plays a DJ soundboard sting safely, wrapping negative or out-of-range indices.
   * @param {number} index
   */
  playSoundboard(index) {
    const len = SOUNDBOARD_BANK.length;
    const safeIdx = Number.isFinite(index) ? ((Math.trunc(index) % len) + len) % len : 0;
    const pair = SOUNDBOARD_BANK[safeIdx];
    this.playTone(pair[0], 0.1, 'square', 0.05, 0);
    this.playTone(pair[1], 0.16, 'triangle', 0.06, 0.08);
  }

  playSoftNote(freq, duration = 0.45, type = 'sine', volume = 0.016) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !Number.isFinite(freq) || freq <= 0) return;
    try {
      const dur = Math.max(0.08, duration);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.002, volume), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio errors when context is blocked.
    }
  }

  setStarted(started = true) {
    this.started = Boolean(started);
    this.syncMusic();
  }

  setMusicTrack(track) {
    this.desiredTrack = track || null;
    this.syncMusic();
  }

  setMusicPaused(paused) {
    this.musicPaused = Boolean(paused);
    this.syncMusic();
  }

  syncMusic() {
    const hidden = typeof document !== 'undefined' && document.hidden;
    if (this.muted || this.musicPaused || !this.started || !this.desiredTrack || hidden) {
      this.stopAmbientLoop();
      this.stopBackroomsLoop();
      return;
    }
    if (this.desiredTrack === 'backrooms') {
      this.stopAmbientLoop();
      this.startBackroomsLoop();
    } else if (this.desiredTrack === 'ambient') {
      this.stopBackroomsLoop();
      this.startAmbientLoop();
    } else {
      this.stopAmbientLoop();
      this.stopBackroomsLoop();
    }
  }

  startAmbientLoop() {
    if (this.muted || this.musicPaused || !this.started || this.ambientTimer !== null) return;
    this.ambientTimer = window.setInterval(() => {
      if (this.muted || this.musicPaused || document.hidden) return;
      const stepIdx = this.ambientStep % AMBIENT_MELODY.length;
      const note = AMBIENT_MELODY[stepIdx];
      if (note > 0) {
        this.playSoftNote(note, 0.5, 'sine', 0.015);
      }
      if (stepIdx % 4 === 0) {
        const bassNote = AMBIENT_BASS[Math.floor(stepIdx / 4) % AMBIENT_BASS.length];
        this.playSoftNote(bassNote, 0.95, 'sine', 0.011);
      }
      this.ambientStep += 1;
    }, 560);
  }

  stopAmbientLoop() {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  startBackroomsLoop() {
    if (this.muted || this.musicPaused || !this.started || this.backroomsTimer !== null) return;
    this.backroomsTimer = window.setInterval(() => {
      if (this.muted || this.musicPaused || document.hidden) return;
      const note = BACKROOMS_MELODY[this.backroomsStep % BACKROOMS_MELODY.length];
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

  /**
   * Stops all music intervals, removes document listeners, and closes the AudioContext.
   */
  destroy() {
    this.stopAmbientLoop();
    this.stopBackroomsLoop();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
  }
}
