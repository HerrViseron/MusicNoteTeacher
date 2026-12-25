export const STEP_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const sharpSpelling = [
  { step: 0, accidental: 0 },
  { step: 0, accidental: 1 },
  { step: 1, accidental: 0 },
  { step: 1, accidental: 1 },
  { step: 2, accidental: 0 },
  { step: 3, accidental: 0 },
  { step: 3, accidental: 1 },
  { step: 4, accidental: 0 },
  { step: 4, accidental: 1 },
  { step: 5, accidental: 0 },
  { step: 5, accidental: 1 },
  { step: 6, accidental: 0 }
];

const flatSpelling = [
  { step: 0, accidental: 0 },
  { step: 1, accidental: -1 },
  { step: 1, accidental: 0 },
  { step: 2, accidental: -1 },
  { step: 2, accidental: 0 },
  { step: 3, accidental: 0 },
  { step: 4, accidental: -1 },
  { step: 4, accidental: 0 },
  { step: 5, accidental: -1 },
  { step: 5, accidental: 0 },
  { step: 6, accidental: -1 },
  { step: 6, accidental: 0 }
];

export const NOTE_RANGES = {
  treble: {
    staff: { min: 64, max: 77, label: 'Im Notensystem (E4–F5)' },
    extended: { min: 60, max: 81, label: 'Mit Hilfslinien (C4–A5)' }
  },
  bass: {
    staff: { min: 43, max: 57, label: 'Im Notensystem (G2–A3)' },
    extended: { min: 40, max: 60, label: 'Mit Hilfslinien (E2–C4)' }
  }
};

export const INTERVALS = [
  { semitones: 0, name: 'Prime', short: '1', description: 'Der gleiche Ton klingt noch einmal.' },
  { semitones: 1, name: 'Kleine Sekunde', short: 'kl. 2', description: 'Ein halber Ton Abstand – sehr eng und Spannung erzeugend.' },
  { semitones: 2, name: 'Große Sekunde', short: 'gr. 2', description: 'Ein ganzer Ton Abstand.' },
  { semitones: 3, name: 'Kleine Terz', short: 'kl. 3', description: 'Drei Halbtöne; typischer Bestandteil von Mollakkorden.' },
  { semitones: 4, name: 'Große Terz', short: 'gr. 3', description: 'Vier Halbtöne; typischer Bestandteil von Durakkorden.' },
  { semitones: 5, name: 'Quarte', short: '4', description: 'Fünf Halbtöne Abstand.' },
  { semitones: 6, name: 'Tritonus', short: 'trit.', description: 'Sechs Halbtöne; ein besonders spannungsreicher Klangeindruck.' },
  { semitones: 7, name: 'Quinte', short: '5', description: 'Sieben Halbtöne; stabil und offen.' },
  { semitones: 8, name: 'Kleine Sexte', short: 'kl. 6', description: 'Acht Halbtöne Abstand.' },
  { semitones: 9, name: 'Große Sexte', short: 'gr. 6', description: 'Neun Halbtöne; weit und weich.' },
  { semitones: 10, name: 'Kleine Septime', short: 'kl. 7', description: 'Zehn Halbtöne; häufig in Dominantseptakkorden.' },
  { semitones: 11, name: 'Große Septime', short: 'gr. 7', description: 'Elf Halbtöne; kurz vor der Oktave.' },
  { semitones: 12, name: 'Oktave', short: '8', description: 'Zwölf Halbtöne; derselbe Tonname in neuer Lage.' }
];

