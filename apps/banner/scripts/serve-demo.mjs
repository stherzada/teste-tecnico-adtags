import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const PORT = Number(process.env.PORT ?? 5174);

const ROUTES = {
  '/': ['demo/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['demo/index.html', 'text/html; charset=utf-8'],
  '/banner-gpt.js': ['src/banner-gpt.js', 'text/javascript; charset=utf-8'],
};

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const route = ROUTES[pathname];

  if (!route) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Não encontrado');
    return;
  }

  const [file, contentType] = route;
  response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
  response.end(await readFile(resolve(ROOT, file)));
});

server.listen(PORT, 'localhost', () => {
  console.log(`Demonstração do banner em http://localhost:${PORT}`);
});
