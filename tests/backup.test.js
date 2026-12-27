import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  createProgressBackup,
  parseProgressBackup
} from '../public/js/backup.js';
import {
  createDefaultProgress,
  normalizeProgress,
  recordAnswer,
  recordLearningResult
} from '../public/js/storage.js';

const exportedAt = new Date('2026-01-02T03:04:05.000Z');

test('progress backup roundtrip preserves settings, stats and learning items', () => {
  let progress = recordAnswer(createDefaultProgress(), 'intervals', true, new Date(2026, 0, 2, 12), 1);
  progress = recordLearningResult(progress, 'intervals:7', true, new Date(2026, 0, 2, 12));
  progress.settings.noteSystem = 'int';
  progress.settings.dailyGoal = 35;
  progress.settings.theme = 'dark';
  progress.settings.sound = false;

  const text = createProgressBackup(progress, exportedAt);
  const wrapper = JSON.parse(text);
  assert.equal(wrapper.format, BACKUP_FORMAT);
  assert.equal(wrapper.version, BACKUP_VERSION);
  assert.equal(wrapper.exportedAt, exportedAt.toISOString());
  assert.equal(wrapper.progress.stats.total, 1);

  const restored = parseProgressBackup(text);
  assert.deepEqual(restored, normalizeProgress(progress));
  assert.notEqual(restored, progress);
  assert.equal(restored.settings.noteSystem, 'int');
  assert.equal(restored.settings.dailyGoal, 35);
  assert.equal(restored.learning.items['intervals:7'].seen, 1);
});

test('backup parser rejects malformed and unsupported files', () => {
  assert.throws(() => parseProgressBackup('{broken'), /kein gültiges JSON/);
  const valid = JSON.parse(createProgressBackup(createDefaultProgress(), exportedAt));
  const invalidFiles = [
    null,
    {},
    { ...valid, format: 'other-app' },
    { ...valid, version: 99 },
    { ...valid, exportedAt: 'not-a-date' },
    { ...valid, progress: [] },
    { ...valid, progress: { stats: {} } }
  ];
  for (const file of invalidFiles) {
    assert.throws(() => parseProgressBackup(JSON.stringify(file)), /kein unterstütztes MusicNoteTeacher-Backup/);
  }
});

test('backup import normalizes and migrates older progress data', () => {
  const backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    progress: {
      version: 1,
      settings: { noteSystem: 'int', dailyGoal: 500, theme: 'neon', sound: 'yes' },
      stats: { total: 2, correct: 99, days: { invalid: 4, '2026-01-01': 3 } },
      modules: { notes: { total: 1, correct: 8, bestStreak: -2 } },
      learning: { items: { 'notes:treble:60': { seen: 2, correct: 99, box: 99 } } }
    }
  };
  const restored = parseProgressBackup(JSON.stringify(backup));
  assert.equal(restored.version, 2);
  assert.equal(restored.settings.noteSystem, 'int');
  assert.equal(restored.settings.dailyGoal, 100);
  assert.equal(restored.settings.theme, 'system');
  assert.equal(restored.settings.sound, true);
  assert.equal(restored.stats.correct, 2);
  assert.equal(restored.stats.days.invalid, undefined);
  assert.equal(restored.modules.notes.correct, 1);
  assert.equal(restored.learning.items['notes:treble:60'].correct, 2);
  assert.equal(restored.learning.items['notes:treble:60'].box, 5);
});