export const CHORD_QUALITIES = [
  { id: 'major', suffix: '', name: 'Dur', intervals: [0, 4, 7], formula: '1 – 3 – 5', description: 'Grundton, große Terz und reine Quinte.', level: 'basic' },
  { id: 'minor', suffix: 'm', name: 'Moll', intervals: [0, 3, 7], formula: '1 – ♭3 – 5', description: 'Grundton, kleine Terz und reine Quinte.', level: 'basic' },
  { id: 'dim', suffix: '°', name: 'vermindert', intervals: [0, 3, 6], formula: '1 – ♭3 – ♭5', description: 'Zwei kleine Terzen übereinander.', level: 'advanced' },
  { id: 'aug', suffix: '+', name: 'erweitert', intervals: [0, 4, 8], formula: '1 – 3 – ♯5', description: 'Zwei große Terzen übereinander.', level: 'advanced' },
  { id: 'sus2', suffix: 'sus2', name: 'sus2', intervals: [0, 2, 7], formula: '1 – 2 – 5', description: 'Die Terz wird durch eine große Sekunde ersetzt.', level: 'advanced' },
  { id: 'sus4', suffix: 'sus4', name: 'sus4', intervals: [0, 5, 7], formula: '1 – 4 – 5', description: 'Die Terz wird durch eine Quarte ersetzt.', level: 'advanced' },
  { id: 'dom7', suffix: '7', name: 'Dominantseptakkord', intervals: [0, 4, 7, 10], formula: '1 – 3 – 5 – ♭7', description: 'Durakkord mit kleiner Septime.', level: 'advanced' },
  { id: 'maj7', suffix: 'maj7', name: 'Dur mit großer Septime', intervals: [0, 4, 7, 11], formula: '1 – 3 – 5 – 7', description: 'Durakkord mit großer Septime.', level: 'advanced' },
  { id: 'min7', suffix: 'm7', name: 'Mollseptakkord', intervals: [0, 3, 7, 10], formula: '1 – ♭3 – 5 – ♭7', description: 'Mollakkord mit kleiner Septime.', level: 'advanced' }
];

export const RHYTHM_PATTERNS = [
  {
    id: 'quarters',
    name: 'Viertel-Grundschlag',
    description: 'Vier gleichmäßige Schläge auf die Zählzeiten 1, 2, 3 und 4.',
    level: 'basic',
    events: [1, 1, 1, 1].map((duration) => ({ duration, rest: false }))
  },
  {
    id: 'halves',
    name: 'Halbe Noten',
    description: 'Zwei gleich lange Schläge auf den Zählzeiten 1 und 3.',
    level: 'basic',
    events: [2, 2].map((duration) => ({ duration, rest: false }))
  },
  {
    id: 'eighths',
    name: 'Achtel pauselos',
    description: 'Acht gleichmäßige Achtel; zwischen den Zählzeiten entsteht je ein Schlag.',
    level: 'basic',
    events: Array.from({ length: 8 }, () => ({ duration: 0.5, rest: false }))
  },
  {
    id: 'quarter-rest',
    name: 'Viertelpause',
    description: 'Die zweite Zählzeit bleibt stumm.',
    level: 'basic',
    events: [
      { duration: 1, rest: false },
      { duration: 1, rest: true },
      { duration: 1, rest: false },
      { duration: 1, rest: false }
    ]
  },
  {
    id: 'dotted',
    name: 'Punktierte Viertel',
    description: 'Ein punktiertes Viertel dauert anderthalb Schläge, das folgende Achtel einen halben.',
    level: 'advanced',
    events: [
      { duration: 1.5, rest: false },
      { duration: 0.5, rest: false },
      { duration: 1, rest: false },
      { duration: 1, rest: false }
    ]
  },
  {
    id: 'eighth-rest',
    name: 'Achtelpause',
    description: 'Nach einem kurzen Achtel folgt eine ebenso kurze Pause.',
    level: 'advanced',
    events: [
      { duration: 0.5, rest: false },
      { duration: 0.5, rest: true },
      { duration: 1, rest: false },
      { duration: 1, rest: false },
      { duration: 1, rest: false }
    ]
  },
  {
    id: 'syncopation',
    name: 'Synkope',
    description: 'Ein Schlag beginnt auf dem „und“ und wird über die nächste Zählzeit gehalten.',
    level: 'advanced',
    events: [
      { duration: 0.5, rest: false },
      { duration: 0.5, rest: false },
      { duration: 0.5, rest: false },
      { duration: 1, rest: false },
      { duration: 0.5, rest: false },
      { duration: 1, rest: false }
    ]
  }
];

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function noteFromMidi(midi, preferFlats = false) {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) {
    throw new RangeError('MIDI note must be an integer between 0 and 127.');
  }
  const spelling = (preferFlats ? flatSpelling : sharpSpelling)[midi % 12];
  return {
    midi,
    octave: Math.floor(midi / 12) - 1,
    step: spelling.step,
    accidental: spelling.accidental
  };
}

export function accidentalSymbol(accidental) {
  if (accidental === 1) return '♯';
  if (accidental === -1) return '♭';
  return '';
}

export function formatNote(note, noteSystem = 'de', includeOctave = false) {
  let name = STEP_NAMES[note.step];
  if (noteSystem === 'de' && note.step === 6) {
    name = note.accidental === -1 ? 'B' : 'H';
  }
  const accidental = noteSystem === 'de' && note.step === 6 && note.accidental === -1
    ? ''
    : accidentalSymbol(note.accidental);
  return `${name}${accidental}${includeOctave ? note.octave : ''}`;
}

