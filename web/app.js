import { petSvg } from './lib/pet.mjs';
import { clipper, drop, regrow } from './clip.js';
import { HEALTH, grownBack, grownTitle, grownNote, nextLine, panel, askPanel, mixedPanel, notes, headline, startTitle, pickTitle, askTitle, tabs, since, heard, letter, first, esc, pet, josa, still, fit } from './lib/page.mjs';
import { pack, unpack, tidy, packAsk, readAsk, askView, askable, text, FURS } from './lib/state.mjs';
import { MOST, merge, packGang, gangName } from './lib/gang.mjs';
import { store, newKey, myKey, ours, turn, settle, gangs, loadGang, saveGang, share } from './lib/store.mjs';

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
// 물음이나 답이 실린 주소로 들어왔는지. 답이 잘려 못 읽으면 물음으로도 보지 않는다
const ask = /[#&][mo]=/.test(location.hash) && !unpack(B, location.hash) ? null : readAsk(B, location.hash);
let b = ask ? askView(B, ask.ids) : B;
const KEY = `pet:${b.id}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!store.get('join') && !history.state?.join) settle(B.id);
const load = () => tidy(b, store.json(KEY));
const HEARD = `heard:${b.id}`;
const letters = () => { const l = store.json(HEARD); return Array.isArray(l) ? l : []; };
const friends = () => letters().map((h) => unpack(B, h)).filter(Boolean);
// 받은 그림은 이 기기에 모은다. 같은 주소를 다시 열거나 같은 집이 같은 이름으로 고쳐 보내도 한 번만 센다
function keep(h, key) {
  const of = (x, n) => new URLSearchParams(x.replace(/^#/, '')).get(n);
  const line = key ? `${h}&k=${key}` : h;
  const same = (x) => key && (x === h || (of(x, 'k') === key && of(x, 'q') === of(h, 'q') && (!of(x, 'n') || of(x, 'n') === of(h, 'n'))));
  if (!letters().includes(line)) store.set(HEARD, JSON.stringify([...letters().filter((x) => !same(x)), line].slice(-12)));
}
// 물음에 적던 답은 새로 고쳐도 남게 물음마다 따로 둔다
const REPLY = ask ? `reply:${B.id}:${packAsk(ask)}` : '';
const save = () => { if (!b.asked) store.set(KEY, JSON.stringify(s)); else if (asked) store.set(REPLY, JSON.stringify(s)); };

const got = unpack(B, location.hash);
// 받은 개에 붙은 이름표. 내가 고친 개를 다시 연 것이면 친구 답으로 세지 않는다
const inLink = (k) => { const v = new URLSearchParams(location.hash.slice(1)).get(k) ?? ''; return /^[a-z0-9]{4,8}$/.test(v) ? v : null; };
const gotKey = inLink('k');
// 보낼 때마다 새로 붙는 모임 번호. 같은 링크를 받은 친구들이 따로 넣은 개가 나중에 한 화면에 모인다
const gotRoom = inLink('g');
// 내가 보낸 링크를 내가 연 것인지
const self = Boolean(got) && ours(B.id, gotKey);
if (got && !self) keep(pack(b, got, ask), gotKey);
const asked = ask && !got;
let s = got ?? (asked ? tidy(b, store.json(REPLY)) : load());
let torn = !got && !ask && /[#&][moq]=/.test(location.hash);
// 데려오기 전인 사람이 고른 물음
const PICK = `ask:${B.id}`;
const pick = readAsk(B, store.get(PICK)) ?? { ids: [], name: '' };
pick.ids = pick.ids.filter((id) => B.worry.some((t) => t.id === id));
let mode = got ? 'got' : 'cut';
let open = first(b, s.marks);
let k = 0;
// 이 품종을 지난번에 언제까지의 답으로 보았는지 남겨 두고, 새 주가 더해졌으면 그 차이를 보인다
const SEEN = `seen:${B.id}`;
const seen = store.json(SEEN);
// 새 주에 다시 자란 털은 다시 깎거나 맞다고 할 때까지 남는다
const GROWN = `grown:${B.id}`;
const grown = got || asked ? {} : { ...store.json(GROWN), ...grownBack(D, B, seen, s.marks) };
for (const id of Object.keys(grown)) if (s.marks[id] !== 'no' || !B.traits.some((t) => t.id === id)) delete grown[id];
const keepGrown = () => store.set(GROWN, Object.keys(grown).length ? JSON.stringify(grown) : null);
keepGrown();
const today = () => new Date(Date.now() + 324e5).toISOString().slice(0, 10);
const regrown = () => mode === 'cut' && !b.asked && Object.keys(grown).length > 0;
// 다시 자란 말은 아직 안 깎은 것처럼 그린다
const shown = () => (regrown() ? { ...s, marks: Object.fromEntries(Object.entries(s.marks).filter(([id]) => !grown[id])) } : s);
if (regrown()) open = Object.keys(grown).sort((x, y) => grown[y].d - grown[x].d)[0];
// 소식이 나오는 화면을 그렸을 때만 본 것으로 적는다. 친구 링크를 먼저 열어도 놓치지 않는다
const saw = () => store.set(SEEN, JSON.stringify({ to: D.to, answers: B.answers, n: Object.fromEntries([...B.worry, ...B.traits].map((t) => [t.id, t.n])), of: Object.fromEntries([...B.worry, ...B.traits].filter((t) => t.counted !== undefined).map((t) => [t.id, t.counted])) }));

const left = () => b.traits.filter((t) => !s.marks[t.id]).length;
const page = (id) => new URL(`${base}${id}/`, location.href.split('#')[0]).href;
const link = () => `${page(b.id)}${pack(b, s, asked ? ask : null)}&k=${myKey(B.id)}`;
// 친구네 개들 옆에 세우러 온 길이면 그 모임
// 세우러 가는 모임. 다른 탭이 join을 비워도, 뒤로 돌아오거나 새로 고쳐도 남게 이 화면의 기록에 둔다
let joined = got ? null : loadGang(D, store.get('join') ?? history.state?.join);
if (joined) history.replaceState({ join: joined.id }, '');
const party = () => loadGang(D, store.get('join')) ?? joined;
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
  const out = store.json(`out:${g.id}`);
  if (g.dogs.length >= MOST && !g.dogs.some((d) => d.key === key)) { $('#say').textContent = `${MOST}마리까지 설 수 있어. 모인 화면에서 한 마리를 빼고 다시 넣어 줘.`; return; }
  const all = merge(g, { id: g.id, dogs: [{ key, breed: B.id, ...s }] });
  saveGang(all);
  // 모인 화면에서 뺐던 개를 다시 세우는 것이면 뺀 표시를 지운다
  if (Array.isArray(out)) store.set(`out:${g.id}`, JSON.stringify(out.filter((x) => x !== key)));
  // 뒤로 돌아와 다시 세워도 같은 모임에 선다
  history.replaceState({ join: g.id }, '');
  store.set('join', null);
  location.href = `${base}together/${packGang(all)}`;
}

function after() {
  if (mode === 'ask') return `${since(D, B, seen, { ask: pick.ids })}${pick.ids.length ? `<div class="own"><label for="who">내 이름</label><div class="line"><input id="who" maxlength="8" autocomplete="off" value="${esc(pick.name)}" placeholder="보기: 민지"></div></div><div class="own"><label for="letter">친구에게 보낼 글</label><textarea id="letter" rows="${pick.ids.length + 3}">${esc(note ?? letter(B, pick.ids))}</textarea></div><button type="button" class="go" data-askfriend>키우는 친구에게 ${pick.ids.length}가지 묻기</button><p class="n" id="asksay" role="status">글이랑 주소가 같이 가. 친구가 주소를 열어 답하면 여기 모이고, 바로 답장해도 돼.</p>` : ''}${askFriend()}`;
  const done = b.traits.length - left();
  if (mode === 'cut') {
    const news = torn ? '<p class="n">링크가 잘려서 읽지 못했어. 친구에게 다시 보내 달라고 해 줘.</p>' : asked || regrown() ? '' : since(D, B, seen, { cut: Object.keys(s.marks).filter((id) => s.marks[id] === 'no'), name: s.name });
    if (!b.traits.length) return `${torn ? news : ''}${ownForm()}${askFriend()}${s.own.length ? '<button type="button" class="go" data-finish>친구에게 보낼 그림 보기</button>' : ''}${way()}`;
    return done ? `${news}<p class="n">${b.traits.length}가지 중 ${done}가지를 골랐어. <button type="button" class="more" data-reset>처음부터 다시</button></p><button type="button" class="go" data-finish>${asked ? `${esc(ask.name || '친구')}에게 보낼 답 보기` : '친구에게 보낼 그림 보기'}</button>${way()}${askFriend()}` : news + way() + askFriend();
  }
  if (mode === 'done') return `<div class="own"><label for="name">우리 ${pet(b)} 이름</label><div class="line"><input id="name" maxlength="8" autocomplete="off" value="${esc(s.name)}" placeholder="보기: 콩이"></div></div>${b.asked ? '' : `<div class="own"><p><b>우리 ${pet(b)} 털색</b></p><div class="furs">${Object.entries(FURS).map(([id, name]) => `<button type="button" data-fur="${id}" aria-pressed="${s.fur === id}">${name}</button>`).join('')}</div></div>`}${b.traits.length && !asked ? ownForm() : ''}${asked ? `<button type="button" class="go" data-send>${esc(ask.name || '물어본 친구')}에게 보내기</button>` : party()?.dogs.length ? `<button type="button" class="go" data-stand>${esc(beside(party()))}에 세우기</button><button type="button" class="go alt" data-send>우리 ${pet(b)}만 보내기</button>` : `<button type="button" class="go" data-send>친구에게 보내기</button><button type="button" class="go alt" data-stand>친구네 ${b.kind === 'cat' ? '고양이들' : '개들'}과 나란히 세우기</button>`}<div class="two"><button type="button" data-png>그림 저장</button><button type="button" data-back>더 고치기</button></div>${!asked && Object.values(s.marks).includes('no') ? nextLine(D, b, base, today()) : ''}<p class="n" id="say" role="status"></p>`;
  if (self) return b.asked ? '<p>네가 보낸 답이야. 물어본 친구가 열면 이 화면이 보여.</p>' : '<p>네가 고친 그림이야. 친구가 열면 이 화면이 보여.</p><button type="button" class="go" data-mine>더 고치기</button>';
  if (b.asked) return askFriend();
  return `${askFriend()}<button type="button" class="go" data-mine>${esc(s.name || `이 ${pet(b)}`)} 옆에 우리 ${pet(b)} 세우기</button>`;
}

// 다시 그려도 누르던 단추에 초점이 남게 한다
function draw() {
  const at = document.activeElement?.closest?.('button,[data-t]');
  const d = at && Object.entries(at.dataset)[0];
  paint();
  if (d && document.activeElement === document.body) $(`${at.dataset.t ? '#pet ' : ''}[data-${d[0]}="${CSS.escape(d[1])}"]`)?.focus({ preventScroll: true });
}

function paint() {
  if (!b.asked && (mode === 'cut' || mode === 'ask')) saw();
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
  $('#title').innerHTML = mode === 'cut' ? (asked ? askTitle(b, ask.name) : regrown() ? grownTitle(D, B, s.name) : startTitle(D, b)) : headline(b, s, mode);
  const svg = petSvg(b, { marks: shown().marks, own: s.own, fur: s.fur, open: final ? null : open, title: `AI가 말한 ${b.name}` });
  $('#pet').innerHTML = final ? still(svg) : svg;
  $('#panel').innerHTML = final ? notes(b, s, mode, pick.ids.length > 0) : b.traits.length ? (regrown() ? grownNote(D, b, grown) : '') + panel(D, b, shown(), open, k) : mixedPanel(D, s);
  $('#after').innerHTML = after();
  hand.fresh();
  if (regrown()) { regrow($('#pet svg'), Object.keys(grown), calm || shownOnce); shownOnce = true; }
}

// 깎은 털은 떨어지고, 맞는 말이면 한 번 뛰고, 더하면 부르르 떤다
function move(kind, fallen) {
  if (calm) return;
  const svg = $('#pet svg');
  if (kind === 'no') {
    if (fallen) drop(svg, fallen);
    return;
  }
  const F = kind === 'yes' ? [{ transform: 'none' }, { transform: 'translateY(-12px)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }];
  svg.animate(F, { duration: 320, easing: 'ease-out' });
}

function mark(v, id = open) {
  const g = $(`#pet [data-t="${id}"]`);
  const fur = g.querySelector('path').getAttribute('fill') !== 'none' ? g.cloneNode(true) : null;
  if (grown[id]) { delete grown[id]; keepGrown(); s.marks[id] = v; } else if (s.marks[id] === v) delete s.marks[id]; else s.marks[id] = v;
  const put = s.marks[id];
  save();
  if (put) { const i = b.traits.findIndex((t) => t.id === id); const order = [...b.traits.slice(i + 1), ...b.traits.slice(0, i)]; open = (order.find((t) => grown[t.id]) ?? order.find((t) => !s.marks[t.id]))?.id ?? id; k = 0; } else open = id;
  draw();
  if (put) move(put, fur);
}
// 문질러서 깎기. 단추로 깎은 것과 똑같이 적는다
let shownOnce = false;
const hand = clipper($('#pet'), {
  can: (id) => mode === 'cut' && b.traits.some((t) => t.id === id) && shown().marks[id] !== 'no',
  cut: (id) => { store.set('rubbed', '1'); mark('no', id); },
  calm,
});

