import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

test('Pages workflow deploys public on master pushes after opt-in', async () => {
  const workflow = await readFile(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  assert.match(workflow, /^on:\s*\n\s*push:\s*\n\s*branches:\s*\n\s*-\s+master\s*\n\s*workflow_dispatch:/m);
  const guard = "if: ${{ vars.PAGES_DEPLOYMENT_ENABLED == 'true' }}";
  assert.equal(workflow.split(guard).length - 1, 2);
  assert.match(workflow, /uses: actions\/checkout@v7/);
  assert.match(workflow, /uses: actions\/configure-pages@v6/);
  assert.match(workflow, /uses: actions\/upload-pages-artifact@v5\s*\n\s*with:\s*\n\s*path: public/);
  assert.match(workflow, /uses: actions\/deploy-pages@v5/);
  assert.doesNotMatch(workflow, /actions\/(?:checkout@v4|configure-pages@v5|upload-pages-artifact@v3|deploy-pages@v4)/);
  assert.doesNotMatch(workflow, /path:\s*docs/);

  await access(new URL('../public/.nojekyll', import.meta.url));
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /src="\.\/js\/app.js"/);
  assert.match(html, /href="\.\/styles.css"/);
  assert.match(html, /AI-generiert/);
});

test('disclaimer follows the local note and has a responsive content fallback', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  const localNoteIndex = html.indexOf('100 % lokal. Ohne Konto.');
  const sidebarDisclaimerIndex = html.indexOf('app-disclaimer sidebar-disclaimer');
  const sidebarEndIndex = html.indexOf('</aside>');

  assert.ok(localNoteIndex >= 0);
  assert.ok(sidebarDisclaimerIndex > localNoteIndex);
  assert.ok(sidebarDisclaimerIndex < sidebarEndIndex);
  assert.match(html, /app-disclaimer content-disclaimer/);
  assert.doesNotMatch(css, /\.app-disclaimer\s*\{[^}]*position:\s*fixed/s);
  assert.match(css, /@media \(max-width: 1180px\)[\s\S]*?\.content-disclaimer\s*\{\s*display: flex;\s*\}/);
});

test('Pages documentation links to the online app without custom domain setup', async () => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const pagesSection = readme.split('## GitHub Pages\n')[1]?.split('## Tests und Prüfungen')[0] ?? '';
  assert.match(readme, /^Die Online-Version findest du unter https:\/\/notes\.viseron\.de$/m);
  assert.match(pagesSection, /GitHub Actions/);
  assert.doesNotMatch(pagesSection, /Custom Domain|Cloudflare|CNAME|notes\.viseron\.de/);
});
