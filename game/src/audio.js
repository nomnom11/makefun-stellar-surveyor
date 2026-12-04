// audio.js — Synthesized sound effects, no audio files.
//
// One job only: WebAudio bleeps for scan, discovery, contract, warning
// and thrust. Everything is generated with oscillators, so the game
// stays 100% offline with zero media files. Audio starts on the first
// user gesture (browser autoplay rule); silent until then.

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.thrustGain = null;
    this.thrustOsc = null;  // the ever-running 42 Hz thrust oscillator
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.thrustGain = this.ctx.createGain();
      this.thrustGain.gain.value = 0;
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = 42;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 220;
      osc.connect(lp);
      lp.connect(this.thrustGain);
      this.thrustGain.connect(this.ctx.destination);
      osc.start();
      this.thrustOsc = osc;
    } catch (e) {
      this.ctx = null;
    }
  }

  // Stop the ever-running thrust oscillator and close the context, so a
  // fresh AudioSys (e.g. after restart) does not leave the old 42 Hz
  // drone humming underneath the new one. Safe to call when never started.
  dispose() {
    try {
      if (this.thrustOsc) {
        this.thrustOsc.stop();
        this.thrustOsc = null;
      }
      if (this.ctx) {
        this.ctx.close();
      }
    } catch (e) {
      // Audio is decoration; never break the game for it.
    }
    this.ctx = null;
    this.thrustGain = null;
  }

  setThrust(on) {
    if (!this.ctx || !this.thrustGain) return;
    const t = this.ctx.currentTime;
    this.thrustGain.gain.setTargetAtTime(on && !this.muted ? 0.05 : 0, t, 0.08);
  }

  tone(freq, dur, type, vol, when) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime + (when || 0);
      const osc = this.ctx.createOscillator();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol || 0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    } catch (e) {
      // Audio is decoration; never break the game for it.
    }
  }

  scanBlip() {
    this.tone(880, 0.12, "sine", 0.10, 0);
    this.tone(1320, 0.14, "sine", 0.08, 0.12);
  }

  discoveryChime() {
    this.tone(523, 0.16, "triangle", 0.12, 0);
    this.tone(659, 0.16, "triangle", 0.12, 0.12);
    this.tone(784, 0.28, "triangle", 0.14, 0.24);
  }

  contractFanfare() {
    this.tone(392, 0.14, "square", 0.06, 0);
    this.tone(523, 0.14, "square", 0.06, 0.12);
    this.tone(659, 0.3, "square", 0.07, 0.24);
  }

  warnAlarm() {
    this.tone(220, 0.2, "sawtooth", 0.09, 0);
    this.tone(220, 0.2, "sawtooth", 0.09, 0.25);
  }

  thud() {
    this.tone(90, 0.25, "sine", 0.18, 0);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
