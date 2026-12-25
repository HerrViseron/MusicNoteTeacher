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

test('staff SVG renders lines, notes, labels and ledger lines', () => {
  const middleC = renderStaff([noteFromMidi(60)], { showNames: true, label: 'Middle C' });
  assert.equal((middleC.match(/class="staff-line"/g) || []).length, 5);
  assert.match(middleC, /class="ledger-line"/);
  assert.match(middleC, /class="note-head"/);
  assert.match(middleC, />C4</);
  assert.match(middleC, /aria-label="Middle C"/);

  const germanH = renderStaff([noteFromMidi(71)], { noteSystem: 'de', showNames: true });
  assert.match(germanH, />H4</);
  const escaped = renderStaff([], { label: '<script>"' });
  assert.doesNotMatch(escaped, /<script>/);
  assert.match(escaped, /&lt;script&gt;/);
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
