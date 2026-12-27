// 한 주의 답을 세어 작은 표로 만들고(summarize), 여러 주의 표를 더해 화면 자료로 만든다(merge).
// 저장소에는 이 표만 둔다. 답 전체는 두지 않고, 화면에 나오는 짧은 문장만 말 하나에 셋까지 남긴다.
import { BREEDS, TRAITS, CARE, ASKED, WORRY, DOG_QUESTIONS, CAT_QUESTIONS, OPPOSITE, ABOUT } from './breeds.mjs';
import { count, quotes, clean } from './count.mjs';

export const QUESTIONS = [...DOG_QUESTIONS, ...CAT_QUESTIONS];
const kindOf = (slug) => (DOG_QUESTIONS.includes(slug) ? 'dog' : 'cat');
const sum = (l) => l.reduce((a, b) => a + b, 0);

// results: 질문마다의 GenRank.com 응답 { question: { slug, text }, responses: [{ model_id, response_text }] }
export function summarize(week, results) {
  const answers = results.flatMap((r) => r.responses.filter((x) => x.response_text)
    .map((x) => ({ week, slug: r.question.slug, kind: kindOf(r.question.slug), question: r.question.text, model: x.model_id, text: x.response_text })));
  const all = answers.map((a) => a.text.split('\n').map(clean).join('\n')).join('\n');
  const T = count(answers);
  const by = Object.fromEntries(QUESTIONS.map((s) => [s, count(answers.filter((a) => a.slug === s))]));
  const breeds = Object.fromEntries(BREEDS.map((b) => {
    const row = T[b.id];
    const traits = Object.fromEntries(Object.entries(row.traits).map(([id, l]) => {
      const pool = [...quotes(l, id), ...QUESTIONS.flatMap((s) => quotes(l.filter((x) => x.slug === s), id))];
      const q = [...new Map(pool.map(({ ai, slug, sentence }) => [`${slug} ${sentence}`, { ai, slug, sentence }])).values()];
      for (const x of q) if (!all.includes(x.sentence)) throw new Error(`원문에 없는 문장: ${x.sentence}`);
      const n = Object.fromEntries(QUESTIONS.filter((s) => by[s][b.id].traits[id]).map((s) => [s, by[s][b.id].traits[id].length]));
      return [id, { n, ais: [...new Set(l.map((x) => x.ai))], quotes: q }];
    }));
    const care = new Set(CARE.flatMap((t) => (row.traits[t] ?? []).map((x) => `${x.slug} ${x.ai}`))).size;
    const named = Object.fromEntries(QUESTIONS.filter((s) => by[s][b.id].answers).map((s) => [s, by[s][b.id].answers]));
    return [b.id, { answers: named, described: row.described, care, traits }];
  }));
  return {
    week,
    answers: Object.fromEntries(QUESTIONS.map((s) => [s, answers.filter((a) => a.slug === s).length])),
    questions: Object.fromEntries(answers.map((a) => [a.slug, a.question])),
    breeds,
  };
}

// 처음 공개한 판의 마지막 주. 이 주부터 화면에 실은 말은 빼지 않는다
const FIRST = '2026-12-20';