export function formatMidi(midi, noteSystem = 'de', includeOctave = false, preferFlats = false) {
  return formatNote(noteFromMidi(midi, preferFlats), noteSystem, includeOctave);
}

export function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function diatonicIndex(note) {
  return note.octave * 7 + note.step;
}

export function staffSteps(note, clef = 'treble') {
  const reference = clef === 'bass'
    ? diatonicIndex({ octave: 2, step: 4 })
    : diatonicIndex({ octave: 4, step: 2 });
  return diatonicIndex(note) - reference;
}

function optionList(answer, candidates, random, count = 4) {
  const unique = new Map();
  for (const candidate of [answer, ...shuffle(candidates, random)]) {
    if (!unique.has(candidate.value)) unique.set(candidate.value, candidate);
    if (unique.size >= count) break;
  }
  return shuffle([...unique.values()], random);
}

export function generateNoteQuestion({
  clef = 'treble',
  range = 'staff',
  accidentals = false,
  noteSystem = 'de',
  random = Math.random,
  targetMidi = null
} = {}) {
  const selectedRange = NOTE_RANGES[clef]?.[range] || NOTE_RANGES.treble.staff;
  const preferFlats = random() < 0.5;
  const allowed = [];
  for (let midi = selectedRange.min; midi <= selectedRange.max; midi += 1) {
    const note = noteFromMidi(midi, preferFlats);
    if (accidentals || note.accidental === 0) allowed.push(note);
  }
  const targetedNote = targetMidi === null ? null : allowed.find((candidate) => candidate.midi === targetMidi);
  if (targetMidi !== null && !targetedNote) throw new RangeError('Target note is outside the selected range.');
  const note = targetedNote || allowed[Math.floor(random() * allowed.length)];
  const answer = {
    value: formatNote(note, noteSystem),
    label: formatNote(note, noteSystem)
  };
  const candidates = [];
  const seen = new Set([answer.value]);
  for (const candidate of allowed) {
    const label = formatNote(candidate, noteSystem);
    if (!seen.has(label)) {
      seen.add(label);
      candidates.push({ value: label, label });
    }
  }
  if (candidates.length < 3) {
    for (let pitchClass = 0; pitchClass < 12; pitchClass += 1) {
      const label = formatMidi(60 + pitchClass, noteSystem, false, preferFlats);
      if (!seen.has(label)) {
        seen.add(label);
        candidates.push({ value: label, label });
      }
    }
  }
  return {
    type: 'notes',
    answer: answer.value,
    options: optionList(answer, candidates, random),
    data: { note, clef, preferFlats }
  };
}

export function generateIntervalQuestion({ noteSystem = 'de', harmonic = false, random = Math.random, targetSemitones = null } = {}) {
  const targetedInterval = targetSemitones === null ? null : INTERVALS.find((item) => item.semitones === targetSemitones);
  if (targetSemitones !== null && !targetedInterval) throw new RangeError('Unknown target interval.');
  const interval = targetedInterval || INTERVALS[Math.floor(random() * INTERVALS.length)];
  const rootMidi = 60 + Math.floor(random() * 5);
  const notes = [noteFromMidi(rootMidi), noteFromMidi(rootMidi + interval.semitones)];
  const answer = { value: String(interval.semitones), label: interval.name };
  const candidates = INTERVALS.filter((item) => item.semitones !== interval.semitones).map((item) => ({
    value: String(item.semitones),
    label: item.name
  }));
  return {
    type: 'intervals',
    answer: answer.value,
    options: optionList(answer, candidates, random),
    data: { notes, interval, harmonic, rootLabel: formatNote(notes[0], noteSystem, true) }
  };
}

export function getChordQuality(qualityId) {
  return CHORD_QUALITIES.find((quality) => quality.id === qualityId) || CHORD_QUALITIES[0];
}

export function getChordNotes(rootPitchClass, qualityId, octave = 4) {
  if (!Number.isInteger(rootPitchClass) || rootPitchClass < 0 || rootPitchClass > 11) {
    throw new RangeError('Root pitch class must be between 0 and 11.');
  }
  const quality = getChordQuality(qualityId);
  const rootMidi = (octave + 1) * 12 + rootPitchClass;
  return quality.intervals.map((interval) => noteFromMidi(rootMidi + interval));
}

