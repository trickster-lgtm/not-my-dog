// data/breeds.json과 data/mixed.json으로 정적 페이지를 만든다. node scripts/build.mjs --out=dist --site=https://주소
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { html, NAME } from '../lib/page.mjs';
import { TRAITS } from '../lib/breeds.mjs';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const out = arg('out', 'dist');
const site = arg('site', 'http://127.0.0.1:4173').replace(/\/$/, '');
const base = `${new URL(site).pathname.replace(/\/$/, '')}/`;
const D = JSON.parse(await readFile('data/breeds.json', 'utf8'));
D.mixed = JSON.parse(await readFile('data/mixed.json', 'utf8'));
const m = D.breeds.find((b) => b.id === 'mixed');
if (m.answers !== D.mixed.answers) throw new Error(`믹스견 답 수가 다릅니다. 센 수 ${m.answers}, 읽은 수 ${D.mixed.answers}. 새로 읽고 data/mixed.json을 고치십시오.`);
D.tips = ['똑똑하다', '온순하다', '애교가 많다', '많이 움직인다', '혼자 두면 불안하다', '짖음 주의', '사람을 잘 따른다', '고집이 있다'];
for (const t of D.tips) if (!TRAITS.some((x) => x.say === t)) throw new Error(`이름표에 없는 말: ${t}`);

const css = await readFile('web/style.css', 'utf8');
const parts = await Promise.all(['web/app.js', 'lib/pet.mjs', 'lib/page.mjs', 'lib/state.mjs'].map((f) => readFile(f)));
const version = createHash('sha256').update(JSON.stringify(D)).update(css).update(Buffer.concat(parts)).digest('hex').slice(0, 8);
await mkdir(`${out}/lib`, { recursive: true });
for (const f of ['pet.mjs', 'page.mjs', 'state.mjs']) await cp(`lib/${f}`, `${out}/lib/${f}`);
await cp('web/app.js', `${out}/app.js`);
await cp('web/icon.svg', `${out}/icon.svg`);
await writeFile(`${out}/breeds.json`, JSON.stringify(D));
await writeFile(`${out}/index.html`, html(D, D.breeds[0], { site, base, css, version }));
for (const b of D.breeds) { await mkdir(`${out}/${b.id}`, { recursive: true }); await writeFile(`${out}/${b.id}/index.html`, html(D, b, { site, base, css, version })); }
console.log(NAME, D.to, '쪽', D.breeds.length + 1, '답', D.answers, version);
