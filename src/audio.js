/**
 * Gentle nostalgic 6/8 romantic music-box / Rhodes synth & UI chimes.
 * Starts cleanly on user gesture ("Enter") and supports mute/unmute.
 */
export class MuseumAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.playing = false;
    this.timerId = null;
    this.step = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.24;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startMusic() {
    const ctx = this.ensureContext();
    if (!ctx || this.playing) return;
    this.playing = true;

    // Warm 6/8 doo-wop chord progression: F - Dm - Bb - C (gentle 60s nostalgia)
    const bars = [
      { bass: 174.61, chord: [261.63, 349.23, 440.0], melody: [523.25, 587.33, 659.25, 587.33, 523.25, 440.0] },
      { bass: 146.83, chord: [220.0, 293.66, 349.23], melody: [440.0, 523.25, 587.33, 523.25, 440.0, 349.23] },
      { bass: 116.54, chord: [233.08, 293.66, 349.23], melody: [466.16, 523.25, 587.33, 523.25, 466.16, 392.0] },
      { bass: 130.81, chord: [261.63, 329.63, 392.0], melody: [523.25, 440.0, 392.0, 349.23, 392.0, 440.0] },
    ];

    const stepMs = 340;
    const tick = () => {
      if (!this.playing || !this.ctx) return;
      const barIdx = Math.floor(this.step / 6) % bars.length;
      const beat = this.step % 6;
      const bar = bars[barIdx];
      const now = this.ctx.currentTime;

      // Bass on beat 0 and 3
      if (beat === 0 || beat === 3) {
        this.playTone(bar.bass, now, 0.9, 'triangle', 0.16);
      }

      // Warm Rhodes chord arpeggio across beats
      const chordNote = bar.chord[beat % bar.chord.length];
      this.playTone(chordNote, now, 0.75, 'sine', 0.08);

      // Gentle bell melody on selected beats
      if (beat === 0 || beat === 2 || beat === 4 || beat === 5) {
        const mel = bar.melody[beat];
        this.playTone(mel, now, 0.85, 'sine', 0.11);
      }

      this.step += 1;
      this.timerId = window.setTimeout(tick, stepMs);
    };

    tick();
  }

  playTone(freq, startTime, duration, type = 'sine', peakGain = 0.1) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(587.33, now, 0.14, 'sine', 0.12);
    this.playTone(783.99, now + 0.05, 0.18, 'sine', 0.1);
  }

  playCelebration() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, now + i * 0.08, 0.9, 'sine', 0.14);
    });
  }

  playKissSwell() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [349.23, 440.0, 523.25, 698.46].forEach((n, i) => {
      this.playTone(n, now + i * 0.06, 1.8, 'triangle', 0.09);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.24, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }
}
