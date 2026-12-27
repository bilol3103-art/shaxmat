/* ============================================================
   AURELIA CHESS — Procedural Web Audio Sound Engine
   Zero external audio files; synthesized realistic wood taps,
   captures, castling, check alert, promotion chime & fanfare.
   ============================================================ */
(function (global) {
  'use strict';

  class ChessAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.75;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      this.ensureContext();
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
    }

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, Number(vol)));
    }

    _noiseBuffer(ctx, duration) {
      const length = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
      }
      return buffer;
    }

    _woodTap(ctx, when, freq, gainScale, duration = 0.09) {
      const vol = this.volume * gainScale;
      if (vol <= 0.001) return;

      // Body resonance
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, when);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, when + duration);
      oscGain.gain.setValueAtTime(0.001, when);
      oscGain.gain.linearRampToValueAtTime(vol * 0.45, when + 0.004);
      oscGain.gain.exponentialRampToValueAtTime(0.0008, when + duration);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(when);
      osc.stop(when + duration + 0.01);

      // Crisp wooden transient
      const noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuffer(ctx, duration);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq * 3.1, when);
      filter.Q.setValueAtTime(2.4, when);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.55, when);
      nGain.gain.exponentialRampToValueAtTime(0.0008, when + duration * 0.6);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(when);
      noise.stop(when + duration);
    }

    _tone(ctx, when, freq, duration, type, gainScale) {
      const vol = this.volume * gainScale;
      if (vol <= 0.001) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, when);
      gain.gain.setValueAtTime(0.0008, when);
      gain.gain.linearRampToValueAtTime(vol, when + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(when);
      osc.stop(when + duration + 0.03);
    }

    playMove() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const jitter = 0.94 + Math.random() * 0.12;
      this._woodTap(ctx, t, 220 * jitter, 0.55, 0.075);
    }

    playCapture() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._woodTap(ctx, t, 155, 0.72, 0.11);
      this._woodTap(ctx, t + 0.022, 340, 0.42, 0.065);
    }

    playCastle() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._woodTap(ctx, t, 200, 0.55, 0.08);
      this._woodTap(ctx, t + 0.11, 250, 0.5, 0.08);
    }

    playCheck() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._tone(ctx, t, 587.33, 0.34, 'sine', 0.16);
      this._tone(ctx, t + 0.06, 880, 0.42, 'triangle', 0.11);
    }

    playPromote() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this._tone(ctx, t + idx * 0.055, f, 0.38, 'triangle', 0.13);
      });
    }

    playCheckmate() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      // Regal gold chord progression (D major heroic resolve)
      this._woodTap(ctx, t, 145, 0.65, 0.12);
      const chord = [
        { f: 293.66, delay: 0.08, dur: 1.15, vol: 0.14 },
        { f: 369.99, delay: 0.14, dur: 1.1, vol: 0.12 },
        { f: 440.00, delay: 0.2, dur: 1.05, vol: 0.13 },
        { f: 587.33, delay: 0.26, dur: 1.25, vol: 0.16 },
        { f: 880.00, delay: 0.38, dur: 1.1, vol: 0.09 }
      ];
      chord.forEach((n) => {
        this._tone(ctx, t + n.delay, n.f, n.dur, 'triangle', n.vol);
        this._tone(ctx, t + n.delay, n.f * 0.5, n.dur, 'sine', n.vol * 0.45);
      });
    }

    playDraw() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._tone(ctx, t, 392.0, 0.45, 'sine', 0.12);
      this._tone(ctx, t + 0.18, 349.23, 0.65, 'sine', 0.12);
    }

    playIllegal() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._tone(ctx, t, 140, 0.1, 'sine', 0.12);
    }

    playClick() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._woodTap(ctx, t, 460, 0.16, 0.032);
    }
  }

  global.ChessAudio = new ChessAudio();
})(window);
