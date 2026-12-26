// 만든 폴더 안에서 끊긴 안쪽 링크, 빠진 파일, 겹치는 제목을 찾는다. 하나라도 있으면 1로 끝난다.
//   node scripts/check-links.mjs <페이지 폴더>
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'dist');
const files = (await readdir(root, { recursive: true })).map((f) => f.replaceAll('\\', '/'));
const set = new Set(files);
const bad = [];
const titles = new Map();
let links = 0;
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const html = await readFile(path.join(root, f), 'utf8');
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
  const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1];
  if (!title || !description) bad.push(`${f}: 제목이나 설명이 없음`);
  if (titles.has(title)) bad.push(`${f}: ${titles.get(title)}과 제목이 같음`);
  titles.set(title, f);
  for (const [, url] of html.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) {
    if (/^[a-z]+:/i.test(url)) continue;
    links++;
    let p = path.posix.normalize(path.posix.join(path.posix.dirname(f), decodeURIComponent(url)));
    if (url.endsWith('/') || p === '.') p = path.posix.join(p, 'index.html');
    if (!set.has(p) || !(await stat(path.join(root, p))).isFile()) bad.push(`${f}: ${url}`);
  }
  const og = /<meta property="og:image" content="https?:\/\/[^"]*\/(og\/[^"?]+)[^"]*"/.exec(html)?.[1];
  if (og && !set.has(og)) bad.push(`${f}: 공유 그림 ${og}이 없음. npm run og를 먼저 돌려야 함`);
}
console.log(`페이지 ${titles.size}장, 안쪽 링크 ${links}개, 문제 ${bad.length}건`);
bad.slice(0, 20).forEach((b) => console.log('문제:', b));
process.exitCode = bad.length ? 1 : 0;
