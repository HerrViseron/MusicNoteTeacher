import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHORD_QUALITIES,
  INTERVALS,
  NOTE_RANGES,
  RHYTHM_PATTERNS,
  accuracy,
  chordLabel,
  formatMidi,
  formatNote,
  generateChordBuildQuestion,
  generateChordQuestion,
  generateIntervalQuestion,
  generateNoteQuestion,
  generateRhythmQuestion,
  getChordNotes,
  midiToFrequency,
  noteFromMidi,
  rhythmDuration,
  staffSteps
} from '../public/js/music.js';

function seededRandom(seed = 123456) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function assertOptions(question) {
  assert.equal(question.options.length, 4);
  assert.equal(new Set(question.options.map((option) => option.value)).size, 4);
  assert.ok(question.options.some((option) => option.value === question.answer));
}

test('MIDI notes use correct octaves and German or international names', () => {
  assert.deepEqual(noteFromMidi(60), { midi: 60, octave: 4, step: 0, accidental: 0 });
  assert.equal(formatMidi(69, 'de', true), 'A4');
  assert.equal(formatMidi(71, 'de', true), 'H4');
  assert.equal(formatMidi(71, 'int', true), 'B4');
  assert.equal(formatMidi(70, 'de', true, true), 'B4');
  assert.equal(formatMidi(70, 'int', true, true), 'B♭4');
  assert.equal(formatNote(noteFromMidi(61, true), 'int'), 'D♭');
  assert.throws(() => noteFromMidi(128), RangeError);
  assert.throws(() => noteFromMidi(60.5), RangeError);
});

test('frequency follows equal temperament with A4 at 440 Hz', () => {
  assert.equal(midiToFrequency(69), 440);
  assert.equal(midiToFrequency(81), 880);
  assert.ok(Math.abs(midiToFrequency(60) - 261.6256) < 0.001);
});

test('staff steps align with treble and bass reference lines', () => {
  assert.equal(staffSteps(noteFromMidi(64), 'treble'), 0);
  assert.equal(staffSteps(noteFromMidi(60), 'treble'), -2);
  assert.equal(staffSteps(noteFromMidi(77), 'treble'), 8);
  assert.equal(staffSteps(noteFromMidi(43), 'bass'), 0);
});

test('note questions stay in range and always provide four unique options', () => {
  const random = seededRandom();
  for (const clef of ['treble', 'bass']) {
    for (const range of ['staff', 'extended']) {
      for (const accidentals of [false, true]) {
        for (let index = 0; index < 60; index += 1) {
          const question = generateNoteQuestion({ clef, range, accidentals, random });
          const limits = NOTE_RANGES[clef][range];
          assert.ok(question.data.note.midi >= limits.min && question.data.note.midi <= limits.max);
          if (!accidentals) assert.equal(question.data.note.accidental, 0);
          assertOptions(question);
        }
      }
    }
  }
});

test('note questions include accidentals by default and allow a natural-only opt out', () => {
  const random = seededRandom(77);
  const questions = Array.from({ length: 80 }, () => generateNoteQuestion({ range: 'extended', random }));
  assert.ok(questions.some((question) => question.data.note.accidental !== 0));
  for (let index = 0; index < 20; index += 1) {
    const question = generateNoteQuestion({ range: 'extended', accidentals: false, random });
    assert.equal(question.data.note.accidental, 0);
  }
});

test('interval questions match the semitone distance of their notes', () => {
  const random = seededRandom(42);
  for (let index = 0; index < 100; index += 1) {
    const question = generateIntervalQuestion({ random, harmonic: index % 2 === 0 });
    const [first, second] = question.data.notes;
    assert.equal(second.midi - first.midi, Number(question.answer));
    assert.equal(question.data.harmonic, index % 2 === 0);
    assertOptions(question);
  }
  assert.equal(INTERVALS.length, 13);
});

test('chord construction uses the intended formulas', () => {
  assert.deepEqual(getChordNotes(0, 'major').map((note) => note.midi), [60, 64, 67]);
  assert.deepEqual(getChordNotes(9, 'minor').map((note) => note.midi), [69, 72, 76]);
  assert.deepEqual(getChordNotes(0, 'dom7').map((note) => note.midi), [60, 64, 67, 70]);
  assert.equal(chordLabel(11, 'major', 'de'), 'H');
  assert.equal(chordLabel(11, 'minor', 'int'), 'Bm');
  assert.throws(() => getChordNotes(12, 'major'), RangeError);
});

test('basic chord questions only ask about Dur and Moll', () => {
  const random = seededRandom(99);
  for (let index = 0; index < 80; index += 1) {
    const question = generateChordQuestion({ random, level: 'basic' });
    assert.ok(['major', 'minor'].includes(question.data.qualityId));
    for (const option of question.options) assert.match(option.label, / (Dur|Moll)$/);
    const quality = CHORD_QUALITIES.find((item) => item.id === question.data.qualityId);
    const intervals = question.data.notes.map((note) => note.midi - question.data.notes[0].midi);
    assert.deepEqual(intervals, quality.intervals);
    assertOptions(question);
  }
  const build = generateChordBuildQuestion({ random, level: 'basic' });
  assert.ok(['major', 'minor'].includes(build.qualityId));
  assert.equal(build.notes.length, 3);
});

test('all rhythm patterns fill one 4/4 bar and basic quizzes stay basic', () => {
  for (const pattern of RHYTHM_PATTERNS) assert.equal(rhythmDuration(pattern), 4);
  const random = seededRandom(7);
  const basicIds = new Set(RHYTHM_PATTERNS.filter((pattern) => pattern.level === 'basic').map((pattern) => pattern.id));
  for (let index = 0; index < 60; index += 1) {
    const question = generateRhythmQuestion({ random, level: 'basic' });
    assert.ok(basicIds.has(question.data.patternId));
    for (const option of question.options) assert.ok(basicIds.has(option.value));
    assertOptions(question);
  }
});

test('syncopation starts offbeat and sustains across the next beat', () => {
  const pattern = RHYTHM_PATTERNS.find((item) => item.id === 'syncopation');
  let cursor = 0;
  const starts = pattern.events.map((event) => {
    const start = cursor;
    cursor += event.duration;
    return start;
  });
  assert.deepEqual(starts, [0, 0.5, 1, 1.5, 2.5, 3]);
  assert.equal(pattern.events[3].duration, 1);
  assert.ok(starts[3] + pattern.events[3].duration > Math.ceil(starts[3]));
});

test('accuracy handles empty and rounded results', () => {
  assert.equal(accuracy(0, 0), 0);
  assert.equal(accuracy(1, 3), 33);
  assert.equal(accuracy(3, 3), 100);
});