export function merge(weeks) {
  const W = [...weeks].sort((a, b) => a.week.localeCompare(b.week));
  const answersOf = (id, slug) => sum(W.map((w) => w.breeds[id].answers[slug] ?? 0));
  const saidOf = (id, t, slug) => sum(W.map((w) => w.breeds[id].traits[t]?.n[slug] ?? 0));

  // 조심할 말 하나가 어떤 질문에서는 나오고 어떤 질문에서는 거의 안 나오는지, 차이가 가장 큰 것 하나.
  // 순위를 물은 질문은 성격을 적게 말하므로 뺀다
  const gap = (b) => {
    let best = null;
    for (const t of CARE) {
      const l = (b.kind === 'dog' ? DOG_QUESTIONS.filter((s) => s !== 'dogs-best-general-3') : CAT_QUESTIONS)
        .filter((slug) => !ASKED[slug]?.includes(t))
        .map((slug) => ({ slug, of: answersOf(b.id, slug), n: saidOf(b.id, t, slug) }))
        .filter((x) => x.of >= 20);
      if (l.length < 2) continue;
      l.sort((x, y) => y.n / y.of - x.n / x.of || y.of - x.of);
      const [hi, lo] = [l[0], l.at(-1)];
      const d = hi.n / hi.of - lo.n / lo.of;
      if (hi.n >= 5 && (!best || d > best.d)) best = { id: t, hi, lo, d };
    }
    return best && best.d >= 0.1 ? { id: best.id, say: TRAITS.find((x) => x.id === best.id).say, hi: best.hi, lo: best.lo } : null;
  };

  // 이 말이 가장 자주 나온 질문과 가장 뜸한 질문. 여섯에 한 번 넘게 벌어질 때만 싣는다
  const split = (b, id) => {
    const l = Object.keys(ABOUT).filter((s) => !ASKED[s]?.includes(id)).map((s) => ({ slug: s, about: ABOUT[s], n: saidOf(b.id, id, s), of: answersOf(b.id, s) })).filter((x) => x.of >= 20).sort((x, y) => y.n / y.of - x.n / x.of || y.of - x.of);
    if (l.length < 2) return {};
    const [hi, lo] = [l[0], l.at(-1)];
    return hi.n / hi.of - lo.n / lo.of >= 1 / 6 ? { split: { hi, lo, d: Math.round((hi.n / hi.of - lo.n / lo.of) * 1000) / 1000 } } : {};
  };

  const trait = (b, { id, say }) => {
    const got = [];
    const cut = split(b, id);
    // 새 주의 문장부터. 가장 자주 나온 질문의 문장이 있으면 그것이 맨 앞이다
    const all = [...W].reverse().flatMap((w) => (w.breeds[b.id].traits[id]?.quotes ?? []).map((q) => ({ ai: q.ai, week: w.week, slug: q.slug, sentence: q.sentence })));
    const top = all.find((q) => q.slug === cut.split?.hi.slug);
    for (const q of top ? [top, ...all] : all) if (got.length < 3 && !got.some((g) => g.ai === q.ai)) got.push(q);
    return {
      id, say,
      n: sum(QUESTIONS.map((s) => saidOf(b.id, id, s))),
      of: sum(QUESTIONS.map((s) => answersOf(b.id, s))),
      ...Object.fromEntries(QUESTIONS.filter((s) => ASKED[s]?.includes(id) && answersOf(b.id, s)).slice(0, 1).flatMap((s) => [['free', s], ['counted', sum(QUESTIONS.filter((q) => q !== s).map((q) => answersOf(b.id, q)))]])),
      ...cut,
      ais: new Set(W.flatMap((w) => w.breeds[b.id].traits[id]?.ais ?? [])).size,
      quotes: got,
    };
  };

  // 그림에 싣는 말. 셋보다 적게 나왔거나 드물게 나온 말, 원문을 보여 줄 수 없는 말은 싣지 않는다.
  // 한 번 실은 말은 새 주에 드물어져도 남긴다. 빼면 그 말을 깎아 보낸 링크가 깎은 자리를 잃는다
  const shown = (b) => {
    const said = (t, L) => sum(L.map((w) => sum(Object.values(w.breeds[b.id].traits[t.id]?.n ?? {}))));
    const ends = W.map((w) => w.week).filter((w) => w >= FIRST);
    return (ends.length ? ends : [W.at(-1).week]).reduce((ids, end) => {
      const L = W.filter((w) => w.week <= end);
      const of = sum(L.map((w) => sum(Object.values(w.breeds[b.id].answers))));
      const l = TRAITS.map((t) => ({ t, n: said(t, L) })).filter(({ t, n }) => n >= 3 && n / of >= 0.03 && trait(b, t).quotes.length).sort((x, y) => y.n - x.n).slice(0, 8);
      return [...new Set([...ids, ...l.map((x) => x.t.id)])].slice(0, 8);
    }, []);
  };

  const breeds = BREEDS.map((b) => {
    const answers = sum(QUESTIONS.map((s) => answersOf(b.id, s)));
    const mixed = b.id === 'mixed';
    // 많이 나온 차례. 수가 같으면 이름표에 적힌 차례다
    const keep = mixed ? [] : shown(b);
    const traits = TRAITS.filter((t) => keep.includes(t.id)).map((t) => trait(b, t)).sort((x, y) => y.n - x.n);
    // 물어볼 말은 드물게 나온 것도 수와 함께 싣는다. AI가 거의 말하지 않은 것이 물어볼 까닭이다
    const worry = mixed ? [] : Object.entries(WORRY[b.kind]).map(([id, [ask, eg, how, yn]]) => ({ ...trait(b, TRAITS.find((t) => t.id === id)), ask, eg, how, ...(yn ? { yn } : {}) })).sort((x, y) => y.n - x.n);
    // AI의 답이 서로 반대로 말한 것: { 말: 반대말과 그 수 }
    const against = {};
    if (!mixed) for (const pair of OPPOSITE) for (const [x, y] of [pair, [...pair].reverse()]) { const o = trait(b, TRAITS.find((t) => t.id === y)); if (o.n >= 3 && traits.some((t) => t.id === x)) against[x] = { say: o.say, n: o.n }; }
    return { id: b.id, name: b.name, kind: b.kind, answers, against, described: sum(W.map((w) => w.breeds[b.id].described)), care: sum(W.map((w) => w.breeds[b.id].care)), gap: mixed ? null : gap(b), traits, worry: worry.slice(0, 8), more: worry.slice(8) };
  });
  // 같은 품종을 두 가지로 물었을 때 말이 가장 크게 뒤집히는 짝. 한쪽에서 잦은 말이 다른 쪽에서는 드물고, 그 반대도 있어야 한다
  const duo = breeds.flatMap((b) => {
    const Q = QUESTIONS.filter((s) => s !== 'dogs-best-general-3' && b.id !== 'mixed' && kindOf(s) === b.kind && answersOf(b.id, s) >= 20);
    return Q.flatMap((p) => Q.filter((q) => q !== p).map((q) => {
      const T = TRAITS.filter((t) => CARE.includes(t.id) && !ASKED[p]?.includes(t.id) && !ASKED[q]?.includes(t.id)).map((t) => {
        const [x, y] = [p, q].map((s) => ({ n: saidOf(b.id, t.id, s), of: answersOf(b.id, s) }));
        return { id: t.id, say: t.say, a: x, b: y, d: x.n / x.of - y.n / y.of };
      }).sort((x, y) => y.d - x.d);
      return { breed: b.id, a: p, b: q, up: T[0], down: T.at(-1), d: Math.min(T[0].d, -T.at(-1).d) };
    }));
  }).filter((x) => x.d >= 0.15).sort((x, y) => y.d - x.d)[0] ?? null;
  // 뒤집히는 두 말에는 표를 해 두어 그 품종을 열 때 먼저 보인다
  if (duo) for (const t of breeds.find((b) => b.id === duo.breed).traits) if (t.split && [duo.up.id, duo.down.id].includes(t.id)) t.split.turn = 1;
  // 질문 하나의 답만으로 그린 개. 이름이 열 번 넘게 나오고 말이 셋 넘게 나온 품종을 많이 나온 차례로 넷까지
  const asks = QUESTIONS.map((slug) => {
    const pets = BREEDS.filter((b) => b.id !== 'mixed' && b.kind === kindOf(slug)).map((b) => {
      const of = answersOf(b.id, slug);
      const traits = TRAITS.map((t) => ({ id: t.id, say: t.say, n: ASKED[slug]?.includes(t.id) ? 0 : saidOf(b.id, t.id, slug), of })).filter((t) => t.n >= 3 && t.n / of >= 0.05).sort((x, y) => y.n - x.n).slice(0, 8);
      // 다른 질문의 답보다 이 질문의 답에서 가장 더 자주 나온 말
      const more = traits.map((t) => {
        const rest = QUESTIONS.filter((s) => s !== slug && kindOf(s) === b.kind && !ASKED[s]?.includes(t.id));
        return { say: t.say, n: t.n, of, n2: sum(rest.map((s) => saidOf(b.id, t.id, s))), of2: sum(rest.map((s) => answersOf(b.id, s))) };
      }).filter((x) => x.of2 >= 20 && x.n / x.of - x.n2 / x.of2 >= 0.1).sort((x, y) => (y.n / y.of - y.n2 / y.of2) - (x.n / x.of - x.n2 / x.of2))[0] ?? null;
      const clash = OPPOSITE.map((l) => l.map((id) => traits.find((t) => t.id === id))).find(([x, y]) => x && y);
      return { id: b.id, name: b.name, kind: b.kind, answers: of, traits, more, ...(clash ? { clash: clash.map(({ say, n }) => ({ say, n })).sort((x, y) => y.n - x.n) } : {}) };
    }).filter((p) => p.answers >= 10 && p.traits.length >= 3).sort((x, y) => y.answers - x.answers).slice(0, 4);
    return { slug, kind: kindOf(slug), text: Object.assign({}, ...W.map((w) => w.questions))[slug], of: sum(W.map((w) => w.answers[slug])), skip: TRAITS.filter((t) => ASKED[slug]?.includes(t.id)).map((t) => t.say), pets };
  }).filter((a) => a.pets.length);
  const total = (list) => sum(W.map((w) => sum(list.map((s) => w.answers[s]))));
  return { from: W[0].week, to: W.at(-1).week, weeks: W.length, answers: total(QUESTIONS), dogAnswers: total(DOG_QUESTIONS), catAnswers: total(CAT_QUESTIONS), asks, duo, questions: Object.assign({}, ...W.map((w) => w.questions)), breeds };
}

// 화면에 나오지 않는 문장은 지난 주의 표에서도 지운다. 저장소에는 화면에 있는 문장만 남는다
export function trim(weeks, D) {
  const used = new Set(D.breeds.flatMap((b) => [...b.traits, ...b.worry, ...b.more].flatMap((t) => t.quotes.map((q) => `${b.id} ${t.id} ${q.week} ${q.ai} ${q.slug} ${q.sentence}`))));
  for (const w of weeks) for (const [b, row] of Object.entries(w.breeds)) for (const [t, x] of Object.entries(row.traits)) x.quotes = x.quotes.filter((q) => used.has(`${b} ${t} ${w.week} ${q.ai} ${q.slug} ${q.sentence}`));
  return weeks;
}