export function chordLabel(rootPitchClass, qualityId, noteSystem = 'de') {
  const quality = getChordQuality(qualityId);
  const root = formatMidi(60 + rootPitchClass, noteSystem);
  return `${root}${quality.suffix}`;
}

export function chordLongLabel(rootPitchClass, qualityId, noteSystem = 'de') {
  const quality = getChordQuality(qualityId);
  const root = formatMidi(60 + rootPitchClass, noteSystem);
  return `${root} ${quality.name}`;
}

export function generateChordQuestion({ noteSystem = 'de', level = 'basic', random = Math.random, targetRoot = null, targetQuality = null } = {}) {
  const available = CHORD_QUALITIES.filter((quality) => level === 'all' || quality.level === 'basic');
  const targetedQuality = targetQuality === null ? null : available.find((item) => item.id === targetQuality);
  if (targetQuality !== null && !targetedQuality) throw new RangeError('Target chord quality is not available.');
  const quality = targetedQuality || available[Math.floor(random() * available.length)];
  const rootPitchClass = targetRoot ?? Math.floor(random() * 12);
  if (!Number.isInteger(rootPitchClass) || rootPitchClass < 0 || rootPitchClass > 11) {
    throw new RangeError('Invalid target chord root.');
  }
  const answer = { value: chordLabel(rootPitchClass, quality.id, noteSystem), label: chordLongLabel(rootPitchClass, quality.id, noteSystem) };
  const candidates = [];
  for (const candidateQuality of available) {
    for (let root = 0; root < 12; root += 1) {
      if (root === rootPitchClass && candidateQuality.id === quality.id) continue;
      candidates.push({
        value: chordLabel(root, candidateQuality.id, noteSystem),
        label: chordLongLabel(root, candidateQuality.id, noteSystem)
      });
    }
  }
  return {
    type: 'chords',
    answer: answer.value,
    options: optionList(answer, candidates, random),
    data: {
      notes: getChordNotes(rootPitchClass, quality.id),
      rootPitchClass,
      qualityId: quality.id,
      label: answer.label
    }
  };
}

export function generateChordBuildQuestion({ noteSystem = 'de', level = 'basic', random = Math.random, targetRoot = null, targetQuality = null } = {}) {
  const available = CHORD_QUALITIES.filter((quality) => level === 'all' || quality.level === 'basic');
  const targetedQuality = targetQuality === null ? null : available.find((item) => item.id === targetQuality);
  if (targetQuality !== null && !targetedQuality) throw new RangeError('Target chord quality is not available.');
  const quality = targetedQuality || available[Math.floor(random() * available.length)];
  const rootPitchClass = targetRoot ?? Math.floor(random() * 12);
  if (!Number.isInteger(rootPitchClass) || rootPitchClass < 0 || rootPitchClass > 11) {
    throw new RangeError('Invalid target chord root.');
  }
  return {
    rootPitchClass,
    qualityId: quality.id,
    notes: getChordNotes(rootPitchClass, quality.id),
    label: chordLongLabel(rootPitchClass, quality.id, noteSystem),
    symbol: chordLabel(rootPitchClass, quality.id, noteSystem)
  };
}

export function getRhythmPattern(patternId) {
  return RHYTHM_PATTERNS.find((pattern) => pattern.id === patternId) || RHYTHM_PATTERNS[0];
}

export function rhythmDuration(pattern) {
  return pattern.events.reduce((total, event) => total + event.duration, 0);
}

export function generateRhythmQuestion({ level = 'basic', random = Math.random, targetPatternId = null } = {}) {
  const available = RHYTHM_PATTERNS.filter((pattern) => level === 'all' || pattern.level === 'basic');
  const targetedPattern = targetPatternId === null ? null : available.find((item) => item.id === targetPatternId);
  if (targetPatternId !== null && !targetedPattern) throw new RangeError('Target rhythm pattern is not available.');
  const pattern = targetedPattern || available[Math.floor(random() * available.length)];
  const answer = { value: pattern.id, label: pattern.name };
  const candidates = available.filter((item) => item.id !== pattern.id).map((item) => ({
    value: item.id,
    label: item.name
  }));
  return {
    type: 'rhythm',
    answer: answer.value,
    options: optionList(answer, candidates, random),
    data: { patternId: pattern.id, label: pattern.name }
  };
}

export function accuracy(correct, total) {
  return total ? Math.round((correct / total) * 100) : 0;
}
