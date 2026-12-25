import { petSvg } from './lib/pet.mjs';
import { panel, askPanel, mixedPanel, notes, headline, startTitle, pickTitle, askTitle, tabs, since, heard, letter, first, esc, pet, josa } from './lib/page.mjs';
import { pack, unpack, tidy, packAsk, readAsk, askView, FURS } from './lib/state.mjs';
import { MOST, merge, packGang, gangName } from './lib/gang.mjs';
import { store, newKey, myKey, gangs, loadGang, saveGang, share } from './lib/store.mjs';

const $ = (s) => document.querySelector(s);
const base = document.body.dataset.base;
// 자료를 받지 못하면 까닭과 할 일을 적는다. 첫 화면의 그림과 문장은 자료 없이도 보인다
const slow = setTimeout(() => notice('자료를 받는 데 시간이 걸리고 있어. 다 받으면 뭉치를 누를 수 있어.'), 2500);
function notice(text, retry) { $('#after').innerHTML = text ? `<p class="notice" role="status">${text}</p>${retry ? '<button type="button" class="go" id="retry">다시 받기</button>' : ''}` : ''; $('#retry')?.addEventListener('click', () => location.reload()); }
const D = await fetch(`${base}breeds.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => {
  clearTimeout(slow);
  notice(navigator.onLine ? '자료를 받지 못해서 뭉치를 누를 수 없어.' : '인터넷이 끊겨서 자료를 받지 못했어. 연결한 뒤 다시 받아 줘.', true);
  throw e;
});
clearTimeout(slow);
const B = D.breeds.find((x) => x.id === document.body.dataset.breed);
const ask = readAsk(B, location.hash); // 물음이나 답이 실린 주소로 들어왔는지
let b = ask ? askView(B, ask.ids) : B;
const KEY = `pet:${b.id}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = () => { try { return tidy(b, JSON.parse(localStorage.getItem(KEY))); } catch { return tidy(b, null); } };
const HEARD = `heard:${b.id}`;
const friends = () => { try { return JSON.parse(localStorage.getItem(HEARD) ?? '[]').map((h) => unpack(B, h)).filter(Boolean); } catch { return []; } };
// 받은 그림은 이 기기에 모은다. 같은 주소를 다시 열어도 한 번만 센다
function keep(h) { try { const l = JSON.parse(localStorage.getItem(HEARD) ?? '[]'); if (!l.includes(h)) localStorage.setItem(HEARD, JSON.stringify([...l, h].slice(-12))); } catch { /* 저장이 막힌 브라우저 */ } }
const save = () => { if (b.asked) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장이 막힌 브라우저 */ } };

const got = unpack(B, location.hash);
// 받은 개에 붙은 이름표. 내가 고친 개를 다시 연 것이면 친구 답으로 세지 않는다
const inLink = (k) => { const v = new URLSearchParams(location.hash.slice(1)).get(k) ?? ''; return /^[a-z0-9]{4,8}$/.test(v) ? v : null; };
const gotKey = inLink('k');
// 보낼 때마다 새로 붙는 모임 번호. 같은 링크를 받은 친구들이 따로 넣은 개가 나중에 한 화면에 모인다
const gotRoom = inLink('g');
if (got && !(gotKey && gotKey === myKey(B.id, false))) keep(pack(b, got, ask));
const asked = ask && !got;
let s = got ?? (asked ? tidy(b, null) : load());
// 데려오기 전인 사람이 고른 물음
const PICK = `ask:${B.id}`;
let pick = { ids: [], name: '' };
try { pick = readAsk(B, localStorage.getItem(PICK)) ?? pick; } catch { /* 저장이 막힌 브라우저 */ }
let mode = got ? 'got' : 'cut';
let open = first(b, s.marks);
let k = 0;
// 이 품종을 지난번에 언제까지의 답으로 보았는지 남겨 두고, 새 주가 더해졌으면 그 차이를 보인다
const SEEN = `seen:${B.id}`;
let seen = null;
try { seen = JSON.parse(localStorage.getItem(SEEN)); localStorage.setItem(SEEN, JSON.stringify({ to: D.to, answers: B.answers, n: Object.fromEntries([...B.worry, ...B.traits].map((t) => [t.id, t.n])) })); } catch { /* 저장이 막힌 브라우저 */ }

