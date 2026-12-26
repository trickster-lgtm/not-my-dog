// AI 답에서 품종마다 붙은 말을 센다. 한 답은 한 말에 한 번만 센다.
import { BREEDS, OTHERS, TRAITS, ASKED, AI_NAMES } from './breeds.mjs';

// 줄 맨 앞 이름이 이런 낱말이면 앞 품종의 설명이 이어지는 것으로 본다
const LABEL = /특징|장점|단점|성격|주의|고려|추천|관리|털|활동|운동|체중|크기|무게|훈련|외모|이유|건강|짖|성향|적합|포인트|아파트|키우|유의|한줄|지능|매력|애교|수명|대상|체구|비율|비중|모질|참고 ?사항|호환성|특이점/;
const ADVICE = /고려할 (점|사항)|선택 (기준|팁|시)|확인할|체크|참고|추천 품종|팁/;

export const clean = (line) => line
  .replace(/\[강조 표시 (시작|끝)\]/g, '').replace(/\\(?=[^\w\s가-힣])/g, '').replace(/\*/g, '').replace(/\[(\d+[, ]*)+\]/g, '').replace(/\]\([^)]*\)/g, '').replace(/[[\]]/g, '').replace(/<[^>]*>/g, '')
  .replace(/\s+/g, ' ').replace(/^[\s\-#•|]+|[\s|]+$/g, '');

// 화면에 있는 품종의 이름을 지운 뒤에도 다른 품종의 이름이 남는지
const stranger = (text) => OTHERS.test(BREEDS.reduce((s, b) => s.replace(new RegExp(b.re, 'g'), ' '), text));
const known = (text) => BREEDS.filter((b) => b.re.test(text));

// "말티즈와 비숑 프리제는", "푸들·말티즈 등은"처럼 이름이 나란히 나오면 뒤에 이어지는 말을 이름마다 나눈다. 다음 이름이 나오면 거기서 끊는다
const NAMES = new RegExp([...BREEDS.map((b) => b.re.source), OTHERS.source].join('|'), 'g');
const JOIN = /^(\s*프리제)?\s*(\([^)]*\))?\s*(,|·|\/|및|와|과|나|이나|또는|그리고|혹은)\s*(토이|미니어처|미니|스탠다드|스탠더드|골든|래브라도)?\s*$/;
const AFTER = /^(\s*프리제)?\s*(\([^)]*\))?\s*(계열|견종|품종|종)?\s*(\||:|→|등|은|는|이|가|도|처럼|같은|모두|둘 다)/;
const LIKE = new RegExp(`(${NAMES.source})(\\s*프리제)?((와|과)는? (마찬가지로|비슷하게|비슷한|똑같이|달리|다르게|다른|비교해|견주어|함께|더불어)|처럼|만큼|보다는?|못지않게)(?=[ ,])`);
export function shared(sentence) {
  const at = [...sentence.matchAll(NAMES)].map((m) => ({ ids: known(m[0]).map((b) => b.id), from: m.index, to: m.index + m[0].length }));
  const runs = [];
  for (const m of at) {
    const last = runs.at(-1);
    if (last && JOIN.test(sentence.slice(last.to, m.from))) { last.ids.push(...m.ids); last.to = m.to; last.n += 1; } else runs.push({ ...m, n: 1 });
  }
  const label = runs.length && /^[^:：]*(분리 ?불안|짖음|더위|호흡)[^:：]{0,12}[:：]\s*$/.test(sentence.slice(0, runs[0].from)) ? sentence.slice(0, runs[0].from) : '';
  const out = runs.flatMap((g, i) => {
    // 뒤에 다른 이름이 또 나오면 마지막 쉼표 뒤("활동량이 적다면")는 그 이름의 말이다
    const rest = runs[i + 1] ? sentence.slice(g.to, runs[i + 1].from).replace(/,[^,]*$/, '') : sentence.slice(g.to);
    // "말티즈는 슬개골 탈구를, 비숑은 알레르기를"처럼 하나씩 짚어도 이름마다 나눈다
    return (g.n > 1 ? AFTER : runs.length > 1 ? /^(\s*프리제)?(은|는) / : /(?!)/).test(rest) && !/^.{0,6}보다/.test(rest) ? [...new Set(g.ids)].map((id) => [id, (i ? '' : label) + sentence.slice(g.from, g.to).replace(/\([^)]*\)/g, '') + rest]) : [];
  });
  const all = sentence.match(/(?:모두|둘 다) .+$/)?.[0];
  return all && runs.length > 1 && !known(all).length ? [...out, ...[...new Set(at.flatMap((m) => m.ids))].map((id) => [id, all])] : out;
}

