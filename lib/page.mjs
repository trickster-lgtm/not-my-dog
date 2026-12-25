// 화면 조각. 만들 때와 브라우저에서 같은 함수를 쓴다.
import { petSvg } from './pet.mjs';

export const GENRANK = 'https://www.genrank.com/ko-kr';
export const NAME = '우리 개는 안 그래요';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const questionUrl = (slug) => `${GENRANK}/q/${encodeURIComponent(slug)}`;
export const day = (w) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;
const batchim = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
export const josa = (w, a, b) => w + (batchim(w) ? a : b);
export const pet = (b) => (b.kind === 'cat' ? '고양이' : '개');

export const changed = (b, s) => b.traits.filter((t) => ['no', 'very'].includes(s.marks[t.id])).length + s.own.length;

export function headline(b, s, mode) {
  if (mode === 'got') return `${esc(s.name ? `${s.name}네` : '친구')}가 고친<br>${esc(b.name)}입니다`;
  const who = s.name ? `우리 집 ${b.name} ${s.name}` : `우리 집 ${b.name}`;
  const n = changed(b, s);
  if (!b.traits.length) return `${esc(josa(who, '은', '는'))}<br>이런 ${pet(b)}입니다`;
  return n ? `${esc(josa(who, '은', '는'))}<br>AI의 말과 ${n}가지가 다릅니다` : `${esc(josa(who, '은', '는'))}<br>AI가 말한 그대로입니다`;
}

export function panel(D, b, s, open, k = 0) {
  const t = b.traits.find((x) => x.id === open);
  if (!t) return '';
  const q = t.quotes[k % Math.max(1, t.quotes.length)];
  const m = s.marks[t.id];
  const btn = (v, text) => `<button type="button" data-mark="${v}" aria-pressed="${m === v}">${text}</button>`;
  const cite = q ? `<blockquote>"${esc(q.sentence)}"</blockquote><p class="cite"><b>${esc(q.ai)}</b> <a href="${questionUrl(q.slug)}">${esc(D.questions[q.slug])}</a> ${day(q.week)} 주${t.quotes.length > 1 ? ' <button type="button" class="more" data-more>다른 AI의 문장</button>' : ''}</p>` : '';
  return `<h2>${esc(t.say)}</h2><p class="n">${esc(josa(b.name, '을', '를'))} 말한 AI 답 ${b.answers}편 가운데 <b>${t.n}편</b></p>${cite}<div class="ask" role="group" aria-label="우리 ${pet(b)}는 어떻습니까">${btn('yes', '맞습니다')}${btn('no', '아니라서 깎기')}${btn('very', '훨씬 더합니다')}</div>`;
}

export function mixedPanel(D, s) {
  const x = D.mixed;
  return `<h2>AI가 말해 준 것이 없어 털이 없습니다</h2><p class="n">믹스견 이름이 나온 AI 답 ${x.answers}편 가운데 성격을 적은 답은 <b>${x.described}편</b>입니다. ${x.unknown}편은 저마다 다르거나 미리 알 수 없다고 적었습니다.</p><blockquote>"${esc(x.quote.sentence)}"</blockquote><p class="cite"><b>${esc(x.quote.ai)}</b> <a href="${questionUrl(x.quote.slug)}">${esc(D.questions[x.quote.slug])}</a> ${day(x.quote.week)} 주</p>${s.own.length ? '' : '<p class="n">같이 사는 분이 직접 붙여 주십시오.</p>'}`;
}

export function notes(b, s, mode) {
  const who = s.name || `우리 ${pet(b)}`;
  const L = [];
  for (const t of b.traits) {
    const m = s.marks[t.id];
    if (m === 'no') L.push(`<li class="no"><b>${esc(t.say)}</b> AI 답 ${t.n}편에 있는 말인데 ${esc(josa(who, '은', '는'))} 아닙니다.</li>`);
    if (m === 'very') L.push(`<li class="very"><b>${esc(t.say)}</b> AI 답 ${b.answers}편 가운데 ${t.n}편에 있는 말인데 ${esc(josa(who, '은', '는'))} 훨씬 더합니다.</li>`);
  }
  for (const o of s.own) L.push(`<li class="very"><b>${esc(o)}</b> ${b.traits.length ? 'AI가 자주 한 말에는 없고' : 'AI는 말하지 않았고'} 주인이 붙였습니다.</li>`);
  const ask = mode === 'got' && L.length ? `<h2>${esc(josa(b.name, '을', '를'))} 데려오기 전에 ${esc(s.name ? `${s.name}네` : '이 친구')}에게 물어볼 것</h2>` : '';
  return `${ask}<ul class="notes">${L.join('')}</ul><p class="one">${esc(s.name || `이 ${pet(b)}`)} 한 마리의 이야기이고, ${esc(josa(b.name, '이', '가'))} 모두 그렇다는 뜻은 아닙니다.${b.traits.length ? ' 옅은 뭉치는 아직 고르지 않은 말입니다.' : ''}</p>`;
}

