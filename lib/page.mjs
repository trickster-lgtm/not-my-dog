// 화면 조각. 만들 때와 브라우저에서 같은 함수를 쓴다.
import { petSvg, lookOf } from './pet.mjs';
import { askable } from './state.mjs';

export const GENRANK = 'https://www.genrank.com/ko-kr';
export const NAME = '우리 개는 안 그래요';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const questionUrl = (slug) => `${GENRANK}/q/${encodeURIComponent(slug)}`;
export const day = (w) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;
const batchim = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
export const josa = (w, a, b) => w + (batchim(w) ? a : b);
export const pet = (b) => (b.kind === 'cat' ? '고양이' : '개');

// 그림 파일의 제목이 폭을 넘지 않게 글자를 줄인다
export function fit(g, lines, max, font) { for (let n = 62; n >= 34; n -= 2) { g.font = `700 ${n}px ${font}`; if (lines.every((l) => g.measureText(l).width <= max)) return; } }

export const cutCount = (b, s) => b.traits.filter((t) => s.marks[t.id] === 'no').length;
export const moreCount = (b, s) => b.traits.filter((t) => s.marks[t.id] === 'very').length;

export function headline(b, s, mode) {
  if (mode === 'got' && b.asked) return `${esc(s.name ? `${s.name}네` : '친구네')} ${esc(josa(b.name, '은', '는'))}<br>이렇대`;
  const who = mode === 'got' ? `${s.name ? `${s.name}네` : '친구네'} ${b.name}` : s.name ? `우리 집 ${b.name} ${s.name}` : `우리 집 ${b.name}`;
  if (b.asked) return `${esc(josa(who, '은', '는'))}<br>이래`;
  const [no, more] = [cutCount(b, s), moreCount(b, s)];
  if (!b.traits.length) return `${esc(josa(who, '은', '는'))}<br>이런 ${pet(b)}야`;
  if (no && mode === 'got') return `${esc(josa(who, '은', '는'))}<br>AI 말과 ${no}가지가 달라`;
  if (no) return `${esc(who)} 그림에서<br>AI 말 ${no}가지를 깎았어`;
  const tail = more ? `AI 말 ${more}가지가 완전 맞아` : s.own.length ? `AI 말에 없던 게 ${s.own.length}가지 있어` : 'AI 말 그대로야';
  return `${esc(josa(who, '은', '는'))}<br>${tail}`;
}

const count = (b, t) => `${esc(josa(b.name, '이', '가'))} 나온 AI 답 ${t.of}개 중 ${t.n ? `<b>${t.n}개</b>에 나온 말` : '<b>하나도</b> 하지 않은 말'}`;
// 다른 답은 반대로 말했으면 그 수도 적는다
const clash = (b, t) => { const o = b.against?.[t.id]; return o && !b.asked ? `<p class="n">AI끼리 말이 달라. "${esc(o.say)}"고 한 답도 ${o.n}개야.</p>` : ''; };

const told = (t) => (t.n ? `AI 답 ${t.of}개 가운데 ${t.n}개에 나온` : `AI 답 ${t.of}개에 없는`);

