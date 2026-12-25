// 고른 것을 주소 뒤에 싣고 다시 읽는다. 모르는 값은 버린다.
const MARK = { y: 'yes', n: 'no', v: 'very' };
const LETTER = { yes: 'y', no: 'n', very: 'v' };
// 데려오기 전인 사람이 키우는 친구에게 보내는 주소
export const ASK = '#q=1';
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

export function tidy(breed, raw) {
  const ids = new Set(breed.traits.map((t) => t.id));
  const marks = Object.fromEntries(Object.entries(raw?.marks ?? {}).filter(([id, m]) => ids.has(id) && LETTER[m]));
  const own = [...new Set((Array.isArray(raw?.own) ? raw.own : []).map((x) => text(x, 12)).filter(Boolean))].slice(0, breed.traits.length ? 3 : 8);
  return { marks, own, name: text(raw?.name, 8) };
}

export function pack(breed, s) {
  const q = new URLSearchParams();
  const m = breed.traits.filter((t) => s.marks[t.id]).map((t) => `${t.id}.${LETTER[s.marks[t.id]]}`).join('_');
  if (m) q.set('m', m);
  if (s.name) q.set('n', s.name);
  for (const o of s.own) q.append('o', o);
  return `#${q}`;
}

export function unpack(breed, hash) {
  const q = new URLSearchParams((hash ?? '').replace(/^#/, ''));
  if (!q.has('m') && !q.has('o')) return null;
  const marks = Object.fromEntries((q.get('m') ?? '').split('_').map((x) => x.split('.')).map(([id, l]) => [id, MARK[l]]));
  return tidy(breed, { marks, own: q.getAll('o'), name: q.get('n') });
}
