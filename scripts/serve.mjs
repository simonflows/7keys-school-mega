import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = await realpath(join(rootDir, 'dist'));
const port = Number(process.env.PORT || 4200);

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function inside(base, target) {
  const rel = relative(base, target);
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep);
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  if (!pathname.startsWith('/') || pathname.split('/').includes('..')) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  const relPath = pathname === '/' ? 'index.html' : pathname.slice(1);
  let target = resolve(distRoot, relPath);
  if (target !== distRoot && !inside(distRoot, target)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  try {
    let info = await stat(target);
    if (info.isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(302, { Location: pathname + '/' }).end();
        return;
      }
      target = join(target, 'index.html');
      info = await stat(target);
    }
    const real = await realpath(target);
    if (!inside(distRoot, real) || !info.isFile()) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const type = mimeTypes[extname(real).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(real).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Mega-site running at http://127.0.0.1:${port}`);
});
