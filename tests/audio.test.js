import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioEngine } from '../public/js/audio.js';

class FakeParam {
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
}

class FakeNode {
  constructor() {
    this.gain = new FakeParam();
    this.frequency = new FakeParam();
  }

  connect() {}
  disconnect() {}
}

class FakeOscillator extends FakeNode {
  start() {}
  stop() {
    if (this.onended) queueMicrotask(() => this.onended());
  }
}

class FakeAudioContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.destination = new FakeNode();
  }

  createGain() { return new FakeNode(); }
  createOscillator() { return new FakeOscillator(); }
  async resume() {}
}

test('rhythm count callbacks run every half beat independently of note events', async () => {
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  const originalAudioContext = globalThis.AudioContext;
  const timers = [];
  globalThis.setTimeout = (callback, delay) => {
    const timer = { callback, delay };
    timers.push(timer);
    return timer;
  };
  globalThis.clearTimeout = () => {};
  globalThis.AudioContext = FakeAudioContext;

  try {
    const engine = new AudioEngine();
    const events = [];
    const counts = [];
    const pattern = {
      events: [
        { duration: 2, rest: false },
        { duration: 2, rest: false }
      ]
    };
    const duration = await engine.playRhythm(pattern, 120, {
      onEvent: (index) => events.push(index),
      onCount: (count) => counts.push(count)
    });

    assert.equal(duration, 2);
    assert.equal(timers.length, 10);
    for (const timer of timers) timer.callback();
    assert.deepEqual(events, [0, 1]);
    assert.deepEqual(counts, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    assert.deepEqual(timers.slice(2).map((timer) => timer.delay), [0, 250, 500, 750, 1000, 1250, 1500, 1750]);
    engine.stop();
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
    globalThis.AudioContext = originalAudioContext;
  }
});
