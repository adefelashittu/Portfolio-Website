// Copy dist/ to preview/ with relative links, so the site works from a sub-path or file host (the Claude artifact preview).
import { cpSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
rmSync('preview', { recursive: true, force: true }); cpSync('dist', 'preview', { recursive: true });
rmSync('preview/Resources', { recursive: true, force: true }); rmSync('preview/_redirects');
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
for (const f of walk('preview').filter(f => f.endsWith('.html'))) {
  const up = '../'.repeat(f.split('/').length - 2);
  const html = readFileSync(f, 'utf8').replace(/(href|src)="\/([^"]*)"/g, (_, a, p) => {
    const [path, hash] = p.split('#');
    const file = path === '' || path.endsWith('/') ? path + 'index.html' : path;
    return `${a}="${up}${file}${hash ? '#' + hash : ''}"`;
  });
  writeFileSync(f, html);
}
