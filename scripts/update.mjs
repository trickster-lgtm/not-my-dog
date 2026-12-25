// 새 측정 주가 끝났으면 그 주의 답을 받아 세고 data를 새로 쓴다. 이미 있는 주면 API를 한 번만 부르고 끝난다.
//   GENRANK_API_KEY=... node scripts/update.mjs
// 답 전체는 저장소에 두지 않는다. 센 수와 짧은 문장만 data/weeks에 남긴다.
import { appendFile, readFile, readdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { GenRank, readKey } from '../lib/genrank.mjs';
import { QUESTIONS, summarize, merge, trim } from '../lib/week.mjs';

const tell = async (changed) => { if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`); };
const data = process.env.SITE_DATA_DIR ?? 'data';
const have = (await readdir(`${data}/weeks`)).map((f) => f.replace('.json', '')).sort();
const api = new GenRank({ key: await readKey(), base: process.env.GENRANK_BASE || undefined, cacheDir: path.join(os.tmpdir(), 'genrank-pets'), reserve: 5 });

const { runs } = await api.get('/runs', { scope: 'national' }, { refresh: true, store: false });
const week = runs.filter((r) => r.status === 'completed').map((r) => r.week_start).sort().at(-1);
if (!week) throw new Error('끝난 측정 주가 없습니다.');
if (have.includes(week)) {
  console.log(`새 주가 없습니다. 가진 주: ${week}`);
  await tell(false);
} else {
  const { results } = await api.get('/questions/results', { slugs: QUESTIONS.join(',') }, { cost: QUESTIONS.length, store: false });
  const list = QUESTIONS.map((s) => results.find((r) => r.week_start === week && r.question.slug === s));
  // 질문이 빠지거나 답이 모자라면 앞선 주의 화면을 그대로 둔다
  const short = QUESTIONS.filter((s, i) => (list[i]?.responses ?? []).filter((x) => x.response_text).length < 5);
  if (short.length) throw new Error(`${week} 주에 답이 모자란 질문: ${short.join(', ')}. 앞선 주의 화면을 그대로 둡니다.`);
  const w = summarize(week, list);
  const old = await Promise.all(have.map(async (x) => JSON.parse(await readFile(`${data}/weeks/${x}.json`, 'utf8'))));
  const weeks = [...old, w];
  const D = merge(weeks);
  for (const x of trim(weeks, D)) await writeFile(`${data}/weeks/${x.week}.json`, `${JSON.stringify(x)}\n`);
  await writeFile(`${data}/breeds.json`, `${JSON.stringify(D, null, 1)}\n`);
  console.log(`${week} 주의 답 ${Object.values(w.answers).reduce((a, b) => a + b, 0)}편을 더했습니다. 모두 ${D.answers}편, API ${api.calls}번.`);
  await tell(true);
}