// 같은 말이 질문에 따라 얼마나 다르게 나왔는지. 벌어지지 않은 말은 전체 수만 적는다
const row = (x) => `<li><span>${esc(josa(x.about, '을', '를'))} 물은 답</span> <b>${x.of}개 중 ${x.n}개</b></li>`;
const nums = (b, t) => (t.split ? `<ul class="split">${row(t.split.hi)}${row(t.split.lo)}</ul>` : `<p class="n">${count(b, t)}</p>`);
// 단추 아래에 전체 수와 뺀 것을 적는다
const base = (D, b, t) => {
  const all = `GenRank.com이 매주 모은 AI 답 중 ${esc(josa(b.name, '이', '가'))} 나온 ${t.of}개만 셌어.${t.split ? ` 그중 ${t.n}개에 나온 말이야.` : ''}`;
  const out = t.free ? `"${esc(D.questions[t.free])}"라고 물은 답은 질문에 이 말이 이미 들어 있어서 ${t.n}개에 넣지 않았어.` : '';
  const vet = vetFor(t);
  return `<p class="n free">${[all, out, vet].filter(Boolean).join(' ')}</p>`;
};
export const HEALTH = ['joints', 'back', 'heart', 'breath'];
const vetFor = (t) => (HEALTH.includes(t.id) ? '관절이나 허리, 심장, 호흡은 수의사한테 물어봐.' : '');
// 질문이 이미 물은 말이면 그 질문의 답은 세지 않았다고 적는다
const freeLine = (D, t) => (t.free ? `<p class="n">"${esc(D.questions[t.free])}"라고 물은 답은 질문에 이 말이 이미 들어 있어서 세지 않았어.</p>` : '');
const vetLine = (t) => (vetFor(t) ? `<p class="n vet">${vetFor(t)}</p>` : '');
// 처음 열어 둘 말: 물은 말에 따라 다른 걱정과 자리를 바꾸는 말, 질문에 따라 가장 크게 갈리는 말, 가장 많이 나온 말 차례
// 처음 열어 두는 말. 건강 말은 깎기부터 권하지 않도록 다른 말이 있으면 뒤로 미룬다. 친구에게 받은 물음은 물은 차례 그대로다
export const first = (b, marks = {}) => { const left = b.traits.filter((t) => !marks[t.id]); const mild = left.filter((t) => !HEALTH.includes(t.id)); const l = mild.length && !b.asked ? mild : left; return ((b.asked ? l : [...l].sort((x, y) => (y.split?.turn ?? 0) - (x.split?.turn ?? 0) || (y.split?.d ?? 0) - (x.split?.d ?? 0)))[0] ?? b.traits[0])?.id ?? null; };
const tellBox = (s, t) => `<div class="tell"><label for="tell-${t.id}">${esc(t.how)}</label><input id="tell-${t.id}" data-tell="${t.id}" maxlength="40" autocomplete="off" value="${esc(s.tell?.[t.id])}" placeholder="보기: ${esc(t.eg)}"></div>`;

export function panel(D, b, s, open, k = 0) {
  const t = b.traits.find((x) => x.id === open);
  if (!t) return '';
  const q = t.quotes[k % Math.max(1, t.quotes.length)];
  const m = s.marks[t.id];
  const btn = (v, text) => `<button type="button" data-mark="${v}" aria-pressed="${m === v}">${text}</button>`;
  const cite = q ? `<blockquote><b>${esc(q.ai)}</b> "${esc(q.sentence)}"</blockquote><p class="cite"><a href="${questionUrl(q.slug)}">${esc(D.questions[q.slug])}</a> <span class="nb">출처: GenRank.com</span> ${day(q.week)} 주${t.quotes.length > 1 ? ' <button type="button" class="more" data-more>다른 AI의 문장</button>' : ''}</p>` : '';
  const pickOne = `<div class="ask${b.asked ? ' even' : ''}" role="group" aria-label="우리 ${pet(b)}는 어때">${btn('yes', '맞아')}${btn('no', b.asked ? '아니야' : '아니야, 깎기')}${t.yn ? '' : btn('very', '완전 맞아')}</div>`;
  // 물음을 받은 친구에게는 물은 말과 적을 칸을 먼저, AI의 말은 그 아래에 보인다
  if (b.asked) return `<h2>${esc(t.say)}</h2>${tellBox(s, t)}${pickOne}<div class="said"><p class="n">${t.topic === t.say ? '' : `AI의 말로는 "${esc(t.topic)}". `}${count(b, t)}</p>${cite}${freeLine(D, t)}${vetLine(t)}</div>`;
  return `<h2>${esc(t.say)}</h2>${cite}${nums(b, t)}${clash(b, t)}${pickOne}${base(D, b, t)}`;
}

export function mixedPanel(D, s) {
  const x = D.mixed;
  return `<h2>AI가 말해 준 게 없어서 털이 없어</h2><p class="n">${day(x.to)} 주까지 믹스견 이름이 나온 AI 답 ${x.answers}개 가운데 성격을 적은 답은 <b>${x.described}개</b>야. ${x.unknown}개는 저마다 다르거나 미리 알 수 없다고 적었어.</p><blockquote>"${esc(x.quote.sentence)}"</blockquote><p class="cite"><b>${esc(x.quote.ai)}</b> <a href="${questionUrl(x.quote.slug)}">${esc(D.questions[x.quote.slug])}</a> ${day(x.quote.week)} 주</p>${s.own.length ? '' : '<p class="n">어떤 개인지 같이 사는 사람이 붙여 봐.</p>'}`;
}

const ANSWER = { yes: '맞아', no: '아니야', very: '완전 맞아' };