// 품종 하나가 아니라 여러 품종이나 고르는 방법을 말하는 문장. 앞줄의 품종 이야기로 세지 않는다
const ANY = /TOP ?\d+｜|많은 품종은|품종을 선택할 때|원하는 성향|검증된 (아이|성묘)|까요\?$|인가요\?$|네이버 블로그|지능이 높을수록|품종일수록|과하지 않은 가정|집안 분위기|^중형견 \(|같은 품종(이라도|에서도)|활동량이 많은 품종 \(|순하지만 공간과 관리 비용|털이 적게 빠지는 (품종|견종)(이라도|이라고|들은|들도|은|도) |^이 품종들은|애교를 (중요하게 본다면|중시한다면)|품종별 (성격과 특징|털 특성)|인기 순위는 단순히|^원하시면|애교 정도가 달라|이라는 이유만으로|아이들에게 가르쳐|품종뿐 아니라|품종보다 차분한|이 무조건 |활기찬 가정 ?분위기|개체마다 다르므로/;
const GROUP = /(대형견|중형견|소형견|대형 품종|장모종|단모종)[은도] |여부를 살펴|함께 (봐야|살펴보는)|난이도 나 |알레르기 민감도|거는 스타일$/;
const own = (text) => text.split(/(?<=[.!?])\s+/).filter((s) => !ANY.test(s) && !(GROUP.test(s) && !known(s).length)).join(' ');

// 답 하나를 [품종, 셀 조각, AI가 쓴 그대로의 문장] 셋으로 나눈다. 누구 이야기인지 정해지지 않는 문장은 버린다
export function pairs(text) {
  const out = [];
  const named = new Set();
  let cur = null;
  let table = false;
  for (const raw of (text ?? '').split('\n')) {
    // 설명 줄에서 "푸들과 비슷하게 털이 덜 빠진다"는 푸들이 아니라 지금 말하던 품종의 말이다
    const whole = clean(raw);
    let line = cur && LABEL.test(whole.slice(0, 12)) ? whole.replace(LIKE, '') : whole;
    if (!line) continue;
    // 표가 끝나면 표 마지막 줄의 품종 이야기도 끝난 것으로 본다
    const row = /^\s*\|/.test(raw) || (raw.match(/\|/g) ?? []).length > 1;
    if (table && !row) cur = null;
    table = row;
    // 설명 줄의 괄호 안에만 다른 이름이 나오면("말티푸는 푸들과 말티즈의 믹스") 그 괄호를 빼고 읽는다
    const flat = line.replace(/\s*\([^)]*\)/g, '');
    if (cur && LABEL.test(line.slice(0, 12)) && (known(line).length || stranger(line)) && !known(flat).length && !stranger(flat)) line = flat;
    const here = known(line);
    const other = stranger(line);
    here.forEach((b) => named.add(b.id));
    const heading = /^\s*(#|\d+[.)])/.test(raw);
    if (here.length === 1 && !other) {
      // "운동과 자극: 산책도 필요해요. 특히 푸들은"처럼 고르는 방법을 말하다 이름이 나온 줄은 다음 줄로 이어 가지 않는다
      const aside = !cur?.includes(here[0].id) && !/^(특징|장점|단점|성격|외모|추천 이유|이유)/.test(line) && /^[^:：]{2,20}[:：] .{12,}/.test(line) && !here[0].re.test(line.slice(0, line.search(/[:：]/) + 14));
      // 두 품종을 같이 설명하는 줄에서 하나만 다시 짚어도 다음 줄은 둘 다의 말이다
      if (!(cur?.length > 1 && cur.includes(here[0].id) && LABEL.test(line.slice(0, 12)))) cur = line.length < 70 && !aside ? [here[0].id] : null;
      out.push([here[0].id, line, whole]);
      continue;
    }
    if (here.length || other) {
      cur = null;
      for (const s of line.split(/(?<=[.!?])\s+|(?<=[고며만],)\s*/)) {
        const h = known(s);
        if (h.length === 1 && !stranger(s)) out.push([h[0].id, s.trim(), s.trim()]);
      }
      for (const s of line.split(/(?<=[.!?])\s+/)) out.push(...shared(s).map(([id, x]) => [id, x.trim(), s.trim()]));
      // "말티즈 / 시츄"처럼 이름만 나란히 적은 제목 아래의 설명은 그 품종 모두의 말이다
      const bare = line.replace(/\([^)]*\)/g, '');
      const lead = known(bare);
      const names = bare.replace(/^[^:：]{2,24}[:：]\s*(?=\S)/, (x) => (heading && !known(x).length ? '' : x));
      if (lead.length && lead.length + (stranger(bare) ? 1 : 0) > 1 && line.length < 70 && !names.replace(NAMES, '').replace(/프리제|\d+[.)위]|[와과및]|[^가-힣]/g, '')) cur = lead.map((b) => b.id);
      continue;
    }
    const m = line.match(/^([^:：—|]{2,28}?)\s*(\([^)]*\))?\s*(:|：| — | - |\|)/);
    if (heading || (m && !LABEL.test(m[1])) || (ADVICE.test(line) && line.length < 40 && !(m && line.length > m[0].length + 12))) cur = null;
    else if (cur) out.push(...cur.map((id) => [id, line, whole]));
  }
  return { named, out: out.map(([id, s, src]) => [id, own(s), src]).filter(([, s]) => s) };
}

