// AI 답에서 품종마다 붙은 말을 센다. 한 답은 한 말에 한 번만 센다.
import { BREEDS, OTHERS, TRAITS, ASKED, AI_NAMES } from './breeds.mjs';

// 줄 맨 앞 이름이 이런 낱말이면 앞 품종의 설명이 이어지는 것으로 본다
const LABEL = /특징|장점|단점|성격|주의|고려|추천|관리|털|활동|운동|체중|크기|무게|훈련|외모|이유|건강|짖|성향|적합|포인트|아파트|키우|유의|한줄|지능|매력|애교|수명|대상/;
const ADVICE = /고려할 (점|사항)|선택 (기준|팁|시)|확인할|체크|참고|추천 품종|팁/;

export const clean = (line) => line
  .replace(/\[강조 표시 (시작|끝)\]/g, '').replace(/\\(?=[^\w\s가-힣])/g, '').replace(/\*/g, '').replace(/\[(\d+[, ]*)+\]/g, '').replace(/\]\([^)]*\)/g, '').replace(/[[\]]/g, '').replace(/<[^>]*>/g, '')
  .replace(/\s+/g, ' ').replace(/^[\s\-#•|]+|[\s|]+$/g, '');

// 화면에 있는 품종의 이름을 지운 뒤에도 다른 품종의 이름이 남는지
const stranger = (text) => OTHERS.test(BREEDS.reduce((s, b) => s.replace(new RegExp(b.re, 'g'), ' '), text));
const known = (text) => BREEDS.filter((b) => b.re.test(text));

// 품종 하나가 아니라 여러 품종이나 고르는 방법을 말하는 문장. 앞줄의 품종 이야기로 세지 않는다
const ANY = /TOP ?\d+｜|많은 품종은|품종을 선택할 때|원하는 성향|검증된 (아이|성묘)|까요\?$|인가요\?$|네이버 블로그|지능이 높을수록|품종일수록|같은 품종(이라도|에서도)|활동량이 많은 품종 \(|순하지만 공간과 관리 비용|털이 적게 빠지는 (품종|견종)(이라도|이라고|들은|들도|은|도) |^이 품종들은|애교를 (중요하게 본다면|중시한다면)|품종별 (성격과 특징|털 특성)|인기 순위는 단순히|^원하시면|애교 정도가 달라|이라는 이유만으로|아이들에게 가르쳐/;
const GROUP = /(대형견|중형견|소형견|대형 품종|장모종|단모종)[은도] |여부를 살펴|함께 (봐야|살펴보는)|난이도 나 |알레르기 민감도|거는 스타일$/;
const own = (text) => text.split(/(?<=[.!?])\s+/).filter((s) => !ANY.test(s) && !(GROUP.test(s) && !known(s).length)).join(' ');

// 답 하나를 [품종, 문장] 짝으로 나눈다. 누구 이야기인지 하나로 정해지지 않는 문장은 버린다
export function pairs(text) {
  const out = [];
  const named = new Set();
  let cur = null;
  let table = false;
  for (const raw of (text ?? '').split('\n')) {
    const line = clean(raw);
    if (!line) continue;
    // 표가 끝나면 표 마지막 줄의 품종 이야기도 끝난 것으로 본다
    const row = /^\s*\|/.test(raw) || (raw.match(/\|/g) ?? []).length > 1;
    if (table && !row) cur = null;
    table = row;
    const here = known(line);
    const other = stranger(line);
    here.forEach((b) => named.add(b.id));
    const heading = /^\s*(#|\d+[.)])/.test(raw);
    if (here.length === 1 && !other) {
      // "운동과 자극: 산책도 필요해요. 특히 푸들은"처럼 고르는 방법을 말하다 이름이 나온 줄은 다음 줄로 이어 가지 않는다
      const aside = here[0].id !== cur && !/^(특징|장점|단점|성격|외모|추천 이유|이유)/.test(line) && /^[^:：]{2,20}[:：] .{12,}/.test(line) && !here[0].re.test(line.slice(0, line.search(/[:：]/) + 14));
      cur = line.length < 70 && !aside ? here[0].id : null;
      out.push([here[0].id, line]);
      continue;
    }
    if (here.length || other) {
      cur = null;
      for (const s of line.split(/(?<=[.!?])\s+|(?<=[고며만],)\s*/)) {
        const h = known(s);
        if (h.length === 1 && !stranger(s)) out.push([h[0].id, s.trim()]);
      }
      continue;
    }
    const m = line.match(/^([^:：—|]{2,28}?)\s*(\([^)]*\))?\s*(:|：| — | - |\|)/);
    if (heading || (m && !LABEL.test(m[1])) || (ADVICE.test(line) && line.length < 40)) cur = null;
    else if (cur) out.push([cur, line]);
  }
  return { named, out: out.map(([id, s]) => [id, own(s)]).filter(([, s]) => s) };
}

// 되묻는 말과 일반론은 품종 이야기가 아니다
const TALK = /알려 ?주(시면|세요|면)|원하시는|원하시나요|훈련이 쉽다는 것은|좁혀 ?드/;
// 같이 살 사람이나 집, 한 문장에 같이 나온 다른 품종을 말한 토막. 그 품종의 말로 세지 않는다
const PEOPLE = /활동량이 많은 (가정|가족|집)|에너지가 넘치는 아이들|활발한 (아이들|가족)|활발한 품종의 어린 강아지|활동량이 많고 야외 활동|활발하고 사교적인 환경|차분하고 조용한 가정|차분한 성향인지 활발한 성향인지|매일 산책할 (때|수 있는 활동적인 가족)|다정한 개를 원하면 골든|친근한 외모|활발하긴 하지만 실내에서는 얌전한 편이며, 적당한 산책만으로도 에너지/g;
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
      for (const [id, s] of out) if (id === b.id) for (const t of traitsOf(s, b.kind)) if (!seen.has(t.id) && !ASKED[a.slug]?.includes(t.id)) seen.set(t.id, s);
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
    .filter((x) => x.sentence.length >= 12 && x.sentence.length <= 74 && says(t, x.sentence) && !/알레르기|않도록|지만 모두 |\||\d$|\($|[①-⑳]|\d위/.test(x.sentence) && /[다요음임함움]\.?$/.test(x.sentence))
    .sort((a, b) => b.week.localeCompare(a.week) || Math.abs(a.sentence.length - 36) - Math.abs(b.sentence.length - 36));
  for (const x of pool) if (got.length < max && !got.some((g) => g.ai === x.ai)) got.push(x);
  return got;
}
