import { accidentalSymbol, formatNote, staffSteps } from './music.js';

const TOP = 30;
const BOTTOM = 110;
const SPACE = 20;
const WIDTH = 324;
const HEIGHT = 164;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);
}

function xPercent(value) {
  return (value / WIDTH * 100).toFixed(4);
}

function yPercent(value) {
  return (value / HEIGHT * 100).toFixed(4);
}

export function staffY(note, clef = 'treble') {
  return BOTTOM - staffSteps(note, clef) * (SPACE / 2);
}

function ledgerLines(x, y) {
  const lines = [];
  const markup = (lineY) => `<span class="ledger-line" style="left:${xPercent(x - 17)}%;top:${yPercent(lineY)}%;width:${xPercent(34)}%"></span>`;
  if (y > BOTTOM) {
    for (let lineY = BOTTOM + SPACE; lineY <= y; lineY += SPACE) lines.push(markup(lineY));
  } else if (y < TOP) {
    for (let lineY = TOP - SPACE; lineY >= y; lineY -= SPACE) lines.push(markup(lineY));
  }
  return lines.join('');
}

function positionNotes(notes, clef, harmonic) {
  const positioned = notes.map((note, index) => ({
    note,
    y: staffY(note, clef),
    x: harmonic || notes.length === 1 ? 174 : 122 + index * (104 / Math.max(1, notes.length - 1))
  }));

  if (harmonic) {
    const sorted = [...positioned].sort((a, b) => a.y - b.y);
    let previous = null;
    let direction = 1;
    for (const item of sorted) {
      if (previous && Math.abs(item.y - previous.y) <= SPACE / 2) {
        item.x += 19 * direction;
        direction *= -1;
      } else {
        direction = 1;
      }
      previous = item;
    }
  }
  return positioned;
}

export function renderStaff(notes, {
  clef = 'treble',
  harmonic = false,
  noteSystem = 'de',
  showNames = false,
  label = 'Notensystem'
} = {}) {
  const staffLines = Array.from({ length: 5 }, (_, index) => {
    const y = TOP + index * SPACE;
    return `<span class="staff-line" style="top:${yPercent(y)}%"></span>`;
  }).join('');
  const clefSymbol = clef === 'bass' ? '𝄢' : '𝄞';
  const clefMarkup = `<span class="clef ${clef === 'bass' ? 'clef-bass' : 'clef-treble'}" aria-hidden="true">${clefSymbol}</span>`;
  const positioned = positionNotes(notes, clef, harmonic);
  const noteMarkup = positioned.map(({ note, x, y }) => {
    const stemUp = y >= 70;
    const accidental = accidentalSymbol(note.accidental);
    const displayedAccidental = noteSystem === 'de' && note.step === 6 && note.accidental === -1 ? '♭' : accidental;
    return `
      ${ledgerLines(x, y)}
      <span class="staff-note" style="left:${xPercent(x)}%;top:${yPercent(y)}%">
        ${displayedAccidental ? `<span class="accidental" aria-hidden="true">${displayedAccidental}</span>` : ''}
        <span class="note-head" aria-hidden="true"></span>
        <span class="note-stem ${stemUp ? 'is-up' : 'is-down'}" aria-hidden="true"></span>
      </span>
      ${showNames ? `<span class="note-label" style="left:${xPercent(x)}%;top:${yPercent(151)}%">${escapeHtml(formatNote(note, noteSystem, true))}</span>` : ''}
    `;
  }).join('');

  return `<div class="staff" role="img" aria-label="${escapeHtml(label)}">
    ${staffLines}
    ${clefMarkup}
    ${noteMarkup}
  </div>`;
}

export function describeStaffPosition(note, clef = 'treble') {
  const y = staffY(note, clef);
  if (y > BOTTOM) return 'unterhalb des Notensystems';
  if (y < TOP) return 'oberhalb des Notensystems';
  const linePositions = [TOP, TOP + SPACE, TOP + 2 * SPACE, TOP + 3 * SPACE, BOTTOM];
  if (linePositions.includes(y)) return 'auf einer Linie';
  return 'in einem Zwischenraum';
}