export function notes(b, s, mode, asker = false) {
  const who = s.name || `우리 ${pet(b)}`;
  const look = lookOf(b.id, s.fur);
  const L = [];
  for (const t of b.traits) {
    const m = s.marks[t.id];
    if (b.asked) { if (m || s.tell?.[t.id]) L.push(`<li><b>${esc(t.say)}</b>${m ? `<span class="a ${m}">${ANSWER[m]}</span>` : ''}${mode === 'done' ? tellBox(s, t) : s.tell?.[t.id] ? `<q>${esc(s.tell[t.id])}</q>` : ''}</li>`); continue; }
    if (m === 'no') L.push(`<li class="no"><b>${esc(t.say)}</b> AI 답 ${t.of}개 중 ${t.n}개에 나왔는데 ${esc(josa(who, '은', '는'))} 아니야.</li>`);
    if (m === 'very') L.push(`<li class="very"><b>${esc(t.say)}</b> AI 답 ${t.of}개 중 ${t.n}개에 나왔는데 ${esc(josa(who, '은', '는'))} 진짜 그래.</li>`);
  }
  for (const o of s.own) L.push(`<li class="very"><b>${esc(o)}</b> ${b.traits.length ? 'AI 말에 없어서' : 'AI가 말해 주지 않아서'} 주인이 붙였어.</li>`);
  const ask = mode === 'got' && L.length && !b.asked ? `<h2>${asker ? `${esc(josa(b.name, '을', '를'))} 데려오기 전에 알아 둘 ` : ''}${esc(s.name ? `${s.name}네` : '이 집')} 이야기</h2>` : '';
  const key = b.asked ? (mode === 'done' ? '<p class="n">한 줄씩 덧붙이면 묻는 사람이 정하기 쉬워.</p>' : '') : b.traits.length ? `<p class="key"><span><i class="k" style="background:${look.fur};border-color:${look.line}"></i>맞거나 안 고른 말</span><span><i class="k no"></i>아닌 말</span><span><i class="k very"></i>완전 맞는 말</span>${s.own.length ? '<span><i class="k mine"></i>붙인 말</span>' : ''}</p>` : '';
  return `${key}${ask}<ul class="notes">${L.join('')}</ul><p class="one">${esc(s.name || `이 ${pet(b)}`)} 한 마리 이야기야. ${esc(josa(b.name, '이', '가'))} 다 그렇다는 뜻은 아니야.</p>`;
}

// AI가 한 말은 묻던 말과 다를 수 있으므로 AI의 말 그대로 따옴표에 적는다
export const aiSaid = (t, say) => { const w = `"${esc(say)}"${/다$/.test(say) ? '고' : '라고'}`; return t.n ? `AI 답 ${t.of}개 중 ${t.n}개가 ${w} 했어` : `AI 답 ${t.of}개 중 ${w} 한 답은 없어`; };

// 친구들에게 들은 것을 모아 보인다. list: 친구가 보낸 { marks, own, name }
export function heard(b, list) {
  if (!list.length) return '';
  const said = (say, t, l) => `<li><b>${esc(say)}</b> <span class="n">${aiSaid(t, t.say)}.</span>${l.map((s) => `<p>${esc(s.name ? `${s.name}네` : '이름 없는 친구')}: ${s.marks[t.id] ? `<span class="a ${s.marks[t.id]}">${ANSWER[s.marks[t.id]]}</span>` : ''}${s.tell?.[t.id] ? `<q>${esc(s.tell[t.id])}</q>` : ''}</p>`).join('')}</li>`;
  const pickup = (all, from, say) => all.map((t) => [t, list.filter((s) => Boolean(s.ids) === from && (s.marks[t.id] || s.tell?.[t.id]))]).filter(([, l]) => l.length).map(([t, l]) => said(say(t), t, l)).join('');
  // 물음에 답한 것은 물은 말 그대로, 스스로 고쳐 보낸 것은 AI의 말 그대로 적는다
  const rows = pickup(askable(b), true, (t) => t.ask) + pickup(b.traits, false, (t) => t.say);
  const own = list.flatMap((s) => s.own.map((o) => `${esc(o)} (${esc(s.name || '이름 없는 친구')})`));
  return `<section class="heard"><h2>${esc(b.name)} 키우는 집에서 온 답</h2><ul>${rows}</ul>${own.length ? `<p class="n">주인이 붙인 말: ${own.join(', ')}</p>` : ''}</section>`;
}

