import { normalizeProgress } from './storage.js';

export const BACKUP_FORMAT = 'music-note-teacher-progress';
export const BACKUP_VERSION = 1;

export function createProgressBackup(progress, exportedAt = new Date()) {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    progress: normalizeProgress(progress)
  }, null, 2);
}

export function parseProgressBackup(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error('Die ausgewählte Datei enthält kein gültiges JSON.');
  }

  const valid = backup
    && backup.format === BACKUP_FORMAT
    && backup.version === BACKUP_VERSION
    && typeof backup.exportedAt === 'string'
    && Number.isFinite(Date.parse(backup.exportedAt))
    && backup.progress
    && typeof backup.progress === 'object'
    && !Array.isArray(backup.progress)
    && Number.isInteger(backup.progress.version);
  if (!valid) throw new Error('Dies ist kein unterstütztes MusicNoteTeacher-Backup.');

  return normalizeProgress(backup.progress);
}
