(() => {
  'use strict';

  /**
   * Manages holiday music playback ("Snowman" by Sia when a licensed audio
   * file is configured or loaded in-browser, plus a soothing original Web Audio
   * Winter Music Box ambient arrangement as a graceful fallback), real-time
   * frequency analysis for the visualizer, and crystalline interactive sound effects.
   */
  class ChristmasAudioEngine {
    constructor(config = {}) {
      this.config = {
        hasLicensedFile: Boolean(config.hasLicensedFile),
        src: config.src || 'audio/snowman-sia.mp3',
        title: config.title || 'Snowman',
        artist: config.artist || 'Sia',
      };

      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.analyser = null;
      this.freqData = null;

      this.audioEl = null;
      this.mediaSource = null;
      this.objectUrl = null;
      this.mode = 'music-box'; // 'licensed-file' | 'music-box'

      this.isPlaying = false;
      this.isMuted = false;
      this.volume = 0.65;

      // Music box scheduler state
      this.schedulerTimer = null;
      this.stepIndex = 0;

      this.onStateChange = null;

      if (this.config.hasLicensedFile && this.config.src) {
        this.prepareAudioElement(this.config.src, 'licensed-file');
      }
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : this.volume;

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.72;

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.65;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 64;
        this.analyser.smoothingTimeConstant = 0.78;
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

        this.musicGain.connect(this.analyser);
        this.analyser.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Attach audio element if already created before AudioContext existed
        this.attachMediaElementGraph();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    prepareAudioElement(src, mode = 'licensed-file') {
      if (this.audioEl) {
        this.audioEl.pause();
      }
      const audio = new Audio();
      audio.src = src;
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.isMuted ? 0 : this.volume;

      audio.addEventListener('error', () => {
        // Gracefully fall back to Winter Music Box if an audio file fails to decode/load
        this.mode = 'music-box';
        this.audioEl = null;
        this.emitState();
        if (this.isPlaying) {
          this.startMusicBox();
        }
      });

      this.audioEl = audio;
      this.mediaSource = null;
      this.mode = mode;

      if (this.ctx) {
        this.attachMediaElementGraph();
      }
      this.emitState();
    }

    attachMediaElementGraph() {
      if (!this.ctx || !this.audioEl || this.mediaSource) return;
      try {
        this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.musicGain);
        this.audioEl.volume = 1; // Volume controlled by masterGain
      } catch (_) {
        // Keep direct <audio> playback if MediaElementSource cannot attach
      }
    }

    async loadLocalFile(file) {
      if (!file) return;
      this.stopMusicBox();
      if (this.objectUrl) {
        URL.revokeObjectURL(this.objectUrl);
      }
      this.objectUrl = URL.createObjectURL(file);
      this.config.title = file.name.replace(/\.[^.]+$/, '') || 'Snowman';
      this.prepareAudioElement(this.objectUrl, 'licensed-file');
      await this.play();
    }

    useMusicBoxFallback() {
      if (this.audioEl) {
        this.audioEl.pause();
      }
      this.mode = 'music-box';
      this.emitState();
      if (this.isPlaying) {
        this.startMusicBox();
      }
    }

    async play() {
      this.ensureContext();
      this.isPlaying = true;

      if (this.mode === 'licensed-file' && this.audioEl) {
        this.stopMusicBox();
        try {
          await this.audioEl.play();
        } catch (_) {
          // If play is rejected, fall back to synthesized music box
          this.mode = 'music-box';
          this.startMusicBox();
        }
      } else {
        this.startMusicBox();
      }
      this.emitState();
    }

    pause() {
      this.isPlaying = false;
      if (this.audioEl) {
        this.audioEl.pause();
      }
      this.stopMusicBox();
      this.emitState();
    }

    async togglePlay() {
      if (this.isPlaying) {
        this.pause();
      } else {
        await this.play();
      }
      return this.isPlaying;
    }

    setVolume(value01) {
      this.volume = Math.max(0, Math.min(1, value01));
      if (this.volume > 0 && this.isMuted) {
        this.isMuted = false;
      }
      this.applyGain();
      this.emitState();
    }

    toggleMute() {
      this.isMuted = !this.isMuted;
      this.applyGain();
      this.emitState();
      return this.isMuted;
    }

    applyGain() {
      const effective = this.isMuted ? 0 : this.volume;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.04);
      }
      if (this.audioEl && !this.mediaSource) {
        this.audioEl.volume = effective;
      }
    }

    startMusicBox() {
      if (this.schedulerTimer || !this.ctx) return;

      // Cozy gentle winter waltz / music-box progression (original melody in F major / D minor)
      const melodyPattern = [
        [349.23, 261.63], // F4 + C4
        [440.0],          // A4
        [523.25],         // C5
        [587.33, 293.66], // D5 + D4
        [523.25],         // C5
        [440.0],          // A4
        [466.16, 233.08], // Bb4 + Bb3
        [587.33],         // D5
        [523.25],         // C5
        [392.0, 261.63],  // G4 + C4
        [440.0],          // A4
        [523.25],         // C5
        [440.0, 220.0],   // A4 + A3
        [523.25],         // C5
        [698.46],         // F5
        [659.25, 261.63], // E5 + C4
        [587.33],         // D5
        [523.25],         // C5
      ];

      const playNextStep = () => {
        if (!this.isPlaying || this.mode !== 'music-box') return;
        const notes = melodyPattern[this.stepIndex % melodyPattern.length];
        this.stepIndex++;
        notes.forEach((freq, idx) => {
          this.triggerCelestaNote(freq, idx === 0 ? 0.14 : 0.08, 1.35);
        });
      };

      playNextStep();
      this.schedulerTimer = setInterval(playNextStep, 520);
    }

    stopMusicBox() {
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
    }

    triggerCelestaNote(freq, peakGain = 0.14, duration = 1.1, target = 'music') {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peakGain, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(env);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);

      env.connect(target === 'sfx' ? this.sfxGain : this.musicGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.05);
      overtone.stop(now + duration + 0.05);
    }

    playOrnamentChime(index = 0) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
      const freq = scale[index % scale.length];
      this.triggerCelestaNote(freq, 0.2, 0.9, 'sfx');
    }

    playTreeMagicGlissando() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((f, idx) => {
        setTimeout(() => {
          this.triggerCelestaNote(f, 0.14, 0.85, 'sfx');
        }, idx * 55);
      });
    }

    playSnowmanJingle() {
      [783.99, 987.77, 1174.66].forEach((f, idx) => {
        setTimeout(() => {
          this.triggerCelestaNote(f, 0.16, 0.6, 'sfx');
        }, idx * 70);
      });
    }

    playGirlGreetingChime() {
      [659.25, 880.0].forEach((f, idx) => {
        setTimeout(() => {
          this.triggerCelestaNote(f, 0.16, 0.75, 'sfx');
        }, idx * 95);
      });
    }

    /**
     * Returns normalized bar heights [0..1] for the UI visualizer.
     */
    getVisualizerLevels(barCount = 7) {
      if (!this.isPlaying) {
        return new Array(barCount).fill(0.14);
      }
      if (this.analyser && this.freqData && (this.mode === 'music-box' || this.mediaSource)) {
        this.analyser.getByteFrequencyData(this.freqData);
        const levels = [];
        const step = Math.max(1, Math.floor(this.freqData.length / barCount));
        let sum = 0;
        for (let i = 0; i < barCount; i++) {
          const val = this.freqData[Math.min(this.freqData.length - 1, i * step)] / 255;
          sum += val;
          levels.push(Math.max(0.16, Math.min(1, val * 1.45)));
        }
        if (sum > 0.05) return levels;
      }

      // Smooth fallback animation when playing direct <audio> without WebAudio MediaElementSource
      const t = performance.now() * 0.004;
      const levels = [];
      for (let i = 0; i < barCount; i++) {
        const wave = 0.35 + 0.45 * Math.abs(Math.sin(t + i * 0.68));
        levels.push(wave);
      }
      return levels;
    }

    emitState() {
      if (typeof this.onStateChange === 'function') {
        this.onStateChange({
          isPlaying: this.isPlaying,
          isMuted: this.isMuted,
          volume: this.volume,
          mode: this.mode,
          title: this.config.title,
          artist: this.config.artist,
        });
      }
    }
  }

  window.ChristmasAudioEngine = ChristmasAudioEngine;
})();
