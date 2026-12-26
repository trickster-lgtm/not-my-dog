import { petSvg } from './lib/pet.mjs';
import { esc, josa } from './lib/page.mjs';
import { pack, tidy } from './lib/state.mjs';
import { MOST, packGang, readGang, merge, gangName, gangTitle, gangFact, gangList, hasHealth, animal } from './lib/gang.mjs';
import { fit } from './lib/page.mjs';
import { store, newKey, myKey, ours, turn, pets, settle, gangs, loadGang, saveGang, share } from './lib/store.mjs';

const $ = (s) => document.querySelector(s);
// 자료가 늦으면 까닭을 적는다. 링크가 빈 것처럼 보이지 않게 한다
const slow = setTimeout(() => { $('#list').innerHTML = '<p class="notice" role="status">자료를 받는 데 시간이 걸리고 있어. 다 받으면 바로 보여.</p>'; }, 2500);
const D = await fetch('../breeds.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => {
  $('#do').innerHTML = `<p class="notice" role="status">${navigator.onLine ? '자료를 받지 못했어.' : '인터넷이 끊겨서 자료를 받지 못했어.'}</p><button type="button" class="go" id="retry">다시 받기</button>`;
  $('#retry').addEventListener('click', () => location.reload());
  throw e;
}).finally(() => { clearTimeout(slow); $('#list').innerHTML = ''; });
const B = (id) => D.breeds.find((b) => b.id === id);
// 이 기기에서 고친 개. 고른 말이나 붙인 말이 있는 것만
const mine = () => D.breeds.flatMap((b) => pets(b.id).map(({ key, pet }) => ({ key, breed: b.id, ...tidy(b, pet) }))).filter((d) => Object.keys(d.marks).length || d.own.length);

// 여기로 돌아왔으면 넣으러 가던 길은 끝난 것이다
store.set('join', null);
for (const b of D.breeds) settle(b.id);
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

const now = readGang(D, location.hash);
const id = now?.id ?? gangs()[0] ?? newKey();
const outs = () => { const l = store.json(`out:${id}`); return Array.isArray(l) ? l : []; };
const old = loadGang(D, id);
let g = now || old ? merge(old, now, outs()) : { id, dogs: [] };
// 내 개는 링크에 실린 옛 모습 말고 이 기기에서 마지막으로 고친 모습으로 세운다
g.dogs = g.dogs.map((d) => mine().find((m) => m.key === d.key) ?? d);
keep();

function keep() {
  if (g.dogs.length) saveGang(g);
  history.replaceState(null, '', g.dogs.length ? packGang(g) : location.pathname);
}
const link = () => location.href.split('#')[0] + packGang(g);

function draw(word = '', fresh = []) {
  const own = mine();
  const here = g.dogs.filter((d) => ours(d.breed, d.key));
  const wait = own.filter((d) => !here.some((x) => x.key === d.key)).slice(0, 3);
  const some = here.length || wait.length;
  $('#title').innerHTML = g.dogs.length ? gangTitle(D, g, here.length > 0, fresh) : '친구네 개들과<br>나란히 세워 봐';
  $('#list').innerHTML = g.dogs.length ? gangList(D, g, (d) => `../${d.breed}/${pack(B(d.breed), d)}&k=${d.key}&g=${g.id}`, fresh) : '';
  const kinds = [['dog', '개'], ['cat', '고양이']].map(([k, n]) => `<optgroup label="${n}">${D.breeds.filter((b) => b.kind === k).map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</optgroup>`).join('');
  const add = g.dogs.length >= MOST ? `<p class="n">${MOST}마리까지 설 수 있어. 한 마리를 빼면 새로 넣을 수 있어.</p>`
    : `${wait.map((d) => `<button type="button" class="go${here.length ? ' alt' : ''}" data-add="${d.key}">${esc(d.name || `우리 집 ${B(d.breed).name}`)} 넣기</button>`).join('')}<div class="own"><label for="kind">${some ? '우리 집에 한 마리 더 있으면' : '우리 집 개나 고양이 품종'}</label><div class="row"><select id="kind"><option value="">품종 고르기</option>${kinds}</select><button type="button" data-go${some ? '' : ' class="red"'}>${some ? '넣기' : '넣으러 가기'}</button></div></div>`;
  const send = g.dogs.length ? `<button type="button" class="go${here.length ? '' : ' alt'}" data-send>친구들에게 보내기</button><p class="n">링크에는 이름, 품종, 털색, 고른 말, 붙인 말이 담겨. 링크를 가진 사람은 누구나 볼 수 있어.</p>` : '';
  $('#do').innerHTML = `${g.dogs.length ? gangFact(D, g) : '<p>우리 개에게 안 맞는 AI의 말을 깎고, 그 그림을 친구네 개 옆에 세우는 곳이야. 품종부터 골라 줘.</p>'}${hasHealth(g) ? '<p class="n">관절이나 허리, 심장, 호흡은 수의사한테 물어봐.</p>' : ''}<p class="n" id="say" role="status">${word}</p>${here.length ? send + add : add + send}${g.dogs.length > 1 ? '<button type="button" data-png>그림 저장</button>' : ''}`;
  const rest = gangs().filter((x) => x !== g.id).map((x) => loadGang(D, x)).filter((x) => x?.dogs.length);
  $('#rest').innerHTML = `${g.dogs.length ? '<h2>다른 친구도 넣었으면</h2><p>단톡에 올라온 링크 둘 다 열어 봐. 여기 한 번에 다 모여.</p>' : ''}${rest.length ? `<h2>전에 모인 친구들</h2><ul>${rest.map((x) => `<li><a href="${packGang(x)}">${esc(gangName(D, x))}</a></li>`).join('')}</ul>` : ''}`;
}