function addOwn(v) {
  const t = text(v, 12);
  if (!t || s.own.includes(t)) return;
  s.own.push(t);
  save();
  draw();
}

// 보낸 그림을 그 링크의 첫 마리로 이 기기에 남긴다. 첫 친구가 돌려보낸 링크부터 새로 온 개를 알 수 있다
const room = () => { const id = newKey(); store.set(`gang:${id}`, packGang({ id, dogs: [{ key: myKey(B.id), breed: B.id, ...s }] })); return id; };
// 보내는 글은 실제로 한 일만 적는다
const did = () => {
  if (asked) return '물어본 말에 답했어.';
  if (!b.traits.length) return `어떤 ${pet(b)}인지 적어 봤어.`;
  return Object.values(s.marks).includes('no') ? `AI가 말한 ${josa(b.name, '과', '와')} 다른 데를 깎았어.` : `AI가 말한 ${josa(b.name, '과', '와')} 얼마나 맞는지 골라 봤어.`;
};
const send = () => share(asked ? link() : `${link()}&g=${room()}`, `${s.name ? `${s.name}네` : '우리 집'} ${josa(b.name, '이야', '야')}. ${did()}`, '#say');
const askNow = () => share(`${page(B.id)}${packAsk(pick)}`, $('#letter').value.trim(), '#asksay');
const savePick = () => store.set(PICK, packAsk(pick));
// 고쳐 적은 글이 있으면 그 글은 두고 더하거나 뺀 물음의 줄만 바꾼다
let note = null;
// at: 뺀 물음이 몇째였는지. 새로 고른 것이면 -1
function relist(id, at) {
  if (!pick.ids.length) note = null;
  if (note === null) return;
  const { how } = askable(B).find((t) => t.id === id);
  const l = note.split('\n');
  const numbered = (x) => /^[1-5]\. /.test(x);
  if (at < 0) l.splice(l.reduce((p, x, i) => (numbered(x) ? i + 1 : p), l.length), 0, `1. ${how}`);
  else { const i = l.findIndex((x) => x.includes(how)); const j = i < 0 ? l.findIndex((x) => x.startsWith(`${at + 1}. `) && !pick.ids.some((p) => x.includes(askable(B).find((t) => t.id === p).how))) : i; if (j >= 0) l.splice(j, 1); }
  let n = 0;
  note = l.map((x) => (numbered(x) ? `${n += 1}${x.slice(1)}` : x)).join('\n');
}
function toggle(id) {
  const at = pick.ids.indexOf(id);
  if (at < 0 && pick.ids.length < 5) { pick.ids.push(id); relist(id, at); } else if (at >= 0) { pick.ids.splice(at, 1); relist(id, at); }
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
  g.fillStyle = '#1d2a30';
  const T = headline(b, s, 'done').split('<br>').map((l) => new DOMParser().parseFromString(l, 'text/html').body.textContent);
  fit(g, T, 968, '"Noto Sans KR","Malgun Gothic",sans-serif');
  T.forEach((l, i) => g.fillText(l, 56, 104 + i * 80));
  g.drawImage(img, 40, 210);
  g.font = '400 29px "Noto Sans KR","Malgun Gothic",sans-serif';
  g.fillText(b.traits.length ? '점선은 아닌 말, 빨강은 완전 맞는 말이야.' : `믹스견을 말한 AI 답 ${D.mixed.answers}개 가운데 성격을 적은 답은 ${D.mixed.described}개야.`, 56, 1272);
  g.fillText(`숫자는 그 말이 나온 AI 답의 수. 출처: GenRank.com`, 56, 1314);
  const a = Object.assign(document.createElement('a'), { download: `${b.name}.png`, href: c.toDataURL('image/png') });
  a.click();
  $('#say').textContent = '그림을 저장했어.';
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-t],button');
  if (!t) return;
  const d = t.dataset;
  if (!d.t) torn = false;
  if (mode === 'ask' && d.t) { toggle(d.t); return; }
  if (d.tab) { if (location.hash) history.replaceState(history.state, '', location.pathname); if (got) { b = B; s = load(); } mode = d.tab; open = mode === 'ask' ? null : first(b, s.marks); draw(); scrollTo({ top: 0 }); return; }
  if (d.t && b.traits.some((x) => x.id === d.t)) { if (mode === 'cut') { open = d.t; k = 0; draw(); } return; }
  if (d.mark) mark(d.mark);
  else if ('peek' in d) document.querySelector('.duo').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  else if (d.fur) { if (s.fur === d.fur) delete s.fur; else s.fur = d.fur; save(); draw(); $(`[data-fur=${d.fur}]`)?.focus({ preventScroll: true }); }
  else if ('more' in d) { k += 1; draw(); } else if ('finish' in d) { mode = 'done'; draw(); scrollTo({ top: 0 }); } else if ('back' in d) { mode = 'cut'; draw(); scrollTo({ top: 0 }); } else if ('reset' in d) { s = tidy(b, null); for (const id of Object.keys(grown)) delete grown[id]; keepGrown(); open = first(b); save(); draw(); } else if ('own' in d) { addOwn($('#own').value); } else if (d.tip) addOwn(d.tip);
  else if (d.drop) { s.own.splice(Number(d.drop), 1); save(); draw(); } else if ('send' in d) send();
  else if ('stand' in d) stand();
  else if ('askfriend' in d) askNow();
  else if ('png' in d) png();
  else if ('mine' in d) { if (got && !b.asked && !self) { const g = merge(loadGang(D, gotRoom), { id: gotRoom ?? newKey(), dogs: [{ key: gotKey ?? newKey(), breed: B.id, ...got }] }); saveGang(g); store.set('join', g.id); joined = g; }
    // 앞서 고친 다른 한 마리의 그림이면 그 개를 꺼내 고친다
    if (self && !b.asked) { turn(B.id, gotKey, JSON.stringify(got)); if (loadGang(D, gotRoom)?.dogs.some((x) => x.key !== gotKey)) joined = loadGang(D, gotRoom); }
    history.replaceState(joined && { join: joined.id }, '', location.pathname); b = B; s = load(); mode = 'cut'; open = first(b, s.marks); draw(); scrollTo({ top: 0 }); }
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.t) { e.preventDefault(); const id = e.target.dataset.t; e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); $(`#pet [data-t="${id}"]`)?.focus(); }
  if (e.key === 'Enter' && e.target.id === 'own') { addOwn(e.target.value); $('#own')?.focus(); }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.tell) { s.tell = { ...s.tell, [e.target.dataset.tell]: text(e.target.value, 40) }; save(); return; }
  if (e.target.id === 'letter') { note = e.target.value; return; }
  if (e.target.id === 'who') { pick.name = text(e.target.value, 8); savePick(); return; }
  if (e.target.id !== 'name') return;
  s.name = text(e.target.value, 8);
  save();
  $('#title').innerHTML = headline(b, s, mode);
  $('#panel').innerHTML = notes(b, s, mode, pick.ids.length > 0);
});
// 글쇠로 품종을 훑을 때는 넘어가지 않고, Enter를 누르거나 칸을 떠날 때 넘어간다
// 목록을 펼쳐 놓고 고르는 글쇠(맥은 화살표도)면 고른 때 바로 넘어간다
let keyed = false;
const MAC = /Mac/.test(navigator.platform);
const leave = (e) => { if (e.target.id === 'breed' && e.target.value !== B.id) { if (joined) store.set('join', joined.id); location.href = page(e.target.value); } };
// 품종 줄의 링크로 옮겨 가도 세우러 가던 모임을 잃지 않는다
document.querySelector('#kin')?.addEventListener('click', (e) => { if (joined && e.target.closest('a')) store.set('join', joined.id); });
document.addEventListener('keydown', (e) => { if (e.target.id !== 'breed') return; keyed = !(MAC || e.altKey || ['Enter', ' ', 'F4'].includes(e.key)); if (e.key === 'Enter') leave(e); });
document.addEventListener('pointerdown', () => { keyed = false; });
document.addEventListener('change', (e) => { if (!keyed) leave(e); });
document.addEventListener('focusout', leave);
// 뒤로 돌아온 화면은 품종 칸에 떠날 때 고른 값이 남아 있으므로 다시 그린다. 다른 화면에서 이 개를 고쳤으면 다시 연다
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  if (mode !== 'got' && !b.asked && JSON.stringify(load()) !== JSON.stringify(s)) { location.reload(); return; }
  if (mode !== 'got') joined = loadGang(D, history.state?.join);
  draw();
});
// 다른 탭에서 고친 것을 따라간다
addEventListener('storage', (e) => { if (e.key !== KEY || b.asked || mode === 'got') return; s = load(); if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) draw(); });
addEventListener('hashchange', () => location.reload());
draw();
document.documentElement.dataset.ready = '1';
// 문질러 본 적이 없는 사람에게만 한 번 보인다
if (mode === 'cut' && !regrown() && !store.get('rubbed') && !Object.keys(s.marks).length && b.traits.length) setTimeout(() => { if (mode === 'cut' && !Object.keys(s.marks).length && !document.hidden && scrollY < 40) { const mild = b.traits.find((t) => !HEALTH.includes(t.id)); if (mild) hand.demo(mild.id); } }, 900);
