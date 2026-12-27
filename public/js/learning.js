import {
  CHORD_QUALITIES,
  INTERVALS,
  NOTE_RANGES,
  RHYTHM_PATTERNS,
  noteFromMidi
} from './music.js';

export function getSkillCatalog(module, settings = {}) {
  if (module === 'notes') {
    const clef = settings.noteClef || 'treble';
    const range = settings.noteRange || 'staff';
    const limits = NOTE_RANGES[clef][range];
    const catalog = [];
    for (let midi = limits.min; midi <= limits.max; midi += 1) {
      if (settings.noteAccidentals === false && noteFromMidi(midi).accidental !== 0) continue;
      catalog.push({
        id: `notes:${clef}:${midi}`,
        params: { targetMidi: midi }
      });
    }
    return catalog;
  }

  if (module === 'intervals') {
    return INTERVALS.map((interval) => ({
      id: `intervals:${interval.semitones}`,
      params: { targetSemitones: interval.semitones }
    }));
  }

  if (module === 'chords') {
    const qualities = CHORD_QUALITIES.filter((quality) => settings.chordLevel === 'all' || quality.level === 'basic');
    const catalog = [];
    for (const quality of qualities) {
      for (let root = 0; root < 12; root += 1) {
        catalog.push({
          id: `chords:${root}:${quality.id}`,
          params: { targetRoot: root, targetQuality: quality.id }
        });
      }
    }
    return catalog;
  }

  if (module === 'rhythm') {
    return RHYTHM_PATTERNS
      .filter((pattern) => settings.rhythmLevel === 'all' || pattern.level === 'basic')
      .map((pattern) => ({
        id: `rhythm:${pattern.id}`,
        params: { targetPatternId: pattern.id }
      }));
  }

  throw new RangeError(`Unknown learning module: ${module}`);
}

export function getSkillWeight(entry, item, recentIds = [], now = Date.now()) {
  const recentIndex = recentIds.lastIndexOf(entry.id);
  if (!item || !item.seen) return recentIndex >= 0 ? 0.5 : 12;

  const hitRate = Math.min(1, Math.max(0, item.correct / item.seen));
  const isDue = !Number.isFinite(item.dueAt) || now >= item.dueAt;
  let weight = isDue ? 4 + 8 * (1 - hitRate) : 0.35;
  if (item.lastResult === false) weight += 3;

  if (recentIndex >= 0) {
    const distance = recentIds.length - recentIndex;
    const recencyFactors = [0.04, 0.1, 0.25, 0.5];
    weight *= recencyFactors[distance - 1] || 1;
  }
  return Math.max(0.01, weight);
}

export function selectSkill(catalog, items = {}, recentIds = [], random = Math.random, now = Date.now()) {
  if (!catalog.length) throw new RangeError('Cannot select from an empty skill catalog.');
  const lastId = recentIds[recentIds.length - 1];
  const eligible = catalog.length > 1 ? catalog.filter((entry) => entry.id !== lastId) : catalog;
  const weights = eligible.map((entry) => getSkillWeight(entry, items[entry.id], recentIds, now));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let ticket = random() * total;

  for (let index = 0; index < eligible.length; index += 1) {
    ticket -= weights[index];
    if (ticket < 0) return eligible[index];
  }
  return eligible[eligible.length - 1];
}
