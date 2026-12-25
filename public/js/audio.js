import { midiToFrequency } from './music.js';
import { countPositions } from './rhythm-view.js';

export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.activeOscillators = new Set();
    this.timers = new Set();
  }

  async ensureContext() {
    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Web Audio wird von diesem Browser nicht unterstützt.');
    if (!this.context) {
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = 0.65;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') await this.context.resume();
    return this.context;
  }

  async playNote(midi, { duration = 0.65, delay = 0, volume = 0.2, frequency } = {}) {
    const context = await this.ensureContext();
    const start = context.currentTime + Math.max(0, delay);
    const end = start + Math.max(0.05, duration);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency || midiToFrequency(midi), start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(this.master);
    this.activeOscillators.add(oscillator);
    oscillator.onended = () => {
      this.activeOscillators.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }

  async playNotes(midis, { duration = 0.42, spacing = 0.5, volume = 0.18 } = {}) {
    await this.ensureContext();
    const jobs = midis.map((midi, index) => this.playNote(midi, {
      duration,
      delay: index * spacing,
      volume
    }));
    await Promise.all(jobs);
    return midis.length ? duration + (midis.length - 1) * spacing : 0;
  }

  async playChord(midis, { duration = 1.25, volume = 0.12 } = {}) {
    await this.ensureContext();
    await Promise.all(midis.map((midi) => this.playNote(midi, { duration, volume })));
    return duration;
  }

  async playInterval(midis, harmonic = false) {
    return harmonic ? this.playChord(midis, { duration: 1.1, volume: 0.15 }) : this.playNotes(midis);
  }

  async playClick(delay = 0, accent = false) {
    const context = await this.ensureContext();
    const start = context.currentTime + Math.max(0, delay);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(accent ? 1320 : 880, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.24 : 0.15, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.07);
    oscillator.connect(gain);
    gain.connect(this.master);
    this.activeOscillators.add(oscillator);
    oscillator.onended = () => {
      this.activeOscillators.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + 0.08);
  }

  async playRhythm(pattern, bpm, { onEvent, onCount } = {}) {
    await this.ensureContext();
    const secondsPerBeat = 60 / bpm;
    let cursor = 0;
    pattern.events.forEach((event, index) => {
      const delay = cursor * secondsPerBeat;
      if (!event.rest) void this.playClick(delay, Math.abs(cursor % 1) < 0.001 && Math.floor(cursor) % 4 === 0);
      if (onEvent) {
        const timer = setTimeout(() => {
          this.timers.delete(timer);
          onEvent(index, event, cursor);
        }, delay * 1000);
        this.timers.add(timer);
      }
      cursor += event.duration;
    });
    if (onCount) {
      for (const count of countPositions(cursor)) {
        const timer = setTimeout(() => {
          this.timers.delete(timer);
          onCount(count);
        }, count * secondsPerBeat * 1000);
        this.timers.add(timer);
      }
    }
    return cursor * secondsPerBeat;
  }

  stop() {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    for (const oscillator of this.activeOscillators) {
      try {
        oscillator.stop();
      } catch {
        void 0;
      }
    }
    this.activeOscillators.clear();
  }
}