// 단톡방에 바로 올릴 그림 한 장
async function png() {
  const n = g.dogs.length;
  const col = n < 5 ? 2 : 3;
  const w = Math.floor(1000 / col);
  const h = w + 96;
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 290 + Math.ceil(n / col) * h });
  const x = c.getContext('2d');
  const F = '"Noto Sans KR","Malgun Gothic",sans-serif';
  x.fillStyle = '#dfe7ea'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#1d2a30'; const T = gangTitle(D, g, true).split('<br>').map((l) => l.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)));
  fit(x, T, 984, F);
  T.forEach((l, i) => x.fillText(l, 48, 100 + i * 80));
  for (const [i, d] of g.dogs.entries()) {
    const img = new Image();
    const svg = petSvg(B(d.breed), { marks: d.marks, own: d.own, fur: d.fur, only: [] });
    const [, , vw, vh] = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number);
    const W = w - 50;
    const H = Math.round(W * vh / vw);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', `<svg width="${W}" height="${H}" `))}`;
    await img.decode();
    const [X, Y] = [48 + (i % col) * w, 210 + Math.floor(i / col) * h];
    x.drawImage(img, X, Y + W - H, W, H);
    x.font = `700 ${col === 2 ? 38 : 32}px ${F}`;
    x.fillText(`${d.name ? `${d.name} ` : ''}${B(d.breed).name}`, X + 8, Y + W + 40, W);
    // 깎은 말과 완전 맞는 말을 합쳐 두 줄까지
    const b = B(d.breed);
    const of = (v) => b.traits.filter((t) => d.marks[t.id] === v).map((t) => t.say);
    const says = [...of('no').slice(0, 1).map((t) => [t, true]), ...of('very').concat(d.own).map((t) => [t, false]), ...of('no').slice(1).map((t) => [t, true])].slice(0, 2);
    x.font = `400 ${col === 2 ? 30 : 26}px ${F}`;
    says.forEach(([t, cut], j) => {
      const y = Y + W + 80 + j * 38;
      x.fillStyle = cut ? '#4a5a62' : '#c8321f';
      x.fillText(t, X + 8, y, W);
      if (cut) x.fillRect(X + 8, y - 11, Math.min(W, x.measureText(t).width), 2);
    });
    x.fillStyle = '#1d2a30';
  }
  x.font = `400 28px ${F}`;
  x.fillText('점선은 AI가 말했지만 아닌 말, 빨강은 완전 맞는 말. 자료 GenRank.com', 48, c.height - (hasHealth(g) ? 62 : 40));
  if (hasHealth(g)) x.fillText('관절이나 허리, 심장, 호흡은 수의사한테 물어봐.', 48, c.height - 24);
  Object.assign(document.createElement('a'), { download: `친구네 ${animal(D, g.dogs)}들.png`, href: c.toDataURL('image/png') }).click();
  $('#say').textContent = '그림을 저장했어.';
}

document.addEventListener('click', (e) => {
  const d = e.target.closest('button')?.dataset;
  if (!d) return;
  if (d.out) {
    const gone = g.dogs.find((x) => x.key === d.out);
    store.set(`out:${id}`, JSON.stringify([...outs(), d.out]));
    g.dogs = g.dogs.filter((x) => x.key !== d.out);
    if (!g.dogs.length) { store.set(`gang:${id}`, null); store.set('gangs', JSON.stringify(gangs().filter((x) => x !== id))); }
    keep();
    draw(`${esc(josa(gone.name || B(gone.breed).name, '을', '를'))} 이 화면에서 뺐어. 이미 보낸 링크에는 그대로 있어.`);
  } else if (d.add) {
    store.set(`out:${id}`, JSON.stringify(outs().filter((x) => x !== d.add)));
    g = merge(g, { id, dogs: [mine().find((x) => x.key === d.add)] });
    keep();
    draw();
    scrollTo({ top: 0 });
  } else if ('go' in d) {
    const kind = $('#kind').value;
    if (!kind) { $('#kind').focus(); $('#say').textContent = '품종을 먼저 골라 줘.'; return; }
    // 이미 서 있는 내 개와 같은 품종이면 새 개로 시작한다
    if (g.dogs.some((x) => x.key === myKey(kind, false))) turn(kind);
    store.set('join', id);
    location.href = `../${kind}/`;
  } else if ('send' in d) {
    const own = g.dogs.some((x) => ours(x.breed, x.key));
    const kind = animal(D, g.dogs).replace('와', '나');
    const text = g.dogs.length > 1 ? `${josa(gangName(D, g), '이야', '야')}. AI가 품종을 두고 한 말에서 저마다 다른 데를 깎았어. 너네 ${kind}도 넣어 줘.` : `${gangName(D, g, own)} 옆에 너네 ${kind}도 세워 줘. AI가 품종을 두고 한 말에서 다른 데만 깎으면 돼.`;
    share(link(), text, '#say');
  } else if ('png' in d) png();
});
addEventListener('hashchange', () => location.reload());
const lost = new Set([...(old?.dogs ?? []), ...(now?.dogs ?? [])].map((d) => d.key).filter((x) => !outs().includes(x))).size - g.dogs.length;
draw(now && lost > 0 ? `${MOST}마리까지 설 수 있어서 ${lost}마리는 못 세웠어.` : '', now && old ? g.dogs.filter((d) => !old.dogs.some((x) => x.key === d.key)) : []);
document.documentElement.dataset.ready = '1';
