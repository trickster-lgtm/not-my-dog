// 친구들의 개를 한 화면에 나란히 세운다. 서버가 없으므로 모인 개를 모두 링크 뒤에 싣는다.
import { petSvg } from './pet.mjs';
import { esc, josa, day, HEALTH, NAME, GENRANK } from './page.mjs';
import { tidy } from './state.mjs';

export const MOST = 12;
const MARK = { y: 'yes', n: 'no', v: 'very' };
const LETTER = { yes: 'y', no: 'n', very: 'v' };
const KEY = /^[a-z0-9]{4,8}$/;
const flat = (v) => String(v ?? '').replaceAll('~', ' ');

// 개 한 마리: { key, breed, marks, own, name, fur }
export function packGang({ id, dogs }) {
  const q = new URLSearchParams({ g: id });
  for (const d of dogs.slice(0, MOST)) {
    const m = Object.entries(d.marks).map(([t, v]) => `${t}.${LETTER[v]}`).join('_');
    q.append('d', [d.key, d.breed, m, d.fur ?? '', flat(d.name), ...d.own.map(flat)].join('~'));
  }
  return `#${q}`;
}

// 모르는 품종과 말은 버린다. 같은 개가 두 번 있으면 뒤엣것을 쓴다
export function readGang(D, hash) {
  const q = new URLSearchParams((hash ?? '').replace(/^#/, ''));
  const id = q.get('g');
  if (!KEY.test(id ?? '')) return null;
  const dogs = new Map();
  for (const line of q.getAll('d').slice(0, MOST)) {
    const [key, breed, m = '', fur = '', name = '', ...own] = line.split('~');
    const b = D.breeds.find((x) => x.id === breed);
    if (!b || !KEY.test(key)) continue;
    const marks = Object.fromEntries(m.split('_').map((x) => x.split('.')).map(([t, v]) => [t, MARK[v]]));
    dogs.set(key, { key, breed, ...tidy(b, { marks, own, name, fur }) });
  }
  return { id, dogs: [...dogs.values()] };
}

// 이 기기에 모인 개들과 링크에 실린 개들을 합친다. out: 이 기기에서 뺀 개
export function merge(old, now, out = []) {
  const m = new Map((old?.dogs ?? []).map((d) => [d.key, d]));
  for (const d of now?.dogs ?? []) m.set(d.key, d);
  return { id: (now ?? old).id, dogs: [...m.values()].filter((d) => !out.includes(d.key)).slice(0, MOST) };
}

const kinds = (D, dogs) => new Set(dogs.map((d) => D.breeds.find((b) => b.id === d.breed).kind));
export const animal = (D, dogs) => { const k = kinds(D, dogs); return k.size > 1 ? '개와 고양이' : k.has('cat') ? '고양이' : '개'; };
// own: 보는 사람의 개가 들어 있는지
export function gangName(D, { dogs }, own = false) {
  const first = dogs.find((d) => d.name)?.name;
  if (dogs.length === 1) return first ?? `${own ? '우리 집' : '친구네'} ${D.breeds.find((b) => b.id === dogs[0].breed).name}`;
  return first ? `${josa(first, '과', '와')} 친구들 모두 ${dogs.length}마리` : `친구네 ${animal(D, dogs)} ${dogs.length}마리`;
}
// fresh: 이번에 새로 온 개들
export const gangTitle = (D, g, own, fresh = []) => (fresh.length ? `${fresh.length > 1 ? `${fresh.length}마리가` : esc(josa(name(D, fresh[0]), '이', '가'))} 새로 왔어<br>이제 모두 ${g.dogs.length}마리야` : g.dogs.length > 1 ? `${esc(gangName(D, g))}<br>AI가 한 말을 주인이 고쳤어` : `${esc(gangName(D, g, own))} 옆에<br>${own ? '친구네' : '우리'} ${josa(animal(D, g.dogs), '을', '를')} 세워 봐`);

const name = (D, d) => d.name || `이름 없는 ${D.breeds.find((b) => b.id === d.breed).name}`;
const list = (a) => (a.length === 2 ? `${josa(a[0], '과', '와')} ${a[1]}` : a.join(', '));

// 관절이나 심장 같은 말을 고른 개가 있는지. 있으면 수의사 안내를 붙인다
export const hasHealth = ({ dogs }) => dogs.some((d) => HEALTH.some((id) => d.marks[id] === 'no' || d.marks[id] === 'very'));

// 여러 마리가 똑같이 깎은 말, 없으면 AI가 가장 많이 했는데 깎인 말을 수와 함께 적는다. 건강 말은 앞세우지 않는다
export function gangFact(D, { dogs }) {
  const cut = new Map();
  for (const d of dogs) {
    const b = D.breeds.find((x) => x.id === d.breed);
    for (const t of b.traits) if (d.marks[t.id] === 'no' && !HEALTH.includes(t.id)) cut.set(t.id, [...(cut.get(t.id) ?? []), { d, b, t }]);
  }
  const best = [...cut.values()].sort((x, y) => y.length - x.length || y[0].t.n / y[0].t.of - x[0].t.n / x[0].t.of)[0];
  if (!best) return '';
  const breeds = [...new Map(best.map((x) => [x.b.id, x])).values()];
  const who = best.map((x) => name(D, x.d));
  const said = breeds.slice(0, 3).map(({ b, t }) => `${esc(josa(b.name, '이', '가'))} 나온 AI 답 ${t.of}개 중 ${t.n}개`).join(', ');
  const last = who.at(-1);
  return `<p>${said}에 "${esc(best[0].t.say)}"라는 말이 있는데 <b>${esc(list(who))}${esc(josa(last, '은', '는').slice(last.length))} ${who.length > 2 ? '모두 ' : who.length === 2 ? '둘 다 ' : ''}아니야.</b></p>`;
}

// one: 그 개를 크게 보는 주소를 만드는 함수
export function gangList(D, { dogs }, one, fresh = []) {
  const li = (d) => {
    const b = D.breeds.find((x) => x.id === d.breed);
    const say = (v) => b.traits.filter((t) => d.marks[t.id] === v).map((t) => esc(t.say));
    const svg = petSvg(b, { marks: d.marks, own: d.own, fur: d.fur, only: [], title: `${name(D, d)}, ${b.name}` }).replaceAll(' role="button" tabindex="0"', '').replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ');
    return `<li><a href="${esc(one(d))}" aria-label="${esc(name(D, d))} 크게 보기">${svg}</a><b>${esc(d.name || '이름 없음')}</b> <span class="n">${esc(b.name)}</span>${fresh.includes(d) ? '<p class="new">새로 왔어</p>' : ''}${say('no').map((t) => `<p><s>${t}</s></p>`).join('')}${say('very').concat(d.own.map(esc)).map((t) => `<p class="r">${t}</p>`).join('')}<button type="button" class="more" data-out="${d.key}" aria-label="${esc(name(D, d))} 빼기">${d.name ? esc(d.name) : b.kind === 'cat' ? '이 고양이' : '이 개'} 빼기</button></li>`;
  };
  return `<p class="key"><span><i class="k no"></i>아닌 말</span><span><i class="k very"></i>완전 맞는 말</span></p><ul class="gang">${dogs.map(li).join('')}</ul>`;
}

// 링크 없이 들어왔을 때도 보이는 틀. 내용은 브라우저가 링크를 읽어 채운다
export function gangPage(D, { site, css, version }) {
  const url = `${site}/together/`;
  const desc = '친구가 보낸 개와 우리 개를 한 화면에 세우고, AI가 품종을 두고 한 말과 저마다 어디가 다른지 봐.';
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>친구네 개들과 나란히 | ${NAME}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="친구네 개들과 나란히, 너네 개도 넣어 줘">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${site}/og/together.png?${version}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../icon.svg">
<style>${css}</style>
</head>
<body class="together">
<main>
<h1 id="title">친구네 개들과<br>나란히 세워 봐</h1>
<div id="list"></div>
<div id="do"><p>우리 개에게 안 맞는 AI의 말을 깎고, 그 그림을 친구네 개 옆에 세우는 곳이야. <a href="../">우리 개부터 고치기</a></p></div>
<div id="rest"></div>
<p class="n src">출처: <a href="${GENRANK}">GenRank.com</a>. ${day(D.to)} 주까지 모은 AI 답에서 센 말이야. <a href="../">처음 화면으로</a></p>
</main>
<noscript><p class="no">친구네 개들을 보려면 자바스크립트를 켜야 해.</p></noscript>
<script type="module" src="../together.js?${version}"></script>
</body>
</html>
`;
}
