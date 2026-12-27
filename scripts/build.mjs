// data/breeds.json과 data/mixed.json으로 정적 페이지를 만든다. node scripts/build.mjs --out=dist --site=https://주소
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { html, askPage, nextDay, NAME } from '../lib/page.mjs';
import { gangPage } from '../lib/gang.mjs';
import { homePage } from '../lib/home.mjs';
import { TRAITS } from '../lib/breeds.mjs';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const out = arg('out', 'dist');
const site = arg('site', 'http://127.0.0.1:4173').replace(/\/$/, '');
const D = JSON.parse(await readFile('data/breeds.json', 'utf8'));
D.mixed = JSON.parse(await readFile('data/mixed.json', 'utf8'));
D.tips = ['똑똑하다', '온순하다', '애교가 많다', '많이 움직인다', '혼자 두면 불안해한다', '짖음 주의', '사람을 잘 따른다', '고집이 있다'];
for (const t of D.tips) if (!TRAITS.some((x) => x.say === t)) throw new Error(`이름표에 없는 말: ${t}`);

const css = await readFile('web/style.css', 'utf8');
const parts = await Promise.all(['web/app.js', 'web/clip.js', 'web/together.js', 'web/home.js', 'lib/home.mjs', 'lib/pet.mjs', 'lib/page.mjs', 'lib/state.mjs', 'lib/gang.mjs', 'lib/store.mjs'].map((f) => readFile(f)));
const version = createHash('sha256').update(JSON.stringify(D)).update(css).update(Buffer.concat(parts)).digest('hex').slice(0, 8);
await mkdir(`${out}/lib`, { recursive: true });
for (const f of ['pet.mjs', 'page.mjs', 'state.mjs', 'gang.mjs', 'home.mjs', 'store.mjs']) await cp(`lib/${f}`, `${out}/lib/${f}`);
await cp('web/app.js', `${out}/app.js`);
await cp('web/clip.js', `${out}/clip.js`);
await cp('web/together.js', `${out}/together.js`);
await cp('web/home.js', `${out}/home.js`);
await cp('web/icon.svg', `${out}/icon.svg`);
// 질문마다의 그림은 페이지에 이미 들어 있으므로 브라우저가 받는 자료에서는 뺀다
await writeFile(`${out}/breeds.json`, JSON.stringify({ ...D, asks: undefined, duo: undefined }));
await writeFile(`${out}/index.html`, html(D, D.breeds[0], { site, base: './', css, version, home: true }));
for (const b of D.breeds) { await mkdir(`${out}/${b.id}`, { recursive: true }); await writeFile(`${out}/${b.id}/index.html`, html(D, b, { site, base: '../', css, version })); }
for (const a of D.asks) { await mkdir(`${out}/q/${a.slug}`, { recursive: true }); await writeFile(`${out}/q/${a.slug}/index.html`, askPage(D, a, { site, css, version })); }
await mkdir(`${out}/together`, { recursive: true });
await writeFile(`${out}/together/index.html`, gangPage(D, { site, css, version }));
await mkdir(`${out}/home`, { recursive: true });
await writeFile(`${out}/home/index.html`, homePage(D, { site, css, version }));
const pages = ['', ...D.breeds.slice(1).map((b) => `${b.id}/`), ...D.asks.map((a) => `q/${a.slug}/`), 'together/', 'home/'];
await writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${site}/${p}</loc></url>`).join('')}</urlset>\n`);
// 새 답이 오는 날 하루를 달력에 넣는 파일
const next = nextDay(D).replaceAll('-', '');
await writeFile(`${out}/next.ics`, ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//not-my-dog//KO', 'BEGIN:VEVENT', `UID:${next}@not-my-dog`, `DTSTAMP:${next}T000000Z`, `DTSTART;VALUE=DATE:${next}`, 'SUMMARY:깎은 털이 다시 자랐는지 보기', `DESCRIPTION:${site}/`, `URL:${site}/`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'));
await writeFile(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
await writeFile(`${out}/404.html`, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>없는 주소 | ${NAME}</title><meta name="description" content="없는 주소입니다."><style>${css}</style></head><body><main><div><h1>없는 주소입니다</h1><p>주소가 잘렸거나 품종 이름이 다릅니다.</p><p><a href="${site}/">처음 화면에서 품종 고르기</a></p></div></main></body></html>`);
console.log(NAME, D.to, '쪽', D.breeds.length + D.asks.length + 3, '답', D.answers, version);