// 물음을 받은 친구가 보는 제목. 누가 왜 묻는지부터 적는다
export const askTitle = (b, name) => `${esc(josa(name || '친구', '이', '가'))} ${esc(josa(b.name, '을', '를'))} 데려올지 고민해.<br>키워 보니 어때`;

// 데려오기 전인 사람이 물어볼 말을 고르는 칸
export function askPanel(D, b, ids, open) {
  const key = '<p class="key"><span><i class="k very"></i>물어볼 말</span><span><i class="k no"></i>AI 답 100개 중 3개에도 안 나온 말</span></p>';
  const t = b.worry.find((x) => x.id === open);
  if (!t) {
    const rare = b.worry.filter((x) => x.n / x.of < 0.03).slice(0, 2);
    const two = rare.map((x) => `"${esc(x.say)}"는 ${x.n}개`).join(', ');
    return `${key}<h2>걱정되는 말을 눌러 봐</h2><p class="n">누른 말만 키우는 친구에게 물어볼게.${two ? ` GenRank.com의 ${esc(b.name)} 답 ${b.answers}개 중 ${two}야. AI에게 듣기 어려운 말은 키우는 사람이 알아.` : ''}</p>`;
  }
  const q = t.quotes[0];
  return `${key}<h2>${esc(t.say)}</h2><p class="n">${count(b, t)}.${t.n / t.of < 0.03 ? ' AI가 드물게 한 말이라 키우는 사람한테 물어볼 만해.' : ''}</p>${q ? `<blockquote><b>${esc(q.ai)}</b> "${esc(q.sentence)}"</blockquote><p class="cite"><a href="${questionUrl(q.slug)}">${esc(D.questions[q.slug])}</a> <span class="nb">출처: GenRank.com</span> ${day(q.week)} 주</p>` : ''}${freeLine(D, t)}${vetLine(t)}${ids.includes(open) ? '' : ids.length >= 5 ? '<p>물어볼 말은 다섯 가지까지야. 빨간 말을 다시 눌러 하나를 빼면 이 말을 넣을 수 있어.</p>' : '<p>지금은 안 묻는 말이야. 다시 누르면 물어볼 말이 돼.</p>'}`;
}

// 친구에게 보낼 글. 고른 말을 키우는 사람이 바로 답할 수 있는 물음으로 바꾼다. 보내기 전에 고칠 수 있다
export const letter = (b, ids) => `${josa(b.name, '을', '를')} 데려올지 고민 중이야. 키워 보니 어떤지 알려 줘.\n${ids.map((id, i) => `${i + 1}. ${b.worry.find((t) => t.id === id).how}`).join('\n')}`;

// 깎은 말을 새 답이 또 했으면 그 자리의 털이 다시 자란다. 넓이는 새 답에서 나온 비율을 전체 비율에 견준 만큼이고, 글자가 읽히게 반지름은 0.62보다 줄이지 않는다
// seen: 지난번에 본 수. 돌려주는 값: { [말]: { d: 새 답 가운데 그 말을 한 수, of: 새 답 수, size } }
// 새로 더해진 답 가운데 이 말을 센 답의 수. 질문에 이미 들어 있던 말은 그 질문의 답을 뺀다. 모르면 0
export const countedOf = (b, t) => t.counted ?? b.answers;
const freshOf = (b, t, seen) => (t.counted === undefined ? b.answers - seen.answers : seen.of?.[t.id] === undefined ? 0 : t.counted - seen.of[t.id]);
export function grownBack(D, b, seen, marks) {
  if (!seen || !(seen.to < D.to) || b.answers <= seen.answers) return {};
  return Object.fromEntries(b.traits.filter((t) => marks[t.id] === 'no' && t.n > (seen.n[t.id] ?? Infinity)).map((t) => [t.id, { d: t.n - seen.n[t.id], of: freshOf(b, t, seen) }]).filter(([, g]) => g.of >= g.d));
}
export const grownTitle = (D, b, name) => `우리 <span class="nb">${picker(D, b)}</span>${name ? ` ${esc(name)}` : ''} 털이<br>다시 자랐어`;
// 가장 많이 또 나온 말 하나만 수를 적고, 나머지는 그림에 자란 털로 보인다
export function grownNote(D, b, grown) {
  const l = Object.entries(grown).sort((x, y) => y[1].d - x[1].d);
  const [id, g] = l[0]; const { say } = b.traits.find((t) => t.id === id);
  return `<p class="grown">${day(D.to)} 주까지 새 ${esc(b.name)} 답 ${g.of}개 중 <b>${g.d}개</b>가 또 "${esc(say)}"${/다$/.test(say) ? '고' : '라고'} 했어.${l.length > 1 ? ` 털 ${l.length}군데가 다시 자랐어.` : ''}</p>`;
}
// 새 측정 주의 답이 화면에 오르는 날. 주는 일요일에 시작해 그날 새벽에 다 재고, 이튿날인 월요일 오전에 더한다
export const nextDay = (D) => new Date(Date.parse(`${D.to}T00:00:00Z`) + 8 * 864e5).toISOString().slice(0, 10);
export const nextLine = (D, b, home, today) => { const d = nextDay(D); return d < today ? '' : `<p class="n next">${day(d)} 월요일에 새 AI 답이 와. 깎은 말을 AI가 또 하면 그 털이 다시 자라. <a href="${home}next.ics" download>달력에 넣기</a></p>`; };

