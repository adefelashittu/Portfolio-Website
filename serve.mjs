// dev server for local preview: node serve.mjs  → http://127.0.0.1:4173
import { createServer } from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import { join, extname, resolve, sep } from 'node:path';
const T = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.pdf':'application/pdf', '.xml':'application/xml', '.txt':'text/plain' };
createServer(async (req, res) => {
  try {
    let p = resolve('dist', '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (p !== resolve('dist') && !p.startsWith(resolve('dist') + sep)) throw new Error('outside dist');
    if ((await stat(p)).isDirectory()) p = join(p, 'index.html');
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); res.end(body);
  }
  catch { res.writeHead(404, { 'content-type': 'text/html' }); res.end(await readFile('dist/404.html')); }
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'));
