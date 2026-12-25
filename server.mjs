import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultPublicDir = fileURLToPath(new URL('./public', import.meta.url));
const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.ico', 'image/x-icon'],
  ['.webmanifest', 'application/manifest+json']
]);

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...headers
  });
  response.end(body);
}

export function createAppServer({ publicDir = defaultPublicDir } = {}) {
  const root = path.resolve(publicDir);

  return createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      send(response, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
      return;
    }

    try {
      const url = new URL(request.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);
      const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const filePath = path.resolve(root, relativePath);

      if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
        send(response, 403, 'Forbidden');
        return;
      }

      const fileStat = await stat(filePath);
      if (!fileStat.isFile()) {
        send(response, 404, 'Not found');
        return;
      }

      const body = await readFile(filePath);
      const headers = {
        'Content-Type': mimeTypes.get(path.extname(filePath)) || 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': 'no-cache'
      };
      response.writeHead(200, {
        ...headers,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer'
      });
      response.end(request.method === 'HEAD' ? undefined : body);
    } catch (error) {
      if (error instanceof URIError) {
        send(response, 400, 'Bad request');
      } else if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
        send(response, 404, 'Not found');
      } else {
        send(response, 500, 'Internal server error');
      }
    }
  });
}

export function startServer({
  port = Number(process.env.PORT) || 3000,
  host = process.env.HOST || '127.0.0.1'
} = {}) {
  const server = createAppServer();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const address = server.address();
      const actualPort = typeof address === 'object' && address ? address.port : port;
      console.log(`MusicNoteTeacher läuft auf http://${host}:${actualPort}`);
      resolve(server);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