// 지난번에 본 뒤 새 주가 더해졌으면 새 답에서 무엇이 나왔는지 적는다. seen: { to, answers, n: { [말]: 답 수 } }
// 깎은 말이나 물어볼 말이 있으면 그 말을 새 답도 했는지부터, 없으면 전보다 가장 잦아지거나 뜸해진 말을 적는다
export function since(D, b, seen, { cut = [], ask = [], name = '' } = {}) {
  if (!seen || !(seen.to < D.to) || b.answers <= seen.answers) return '';
  const fresh = b.answers - seen.answers;
  const all = [...new Map([...b.worry, ...b.traits].map((t) => [t.id, t])).values()].filter((t) => seen.n[t.id] !== undefined).map((t) => ({ t, d: t.n - seen.n[t.id], of: freshOf(b, t, seen), was: countedOf(b, t) - freshOf(b, t, seen) })).filter((x) => x.of > 0);
  const pick = (ids) => all.filter((x) => ids.includes(x.t.id)).sort((x, y) => y.d - x.d)[0];
    const said = (x) => `"${esc(x.t.say)}"라는 말${x.d ? `을 새 답 ${x.of}개 중 <b>${x.d}개</b>가 했어.` : `은 새 답 ${x.of}개에 없었어.`}`;
  // 새 답에서 전보다 잦아졌는지 뜸해졌는지. 열에 하나 넘게 달라질 때만 달라졌다고 적는다
  const trend = (x) => { const g = x.d / x.of - (x.t.n - x.d) / x.was; return `${Math.abs(g) < 0.1 ? '전과 비슷해' : g > 0 ? '전보다 잦아졌어' : '전보다 뜸해졌어'}(전에는 ${x.was}개 중 ${x.t.n - x.d}개).`; };
  const mine = pick(cut);
  const wait = pick(ask);
  let word = '';
  if (mine) word = `${esc(josa(name || `우리 ${pet(b)}`, '과', '와'))} 다르다고 깎은 ${said(mine)} ${trend(mine)}`;
  else if (wait) word = `물어볼 말로 고른 ${said(wait)}`;
  else if (fresh >= 10) {
    const gap = (x) => Math.abs(x.d / x.of - (x.t.n - x.d) / x.was);
    const x = all.filter((v) => b.traits.includes(v.t) && v.t.n >= 5).sort((p, q) => gap(q) - gap(p))[0];
    if (x) word = `${said(x)} ${trend(x)}`;
  }
  return `<p class="since"><b>${day(D.to)} 주까지 ${esc(b.name)} 답 ${fresh}개가 더해져 ${b.answers}개가 됐어.</b> ${word}</p>`;
}

export const tabs = (b, tab) => (b.worry.length ? `<div class="tabs" role="group" aria-label="할 일 고르기"><button type="button" data-tab="cut" aria-pressed="${tab === 'cut'}">지금 키우고 있어</button><button type="button" data-tab="ask" aria-pressed="${tab === 'ask'}">데려올지 고민 중이야</button></div>` : '');

