import test from 'node:test';
import assert from 'node:assert/strict';
import { explainQuestion, getLearningGuide } from '../public/js/content.js';
import {
  generateChordQuestion,
  generateIntervalQuestion,
  generateNoteQuestion,
  generateRhythmQuestion
} from '../public/js/music.js';

const modules = ['notes', 'intervals', 'chords', 'rhythm'];

test('every module has a concise guide with progressive background details', () => {
  for (const module of modules) {
    const guide = getLearningGuide(module, 'de');
    assert.ok(guide.title.length > 10);
    assert.ok(guide.summary.length > 10);
    assert.equal(guide.steps.length, 3);
    assert.ok(guide.memory.length > 20);
    assert.ok(guide.details.length >= 3);
    for (const detail of guide.details) {
      assert.ok(detail.term.length > 3);
      assert.ok(detail.text.length > 20);
    }
  }
  assert.match(getLearningGuide('notes', 'de').memory, /H/);
  assert.match(getLearningGuide('notes', 'int').memory, /B/);
  assert.throws(() => getLearningGuide('unknown'), RangeError);
});

test('note explanations name the reference line, position, and accidental', () => {
  const middleC = generateNoteQuestion({ range: 'extended', targetMidi: 60, random: () => 0.1 });
  const explanation = explainQuestion('notes', middleC, 'de');
  assert.match(explanation, /E4/);
  assert.match(explanation, /C4/);
  assert.match(explanation, /unterhalb des Notensystems/);

  const flat = generateNoteQuestion({ range: 'extended', accidentals: true, targetMidi: 61, random: () => 0.1 });
  assert.match(explainQuestion('notes', flat, 'int'), /♭/);
});

test('interval and chord explanations connect the answer with its formula', () => {
  const interval = generateIntervalQuestion({ targetSemitones: 7, random: () => 0.2 });
  const intervalExplanation = explainQuestion('intervals', interval, 'de');
  assert.match(intervalExplanation, /7 Halbtöne/);
  assert.match(intervalExplanation, /Quinte/);
  assert.match(intervalExplanation, /Buchstabenschritte/);

  const chord = generateChordQuestion({ targetRoot: 0, targetQuality: 'major', random: () => 0.2 });
  const chordExplanation = explainQuestion('chords', chord, 'de');
  assert.match(chordExplanation, /C4/);
  assert.match(chordExplanation, /E4/);
  assert.match(chordExplanation, /G4/);
  assert.match(chordExplanation, /1 – 3 – 5/);
  assert.match(chordExplanation, /0 · 4 · 7/);
});

test('rhythm explanations make durations and rests explicit', () => {
  const question = generateRhythmQuestion({ targetPatternId: 'quarter-rest' });
  const explanation = explainQuestion('rhythm', question);
  assert.match(explanation, /Pause/);
  assert.match(explanation, /Viertel/);
  assert.match(explanation, /Viertel \(Pause\)/);
  assert.match(explanation, /1 – 2 – 3 – 4/);
  assert.throws(() => explainQuestion('unknown', {}), RangeError);
});
