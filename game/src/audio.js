// Turkey Maze Escape — sound, synthesized, no audio files.
// One clear job: small WebAudio blips for pickup, alarm, hurt and win.
// The game plays fine muted; M toggles sound, and the first user gesture
// unlocks the audio context (browsers block sound before any input).

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type, vol, slideTo) {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) {
      // Sound is garnish; a failed blip never breaks the game.
    }
  }

  pickup() { this.blip(660, 0.12, 'sine', 0.14, 990); }
  toss() { this.blip(300, 0.15, 'triangle', 0.1, 520); }
  alarm() { this.blip(220, 0.25, 'sawtooth', 0.1, 440); }
  hurt() { this.blip(160, 0.4, 'sawtooth', 0.16, 60); }
  levelClear() {
    this.blip(523, 0.14, 'sine', 0.14);
    setTimeout(() => this.blip(659, 0.14, 'sine', 0.14), 130);
    setTimeout(() => this.blip(784, 0.22, 'sine', 0.14), 260);
  }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.25, 'sine', 0.14), i * 150);
    });
  }
}
