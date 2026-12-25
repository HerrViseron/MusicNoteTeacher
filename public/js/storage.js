const STORAGE_KEY = 'music-note-teacher:progress:v1';
const MODULE_IDS = ['notes', 'intervals', 'chords', 'rhythm'];

export function createDefaultProgress() {
  return {
    version: 1,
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
    modules: Object.fromEntries(MODULE_IDS.map((id) => [id, { total: 0, correct: 0, bestStreak: 0 }]))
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

export function resetProgress(progress) {
  const fresh = createDefaultProgress();
  fresh.settings = { ...normalizeProgress(progress).settings };
  return fresh;
}

export function todayCount(progress, date = new Date()) {
  return normalizeProgress(progress).stats.days[dayKey(date)] || 0;
}

export { STORAGE_KEY, MODULE_IDS };
