import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('MIT license and project notices are consistent', async () => {
  const [license, readme, html] = await Promise.all([
    readFile(new URL('../LICENSE', import.meta.url), 'utf8'),
    readFile(new URL('../README.md', import.meta.url), 'utf8'),
    readFile(new URL('../public/index.html', import.meta.url), 'utf8')
  ]);

  assert.match(license, /^MIT License\n\nCopyright \(c\) 2026 HerrViseron\n/);
  assert.match(license, /Permission is hereby granted, free of charge/);
  assert.match(license, /to use, copy, modify, merge, publish, distribute, sublicense, and\/or sell/);
  assert.match(license, /THE SOFTWARE IS PROVIDED "AS IS"/);
  assert.match(readme, /## Lizenz\n\nDer Code steht unter der \[MIT-Lizenz\]\(LICENSE\)\.\n$/);
  assert.match(readme, /Rechte Dritter bleiben unberührt/);
  assert.doesNotMatch(readme, /nicht kommerziell|keine kommerzielle Nutzung/i);
  assert.doesNotMatch(html, /keine kommerzielle Nutzung/i);
  assert.equal(html.match(/<span>Persönliche Übung<\/span>/g)?.length, 2);
  assert.match(html, /AI-generiert/);
});
