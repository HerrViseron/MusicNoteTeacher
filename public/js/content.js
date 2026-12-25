import {
  formatMidi,
  formatNote,
  getChordQuality,
  getRhythmPattern
} from './music.js';
import { describeStaffPosition } from './staff.js';

export function getLearningGuide(module, noteSystem = 'de') {
  const naturalB = formatMidi(71, noteSystem);
  const trebleLines = [64, 67, 71, 74, 77].map((midi) => formatMidi(midi, noteSystem)).join(' – ');
  const bassLines = [43, 47, 50, 53, 57].map((midi) => formatMidi(midi, noteSystem)).join(' – ');
  const guides = {
    notes: {
      title: 'Das solltest du für Noten wissen',
      summary: 'Notenschlüssel, Linien und Versetzungszeichen in drei Schritten.',
      steps: [
        'Bestimme zuerst den Notenschlüssel: 𝄞 Violin oder 𝄢 Bass.',
        'Zähle von einer bekannten Linie aus in Linien und Zwischenräumen zum Notenkopf.',
        'Lies ein ♭ oder ♯ und kontrolliere die Note anschließend auf dem Klavier.'
      ],
      memory: `Violinlinien von unten: ${trebleLines}. Basslinien: ${bassLines}.`,
      details: [
        { term: 'Linien und Zwischenräume', text: 'Jede weitere Position ist ein Buchstabenschritt. Hilfslinien erweitern das System, ohne seine Logik zu verändern.' },
        { term: 'Halbtöne', text: `E–F und ${naturalB}–C liegen direkt nebeneinander. Bei den anderen benachbarten Stammtönen liegt meist eine schwarze Taste dazwischen.` },
        { term: 'Deutsche und internationale Namen', text: noteSystem === 'de' ? 'H entspricht international B. Das deutsche B entspricht international B♭.' : 'B♭ heißt im deutschen System B. Das internationale B heißt dort H.' }
      ]
    },
    intervals: {
      title: 'Das solltest du für Intervalle wissen',
      summary: 'Erst die Stufen zählen, dann die Halbtöne bestimmen.',
      steps: [
        'Benenne den unteren Ton als Ausgangspunkt.',
        'Zähle die Buchstabenschritte bis zum oberen Ton; daraus ergibt sich die Intervallnummer.',
        'Prüfe mit den Halbtönen, ob die Bezeichnung klein, groß oder rein passt.'
      ],
      memory: 'Kleine Terz 3 · große Terz 4 · Quarte 5 · Tritonus 6 · Quinte 7 · Oktave 12 Halbtöne.',
      details: [
        { term: 'Melodisch und harmonisch', text: 'Nacheinander klingt ein Intervall melodisch, gleichzeitig harmonisch. Die Halbtondistanz bleibt gleich.' },
        { term: 'Nummer und Qualität', text: 'Sekunde, Terz und Quinte beschreiben nicht allein den Abstand. Erst die Halbtöne unterscheiden beispielsweise kleine und große Terz.' },
        { term: 'Gute Höranker', text: 'Verknüpfe Intervalle mit bekannten Melodien oder Klängen. Die Quinte wirkt offen, der Tritonus besonders gespannt.' }
      ]
    },
    chords: {
      title: 'Das solltest du für Akkorde wissen',
      summary: 'Grundton, Formel und Klang der Terz sicher unterscheiden.',
      steps: [
        'Identifiziere den tiefsten Ton als möglichen Grundton.',
        'Vergleiche die Abstände mit der Akkordformel statt einzelner Töne auswendig zu lernen.',
        'Achte beim Hören besonders auf die Terz und bei Septakkorden auf den oberen Abschluss.'
      ],
      memory: 'Dur = 0 · 4 · 7  |  Moll = 0 · 3 · 7  |  Dominantseptakkord = 0 · 4 · 7 · 10 Halbtöne.',
      details: [
        { term: 'Die Terz entscheidet', text: 'Vier Halbtöne über dem Grundton ergeben mit der Quinte Dur; drei Halbtöne ergeben Moll.' },
        { term: 'Umlagerungen', text: 'Ein Akkord bleibt derselbe, wenn seine Töne in anderer Reihenfolge oder Oktave erscheinen. Beim Bauen zählen die Tonklassen.' },
        { term: 'Sus und Septakkorde', text: 'Sus ersetzt die Terz durch eine Sekunde oder Quarte. Septakkorde fügen einen vierten Ton im Abstand von zehn oder elf Halbtönen hinzu.' }
      ]
    },
    rhythm: {
      title: 'Das solltest du für Rhythmus wissen',
      summary: 'Zählzeiten, Notenwerte und Pausen bewusst unterscheiden.',
      steps: [
        'Zähle den 4/4-Takt gleichmäßig als „1 – 2 – 3 – 4“.',
        'Ordne jeder Note ihre Dauer zu und lasse Pausen tatsächlich stumm.',
        'Klatsche das Pattern zunächst langsam und steigere das Tempo erst bei sicherem Gleichmaß.'
      ],
      memory: 'Ganze 4 · halbe 2 · Viertel 1 · Achtel ½ Schlag. Ein Punkt verlängert um die Hälfte.',
      details: [
        { term: 'Der 4/4-Takt', text: 'Pro Takt gibt es vier Zählzeiten. Die untere 4 sagt, dass eine Viertelnote als ein Schlag zählt.' },
        { term: 'Pausen', text: 'Eine Pause hat eine genauso bestimmte Zeitdauer wie eine Note. Sie wird mitgezählt, aber nicht gespielt.' },
        { term: 'Synkope', text: 'Bei einer Synkope beginnt ein Ton auf einem „und“ und wird über die nächste Hauptzählzeit gehalten. Dadurch verschiebt sich die Betonung.' }
      ]
    }
  };
  if (!guides[module]) throw new RangeError(`Unknown learning module: ${module}`);
  return guides[module];
}

