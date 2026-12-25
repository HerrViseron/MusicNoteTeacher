import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countPositionLabel,
  countPositions,
  rhythmSymbol,
  updateCountDisplay
} from '../public/js/rhythm-view.js';

test('well supported note values keep their original typographic symbols', () => {
  assert.equal(rhythmSymbol({ duration: 0.5, rest: false }), '♪');
  assert.equal(rhythmSymbol({ duration: 1, rest: false }), '♩');
  assert.equal(rhythmSymbol({ duration: 1.5, rest: false }), '♩.');
});

test('only half and whole notes use the SVG fallback', () => {
  const expectations = new Map([
    [2, 'rhythm-note-half'],
    [4, 'rhythm-note-whole']
  ]);
  for (const [duration, className] of expectations) {
    const svg = rhythmSymbol({ duration, rest: false });
    assert.match(svg, /^<svg/);
    assert.match(svg, new RegExp(className));
    assert.match(svg, /currentColor/);
    assert.doesNotMatch(svg, /𝅗𝅥/u);
  }
  assert.match(rhythmSymbol({ duration: 2, rest: false }), /fill="none"/);
});

test('rest values have distinct visible SVG symbols and duration labels', () => {
  const expectations = new Map([
    [0.5, 'rhythm-rest-eighth'],
    [1, 'rhythm-rest-quarter'],
    [1.5, 'rhythm-rest-quarter'],
    [2, 'rhythm-rest-half'],
    [4, 'rhythm-rest-whole']
  ]);
  for (const [duration, className] of expectations) {
    const svg = rhythmSymbol({ duration, rest: true });
    assert.match(svg, /^<svg/);
    assert.match(svg, new RegExp(className));
    assert.doesNotMatch(svg, /𝄽/u);
  }
  assert.match(rhythmSymbol({ duration: 0.5, rest: true }), /<circle/);
  assert.match(rhythmSymbol({ duration: 1, rest: true }), /<path/);
  assert.match(rhythmSymbol({ duration: 2, rest: true }), /<rect/);
  assert.match(rhythmSymbol({ duration: 4, rest: true }), /<rect/);
});

test('count positions include every half beat', () => {
  assert.deepEqual(countPositions(4), [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
  assert.deepEqual(countPositions(2, 1), [0, 1]);
  assert.throws(() => countPositions(0), RangeError);
  assert.throws(() => countPositions(4, 0), RangeError);
});

test('count labels identify beat, offbeat, and bar wrapping', () => {
  assert.equal(countPositionLabel(0), 'Schlag 1 von 4');
  assert.equal(countPositionLabel(0.5), 'Schlag 1 von 4 · „und“');
  assert.equal(countPositionLabel(1.5), 'Schlag 2 von 4 · „und“');
  assert.equal(countPositionLabel(3), 'Schlag 4 von 4');
  assert.equal(countPositionLabel(4), 'Schlag 1 von 4');
});

class FakeClassList {
  constructor() {
    this.values = new Set();
  }

  toggle(name, force) {
    if (force) this.values.add(name);
    else this.values.delete(name);
  }

  contains(name) {
    return this.values.has(name);
  }
}

function fakeBeat(index) {
  return {
    dataset: { beat: String(index) },
    classList: new FakeClassList(),
    attributes: new Map(),
    setAttribute(name, value) { this.attributes.set(name, value); },
    removeAttribute(name) { this.attributes.delete(name); }
  };
}

test('count display updates active circle, aria-current, and text together', () => {
  const beats = [0, 1, 2, 3].map(fakeBeat);
  const label = { textContent: '' };
  const root = {
    querySelectorAll(selector) { return selector === '[data-beat]' ? beats : []; },
    querySelector(selector) { return selector === '#count-position' ? label : null; }
  };

  updateCountDisplay(root, 1.5);
  assert.equal(beats[1].classList.contains('is-active'), true);
  assert.equal(beats[1].attributes.get('aria-current'), 'true');
  assert.equal(beats[0].classList.contains('is-active'), false);
  assert.equal(beats[0].attributes.has('aria-current'), false);
  assert.equal(label.textContent, 'Schlag 2 von 4 · „und“');

  updateCountDisplay(root, 4);
  assert.equal(beats[0].classList.contains('is-active'), true);
  assert.equal(beats[1].classList.contains('is-active'), false);
  assert.equal(beats[1].attributes.has('aria-current'), false);
  assert.equal(label.textContent, 'Schlag 1 von 4');
});
