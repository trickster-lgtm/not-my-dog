// 고른 것을 주소 뒤에 싣고 다시 읽는다. 모르는 값은 버린다.
const MARK = { y: 'yes', n: 'no', v: 'very' };
const LETTER = { yes: 'y', no: 'n', very: 'v' };
export const FURS = { white: '하양', cream: '크림', brown: '갈색', gray: '회색', black: '검정' };
export const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f<>\ufffd]/g, '').replace(/\s+/g, ' ').trim().match(/./gu)?.slice(0, max).join('') ?? '';

export function tidy(breed, raw) {
  const ids = new Set(breed.traits.map((t) => t.id));
  const marks = Object.fromEntries(Object.entries(raw?.marks ?? {}).filter(([id, m]) => ids.has(id) && (LETTER[m] || (breed.home && m === 'later'))));
  const own = [...new Set((Array.isArray(raw?.own) ? raw.own : []).map((x) => text(x, 12)).filter(Boolean))].slice(0, breed.traits.length ? 3 : 8);
  const s = { marks, own, name: text(raw?.name, 8), ...(Object.hasOwn(FURS, raw?.fur ?? '') ? { fur: raw.fur } : {}) };
  if (!breed.asked) return s;
  // 물음에는 한 줄씩 덧붙일 수 있다
  const tell = Object.fromEntries(Object.entries(raw?.tell ?? {}).map(([id, v]) => [id, text(v, 40)]).filter(([id, v]) => ids.has(id) && v));
  return { ...s, tell };
}

// 물을 수 있는 말 모두. 화면에는 AI가 많이 한 여덟만 나오지만, 새 주에 밀려난 말을 물은 링크도 그대로 읽는다
export const askable = (breed) => [...(breed.worry ?? []), ...(breed.more ?? [])];
// 데려오기 전인 사람이 고른 물음. 주소에는 물음과 묻는 사람 이름만 싣는다
export const packAsk = ({ ids, name }) => { const q = new URLSearchParams({ q: ids.join('.') }); if (name) q.set('w', name); return `#${q}`; };
export function readAsk(breed, hash) {
  const q = new URLSearchParams((hash ?? '').replace(/^#/, ''));
  const known = new Set(askable(breed).map((t) => t.id));
  const ids = [...new Set((q.get('q') ?? '').split('.'))].filter((x) => known.has(x)).slice(0, 5);
  return ids.length ? { ids, name: text(q.get('w'), 8) } : null;
}
// 물음을 받은 사람에게는 물어본 말만, 키우는 사람이 답할 말로 바꿔 보인다
export const askView = (breed, ids) => ({ ...breed, asked: true, traits: ids.map((id) => askable(breed).find((t) => t.id === id)).map((t) => ({ ...t, topic: t.say, say: t.ask })) });

// ask가 있으면 어떤 물음의 답인지도 싣는다
export function pack(breed, s, ask = null) {
  const q = new URLSearchParams();
  if (ask) q.set('q', ask.ids.join('.'));
  const m = breed.traits.filter((t) => s.marks[t.id]).map((t) => `${t.id}.${LETTER[s.marks[t.id]]}`).join('_');
  if (m) q.set('m', m);
  if (s.name) q.set('n', s.name);
  if (s.fur) q.set('c', s.fur);
  for (const o of s.own) q.append('o', o);
  for (const [id, v] of Object.entries(s.tell ?? {})) if (v) q.append('t', `${id}:${v}`);
  return `#${q}`;
}

export function unpack(breed, hash) {
  const q = new URLSearchParams((hash ?? '').replace(/^#/, ''));
  if (!q.has('m') && !q.has('o')) return null;
  const marks = Object.fromEntries((q.get('m') ?? '').split('_').map((x) => x.split('.')).map(([id, l]) => [id, MARK[l]]));
  const ask = readAsk(breed, hash);
  const s = tidy(ask ? askView(breed, ask.ids) : breed, { marks, own: q.getAll('o'), name: q.get('n'), fur: q.get('c'), tell: Object.fromEntries(q.getAll('t').map((x) => x.split(/:(.*)/s).slice(0, 2))) });
  // 링크가 잘려 고른 말이 하나도 남지 않았으면 읽지 못한 것이다
  if (!Object.keys(s.marks).length && !s.own.length && !Object.keys(s.tell ?? {}).length) return null;
  return ask ? { ...s, ids: ask.ids } : s;
}
