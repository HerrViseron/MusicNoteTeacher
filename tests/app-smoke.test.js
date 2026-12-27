import test from 'node:test';
import assert from 'node:assert/strict';

class FakeClassList {
  toggle() {}
  add() {}
  remove() {}
}

class FakeElement {
  constructor() {
    this.innerHTML = '';
    this.textContent = '';
    this.dataset = {};
    this.classList = new FakeClassList();
    this.listeners = new Map();
    this.open = false;
    this.elements = {};
  }

  setAttribute() {}
  removeAttribute() {}
  focus() {}
  scrollTo() {}
  showModal() { this.open = true; }
  close() { this.open = false; }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }
}

class FakeParam {
  constructor() {
    this.value = 0;
  }

  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
}

class FakeNode {
  constructor() {
    this.gain = new FakeParam();
    this.frequency = new FakeParam();
  }

  connect() {}
  disconnect() {}
}

class FakeOscillator extends FakeNode {
  start() {}
  stop() {
    if (this.onended) queueMicrotask(() => this.onended());
  }
}

class FakeAudioContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.destination = new FakeNode();
  }

  createGain() {
    return new FakeNode();
  }

  createOscillator() {
    return new FakeOscillator();
  }

  async resume() {}
}

test('application routes and learning interactions render without runtime errors', async () => {
  const elements = new Map([
    ['#app', new FakeElement()],
    ['#settings-dialog', new FakeElement()],
    ['#settings-form', new FakeElement()],
    ['#streak-value', new FakeElement()],
    ['#sound-button', new FakeElement()],
    ['#toast', new FakeElement()],
    ['#bpm-value', new FakeElement()],
    ['#count-position', new FakeElement()],
    ['#progress-import', new FakeElement()]
  ]);
  const documentListeners = new Map();
  const windowListeners = new Map();
  const stored = new Map();
  const downloads = [];
  const objectUrls = new Map();
  let urlCounter = 0;
  let fileInputClicked = false;

  globalThis.localStorage = {
    getItem(key) { return stored.get(key) ?? null; },
    setItem(key, value) { stored.set(key, value); }
  };
  globalThis.AudioContext = FakeAudioContext;
  globalThis.document = {
    documentElement: new FakeElement(),
    createElement(tag) {
      assert.equal(tag, 'a');
      const link = new FakeElement();
      link.click = () => downloads.push(link);
      return link;
    },
    querySelector(selector) { return elements.get(selector) || null; },
    querySelectorAll() { return []; },
    addEventListener(type, listener) { documentListeners.set(type, listener); }
  };
  globalThis.window = {
    location: { hash: '#/overview' },
    history: { replaceState() {} },
    matchMedia() { return { matches: false, addEventListener() {} }; },
    addEventListener(type, listener) { windowListeners.set(type, listener); },
    scrollTo() {},
    confirm() { return true; }
  };

  URL.createObjectURL = (blob) => {
    const url = `blob:backup-${++urlCounter}`;
    objectUrls.set(url, blob);
    return url;
  };
  URL.revokeObjectURL = (url) => objectUrls.delete(url);
  elements.get('#progress-import').click = () => { fileInputClicked = true; };

  const settingsForm = elements.get('#settings-form');
  settingsForm.elements = {
    noteSystem: { value: '' },
    dailyGoal: { value: '' },
    theme: { value: '' },
    sound: { checked: false }
  };

  await import('../public/js/app.js');
  const app = elements.get('#app');
  assert.match(app.innerHTML, /Deine Lernbereiche/);

  const go = (route) => {
    window.location.hash = `#/${route}`;
    windowListeners.get('hashchange')();
  };
  const click = (dataset) => {
    const target = { dataset, closest: () => target };
    documentListeners.get('click')({ target });
  };

  const routeMarkers = {
    notes: 'DEINE NOTE',
    intervals: 'AKTUELLES INTERVALL',
    chords: 'Akkord anhören',
    rhythm: 'Pattern starten',
    library: 'Akkordformeln'
  };
  for (const [route, marker] of Object.entries(routeMarkers)) {
    go(route);
    assert.match(app.innerHTML, new RegExp(marker));
    if (route !== 'library') assert.match(app.innerHTML, /class="card learning-guide" open/);
  }

  go('notes');
  assert.match(app.innerHTML, /id="learn-accidentals" type="checkbox" checked/);
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.04;
    click({ action: 'random-note' });
    assert.match(app.innerHTML, /MIDI 61/);
    assert.match(app.innerHTML, /class="accidental"/);
    documentListeners.get('change')({ target: { id: 'learn-accidentals', checked: false } });
    assert.match(app.innerHTML, /MIDI 60/);
    Math.random = () => 0.5;
    click({ action: 'random-note' });
    assert.match(app.innerHTML, /MIDI 72/);
    assert.doesNotMatch(app.innerHTML, /class="accidental"/);
  } finally {
    Math.random = originalRandom;
  }
  documentListeners.get('change')({ target: { id: 'learn-accidentals', checked: true } });
  click({ action: 'set-mode', module: 'notes', mode: 'practice' });
  assert.match(app.innerHTML, /Welche Note siehst du/);
  assert.match(app.innerHTML, /data-practice="noteAccidentals" data-module="notes" checked/);
  const skillIds = [];
  for (let index = 0; index < 10; index += 1) {
    const skillMatch = app.innerHTML.match(/data-skill-id="([^"]+)"/);
    assert.ok(skillMatch);
    skillIds.push(skillMatch[1]);
    click({ action: 'answer', module: 'notes', index: '0' });
    assert.match(app.innerHTML, /id="feedback"/);
    assert.match(app.innerHTML, /class="answer-explanation"/);
    assert.match(app.innerHTML, /Kurz erklärt/);
    click({ action: 'next', module: 'notes' });
  }
  for (let index = 1; index < skillIds.length; index += 1) {
    assert.notEqual(skillIds[index], skillIds[index - 1]);
  }
  assert.ok(new Set(skillIds).size > 1);
  assert.match(app.innerHTML, /RUNDE GESCHAFFT/);
  assert.match(app.innerHTML, /von 10 richtig/);
  const savedProgress = JSON.parse([...stored.values()].at(-1));
  assert.ok(Object.keys(savedProgress.learning.items).length > 0);

  go('intervals');
  const previousList = new FakeElement();
  const updatedList = new FakeElement();
  previousList.scrollTop = 320;
  updatedList.scrollTop = 0;
  const intervalLists = [previousList, updatedList];
  const querySelector = document.querySelector;
  document.querySelector = (selector) => selector === '.interval-list'
    ? intervalLists.shift() || null
    : querySelector(selector);
  try {
    click({ action: 'select-interval', semitones: '12' });
    assert.equal(updatedList.scrollTop, 320);
    assert.match(app.innerHTML, /Oktave/);
  } finally {
    document.querySelector = querySelector;
  }
  click({ action: 'set-mode', module: 'intervals', mode: 'practice' });
  assert.match(app.innerHTML, /Welches Intervall ist das/);
  assert.match(app.innerHTML, /data-practice="intervalLevel"/);
  assert.match(app.innerHTML, /<option value="easy" selected>/);
  assert.match(app.innerHTML, /Klavier zum Abzählen des Intervalls/);
  assert.match(app.innerHTML, /Jede Taste entspricht einem Halbton/);
  const changeIntervalLevel = (value) => {
    documentListeners.get('change')({ target: { dataset: { practice: 'intervalLevel', module: 'intervals' }, type: 'select-one', value } });
  };
  changeIntervalLevel('standard');
  assert.match(app.innerHTML, /<option value="standard" selected>/);
  assert.doesNotMatch(app.innerHTML, /Klavier zum Abzählen des Intervalls/);
  assert.match(app.innerHTML, /0 von 10 beantwortet/);
  click({ action: 'practice-interval-mode', harmonic: 'true' });
  assert.match(app.innerHTML, /Töne zusammen/);
  assert.doesNotMatch(app.innerHTML, /Klavier zum Abzählen des Intervalls/);
  changeIntervalLevel('easy');
  assert.match(app.innerHTML, /<option value="easy" selected>/);
  assert.match(app.innerHTML, /Klavier zum Abzählen des Intervalls/);
  click({ action: 'piano', midi: '60' });
  assert.match(app.innerHTML, /Welches Intervall ist das/);

  go('chords');
  click({ action: 'set-mode', module: 'chords', mode: 'practice' });
  assert.match(app.innerHTML, /Welchen Akkord hörst du/);
  click({ action: 'set-mode', module: 'chords', mode: 'build' });
  assert.match(app.innerHTML, /DIESEN AKKORD AUF DEM KLAVIER BAUEN/);
  click({ action: 'piano', midi: '60' });
  assert.match(app.innerHTML, /Ausgewählt:/);
  click({ action: 'check-chord' });
  assert.match(app.innerHTML, /Nächster Akkord/);
  assert.match(app.innerHTML, /class="answer-explanation"/);
  click({ action: 'next-chord' });
  assert.match(app.innerHTML, /Noch keine Tasten ausgewählt/);

  go('rhythm');
  assert.match(app.innerHTML, /id="count-position"/);
  assert.match(app.innerHTML, /class="rhythm-symbol" aria-hidden="true">♩<\/span>/);
  click({ action: 'select-rhythm', pattern: 'quarter-rest' });
  assert.match(app.innerHTML, /rhythm-rest-quarter/);
  assert.match(app.innerHTML, /Pause · 1\/4/);
  click({ action: 'select-rhythm', pattern: 'eighth-rest' });
  assert.match(app.innerHTML, /rhythm-rest-eighth/);
  click({ action: 'select-rhythm', pattern: 'halves' });
  assert.match(app.innerHTML, /Halbe Noten/);
  assert.match(app.innerHTML, /rhythm-note-half/);
  assert.doesNotMatch(app.innerHTML, /𝅗𝅥|𝄽/u);
  documentListeners.get('input')({ target: { id: 'bpm', value: '120' } });
  assert.equal(elements.get('#bpm-value').textContent, '120 BPM');
  click({ action: 'toggle-rhythm' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(app.innerHTML, /Stopp/);
  assert.equal(elements.get('#count-position').textContent, 'Schlag 1 von 4');
  click({ action: 'toggle-rhythm' });
  assert.match(app.innerHTML, /Pattern starten/);
  click({ action: 'set-mode', module: 'rhythm', mode: 'practice' });
  assert.match(app.innerHTML, /Welchen Rhythmus hörst du/);

  go('library');
  assert.match(app.innerHTML, /Versetzungszeichen/);
  assert.match(app.innerHTML, /C → C♯/);
  assert.match(app.innerHTML, /D → D♭/);
  assert.match(app.innerHTML, /C♯ → C♮/);
  assert.match(app.innerHTML, /Enharmonisch/);
  assert.ok((app.innerHTML.match(/class="accidental"/g) || []).length >= 2);
  click({ action: 'open-settings' });
  assert.equal(elements.get('#settings-dialog').open, true);
  assert.equal(settingsForm.elements.noteSystem.value, 'de');
  click({ action: 'close-settings' });
  assert.equal(elements.get('#settings-dialog').open, false);

  click({ action: 'open-settings' });
  click({ action: 'export-progress' });
  assert.equal(downloads.length, 1);
  assert.match(downloads[0].download, /^music-note-teacher-progress-\d{4}-\d{2}-\d{2}\.json$/);
  const exportedBlob = objectUrls.get(downloads[0].href);
  assert.ok(exportedBlob);
  const exportedText = await exportedBlob.text();
  const exported = JSON.parse(exportedText);
  assert.equal(exported.format, 'music-note-teacher-progress');
  assert.ok(exported.progress.stats.total > 0);
  assert.match(elements.get('#toast').textContent, /exportiert/);
  click({ action: 'import-progress' });
  assert.equal(fileInputClicked, true);

  click({ action: 'reset-progress' });
  assert.equal(elements.get('#settings-dialog').open, false);
  assert.equal(JSON.parse([...stored.values()].at(-1)).stats.total, 0);

  const selectBackupFile = () => {
    const target = { id: 'progress-import', files: [{ text: async () => exportedText }], value: 'backup.json' };
    documentListeners.get('change')({ target });
  };
  click({ action: 'open-settings' });
  window.confirm = () => false;
  selectBackupFile();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(elements.get('#settings-dialog').open, true);
  assert.equal(JSON.parse([...stored.values()].at(-1)).stats.total, 0);

  window.confirm = () => true;
  selectBackupFile();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(elements.get('#settings-dialog').open, false);
  const restored = JSON.parse([...stored.values()].at(-1));
  assert.equal(restored.stats.total, exported.progress.stats.total);
  assert.deepEqual(restored.learning, exported.progress.learning);
  assert.match(elements.get('#toast').textContent, /erfolgreich importiert/);

  await new Promise((resolve) => setImmediate(resolve));
});
