/**
 * Lightweight Web Audio synthesizer for ambient winter music-box loop & subtle chimes.
 * Avoids external MP3 assets so playback works reliably offline and right after user gesture.
 */
class ChristmasAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.delayNode = null;
    this.isMuted = true;
    this.isUnlocked = false;
    this.loopTimer = null;
    this.noteIndex = 0;

    // Gentle celesta motif (frequencies in Hz, null = rest)
    this.melody = [
      392.0, 440.0, 392.0, 329.63, null,
      392.0, 440.0, 392.0, 329.63, null,
      587.33, 587.33, 493.88, null,
      523.25, 523.25, 392.0, null,
      440.0, 440.0, 523.25, 493.88, 440.0,
      392.0, 440.0, 392.0, 329.63, null
    ];

    document.addEventListener("visibilitychange", () => this.syncLoop());
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // Warm low-pass filter to keep celesta notes soft and non-fatiguing
    const warmFilter = this.ctx.createBiquadFilter();
    warmFilter.type = "lowpass";
    warmFilter.frequency.value = 2400;
    warmFilter.connect(this.masterGain);

    // Subtle ambient echo for music-box depth
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.36;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.24;
    this.delayNode.connect(feedback);
    feedback.connect(this.delayNode);
    this.delayNode.connect(warmFilter);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.14;
    this.musicGain.connect(warmFilter);
    this.musicGain.connect(this.delayNode);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.26;
    this.sfxGain.connect(this.masterGain);

    return true;
  }

  unlock() {
    if (!this.ensureContext()) return false;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.isUnlocked = true;
    this.setMuted(false);
    return true;
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (!this.ctx || !this.masterGain) return;

    if (!this.isMuted && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.linearRampToValueAtTime(this.isMuted ? 0.0001 : 0.85, now + 0.22);
    this.syncLoop();
  }

  toggleMute() {
    if (!this.isUnlocked) {
      return this.unlock();
    }
    this.setMuted(!this.isMuted);
    return !this.isMuted;
  }

  syncLoop() {
    if (!this.ctx) return;

    if (this.isMuted || document.hidden) {
      if (this.loopTimer) {
        window.clearInterval(this.loopTimer);
        this.loopTimer = null;
      }
      if (document.hidden && this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      }
      return;
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    if (!this.loopTimer) {
      this.loopTimer = window.setInterval(() => {
        if (!this.ctx || this.isMuted || document.hidden) return;
        const freq = this.melody[this.noteIndex % this.melody.length];
        this.noteIndex += 1;
        if (freq) {
          this.playMusicBoxNote(freq, 1.35, 0.22);
        }
      }, 560);
    }
  }

  playMusicBoxNote(freq, duration = 1.2, volume = 0.2) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.value = 0.12;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.04);
    harmonic.stop(now + duration + 0.04);
  }

  playClick() {
    if (!this.ensureContext() || this.isMuted) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.06);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playUnlock() {
    if (!this.ctx || this.isMuted) return;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      this.playBellChime(freq, 0.9, 0.16, idx * 0.085);
    });
  }

  playGiftOpen() {
    if (!this.ctx || this.isMuted) return;
    const sparkleNotes = [587.33, 783.99, 1046.5, 1318.5];
    sparkleNotes.forEach((freq, idx) => {
      const delaySec = idx * 0.065;
      this.playBellChime(freq, 0.72, 0.15, delaySec);
      this.playBellChime(freq * 2, 0.38, 0.045, delaySec);
    });
  }

  playBellChime(freq, duration, volume, delaySec = 0) {
    if (!this.ctx || !this.sfxGain) return;
    const start = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(volume, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }
}

window.ChristmasAudio = ChristmasAudio;
