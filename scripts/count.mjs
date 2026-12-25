// 받아 둔 답 폴더에서 data/weeks와 data/breeds.json을 다시 만든다. API를 부르지 않는다. 세는 규칙(lib/breeds.mjs)을 고쳤을 때 쓴다.
//   node scripts/count.mjs <답 폴더>   (폴더 모양: <주>/<질문>.json)
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { QUESTIONS, summarize, merge, trim } from '../lib/week.mjs';

const dir = process.argv[2];
if (!dir) throw new Error('답 폴더를 적어 주십시오.');
const weeks = [];
await mkdir('data/weeks', { recursive: true });
for (const week of (await readdir(dir)).filter((w) => /^\d{4}-\d\d-\d\d$/.test(w)).sort()) {
  const w = summarize(week, await Promise.all(QUESTIONS.map(async (s) => JSON.parse(await readFile(`${dir}/${week}/${s}.json`, 'utf8')))));
  weeks.push(w);
}
const D = merge(weeks);
for (const w of trim(weeks, D)) await writeFile(`data/weeks/${w.week}.json`, `${JSON.stringify(w)}\n`);
await writeFile('data/breeds.json', `${JSON.stringify(D, null, 1)}\n`);
for (const b of D.breeds) console.log(b.name, `${b.answers}편:`, b.traits.map((t) => `${t.say} ${t.n}/${t.of}`).join(', '));
