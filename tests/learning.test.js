import test from 'node:test';
import assert from 'node:assert/strict';
import { getSkillCatalog, getSkillWeight, selectSkill } from '../public/js/learning.js';
import {
  generateChordBuildQuestion,
  generateChordQuestion,
  generateIntervalQuestion,
  generateNoteQuestion,
  generateRhythmQuestion,
  noteFromMidi
} from '../public/js/music.js';

function seededRandom(seed = 123456) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test('skill catalogs cover every enabled learning card', () => {
  const defaultNotes = getSkillCatalog('notes', { noteClef: 'treble', noteRange: 'staff' });
  const naturalNotes = getSkillCatalog('notes', { noteClef: 'treble', noteRange: 'staff', noteAccidentals: false });
  const chromaticNotes = getSkillCatalog('notes', { noteClef: 'treble', noteRange: 'staff', noteAccidentals: true });
  assert.equal(defaultNotes.length, 14);
  assert.equal(naturalNotes.length, 9);
  assert.equal(chromaticNotes.length, 14);
  assert.deepEqual(defaultNotes, chromaticNotes);
  for (const entry of naturalNotes) assert.equal(noteFromMidi(entry.params.targetMidi).accidental, 0);
  assert.equal(getSkillCatalog('intervals').length, 13);
  assert.equal(getSkillCatalog('chords', { chordLevel: 'basic' }).length, 24);
  assert.equal(getSkillCatalog('chords', { chordLevel: 'all' }).length, 108);
  assert.equal(getSkillCatalog('rhythm', { rhythmLevel: 'basic' }).length, 4);
  assert.equal(getSkillCatalog('rhythm', { rhythmLevel: 'all' }).length, 7);
  assert.throws(() => getSkillCatalog('unknown'), RangeError);
});

test('targeted generators produce the selected learning card', () => {
  const random = seededRandom();
  const note = generateNoteQuestion({ range: 'extended', targetMidi: 60, random });
  assert.equal(note.data.note.midi, 60);
  assert.throws(() => generateNoteQuestion({ range: 'staff', targetMidi: 60 }), RangeError);

  const interval = generateIntervalQuestion({ targetSemitones: 7, random });
  assert.equal(interval.answer, '7');
  assert.equal(interval.data.notes[1].midi - interval.data.notes[0].midi, 7);

  const chord = generateChordQuestion({ targetRoot: 9, targetQuality: 'minor', random });
  assert.equal(chord.data.rootPitchClass, 9);
  assert.equal(chord.data.qualityId, 'minor');
  const build = generateChordBuildQuestion({ targetRoot: 0, targetQuality: 'major', random });
  assert.deepEqual(build.notes.map((item) => item.midi), [60, 64, 67]);

  const rhythm = generateRhythmQuestion({ targetPatternId: 'halves', random });
  assert.equal(rhythm.answer, 'halves');
  assert.throws(() => generateRhythmQuestion({ targetPatternId: 'syncopation', level: 'basic' }), RangeError);
});

test('the selector never repeats the immediately previous skill', () => {
  const catalog = getSkillCatalog('rhythm', { rhythmLevel: 'basic' });
  const random = seededRandom(99);
  const recent = [];
  for (let index = 0; index < 200; index += 1) {
    const selected = selectSkill(catalog, {}, recent, random, 1000);
    if (recent.length) assert.notEqual(selected.id, recent[recent.length - 1]);
    recent.push(selected.id);
    if (recent.length > 6) recent.shift();
  }
  assert.ok(new Set(recent).size > 1);
});

test('new, due, and weak cards weigh more than mastered cards', () => {
  const entry = { id: 'intervals:7', params: {} };
  const now = 100000;
  const unseen = getSkillWeight(entry, null, [], now);
  const mastered = getSkillWeight(entry, { seen: 10, correct: 10, dueAt: now + 50000, lastResult: true }, [], now);
  const dueAndWeak = getSkillWeight(entry, { seen: 4, correct: 1, dueAt: now - 1, lastResult: false }, [], now);
  assert.equal(unseen, 12);
  assert.equal(mastered, 0.35);
  assert.ok(dueAndWeak > unseen);
  assert.ok(getSkillWeight(entry, { seen: 4, correct: 1, dueAt: now - 1, lastResult: false }, ['other', entry.id], now) < dueAndWeak);
});

test('weighted selection strongly favors unseen cards over mastered cards', () => {
  const catalog = [{ id: 'mastered', params: {} }, { id: 'unseen', params: {} }];
  const items = {
    mastered: { seen: 20, correct: 20, dueAt: 200000, lastResult: true }
  };
  const random = seededRandom(42);
  let unseenSelections = 0;
  for (let index = 0; index < 2000; index += 1) {
    if (selectSkill(catalog, items, [], random, 1000).id === 'unseen') unseenSelections += 1;
  }
  assert.ok(unseenSelections > 1850, `Expected mostly unseen cards, got ${unseenSelections}/2000`);
});

test('selector handles empty and single-card catalogs safely', () => {
  assert.throws(() => selectSkill([], {}, []), RangeError);
  const only = [{ id: 'only', params: {} }];
  assert.equal(selectSkill(only, {}, ['only'], () => 0.5, 0).id, 'only');
});
