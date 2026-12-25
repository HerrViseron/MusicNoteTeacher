const STORAGE_KEY = 'music-note-teacher:progress:v1';
const MODULE_IDS = ['notes', 'intervals', 'chords', 'rhythm'];
const REVIEW_INTERVALS_MS = [0, 2 * 60 * 1000, 10 * 60 * 1000, 60 * 60 * 1000, 24 * 60 * 60 * 1000, 3 * 24 * 60 * 60 * 1000];

export function createDefaultProgress() {
  return {
    version: 2,
    settings: {
      noteSystem: 'de',
      sound: true,
      dailyGoal: 20,
      theme: 'system'
    },
    stats: {
      total: 0,
      correct: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastPracticeDay: null,
      days: {}
    },
    modules: Object.fromEntries(MODULE_IDS.map((id) => [id, { total: 0, correct: 0, bestStreak: 0 }])),
    learning: { items: {} }
  };
}

function finiteNumber(value, fallback = 0) {
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function normalizeProgress(value) {
  const defaults = createDefaultProgress();
  if (!value || typeof value !== 'object') return defaults;
  const normalized = defaults;
  normalized.settings.noteSystem = value.settings?.noteSystem === 'int' ? 'int' : 'de';
  normalized.settings.sound = typeof value.settings?.sound === 'boolean' ? value.settings.sound : true;
  normalized.settings.dailyGoal = Math.min(100, Math.max(5, finiteNumber(value.settings?.dailyGoal, 20)));
  normalized.settings.theme = ['system', 'light', 'dark'].includes(value.settings?.theme) ? value.settings.theme : 'system';
  normalized.stats.total = finiteNumber(value.stats?.total);
  normalized.stats.correct = Math.min(normalized.stats.total, finiteNumber(value.stats?.correct));
  normalized.stats.currentStreak = finiteNumber(value.stats?.currentStreak);
  normalized.stats.longestStreak = finiteNumber(value.stats?.longestStreak);
  normalized.stats.lastPracticeDay = typeof value.stats?.lastPracticeDay === 'string' ? value.stats.lastPracticeDay : null;
  if (value.stats?.days && typeof value.stats.days === 'object') {
    for (const [day, count] of Object.entries(value.stats.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) normalized.stats.days[day] = finiteNumber(count);
    }
  }
  for (const id of MODULE_IDS) {
    const module = value.modules?.[id];
    normalized.modules[id].total = finiteNumber(module?.total);
    normalized.modules[id].correct = Math.min(normalized.modules[id].total, finiteNumber(module?.correct));
    normalized.modules[id].bestStreak = finiteNumber(module?.bestStreak);
  }
  if (value.learning?.items && typeof value.learning.items === 'object') {
    for (const [id, item] of Object.entries(value.learning.items).slice(0, 500)) {
      if (!id || id.length > 120 || !item || typeof item !== 'object') continue;
      const seen = Math.floor(finiteNumber(item.seen));
      normalized.learning.items[id] = {
        box: Math.min(5, Math.floor(finiteNumber(item.box))),
        seen,
        correct: Math.min(seen, Math.floor(finiteNumber(item.correct))),
        lastSeen: finiteNumber(item.lastSeen),
        dueAt: finiteNumber(item.dueAt),
        lastResult: typeof item.lastResult === 'boolean' ? item.lastResult : null
      };
    }
  }
  return normalized;
}

export function loadProgress(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return raw ? normalizeProgress(JSON.parse(raw)) : createDefaultProgress();
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function dayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function previousDayKey(date) {
  const previous = new Date(date);
  previous.setDate(previous.getDate() - 1);
  return dayKey(previous);
}

export function recordAnswer(progress, moduleId, correct, date = new Date(), streak = 0) {
  const next = normalizeProgress(progress);
  const today = dayKey(date);
  if (!MODULE_IDS.includes(moduleId)) throw new RangeError(`Unknown module: ${moduleId}`);

  next.stats.total += 1;
  if (correct) next.stats.correct += 1;
  next.stats.days[today] = (next.stats.days[today] || 0) + 1;

  if (next.stats.lastPracticeDay !== today) {
    next.stats.currentStreak = next.stats.lastPracticeDay === previousDayKey(date)
      ? next.stats.currentStreak + 1
      : 1;
    next.stats.lastPracticeDay = today;
    next.stats.longestStreak = Math.max(next.stats.longestStreak, next.stats.currentStreak);
  }

  const module = next.modules[moduleId];
  module.total += 1;
  if (correct) module.correct += 1;
  module.bestStreak = Math.max(module.bestStreak, finiteNumber(streak));

  const retainedDays = Object.entries(next.stats.days)
    .sort(([dayA], [dayB]) => dayB.localeCompare(dayA))
    .slice(0, 90);
  next.stats.days = Object.fromEntries(retainedDays);
  return next;
}

export function recordLearningResult(progress, skillId, correct, date = new Date()) {
  if (typeof skillId !== 'string' || !skillId || skillId.length > 120) {
    throw new RangeError('A valid skill id is required.');
  }
  const next = normalizeProgress(progress);
  const previous = next.learning.items[skillId] || {
    box: 0,
    seen: 0,
    correct: 0,
    lastSeen: 0,
    dueAt: 0,
    lastResult: null
  };
  const now = date.getTime();
  const box = correct ? Math.min(5, previous.box + 1) : 0;
  next.learning.items[skillId] = {
    box,
    seen: previous.seen + 1,
    correct: previous.correct + (correct ? 1 : 0),
    lastSeen: now,
    dueAt: correct ? now + REVIEW_INTERVALS_MS[box] : now,
    lastResult: correct
  };

  const retainedItems = Object.entries(next.learning.items)
    .sort(([, itemA], [, itemB]) => itemB.lastSeen - itemA.lastSeen)
    .slice(0, 500);
  next.learning.items = Object.fromEntries(retainedItems);
  return next;
}

export function resetProgress(progress) {
  const fresh = createDefaultProgress();
  fresh.settings = { ...normalizeProgress(progress).settings };
  return fresh;
}

export function todayCount(progress, date = new Date()) {
  return normalizeProgress(progress).stats.days[dayKey(date)] || 0;
}

export { STORAGE_KEY, MODULE_IDS, REVIEW_INTERVALS_MS };