const left = () => b.traits.filter((t) => !s.marks[t.id]).length;
const page = (id) => new URL(`${base}${id}/`, location.href.split('#')[0]).href;
const link = () => `${page(b.id)}${pack(b, s, asked ? ask : null)}${asked ? '' : `&k=${myKey(B.id)}`}`;
// 친구네 개들 옆에 세우러 온 길이면 그 모임
const party = () => loadGang(D, store.get('join'));
const beside = (g) => (g.dogs.length > 1 ? gangName(D, g) : `${gangName(D, g)} 옆`);

function ownForm() {
  const full = s.own.length >= (b.traits.length ? 3 : 8);
  const tips = b.traits.length ? [] : D.tips.filter((x) => !s.own.includes(x));
  return `<div class="own"><label for="own">여기 없는 말 붙이기</label><div class="line"><input id="own" maxlength="12" autocomplete="off" placeholder="${b.kind === 'cat' ? '보기: 상자만 보면 들어간다' : '보기: 청소기를 무서워한다'}"${full ? ' disabled' : ''}><button type="button" data-own${full ? ' disabled' : ''}>붙이기</button></div>${tips.length && !full ? `<div class="tips">${tips.map((x) => `<button type="button" data-tip="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}${s.own.length ? `<div class="tips">${s.own.map((x, i) => `<button type="button" data-drop="${i}">${esc(x)} 떼기</button>`).join('')}</div>` : ''}</div>`;
}

function askFriend() {
  const l = friends();
  // 방금 받은 답 하나뿐이면 바로 위에 이미 적혀 있다
  const many = l.length > (mode === 'got' ? 1 : 0);
  const again = mode === 'got' && pick.ids.length > 0;
  return asked || !(many || again) ? '' : `<div class="ask-friend">${many ? heard(B, l) : ''}${pick.ids.length && l.some((x) => x.ids) ? `<a class="go link" href="${base}home/#b=${B.id}">데려왔으면 우리 답도 적어 보기</a>` : ''}${again ? '<button type="button" data-tab="ask">다른 친구에게도 묻기</button>' : ''}</div>`;
}

// 세우러 온 길이면 어디에 서는지 적고, 아니면 전에 모인 친구들로 가는 길을 둔다
function way() {
  if (asked || mode !== 'cut') return '';
  const g = party();
  if (g?.dogs.length) return `<p class="n">다 고르면 ${esc(beside(g))}에 세울 수 있어. 품종이 다르면 맨 위 품종 이름을 눌러 바꿔.</p>`;
  // 다른 품종을 두고 묻던 답이 와 있으면 그리로 가는 길을 둔다
  const wait = D.breeds.find((x) => x.id !== B.id && store.get(`ask:${x.id}`) && store.get(`heard:${x.id}`)?.includes('q='));
  const back = wait ? `<p><a href="${base}${wait.id}/">${esc(wait.name)} 키우는 집에서 온 답 보기</a></p>` : '';
  const last = loadGang(D, gangs()[0]);
  return back + (last?.dogs.length ? `<p><a href="${base}together/${packGang(last)}">${esc(gangName(D, last))} 보기</a></p>` : '');
}

// 우리 개를 친구네 개들 옆에 세우고 그 화면으로 간다
function stand() {
  const key = myKey(B.id);
  const g = party() ?? { id: store.get('join') ?? newKey(), dogs: [] };
  if (g.dogs.length >= MOST && !g.dogs.some((d) => d.key === key)) { $('#say').textContent = `${MOST}마리까지 설 수 있어. 모인 화면에서 한 마리를 빼고 다시 넣어 줘.`; return; }
  const all = merge(g, { id: g.id, dogs: [{ key, breed: B.id, ...s }] });
  saveGang(all);
  store.set('join', null);
  location.href = `${base}together/${packGang(all)}`;
}

function after() {
  if (mode === 'ask') return `${since(D, B, seen, { ask: pick.ids })}${pick.ids.length ? `<div class="own"><label for="who">내 이름</label><div class="line"><input id="who" maxlength="8" autocomplete="off" value="${esc(pick.name)}" placeholder="보기: 민지"></div></div><div class="own"><label for="letter">친구에게 보낼 글</label><textarea id="letter" rows="${pick.ids.length + 3}">${esc(letter(B, pick.ids))}</textarea></div><button type="button" class="go" data-askfriend>키우는 친구에게 ${pick.ids.length}가지 묻기</button><p class="n" id="asksay" role="status">글이랑 주소가 같이 가. 친구가 주소를 열어 답하면 여기 모이고, 바로 답장해도 돼.</p>` : ''}${askFriend()}`;
  const done = b.traits.length - left();
  if (mode === 'cut') {
    const news = asked ? '' : since(D, B, seen, { cut: Object.keys(s.marks).filter((id) => s.marks[id] === 'no'), name: s.name });
    if (!b.traits.length) return `${ownForm()}${askFriend()}${s.own.length ? '<button type="button" class="go" data-finish>친구에게 보낼 그림 보기</button>' : ''}${way()}`;
    return done ? `${news}<p class="n">${b.traits.length}가지 중 ${done}가지를 골랐어. <button type="button" class="more" data-reset>처음부터 다시</button></p><button type="button" class="go" data-finish>${asked ? `${esc(ask.name || '친구')}에게 보낼 답 보기` : '친구에게 보낼 그림 보기'}</button>${way()}${askFriend()}` : news + way() + askFriend();
  }
  if (mode === 'done') return `<div class="own"><label for="name">우리 ${pet(b)} 이름</label><div class="line"><input id="name" maxlength="8" autocomplete="off" value="${esc(s.name)}" placeholder="보기: 콩이"></div></div>${b.asked ? '' : `<div class="own"><p><b>우리 ${pet(b)} 털색</b></p><div class="furs">${Object.entries(FURS).map(([id, name]) => `<button type="button" data-fur="${id}" aria-pressed="${s.fur === id}">${name}</button>`).join('')}</div></div>`}${b.traits.length && !asked ? ownForm() : ''}${asked ? `<button type="button" class="go" data-send>${esc(ask.name || '물어본 친구')}에게 보내기</button>` : party()?.dogs.length ? `<button type="button" class="go" data-stand>${esc(beside(party()))}에 세우기</button><button type="button" class="go alt" data-send>우리 ${pet(b)}만 보내기</button>` : '<button type="button" class="go" data-send>친구에게 보내기</button><button type="button" class="go alt" data-stand>친구네 개들과 나란히 세우기</button>'}<div class="two"><button type="button" data-png>그림 저장</button><button type="button" data-back>더 고치기</button></div><p class="n" id="say" role="status"></p>`;
  if (b.asked) return askFriend();
  return `${askFriend()}<button type="button" class="go" data-mine>${esc(s.name || `이 ${pet(b)}`)} 옆에 우리 개 세우기</button>`;
}

function draw() {
  document.body.dataset.mode = mode;
  $('#tabs').innerHTML = b.asked || mode === 'done' || mode === 'got' ? '' : tabs(B, mode);
  if (mode === 'ask') {
    $('#title').innerHTML = pickTitle(D, B);
    $('#pet').innerHTML = petSvg(B, { pick: pick.ids, open, title: `${B.name}에게 물어볼 말` });
    $('#panel').innerHTML = askPanel(D, B, pick.ids, open);
    $('#after').innerHTML = after();
    return;
  }
  const final = mode !== 'cut';
  $('#title').innerHTML = mode === 'cut' ? (asked ? askTitle(b, ask.name) : startTitle(D, b)) : headline(b, s, mode);
  $('#pet').innerHTML = petSvg(b, { marks: s.marks, own: s.own, fur: s.fur, open: final ? null : open, title: `AI가 말한 ${b.name}` });
  $('#panel').innerHTML = final ? notes(b, s, mode, pick.ids.length > 0) : b.traits.length ? panel(D, b, s, open, k) : mixedPanel(D, s);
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

// 보낸 그림을 그 링크의 첫 마리로 이 기기에 남긴다. 첫 친구가 돌려보낸 링크부터 새로 온 개를 알 수 있다
const room = () => { const id = newKey(); store.set(`gang:${id}`, packGang({ id, dogs: [{ key: myKey(B.id), breed: B.id, ...s }] })); return id; };
const send = () => share(asked ? link() : `${link()}&g=${room()}`, `${s.name ? `${s.name}네` : '우리 집'} ${josa(b.name, '이야', '야')}. AI가 말한 ${josa(b.name, '과', '와')} 다른 데를 깎았어.`, '#say');
const askNow = () => share(`${page(B.id)}${packAsk(pick)}`, $('#letter').value.trim(), '#asksay');
function savePick() { try { localStorage.setItem(PICK, packAsk(pick)); } catch { /* 저장이 막힌 브라우저 */ } }
function toggle(id) {
  if (pick.ids.includes(id)) pick.ids = pick.ids.filter((x) => x !== id); else if (pick.ids.length < 5) pick.ids.push(id);
  open = id; savePick(); draw();
}

async function png() {
  const svg = petSvg(b, { marks: s.marks, own: s.own, fur: s.fur }).replace('<svg ', '<svg width="1000" height="1030" ');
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
  g.fillText(b.traits.length ? '점선은 아닌 말, 빨강은 완전 맞는 말이야.' : `믹스견을 말한 AI 답 ${D.mixed.answers}개 가운데 성격을 적은 답은 ${D.mixed.described}개야.`, 56, 1272);
  g.fillText(`숫자는 그 말이 나온 AI 답의 수. 자료 GenRank.com`, 56, 1314);
  const a = Object.assign(document.createElement('a'), { download: `${b.name}.png`, href: c.toDataURL('image/png') });
  a.click();
  $('#say').textContent = '그림을 저장했어.';
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-t],button');
  if (!t) return;
  const d = t.dataset;
  if (mode === 'ask' && d.t) { toggle(d.t); return; }
  if (d.tab) { if (location.hash) history.replaceState(null, '', location.pathname); if (got) { b = B; s = load(); } mode = d.tab; open = mode === 'ask' ? null : first(b, s.marks); draw(); scrollTo({ top: 0 }); return; }
  if (d.t && b.traits.some((x) => x.id === d.t)) { if (mode === 'cut') { open = d.t; k = 0; draw(); } return; }
  if (d.mark) mark(d.mark);
  else if ('peek' in d) document.querySelector('.duo').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  else if (d.fur) { if (s.fur === d.fur) delete s.fur; else s.fur = d.fur; save(); draw(); $(`[data-fur=${d.fur}]`)?.focus({ preventScroll: true }); }
  else if ('more' in d) { k += 1; draw(); } else if ('finish' in d) { mode = 'done'; draw(); scrollTo({ top: 0 }); } else if ('back' in d) { mode = 'cut'; draw(); scrollTo({ top: 0 }); } else if ('reset' in d) { s = tidy(b, null); open = first(b); save(); draw(); } else if ('own' in d) { addOwn($('#own').value); } else if (d.tip) addOwn(d.tip);
  else if (d.drop) { s.own.splice(Number(d.drop), 1); save(); draw(); } else if ('send' in d) send();
  else if ('stand' in d) stand();
  else if ('askfriend' in d) askNow();
  else if ('png' in d) png();
  else if ('mine' in d) { if (got && !b.asked) { const g = merge(loadGang(D, gotRoom), { id: gotRoom ?? newKey(), dogs: [{ key: gotKey ?? newKey(), breed: B.id, ...got }] }); saveGang(g); store.set('join', g.id); } history.replaceState(null, '', location.pathname); b = B; s = load(); mode = 'cut'; open = first(b, s.marks); draw(); scrollTo({ top: 0 }); }
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.t) { e.preventDefault(); const id = e.target.dataset.t; e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); $(`#pet [data-t="${id}"]`)?.focus(); }
  if (e.key === 'Enter' && e.target.id === 'own') { addOwn(e.target.value); $('#own')?.focus(); }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.tell) { s.tell = { ...s.tell, [e.target.dataset.tell]: e.target.value.trim().slice(0, 40) }; return; }
  if (e.target.id === 'who') { pick.name = e.target.value.trim().slice(0, 8); savePick(); return; }
  if (e.target.id !== 'name') return;
  s.name = e.target.value.trim().slice(0, 8);
  save();
  $('#title').innerHTML = headline(b, s, mode);
  $('#panel').innerHTML = notes(b, s, mode, pick.ids.length > 0);
});
document.addEventListener('change', (e) => { if (e.target.id === 'breed') location.href = page(e.target.value); });
addEventListener('hashchange', () => location.reload());
draw();
document.documentElement.dataset.ready = '1';