// 같은 품종을 다르게 물은 두 그림. 자료에서 가장 크게 뒤집힌 짝 하나다
export function duo(D, b, base, home) {
  const d = D.duo;
  if (!d || !(home || d.breed === b.id)) return '';
  const p = D.breeds.find((x) => x.id === d.breed);
  const one = (slug, side, big, small) => {
    const q = D.asks.find((x) => x.slug === slug);
    const a = q?.pets.find((x) => x.id === d.breed);
    return a ? `<div><h3><a href="${questionUrl(slug)}">"${esc(D.questions[slug])}"</a></h3>${still(petSvg(a, { open: big.id, title: `이렇게 물었을 때의 ${p.name}` }))}<p>${esc(josa(p.name, '이', '가'))} 나온 답 ${big[side].of}개 가운데 <b>"${esc(big.say)}" ${big[side].n}개</b>, "${esc(small.say)}" ${small[side].n}개</p>${q.skip.length ? `<p class="n">질문에 이미 들어 있는 말(${q.skip.map(esc).join(', ')})은 빼고 그렸어.</p>` : ''}<p class="n">GenRank.com ${day(D.from)} 주부터 ${day(D.to)} 주까지</p></div>` : '';
  };
  const [l, r] = [one(d.a, 'a', d.up, d.down), one(d.b, 'b', d.down, d.up)];
  return l && r ? `<section class="duo"><h2>묻는 말을 바꾸면<br>걱정도 바뀌어</h2><p>${esc(josa(p.name, '이', '가'))} 나온 답을 질문 둘로 갈라 그렸어.</p><div class="pair">${l}${r}</div>${d.breed === b.id ? '' : `<p><a href="${base}${p.id}/">${esc(p.name)} 고치러 가기</a></p>`}</section>` : '';
}

// PC 첫 화면에만 보이는 작은 두 그림
export function peek(D, b, home) {
  const d = D.duo;
  if (!d || !(home || d.breed === b.id)) return '';
  const p = D.breeds.find((x) => x.id === d.breed);
  const one = (slug, side, big) => {
    const a = D.asks.find((x) => x.slug === slug)?.pets.find((x) => x.id === d.breed);
    return a ? `<span>"${esc(D.questions[slug])}"<b>${esc(big.say)} ${big[side].of}개 중 ${big[side].n}개</b>${still(petSvg(a, { open: big.id, only: big.id }))}</span>` : '';
  };
  const [l, r] = [one(d.a, 'a', d.up), one(d.b, 'b', d.down)];
  return l && r ? `<button type="button" id="peek" data-peek><strong>같은 ${esc(p.name)}도 묻는 말을 바꾸면 걱정이 바뀌어</strong>${l}${r}</button>` : '';
}

export function why(D, b) {
  const Q = (g) => `<a href="${questionUrl(g.slug)}">${esc(D.questions[g.slug])}</a>`;
  if (!b.traits.length || !b.care) return '';
  const care = `<p>${esc(b.name)} 이름이 나온 AI 답 ${b.answers}개를 낱말로 세니 ${b.kind === 'cat' ? '분리불안, 낯가림, 관절, 심장' : '짖음, 분리불안, 눈물 자국, 관절, 심장'}처럼 조심할 말이 하나라도 나온 답이 <b>${b.care}개</b>야.</p>`;
  const g = b.gap;
  const gap = g && D.duo?.breed !== b.id ? `<p>묻는 말에 따라서도 달라. "${esc(g.say)}"는 ${Q(g.hi)}라고 물은 답 ${g.hi.of}개 가운데 <b>${g.hi.n}개</b>에 나오고, ${Q(g.lo)}라고 물은 답 ${g.lo.of}개에는 <b>${g.lo.n ? `${g.lo.n}개` : '하나도'}</b>${g.lo.n ? '에 나와' : ' 없어'}.</p>` : '';
  return `<section class="why"><h2>AI가 조심하라고 한 말<br>얼마나 자주 나왔을까</h2>${care}${gap}</section>`;
}

export function how(D) {
  return `<section class="how"><h2>수를 어떻게 셌을까</h2><p>GenRank.com API로 받은 AI 답 ${D.answers}개를 셌습니다. ${D.from.slice(0, 4)}년 ${day(D.from)} 주부터 ${day(D.to)} 주까지 ${D.weeks}주 동안 개와 고양이 품종을 물은 질문 ${Object.keys(D.questions).length}개에 나온 답입니다. 한 답에 같은 말이 여러 번 나와도 한 번만 셌습니다. 질문이 직접 물은 말은 그 질문의 답에서 세지 않았습니다. 털 잘 안 빠지는 품종을 물은 답에서는 털 이야기를, 훈련 쉬운 품종을 물은 답에서는 똑똑하다는 말을 세지 않습니다. 낱말 규칙으로 센 것이라 돌려 말한 것은 빠집니다. 답 100개를 따로 읽어 견주니 분명히 적힌 말 100개 가운데 14개꼴로 놓쳤습니다. 실제로는 화면의 수보다 많을 수 있습니다. 숫자는 그 말이 나온 답의 수이고, 그 말이 사실일 확률이 아닙니다.</p><p>고른 말, 이름, 붙인 말, 친구에게 들은 말은 이 기기와 보낸 주소에만 남고 서버로 가지 않습니다. 건강 문제는 수의사에게 물어야 합니다.</p><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>. 기획과 그림, 화면, 코드는 생성형 AI Claude로 만들었습니다.</p></section>`;
}

