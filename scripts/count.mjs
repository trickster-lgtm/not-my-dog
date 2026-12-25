// 받아 둔 답 폴더에서 data/breeds.json을 만든다. 답 원문은 옮기지 않고 센 수와 짧은 문장만 남긴다.
// node scripts/count.mjs <답 폴더>   (폴더 모양: <주>/<질문>.json)
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { BREEDS, TRAITS, CARE, ASKED, DOG_QUESTIONS, CAT_QUESTIONS } from '../lib/breeds.mjs';
import { count, quotes, clean } from '../lib/count.mjs';

const dir = process.argv[2];
const weeks = (await readdir(dir)).filter((w) => /^\d{4}-\d\d-\d\d$/.test(w)).sort();
const answers = [];
for (const week of weeks) for (const [kind, list] of [['dog', DOG_QUESTIONS], ['cat', CAT_QUESTIONS]]) for (const slug of list) {
  const j = JSON.parse(await readFile(`${dir}/${week}/${slug}.json`, 'utf8'));
  for (const r of j.responses) if (r.response_text) answers.push({ week, slug, kind, question: j.question.text, model: r.model_id, text: r.response_text });
}
const T = count(answers);
const rawOf = new Map(answers.map((a) => [`${a.week} ${a.slug} ${a.model}`, a.text.split('\n').map(clean).join('\n')]));
const all = [...rawOf.values()].join('\n');
const bySlug = Object.fromEntries([...DOG_QUESTIONS, ...CAT_QUESTIONS].map((s) => [s, count(answers.filter((a) => a.slug === s))]));
// 조심할 말 하나가 어떤 질문에서는 나오고 어떤 질문에서는 거의 안 나오는지, 차이가 가장 큰 것 하나. 순위를 물은 질문은 성격을 적게 말하므로 뺀다
function gap(b) {
  let best = null;
  for (const t of CARE) {
    const l = (b.kind === 'dog' ? DOG_QUESTIONS.filter((s) => s !== 'dogs-best-general-3') : CAT_QUESTIONS).map((slug) => ({ slug, of: bySlug[slug][b.id].answers, n: bySlug[slug][b.id].traits[t]?.length ?? 0 })).filter((x) => x.of >= 20 && !ASKED[x.slug]?.includes(t));
    if (l.length < 2) continue;
    l.sort((x, y) => y.n / y.of - x.n / x.of || y.of - x.of);
    const [hi, lo] = [l[0], l.at(-1)];
    const d = hi.n / hi.of - lo.n / lo.of;
    if (hi.n >= 5 && (!best || d > best.d)) best = { id: t, say: TRAITS.find((x) => x.id === t).say, hi, lo, d };
  }
  return best && best.d >= 0.1 ? { id: best.id, say: best.say, hi: best.hi, lo: best.lo } : null;
}
const slugs = Object.keys(bySlug);
// 그 말을 묻지 않은 답만 분모로 쓴다
const denom = (b, t) => slugs.filter((s) => !ASKED[s]?.includes(t)).reduce((n, s) => n + bySlug[s][b.id].answers, 0);
const breeds = BREEDS.map((b) => {
  const row = T[b.id];
  const care = new Set(CARE.flatMap((t) => (row.traits[t] ?? []).map((x) => `${x.week} ${x.slug} ${x.ai}`))).size;
  const traits = Object.entries(row.traits).filter(([, l]) => l.length >= 3 && l.length / row.answers >= 0.03)
    .filter(([id, l]) => quotes(l, id).length) // 원문을 보여 줄 수 없는 말은 싣지 않는다
    .sort((x, y) => y[1].length - x[1].length).slice(0, 8)
    .map(([id, l]) => ({ id, say: TRAITS.find((t) => t.id === id).say, n: l.length, of: denom(b, id), ais: new Set(l.map((x) => x.ai)).size, quotes: quotes(l, id).map(({ ai, week, slug, sentence }) => ({ ai, week, slug, sentence })) }));
  for (const t of traits) for (const q of t.quotes) if (!all.includes(q.sentence)) throw new Error(`원문에 없는 문장: ${q.sentence}`);
  return { id: b.id, name: b.name, kind: b.kind, answers: row.answers, described: row.described, care, gap: b.id === 'mixed' ? null : gap(b), traits: b.id === 'mixed' ? [] : traits };
});
const questions = Object.fromEntries(answers.map((a) => [a.slug, a.question]));
await writeFile('data/breeds.json', `${JSON.stringify({ from: weeks[0], to: weeks.at(-1), weeks: weeks.length, answers: answers.length, dogAnswers: answers.filter((a) => a.kind === 'dog').length, catAnswers: answers.filter((a) => a.kind === 'cat').length, questions, breeds }, null, 1)}\n`);
for (const b of breeds) console.log(b.gap ? `[${b.gap.say} ${b.gap.hi.slug} ${b.gap.hi.n}/${b.gap.hi.of}, ${b.gap.lo.slug} ${b.gap.lo.n}/${b.gap.lo.of}] 조심 ${b.care}` : `[없음] 조심 ${b.care}`, b.name, `${b.answers}편, 성격을 적은 답 ${b.described}편:`, b.traits.map((t) => `${t.say} ${t.n}(문장 ${t.quotes.length})`).join(', '));
