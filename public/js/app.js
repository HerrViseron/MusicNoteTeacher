import {
  CHORD_QUALITIES,
  INTERVALS,
  NOTE_RANGES,
  RHYTHM_PATTERNS,
  accuracy,
  chordLabel,
  chordLongLabel,
  formatMidi,
  formatNote,
  generateChordBuildQuestion,
  generateChordQuestion,
  generateIntervalQuestion,
  generateNoteQuestion,
  generateRhythmQuestion,
  getChordNotes,
  getChordQuality,
  getRhythmPattern,
  midiToFrequency,
  noteFromMidi,
  rhythmDuration
} from './music.js';
import { renderPiano } from './piano.js';
import { describeStaffPosition, renderStaff } from './staff.js';
import { getSkillCatalog, selectSkill } from './learning.js';
import { explainQuestion, getLearningGuide } from './content.js';
import { countPositionLabel, rhythmSymbol, updateCountDisplay } from './rhythm-view.js';
import { AudioEngine } from './audio.js';
import { createProgressBackup, parseProgressBackup } from './backup.js';
import {
  dayKey,
  loadProgress,
  recordAnswer,
  recordLearningResult,
  resetProgress,
  saveProgress,
  todayCount
} from './storage.js';

const SESSION_LENGTH = 10;
const app = document.querySelector('#app');
const settingsDialog = document.querySelector('#settings-dialog');
const settingsForm = document.querySelector('#settings-form');
const audio = new AudioEngine();
const routes = new Set(['overview', 'notes', 'intervals', 'chords', 'rhythm', 'library']);
const moduleMeta = {
  notes: { title: 'Noten', icon: '♩', description: 'Noten lesen, Tasten finden und Tonhöhen sicher erkennen.' },
  intervals: { title: 'Intervalle', icon: '↔', description: 'Abstände zwischen Tönen sehen und hören lernen.' },
  chords: { title: 'Akkorde', icon: '≋', description: 'Dur, Moll und weitere Klänge erkennen und selbst bauen.' },
  rhythm: { title: 'Rhythmus', icon: '♬', description: 'Notenwerte hören, Pattern erkennen und im Takt bleiben.' }
};

let progress = loadProgress();
let currentRoute = readRoute();
let toastTimer = null;
let rhythmTimer = null;
let rhythmRun = 0;
const modes = { notes: 'learn', intervals: 'learn', chords: 'learn', rhythm: 'learn' };
const learn = {
  noteMidi: 60,
  noteClef: 'treble',
  noteAccidentals: true,
  intervalSemitones: 7,
  intervalHarmonic: false,
  chordRoot: 0,
  chordQuality: 'major',
  rhythmId: 'quarters',
  bpm: 96,
  rhythmPlaying: false
};
const practice = {
  noteClef: 'treble',
  noteRange: 'staff',
  noteAccidentals: true,
  intervalHarmonic: false,
  intervalLevel: 'easy',
  chordLevel: 'basic',
  rhythmLevel: 'basic'
};
const sessions = {
  notes: createSession(),
  intervals: createSession(),
  chords: createSession(),
  rhythm: createSession()
};
const chordBuildRecent = [];
let chordBuild = newChordBuild();

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);
}

function icon(name) {
  const icons = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
    restart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7m-1 4v-7h7"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12-1c1.3 1.1 2 2.4 2 4s-.7 2.9-2 4m2.5-10.5c2 1.8 3 3.8 3 6.5s-1 4.7-3 6.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
  };
  return icons[name] || '';
}

function readRoute() {
  const route = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return routes.has(route) ? route : 'overview';
}

function createSession() {
  return {
    question: null,
    answered: false,
    selected: null,
    correct: 0,
    total: 0,
    streak: 0,
    bestStreak: 0,
    complete: false,
    recentSkills: []
  };
}

function newChordBuild(previous = null) {
  const selected = selectSkill(
    getSkillCatalog('chords', practice),
    progress.learning.items,
    chordBuildRecent
  );
  chordBuildRecent.push(selected.id);
  if (chordBuildRecent.length > 6) chordBuildRecent.shift();
  const question = generateChordBuildQuestion({
    noteSystem: progress.settings.noteSystem,
    level: practice.chordLevel,
    ...selected.params
  });
  return {
    ...question,
    skillId: selected.id,
    explanation: explainQuestion('chords', question, progress.settings.noteSystem),
    selected: new Set(),
    checked: false,
    correct: false,
    recorded: false,
    streak: previous?.streak || 0,
    total: previous?.total || 0,
    correctCount: previous?.correctCount || 0
  };
}