// 되묻는 말과 일반론은 품종 이야기가 아니다
const TALK = /알려 ?주(시면|세요|면)|원하시는|원하시나요|훈련이 쉽다는 것은|좁혀 ?드/;
// 같이 살 사람이나 집, 한 문장에 같이 나온 다른 품종을 말한 토막. 그 품종의 말로 세지 않는다
const PEOPLE = /활기찬 집|원하는 털 관리|활동량이 많은 (가정|가족|집)|에너지가 넘치는 아이들|활발한 (아이|가족)|활발한 품종의 어린 강아지|활동량이 많고 야외 활동|활발하고 사교적인 환경|차분하고 조용한 가정|차분한 성향인지 활발한 성향인지|매일 산책할 (때|수 있는 활동적인 가족)|다정한 개를 원하면 골든|친근한 외모|활발하긴 하지만 실내에서는 얌전한 편이며, 적당한 산책만으로도 에너지/g;
const says = (t, s) => { const x = s.replace(PEOPLE, ' '); return t.re.test(x) && !(t.not && t.not.test(x)); };
export const traitsOf = (sentence, kind) => (TALK.test(sentence) ? [] : TRAITS).filter((t) => (!t.kind || t.kind === kind) && says(t, sentence));

// answers: [{ week, slug, question, model, text }]
export function count(answers) {
  const T = Object.fromEntries(BREEDS.map((b) => [b.id, { answers: 0, described: 0, traits: {} }]));
  for (const a of answers) {
    const { named, out } = pairs(a.text);
    for (const b of BREEDS) {
      if (b.kind !== a.kind || !named.has(b.id)) continue;
      const row = T[b.id];
      row.answers += 1;
      const seen = new Map();
      for (const [id, s, src] of out) if (id === b.id) for (const t of traitsOf(s, b.kind)) if (!seen.has(t.id) && !ASKED[a.slug]?.includes(t.id)) seen.set(t.id, src);
      if (seen.size) row.described += 1;
      for (const [t, s] of seen) (row.traits[t] ??= []).push({ ai: AI_NAMES[a.model] ?? a.model, week: a.week, slug: a.slug, question: a.question, sentence: s });
    }
  }
  return T;
}

// 화면에 옮길 문장: 말이 나온 자리를 품은 짧은 한 문장. 새 주의 것부터, 서로 다른 AI에서 셋까지
export function quotes(list, trait, max = 3) {
  const t = TRAITS.find((x) => x.id === trait);
  const got = [];
  const cut = (s) => s.split(/(?<=[.!?])\s+/).find((x) => says(t, x)) ?? s;
  const pool = list.map((x) => ({ ...x, sentence: cut(x.sentence).replace(/^[^:：]{1,24}[:：]\s*/, '').trim() }))
    .filter((x) => x.sentence.length >= 12 && x.sentence.length <= 74 && says(t, x.sentence) && !/알레르기|않도록|개체마다|만난다면|지만 모두 |\||\d$|\($|[①-⑳]|\d위/.test(x.sentence) && /[다요음임함움]\.?$/.test(x.sentence))
    .sort((a, b) => b.week.localeCompare(a.week) || Math.abs(a.sentence.length - 36) - Math.abs(b.sentence.length - 36));
  for (const x of pool) if (got.length < max && !got.some((g) => g.ai === x.ai)) got.push(x);
  return got;
}
