// 만든 페이지를 내 컴퓨터에서만 연다. node scripts/serve.mjs <페이지 폴더> [포트]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

export function serve(dir, port = 0) {
  const base = path.resolve(dir);
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (!p.endsWith('/') && !path.extname(p)) { res.writeHead(301, { location: `${p}/` }).end(); return; }
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(base, p);
      if (!file.startsWith(base + path.sep)) throw new Error('바깥');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPE[path.extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('없는 주소입니다.'); }
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.close(); server.closeAllConnections(); } })));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await serve(process.argv[2], Number(process.argv[3] ?? 4173))).url);