function resolvedTheme() {
  if (progress.settings.theme !== 'system') return progress.settings.theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applySettings() {
  document.documentElement.dataset.theme = resolvedTheme();
}

function updateChrome() {
  document.querySelectorAll('.main-nav a[data-route], .library-link[data-route]').forEach((link) => {
    const active = link.dataset.route === currentRoute;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('#streak-value').textContent = progress.stats.currentStreak;
  const soundButton = document.querySelector('#sound-button');
  soundButton.classList.toggle('is-muted', !progress.settings.sound);
  soundButton.setAttribute('aria-label', progress.settings.sound ? 'Ton ausschalten' : 'Ton einschalten');
  soundButton.innerHTML = progress.settings.sound
    ? icon('sound')
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12 1 5 5m0-5-5 5"/></svg>';
}

function render() {
  applySettings();
  const templates = {
    overview: renderOverview,
    notes: renderNotes,
    intervals: renderIntervals,
    chords: renderChords,
    rhythm: renderRhythm,
    library: renderLibrary
  };
  app.innerHTML = templates[currentRoute]();
  updateChrome();
}

function navigate(route) {
  if (route === currentRoute) {
    render();
    return;
  }
  window.location.hash = `/${route}`;
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

function exportProgress() {
  try {
    const blob = new Blob([createProgressBackup(progress)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `music-note-teacher-progress-${dayKey()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    showToast('Fortschritt als JSON-Datei exportiert.');
  } catch (error) {
    showToast(`Export nicht möglich: ${error.message}`);
  }
}

async function importProgressFile(file) {
  try {
    const imported = parseProgressBackup(await file.text());
    if (!window.confirm('Möchtest du den aktuellen Fortschritt und die Einstellungen durch den Inhalt dieser Datei ersetzen?')) return;
    if (!saveProgress(imported)) throw new Error('Der importierte Fortschritt konnte nicht gespeichert werden.');
    stopRhythm();
    progress = imported;
    Object.keys(sessions).forEach(resetSession);
    chordBuild = newChordBuild();
    closeSettings();
    render();
    showToast('Fortschritt erfolgreich importiert.');
  } catch (error) {
    showToast(error.message || 'Der Fortschritt konnte nicht importiert werden.');
  }
}

function pageHeader(eyebrow, title, description, actions = '') {
  return `<header class="page-header">
    <div><span class="eyebrow">${escapeHtml(eyebrow)}</span><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ''}
  </header>`;
}

function modeSwitch(module) {
  const definitions = {
    notes: [['learn', 'Entdecken'], ['practice', 'Training']],
    intervals: [['learn', 'Entdecken'], ['practice', 'Training']],
    chords: [['learn', 'Entdecken'], ['practice', 'Erkennen'], ['build', 'Akkord bauen']],
    rhythm: [['learn', 'Üben & Metronom'], ['practice', 'Erkennen']]
  };
  return `<div class="mode-switch" role="group" aria-label="Modus wählen">
    ${definitions[module].map(([mode, label]) => `<button type="button" data-action="set-mode" data-module="${module}" data-mode="${mode}" class="${modes[module] === mode ? 'is-active' : ''}" aria-pressed="${modes[module] === mode}">${label}</button>`).join('')}
  </div>`;
}

function renderGuide(module, open = false) {
  const guide = getLearningGuide(module, progress.settings.noteSystem);
  return `<details class="card learning-guide" ${open ? 'open' : ''}>
    <summary><span class="guide-summary-copy"><span class="eyebrow">GUT VORBEREITET</span><strong>${escapeHtml(guide.title)}</strong><small>${escapeHtml(guide.summary)}</small></span><span class="guide-toggle" aria-hidden="true"></span></summary>
    <div class="guide-content">
      <ol class="guide-steps">${guide.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
      <p class="guide-memory"><strong>Merksatz</strong>${escapeHtml(guide.memory)}</p>
      <details class="guide-more"><summary>Fachbegriffe &amp; Hintergründe</summary><dl>${guide.details.map((detail) => `<div><dt>${escapeHtml(detail.term)}</dt><dd>${escapeHtml(detail.text)}</dd></div>`).join('')}</dl></details>
    </div>
  </details>`;
}

function recommendedModule() {
  const unpracticed = Object.keys(moduleMeta).find((id) => progress.modules[id].total === 0);
  if (unpracticed) return unpracticed;
  return [...Object.keys(moduleMeta)].sort((a, b) => {
    const accuracyA = accuracy(progress.modules[a].correct, progress.modules[a].total);
    const accuracyB = accuracy(progress.modules[b].correct, progress.modules[b].total);
    return accuracyA - accuracyB;
  })[0];
}

function renderOverview() {
  const count = todayCount(progress);
  const goal = progress.settings.dailyGoal;
  const percent = Math.min(100, Math.round((count / goal) * 100));
  const totalAccuracy = accuracy(progress.stats.correct, progress.stats.total);
  const recommendation = recommendedModule();
  const firstSteps = progress.stats.total === 0;
  const heroTitle = firstSteps ? 'Starte mit einer einzelnen Note.' : 'Dein nächster kleiner Schritt.';
  const heroCopy = firstSteps
    ? 'Kein Vorwissen nötig. Entdecke das Klavier, höre Töne und mache danach deine erste kurze Trainingsrunde.'
    : `${moduleMeta[recommendation].title} ist gerade dein bester nächster Schritt. Zehn Fragen dauern nur wenige Minuten.`;

  return `${pageHeader('SCHÖN, DASS DU DA BIST', 'Musik verstehen. Schritt für Schritt.', 'Ein ruhiger Lernraum für Noten, Gehör und Rhythmus – ganz ohne Konto und Ablenkung.', `<a class="button secondary" href="#/library">${icon('arrow')} Lernbibliothek</a>`)}
    <div class="hero-grid">
      <section class="card hero-card">
        <span class="eyebrow">${firstSteps ? 'DEIN START' : 'EMPFOHLEN FÜR DICH'}</span>
        <h2>${escapeHtml(heroTitle)}</h2>
        <p>${escapeHtml(heroCopy)}</p>
        <button class="button primary" type="button" data-action="navigate" data-route="${recommendation}">${firstSteps ? 'Erste Note entdecken' : `${escapeHtml(moduleMeta[recommendation].title)} üben`} ${icon('arrow')}</button>
      </section>
      <section class="card daily-card" aria-label="Tagesziel">
        <div class="progress-ring" style="--progress:${percent * 3.6}deg">
          <div class="progress-ring-content"><strong>${percent}%</strong><span>${count} von ${goal}</span></div>
        </div>
        <h3>${percent >= 100 ? 'Tagesziel erreicht!' : 'Dein Tagesziel'}</h3>
        <p>${percent >= 100 ? 'Starke Runde. Du kannst jederzeit weitermachen.' : `Noch ${Math.max(0, goal - count)} Antworten bis zu deinem Tagesziel.`}</p>
      </section>
    </div>

    <div class="section-heading"><h2>Deine Lernbereiche</h2><span>Jeweils ca. 3–5 Minuten</span></div>
    <div class="module-grid">
      ${Object.entries(moduleMeta).map(([id, meta]) => {
        const stats = progress.modules[id];
        const value = accuracy(stats.correct, stats.total);
        return `<article class="card module-card">
          <div class="module-icon" aria-hidden="true">${meta.icon}</div>
          <h3>${meta.title}</h3>
          <p>${meta.description}</p>
          <div class="mini-progress" aria-label="${value}% richtige Antworten"><span style="width:${value}%"></span></div>
          <div class="module-card-footer"><span>${stats.total ? `${value}% richtig · ${stats.total} Antworten` : 'Noch nicht gestartet'}</span><button class="text-button" type="button" data-action="navigate" data-route="${id}" aria-label="${meta.title} öffnen">Öffnen →</button></div>
        </article>`;
      }).join('')}
    </div>

    <div class="stats-row">
      <div class="card stat-card"><span class="stat-icon" aria-hidden="true">✓</span><div><strong>${progress.stats.total}</strong><span>Antworten insgesamt</span></div></div>
      <div class="card stat-card"><span class="stat-icon" aria-hidden="true">◎</span><div><strong>${totalAccuracy}%</strong><span>Trefferquote</span></div></div>
      <div class="card stat-card"><span class="stat-icon" aria-hidden="true">↗</span><div><strong>${progress.stats.longestStreak}</strong><span>beste Serie in Tagen</span></div></div>
    </div>

    ${firstSteps ? `<section class="card getting-started">
      <div class="step-item"><span class="step-number">1</span><div><strong>Entdecken</strong><p>Klicke auf Klaviertasten und sieh die Note im Notensystem.</p></div></div>
      <div class="step-item"><span class="step-number">2</span><div><strong>Hinhören</strong><p>Schalte den Ton ein und verbinde Schreibweise mit Klang.</p></div></div>
      <div class="step-item"><span class="step-number">3</span><div><strong>Kurze Runden üben</strong><p>Zehn Fragen mit direktem Feedback festigen das Neue.</p></div></div>
    </section>` : `<div class="section-heading"><h2>Unsicher bei einem Begriff?</h2><a href="#/library">Alles in der Lernbibliothek nachlesen →</a></div>`}
  `;
}

function renderNotes() {
  return `${pageHeader('TONHÖHEN & NOTENSCHRIFT', 'Noten', 'Sieh eine Note, finde sie auf dem Klavier und verbinde beides mit ihrem Klang.')}
    ${modeSwitch('notes')}
    ${modes.notes === 'learn' ? renderNoteLearning() : renderQuiz('notes')}`;
}

function renderNoteLearning() {
  const start = learn.noteClef === 'bass' ? 36 : 60;
  const end = start + 24;
  if (learn.noteMidi < start || learn.noteMidi > end) learn.noteMidi = learn.noteClef === 'bass' ? 48 : 60;
  const note = noteFromMidi(learn.noteMidi);
  const name = formatNote(note, progress.settings.noteSystem, true);
  return `<div class="learning-layout">
    <section class="card learning-main">
      <div class="staff-panel">${renderStaff([note], { clef: learn.noteClef, noteSystem: progress.settings.noteSystem, showNames: true, label: `Note ${name}` })}</div>
      <div class="note-readout">
        <div><span class="eyebrow">DEINE NOTE</span><h2>${escapeHtml(name)}</h2><p>Sie liegt ${describeStaffPosition(note, learn.noteClef)} · MIDI ${note.midi}</p></div>
        <div class="note-frequency">${midiToFrequency(note.midi).toFixed(1)} Hz<span>Frequenz</span></div>
      </div>
      <div class="question-tools">
        <button class="button primary" type="button" data-action="play-note">${icon('play')} Ton anhören</button>
        <button class="button secondary" type="button" data-action="random-note">${icon('restart')} Zufallsnote</button>
      </div>
      ${renderPiano(start, end, { selected: [note.midi], noteSystem: progress.settings.noteSystem, label: 'Klavier zur Notenerkundung' })}
      <p class="piano-help muted">Klicke oder tippe auf eine Taste. Auf kleinen Bildschirmen kannst du das Klavier horizontal verschieben.</p>
    </section>
    <aside class="learning-sidebar">
      <section class="card settings-card">
        <h3>Notenschlüssel</h3>
        <div class="segmented-control" role="group" aria-label="Notenschlüssel">
          <button type="button" data-action="learn-clef" data-clef="treble" class="${learn.noteClef === 'treble' ? 'is-active' : ''}">𝄞 Violin</button>
          <button type="button" data-action="learn-clef" data-clef="bass" class="${learn.noteClef === 'bass' ? 'is-active' : ''}">𝄢 Bass</button>
        </div>
        <p class="small-copy muted mt-0">Der Violinschlüssel wird oft für hohe Instrumente und die rechte Hand am Klavier verwendet. Der Bassschlüssel für tiefe Lagen.</p>
        <label class="check-field"><input id="learn-accidentals" type="checkbox" ${learn.noteAccidentals ? 'checked' : ''}> Versetzungszeichen bei Zufallsnoten</label>
      </section>
      ${renderGuide('notes', true)}
      <button class="button soft" type="button" data-action="set-mode" data-module="notes" data-mode="practice">Jetzt Noten trainieren ${icon('arrow')}</button>
    </aside>
  </div>`;
}

function renderIntervals() {
  return `${pageHeader('ABSTÄNDE ZWISCHEN TÖNEN', 'Intervalle', 'Ein Intervall beschreibt den Abstand zweier Töne – sichtbar im Notensystem und hörbar als Klangfarbe.')}
    ${modeSwitch('intervals')}
    ${modes.intervals === 'learn' ? renderIntervalLearning() : renderQuiz('intervals')}`;
}

function renderIntervalLearning() {
  const interval = INTERVALS.find((item) => item.semitones === learn.intervalSemitones) || INTERVALS[7];
  const notes = [noteFromMidi(60), noteFromMidi(60 + interval.semitones)];
  return `<div class="interval-layout">
    <section class="card learning-main">
      <div class="staff-panel">${renderStaff(notes, { harmonic: learn.intervalHarmonic, noteSystem: progress.settings.noteSystem, label: interval.name })}</div>
      <div class="note-readout"><div><span class="eyebrow">AKTUELLES INTERVALL</span><h2>${escapeHtml(interval.name)}</h2><p>${escapeHtml(interval.description)}</p></div><div class="note-frequency">${interval.semitones}<span>Halbtöne</span></div></div>
      <div class="question-tools">
        <button class="button primary" type="button" data-action="play-interval" data-harmonic="false">${icon('play')} Nacheinander</button>
        <button class="button secondary" type="button" data-action="play-interval" data-harmonic="true">${icon('sound')} Zusammen</button>
      </div>
      ${renderPiano(60, 84, { selected: notes.map((note) => note.midi), noteSystem: progress.settings.noteSystem, label: 'Klavier mit Intervall' })}
    </section>
    <aside class="learning-sidebar">
      <section class="card settings-card">
        <h3>Intervalle auswählen</h3>
        <div class="interval-list">
          ${INTERVALS.map((item) => `<button type="button" class="interval-item ${item.semitones === interval.semitones ? 'is-active' : ''}" data-action="select-interval" data-semitones="${item.semitones}">
            <span class="interval-number">${item.short}</span><span><strong>${item.name}</strong><small>Beispiel ab C4</small></span><span class="interval-semitones">${item.semitones} HT</span>
          </button>`).join('')}
        </div>
      </section>
      ${renderGuide('intervals', true)}
    </aside>
  </div>`;
}

function renderChords() {
  return `${pageHeader('MEHRERE TÖNE, EIN KLANG', 'Akkorde', 'Baue Dreiklänge und Septakkorde, erkenne ihren Klang und verstehe die Formel dahinter.')}
    ${modeSwitch('chords')}
    ${modes.chords === 'learn' ? renderChordLearning() : modes.chords === 'build' ? renderChordBuilder() : renderQuiz('chords')}`;
}

function renderChordLearning() {
  const quality = getChordQuality(learn.chordQuality);
  const notes = getChordNotes(learn.chordRoot, quality.id);
  const symbol = chordLabel(learn.chordRoot, quality.id, progress.settings.noteSystem);
  return `<div class="learning-layout">
    <section class="card learning-main">
      <div class="staff-panel">${renderStaff(notes, { harmonic: true, noteSystem: progress.settings.noteSystem, label: chordLongLabel(learn.chordRoot, quality.id, progress.settings.noteSystem) })}</div>
      <div class="note-readout"><div><span class="eyebrow">${escapeHtml(quality.name).toUpperCase()}</span><div class="chord-symbol">${escapeHtml(symbol)}</div><p>${escapeHtml(quality.description)}</p></div><span class="chord-formula">${quality.formula}</span></div>
      <div class="question-tools"><button class="button primary" type="button" data-action="play-chord">${icon('play')} Akkord anhören</button><button class="button secondary" type="button" data-action="set-mode" data-module="chords" data-mode="build">Selbst bauen ${icon('arrow')}</button></div>
      ${renderPiano(60, 84, { selected: notes.map((note) => note.midi), noteSystem: progress.settings.noteSystem, label: 'Klavier mit Akkord' })}
    </section>
    <aside class="learning-sidebar">
      <section class="card settings-card">
        <label class="field">Grundton
          <select id="chord-root">${Array.from({ length: 12 }, (_, root) => `<option value="${root}" ${root === learn.chordRoot ? 'selected' : ''}>${formatMidi(60 + root, progress.settings.noteSystem)}</option>`).join('')}</select>
        </label>
        <h3>Akkordart</h3>
        <div class="chord-quality-grid">
          ${CHORD_QUALITIES.map((item) => `<button type="button" class="chord-quality ${item.id === quality.id ? 'is-active' : ''}" data-action="select-chord-quality" data-quality="${item.id}">${escapeHtml(chordLabel(learn.chordRoot, item.id, progress.settings.noteSystem))}<span>${escapeHtml(item.name)}</span></button>`).join('')}
        </div>
      </section>
      ${renderGuide('chords', true)}
    </aside>
  </div>`;
}

function renderChordBuilder() {
  const selected = [...chordBuild.selected].sort((a, b) => a - b);
  const selectedNames = selected.map((midi) => formatMidi(midi, progress.settings.noteSystem, true)).join(' · ');
  return `<div class="learning-layout">
    <section class="card learning-main">
      <div class="build-target"><span>DIESEN AKKORD AUF DEM KLAVIER BAUEN</span><strong>${escapeHtml(chordBuild.symbol)}</strong><span>${escapeHtml(chordBuild.label)}</span></div>
      ${renderPiano(60, 84, { selected, noteSystem: progress.settings.noteSystem, label: 'Klavier zum Akkordbauen' })}
      <div class="selected-notes" aria-live="polite">${selectedNames ? `Ausgewählt: ${escapeHtml(selectedNames)}` : 'Noch keine Tasten ausgewählt.'}</div>
      ${chordBuild.checked ? `<div class="feedback ${chordBuild.correct ? 'is-correct' : 'is-wrong'}" role="status"><div><strong>${chordBuild.correct ? 'Genau richtig!' : 'Noch nicht ganz.'}</strong><span>${chordBuild.correct ? `Du hast ${escapeHtml(chordBuild.label)} korrekt gebaut.` : `Richtig wäre: ${escapeHtml(chordBuild.notes.map((note) => formatNote(note, progress.settings.noteSystem, true)).join(' · '))}`}</span></div><button class="button primary" type="button" data-action="next-chord">Nächster Akkord ${icon('arrow')}</button><div class="answer-explanation"><strong>Kurz erklärt</strong><p>${escapeHtml(chordBuild.explanation)}</p></div></div>` : `<div class="question-tools"><button class="button primary" type="button" data-action="check-chord" ${selected.length === 0 ? 'disabled' : ''}>${icon('check')} Prüfen</button><button class="button secondary" type="button" data-action="clear-chord">Auswahl löschen</button></div>`}
    </section>
    <aside class="learning-sidebar">
      <section class="card settings-card"><h3>Deine Bau-Runde</h3><div class="score-row"><span class="score-pill">${chordBuild.correctCount} / ${chordBuild.total} richtig</span><span class="score-pill">Serie: ${chordBuild.streak}</span></div><p class="small-copy muted">Wähle genau die Töne des gesuchten Akkords. Die Oktavlage darf abweichen; entscheidend sind die Tonklassen.</p></section>
      <section class="card settings-card"><label class="field">Schwierigkeit<select data-practice="chordLevel" data-module="chords"><option value="basic" ${practice.chordLevel === 'basic' ? 'selected' : ''}>Dur & Moll</option><option value="all" ${practice.chordLevel === 'all' ? 'selected' : ''}>Alle Akkordarten</option></select></label><p class="small-copy muted mb-0">Eine Änderung startet einen neuen Akkord.</p></section>
      ${renderGuide('chords', true)}
    </aside>
  </div>`;
}

function renderRhythm() {
  return `${pageHeader('ZEIT & PULS', 'Rhythmus', 'Höre Notenwerte, erkenne Pattern und übe mit einem ruhig zählenden Metronom.')}
    ${modeSwitch('rhythm')}
    ${modes.rhythm === 'learn' ? renderRhythmLearning() : renderQuiz('rhythm')}`;
}

function durationLabel(duration) {
  return ({ 0.5: '1/8', 1: '1/4', 1.5: '3/8', 2: '1/2', 4: '1/1' })[duration] || `${duration}`;
}

function renderRhythmPattern(pattern, quiz = false) {
  return `<div class="rhythm-events" aria-label="${escapeHtml(pattern.name)}">
    ${pattern.events.map((event, index) => `<div class="rhythm-event ${event.rest ? 'is-rest' : ''}" style="--duration:${event.duration}" ${quiz ? 'data-quiz-rhythm-event' : 'data-rhythm-event'}="${index}"><span class="rhythm-symbol" aria-hidden="true">${rhythmSymbol(event)}</span><small>${event.rest ? `Pause · ${durationLabel(event.duration)}` : durationLabel(event.duration)}</small></div>`).join('')}
  </div>`;
}

function renderRhythmLearning() {
  const pattern = getRhythmPattern(learn.rhythmId);
  return `<div class="learning-layout">
    <section class="card learning-main">
      <div class="rhythm-stage">
        <span class="eyebrow">1 TAKT · 4/4</span>
        <h2>${escapeHtml(pattern.name)}</h2>
        <p>${escapeHtml(pattern.description)}</p>
        ${renderRhythmPattern(pattern)}
        <div class="beat-dots" aria-label="Zählzeiten">${[1, 2, 3, 4].map((beat) => `<span class="beat-dot" data-beat="${beat - 1}">${beat}</span>`).join('')}</div>
        <div class="count-position" id="count-position">${learn.rhythmPlaying ? countPositionLabel(0) : 'Bereit · 1 – 2 – 3 – 4'}</div>
      </div>
      <div class="tempo-control"><label for="bpm">Tempo</label><output id="bpm-value" for="bpm">${learn.bpm} BPM</output><input id="bpm" type="range" min="40" max="200" step="2" value="${learn.bpm}"></div>
      <div class="question-tools"><button class="button ${learn.rhythmPlaying ? 'secondary' : 'primary'}" type="button" data-action="toggle-rhythm">${learn.rhythmPlaying ? '■ Stopp' : `${icon('play')} Pattern starten`}</button><button class="button secondary" type="button" data-action="set-mode" data-module="rhythm" data-mode="practice">Hörtraining ${icon('arrow')}</button></div>
    </section>
    <aside class="learning-sidebar">
      <section class="card settings-card"><h3>Rhythmus-Pattern</h3><div class="pattern-list">${RHYTHM_PATTERNS.map((item) => `<button type="button" class="pattern-button ${item.id === pattern.id ? 'is-active' : ''}" data-action="select-rhythm" data-pattern="${item.id}">${escapeHtml(item.name)}<small>${rhythmDuration(item)} Viertel · ${item.level === 'basic' ? 'Einstieg' : 'Fortgeschritten'}</small></button>`).join('')}</div></section>
      ${renderGuide('rhythm', true)}
    </aside>
  </div>`;
}

function generateQuestion(module) {
  const session = sessions[module];
  const selected = selectSkill(
    getSkillCatalog(module, practice),
    progress.learning.items,
    session.recentSkills
  );
  session.recentSkills.push(selected.id);
  if (session.recentSkills.length > 6) session.recentSkills.shift();

  const options = { noteSystem: progress.settings.noteSystem, random: Math.random, ...selected.params };
  let question;
  if (module === 'notes') {
    question = generateNoteQuestion({
      ...options,
      clef: practice.noteClef,
      range: practice.noteRange,
      accidentals: practice.noteAccidentals
    });
  } else if (module === 'intervals') {
    question = generateIntervalQuestion({ ...options, harmonic: practice.intervalHarmonic });
  } else if (module === 'chords') {
    question = generateChordQuestion({ ...options, level: practice.chordLevel });
  } else {
    question = generateRhythmQuestion({ ...options, level: practice.rhythmLevel });
  }
  question.skillId = selected.id;
  question.explanation = explainQuestion(module, question, progress.settings.noteSystem);
  return question;
}

function currentQuestion(module) {
  const session = sessions[module];
  if (!session.complete && !session.question) session.question = generateQuestion(module);
  return session.question;
}

function sessionHeader(module) {
  const session = sessions[module];
  return `<div class="session-top"><div><strong>${escapeHtml(moduleMeta[module].title)} · 10er-Runde</strong><br><span>${session.total} von ${SESSION_LENGTH} beantwortet</span></div><div class="score-row"><span class="score-pill">${session.correct} richtig</span><span class="score-pill">Serie ${session.streak}</span></div></div>
    <div class="session-progress" aria-label="${session.total} von ${SESSION_LENGTH} Fragen beantwortet"><span style="width:${(session.total / SESSION_LENGTH) * 100}%"></span></div>`;
}

function answerGrid(module, question) {
  const session = sessions[module];
  return `<div class="answer-grid" data-skill-id="${escapeHtml(question.skillId)}">${question.options.map((option, index) => {
    const correct = session.answered && option.value === question.answer;
    const wrong = session.answered && option.value === session.selected && option.value !== question.answer;
    return `<button type="button" class="answer-option ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''}" data-action="answer" data-module="${module}" data-index="${index}" ${session.answered ? 'disabled' : ''} aria-pressed="${session.selected === option.value}"><span class="answer-key">${index + 1}</span><span>${escapeHtml(option.label)}</span></button>`;
  }).join('')}</div>`;
}

function feedback(module, question) {
  const session = sessions[module];
  if (!session.answered) return '';
  const correctOption = question.options.find((option) => option.value === question.answer);
  const isCorrect = session.selected === question.answer;
  return `<div class="feedback ${isCorrect ? 'is-correct' : 'is-wrong'}" id="feedback" role="status" tabindex="-1">
    <div><strong>${isCorrect ? 'Richtig – gut gemacht!' : 'Noch nicht ganz.'}</strong><span>${isCorrect ? 'Diese Verbindung sitzt.' : `Richtig ist ${escapeHtml(correctOption?.label || question.answer)}.`}</span></div>
    <button class="button primary" type="button" data-action="next" data-module="${module}">${session.total >= SESSION_LENGTH ? 'Auswertung' : 'Weiter'} ${icon('arrow')}</button>
    <div class="answer-explanation"><strong>Kurz erklärt</strong><p>${escapeHtml(question.explanation)}</p></div>
  </div>`;
}

function questionTools(module) {
  const labels = { notes: 'Note anhören', intervals: 'Intervall anhören', chords: 'Akkord anhören', rhythm: 'Rhythmus anhören' };
  return `<div class="question-tools"><button class="button secondary" type="button" data-action="play-question" data-module="${module}">${icon('sound')} ${labels[module]}</button></div>`;
}

function questionBody(module, question) {
  const session = sessions[module];
  if (module === 'notes') {
    return `<div class="staff-panel">${renderStaff([question.data.note], { clef: question.data.clef, noteSystem: progress.settings.noteSystem, showNames: session.answered, label: 'Zu bestimmende Note' })}</div>
      <div class="question-heading"><h2>Welche Note siehst du?</h2><p>Wähle den passenden Namen.</p></div>
      ${questionTools(module)}${answerGrid(module, question)}${feedback(module, question)}`;
  }
  if (module === 'intervals') {
    const keyboard = practice.intervalLevel === 'easy' ? `${renderPiano(60, 84, { selected: question.data.notes.map((note) => note.midi), noteSystem: progress.settings.noteSystem, label: 'Klavier zum Abzählen des Intervalls' })}
      <p class="piano-help muted">Zähle die Tasten von links nach rechts zwischen den markierten Noten. Jede Taste entspricht einem Halbton; du kannst sie auch antippen.</p>` : '';
    return `<div class="staff-panel">${renderStaff(question.data.notes, { harmonic: question.data.harmonic, noteSystem: progress.settings.noteSystem, showNames: session.answered, label: 'Zu bestimmendes Intervall' })}</div>
      <div class="question-heading"><h2>Welches Intervall ist das?</h2><p>Ab ${escapeHtml(question.data.rootLabel)} · ${question.data.harmonic ? 'Töne zusammen' : 'Töne nacheinander'}.</p></div>
      ${questionTools(module)}${keyboard}${answerGrid(module, question)}${feedback(module, question)}`;
  }
  if (module === 'chords') {
    return `${session.answered ? `<div class="staff-panel">${renderStaff(question.data.notes, { harmonic: true, noteSystem: progress.settings.noteSystem, showNames: true, label: question.data.label })}</div>` : `<div class="build-target"><span>NUR ÜBER DAS GEHÖR</span><strong>♬</strong><span>Höre den Akkord und vergleiche Grundton und Klangart.</span></div>`}
      <div class="question-heading"><h2>Welchen Akkord hörst du?</h2><p>Grundton und Akkordart sind beide gefragt.</p></div>
      ${questionTools(module)}${answerGrid(module, question)}${feedback(module, question)}`;
  }
  const pattern = getRhythmPattern(question.data.patternId);
  return `${session.answered ? `<div class="rhythm-stage">${renderRhythmPattern(pattern, true)}<p class="small-copy mb-0">${escapeHtml(pattern.description)}</p></div>` : `<div class="build-target"><span>RHYTHMUS ERKENNEN</span><strong>♬</strong><span>Höre einen Takt in 4/4 und wähle das passende Pattern.</span></div>`}
    <div class="question-heading"><h2>Welchen Rhythmus hörst du?</h2><p>Achte auf Gleichmaß, Pausen und punktierte Werte.</p></div>
    ${questionTools(module)}${answerGrid(module, question)}${feedback(module, question)}`;
}

function renderSummary(module) {
  const session = sessions[module];
  const value = accuracy(session.correct, session.total);
  const message = value >= 90 ? 'Sehr sicher – die Verbindungen sitzen bereits gut.' : value >= 70 ? 'Gute Runde. Wiederhole sie später für noch mehr Sicherheit.' : 'Jede Runde hilft. Sieh dir den Entdecken-Modus an und versuche es danach erneut.';
  return `<section class="summary"><div class="summary-icon" aria-hidden="true">✓</div><span class="eyebrow">RUNDE GESCHAFFT</span><h2>${session.correct} von ${session.total} richtig</h2><div class="summary-score">${value}%</div><p>${message}</p><div class="summary-actions"><button class="button primary" type="button" data-action="restart" data-module="${module}">${icon('restart')} Neue Runde</button><button class="button secondary" type="button" data-action="set-mode" data-module="${module}" data-mode="learn">Noch einmal entdecken</button><button class="button ghost" type="button" data-action="navigate" data-route="overview">Zur Übersicht</button></div></section>`;
}

function renderQuiz(module) {
  const session = sessions[module];
  return `<div class="practice-layout">
    <section class="card quiz-card">${sessionHeader(module)}${session.complete ? renderSummary(module) : questionBody(module, currentQuestion(module))}</section>
    <aside class="session-settings">${renderGuide(module)}${renderPracticeSettings(module)}<section class="card tip-card adaptive-card"><h3>Adaptiv für dich</h3><p>Neue und schwierige Karten erscheinen häufiger. Nach einer richtigen Antwort wächst der Wiederholungsabstand; die letzte Karte kommt innerhalb einer Runde nicht direkt wieder. Mit den Tasten 1–4 antwortest du, mit Enter gehst du weiter.</p></section></aside>
  </div>`;
}

function renderPracticeSettings(module) {
  if (module === 'notes') {
    return `<section class="card settings-card"><h3>Training einstellen</h3>
      <label class="field">Notenschlüssel<select data-practice="noteClef" data-module="notes"><option value="treble" ${practice.noteClef === 'treble' ? 'selected' : ''}>𝄞 Violinschlüssel</option><option value="bass" ${practice.noteClef === 'bass' ? 'selected' : ''}>𝄢 Bassschlüssel</option></select></label>
      <label class="field">Notenumfang<select data-practice="noteRange" data-module="notes">${Object.entries(NOTE_RANGES[practice.noteClef]).map(([key, range]) => `<option value="${key}" ${practice.noteRange === key ? 'selected' : ''}>${range.label}</option>`).join('')}</select></label>
      <label class="check-field"><input type="checkbox" data-practice="noteAccidentals" data-module="notes" ${practice.noteAccidentals ? 'checked' : ''}> Versetzungszeichen einbeziehen</label>
    </section>`;
  }
  if (module === 'intervals') {
    return `<section class="card settings-card"><h3>Training einstellen</h3>
      <label class="field">Schwierigkeit<select data-practice="intervalLevel" data-module="intervals"><option value="easy" ${practice.intervalLevel === 'easy' ? 'selected' : ''}>Leicht – mit Klavier</option><option value="standard" ${practice.intervalLevel === 'standard' ? 'selected' : ''}>Standard – ohne Klavier</option></select></label>
      <p class="small-copy muted">Im leichten Modus siehst du die Intervalltöne auf dem Klavier markiert und kannst die Halbtonschritte abzählen.</p>
      <h3>Wiedergabe</h3><div class="segmented-control" role="group" aria-label="Intervall-Wiedergabe"><button type="button" data-action="practice-interval-mode" data-harmonic="false" class="${!practice.intervalHarmonic ? 'is-active' : ''}">Nacheinander</button><button type="button" data-action="practice-interval-mode" data-harmonic="true" class="${practice.intervalHarmonic ? 'is-active' : ''}">Zusammen</button></div><p class="small-copy muted mb-0">Änderungen starten eine neue Runde.</p></section>`;
  }
  if (module === 'chords') {
    return `<section class="card settings-card"><h3>Akkordarten</h3><label class="field">Schwierigkeit<select data-practice="chordLevel" data-module="chords"><option value="basic" ${practice.chordLevel === 'basic' ? 'selected' : ''}>Dur & Moll</option><option value="all" ${practice.chordLevel === 'all' ? 'selected' : ''}>Alle Akkordarten</option></select></label><p class="small-copy muted mb-0">Später kannst du dieselben Klänge auch selbst auf dem Klavier bauen.</p></section>`;
  }
  return `<section class="card settings-card"><h3>Pattern</h3><label class="field">Schwierigkeit<select data-practice="rhythmLevel" data-module="rhythm"><option value="basic" ${practice.rhythmLevel === 'basic' ? 'selected' : ''}>Grundpattern</option><option value="all" ${practice.rhythmLevel === 'all' ? 'selected' : ''}>Alle Pattern</option></select></label><p class="small-copy muted mb-0">Jeder Rhythmus wird als ein Takt in 4/4 gespielt.</p></section>`;
}

function renderLibrary() {
  return `${pageHeader('KOMPAKT NACHLESEN', 'Lernbibliothek', 'Die wichtigsten Grundlagen als ruhige Referenz – ohne Fachchinesisch und mit direkten Klangbeispielen in den Lernbereichen.')}
    <div class="library-grid">
      <section class="card library-card"><span class="eyebrow">ORIENTIERUNG</span><h2>Das Notensystem</h2><p>Fünf Linien und vier Zwischenräume bilden das Notensystem. Je höher ein Notenkopf steht, desto höher klingt der Ton.</p><div class="staff-panel">${renderStaff([noteFromMidi(60), noteFromMidi(64), noteFromMidi(67)], { noteSystem: progress.settings.noteSystem, showNames: true, label: 'C4, E4 und G4 im Violinschlüssel' })}</div><ul><li><strong>Violinschlüssel 𝄞:</strong> hohe Lagen, häufig rechte Klavierhand.</li><li><strong>Bassschlüssel 𝄢:</strong> tiefe Lagen, häufig linke Klavierhand.</li><li><strong>Hilfslinien:</strong> erweitern das System nach oben und unten.</li></ul></section>
      <section class="card library-card"><span class="eyebrow">GRUNDLAGEN</span><h2>Töne, Halbtöne & Oktaven</h2><p>Die chromatische Tastatur teilt die Oktave in zwölf Halbtöne. Zwei gleiche Tonnamen im Abstand von zwölf Halbtönen bilden eine Oktave.</p><ul><li><strong>C4</strong> heißt mittleres C und liegt auf der Klaviermitte.</li><li><strong>Frequenz:</strong> Kammerton A4 schwingt mit 440 Hz.</li><li><strong>Oktave:</strong> doppelte Frequenz bei gleichem Tonnamen.</li><li><strong>Deutsch / international:</strong> H und B heißen international B und B♭.</li></ul><p class="small-copy">Die Schreibweise lässt sich in den Einstellungen umschalten.</p></section>
      <section class="card library-card wide"><span class="eyebrow">NOTENSCHRIFT</span><h2>Versetzungszeichen</h2><p>Mit Kreuz und Be veränderst du eine Note um einen Halbton. Die Position im Notensystem bleibt dabei gleich.</p>
        <div class="accidental-examples">
          <div class="accidental-example"><strong>♯ Kreuz</strong><span>C → C♯</span><small>einen Halbton höher</small></div>
          <div class="accidental-example"><strong>♭ Be</strong><span>D → D♭</span><small>einen Halbton tiefer</small></div>
          <div class="accidental-example"><strong>♮ Auflösung</strong><span>C♯ → C♮</span><small>hebt ein vorheriges Zeichen auf</small></div>
        </div>
        <div class="accidental-staff-examples">
          <div><h3>Kreuz im Notensystem</h3><div class="staff-panel">${renderStaff([noteFromMidi(60), noteFromMidi(61)], { harmonic: false, noteSystem: progress.settings.noteSystem, showNames: true, label: 'C4 und C♯4' })}</div><p class="small-copy muted">C4 und C♯4 liegen auf derselben Position. Der Abstand beträgt einen Halbton.</p></div>
          <div><h3>Be im Notensystem</h3><div class="staff-panel">${renderStaff([noteFromMidi(62), noteFromMidi(61, true)], { harmonic: false, noteSystem: progress.settings.noteSystem, showNames: true, label: 'D4 und D♭4' })}</div><p class="small-copy muted">D4 und D♭4 liegen ebenfalls auf derselben Position. Das Be senkt um einen Halbton.</p></div>
        </div>
        <p class="small-copy muted mb-0"><strong>Enharmonisch:</strong> C♯4 und D♭4 werden auf derselben Klaviertaste gespielt und klingen gleich. Welche Schreibweise passt, hängt vom tonalen Zusammenhang ab.</p>
      </section>
      <section class="card library-card wide"><span class="eyebrow">ÜBERSICHT</span><h2>Intervalle von der Prime bis zur Oktave</h2><div class="table-scroll"><table class="data-table"><thead><tr><th>Intervall</th><th>Halbtöne</th><th>Kurzzeichen</th><th>Merksatz</th></tr></thead><tbody>${INTERVALS.map((interval) => `<tr><td>${interval.name}</td><td>${interval.semitones}</td><td>${interval.short}</td><td>${interval.description}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="card library-card wide"><span class="eyebrow">KLANG BAUEN</span><h2>Akkordformeln</h2><p>Die Zahlen beschreiben die Stufen über dem Grundton. ♭ und ♯ verändern eine Stufe um einen Halbton.</p><div class="table-scroll"><table class="data-table"><thead><tr><th>Akkord</th><th>Symbol</th><th>Formel</th><th>Halbtöne ab Grundton</th></tr></thead><tbody>${CHORD_QUALITIES.map((quality) => `<tr><td>${quality.name}</td><td>C${quality.suffix}</td><td>${quality.formula}</td><td>${quality.intervals.join(' · ')}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="card library-card"><span class="eyebrow">ZEIT TEILEN</span><h2>Notenwerte & Pausen</h2><ul><li><strong>Ganze Note:</strong> vier Viertel in einem 4/4-Takt.</li><li><strong>Halbe Note:</strong> zwei Viertel.</li><li><strong>Viertelnote:</strong> ein Schlag.</li><li><strong>Achtelnote:</strong> ein halber Schlag; zwei Achtel ergeben ein Viertel.</li><li><strong>Punkt:</strong> verlängert einen Wert um die Hälfte.</li><li><strong>Pause:</strong> eine Stille mit gleicher Zeitdauer.</li></ul></section>
      <section class="card library-card"><span class="eyebrow">EFFEKTIV ÜBEN</span><h2>So bleibt es hängen</h2><ul><li><strong>Kurz und regelmäßig:</strong> lieber täglich fünf Minuten als selten eine Stunde.</li><li><strong>Erst langsam:</strong> Sicherheit vor Geschwindigkeit.</li><li><strong>Mehrere Sinne:</strong> sehen, hören, klicken und laut zählen verbinden.</li><li><strong>Fehler als Information:</strong> Bei wiederholten Fehlern zurück in den Entdecken-Modus.</li></ul><button class="button soft" type="button" data-action="navigate" data-route="overview">Zum Tagesziel ${icon('arrow')}</button></section>
    </div>`;
}

function resetSession(module) {
  const recentSkills = sessions[module]?.recentSkills || [];
  sessions[module] = { ...createSession(), recentSkills };
}

function answerQuestion(module, index) {
  const session = sessions[module];
  const question = session.question;
  if (!question || session.answered || session.complete) return;
  const option = question.options[index];
  if (!option) return;
  const correct = option.value === question.answer;
  session.selected = option.value;
  session.answered = true;
  session.total += 1;
  if (correct) {
    session.correct += 1;
    session.streak += 1;
  } else {
    session.streak = 0;
  }
  session.bestStreak = Math.max(session.bestStreak, session.streak);
  const answeredAt = new Date();
  progress = recordAnswer(progress, module, correct, answeredAt, session.streak);
  progress = recordLearningResult(progress, question.skillId, correct, answeredAt);
  saveProgress(progress);
  render();
  document.querySelector('#feedback')?.focus({ preventScroll: true });
}

function nextQuestion(module) {
  const session = sessions[module];
  if (!session.answered) return;
  if (session.total >= SESSION_LENGTH) {
    session.complete = true;
    session.question = null;
  } else {
    session.question = generateQuestion(module);
    session.answered = false;
    session.selected = null;
  }
  render();
}

async function playMidi(midi) {
  if (!progress.settings.sound) {
    showToast('Ton ist ausgeschaltet. Du kannst ihn oben in den Einstellungen aktivieren.');
    return;
  }
  try {
    await audio.playNote(midi);
  } catch (error) {
    showToast(error.message);
  }
}

async function playQuestion(module) {
  if (!progress.settings.sound) {
    showToast('Ton ist ausgeschaltet. Aktiviere ihn über das Lautsprecher-Symbol.');
    return;
  }
  const question = sessions[module].question;
  if (!question) return;
  try {
    if (module === 'notes') await audio.playNote(question.data.note.midi);
    if (module === 'intervals') await audio.playInterval(question.data.notes.map((note) => note.midi), question.data.harmonic);
    if (module === 'chords') await audio.playChord(question.data.notes.map((note) => note.midi));
    if (module === 'rhythm') {
      audio.stop();
      await audio.playRhythm(getRhythmPattern(question.data.patternId), learn.bpm);
    }
  } catch (error) {
    showToast(error.message);
  }
}

function updateRhythmVisual(index) {
  document.querySelectorAll('[data-rhythm-event]').forEach((element) => {
    element.classList.toggle('is-active', Number(element.dataset.rhythmEvent) === index);
  });
}

async function rhythmLoop(run) {
  if (!learn.rhythmPlaying || run !== rhythmRun) return;
  try {
    const duration = await audio.playRhythm(getRhythmPattern(learn.rhythmId), learn.bpm, {
      onEvent: (index) => updateRhythmVisual(index),
      onCount: (count) => updateCountDisplay(document, count)
    });
    if (learn.rhythmPlaying && run === rhythmRun) {
      rhythmTimer = setTimeout(() => void rhythmLoop(run), duration * 1000);
    }
  } catch (error) {
    learn.rhythmPlaying = false;
    showToast(error.message);
    render();
  }
}

async function toggleRhythm() {
  if (learn.rhythmPlaying) {
    stopRhythm();
    render();
    return;
  }
  if (!progress.settings.sound) {
    showToast('Für das Metronom muss der Ton aktiviert sein.');
    return;
  }
  try {
    await audio.ensureContext();
    rhythmRun += 1;
    learn.rhythmPlaying = true;
    render();
    updateCountDisplay(document, 0);
    await rhythmLoop(rhythmRun);
  } catch (error) {
    showToast(error.message);
  }
}

function stopRhythm() {
  rhythmRun += 1;
  clearTimeout(rhythmTimer);
  learn.rhythmPlaying = false;
  audio.stop();
}

function handlePiano(midi) {
  if (currentRoute === 'notes' && modes.notes === 'learn') {
    learn.noteMidi = midi;
    render();
    void playMidi(midi);
    return;
  }
  if (currentRoute === 'chords' && modes.chords === 'build') {
    if (chordBuild.selected.has(midi)) chordBuild.selected.delete(midi);
    else chordBuild.selected.add(midi);
    chordBuild.checked = false;
    chordBuild.correct = false;
    render();
    void playMidi(midi);
    return;
  }
  void playMidi(midi);
}

function checkChordBuild() {
  if (chordBuild.checked || chordBuild.selected.size === 0) return;
  const expected = new Set(chordBuild.notes.map((note) => note.midi % 12));
  const actual = new Set([...chordBuild.selected].map((midi) => midi % 12));
  const correct = expected.size === actual.size && [...expected].every((pitchClass) => actual.has(pitchClass));
  chordBuild.checked = true;
  chordBuild.correct = correct;
  if (!chordBuild.recorded) {
    chordBuild.total += 1;
    if (correct) {
      chordBuild.correctCount += 1;
      chordBuild.streak += 1;
    } else {
      chordBuild.streak = 0;
    }
    const answeredAt = new Date();
    progress = recordAnswer(progress, 'chords', correct, answeredAt, chordBuild.streak);
    progress = recordLearningResult(progress, chordBuild.skillId, correct, answeredAt);
    saveProgress(progress);
    chordBuild.recorded = true;
  }
  render();
}

function openSettings() {
  const elements = settingsForm.elements;
  elements.noteSystem.value = progress.settings.noteSystem;
  elements.dailyGoal.value = progress.settings.dailyGoal;
  elements.theme.value = progress.settings.theme;
  elements.sound.checked = progress.settings.sound;
  settingsDialog.showModal();
}

function closeSettings() {
  settingsDialog.close();
}

function toggleSound() {
  progress.settings.sound = !progress.settings.sound;
  if (!progress.settings.sound) {
    stopRhythm();
    if (currentRoute === 'rhythm') render();
  }
  saveProgress(progress);
  updateChrome();
  showToast(progress.settings.sound ? 'Ton aktiviert.' : 'Ton stummgeschaltet.');
}

function toggleTheme() {
  progress.settings.theme = resolvedTheme() === 'dark' ? 'light' : 'dark';
  saveProgress(progress);
  applySettings();
  showToast(`${progress.settings.theme === 'dark' ? 'Dunkles' : 'Helles'} Farbschema aktiviert.`);
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action } = target.dataset;
  if (action === 'navigate') navigate(target.dataset.route);
  if (action === 'set-mode') {
    if (target.dataset.module === 'rhythm' && target.dataset.mode !== 'learn') stopRhythm();
    modes[target.dataset.module] = target.dataset.mode;
    if (target.dataset.module === 'chords' && target.dataset.mode === 'build') chordBuild = newChordBuild(chordBuild);
    render();
  }
  if (action === 'learn-clef') {
    learn.noteClef = target.dataset.clef;
    learn.noteMidi = learn.noteClef === 'bass' ? 48 : 60;
    render();
  }
  if (action === 'random-note') {
    const start = learn.noteClef === 'bass' ? 36 : 60;
    const candidates = [];
    for (let midi = start; midi <= start + 24; midi += 1) {
      if (learn.noteAccidentals || noteFromMidi(midi).accidental === 0) candidates.push(midi);
    }
    learn.noteMidi = candidates[Math.floor(Math.random() * candidates.length)];
    render();
    void playMidi(learn.noteMidi);
  }
  if (action === 'play-note') void playMidi(learn.noteMidi);
  if (action === 'piano') handlePiano(Number(target.dataset.midi));
  if (action === 'select-interval') {
    const scrollTop = document.querySelector('.interval-list')?.scrollTop;
    learn.intervalSemitones = Number(target.dataset.semitones);
    render();
    const updatedList = document.querySelector('.interval-list');
    if (updatedList && scrollTop !== undefined) updatedList.scrollTop = scrollTop;
    if (progress.settings.sound) void audio.playInterval([60, 60 + learn.intervalSemitones], learn.intervalHarmonic).catch((error) => showToast(error.message));
  }
  if (action === 'play-interval') {
    if (!progress.settings.sound) showToast('Ton ist ausgeschaltet.');
    else void audio.playInterval([60, 60 + learn.intervalSemitones], target.dataset.harmonic === 'true').catch((error) => showToast(error.message));
  }
  if (action === 'select-chord-quality') {
    learn.chordQuality = target.dataset.quality;
    render();
    if (progress.settings.sound) void audio.playChord(getChordNotes(learn.chordRoot, learn.chordQuality).map((note) => note.midi)).catch((error) => showToast(error.message));
  }
  if (action === 'play-chord') {
    if (!progress.settings.sound) showToast('Ton ist ausgeschaltet.');
    else void audio.playChord(getChordNotes(learn.chordRoot, learn.chordQuality).map((note) => note.midi)).catch((error) => showToast(error.message));
  }
  if (action === 'answer') answerQuestion(target.dataset.module, Number(target.dataset.index));
  if (action === 'next') nextQuestion(target.dataset.module);
  if (action === 'restart') {
    resetSession(target.dataset.module);
    render();
  }
  if (action === 'play-question') void playQuestion(target.dataset.module);
  if (action === 'practice-interval-mode') {
    practice.intervalHarmonic = target.dataset.harmonic === 'true';
    learn.intervalHarmonic = practice.intervalHarmonic;
    resetSession('intervals');
    render();
  }
  if (action === 'check-chord') checkChordBuild();
  if (action === 'clear-chord') {
    chordBuild.selected.clear();
    chordBuild.checked = false;
    chordBuild.correct = false;
    render();
  }
  if (action === 'next-chord') {
    chordBuild = newChordBuild(chordBuild);
    render();
  }
  if (action === 'select-rhythm') {
    if (learn.rhythmPlaying) stopRhythm();
    learn.rhythmId = target.dataset.pattern;
    render();
  }
  if (action === 'toggle-rhythm') void toggleRhythm();
  if (action === 'export-progress') exportProgress();
  if (action === 'import-progress') document.querySelector('#progress-import')?.click();
  if (action === 'open-settings') openSettings();
  if (action === 'close-settings') closeSettings();
  if (action === 'toggle-sound') toggleSound();
  if (action === 'toggle-theme') toggleTheme();
  if (action === 'reset-progress') {
    if (window.confirm('Möchtest du wirklich alle Lernfortschritte löschen? Deine Einstellungen bleiben erhalten.')) {
      progress = resetProgress(progress);
      saveProgress(progress);
      Object.keys(sessions).forEach(resetSession);
      chordBuild = newChordBuild();
      closeSettings();
      render();
      showToast('Lernfortschritt wurde zurückgesetzt.');
    }
  }
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.id === 'progress-import') {
    const [file] = target.files || [];
    if (file) void importProgressFile(file);
    target.value = '';
    return;
  }
  if (target.id === 'learn-accidentals') {
    learn.noteAccidentals = target.checked;
    if (!learn.noteAccidentals && noteFromMidi(learn.noteMidi).accidental !== 0) {
      learn.noteMidi = learn.noteClef === 'bass' ? 48 : 60;
    }
    render();
    return;
  }
  if (target.id === 'chord-root') {
    learn.chordRoot = Number(target.value);
    render();
    return;
  }
  if (target.dataset.practice) {
    const key = target.dataset.practice;
    practice[key] = target.type === 'checkbox' ? target.checked : target.value;
    resetSession(target.dataset.module);
    if (target.dataset.module === 'chords' && modes.chords === 'build') chordBuild = newChordBuild(chordBuild);
    render();
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'bpm') {
    learn.bpm = Number(event.target.value);
    document.querySelector('#bpm-value').textContent = `${learn.bpm} BPM`;
  }
});

settingsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(settingsForm);
  progress.settings.noteSystem = data.get('noteSystem') === 'int' ? 'int' : 'de';
  progress.settings.dailyGoal = Math.min(100, Math.max(5, Number(data.get('dailyGoal')) || 20));
  progress.settings.theme = ['system', 'light', 'dark'].includes(data.get('theme')) ? data.get('theme') : 'system';
  progress.settings.sound = data.get('sound') === 'on';
  if (!progress.settings.sound) stopRhythm();
  saveProgress(progress);
  Object.keys(sessions).forEach(resetSession);
  chordBuild = newChordBuild();
  closeSettings();
  render();
  showToast('Einstellungen gespeichert.');
});

document.addEventListener('keydown', (event) => {
  if (settingsDialog.open || ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
  const module = currentRoute;
  if (!['notes', 'intervals', 'chords', 'rhythm'].includes(module) || modes[module] !== 'practice') return;
  const session = sessions[module];
  if (['1', '2', '3', '4'].includes(event.key) && session.question && !session.answered && !session.complete) {
    event.preventDefault();
    answerQuestion(module, Number(event.key) - 1);
  }
  if (event.key === 'Enter' && session.answered && event.target.tagName !== 'BUTTON') {
    event.preventDefault();
    nextQuestion(module);
  }
});

window.addEventListener('hashchange', () => {
  stopRhythm();
  currentRoute = readRoute();
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
  app.focus({ preventScroll: true });
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (progress.settings.theme === 'system') applySettings();
});

settingsDialog.addEventListener('click', (event) => {
  if (event.target === settingsDialog) closeSettings();
});

if (!window.location.hash) window.history.replaceState(null, '', '#/overview');
render();
