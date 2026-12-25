import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

test('Pages workflow publishes public with relative assets and disclaimer', async () => {
  const workflow = await readFile(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  assert.match(workflow, /branches:\s*\n\s*- master/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /uses: actions\/upload-pages-artifact@v3\s*\n\s*with:\s*\n\s*path: public/);
  assert.match(workflow, /uses: actions\/deploy-pages@v4/);
  assert.doesNotMatch(workflow, /path:\s*docs/);

  await access(new URL('../public/.nojekyll', import.meta.url));
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /src="\.\/js\/app.js"/);
  assert.match(html, /href="\.\/styles.css"/);
  assert.match(html, /AI-generiert/);
});