export function explainQuestion(module, question, noteSystem = 'de') {
  const data = question.data || question;
  if (module === 'notes') {
    const note = data.note;
    const name = formatNote(note, noteSystem, true);
    const referenceMidi = data.clef === 'bass' ? 43 : 64;
    const reference = formatMidi(referenceMidi, noteSystem, true);
    const clef = data.clef === 'bass' ? 'Bassschlüssel' : 'Violinschlüssel';
    let explanation = `Im ${clef} ist ${reference} die unterste Linie. Von dort zählst du bis ${name}; die Note liegt ${describeStaffPosition(note, data.clef)}.`;
    if (note.accidental === -1) explanation += ' Das ♭ erniedrigt den Stammton um einen Halbton.';
    if (note.accidental === 1) explanation += ' Das ♯ erhöht den Stammton um einen Halbton.';
    return explanation;
  }

  if (module === 'intervals') {
    const [bottom, top] = data.notes;
    const bottomName = formatNote(bottom, noteSystem, true);
    const topName = formatNote(top, noteSystem, true);
    return `${data.interval.name}: Von ${bottomName} bis ${topName} sind es ${data.interval.semitones} Halbtöne. ${data.interval.description} Die Nummer zählt Buchstabenschritte, die Halbtöne bestimmen die genaue Bezeichnung.`;
  }

  if (module === 'chords') {
    const quality = getChordQuality(data.qualityId);
    const names = data.notes.map((note) => formatNote(note, noteSystem, true)).join(' · ');
    return `${names} ergeben ${data.label}. Die Formel ${quality.formula} entspricht ${quality.intervals.join(' · ')} Halbtönen ab dem Grundton. ${quality.description}`;
  }

  if (module === 'rhythm') {
    const pattern = getRhythmPattern(data.patternId);
    const labels = { 0.5: 'Achtel', 1: 'Viertel', 1.5: 'punktiertes Viertel', 2: 'halbe Note', 4: 'ganze Note' };
    const sequence = pattern.events.map((event) => {
      const value = labels[event.duration] || event.duration;
      return event.rest ? `${value} (Pause)` : `${value}`;
    }).join(' · ');
    return `Das Pattern besteht aus ${sequence}. ${pattern.description} Zähle dabei gleichmäßig „1 – 2 – 3 – 4“.`;
  }

  throw new RangeError(`Unknown learning module: ${module}`);
}
