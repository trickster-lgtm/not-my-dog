// 데려오기 전에 묻던 말을, 데려온 뒤 우리 집 답과 나란히 놓는 화면. 물음과 답은 주소 뒤에 싣는다
import { petSvg } from './pet.mjs';
import { NAME, GENRANK, still, aiSaid, questionUrl, esc, josa, day, pet } from './page.mjs';
import { FURS, askView, readAsk, tidy } from './state.mjs';

const L = { yes: 'y', very: 'v', no: 'n', later: 'l' };
const MARK = { y: 'yes', v: 'very', n: 'no', l: 'later' };
const ANSWER = { yes: '맞아', no: '아니야', very: '완전 맞아', later: '아직 몰라' };
// 병원에 갔는지는 갔거나 아직 안 간 것뿐이다
const answer = (t, m) => (t.yn && m === 'later' ? '아직 안 갔어' : ANSWER[m]);
export const homeView = (b, ids) => ({ ...askView(b, ids), home: true });
const word = (v) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();

const marksOut = (ids, marks) => ids.filter((id) => L[marks[id]]).map((id) => `${id}.${L[marks[id]]}`).join('_');
const marksIn = (v) => Object.fromEntries((v ?? '').split('_').map((x) => x.split('.')).map(([id, l]) => [id, MARK[l]]));
const tellIn = (l) => Object.fromEntries(l.map((x) => x.split(/:(.*)/s).slice(0, 2)));

// s: 우리 집 답 { marks, tell, name, fur }, who: 묻던 사람 이름, from: 받을 친구가 전에 해 준 답
export function packHome(b, ids, s, who, from) {
  const q = new URLSearchParams({ b: b.id, q: ids.join('.'), m: marksOut(ids, s.marks) });
  if (s.name) q.set('n', s.name);
  if (s.fur) q.set('c', s.fur);
  if (who) q.set('w', who);
  for (const id of ids) if (s.tell?.[id]) q.append('t', `${id}:${s.tell[id]}`);
  if (from) {
    q.set('fm', marksOut(ids, from.marks));
    for (const id of ids) if (from.tell?.[id]) q.append('ft', `${id}:${from.tell[id]}`);
  }
  return `#${q}`;
}

