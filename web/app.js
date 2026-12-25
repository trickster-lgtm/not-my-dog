import { petSvg } from './lib/pet.mjs';
import { panel, mixedPanel, notes, headline, startTitle, askTitle, heard, esc, pet, josa } from './lib/page.mjs';
import { pack, unpack, tidy, ASK } from './lib/state.mjs';

const $ = (s) => document.querySelector(s);
const base = document.body.dataset.base;
const D = await (await fetch(`${base}breeds.json`)).json();
const b = D.breeds.find((x) => x.id === document.body.dataset.breed);
const KEY = `pet:${b.id}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = () => { try { return tidy(b, JSON.parse(localStorage.getItem(KEY))); } catch { return tidy(b, null); } };
const HEARD = `heard:${b.id}`;
const friends = () => { try { return JSON.parse(localStorage.getItem(HEARD) ?? '[]').map((h) => unpack(b, h)).filter(Boolean); } catch { return []; } };
// 받은 그림은 이 기기에 모은다. 같은 주소를 다시 열어도 한 번만 센다
function keep(h) { try { const l = JSON.parse(localStorage.getItem(HEARD) ?? '[]'); if (!l.includes(h)) localStorage.setItem(HEARD, JSON.stringify([...l, h].slice(-12))); } catch { /* 저장이 막힌 브라우저 */ } }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장이 막힌 브라우저 */ } };

const got = unpack(b, location.hash);
if (got) keep(pack(b, got));
const asked = location.hash === ASK;
let s = got ?? load();
let mode = got ? 'got' : 'cut';
let open = b.traits.find((t) => !s.marks[t.id])?.id ?? b.traits[0]?.id ?? null;
let k = 0;

const left = () => b.traits.filter((t) => !s.marks[t.id]).length;
const link = () => `${location.origin}${base}${b.id}/${pack(b, s)}`;

function ownForm() {
  const full = s.own.length >= (b.traits.length ? 3 : 8);
  const tips = b.traits.length ? [] : D.tips.filter((x) => !s.own.includes(x));
  return `<div class="own"><label for="own">AI가 안 한 말 붙이기</label><div class="line"><input id="own" maxlength="12" autocomplete="off" placeholder="${b.kind === 'cat' ? '예 상자만 보면 들어간다' : '예 청소기를 무서워한다'}"${full ? ' disabled' : ''}><button type="button" data-own${full ? ' disabled' : ''}>붙이기</button></div>${tips.length && !full ? `<div class="tips">${tips.map((x) => `<button type="button" data-tip="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}${s.own.length ? `<div class="tips">${s.own.map((x, i) => `<button type="button" data-drop="${i}">${esc(x)} 떼기</button>`).join('')}</div>` : ''}</div>`;
}

function askFriend() {
  const l = friends();
  if (asked) return '';
  return `<div class="ask-friend">${heard(b, l)}<p>${l.length ? '다른 친구에게도 물어보시겠습니까' : `${esc(josa(b.name, '을', '를'))} 데려올지 고민하고 있습니까`}</p><button type="button" data-askfriend>키우는 친구에게 물어보기</button><p class="n" id="asksay" role="status"></p></div>`;
}

function after() {
  const done = b.traits.length - left();
  if (mode === 'cut') {
    if (!b.traits.length) return `${ownForm()}${askFriend()}${s.own.length ? '<button type="button" class="go" data-finish>친구에게 보낼 그림 보기</button>' : ''}`;
    return done ? `<p class="n">${b.traits.length}가지 가운데 ${done}가지를 골랐습니다. <button type="button" class="more" data-reset>처음부터 다시</button></p><button type="button" class="go" data-finish>친구에게 보낼 그림 보기</button>${askFriend()}` : askFriend();
  }
  if (mode === 'done') return `<div class="own"><label for="name">우리 ${pet(b)} 이름</label><div class="line"><input id="name" maxlength="8" autocomplete="off" value="${esc(s.name)}" placeholder="예 콩이"></div></div>${b.traits.length ? ownForm() : ''}<button type="button" class="go" data-send>${asked ? '물어본 친구에게 보내기' : `${esc(josa(b.name, '을', '를'))} 궁금해하는 친구에게 보내기`}</button><div class="two"><button type="button" data-png>그림 저장</button><button type="button" data-back>더 고치기</button></div><p class="n" id="say" role="status"></p>`;
  return `${askFriend()}<button type="button" class="go" data-mine>우리 ${pet(b)}도 해 보기</button>`;
}

function draw() {
  const final = mode !== 'cut';
  document.body.dataset.mode = mode;
  $('#title').innerHTML = mode === 'cut' ? (asked ? askTitle(b) : startTitle(D, b)) : headline(b, s, mode);
  $('#pet').innerHTML = petSvg(b, { marks: s.marks, own: s.own, open: final ? (mode === 'got' ? open : null) : open, final, title: `AI가 말한 ${b.name}` });
  $('#panel').innerHTML = final ? notes(b, s, mode) : b.traits.length ? panel(D, b, s, open, k) : mixedPanel(D, s);
  $('#after').innerHTML = after();
}

