import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, css] = await Promise.all([
  readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
  readFile(new URL('../public/styles.css', import.meta.url), 'utf8')
]);

function icon(route) {
  const match = html.match(new RegExp(`<a href="#/${route}" data-route="${route}">\\s*(<svg[^>]*>[\\s\\S]*?</svg>)`));
  assert.ok(match, `Missing sidebar icon for ${route}`);
  return match[1];
}

test('sidebar icons keep stems unfilled and use distinct interval and chord symbols', () => {
  const notes = icon('notes');
  assert.equal((notes.match(/<ellipse /g) || []).length, 2);
  assert.equal((notes.match(/fill="currentColor" stroke="none"/g) || []).length, 2);
  assert.doesNotMatch(css, /\.main-nav a\[data-route="notes"\] svg/);

  const intervals = icon('intervals');
  assert.match(intervals, /M4 4h16M4 20h16M12 6v12/);
  assert.match(intervals, /M8 10l4-4 4 4M8 14l4 4 4-4/);

  const chords = icon('chords');
  assert.equal((chords.match(/<ellipse /g) || []).length, 3);
  assert.equal((chords.match(/fill="currentColor" stroke="none"/g) || []).length, 3);
  assert.match(chords, /M9 18V4l10-2v14/);
  assert.doesNotMatch(chords, /l7-5 7 5/);
});
