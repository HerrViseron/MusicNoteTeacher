import test from 'node:test';
import assert from 'node:assert/strict';
import { noteFromMidi } from '../public/js/music.js';
import { buildPianoKeys, isBlackKey, renderPiano } from '../public/js/piano.js';
import { describeStaffPosition, renderStaff, staffY } from '../public/js/staff.js';

test('staff Y positions include ledger lines above and below', () => {
  assert.equal(staffY(noteFromMidi(64), 'treble'), 110);
  assert.equal(staffY(noteFromMidi(60), 'treble'), 130);
  assert.equal(staffY(noteFromMidi(77), 'treble'), 30);
  assert.equal(staffY(noteFromMidi(43), 'bass'), 110);
  assert.equal(describeStaffPosition(noteFromMidi(60), 'treble'), 'unterhalb des Notensystems');
  assert.equal(describeStaffPosition(noteFromMidi(64), 'treble'), 'auf einer Linie');
  assert.equal(describeStaffPosition(noteFromMidi(65), 'treble'), 'in einem Zwischenraum');
});

test('staff HTML renders lines, notes, labels and ledger lines without SVG', () => {
  const middleC = renderStaff([noteFromMidi(60)], { showNames: true, label: 'Middle C' });
  assert.match(middleC, /^<div class="staff"/);
  assert.doesNotMatch(middleC, /<svg/);
  assert.equal((middleC.match(/class="staff-line"/g) || []).length, 5);
  assert.match(middleC, /class="ledger-line"/);
  assert.match(middleC, /class="note-head"/);
  assert.match(middleC, /class="note-stem is-up"/);
  assert.match(middleC, /class="clef clef-treble"/);
  assert.match(middleC, /left:53.7037%;top:79.2683%/);
  assert.match(middleC, />C4</);
  assert.match(middleC, /aria-label="Middle C"/);

  const germanH = renderStaff([noteFromMidi(71)], { noteSystem: 'de', showNames: true });
  assert.match(germanH, />H4</);
  const escaped = renderStaff([], { label: '<script>"' });
  assert.doesNotMatch(escaped, /<script>/);
  assert.match(escaped, /&lt;script&gt;/);
});

test('staff HTML preserves clefs, accidentals, and harmonic note positions', () => {
  const bass = renderStaff([noteFromMidi(43)], { clef: 'bass' });
  assert.match(bass, /class="clef clef-bass"/);
  assert.match(bass, /𝄢/);
  assert.doesNotMatch(bass, /<svg/);

  const harmonic = renderStaff([noteFromMidi(60), noteFromMidi(61, true)], {
    harmonic: true,
    noteSystem: 'int',
    showNames: true
  });
  assert.equal((harmonic.match(/class="staff-note"/g) || []).length, 2);
  assert.match(harmonic, /class="accidental"/);
  assert.match(harmonic, /♭/);
  assert.match(harmonic, />D♭4</);
  assert.match(harmonic, />C4</);
  assert.match(harmonic, /left:59.5679%;top:79.2683%/);
});

test('piano layout counts white keys and positions black keys', () => {
  const { keys, whiteCount } = buildPianoKeys(60, 72);
  assert.equal(keys.length, 13);
  assert.equal(whiteCount, 8);
  assert.equal(isBlackKey(61), true);
  assert.equal(isBlackKey(60), false);
  assert.equal(keys.find((key) => key.midi === 61).whiteIndex, 1);
  assert.throws(() => buildPianoKeys(72, 60), RangeError);
});

test('piano HTML exposes accessible keys and selection state', () => {
  const html = renderPiano(60, 72, { selected: [60, 61], noteSystem: 'de' });
  assert.equal((html.match(/data-action="piano"/g) || []).length, 13);
  assert.equal((html.match(/aria-pressed="true"/g) || []).length, 2);
  assert.match(html, /aria-label="C4"/);
  assert.match(html, /aria-label="C♯4"/);
  assert.match(html, /style="--white-count:8"/);
  assert.match(html, /horizontal scrollbar/);
});
