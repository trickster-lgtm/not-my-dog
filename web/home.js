import { esc, josa, pet } from './lib/page.mjs';
import { readAsk, tidy, unpack } from './lib/state.mjs';
import { homeView, packHome, readHome, homePet, homeVet, homeForm, writeTitle, readTitle, writeList, readList } from './lib/home.mjs';
import { store, share } from './lib/store.mjs';

const $ = (s) => document.querySelector(s);
// 자료가 늦으면 까닭을 적는다. 링크가 빈 것처럼 보이지 않게 한다
const slow = setTimeout(() => { $('#list').innerHTML = '<p class="notice" role="status">자료를 받는 데 시간이 걸리고 있어. 다 받으면 바로 보여.</p>'; }, 2500);
const D = await fetch('../breeds.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => {
  $('#do').innerHTML = `<p class="notice" role="status">${navigator.onLine ? '자료를 받지 못했어.' : '인터넷이 끊겨서 자료를 받지 못했어.'}</p><button type="button" class="go" id="retry">다시 받기</button>`;
  $('#retry').addEventListener('click', () => location.reload());
  throw e;
}).finally(() => { clearTimeout(slow); $('#list').innerHTML = ''; });

// 답해 준 친구가 연 화면
function read({ b, s, who, from }) {
  $('#title').innerHTML = readTitle(b, s, who);
  $('#pet').innerHTML = homePet(b, s);
  $('#list').innerHTML = readList(D, b, s, from);
  $('#do').innerHTML = `<p class="one">${esc(s.name || `이 ${pet(b)}`)} 한 마리 이야기야. ${esc(josa(b.name, '이', '가'))} 다 그렇다는 뜻은 아니야.</p>${homeVet(b)}<p><a href="../${b.id}/">AI가 말하는 ${esc(b.name)} 그림 보기</a></p>`;
}

// 데려온 사람이 적는 화면. 이 기기에 남은 물음과 친구들의 답을 불러온다
function write(b0) {
  const ask = readAsk(b0, store.get(`ask:${b0.id}`));
  const heard = store.json(`heard:${b0.id}`);
  const got = (Array.isArray(heard) ? heard : []).map((h) => unpack(b0, h)).filter((x) => x?.ids);
  const ids = [...new Set([...(ask?.ids ?? []), ...got.flatMap((x) => x.ids)])].slice(0, 5);
  if (!ids.length) {
    $('#do').innerHTML = `<p>이 기기에는 ${esc(josa(b0.name, '을', '를'))} 두고 묻던 말이 없어. 친구에게 물었던 기기에서 열어 줘.</p><p><a href="../${b0.id}/">걱정되는 말 고르러 가기</a></p>`;
    return;
  }
  const b = homeView(b0, ids);
  const KEY = `home:${b0.id}`;
  const old = store.json(KEY);
  const s = tidy(b, old);
  let who = String(old?.who ?? ask?.name ?? '').slice(0, 8);
  const keep = () => store.set(KEY, JSON.stringify({ ...s, who }));
  const paint = () => { $('#title').innerHTML = writeTitle(b, s); $('#pet').innerHTML = homePet(b, s); };
  // 친구마다 그 친구의 답만 실어 따로 보낸다
  const send = () => {
    $('#send').innerHTML = Object.keys(s.marks).length ? `<h2>답해 준 친구에게 알려 주기</h2>${(got.length ? got : [null]).map((f, i) => `<button type="button" class="go" data-send="${i}">${esc(f ? (f.name ? `${f.name}네` : '이름 없는 친구') : '친구')}에게 보내기</button>`).join('')}<p class="n">링크에는 이름, 털색, 우리 집 답과 그 친구가 해 준 답이 담겨. 링크를 가진 사람은 누구나 볼 수 있어.</p><p class="n" id="say" role="status"></p>` : '<p class="n">하나라도 고르면 답해 준 친구에게 보낼 수 있어.</p>';
  };
  paint();
  $('#list').innerHTML = writeList(D, b, s, got);
  $('#do').innerHTML = `${homeVet(b)}${homeForm(b, s, who)}<div id="send"></div>`;
  send();
  document.addEventListener('click', (e) => {
    const d = e.target.closest('button')?.dataset;
    if (!d) return;
    if (d.mark) {
      if (s.marks[d.id] === d.mark) delete s.marks[d.id]; else s.marks[d.id] = d.mark;
      for (const x of document.querySelectorAll(`[data-id="${d.id}"]`)) x.setAttribute('aria-pressed', x.dataset.mark === s.marks[d.id]);
      keep(); paint(); send();
    } else if (d.fur) {
      if (s.fur === d.fur) delete s.fur; else s.fur = d.fur;
      for (const x of document.querySelectorAll('[data-fur]')) x.setAttribute('aria-pressed', x.dataset.fur === s.fur);
      keep(); paint();
    } else if (d.send) {
      share(`${location.href.split('#')[0]}${packHome(b, ids, s, who, got[d.send])}`, `${s.name || b.name} 데려왔어. 그때 물어본 거 우리 집 버전으로 적어 봤어.`, '#say');
    }
  });
  document.addEventListener('input', (e) => {
    const v = e.target.value.trim();
    if (e.target.dataset.tell) s.tell = { ...s.tell, [e.target.dataset.tell]: v.slice(0, 40) };
    else if (e.target.id === 'name') { s.name = v.slice(0, 8); paint(); } else if (e.target.id === 'who') who = v.slice(0, 8);
    keep();
  });
}

const now = readHome(D, location.hash);
if (now?.torn) $('#do').innerHTML = '<p>링크가 잘려서 답을 읽지 못했어. 친구에게 다시 보내 달라고 해 줘.</p>';
else if (now?.s) read(now); else if (now) write(now.b);
addEventListener('hashchange', () => location.reload());
document.documentElement.dataset.ready = '1';
