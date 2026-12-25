import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../server.mjs';

let server;
let baseUrl;

before(async () => {
  server = createAppServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('serves the app shell and static modules with security headers', async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  const html = await response.text();
  assert.match(html, /id="app"/);
  assert.match(html, /type="module" src="\.\/js\/app.js"/);
  assert.match(html, /href="\.\/styles.css"/);
  assert.match(html, /class="app-disclaimer sidebar-disclaimer"/);
  assert.match(html, /class="app-disclaimer content-disclaimer"/);
  assert.match(html, /AI-generiert/);
  assert.doesNotMatch(html, /(?:src|href)="\//);

  const moduleResponse = await fetch(`${baseUrl}/js/app.js`);
  assert.equal(moduleResponse.status, 200);
  assert.match(moduleResponse.headers.get('content-type'), /text\/javascript/);
  assert.match(await moduleResponse.text(), /function renderOverview/);
});

test('supports HEAD without returning a body', async () => {
  const response = await fetch(`${baseUrl}/styles.css`, { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/css/);
  assert.ok(Number(response.headers.get('content-length')) > 1000);
  assert.equal(await response.text(), '');
});

test('returns useful errors for missing files, methods and malformed paths', async () => {
  const missing = await fetch(`${baseUrl}/missing.js`);
  assert.equal(missing.status, 404);

  const post = await fetch(`${baseUrl}/`, { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');

  const malformed = await fetch(`${baseUrl}/%E0%A4%A`);
  assert.equal(malformed.status, 400);
});

test('does not serve files outside the public directory', async () => {
  const response = await fetch(`${baseUrl}/..%2Fserver.mjs`);
  assert.equal(response.status, 403);
  assert.doesNotMatch(await response.text(), /createAppServer/);
});
