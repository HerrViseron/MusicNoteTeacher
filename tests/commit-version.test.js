import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('deployment stamps short and full commit at the sidebar bottom', async () => {
  const [html, css, workflow] = await Promise.all([
    readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../public/styles.css', import.meta.url), 'utf8'),
    readFile(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8')
  ]);

  assert.match(html, /<span class="commit-version" id="commit-version" title="Lokale Version">Commit: lokal<\/span>/);
  assert.match(css, /\.commit-version\s*\{[^}]*user-select: all;/s);
  assert.match(workflow, /- name: Stamp commit version\s*\n\s*run: \|\s*\n\s*sed -i/);
  assert.match(workflow, /\$\{GITHUB_SHA:0:7\}/);
  assert.match(workflow, /Voller Commit: \$\{GITHUB_SHA\}/);

  const localNote = html.indexOf('class="local-note"');
  const disclaimer = html.indexOf('app-disclaimer sidebar-disclaimer');
  const commit = html.indexOf('id="commit-version"');
  const sidebarEnd = html.indexOf('</aside>');
  assert.ok(localNote < disclaimer && disclaimer < commit && commit < sidebarEnd);

  const sha = '0123456789abcdef0123456789abcdef01234567';
  const shortSha = sha.slice(0, 7);
  const stamped = html
    .replace('Commit: lokal', `Commit: ${shortSha}`)
    .replace('title="Lokale Version"', `title="Voller Commit: ${sha}"`);
  assert.match(stamped, new RegExp(`<span class="commit-version" id="commit-version" title="Voller Commit: ${sha}">Commit: ${shortSha}</span>`));
});
