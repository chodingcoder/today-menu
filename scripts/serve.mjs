#!/usr/bin/env node
// 내 컴퓨터에서 사이트를 띄워 보는 작은 서버입니다. 설치할 것이 없습니다.
//
//   node scripts/serve.mjs          → http://localhost:4173
//   node scripts/serve.mjs 8080     → http://localhost:8080
//
// 위치 기능은 https 나 localhost 에서만 동작하므로, 파일을 직접 여는 것보다 이 서버로 여는 편이 좋습니다.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || process.env.PORT || 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
};

const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = normalize(join(root, path));
    if (file !== root && !file.startsWith(root + sep)) throw Object.assign(new Error('밖으로 나갈 수 없습니다'), { code: 'EACCES' });
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(body);
  } catch (error) {
    const missing = error.code === 'ENOENT' || error.code === 'ENOTDIR';
    response.writeHead(missing ? 404 : 403, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(missing ? '찾을 수 없습니다' : '열 수 없습니다');
  }
});

server.listen(port, () => console.log(`오늘 메뉴는? → http://localhost:${port}`));