const askList = (l, base) => `<ul>${l.map((a) => `<li><a href="${base}q/${a.slug}/">${esc(a.text)}</a></li>`).join('')}</ul>`;
// 질문마다의 그림으로 가는 줄. 첫 페이지에는 질문을 모두, 품종 페이지에는 그 품종이 나온 질문만 적는다
export function asks(D, b, base, home) {
  if (home) return `<section class="asks"><h2>질문 하나의 답만으로<br>그린 그림도 있어</h2><p>AI에게 이렇게 물었을 때 나온 답만 세서 그렸어.</p>${askList(D.asks, base)}</section>`;
  const l = D.asks.filter((a) => a.pets.some((p) => p.id === b.id));
  return l.length ? `<section class="asks"><h2>AI에게 다르게 물으면<br>${esc(josa(b.name, '이', '가'))} 달라져</h2><p>질문마다 그 질문의 답만 세서 그린 그림이야.</p>${askList(l, base)}</section>` : '';
}

// 품종마다의 페이지로 가는 줄. 고르는 칸과 달리 자료를 못 받았거나 자바스크립트가 꺼져 있어도 열리고, 검색엔진도 따라간다
export function kin(D, b, base) {
  const list = (kind) => `<ul>${D.breeds.filter((x) => x.kind === kind).map((x) => `<li><a href="${base}${x.id}/"${x.id === b.id ? ' aria-current="true"' : ''}>${esc(x.name)}</a></li>`).join('')}</ul>`;
  return `<section class="kin" id="kin"><h2>다른 개와 고양이는<br>AI가 뭐라고 했을까</h2><h3>개</h3>${list('dog')}<h3>고양이</h3>${list('cat')}</section>`;
}

// 누를 수 없는 그림. 뭉치에서 단추 노릇을 뗀다
export const still = (svg) => svg.replaceAll(' role="button" tabindex="0"', '');

