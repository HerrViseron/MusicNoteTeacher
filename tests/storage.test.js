import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  createDefaultProgress,
  dayKey,
  loadProgress,
  normalizeProgress,
  recordAnswer,
  resetProgress,
  saveProgress,
  todayCount
} from '../public/js/storage.js';

class MemoryStorage {
  constructor() {
    this.values = new Map();
  }

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }
}

test('default progress objects are independent', () => {
  const first = createDefaultProgress();
  const second = createDefaultProgress();
  first.stats.total = 10;
  first.modules.notes.correct = 5;
  assert.equal(second.stats.total, 0);
  assert.equal(second.modules.notes.correct, 0);
});

test('progress survives a storage roundtrip', () => {
  const storage = new MemoryStorage();
  const progress = recordAnswer(createDefaultProgress(), 'notes', true, new Date(2025, 0, 2, 12), 1);
  assert.equal(saveProgress(progress, storage), true);
  const loaded = loadProgress(storage);
  assert.equal(loaded.stats.total, 1);
  assert.equal(loaded.stats.correct, 1);
  assert.equal(loaded.modules.notes.total, 1);
  assert.equal(loaded.stats.days[dayKey(new Date(2025, 0, 2, 12))], 1);
  assert.ok(storage.values.has(STORAGE_KEY));
});

test('invalid or unavailable storage falls back safely', () => {
  const storage = new MemoryStorage();
  storage.setItem(STORAGE_KEY, '{broken');
  assert.deepEqual(loadProgress(storage), createDefaultProgress());
  const throwing = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); }
  };
  assert.deepEqual(loadProgress(throwing), createDefaultProgress());
  assert.equal(saveProgress(createDefaultProgress(), throwing), false);
  assert.deepEqual(loadProgress(null), createDefaultProgress());
});

test('answers update daily goals, module stats and practice streaks', () => {
  const dayOne = new Date(2025, 0, 2, 12);
  const dayTwo = new Date(2025, 0, 3, 12);
  const dayFour = new Date(2025, 0, 5, 12);
  let progress = recordAnswer(createDefaultProgress(), 'notes', true, dayOne, 1);
  progress = recordAnswer(progress, 'notes', false, dayOne, 0);
  assert.equal(progress.stats.total, 2);
  assert.equal(progress.stats.correct, 1);
  assert.equal(progress.stats.currentStreak, 1);
  assert.equal(progress.modules.notes.bestStreak, 1);
  assert.equal(todayCount(progress, dayOne), 2);

  progress = recordAnswer(progress, 'intervals', true, dayTwo, 1);
  assert.equal(progress.stats.currentStreak, 2);
  assert.equal(progress.stats.longestStreak, 2);
  progress = recordAnswer(progress, 'chords', true, dayFour, 1);
  assert.equal(progress.stats.currentStreak, 1);
  assert.equal(progress.stats.longestStreak, 2);
  assert.equal(progress.modules.chords.correct, 1);
});

test('only the latest 90 practice days are retained', () => {
  let progress = createDefaultProgress();
  for (let index = 0; index < 100; index += 1) {
    progress = recordAnswer(progress, 'rhythm', true, new Date(2025, 0, 1 + index, 12), 1);
  }
  assert.equal(Object.keys(progress.stats.days).length, 90);
  assert.equal(progress.stats.total, 100);
});

test('normalization clamps invalid values and reset preserves settings', () => {
  const normalized = normalizeProgress({
    settings: { noteSystem: 'unknown', dailyGoal: 500, theme: 'neon', sound: 'yes' },
    stats: { total: 2, correct: 99, days: { invalid: 4, '2025-01-01': -3 } },
    modules: { notes: { total: 1, correct: 8, bestStreak: -2 } }
  });
  assert.equal(normalized.settings.noteSystem, 'de');
  assert.equal(normalized.settings.dailyGoal, 100);
  assert.equal(normalized.settings.theme, 'system');
  assert.equal(normalized.settings.sound, true);
  assert.equal(normalized.stats.correct, 2);
  assert.equal(normalized.stats.days['2025-01-01'], 0);
  assert.equal(normalized.stats.days.invalid, undefined);
  assert.equal(normalized.modules.notes.correct, 1);

  normalized.settings.noteSystem = 'int';
  normalized.settings.dailyGoal = 35;
  const fresh = resetProgress(normalized);
  assert.equal(fresh.stats.total, 0);
  assert.equal(fresh.settings.noteSystem, 'int');
  assert.equal(fresh.settings.dailyGoal, 35);
  assert.throws(() => recordAnswer(fresh, 'unknown', true), RangeError);
});