export function readHome(D, hash) {
  const q = new URLSearchParams((hash ?? '').replace(/^#/, ''));
  const b = D.breeds.find((x) => x.id === q.get('b') && x.worry.length);
  if (!b) return null;
  const ask = readAsk(b, hash);
  if (!ask) return { b, who: '', s: null };
  const v = homeView(b, ask.ids);
  const s = tidy(v, { marks: marksIn(q.get('m')), tell: tellIn(q.getAll('t')), name: q.get('n'), fur: q.get('c') });
  // 물음이 실려 있는데 답이 하나도 없으면 링크가 잘린 것이다
  if (!Object.keys(s.marks).length && !Object.keys(s.tell).length) return { b, who: '', s: null, torn: true };
  // 답한 말만 남긴다. 답하지 않은 말은 받는 화면의 그림에도 목록에도 없다
  return { b: { ...v, traits: v.traits.filter((t) => s.marks[t.id] || s.tell[t.id]) }, who: word(q.get('w')).slice(0, 8), s, from: q.get('fm') ? tidy(v, { marks: marksIn(q.get('fm')), tell: tellIn(q.getAll('ft')) }) : null };
}

const line = (who, s, t, big = false) => { const m = s.marks[t.id], tell = esc(s.tell?.[t.id]); return m || tell ? `<p>${esc(who)}: ${m ? `<b>${answer(t, m)}</b>` : ''}${tell ? (big ? `<q>${tell}</q>` : `${m ? '. ' : ''}${tell}`) : ''}</p>` : ''; };
const said = (D, b, t) => { const q = t.quotes?.[0]; return `<p class="n">${esc(josa(b.name, '이', '가'))} 나온 ${aiSaid(t, t.topic)}.${q ? ` ${t.n > 1 ? '그중 하나는' : '그 답은'} <a href="${questionUrl(q.slug)}">${esc(D.questions[q.slug])}</a> 하고 물은 답이야.` : ''}</p>`; };
const VET = { joints: '관절', back: '허리', heart: '심장', breath: '호흡' };
export const homeVet = (b) => { const l = b.traits.filter((t) => VET[t.id]).map((t) => VET[t.id]); return l.length ? `<p class="n">${esc(josa(l.join(', '), '은', '는'))} 수의사한테 물어봐.</p>` : ''; };
// 답하지 않은 말과 아직 모르는 말은 그림에도 그렇게 적는다. 묻던 말을 그대로 두면 벌써 그런 것처럼 읽힌다
const SHORT = { joints: '관절', back: '허리', heart: '심장', breath: '호흡', brush: '빗질', active: '산책', alone: '혼자 두기', bark: '짖기', stubborn: '고집', tears: '눈물', moreshed: '털 빠지기', heat: '더위', shy: '낯가림', talk: '울기' };
const short = (b, t) => (b.kind === 'cat' && t.id === 'active' ? '놀이' : SHORT[t.id] ?? t.say);
export const homePet = (b, s) => still(petSvg({ ...b, traits: b.traits.map((t) => (['yes', 'very'].includes(s.marks[t.id]) ? t : { ...t, say: s.marks[t.id] && t.yn ? `${short(b, t)} 때문에 병원은 아직` : `${josa(short(b, t), '은', '는')} ${s.marks[t.id] ? '아직 몰라' : s.tell?.[t.id] ? '아래에 적었어' : '어때'}` })) }, { marks: s.marks, fur: s.fur, title: `${b.name} ${esc(s.name)}` }));

export const writeTitle = (b, s) => `그때 걱정하던 거<br>${esc(josa(s.name || `우리 ${pet(b)}`, '은', '는'))} 어때`;
export const readTitle = (b, s, who) => `${esc(who || '친구')}네 온 ${esc(s.name || b.name)}<br>네 답이랑 나란히`;

// 데려온 사람이 적는 목록. 친구들의 답을 바로 위에 둔다
export const writeList = (D, b, s, friends) => `<ul>${b.traits.map((t) => `<li><h2>${esc(t.say)}</h2>${friends.map((f) => line(f.name ? `${f.name}네` : '이름 없는 친구', f, t)).join('')}<div class="tell"><label for="tell-${t.id}">${esc(t.yn ? `${VET[t.id]} 때문에 병원에서 들은 말이 있으면` : t.how)}</label><input id="tell-${t.id}" data-tell="${t.id}" maxlength="40" autocomplete="off" value="${esc(s.tell?.[t.id])}" placeholder="보기: ${esc(t.yn ? '첫 검진에서 괜찮다고 했다' : t.eg)}"></div><div class="pick${t.yn ? ' two' : ''}" role="group" aria-label="${esc(t.say)}">${(t.yn ? ['yes', 'later'] : ['yes', 'no', 'later']).map((v) => `<button type="button" data-id="${t.id}" data-mark="${v}" aria-pressed="${s.marks[t.id] === v}">${answer(t, v)}</button>`).join('')}</div>${said(D, b, t)}</li>`).join('')}</ul>`;

// 답해 준 친구가 보는 목록. 친구의 답이 먼저, 데려온 개가 그 아래
export const readList = (D, b, s, from) => `<ul>${b.traits.map((t) => `<li><h2>${esc(t.say)}</h2>${from ? line('네 답', from, t, true) : ''}${line(s.name || `이 ${pet(b)}`, s, t, true)}${said(D, b, t)}</li>`).join('')}</ul>`;

export const homeForm = (b, s, who) => `<div class="own"><label for="name">우리 ${pet(b)} 이름</label><div class="line"><input id="name" maxlength="8" autocomplete="off" value="${esc(s.name)}" placeholder="보기: 콩이"></div></div><div class="own"><p><b>우리 ${pet(b)} 털색</b></p><div class="furs">${Object.entries(FURS).map(([id, name]) => `<button type="button" data-fur="${id}" aria-pressed="${s.fur === id}">${name}</button>`).join('')}</div></div><div class="own"><label for="who">내 이름</label><div class="line"><input id="who" maxlength="8" autocomplete="off" value="${esc(who)}" placeholder="보기: 민지"></div></div>`;

export function homePage(D, { site, css, version }) {
  const url = `${site}/home/`;
  const desc = '데려오기 전에 키우는 친구에게 묻던 걱정이, 데려온 우리 개나 고양이는 어떤지 나란히 적어 봐.';
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>데려온 뒤, 그때 걱정하던 거 | ${NAME}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="그때 물어본 거, 우리 집은 이래">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${site}/og/together.png?${version}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../icon.svg">
<style>${css}</style>
</head>
<body class="came">
<main>
<h1 id="title">그때 걱정하던 거<br>데려와 보니 어때</h1>
<div id="pet"></div>
<div id="list"></div>
<div id="do"><p>데려오기 전에 키우는 친구에게 묻던 걱정을, 데려온 뒤 우리 집 답과 나란히 놓는 곳이야. <a href="../">걱정부터 고르기</a></p></div>
<p class="n src">출처: <a href="${GENRANK}">GenRank.com</a>. ${day(D.to)} 주까지 모은 AI 답에서 센 수야. <a href="../">처음 화면으로</a></p>
</main>
<noscript><p class="no">우리 집 답을 적으려면 자바스크립트를 켜야 해.</p></noscript>
<script type="module" src="../home.js?${version}"></script>
</body>
</html>
`;
}