// 질문 하나의 답만으로 그린 페이지
export function askPage(D, a, { site, css, version }) {
  const url = `${site}/q/${a.slug}/`;
  const names = a.pets.map((p) => p.name).join(', ');
  const title = `"${esc(a.text)}"라고 물으면`;
  const desc = `이 질문에 AI가 한 답 ${a.of}개만으로 그린 ${names}.`;
  const one = (p) => `<section><h2>${esc(p.name)}</h2><p class="n">이름이 나온 답 ${p.answers}개</p><a href="../../${p.id}/" aria-label="${esc(p.name)} 고치러 가기">${still(petSvg(p, { title: `이 질문의 답으로 그린 ${p.name}` }))}</a>${p.clash ? `<p>AI끼리 말이 달라. "${esc(p.clash[0].say)}"고 한 답이 ${p.clash[0].n}개, "${esc(p.clash[1].say)}"고 한 답이 ${p.clash[1].n}개야.</p>` : ''}${p.more ? `<p class="big">"${esc(p.more.say)}"는 ${esc(josa(p.name, '이', '가'))} 나온 이 질문의 답 ${p.more.of}개 가운데 <b>${p.more.n}개</b>에 있고, 다른 질문의 답 ${p.more.of2}개 가운데 <b>${p.more.n2 ? `${p.more.n2}개` : '하나도'}</b>${p.more.n2 ? '에 있어' : ' 없어'}.</p>` : ''}<p><a href="../../${p.id}/">우리 ${esc(josa(p.name, '과', '와'))} 다르면 깎기</a></p></section>`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(a.text)} AI의 답으로 그린 ${esc(names)} | ${NAME}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(a.text)} AI의 답으로 그린 ${pet(a)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${site}/og/q-${a.slug}.png?${version}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../../icon.svg">
<style>${css}</style>
</head>
<body class="question">
<main>
<h1>${title}<br>AI는 이런 ${pet(a)}를 말해</h1>
<p class="n">${D.from.slice(0, 4)}년 ${day(D.from)} 주부터 ${day(D.to)} 주까지 <a href="${questionUrl(a.slug)}">GenRank.com의 이 질문</a>에 AI가 한 답 ${a.of}개만으로 그렸어. 뭉치가 클수록 그 말이 나온 답이 많아.${a.skip.length ? ` 질문에 이미 들어 있는 말(${a.skip.map(esc).join(', ')})은 빼고 그렸어.` : ''}</p>
<div class="pets">${a.pets.map(one).join('')}</div>
<section class="asks"><h2>다르게 물으면</h2><ul>${D.asks.filter((x) => x !== a).map((x) => `<li><a href="../${x.slug}/">${esc(x.text)}</a></li>`).join('')}</ul></section>
<p class="one">숫자는 그 말이 나온 답의 수야. 그 말이 사실일 확률이나 품종의 순위가 아니야. 출처: <a href="${GENRANK}">GenRank.com</a> API.</p>
</main>
</body>
</html>
`;
}

export const picker = (D, b) => `<select id="breed" autocomplete="off" aria-label="품종 고르기" style="width:${([...b.name].reduce((n, c) => n + (c === ' ' ? 0.25 : 0.9), 0.08)).toFixed(2)}em">${['dog', 'cat'].map((k) => `<optgroup label="${k === 'dog' ? '개' : '고양이'}">${D.breeds.filter((x) => x.kind === k).map((x) => `<option value="${x.id}"${x.id === b.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;

export const startTitle = (D, b) => (b.traits.length
  ? `AI가 <span class="nb">${picker(D, b)}${josa(b.name, '을', '를').slice(b.name.length)}</span> <span class="nb">이렇게 말했어</span><br>우리 ${pet(b)}와 다르면 깎아 봐`
  : `AI가 말한 <span class="nb">${picker(D, b)}${josa(b.name, '이야', '야').slice(b.name.length)}</span><br>어떤 ${pet(b)}인지 붙여 봐`);

export const pickTitle = (D, b) => `<span class="nb">${picker(D, b)}${josa(b.name, '을', '를').slice(b.name.length)}</span> <span class="nb">데려오기 전에</span><br>키우는 친구에게 물어볼 것`;

export function html(D, b, { site, base, css, version, home = false }) {
  const s = { marks: {}, own: [], name: '' };
  const open = first(b);
  const url = `${site}/${b.id === D.breeds[0].id ? '' : `${b.id}/`}`;
  const desc = b.traits.length ? `AI 답 ${b.answers}개가 말한 ${josa(b.name, '이야', '야')}. 우리 ${pet(b)}와 다른 말을 깎아서 친구에게 보내 봐.` : `믹스견을 말한 AI 답 ${D.mixed.answers}개 가운데 성격을 적은 답은 ${D.mixed.described}개야. 털 없는 개에게 우리 개 이야기를 붙여 봐.`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${home ? `${NAME} | AI가 말한 개와 고양이를 주인이 고치는 곳` : `AI가 말한 ${esc(b.name)} | ${NAME}`}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="AI가 말한 ${esc(b.name)}, 우리 ${pet(b)}와 다르면 깎아 봐">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${site}/og/${b.id}.png?${version}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}icon.svg">
<style>${css}</style>
<noscript><style>.tabs,.ask,.more,#peek{display:none}</style></noscript>
</head>
<body data-base="${base}" data-breed="${b.id}">
<main id="stage">
<h1 id="title">${startTitle(D, b)}</h1>
<div id="tabs">${tabs(b, 'cut')}</div>
<div id="pet">${petSvg(b, { open, title: `AI가 말한 ${b.name}` })}</div>
<div id="side">
<noscript><p class="no">깎으려면 자바스크립트를 켜야 해.</p></noscript>
<div id="panel" aria-live="polite">${b.traits.length ? panel(D, b, s, open) : mixedPanel(D, s)}</div>
<div id="after"></div>
${peek(D, b, home)}
</div>
</main>
<div id="more">${duo(D, b, base, home)}${why(D, b)}${asks(D, b, base, home)}${kin(D, b, base)}${how(D)}</div>
<script type="module" src="${base}app.js?${version}"></script>
</body>
</html>
`;
}
