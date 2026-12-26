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

test('sidebar icons keep note stems unfilled and use clear interval and chord symbols', () => {
  const notes = icon('notes');
  assert.equal((notes.match(/<ellipse /g) || []).length, 2);
  assert.equal((notes.match(/fill="currentColor" stroke="none"/g) || []).length, 2);
  assert.doesNotMatch(css, /\.main-nav a\[data-route="notes"\] svg/);

  const intervals = icon('intervals');
  assert.match(intervals, /M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4/);
  assert.doesNotMatch(intervals, /M4 4h16/);

  const chords = icon('chords');
  assert.match(chords, /M12 3l9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5/);
  assert.doesNotMatch(chords, /<ellipse /);
});