export function why(D, b) {
  const Q = (g) => `<a href="${questionUrl(g.slug)}">${esc(D.questions[g.slug])}</a>`;
  if (!b.traits.length) return '';
  const care = `<p>${esc(b.name)}의 특징을 적은 AI 답 ${b.described}편 가운데 짖음, 분리불안, 관절, 심장, 낯가림처럼 조심할 말이 하나라도 든 답은 <b>${b.care}편</b>입니다.</p>`;
  const g = b.gap;
  const gap = g ? `<p>묻는 말에 따라서도 달라집니다. "${esc(g.say)}"는 ${Q(g.hi)}라고 물은 답 ${g.hi.of}편 가운데 <b>${g.hi.n}편</b>에 나오고, ${Q(g.lo)}라고 물은 답 ${g.lo.of}편에는 <b>${g.lo.n ? `${g.lo.n}편` : '한 편도'}</b>${g.lo.n ? '에 나옵니다' : ' 없습니다'}.</p>` : '';
  return `<section class="why"><h2>AI는 조심할 점도<br>말해 줍니까</h2>${care}${gap}<p>나머지는 같이 사는 사람이 압니다.</p></section>`;
}

export function how(D) {
  return `<section class="how"><h2>어떻게 셌습니까</h2><p>GenRank.com API로 받은 AI 답 ${D.answers}편을 셌습니다. ${D.from.slice(0, 4)}년 ${day(D.from)} 주부터 ${day(D.to)} 주까지 ${D.weeks}주 동안 개와 고양이 품종을 물은 질문 ${Object.keys(D.questions).length}개에 나온 답입니다. 한 답에 같은 말이 여러 번 나와도 한 번만 셌습니다. 낱말 규칙으로 센 것이라 돌려 말한 것은 빠질 수 있습니다. 편수는 그 말이 나온 답의 수이고, 그 말이 사실일 확률이 아닙니다.</p><p>고른 말, 이름, 붙인 말은 이 기기와 보낸 주소에만 남고 서버로 가지 않습니다. 건강 문제는 수의사에게 물어보십시오.</p><p>자료 <a href="https://www.genrank.com/ko-kr">GenRank.com</a>. 코드는 생성형 AI Claude로 만들었습니다.</p></section>`;
}

export const picker = (D, b) => `<select id="breed" aria-label="품종 고르기" style="width:${(b.name.length * 0.9 + 0.35).toFixed(2)}em">${['dog', 'cat'].map((k) => `<optgroup label="${k === 'dog' ? '개' : '고양이'}">${D.breeds.filter((x) => x.kind === k).map((x) => `<option value="${x.id}"${x.id === b.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;

export const startTitle = (D, b) => (b.traits.length
  ? `AI가 말한 ${picker(D, b)}입니다.<br>우리 ${pet(b)}와 다르면 깎아 주십시오`
  : `AI가 말한 ${picker(D, b)}입니다.<br>어떤 ${pet(b)}인지 붙여 주십시오`);

export function html(D, b, { site, base, css, version }) {
  const s = { marks: {}, own: [], name: '' };
  const open = b.traits[0]?.id ?? null;
  const url = `${site}/${b.id === D.breeds[0].id ? '' : `${b.id}/`}`;
  const desc = b.traits.length ? `AI 답 ${b.answers}편이 말한 ${b.name}입니다. 우리 ${pet(b)}와 다른 말을 깎아 친구에게 보내 보십시오.` : `믹스견을 말한 AI 답 ${D.mixed.answers}편 가운데 성격을 적은 답은 ${D.mixed.described}편입니다. 털 없는 개에게 우리 개 이야기를 붙여 주십시오.`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI가 말한 ${esc(b.name)} | ${NAME}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="AI가 말한 ${esc(b.name)}, 우리 ${pet(b)}와 다르면 깎아 주십시오">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${site}/og/${b.id}.png?${version}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}icon.svg">
<style>${css}</style>
</head>
<body data-base="${base}" data-breed="${b.id}">
<main id="stage">
<h1 id="title">${startTitle(D, b)}</h1>
<div id="pet">${petSvg(b, { open, title: `AI가 말한 ${b.name}` })}</div>
<div id="side">
<div id="panel" aria-live="polite">${b.traits.length ? panel(D, b, s, open) : mixedPanel(D, s)}</div>
<div id="after"></div>
</div>
</main>
<div id="more">${why(D, b)}${how(D)}</div>
<noscript><p class="no">깎으려면 자바스크립트를 켜 주십시오.</p></noscript>
<script type="module" src="${base}app.js?${version}"></script>
</body>
</html>
`;
}