// 깎은 털은 떨어지고, 맞는 말이면 한 번 뛰고, 더하면 부르르 떤다
function move(kind, id) {
  if (calm) return;
  const svg = $('#pet svg');
  if (kind === 'no') {
    const p = svg.querySelector(`[data-t="${id}"] path`);
    const g = p.cloneNode();
    g.setAttribute('fill', svg.dataset.fur || '#b5683a');
    g.setAttribute('stroke-dasharray', 'none');
    g.style.transformBox = 'fill-box';
    g.style.transformOrigin = 'center';
    g.style.pointerEvents = 'none';
    svg.append(g);
    g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(150px) rotate(50deg) scale(.45)', opacity: 1, offset: 0.8 }, { transform: 'translateY(170px) rotate(60deg) scale(.4)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.4,0,.9,.6)' }).onfinish = () => g.remove();
    return;
  }
  const F = kind === 'yes' ? [{ transform: 'none' }, { transform: 'translateY(-12px)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }];
  svg.animate(F, { duration: 320, easing: 'ease-out' });
}

function mark(v) {
  const id = open;
  const fur = $(`#pet [data-t="${id}"] path`).getAttribute('fill');
  if (s.marks[id] === v) delete s.marks[id]; else s.marks[id] = v;
  const put = s.marks[id];
  save();
  if (put) { const i = b.traits.findIndex((t) => t.id === id); const order = [...b.traits.slice(i + 1), ...b.traits.slice(0, i)]; open = order.find((t) => !s.marks[t.id])?.id ?? id; k = 0; }
  draw();
  if (fur !== 'none') $('#pet svg').dataset.fur = fur;
  if (put) move(put, id);
}

function addOwn(text) {
  const t = text.replace(/\s+/g, ' ').trim().slice(0, 12);
  if (!t || s.own.includes(t)) return;
  s.own.push(t);
  save();
  draw();
}

const send = () => share(link(), `${s.name ? `${s.name}네` : '우리 집'} ${b.name}입니다. AI가 말한 ${josa(b.name, '과', '와')} 다른 데를 고쳤습니다.`, '#say');
const askNow = () => share(`${location.origin}${base}${b.id}/${ASK}`, `${josa(b.name, '을', '를')} 키워 보니 AI의 말이 맞습니까. 다른 데를 고쳐서 보내 주십시오.`, '#asksay');

async function share(url, text, out) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: document.title, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); $(out).textContent = '주소를 복사했습니다. 친구에게 붙여 넣어 주십시오.'; } catch { $(out).innerHTML = `이 주소를 보내 주십시오. <a href="${esc(url)}">${esc(url)}</a>`; }
}

async function png() {
  const svg = petSvg(b, { marks: s.marks, own: s.own, final: true }).replace('<svg ', '<svg width="1000" height="1030" ');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 });
  const g = c.getContext('2d');
  g.fillStyle = '#dfe7ea'; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = '#1d2a30'; g.font = '700 62px "Noto Sans KR","Malgun Gothic",sans-serif';
  headline(b, s, 'done').split('<br>').forEach((l, i) => g.fillText(new DOMParser().parseFromString(l, 'text/html').body.textContent, 56, 104 + i * 80));
  g.drawImage(img, 40, 210);
  g.font = '400 29px "Noto Sans KR","Malgun Gothic",sans-serif';
  g.fillText(b.traits.length ? '점선은 아닌 말, 빨강은 유난한 말과 붙인 말입니다.' : `믹스견을 말한 AI 답 ${D.mixed.answers}개 가운데 성격을 적은 답은 ${D.mixed.described}개입니다.`, 56, 1272);
  g.fillText(`숫자는 그 말이 나온 AI 답의 수입니다. 자료 GenRank.com`, 56, 1314);
  const a = Object.assign(document.createElement('a'), { download: `${b.name}.png`, href: c.toDataURL('image/png') });
  a.click();
  $('#say').textContent = '그림을 저장했습니다.';
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-t],button');
  if (!t) return;
  const d = t.dataset;
  if (d.t && b.traits.some((x) => x.id === d.t)) { if (mode === 'cut') { open = d.t; k = 0; draw(); } return; }
  if (d.mark) mark(d.mark);
  else if ('more' in d) { k += 1; draw(); } else if ('finish' in d) { mode = 'done'; draw(); scrollTo({ top: 0 }); } else if ('back' in d) { mode = 'cut'; draw(); scrollTo({ top: 0 }); } else if ('reset' in d) { s = tidy(b, null); open = b.traits[0]?.id; save(); draw(); } else if ('own' in d) { addOwn($('#own').value); } else if (d.tip) addOwn(d.tip);
  else if (d.drop) { s.own.splice(Number(d.drop), 1); save(); draw(); } else if ('send' in d) send();
  else if ('askfriend' in d) askNow();
  else if ('png' in d) png();
  else if ('mine' in d) { history.replaceState(null, '', location.pathname); s = load(); mode = 'cut'; open = b.traits.find((x) => !s.marks[x.id])?.id ?? b.traits[0]?.id; draw(); scrollTo({ top: 0 }); }
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.t) { e.preventDefault(); const id = e.target.dataset.t; e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); $(`#pet [data-t="${id}"]`)?.focus(); }
  if (e.key === 'Enter' && e.target.id === 'own') { addOwn(e.target.value); $('#own')?.focus(); }
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'name') return;
  s.name = e.target.value.trim().slice(0, 8);
  save();
  $('#title').innerHTML = headline(b, s, mode);
  $('#panel').innerHTML = notes(b, s, mode);
});
document.addEventListener('change', (e) => { if (e.target.id === 'breed') location.href = `${base}${e.target.value}/`; });
addEventListener('hashchange', () => location.reload());
draw();
document.documentElement.dataset.ready = '1';
