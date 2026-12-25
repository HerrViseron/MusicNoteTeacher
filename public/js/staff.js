import { accidentalSymbol, formatNote, staffSteps } from './music.js';

const TOP = 30;
const BOTTOM = 110;
const SPACE = 20;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);
}

export function staffY(note, clef = 'treble') {
  return BOTTOM - staffSteps(note, clef) * (SPACE / 2);
}

function ledgerLines(x, y) {
  const lines = [];
  if (y > BOTTOM) {
    for (let lineY = BOTTOM + SPACE; lineY <= y; lineY += SPACE) {
      lines.push(`<line class="ledger-line" x1="${x - 17}" y1="${lineY}" x2="${x + 17}" y2="${lineY}" />`);
    }
  } else if (y < TOP) {
    for (let lineY = TOP - SPACE; lineY >= y; lineY -= SPACE) {
      lines.push(`<line class="ledger-line" x1="${x - 17}" y1="${lineY}" x2="${x + 17}" y2="${lineY}" />`);
    }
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
      if (previous && Math.abs(item.y - previous.y) < SPACE / 2) {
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
    return `<line class="staff-line" x1="22" y1="${y}" x2="302" y2="${y}" />`;
  }).join('');
  const clefSymbol = clef === 'bass' ? '𝄢' : '𝄞';
  const clefMarkup = clef === 'bass'
    ? `<text class="clef" x="38" y="91" font-size="72">${clefSymbol}</text>`
    : `<text class="clef" x="35" y="116" font-size="94">${clefSymbol}</text>`;
  const positioned = positionNotes(notes, clef, harmonic);
  const noteMarkup = positioned.map(({ note, x, y }) => {
    const stemUp = y >= 70;
    const stemX = stemUp ? x + 7 : x - 7;
    const stemEnd = stemUp ? y - 36 : y + 36;
    const accidental = accidentalSymbol(note.accidental);
    const displayedAccidental = noteSystem === 'de' && note.step === 6 && note.accidental === -1 ? '♭' : accidental;
    return `
      ${ledgerLines(x, y)}
      ${displayedAccidental ? `<text class="accidental" x="${x - 25}" y="${y + 6}" text-anchor="middle">${displayedAccidental}</text>` : ''}
      <ellipse class="note-head" cx="${x}" cy="${y}" rx="8.5" ry="6.2" transform="rotate(-18 ${x} ${y})" />
      <line class="note-stem" x1="${stemX}" y1="${y}" x2="${stemX}" y2="${stemEnd}" />
      ${showNames ? `<text class="note-label" x="${x}" y="151" text-anchor="middle">${escapeHtml(formatNote(note, noteSystem, true))}</text>` : ''}
    `;
  }).join('');

  return `<svg class="staff" viewBox="0 0 324 164" role="img" aria-label="${escapeHtml(label)}" xmlns="http://www.w3.org/2000/svg">
    ${staffLines}
    ${clefMarkup}
    ${noteMarkup}
  </svg>`;
}

export function describeStaffPosition(note, clef = 'treble') {
  const y = staffY(note, clef);
  if (y > BOTTOM) return 'unterhalb des Notensystems';
  if (y < TOP) return 'oberhalb des Notensystems';
  const linePositions = [TOP, TOP + SPACE, TOP + 2 * SPACE, TOP + 3 * SPACE, BOTTOM];
  if (linePositions.includes(y)) return 'auf einer Linie';
  return 'in einem Zwischenraum';
}
