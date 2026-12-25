import { formatMidi } from './music.js';

const blackPitchClasses = new Set([1, 3, 6, 8, 10]);

export function isBlackKey(midi) {
  return blackPitchClasses.has(((midi % 12) + 12) % 12);
}

export function buildPianoKeys(startMidi, endMidi) {
  if (!Number.isInteger(startMidi) || !Number.isInteger(endMidi) || startMidi >= endMidi) {
    throw new RangeError('Invalid piano range.');
  }
  const keys = [];
  let whiteIndex = 0;
  for (let midi = startMidi; midi <= endMidi; midi += 1) {
    const black = isBlackKey(midi);
    keys.push({ midi, black, whiteIndex });
    if (!black) whiteIndex += 1;
  }
  return { keys, whiteCount: whiteIndex };
}

export function renderPiano(startMidi, endMidi, {
  selected = [],
  noteSystem = 'de',
  label = 'Interaktives Klavier'
} = {}) {
  const { keys, whiteCount } = buildPianoKeys(startMidi, endMidi);
  const selectedSet = new Set(selected);
  const whites = keys.filter((key) => !key.black).map((key) => {
    const isSelected = selectedSet.has(key.midi);
    const showLabel = key.midi % 12 === 0 || isSelected;
    return `<button type="button" class="piano-key white${isSelected ? ' is-selected' : ''}" data-action="piano" data-midi="${key.midi}" aria-label="${formatMidi(key.midi, noteSystem, true)}" aria-pressed="${isSelected}">
      ${showLabel ? `<span>${formatMidi(key.midi, noteSystem, true)}</span>` : ''}
    </button>`;
  }).join('');
  const blacks = keys.filter((key) => key.black).map((key) => {
    const isSelected = selectedSet.has(key.midi);
    const left = (key.whiteIndex / whiteCount) * 100;
    return `<button type="button" class="piano-key black${isSelected ? ' is-selected' : ''}" style="left:${left}%" data-action="piano" data-midi="${key.midi}" aria-label="${formatMidi(key.midi, noteSystem, true)}" aria-pressed="${isSelected}"></button>`;
  }).join('');

  return `<div class="piano-scroll" tabindex="0" role="group" aria-label="${label}; bei Bedarf horizontal scrollbar">
    <div class="piano" style="--white-count:${whiteCount}">
      <div class="piano-white-keys">${whites}</div>
      <div class="piano-black-keys">${blacks}</div>
    </div>
  </div>`;
}
